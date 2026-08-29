/**
 * 仓库业务数据 Store（zustand，P2-1）
 *
 * 数据层的单一事实来源：货位（slots）、货架（racks）、AGV（agvs）、
 * 设备（devices）、告警（alarms）全部业务实体状态收敛于此。
 * 对应 AGENTS.md §4.6 的 WarehouseState 设计，数据流向约定（§5）：
 *
 *   数据层(P2-2 mockData / P2-3 dataSimulator)
 *     → 本 Store 的 action（唯一写入口）
 *     → 渲染层 / UI 层按切片订阅（只读）
 *
 * ── 订阅粒度设计（本文件最重要的决策）──────────────────────────────
 *
 * AGENTS.md §5 要求「状态最小订阅：每个 3D 组件只订阅自身需要的切片」。
 * 实现手段不是额外维护索引，而是利用 zustand 的 selector 恒等语义：
 *
 *   - slots 用 Record<string, Slot>（O(1) 按 ID 取值）；
 *   - updateSlotStatus 只重建被修改的那一个槽位对象，其余槽位保持引用不变；
 *   - 于是 P2-4 的单个货位组件 `useWarehouseStore((s) => s.slots[id])`
 *     在其他货位变化时 selector 返回同一对象引用 → 零重渲染。
 *
 *   640 个货位组件各自订阅一个 key，状态变更的重渲染范围天然收敛到
 *   「变化的那个货位」，无需任何额外机制。
 *
 * ── 派生统计：增量维护而非遍历聚合 ─────────────────────────────────
 *
 * 占用率等统计若每次从 640 个货位遍历计算，虽在 2s 一次的模拟节奏下
 * 并不构成性能问题，但 StatusBar / OverviewPanel 这类高频订阅方每次
 * 都要重新聚合。故 slotStats 由 action 内部做计数器增减（O(1)），
 * initialize 时全量计算一次作为基线。正确性由验证脚本交叉核对
 * （随机操作 N 次后，增量统计 === 全量重算，见 docs/p2-1.md）。
 *
 * ── 初始化契约 ─────────────────────────────────────────────────────
 *
 * Store 创建时为空集合（initialized=false），由 P2-2 的
 * generateInitialData() 产出数据包后经 initialize() 灌入。
 * 此前 UI 层应按「数据源待接入」优雅降级（StatusBar 已示范）。
 */

import { create } from 'zustand'
import { RACKS } from '@/config/warehouse.config'
import { RACK_LAYOUTS } from '@/utils/rackLayout'
import { AGVStatus, SlotStatus } from '@/types'
import type { AGV, Alarm, Device, Rack, Slot } from '@/types'

/**
 * 告警列表容量上限
 *
 * 模拟器长时间运行会持续产生告警，列表只保留最新的 MAX_ACTIVE_ALARMS 条
 * （新告警插入头部，超出部分从尾部裁剪），防止内存无限增长。
 */
export const MAX_ACTIVE_ALARMS = 50

/** 货位状态统计（占用率 = (occupied + reserved) / total，预留视同占压库容） */
export interface SlotStats {
  total: number
  empty: number
  occupied: number
  reserved: number
  error: number
  /** 占用率 0-1，UI 层自行格式化为百分比 */
  occupancyRate: number
}

/** AGV 局部更新补丁：允许改业务字段，禁止改 id */
export type AGVPatch = Omit<Partial<AGV>, 'id'>

/** 设备局部更新补丁：允许改业务字段，禁止改 id */
export type DevicePatch = Omit<Partial<Device>, 'id'>

/** initialize() 的入参契约（P2-2 generateInitialData 的输出对齐此结构） */
export interface InitialWarehouseData {
  slots: Slot[]
  /** 缺省时由静态布局推导（buildRacks） */
  racks?: Rack[]
  agvs?: AGV[]
  devices?: Device[]
  alarms?: Alarm[]
}

