/**
 * 底部状态栏（P1-7）
 *
 * 数字孪生大屏的底部信息条，展示系统运行状态与场景概要数据。
 * 当前为静态占位内容，后续阶段将接入实时数据流
 * （货位占用率、AGV 在线数、未处理告警数等）。
 */

import { TOTAL_SLOT_COUNT, TOTAL_FRAME_COUNT } from '@/utils/rackLayout'

export default function StatusBar() {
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
      </div>

      <div className="status-bar__right">
        <span className="status-bar__text">Smart Warehouse 3D</span>
      </div>
    </footer>
  )
}
