/**
 * 应用根组件
 *
 * Phase 1-7 阶段：搭建数字孪生大屏的标准布局骨架 ——
 *   顶部 Header（品牌 + 视图操作）+ 左侧 Sidebar（功能菜单占位）
 *   + 中央 3D 场景 + 底部 StatusBar（系统状态概要）。
 *
 * 屋顶显隐按钮从 P1-3 的悬浮控件迁入 Header，悬浮控件层正式移除。
 * 加载过渡界面（LoadingScreen）覆盖全屏，由 useUIStore.loading 驱动淡出。
 *
 * 职责：作为应用布局入口，编排 2D UI 层与 3D 渲染层的空间关系。
 */

import Scene from '@/three/Scene'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import StatusBar from '@/components/layout/StatusBar'
import LoadingScreen from '@/components/common/LoadingScreen'
import { useUIStore } from '@/store/useUIStore'
import './App.css'

export default function App() {
  /*
   * 订阅 loading 状态：应用启动时 loading=true，LoadingScreen 全屏覆盖；
   * Canvas onCreated 回调触发 setLoaded() 后 loading=false，LoadingScreen 淡出。
   */
  const loading = useUIStore((state) => state.loading)

  return (
    <div className="app">
      {/* 顶部导航栏：品牌标识 + 视图切换按钮 */}
      <Header />

      {/* 主体区域：左侧菜单 + 中央 3D 场景 */}
      <div className="app__main">
        <Sidebar />
        <main className="app__scene">
          {/* 3D 渲染层：智慧仓库数字孪生场景 */}
          <Scene />
        </main>
      </div>

      {/* 底部状态栏：系统运行状态 + 场景概要数据 */}
      <StatusBar />

      {/* 加载过渡层：覆盖全屏，loading 结束后淡出 */}
      <LoadingScreen loading={loading} />
    </div>
  )
}