interface WarehouseState {
  /** 货位表：key 为货位 ID，O(1) 查找；值对象仅在自身变化时重建 */
  slots: Record<string, Slot>
  /** 货位统计（增量维护，见文件头说明） */
  slotStats: SlotStats
  /** 货架列表（静态，随 initialize 一次性写入） */
  racks: Rack[]
  /** AGV 车队列表（元素对象保持引用稳定，见 updateAGV 说明） */
  agvs: AGV[]
  /** 设备列表 */
  devices: Device[]
  /** 告警列表，最新在前（addAlarm 头部插入），容量受 MAX_ACTIVE_ALARMS 约束 */
  alarms: Alarm[]
  /** 是否已灌入初始数据（P2-2 之前为 false） */
  initialized: boolean

  /* ---- Actions：数据层唯一写入口 ---- */

  /** 灌入初始数据包（应用生命周期内调用一次，P2-2 产出 / P2-3 消费增量） */
  initialize: (data: InitialWarehouseData) => void
  /** 更新单个货位状态；幂等（状态未变化时不触发订阅通知） */
  updateSlotStatus: (id: string, status: SlotStatus, cargoId?: string) => void
  /** 局部更新单台 AGV（位置 / 朝向 / 状态 / 电量 / 路径等） */
  updateAGV: (id: string, patch: AGVPatch) => void
  /** 局部更新单台设备（状态 / 运行参数 / 利用率） */
  updateDevice: (id: string, patch: DevicePatch) => void
  /** 新增告警（插到列表头部，超出容量裁剪最旧条目） */
  addAlarm: (alarm: Alarm) => void
  /** 确认单条告警（acknowledged 置 true，3D 脉冲动画停止） */
  acknowledgeAlarm: (id: string) => void
  /** 清除所有已确认的告警（告警面板「清除已确认」入口） */
  clearAcknowledgedAlarms: () => void
}

/**
 * 全量计算货位统计
 *
 * initialize 的基线实现，也是验证脚本交叉核对增量统计的参照。
 */
function computeSlotStats(slots: Record<string, Slot>): SlotStats {
  const stats: SlotStats = {
    total: 0,
    empty: 0,
    occupied: 0,
    reserved: 0,
    error: 0,
    occupancyRate: 0,
  }
  for (const slot of Object.values(slots)) {
    stats.total += 1
    stats[slot.status] += 1
  }
  stats.occupancyRate = stats.total > 0 ? (stats.occupied + stats.reserved) / stats.total : 0
  return stats
}

/**
 * 由静态货架布局构建 Rack 实体列表
 *
 * RackConfig（rows / columns / layers 等规格）来自 warehouse.config.ts，
 * slotIds 来自 rackLayout.ts 展开结果 —— 两者按索引一一对应
 * （RACK_LAYOUTS 正是由 RACKS.map(createRackLayout) 生成）。
 * P2-2 的 generateInitialData 可直接引用本函数，避免重复推导。
 */
export function buildRacks(): Rack[] {
  return RACKS.map((config, index) => ({
    ...config,
    slotIds: RACK_LAYOUTS[index].slots.map((slot) => slot.id),
  }))
}

