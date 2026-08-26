/**
 * 顶部导航栏（P1-7）
 *
 * 数字孪生大屏的标准布局组件：左侧品牌标识 + 右侧视图操作按钮。
 * 屋顶显隐切换按钮从 P1-3 的悬浮控件迁入此处，统一管理视图层操作入口。
 *
 * 后续阶段将在此扩展：视图模式切换（俯瞰 / 漫游）、图层筛选等。
 */

import { useUIStore } from '@/store/useUIStore'

export default function Header() {
  /*
   * 分别订阅状态与 action 两个切片：
   * roofVisible 驱动按钮文案，toggleRoof 供点击调用。
   * action 引用永远稳定，不会引发多余重渲染。
   */
  const roofVisible = useUIStore((state) => state.roofVisible)
  const toggleRoof = useUIStore((state) => state.toggleRoof)

  return (
    <header className="header">
      <div className="header__brand">
        <span className="header__brand-mark" />
        <span className="header__brand-text">智慧仓库 3D 数字孪生系统</span>
      </div>

      <div className="header__actions">
        <button type="button" className="header__btn" onClick={toggleRoof}>
          {roofVisible ? '隐藏屋顶' : '显示屋顶'}
        </button>
      </div>
    </header>
  )
}
