/**
 * 左侧功能菜单（P1-7）
 *
 * 数字孪生大屏的导航侧边栏，列出 AGENTS.md 中规划的六个核心业务场景，
 * 当前为占位状态（菜单项不可交互），为 P2 / P3 面板内容填充预留布局骨架。
 *
 * 后续阶段将逐步激活：点击菜单项 → 打开对应 Panel（OverviewPanel /
 * AlarmPanel / DevicePanel 等）覆盖在 3D 场景上层。
 */

/** 菜单项定义（对应 AGENTS.md §1.2 核心业务场景） */
const MENU_ITEMS = [
  { id: 'overview', label: '仓库概览', desc: '货位占用率 / 设备运行概况' },
  { id: 'slots', label: '货位管理', desc: '货位状态映射与查询' },
  { id: 'agv', label: 'AGV 调度', desc: '小车路径与实时位置' },
  { id: 'devices', label: '设备监控', desc: '输送线 / 堆垛机 / 提升机' },
  { id: 'vehicles', label: '车辆管理', desc: '园区车辆进出与车位' },
  { id: 'alarms', label: '告警事件', desc: '告警列表与点位联动' },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <nav className="sidebar__nav">
        <ul className="sidebar__menu">
          {MENU_ITEMS.map((item) => (
            <li key={item.id} className="sidebar__menu-item sidebar__menu-item--disabled">
              <span className="sidebar__menu-label">{item.label}</span>
              <span className="sidebar__menu-desc">{item.desc}</span>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar__footer">
        <span className="sidebar__version">v0.1.0 · Phase 1</span>
      </div>
    </aside>
  )
}
