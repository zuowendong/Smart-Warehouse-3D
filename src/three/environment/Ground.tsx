/**
 * 地面组件（P1-3）
 *
 * 取代 P1-1/P1-2 阶段的占位地面，由两部分组成：
 *   1. 地面平面：200x200 大尺寸 Plane，接收全场景阴影
 *   2. 网格线（gridHelper）：模拟园区地坪分格线，为相机移动提供空间参照
 *
 * 所有尺寸 / 颜色参数从 environment.config.ts 的 GROUND_CONFIG 读取。
 */

import { GROUND_CONFIG } from '@/config/environment.config'

export default function Ground() {
  return (
    <group>
      {/*
       * 地面平面
       * PlaneGeometry 默认竖立在 XY 平面，绕 X 轴旋转 -90° 使其水平（法线朝上）。
       * receiveShadow: 接收建筑、货架、AGV 等所有实体投下的阴影。
       * 材质用 meshStandardMaterial 参与 PBR 光照计算，
       * 深蓝灰底色与背景 / 雾色同色系，边缘在雾效中自然淡出。
       */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[GROUND_CONFIG.size, GROUND_CONFIG.size]} />
        <meshStandardMaterial color={GROUND_CONFIG.color} />
      </mesh>

      {/*
       * 网格线 GridHelper
       * args: [边长, 分格数, 中轴线颜色, 普通格线颜色]
       * 200 / 40 = 每格 5 单位，与道路宽度、建筑尺寸的模数对齐。
       * position-y 抬升 0.02，高于地面（y=0）与道路（y=0.01），
       * 避免共面渲染产生 z-fighting 闪烁。
       */}
      <gridHelper
        args={[
          GROUND_CONFIG.size,
          GROUND_CONFIG.grid.divisions,
          GROUND_CONFIG.grid.colorCenterLine,
          GROUND_CONFIG.grid.colorGrid,
        ]}
        position-y={GROUND_CONFIG.grid.y}
      />
    </group>
  )
}
