/**
 * 底部状态栏（P1-7 建立，P2-1 接入实时数据）
 *
 * 数字孪生大屏的底部信息条，展示系统运行状态与仓库核心指标。
 * P2-1 起订阅 useWarehouseStore 的派生统计（selectXxx 选择器）：
 *   - 货位占用率（slotStats 增量维护，占用 + 预留 计入库容占用）
 *   - AGV 在线数（非故障台数 / 总数）
 *   - 未处理告警数
 *
 * 降级策略：P2-2 初始数据灌入之前（initialized=false），
 * 指标位显示占位符「--」，静态布局信息（货架 / 货位数）照常展示。
 */

import { TOTAL_FRAME_COUNT, TOTAL_SLOT_COUNT } from '@/utils/rackLayout'
import {
  selectAGVOnline,
  selectAGVTotal,
  selectActiveAlarmCount,
  selectInitialized,
  selectSlotStats,
  useWarehouseStore,
} from '@/store/useWarehouseStore'

export default function StatusBar() {
  const initialized = useWarehouseStore(selectInitialized)
  const slotStats = useWarehouseStore(selectSlotStats)
  const agvTotal = useWarehouseStore(selectAGVTotal)
  const agvOnline = useWarehouseStore(selectAGVOnline)
  const activeAlarms = useWarehouseStore(selectActiveAlarmCount)

  return (
    <footer className="status-bar">
      <div className="status-bar__left">
        <span className="status-bar__indicator" />
        <span className="status-bar__text">系统运行中</span>
      </div>

      <div className="status-bar__center">
        <span className="status-bar__metric">
          货架 4 组 · 货位 {TOTAL_SLOT_COUNT} · 钢架构件 {TOTAL_FRAME_COUNT}
        </span>
        <span className="status-bar__metric">
          占用率{' '}
          {initialized ? `${(slotStats.occupancyRate * 100).toFixed(1)}%` : '--'}
        </span>
        <span className="status-bar__metric">
          AGV {initialized ? `${agvOnline}/${agvTotal}` : '--'}
        </span>
        <span className="status-bar__metric">
          告警 {initialized ? activeAlarms : '--'}
        </span>
      </div>

      <div className="status-bar__right">
        <span className="status-bar__text">Smart Warehouse 3D</span>
      </div>
    </footer>
  )
}
