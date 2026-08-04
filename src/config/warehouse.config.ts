/**
 * 仓库业务配置（P1-4）
 *
 * 集中管理货架系统的全部布局参数（货位尺寸、间隙、钢架构件规格、四组货架的
 * 区域划分与基准坐标），与已有两份配置分工如下：
 *   - scene.config.ts       → 渲染管线与全局氛围（相机 / 雾效 / 光照 / 阴影）
 *   - environment.config.ts → 场景外壳（地面 / 建筑 / 道路）的布局参数
 *   - warehouse.config.ts   → 仓库内部业务实体（货架 / 货位）的布局参数
 *
 * 所有数值单位均为 Three.js 世界单位。
 *
 * 布局与建筑的尺度关系（BUILDING_CONFIG: 50 x 30，墙厚 0.5）：
 *   室内可用范围 X ∈ [-24.5, 24.5]、Z ∈ [-14.5, 14.5]，本配置据此划分：
 *
 *        ┌──────────── 后墙（-Z）────────────┐
 *        │  ┌────── A ──────┐┃┌────── B ─────┐│   ← 后排货架（z = -7.5）
 *        │                  ┃                 │
 *        │ ═══════════ 横向巷道 ═════════════ │   ← 横巷（z ∈ [-3.9, 3.9]）
 *        │                  ┃                 │
 *        │  ┌────── C ──────┐┃┌────── D ─────┐│   ← 前排货架（z = +7.5）
 *        └──────────── 门洞（+Z）────────────┘
 *                        ↑ 主巷道（X ∈ [-4, 4]），宽度与门洞（8）对齐
 *
 *   - 主巷道正对大门，宽 8 与门洞同宽，是后续 AGV / 货车的进出主动线
 *   - 横向巷道宽 7.8，连通四个区域，构成"十"字形通行骨架
 *   - 货架与墙体间保留环形边巷：X 向 2.5、Z 向 3.4
 */

/**
 * 单个货位（Slot）的净尺寸
 *
 * 货位是仓库的最小业务单元，对应现实中一个托盘位。
 * - width:  X 向宽度，沿货架长度（巷道）方向
 * - height: Y 向净高，货位可容纳货物的高度
 * - depth:  Z 向进深，沿货架进深方向
 * 1.6 x 1.4 x 1.6 约对应现实 1.2m 标准托盘位放大后的观感比例：
 * 单个货位在初始视角（相机距场景中心约 73 单位）下仍能被清晰分辨。
 */
export const SLOT_SIZE = {
  width: 1.6,
  height: 1.4,
  depth: 1.6,
}

/**
 * 货位间隙
 *
 * 相邻货位（列方向与排方向）之间预留的空隙。
 * 作用有二：
 *   1. 视觉上让货位彼此分离，成千上万个货位不会糊成一整块实体；
 *   2. 为 P2-4 的状态色映射留出"缝隙"，相邻不同状态的货位边界清晰可辨。
 * 0.2 是"看得出分隔但不显松散"的取值。
 */
export const SLOT_GAP = 0.2

/**
 * 货架钢架构件规格
 *
 * 货架框架由三类构件搭成（均用 BoxGeometry）：
 * - postSize:       立柱截面边长（正方形截面）。0.16 在远景不至于消失、
 *                   近景不显笨重。
 * - beamHeight:     纵向横梁的截面高度。横梁沿货架长度方向通长布置，
 *                   构成货架朝向巷道的"立面"。
 * - deckThickness:  搁板厚度。每排每层一块通长搁板，承托该排货位。
 *                   取值小于 beamHeight，使横梁在立面上略微凸出，层次分明。
 * - baseHeight:     底层搁板离地高度，模拟货架底部的地脚 / 底梁空间，
 *                   同时避免最底层货位直接压在地面上产生共面闪烁。
 * - color:          钢架配色。取比墙体（#5a729e）更亮更灰的钢蓝色，
 *                   在墙体背景前能"跳"出来（ACES 色调映射会整体压暗画面，
 *                   故底色预留亮度余量，见 p1-3.md 调优记录）。
 */
