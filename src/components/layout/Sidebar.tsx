/**
 * 左侧功能菜单（P1-7 建立，P2-1 激活）
 *
 * 数字孪生大屏的导航侧边栏，列出 AGENTS.md 中规划的六个核心业务场景。
 * P2-1 起接入 useUIStore.activeView：点击菜单项切换激活视图
 * （再次点击同一项收起），菜单高亮实时同步。
 *
 * 各视图对应的面板内容自 P2-7 起逐步填充（OverviewPanel /
 * AlarmPanel / DevicePanel 等，覆盖在 3D 场景上层）。
 */

import { useUIStore, type SidebarViewId } from '@/store/useUIStore'

/** 菜单项定义（对应 AGENTS.md §1.2 核心业务场景，ID 与 SIDEBAR_VIEWS 对齐） */
const MENU_ITEMS: Array<{ id: SidebarViewId; label: string; desc: string }> = [
  { id: 'overview', label: '仓库概览', desc: '货位占用率 / 设备运行概况' },
  { id: 'slots', label: '货位管理', desc: '货位状态映射与查询' },
  { id: 'agv', label: 'AGV 调度', desc: '小车路径与实时位置' },
  { id: 'devices', label: '设备监控', desc: '输送线 / 堆垛机 / 提升机' },
  { id: 'vehicles', label: '车辆管理', desc: '园区车辆进出与车位' },
  { id: 'alarms', label: '告警事件', desc: '告警列表与点位联动' },
]

export default function Sidebar() {
  /*
   * 订阅激活视图与切换 action 两个切片：
   * activeView 驱动菜单高亮，toggleView 供点击调用。
   * action 引用永远稳定，不会引发多余重渲染。
   */
  const activeView = useUIStore((state) => state.activeView)
  const toggleView = useUIStore((state) => state.toggleView)

  return (
    <aside className="sidebar">
      <nav className="sidebar__nav">
        <ul className="sidebar__menu">
          {MENU_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={
                  activeView === item.id
                    ? 'sidebar__menu-item sidebar__menu-item--active'
                    : 'sidebar__menu-item'
                }
                onClick={() => toggleView(item.id)}
              >
                <span className="sidebar__menu-label">{item.label}</span>
                <span className="sidebar__menu-desc">{item.desc}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar__footer">
        <span className="sidebar__version">v0.2.0 · Phase 2</span>
      </div>
    </aside>
  )
}
