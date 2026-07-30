/**
 * 园区道路组件（P1-3）
 *
 * 用 Plane + 深色沥青材质在地面上绘制园区道路，包含两段：
 *   1. 主干道：沿 X 轴横贯园区，位于建筑正面（+Z 侧）前方
 *   2. 大门引道：从建筑大门垂直接入主干道，供后续车辆进出动线使用
 *
 * 分层防闪烁（z-fighting）策略：
 *   地面 y=0 → 道路 y=0.01 → 网格线 y=0.02，三层高度错开；
 *   道路材质额外开启 polygonOffset，在深度缓冲中主动后移地面片元，
 *   即使远距离下深度精度下降，路面与地面也不会互相穿插闪烁。
 *
 * 布局参数从 environment.config.ts 的 ROAD_CONFIG 读取。
 */

import { ROAD_CONFIG } from '@/config/environment.config'

const { color, y, main, entrance } = ROAD_CONFIG

/**
 * 道路面片通用材质属性
 *
 * polygonOffset: 渲染该材质时对片元深度值附加偏移，
 * factor/units 取负值表示"拉近"路面深度，确保路面稳定压在地面之上。
 */
const roadMaterialProps = {
  color,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
}

export default function Roads() {
  return (
    <group>
      {/*
       * 园区主干道
       * planeGeometry args: [X 向长度, Z 向宽度]（旋转 -90° 后）
       * 160x8 沿 X 轴横贯园区，中心线位于 z=25（建筑正面前方 10 单位），
       * 路面覆盖 z ∈ [21, 29]，与建筑（z ≤ 15）不重叠。
       * receiveShadow: 接收路过车辆 / 建筑的投影。
       */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, main.centerZ]} receiveShadow>
        <planeGeometry args={[main.length, main.width]} />
        <meshStandardMaterial {...roadMaterialProps} />
      </mesh>

      {/*
       * 大门引道
       * 10x6 从建筑正面墙（z=15）垂直延伸至主干道南边缘（z=21），
       * 中心 z=18 恰好使两段路面首尾相接、互不交叠。
       * 宽度 10 略宽于门洞（8），为车辆转弯预留余量。
       */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, entrance.centerZ]} receiveShadow>
        <planeGeometry args={[entrance.width, entrance.length]} />
        <meshStandardMaterial {...roadMaterialProps} />
      </mesh>
    </group>
  )
}
