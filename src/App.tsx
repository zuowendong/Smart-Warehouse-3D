/**
 * 应用根组件
 *
 * Phase 2-2 阶段：接入数据层启动引导（useSimulation）——
 * 应用挂载后自动灌入初始模拟数据，StatusBar 指标从占位符（--）
 * 变为实时数字，首次跑通“数据层 → Store → UI 层”完整链路。
 *
 * 布局骨架沿用 Phase 1-7：顶部 Header（品牌 + 视图操作）+ 左侧
 * Sidebar（功能菜单）+ 中央 3D 场景 + 底部 StatusBar（系统状态概要）。
 * 加载过渡界面（LoadingScreen）覆盖全屏，由 useUIStore.loading 驱动淡出。
 *
 * 职责：作为应用布局入口，编排 2D UI 层与 3D 渲染层的空间关系。
 */

import Scene from '@/three/Scene'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import StatusBar from '@/components/layout/StatusBar'
import LoadingScreen from '@/components/common/LoadingScreen'
import { useSimulation } from '@/hooks/useSimulation'
import { useUIStore } from '@/store/useUIStore'
import './App.css'

export default function App() {
  /*
   * 数据层启动引导：生成初始模拟数据并灌入 store。
   * 实时模拟器（随时间演进）后续也由该 Hook 统一管理生命周期。
   */
  useSimulation()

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
