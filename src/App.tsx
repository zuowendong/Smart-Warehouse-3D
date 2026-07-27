/**
 * 应用根组件
 *
 * Phase 1-1 阶段：引入 Scene 3D 场景根组件，替代 Phase 0 的占位立方体。
 *
 * 职责：作为应用布局入口，编排 3D 场景与后续阶段的 2D UI 面板。
 * 当前阶段仅渲染全屏 3D 场景，后续将叠加 Header / Sidebar / 面板等 UI 层。
 */

import Scene from '@/three/Scene'
import './App.css'

export default function App() {
  return (
    <div className="app">
      {/* 3D 渲染层：智慧仓库数字孪生场景 */}
      <Scene />
    </div>
  )
}
