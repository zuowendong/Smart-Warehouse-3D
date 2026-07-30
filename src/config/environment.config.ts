/**
 * 环境配置（P1-3）
 *
 * 集中管理地面、仓库建筑、园区道路的尺寸与颜色参数，
 * 与 scene.config.ts（相机 / 雾效 / 光照 / 阴影）分工：
 *   - scene.config.ts     → 渲染管线与全局氛围参数
 *   - environment.config.ts → 场景实体（Ground / Building / Roads）的布局参数
 *
 * 所有数值单位均为 Three.js 世界单位。
 * 场景尺度约定：整个园区活动范围约 200x200，仓库主体 50x30，
 * 与 SHADOW_CONFIG 的阴影视锥（±60）、FOG_CONFIG（near 50 / far 200）相互匹配。
 */

/**
 * 地面配置
 *
 * - size: 地面平面边长（正方形）。200 与雾效 far（200）一致，
 *     地面边缘恰好完全没入雾色，不会出现"地面尽头"的硬边。
 * - color: 地面底色，深蓝灰与场景背景（#1a1a2e）同色系，
 *     由半球光的 groundColor 反弹给场景暗部。
 * - grid: 网格辅助线（gridHelper），模拟园区地坪分格线，同时给
 *     相机移动提供空间参照。
 *     - divisions: 分格数，200 / 40 = 每格 5 单位，与道路 / 建筑模数对齐
 *     - colorCenterLine: 中轴线颜色（略亮，标识园区坐标原点）
 *     - colorGrid: 普通格线颜色（低对比度，避免喧宾夺主）
 *     - y: 网格抬升高度，略高于地面与道路，防止共面 z-fighting 闪烁
 */
export const GROUND_CONFIG = {
  size: 200,
  color: '#20203a',
  grid: {
    divisions: 40,
    colorCenterLine: '#4a4a6e',
    colorGrid: '#2c2c48',
    y: 0.02,
  },
}

/**
 * 仓库建筑配置
 *
 * 建筑以世界原点为中心，由四面墙 + 屋顶构成：
 *
 * - width / depth: 建筑占地尺寸（X 向 50 x Z 向 30），在阴影视锥（±60）
 *     与相机初始视野内完整可见。
 * - wallHeight: 墙体高度。8 单位约对应现实 3 层货架高度，
 *     为 P1-4 货架系统预留竖向空间。
 * - wallThickness: 墙体厚度。0.5 让墙体在近景有真实体量感，
 *     远景不显臃肿。
 * - door: 正面（+Z 面）墙体预留的大门洞口，供后续 AGV / 货车进出动线使用。
 *     doorWidth 8 / doorHeight 5 足够容纳货车模型通过。
 * - wallColor / roofColor: 钢结构厂房常见的蓝灰色调，
 *     亮度取中偏亮（ACES 色调映射会整体压暗画面，底色需预留余量），
 *     与暖色主光（#fff4e5）形成冷暖对比，受光面 / 背光面层次分明。
 * - roofThickness: 屋顶板厚度，薄板即可（0.4），侧视时可见屋檐线脚。
 */
export const BUILDING_CONFIG = {
  width: 50,
  depth: 30,
  wallHeight: 8,
  wallThickness: 0.5,
  door: {
    width: 8,
    height: 5,
  },
  wallColor: '#5a729e',
  roofColor: '#41547e',
  roofThickness: 0.4,
}

/**
 * 园区道路配置
 *
 * 道路用 Plane + 深色沥青材质绘制，略高于地面、低于网格线：
 *   地面 y=0 → 道路 y=0.01 → 网格 y=0.02，三层错开消除 z-fighting。
 *
 * 布局（与建筑大门联动）：
 *   - main: 园区主干道，沿 X 轴横贯园区，位于建筑正面（+Z 侧）前方
 *       centerZ 25 / width 8 → 路面覆盖 z ∈ [21, 29]，不与建筑（z ≤ 15）重叠
 *   - entrance: 大门引道，从建筑正面墙（z=15）垂直接入主干道南边缘（z=21）
 *       长度 6 = 21 - 15，宽度 10 略宽于门洞（8），预留转弯余量
 *
 * 两段路面首尾相接、互不重叠，避免同层平面交叠产生闪烁。
 */
export const ROAD_CONFIG = {
  color: '#2b2b3d',
  y: 0.01,
  main: {
    length: 160,
    width: 8,
    centerZ: 25,
  },
  entrance: {
    length: 6,
    width: 10,
    centerZ: 18,
  },
}
