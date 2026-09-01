/**
 * 初始化模拟数据生成（P2-2）
 *
 * 数据层的第一个数据源：为整座仓库生成一份"开机快照"——
 * 640 个货位的初始状态、8 台 AGV（3 台带任务）、10 台设备、3 条初始告警。
 * 输出契约对齐 useWarehouseStore 的 initialize()（InitialWarehouseData），
 * 由 hooks/useSimulation 在应用启动时灌入。
 *
 * ── 三条生成原则 ─────────────────────────────────────────────────
 *
 * 1. 几何同源：所有世界坐标全部从 RACK_LAYOUTS（布局计算层）推导，
 *    本文件零手写货位坐标 —— 布局配置改一处，数据自动跟着走；
 *
 * 2. 种子化随机：用 mulberry32 替代 Math.random，同一种子产出完全
 *    相同的数据集 —— "随机"的效果、确定的结果，演示与测试均可复现；
 *
 * 3. 数据自洽：告警锚定真实存在的异常实体（ERROR 设备 / ERROR 货位），
 *    AGV 任务指向真实货位 —— sourceId 必须查得到实体，是后续
 *    "列表点击 → 3D 联动"成立的前提。
 *
 * 本模块只负责"某一时刻的静态快照"，随时间演进的实时行为
 * （货位翻转 / AGV 行驶 / 设备波动 / 新告警）属于数据模拟器的职责。
 */

import { RACK_LAYOUTS, type RackLayout } from '@/utils/rackLayout'
import { buildRacks, type InitialWarehouseData } from '@/store/useWarehouseStore'
import {
  AGVStatus,
  AlarmLevel,
  AlarmSourceType,
  DeviceStatus,
  SlotStatus,
} from '@/types'
import type { AGV, Alarm, Device, Slot, Vec3 } from '@/types'

/**
 * 模拟数据参数
 *
 * 货位状态分布的取值依据：占用 60% 是仓储演示的"健康繁忙"水位；
 * 预留 10% 表示有出库任务在途；异常 2%（约 13 个货位）足够触发告警
 * 与状态色映射、又不至于让仓库看起来出了大问题；剩余 28% 空闲。
 * 按统计口径（占用 + 预留）/ 总数，初始占用率约 70%。
 */
export const MOCK_CONFIG = {
  /** 随机种子：同一种子产出完全一致的数据（演示 / 测试可复现） */
  seed: 42,
  /** 货位初始状态分布（依次累计判定，剩余概率为空闲） */
  slotRatio: {
    occupied: 0.6,
    reserved: 0.1,
    error: 0.02,
  },
  /** 货位最后变更时间的回溯窗口：快照时刻往前 24 小时内随机 */
  updatedAtWindow: 24 * 60 * 60 * 1000,
  /** AGV / 堆垛机与货架作业面的安全停靠距离 */
  approachStandoff: 0.7,
}

/**
 * mulberry32：32 位确定性伪随机数生成器
 *
 * 相比 Math.random 的优势：同一种子产出完全相同的序列。
 * 实现只有几行、分布均匀性对模拟数据绰绰有余（它也是不少游戏
 * 引擎的默认 PRNG）。随机数只影响"抽签结果"，不影响结构。
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 序号补零：货物编号 4 位（cargo-0001），货位见布局层的 pad2 */
function pad4(value: number): string {
  return String(value).padStart(4, '0')
}

/** 货架区域代号 */
type RackArea = 'A' | 'B' | 'C' | 'D'

/** 按区域代号取货架布局（A/B/C/D 四组，配置静态、必然命中） */
function rackByArea(area: RackArea): RackLayout {
  const rack = RACK_LAYOUTS.find((r) => r.area === area)
  /* 模块级静态配置推导，area 来自本文件内的字面量表，不可能落空 */
  return rack as RackLayout
}

/**
 * 货架横巷侧的作业停靠面
 *
 * "十"字布局里每组货架都有一面朝向横巷（Z ∈ [-3.9, 3.9]）：
 * 后排货架（A/B，z < 0）的作业面朝 +Z，前排（C/D，z > 0）朝 -Z。
 * 停靠 z = 货架基准 z ±（半深 + 安全距离），x 取货架长度中点。
 * AGV 停靠点与堆垛机布置共用该几何 —— 全部从布局配置推导，
 * 改货架尺寸 / 位置时停靠面自动跟随。
 */
