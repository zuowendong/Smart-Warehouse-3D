/**
 * UI 面板状态 Store（zustand）
 *
 * 管理 2D UI 层的交互状态（面板开关、视图选项等），与 3D 业务数据
 * （useWarehouseStore）、3D 场景交互状态（useSceneStore）分离。
 *
 * P1-3 阶段引入第一个 UI 状态：屋顶显隐开关。
 *   - 2D 按钮（App.tsx 中的悬浮控件）调用 toggleRoof 修改状态
 *   - 3D 组件（Building.tsx）订阅 roofVisible 决定是否渲染屋顶
 * 这是项目首次打通 "UI 层 → Store → 渲染层" 的单向数据流。
 *
 * 后续阶段将在此扩展：面板开关、告警列表展开状态等。
 */

import { create } from 'zustand'

interface UIState {
  /** 仓库屋顶是否可见（隐藏后可俯瞰室内货架布局） */
  roofVisible: boolean

  /** 切换屋顶显隐 */
  toggleRoof: () => void
}

export const useUIStore = create<UIState>((set) => ({
  // 默认显示屋顶：初始视角展示完整建筑外观
  roofVisible: true,

  toggleRoof: () => set((state) => ({ roofVisible: !state.roofVisible })),
}))
