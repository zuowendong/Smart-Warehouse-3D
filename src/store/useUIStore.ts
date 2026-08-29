/**
 * UI 面板状态 Store（zustand）
 *
 * 管理 2D UI 层的交互状态（面板开关、视图选项、过滤条件、加载状态等），
 * 与 3D 业务数据（useWarehouseStore）、3D 场景交互状态（useSceneStore）分离。
 *
 * P1-3 阶段引入第一个 UI 状态：屋顶显隐开关。
 *   - 2D 按钮（Header.tsx 中的视图切换按钮）调用 toggleRoof 修改状态
 *   - 3D 组件（Building.tsx）订阅 roofVisible 决定是否渲染屋顶
 * 这是项目首次打通 "UI 层 → Store → 渲染层" 的单向数据流。
 *
 * P1-6 阶段新增加载状态：Scene 的 onCreated 回调触发 setLoaded() 后，
 * App 层的 LoadingScreen 淡出消失。
 *
 * P1-7 阶段搭建布局骨架（Header / Sidebar / StatusBar），侧边栏为占位。
 *
 * P2-1 阶段激活侧边栏导航 + 引入过滤条件：
 *   - activeView：Sidebar 菜单的选中项（null = 无激活面板）。
 *     对应 AGENTS.md 的「面板开关」需求；P2-7 起各 Panel 组件
 *     依据 activeView 决定是否渲染。
 *   - slotStatusFilter：货位状态过滤（P2-4 货位管理视图的核心筛选，
 *     'all' 或四种 SlotStatus 之一；3D 侧据此对未命中状态的货位降暗）。
 *
 * 后续阶段将在此扩展：告警级别过滤、模拟控制（运行 / 暂停 / 倍速，P2-8）等。
 */

import { create } from 'zustand'
import type { SlotStatus } from '@/types'

/**
 * 侧边栏业务视图 ID
 *
 * 与 Sidebar.tsx 的菜单项一一对应（AGENTS.md §1.2 六大核心场景）。
 * 用 const 数组而非 enum：本工程 tsconfig 开启 erasableSyntaxOnly，
 * enum 属于不可擦除语法（见 types/warehouse.ts 头注释的统一约定）。
 *
 * 注意索引写法：const 数组取字面量联合要用 (typeof X)[number]；
 * 若用 keyof typeof 会把数组原型方法名（map / values 等）一并纳入索引，
 * 把方法签名混进类型联合。keyof typeof 只适用于 const 对象。
 */
export const SIDEBAR_VIEWS = [
  'overview',
  'slots',
  'agv',
  'devices',
  'vehicles',
  'alarms',
] as const

export type SidebarViewId = (typeof SIDEBAR_VIEWS)[number]

/** 货位状态过滤条件：'all' 或具体状态 */
export type SlotStatusFilter = SlotStatus | 'all'

interface UIState {
  /** 仓库屋顶是否可见（隐藏后可俯瞰室内货架布局） */
  roofVisible: boolean

  /** 切换屋顶显隐 */
  toggleRoof: () => void

  /** 场景是否正在加载（onCreated 前为 true） */
  loading: boolean

  /** 标记场景加载完成（由 Scene.tsx 的 onCreated 调用） */
  setLoaded: () => void

  /** 当前激活的业务视图（Sidebar 选中项），null 表示无激活面板 */
  activeView: SidebarViewId | null

  /**
   * 切换激活视图
   *
   * toggle 语义：点击已激活的视图 → 收起（置 null）；点击其他视图 → 切换。
   * 面板内容的渲染与关闭都由 activeView 单一字段驱动，无独立 open/close 状态。
   */
  toggleView: (view: SidebarViewId) => void

  /** 货位状态过滤条件（P2-4 货位管理视图使用） */
  slotStatusFilter: SlotStatusFilter

  /** 设置货位状态过滤条件（幂等：值未变化时不触发订阅通知） */
  setSlotStatusFilter: (filter: SlotStatusFilter) => void
}

export const useUIStore = create<UIState>((set, get) => ({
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

  /*
   * 默认 null：P2-1 尚无面板内容（P2-7 起逐步落地），
   * 侧边栏点击可切换激活态高亮，验证导航数据流已通。
   */
  activeView: null,

  toggleView: (view) =>
    set((state) => ({ activeView: state.activeView === view ? null : view })),

  slotStatusFilter: 'all',

  setSlotStatusFilter: (filter) => {
    if (get().slotStatusFilter === filter) return
    set({ slotStatusFilter: filter })
  },
}))
