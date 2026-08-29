/**
 * 全局通用类型与类型层出口（P2-1）
 *
 * 目录约定（对应 AGENTS.md §3 目录规划）：
 *   - index.ts      → 通用类型（Vec3 等）+ 统一出口，外部统一从 '@/types' 引入
 *   - warehouse.ts  → 货位 / 货架 / 设备（Slot / Rack / Device）
 *   - vehicle.ts    → AGV / 园区货车（AGV / Truck）
 *   - alarm.ts      → 告警（Alarm）
 *
 * 统一出口的好处：调用方写 `import type { Slot, AGV } from '@/types'`，
 * 文件内部的拆分调整（合并 / 改名）不影响使用方。
 */

/**
 * 三维向量（世界坐标 / 位移 / 尺寸复用同一类型）
 *
 * 不直接用 three 的 Vector3：类型层保持纯数据（可序列化、可 JSON 对比），
 * 到渲染层再交给 three。数字三元组与 R3F 的 position 属性天然兼容。
 */
export type Vec3 = [number, number, number]

/** 实体唯一标识（货位 / 设备 / AGV / 告警共用） */
export type EntityId = string

/** 毫秒时间戳（Date.now() 产物） */
export type Timestamp = number

/*
 * 业务类型统一出口（避免使用方深路径引入）
 *
 * SlotStatus / DeviceStatus / AGVStatus 等是「const 对象 + 同名类型」的双身份
 * 符号，单条 export 即可同时再导出值与类型；纯接口则用 export type。
 */
export { SlotStatus, DeviceStatus } from './warehouse'
export type { Slot, Rack, Device, DeviceType } from './warehouse'

export { AGVStatus, TruckStatus } from './vehicle'
export type { AGV, Truck } from './vehicle'

export { AlarmLevel, AlarmSourceType } from './alarm'
export type { Alarm } from './alarm'
