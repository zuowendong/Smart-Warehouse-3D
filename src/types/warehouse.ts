/**
 * 仓库业务类型定义（P2-1）
 *
 * 数据层核心实体：货位（Slot）、货架（Rack）、设备（Device）。
 * 对应 AGENTS.md §4.1 / §4.2 / §4.4 的数据模型设计。
 *
 * 关于"枚举"写法的说明：
 *   AGENTS.md 原设计使用 TS enum，但本项目 tsconfig 开启了
 *   erasableSyntaxOnly（Vite 模板默认），enum 属于不可擦除语法会被拒绝。
 *   因此统一采用「const 对象 + 同名类型」模式落地：
 *
 *     export const SlotStatus = { EMPTY: 'empty', ... } as const
 *     export type SlotStatus = (typeof SlotStatus)[keyof typeof SlotStatus]
 *
 *   该模式同时提供运行时值（供映射表 / 遍历使用）与编译期类型约束，
 *   且是纯可擦除语法，与单文件转译（Node type stripping）兼容。
 *
 * 关于 Slot 与渲染层布局的关系：
 *   Slot 的几何字段（id / rackId / area / row / column / layer / position）
 *   通过 extends Omit<SlotLayout, 'localPosition'> 直接继承自 P1-4 的
 *   布局计算层 —— 类型层面强制业务数据与渲染几何同源，两者永不漂移；
 *   仅剔除 localPosition（货架局部坐标），业务层只关心世界坐标。
 */

import type { RackConfig } from '@/config/warehouse.config'
import type { SlotLayout } from '@/utils/rackLayout'
import type { Vec3 } from './index'

/**
 * 货位状态
 * - EMPTY:     空闲，可入库
 * - OCCUPIED:  已占用，关联一件货物
 * - RESERVED:  预留，已被出库任务锁定但货物尚未取走
 * - ERROR:     异常（双货位扫码失败 / 货物错放等），需要人工介入
 */
export const SlotStatus = {
  EMPTY: 'empty',
  OCCUPIED: 'occupied',
  RESERVED: 'reserved',
  ERROR: 'error',
} as const
export type SlotStatus = (typeof SlotStatus)[keyof typeof SlotStatus]

/**
 * 设备运行状态
 * - RUNNING:    正常运行
 * - STOPPED:    已停止（计划停机 / 待机）
 * - ERROR:      故障，触发告警
 * - MAINTENANCE: 维护保养中
 */
export const DeviceStatus = {
  RUNNING: 'running',
  STOPPED: 'stopped',
  ERROR: 'error',
  MAINTENANCE: 'maintenance',
} as const
export type DeviceStatus = (typeof DeviceStatus)[keyof typeof DeviceStatus]

/** 设备类型：输送线 / 堆垛机 / 提升机 / 传感器 */
export type DeviceType = 'conveyor' | 'stacker' | 'lift' | 'sensor'

/**
 * 货位实体（数据层的最小业务单元）
 *
 * 几何字段继承自布局层，业务字段在此补充：
 * - status:    当前占用状态，驱动 P2-4 的颜色映射
 * - cargoId:   占用 / 预留状态下关联的货物 ID
 * - updatedAt: 最后一次状态变更的时间戳（ms），供超时告警与调试
 */
export interface Slot extends Omit<SlotLayout, 'localPosition'> {
  status: SlotStatus
  cargoId?: string
  updatedAt: number
}

/**
 * 货架实体
 *
 * 继承布局配置（id / area / rows / columns / layers / position / rotation），
 * 并补充 slotIds —— 数据层通过它建立「货架 → 货位」的从属关系，
 * 供按货架 / 区域聚合统计（如分区占用率）使用。
 */
export interface Rack extends RackConfig {
  slotIds: string[]
}

/**
 * 设备实体
 *
 * - metrics:    运行参数（键随设备类型而定：输送线转速、堆垛机高度、传感器读数）
 * - utilization: 利用率 0-1，P2-3 模拟器会使其波动，P2-7 概览面板展示
 */
export interface Device {
  id: string
  name: string
  type: DeviceType
  /** 世界坐标（用于 3D 定位与告警点位挂载） */
  position: Vec3
  status: DeviceStatus
  metrics: Record<string, number>
  /** 利用率，0-1 之间 */
  utilization: number
}