function rackApproach(layout: RackLayout): { x: number; z: number } {
  const facesCrossAisle = layout.position[2] < 0 ? 1 : -1
  return {
    x: layout.position[0],
    z:
      layout.position[2] +
      facesCrossAisle * (layout.size[2] / 2 + MOCK_CONFIG.approachStandoff),
  }
}

/**
 * 巷道内两点的 L 形路径（先对齐 Z，再对齐 X）
 *
 * 适用前提（初始快照的出生点满足）：
 *   - Z 对齐段位于主巷道内（|x| ≤ 4，全程无货架）；
 *   - X 对齐段位于横巷带（|z| ≤ 3.9，全程无货架）。
 * 返回值不含起点 —— 与 AGV.currentPath 的"剩余路径点"语义一致。
 *
 * 这只是快照级的初始路径：真正的多巷道寻路（避让、动态重规划）
 * 属于实时模拟器的职责，届时由独立的路径模块接管。
 */
function buildAislePath(from: Vec3, to: Vec3): Vec3[] {
  const path: Vec3[] = []
  if (from[2] !== to[2]) path.push([from[0], 0, to[2]])
  path.push([to[0], 0, to[2]])
  return path
}

/* ======================================================================
 * 货位
 * ==================================================================== */

/**
 * 生成全部货位的初始状态
 *
 * 遍历顺序沿用布局层的"排 → 列 → 层"，货位 ID 与世界坐标直接取自
 * RACK_LAYOUTS —— 渲染层画在哪、数据层就记在哪，两者永不漂移。
 * position 做防御性拷贝：数据实体不与布局常量共享数组引用，
 * 杜绝任何一方的原地修改污染另一方。
 */
function generateSlots(rand: () => number, now: number): Slot[] {
  const { slotRatio, updatedAtWindow } = MOCK_CONFIG
  const slots: Slot[] = []
  let cargoSeq = 0

  for (const rack of RACK_LAYOUTS) {
    for (const layout of rack.slots) {
      const dice = rand()
      const status: SlotStatus =
        dice < slotRatio.occupied
          ? SlotStatus.OCCUPIED
          : dice < slotRatio.occupied + slotRatio.reserved
            ? SlotStatus.RESERVED
            : dice < slotRatio.occupied + slotRatio.reserved + slotRatio.error
              ? SlotStatus.ERROR
              : SlotStatus.EMPTY

      /*
       * 货物编号：仅占用 / 预留货位持有，全局连续递增
       * （模拟入库流水号）。转空闲 / 异常时由 store 的
       * updateSlotStatus 负责清除，生成端只管初始赋值。
       */
      const hasCargo = status === SlotStatus.OCCUPIED || status === SlotStatus.RESERVED
      cargoSeq += hasCargo ? 1 : 0

      slots.push({
        id: layout.id,
        rackId: layout.rackId,
        area: layout.area,
        row: layout.row,
        column: layout.column,
        layer: layout.layer,
        position: [...layout.position],
        status,
        cargoId: hasCargo ? `cargo-${pad4(cargoSeq)}` : undefined,
        // 最后变更时间：快照时刻往前 24h 内随机回溯
        updatedAt: now - Math.floor(rand() * updatedAtWindow),
      })
    }
  }
  return slots
}

/* ======================================================================
 * AGV
 * ==================================================================== */

/** AGV 出生角色：决定初始状态 / 电量区间 / 是否带任务 */
type AGVRole = 'idle' | 'move' | 'load' | 'charging'

interface AGVSpawnSpec {
  id: string
  name: string
  /** 出生位置（load 角色会被目标货位所在列覆盖，此值仅作兜底） */
  position?: Vec3
  /** 绕 Y 轴弧度。约定：0 = 朝 +Z（大门方向），π/2 = 朝 +X，π = 朝 -Z */
  rotation: number
  role: AGVRole
  /** move / load 角色的任务货架区域 */
  targetArea?: RackArea
}

/** 各角色的初始画像：状态 / 电量区间（%） / 速度（世界单位每秒） */
const ROLE_PROFILE: Record<AGVRole, { status: AGVStatus; battery: [number, number]; speed: number }> = {
  idle: { status: AGVStatus.IDLE, battery: [78, 96], speed: 0 },
  move: { status: AGVStatus.MOVING, battery: [52, 68], speed: 1.2 },
  load: { status: AGVStatus.LOADING, battery: [61, 71], speed: 0 },
  charging: { status: AGVStatus.CHARGING, battery: [18, 32], speed: 0 },
}

