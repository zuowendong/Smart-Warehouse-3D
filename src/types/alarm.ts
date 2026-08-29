/**
 * 告警类型定义（P2-1）
 *
 * 对应 AGENTS.md §4.5。告警是贯穿 3D 与 2D 的联动实体：
 *   - 3D 侧：position 定位告警点位，P3-5 渲染脉冲标记（AlarmMarker）
 *   - 2D 侧：alarms 列表驱动告警面板（P2-7），点击可反向聚焦 3D 点位
 *
 * 列表容量约定：store 只保留最近 MAX_ACTIVE_ALARMS 条（见
 * useWarehouseStore），防止模拟器长时间运行后无限增长。
 */

import type { Vec3 } from './index'

/** 告警级别（影响 UI 配色与 3D 标记动画强度） */
export const AlarmLevel = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const
export type AlarmLevel = (typeof AlarmLevel)[keyof typeof AlarmLevel]

/** 告警来源实体类型 */
export const AlarmSourceType = {
  SLOT: 'slot',
  DEVICE: 'device',
  AGV: 'agv',
  ZONE: 'zone',
} as const
export type AlarmSourceType = (typeof AlarmSourceType)[keyof typeof AlarmSourceType]

/**
 * 告警实体
 *
 * - sourceType + sourceId: 关联业务实体，驱动「列表点击 → 3D 聚焦」联动。
 *   sourceId 的取值随 sourceType 而定：slot ID / device ID / AGV ID / 区域代号
 * - position: 告警发生的世界坐标。冗余存储而非每次从实体反查：
 *   实体可能已移动 / 消失，告警点位应固定在事发位置
 * - acknowledged: 是否已被人工确认。未确认的告警在 3D 中持续脉冲，
 *   确认后动画停止（P2-4 / P3-5）
 */
export interface Alarm {
  id: string
  level: AlarmLevel
  sourceType: AlarmSourceType
  sourceId: string
  /** 人类可读的告警描述，直接展示在列表面板 */
  message: string
  /** 告警发生位置（世界坐标） */
  position: Vec3
  /** 触发时间戳（ms） */
  timestamp: number
  /** 是否已被人工确认 */
  acknowledged: boolean
}
