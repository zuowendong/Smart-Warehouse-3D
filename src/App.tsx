/**
 * 应用根组件
 *
 * Phase 1-3 阶段：在全屏 3D 场景上叠加第一个 UI 控件 —— 屋顶显隐切换按钮，
 * 首次打通 "UI 层 → Store（zustand）→ 渲染层" 的单向数据流。
 *
 * 职责：作为应用布局入口，编排 3D 场景与 2D UI 层。
 * 悬浮按钮为临时控件，P1-7 搭建 Header 后将迁入顶部导航栏。
 */

import Scene from '@/three/Scene'
import { useUIStore } from '@/store/useUIStore'
import './App.css'

export default function App() {
  /*
   * 分别订阅状态与 action 两个切片：
   * roofVisible 驱动按钮文案，toggleRoof 供点击调用。
   * action 引用永远稳定，不会引发多余重渲染。
   */
  const roofVisible = useUIStore((state) => state.roofVisible)
  const toggleRoof = useUIStore((state) => state.toggleRoof)

  return (
    <div className="app">
      {/* 3D 渲染层：智慧仓库数字孪生场景 */}
      <Scene />

      {/*
       * 悬浮控件层：屋顶显隐切换
       * 点击后修改 useUIStore.roofVisible，
       * Building 组件订阅该状态并条件渲染屋顶 mesh。
       */}
      <div className="scene-controls">
        <button type="button" onClick={toggleRoof}>
          {roofVisible ? '🏠 隐藏屋顶' : '🏠 显示屋顶'}
        </button>
      </div>
    </div>
  )
}