/**
 * AGV 出生点表（8 台，"十"字巷道分布）
 *
 *   ┌──────────── 后墙 ────────────┐
 *   │  ┌── A ──┐        ┌── B ──┐  │   agv-03 主巷深处（朝大门待命）
 *   │  └───────┘ agv-05→ agv-04  │   agv-04/05 横巷东西两翼
 *   │ agv-06@A ══ 横巷 ══ agv-07  │   agv-06 停靠 A 架作业面装货
 *   │  ┌── C ──┘        └── D ──┐ │   agv-02 主巷南行、任务指向 D 架
 *   │ agv-08⚡   agv-01  agv-02→ │   agv-08 前排边巷充电位
 *   └────────── 门洞（+Z）───────┘
 *
 * 主巷道（X ∈ [-4, 4]，正对大门）：x=-2 北行道 / x=+2 南行道 / x=0 中线；
 * 横巷（Z ∈ [-3.9, 3.9]）贯通东西；充电位利用前排货架与 front 墙之间
 * 的边巷（Z ∈ [11.1, 14.5]）。带箭头的两台为 MOVING，各有取货任务。
 */
const AGV_SPAWNS: AGVSpawnSpec[] = [
  // ── 主巷道 ──
  { id: 'agv-01', name: 'AGV-01', position: [-2, 0, 9], rotation: Math.PI, role: 'idle' },
  { id: 'agv-02', name: 'AGV-02', position: [2, 0, 5], rotation: Math.PI, role: 'move', targetArea: 'D' },
  { id: 'agv-03', name: 'AGV-03', position: [0, 0, -9], rotation: 0, role: 'idle' },
  // ── 横巷 ──
  { id: 'agv-04', name: 'AGV-04', position: [-18, 0, 0], rotation: Math.PI / 2, role: 'idle' },
  { id: 'agv-05', name: 'AGV-05', position: [18, 0, 0], rotation: Math.PI, role: 'move', targetArea: 'B' },
  { id: 'agv-07', name: 'AGV-07', position: [8, 0, 2], rotation: -Math.PI / 2, role: 'idle' },
  // ── 货架作业面（位置由目标货位所在列推导，兜底值取货架中点） ──
  { id: 'agv-06', name: 'AGV-06', position: [-13, 0, -3.2], rotation: Math.PI, role: 'load', targetArea: 'A' },
  // ── 充电位（前排货架与 front 墙之间的边巷） ──
  { id: 'agv-08', name: 'AGV-08', position: [-22, 0, 12], rotation: Math.PI / 2, role: 'charging' },
]

/**
 * 生成 AGV 车队
 *
 * 任务语义统一为"取货"：目标 = 该区域第一个预留（RESERVED）货位 ——
 * 预留即"已被出库任务锁定待取"，正是 AGV 该去的地方。
 * MOVING 附带 L 形剩余路径；LOADING 视为已到达（剩余路径为空数组），
 * 停靠在目标货位所在列的作业面上 —— currentPath 的三种取值
 * （undefined 无任务 / [] 刚到达 / [点...] 行进中）各占其位。
 */
