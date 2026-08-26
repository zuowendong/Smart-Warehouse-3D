/**
 * 加载过渡界面（P1-6）
 *
 * 在 3D 场景 WebGL 上下文初始化期间覆盖在画面上的过渡层。
 * 应用启动时 useUIStore.loading 默认为 true，LoadingScreen 立即显示；
 * Canvas 的 onCreated 回调触发 setLoaded() 后 loading 变为 false，
 * 本组件执行 300ms 淡出动画再卸载 DOM，避免画面"闪现"的生硬切换。
 *
 * 当前场景无异步资源加载（GLTF / 贴图），onCreated 触发即代表可交互；
 * P2 起接入模型加载后，loading 的切换时机可改为 useProgress 的 done 事件。
 */

import { useEffect, useState } from 'react'

interface LoadingScreenProps {
  /** 是否正在加载 */
  loading: boolean
}

export default function LoadingScreen({ loading }: LoadingScreenProps) {
  /*
   * visible 控制 DOM 挂载 / 卸载：
   *   loading=true  → visible=true，面板常驻
   *   loading=false → 触发淡出动画，300ms 后 visible=false 卸载 DOM
   * 两个状态分离是为了让 CSS transition 有时间跑完再移除元素。
   */
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => setVisible(false), 300)
      return () => clearTimeout(timer)
    }
  }, [loading])

  if (!visible) return null

  return (
    <div className={`loading-screen${loading ? '' : ' loading-screen--fade-out'}`}>
      <div className="loading-screen__spinner" />
      <p className="loading-screen__text">场景初始化中…</p>
    </div>
  )
}
