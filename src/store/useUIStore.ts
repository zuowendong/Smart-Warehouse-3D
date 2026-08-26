/**
 * UI 面板状态 Store（zustand）
 *
 * 管理 2D UI 层的交互状态（面板开关、视图选项、加载状态等），与 3D 业务数据
 * （useWarehouseStore）、3D 场景交互状态（useSceneStore）分离。
 *
 * P1-3 阶段引入第一个 UI 状态：屋顶显隐开关。
 *   - 2D 按钮（Header.tsx 中的视图切换按钮）调用 toggleRoof 修改状态
 *   - 3D 组件（Building.tsx）订阅 roofVisible 决定是否渲染屋顶
 * 这是项目首次打通 "UI 层 → Store → 渲染层" 的单向数据流。
 *
 * P1-6 阶段新增加载状态：Scene 的 onCreated 回调触发 setLoaded() 后，
 * App 层的 LoadingScreen 淡出消失。
 *
 * P1-7 阶段新增侧边栏折叠状态：为后续面板内容填充预留交互入口。
 *
 * 后续阶段将在此扩展：面板开关、告警列表展开状态等。
 */

import { create } from 'zustand'

interface UIState {
  /** 仓库屋顶是否可见（隐藏后可俯瞰室内货架布局） */
  roofVisible: boolean

  /** 切换屋顶显隐 */
  toggleRoof: () => void

  /** 场景是否正在加载（onCreated 前为 true） */
  loading: boolean

  /** 标记场景加载完成（由 Scene.tsx 的 onCreated 调用） */
  setLoaded: () => void
}

export const useUIStore = create<UIState>((set) => ({
  /*
   * 默认隐藏屋顶。
   * P1-3 时室内只有一个占位立方体，默认显示屋顶展示建筑完整外观；
   * P1-4 货架系统落地后，室内才是场景的业务主体，改为默认隐藏，
   * 初次加载即以俯瞰视角直达货位布局（数字孪生大屏的常见默认视图），
   * 需看建筑外观时再手动开启。
   */
  roofVisible: false,

  toggleRoof: () => set((state) => ({ roofVisible: !state.roofVisible })),

  /*
   * 默认 loading=true：应用启动时立即显示加载过渡层，
   * 等 Canvas 的 onCreated 回调触发后切换为 false，
   * LoadingScreen 组件检测到 false 后执行淡出动画再卸载。
   */
  loading: true,

  setLoaded: () => set({ loading: false }),
}))