function generateAGVs(slots: Slot[], rand: () => number): AGV[] {
  return AGV_SPAWNS.map((spawn) => {
    const profile = ROLE_PROFILE[spawn.role]
    const battery = Math.round(
      profile.battery[0] + rand() * (profile.battery[1] - profile.battery[0])
    )
    /* 防御性拷贝出生位置（逐元素拷贝保持 Vec3 元组类型），不与出生表共享引用 */
    const spawnPos = spawn.position as Vec3
    const position: Vec3 = [spawnPos[0], spawnPos[1], spawnPos[2]]

    if (spawn.targetArea) {
      /*
       * 兜底链：先找预留货位，极端种子下（单区预留期望 16 个，
       * 全空概率约 1e-7）退化为该区任意货位 —— 生成器不崩溃优先。
       */
      const target =
        slots.find((s) => s.area === spawn.targetArea && s.status === SlotStatus.RESERVED) ??
        slots.find((s) => s.area === spawn.targetArea)

      if (target) {
        const approach = rackApproach(rackByArea(spawn.targetArea))
        /** 目标停靠点：目标货位所在列 × 货架作业面 */
        const destination: Vec3 = [target.position[0], 0, approach.z]

        if (spawn.role === 'move') {
          return {
            id: spawn.id,
            name: spawn.name,
            position,
            rotation: spawn.rotation,
            status: profile.status,
            battery,
            speed: profile.speed,
            currentPath: buildAislePath(position, destination),
            targetSlotId: target.id,
          }
        }

        // load：直接停靠在目标列的作业面（覆盖表中的兜底位置），已到达
        return {
          id: spawn.id,
          name: spawn.name,
          position: destination,
          rotation: spawn.rotation,
          status: profile.status,
          battery,
          speed: 0,
          currentPath: [],
          targetSlotId: target.id,
        }
      }
    }

    /* idle / charging / 任务退化：无任务快照 */
    return {
      id: spawn.id,
      name: spawn.name,
      position,
      rotation: spawn.rotation,
      status: profile.status,
      battery,
      speed: profile.speed,
      currentPath: undefined,
      targetSlotId: undefined,
    }
  })
}

/* ======================================================================
 * 设备
 * ==================================================================== */

/**
 * 生成设备清单（10 台 = 2 输送线 + 4 堆垛机 + 4 传感器）
 *
 * 位置语义：
 *   - 输送线：大门内侧左右交接区，x=±3.4 避开主巷道行车带（车道边缘
 *     约 ±2.6），仍在门洞宽度（8）以内；
 *   - 堆垛机：四组货架的横巷作业面（rackApproach 推导），与 AGV
 *     停靠共用同一几何基准；
 *   - 传感器：室内四角墙面（温湿度 / 烟感交替），y=4 挂墙高度。
 *
 * metrics 键随设备类型而定（类型层约定），数值为静态快照，
 * 实时波动由数据模拟器负责。C 区堆垛机初始 ERROR —— 它是
 * 初始告警的真实来源（见 generateAlarms），也让设备状态色
 * 一开机就有故事可讲。
 */
function generateDevices(): Device[] {
  const stackerAt = (area: RackArea): Vec3 => {
    const { x, z } = rackApproach(rackByArea(area))
    return [x, 0, z]
  }

  return [
    // 输送线 ×2：大门内侧交接区
    {
      id: 'device-01',
      name: '入库输送线',
      type: 'conveyor',
      position: [-3.4, 0, 12.5],
      status: DeviceStatus.RUNNING,
      metrics: { speed: 0.8, load: 0.62 },
      utilization: 0.62,
    },
    {
      id: 'device-02',
      name: '出库输送线',
      type: 'conveyor',
      position: [3.4, 0, 12.5],
      status: DeviceStatus.STOPPED,
      metrics: { speed: 0, load: 0 },
      utilization: 0,
    },
    // 堆垛机 ×4：各货架横巷作业面
    {
      id: 'device-03',
      name: 'A 区堆垛机',
      type: 'stacker',
      position: stackerAt('A'),
      status: DeviceStatus.RUNNING,
      metrics: { height: 3.2, cycles: 126 },
      utilization: 0.71,
    },
    {
      id: 'device-04',
      name: 'B 区堆垛机',
      type: 'stacker',
      position: stackerAt('B'),
      status: DeviceStatus.RUNNING,
      metrics: { height: 1.8, cycles: 98 },
      utilization: 0.68,
    },
    {
      id: 'device-05',
      name: 'C 区堆垛机',
      type: 'stacker',
      position: stackerAt('C'),
      status: DeviceStatus.ERROR,
      metrics: { height: 4.6, cycles: 203 },
      utilization: 0.85,
    },
    {
      id: 'device-06',
      name: 'D 区堆垛机',
      type: 'stacker',
      position: stackerAt('D'),
      status: DeviceStatus.RUNNING,
      metrics: { height: 2.4, cycles: 77 },
      utilization: 0.55,
    },
    // 传感器 ×4：室内四角（温湿度 / 烟感交替；传感器无利用率语义，置 0）
    {
      id: 'device-07',
      name: '温湿度传感器 · 西北角',
      type: 'sensor',
      position: [-23, 4, -13.5],
      status: DeviceStatus.RUNNING,
      metrics: { temperature: 24.6, humidity: 55 },
      utilization: 0,
    },
    {
      id: 'device-08',
      name: '烟感传感器 · 东北角',
      type: 'sensor',
      position: [23, 4, -13.5],
      status: DeviceStatus.RUNNING,
      metrics: { smokeDensity: 0.02 },
      utilization: 0,
    },
    {
      id: 'device-09',
      name: '温湿度传感器 · 西南角',
      type: 'sensor',
      position: [-23, 4, 13.5],
      status: DeviceStatus.MAINTENANCE,
      metrics: { temperature: 0, humidity: 0 },
      utilization: 0,
    },
    {
      id: 'device-10',
      name: '烟感传感器 · 东南角',
      type: 'sensor',
      position: [23, 4, 13.5],
      status: DeviceStatus.RUNNING,
      metrics: { smokeDensity: 0.01 },
      utilization: 0,
    },
  ]
}

