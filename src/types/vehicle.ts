/**
 * 车辆类型定义（P2-1）
 *
 * 覆盖两类移动实体（对应 AGENTS.md §4.3）：
 *   - AGV：库内自动导引小车，沿巷道路径往返搬运
 *   - Truck：园区货车，经大门在园区道路上进出
 *
 * 共性抽象：两者都有实时位置 / 朝向 / 状态 / 速度，渲染层（P2-5）
 * 依赖 position + rotation 驱动模型变换。刻意不抽公共基类——
 * 两者的状态机、路径结构、业务字段差异大于共性，强行抽象只会
 * 让类型变成样样可选的"胖接口"。
 */

import type { Vec3 } from './index'

/**
 * AGV 运行状态（构成一个简化任务循环）
 * IDLE → MOVING（前往目标）→ LOADING（装货）→ MOVING → UNLOADING（卸货）→ IDLE
 * 旁路状态：CHARGING（电量低时进入）、ERROR（故障，触发告警）
 */
export const AGVStatus = {
  IDLE: 'idle',
  MOVING: 'moving',
  LOADING: 'loading',
  UNLOADING: 'unloading',
  CHARGING: 'charging',
  ERROR: 'error',
} as const
export type AGVStatus = (typeof AGVStatus)[keyof typeof AGVStatus]

/**
 * AGV 实体
 *
 * - position:      实时位置（世界坐标），由 P2-3 模拟器按 tick 推进，
 *                  P2-5 的 AGV 组件订阅后写入 mesh 变换
 * - rotation:      车头朝向（绕 Y 轴弧度），跟随行进方向
 * - battery:       电量 0-100，模拟器缓慢消耗、充电时回升
 * - speed:         当前速度（世界单位 / 秒），供 UI 展示与调参
 * - currentPath:   剩余路径点序列（世界坐标）。undefined 表示无任务，
 *                  数组为空表示已到达终点 —— 语义上区分"没任务"与"刚到达"
 * - targetSlotId:  当前任务的目标货位，供 3D 高亮与详情面板联动
 */
export interface AGV {
  id: string
  name: string
  position: Vec3
  /** 车头朝向，绕 Y 轴弧度 */
  rotation: number
  status: AGVStatus
  /** 电量百分比 0-100 */
  battery: number
  /** 当前速度（世界单位 / 秒） */
  speed: number
  currentPath?: Vec3[]
  targetSlotId?: string
}

/**
 * 园区货车状态：在场外 → 入场 → 卸货 / 装货 → 离场
 */
export const TruckStatus = {
  OUTSIDE: 'outside',
  ENTERING: 'entering',
  LOADING: 'loading',
  UNLOADING: 'unloading',
  LEAVING: 'leaving',
} as const
export type TruckStatus = (typeof TruckStatus)[keyof typeof TruckStatus]

/**
 * 园区货车实体
 *
 * 与 AGV 结构相近，但路径语义不同：currentPath 是「园区道路」上的
 * 门岗 → 月台 / 月台 → 门岗 序列，由 P2-3 模拟器按园区道路生成。
 */
export interface Truck {
  id: string
  name: string
  /** 车牌号，园区车辆管理的展示字段 */
  plate: string
  position: Vec3
  /** 车头朝向，绕 Y 轴弧度 */
  rotation: number
  status: TruckStatus
  speed: number
  currentPath?: Vec3[]
}