export const useWarehouseStore = create<WarehouseState>((set, get) => ({
  slots: {},
  slotStats: {
    total: 0,
    empty: 0,
    occupied: 0,
    reserved: 0,
    error: 0,
    occupancyRate: 0,
  },
  racks: [],
  agvs: [],
  devices: [],
  alarms: [],
  initialized: false,

  initialize: (data) => {
    const slots: Record<string, Slot> = {}
    for (const slot of data.slots) {
      slots[slot.id] = slot
    }
    set({
      slots,
      slotStats: computeSlotStats(slots),
      racks: data.racks ?? buildRacks(),
      agvs: data.agvs ?? [],
      devices: data.devices ?? [],
      alarms: (data.alarms ?? []).slice(0, MAX_ACTIVE_ALARMS),
      initialized: true,
    })
  },

  /*
   * 货位状态更新 —— 全系统最高频的写操作（P2-3 每 tick 若干次）。
   *
   * 三条纪律：
   *   1. 只重建目标槽位对象，其余 639 个保持引用不变（最小订阅的前提）；
   *   2. slotStats 做计数器增减，不遍历全表；
   *   3. 幂等：目标不存在或状态未变化时直接返回，不调用 set ——
   *      订阅者完全静默，验证脚本据此断言「无变化零通知」。
   *
   * cargoId 语义：占用 / 预留状态可关联货物（未显式传入则保留原值），
   * 空闲 / 异常状态清除关联 —— 异常货位上的货物信息不可信。
   */
  updateSlotStatus: (id, status, cargoId) => {
    const slot = get().slots[id]
    if (!slot || slot.status === status) return

    const nextCargoId =
      status === SlotStatus.OCCUPIED || status === SlotStatus.RESERVED
        ? (cargoId ?? slot.cargoId)
        : undefined

    set((state) => {
      const stats = { ...state.slotStats }
      stats[slot.status] -= 1
      stats[status] += 1
      stats.occupancyRate =
        stats.total > 0 ? (stats.occupied + stats.reserved) / stats.total : 0

      return {
        slots: {
          ...state.slots,
          [id]: { ...slot, status, cargoId: nextCargoId, updatedAt: Date.now() },
        },
        slotStats: stats,
      }
    })
  },

  /*
   * AGV 局部更新 —— P2-3 每 tick 调用（位置插值 / 状态机推进）。
   *
   * map 只替换目标 AGV 的对象引用，其余 AGV 元素保持不变：
   * P2-5 的单台 AGV 组件用 `(s) => s.agvs.find(a => a.id === id)` 订阅时，
   * 未被更新的 AGV 对象引用稳定 → 不重渲染。车队级订阅（AGVFleet 的
   * 列表渲染）每 tick 重渲染一次属预期行为（8 台规模开销可忽略）。
   */
  updateAGV: (id, patch) => {
    if (!get().agvs.some((agv) => agv.id === id)) return
    set((state) => ({
      agvs: state.agvs.map((agv) =>
        agv.id === id ? { ...agv, ...patch, id: agv.id } : agv
      ),
    }))
  },

  /** 设备局部更新，引用稳定性策略与 updateAGV 相同 */
  updateDevice: (id, patch) => {
    if (!get().devices.some((device) => device.id === id)) return
    set((state) => ({
      devices: state.devices.map((device) =>
        device.id === id ? { ...device, ...patch, id: device.id } : device
      ),
    }))
  },

  addAlarm: (alarm) =>
    set((state) => ({
      alarms: [alarm, ...state.alarms].slice(0, MAX_ACTIVE_ALARMS),
    })),

  acknowledgeAlarm: (id) => {
    /* 守卫含「未确认」判断：重复确认已确认的告警是零 set 幂等操作 */
    if (!get().alarms.some((alarm) => alarm.id === id && !alarm.acknowledged)) return
    set((state) => ({
      alarms: state.alarms.map((alarm) =>
        alarm.id === id ? { ...alarm, acknowledged: true } : alarm
      ),
    }))
  },

  clearAcknowledgedAlarms: () =>
    set((state) => ({
      alarms: state.alarms.filter((alarm) => !alarm.acknowledged),
    })),
}))

/* ======================================================================
 * 独立选择器（非 hook，供 useWarehouseStore(selector) 使用）
 *
 * 约定：返回原始切片或原始值的直接写在此处；需要遍历计算的小规模
 * 聚合（告警 / AGV 数量级 ≤ 50 / 8）也允许直算 —— 避免为省几次
 * reduce 引入额外的状态同步负担。640 规模的货位聚合才是必须
 * 增量维护的（见 slotStats），规模决定策略。
 * ==================================================================== */

/** 货位统计（StatusBar / OverviewPanel 订阅） */
export const selectSlotStats = (state: WarehouseState) => state.slotStats

/** 初始数据是否已灌入（UI 降级判断） */
export const selectInitialized = (state: WarehouseState) => state.initialized

/** AGV 总数（「在线 x/x」的分母） */
export const selectAGVTotal = (state: WarehouseState) => state.agvs.length

/**
 * AGV 在线数 —— 定义为「非故障」：充电中的 AGV 仍在线（可调度），
 * 仅 ERROR 视为离线。P2-5 起若引入离线语义再细分。
 */
export const selectAGVOnline = (state: WarehouseState) =>
  state.agvs.reduce((count, agv) => (agv.status === AGVStatus.ERROR ? count : count + 1), 0)

/** 未确认告警数（状态栏告警入口的角标） */
export const selectActiveAlarmCount = (state: WarehouseState) =>
  state.alarms.reduce((count, alarm) => (alarm.acknowledged ? count : count + 1), 0)
