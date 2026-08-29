/**
 * 3D 场景交互状态 Store（zustand，P2-1）
 *
 * 管理「用户此刻在看什么 / 操作什么」的视图焦点状态，与业务数据
 * （useWarehouseStore）、UI 面板状态（useUIStore）三分归口。
 * 对应 AGENTS.md §4.6 的 SceneState 设计。
 *
 * ── 实体 ID 全局唯一约定 ──────────────────────────────────────────
 *
 * 三类 ID 共用字符串命名空间，靠前缀区分且互相不冲突：
 *   slot-{area}-{row}-{column}-{layer}（P1-4 布局层生成）
 *   agv-* / device-*（P2-2 数据层生成）
 *   alarm-*（P2-3 模拟器生成）
 * 因此 selectedId 等字段无需附带实体类型字段，单个字符串即可定位实体。
 * P2-2 / P2-3 生成 ID 时必须遵守该前缀约定。
 *
 * ── 典型联动流（本 Store 是枢纽）──────────────────────────────────
 *
 *   渲染层：指针移入货位 → setHovered(id) → 该货位高亮（P2-4）
 *   渲染层：点击货位     → setSelected(id) → DetailPanel 展示详情（P2-7）
 *   UI 层：  点击告警行  → focusOn(id, position) → 相机飞行聚焦（P3-7）
 *   UI 层：  点击空白处  → setSelected(null) → 关闭详情面板
 */

import { create } from 'zustand'
import type { Vec3 } from '@/types'

interface SceneState {
  /** 当前选中实体 ID（点击拾取，全局唯一，见文件头前缀约定） */
  selectedId: string | null
  /** 当前悬停实体 ID（指针高亮；高频触发，见 setHovered 说明） */
  hoveredId: string | null
  /** 相机聚焦实体 ID（聚焦期间有效，配合 cameraTarget 使用） */
  focusedId: string | null
  /** 相机飞行目标点（世界坐标）；P3-7 CameraController 的插值终点 */
  cameraTarget: Vec3 | null

  /* ---- Actions ---- */

  /** 设置 / 清除选中实体（幂等：ID 未变化时不触发订阅通知） */
  setSelected: (id: string | null) => void
  /**
   * 设置 / 清除悬停实体
   *
   * 悬停由指针移动触发、频率高，故做同值守卫：指针在同一实体上移动时
   * 重复调用不再 set，订阅者保持静默。清除（null）同样幂等。
   */
  setHovered: (id: string | null) => void
  /**
   * 聚焦实体
   *
   * target 由调用方提供（其手上必有实体数据：告警行有 alarm.position、
   * 货位行有 slot.position）。Store 不反查业务数据 —— 保持三个 store
   * 之间零依赖，数据查找是调用方（或 P3-7 的 CameraController）的职责。
   * 传入的坐标做防御性拷贝，杜绝外部原地修改污染状态。
   */
  focusOn: (id: string, target: Vec3) => void
  /** 退出聚焦（清除 focusedId 与 cameraTarget） */
  clearFocus: () => void
}

export const useSceneStore = create<SceneState>((set, get) => ({
  selectedId: null,
  hoveredId: null,
  focusedId: null,
  cameraTarget: null,

  setSelected: (id) => {
    if (get().selectedId === id) return
    set({ selectedId: id })
  },

  setHovered: (id) => {
    if (get().hoveredId === id) return
    set({ hoveredId: id })
  },

  focusOn: (id, target) =>
    set({
      focusedId: id,
      cameraTarget: [target[0], target[1], target[2]],
    }),

  clearFocus: () => set({ focusedId: null, cameraTarget: null }),
}))