export const RACK_FRAME = {
  postSize: 0.16,
  beamHeight: 0.16,
  deckThickness: 0.12,
  baseHeight: 0.2,
  color: '#7e8cae',
}

/**
 * 货位占位体统一配色（P1-4 临时）
 *
 * 本阶段只搭骨架、不接数据，全部货位使用同一种中性浅灰蓝，
 * 仅表达"这里有一个货位"。P2-4 起改为按 SlotStatus 映射颜色
 * （空闲=绿 / 占用=红 / 预留=黄 / 异常=闪烁红）。
 */
export const SLOT_PLACEHOLDER_COLOR = '#b9c4dc'

/** 单组货架的配置项 */
export interface RackConfig {
  /** 货架唯一标识 */
  id: string
  /** 所属区域代号，同时作为货位 ID 的组成部分 */
  area: string
  /** 排数：沿货架进深（Z）方向的货位排数 */
  rows: number
  /** 列数：沿货架长度（X）方向的货位列数 */
  columns: number
  /** 层数：竖向（Y）的货位层数 */
  layers: number
  /** 基准坐标：货架底面中心在世界坐标系中的位置 */
  position: [number, number, number]
  /** 绕 Y 轴的旋转角度（弧度）。0 表示货架长度方向与 X 轴平行 */
  rotation: number
}

/**
 * 四组货架配置
 *
 * 规格统一为 4 排 x 10 列 x 4 层 = 160 个货位，四组共 640 个货位，
 * 与 AGENTS.md 中 P3-1（InstancedMesh 优化）的基准数量一致 —— 本阶段
 * 刻意保持"每个货位一个 mesh"的朴素实现，把 640 个 draw call 的性能
 * 问题原样留给 P3-1 去解决，优化前后的对比才有说服力。
 *
 * 单组货架实际占地（由下方 rackLayout 推导）：
 *   长 = 10 x (1.6 + 0.2) = 18.0（X）
 *   深 = 4  x (1.6 + 0.2) = 7.2（Z）
 *   高 = 0.2 + 4 x (0.12 + 1.4) = 6.28（Y）< 墙高 8，屋顶下留有净空
 *
 * 基准坐标按"十"字巷道对称排布：X = ±13（主巷道半宽 4 + 货架半长 9），
 * Z = ±7.5（横巷半宽 3.9 + 货架半深 3.6）。
 * rotation 全为 0：四组货架长度方向一致朝向横巷，便于后续 AGV 沿巷道直线行驶。
 */
export const RACKS: RackConfig[] = [
  {
    id: 'rack-A',
    area: 'A',
    rows: 4,
    columns: 10,
    layers: 4,
    position: [-13, 0, -7.5],
    rotation: 0,
  },
  {
    id: 'rack-B',
    area: 'B',
    rows: 4,
    columns: 10,
    layers: 4,
    position: [13, 0, -7.5],
    rotation: 0,
  },
  {
    id: 'rack-C',
    area: 'C',
    rows: 4,
    columns: 10,
    layers: 4,
    position: [-13, 0, 7.5],
    rotation: 0,
  },
  { id: 'rack-D', area: 'D', rows: 4, columns: 10, layers: 4, position: [13, 0, 7.5], rotation: 0 },
]

/**
 * 仓库配置聚合导出
 *
 * 便于按需整体引入（`import { WAREHOUSE_CONFIG } from '@/config/warehouse.config'`），
 * 同时保留各分项的独立命名导出，供只关心单项配置的模块精确引入。
 */
export const WAREHOUSE_CONFIG = {
  slot: SLOT_SIZE,
  gap: SLOT_GAP,
  frame: RACK_FRAME,
  slotColor: SLOT_PLACEHOLDER_COLOR,
  racks: RACKS,
}