/* ======================================================================
 * 告警
 * ==================================================================== */

/**
 * 生成初始告警（3 条，按时间倒序：最新在前，与 store 列表约定一致）
 *
 * 三条告警全部锚定真实数据：
 *   1. 园区大门车辆排队（INFO / ZONE）—— 门洞位置；
 *   2. C 区堆垛机驱动过热（CRITICAL / DEVICE）—— 锚定唯一的 ERROR 设备；
 *   3. 异常货位双重扫码失败（WARNING / SLOT）—— 锚定第一个 ERROR 货位。
 *
 * "锚定"意味着 sourceId 在同一份快照里查得到实体、position 与实体
 * 位置一致 —— 模拟器随机触发告警时也必须维持这条纪律。
 */
function generateAlarms(slots: Slot[], devices: Device[], now: number): Alarm[] {
  const minute = 60 * 1000
  const errorDevice = devices.find((d) => d.status === DeviceStatus.ERROR)
  const errorSlot = slots.find((s) => s.status === SlotStatus.ERROR)

  const alarms: Alarm[] = [
    {
      id: 'alarm-01',
      level: AlarmLevel.INFO,
      sourceType: AlarmSourceType.ZONE,
      sourceId: 'zone-gate',
      message: '园区大门车辆排队入场（3 辆）',
      position: [0, 1, 15],
      timestamp: now - 2 * minute,
      acknowledged: false,
    },
  ]

  if (errorDevice) {
    alarms.push({
      id: 'alarm-02',
      level: AlarmLevel.CRITICAL,
      sourceType: AlarmSourceType.DEVICE,
      sourceId: errorDevice.id,
      message: `${errorDevice.name}驱动过热保护动作，已自动停机`,
      position: [...errorDevice.position],
      timestamp: now - 8 * minute,
      acknowledged: false,
    })
  }

  if (errorSlot) {
    alarms.push({
      id: 'alarm-03',
      level: AlarmLevel.WARNING,
      sourceType: AlarmSourceType.SLOT,
      sourceId: errorSlot.id,
      message: `货位 ${errorSlot.id} 双重扫码校验失败，请人工复核`,
      position: [...errorSlot.position],
      timestamp: now - 22 * minute,
      acknowledged: false,
    })
  }

  return alarms
}

/* ======================================================================
 * 出口
 * ==================================================================== */

/**
 * 生成初始化数据包
 *
 * @param seed 随机种子（默认 MOCK_CONFIG.seed）—— 同种子完全可复现
 * @param now  快照时间戳（默认 Date.now()）—— 控制 updatedAt / 告警时间，
 *             显式传入可让测试做到逐字段确定
 */
export function generateInitialData(
  seed: number = MOCK_CONFIG.seed,
  now: number = Date.now()
): InitialWarehouseData {
  const rand = mulberry32(seed)

  /* 生成顺序即随机数消耗顺序：调整任一步都会改变后续"抽签"结果，
   * 但同一种子下结果始终一致 —— 确定性不受代码演进影响的前提是
   * 保持生成顺序稳定，这也是把它写进注释的原因。 */
  const slots = generateSlots(rand, now)
  const agvs = generateAGVs(slots, rand)
  const devices = generateDevices()
  const alarms = generateAlarms(slots, devices, now)

  return {
    slots,
    racks: buildRacks(),
    agvs,
    devices,
    alarms,
  }
}
