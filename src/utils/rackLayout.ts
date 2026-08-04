/**
 * 货架布局计算（P1-4）
 *
 * 纯计算模块：把 warehouse.config.ts 中的"抽象配置"（4 排 x 10 列 x 4 层）
 * 展开为"具体几何"（每根立柱 / 横梁 / 搁板的尺寸与位置、每个货位的坐标）。
 *
 * 为什么单独抽一层，而不是在 RackSystem.tsx 里边算边渲染：
 *   1. 职责分离：渲染组件只负责"把算好的构件画出来"，不掺杂坐标推导；
 *   2. 可复用：P2-2 的 mockData 需要同一份货位坐标来生成业务数据，
 *      货位 ID 与坐标必须与渲染层完全一致，共用本模块即天然对齐；
 *   3. 可测试：纯函数无 React / Three.js 依赖，输入配置、输出数据，
 *      货位总数、坐标范围等都能直接断言。
 *
 * 坐标约定（关键）：
 *   - 构件与货位的 localPosition 均为**货架局部坐标**，原点在货架底面中心，
 *     渲染时由外层 <group position rotation> 统一变换，组件内无需重复计算；
 *   - 货位额外提供 position（**世界坐标**），供数据层 / 相机聚焦 / 告警定位使用，
 *     由局部坐标经绕 Y 轴旋转 + 平移得到。
 */

import { RACKS, RACK_FRAME, SLOT_GAP, SLOT_SIZE, type RackConfig } from '@/config/warehouse.config'

/** 钢架构件类型：立柱 / 纵向横梁 / 搁板 */
export type FrameMemberType = 'post' | 'beam' | 'deck'

/** 单根钢架构件（统一用"长方体 + 中心点"描述） */
export interface FrameMember {
  /** 构件类型，用于调试定位，也为后续按类型差异化着色预留 */
  type: FrameMemberType
  /** 尺寸 [宽(X), 高(Y), 深(Z)] */
  size: [number, number, number]
  /** 中心点（货架局部坐标） */
  localPosition: [number, number, number]
}

/** 单个货位的几何信息（业务字段如 status / cargoId 由 P2-1 的类型层补充） */
export interface SlotLayout {
  /** 货位唯一标识，格式 slot-{区域}-{排}-{列}-{层}，序号从 01 起、补零两位 */
  id: string
  /** 所属货架 ID */
  rackId: string
  /** 所属区域代号 */
  area: string
  /** 排号（1 起，沿货架进深方向） */
  row: number
  /** 列号（1 起，沿货架长度方向） */
  column: number
  /** 层号（1 起，自下而上） */
  layer: number
  /** 货位中心的货架局部坐标（渲染用） */
  localPosition: [number, number, number]
  /** 货位中心的世界坐标（数据层 / 相机聚焦 / 告警定位用） */
  position: [number, number, number]
}

/** 单组货架展开后的完整布局 */
export interface RackLayout {
  id: string
  area: string
  /** 货架基准位置（底面中心，世界坐标） */
  position: [number, number, number]
  /** 绕 Y 轴旋转（弧度） */
  rotation: number
  /** 货架整体外形尺寸 [长(X), 高(Y), 深(Z)] */
  size: [number, number, number]
  /** 钢架构件列表（立柱 + 横梁 + 搁板） */
  frame: FrameMember[]
  /** 货位列表，按 排 → 列 → 层 的顺序展开 */
  slots: SlotLayout[]
}

/**
 * 布局步距（pitch）
 *
 * 步距 = 货位净尺寸 + 间隙，即相邻两个货位中心之间的距离。
 * - columnPitch: 列方向（X）步距
 * - rowPitch:    排方向（Z）步距
 * - layerPitch:  层高 = 搁板厚 + 货位净高，逐层累加即为各层标高
 */
const columnPitch = SLOT_SIZE.width + SLOT_GAP
const rowPitch = SLOT_SIZE.depth + SLOT_GAP
const layerPitch = RACK_FRAME.deckThickness + SLOT_SIZE.height

/** 序号补零成两位字符串，让货位 ID 定长、可排序（1 → '01'） */
function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * 局部坐标 → 世界坐标
 *
 * 先绕 Y 轴旋转 rotation，再平移到货架基准点。
 * 绕 Y 轴旋转只影响 X / Z 分量，标准二维旋转矩阵：
 *   x' = x·cos - z·sin
 *   z' = x·sin + z·cos
 * 当前四组货架 rotation 均为 0（等价于直接平移），但公式保持通用，
 * 后续新增斜向布置的货架时无需改动调用方。
 */
function toWorld(
  local: [number, number, number],
  origin: [number, number, number],
  rotation: number
): [number, number, number] {
  const [x, y, z] = local
  const cos = Math.cos(rotation)
  const sin = Math.sin(rotation)
  return [origin[0] + x * cos - z * sin, origin[1] + y, origin[2] + x * sin + z * cos]
}

/**
 * 展开单组货架的布局
 *
 * 几何结构（以 X 为长度方向、Z 为进深方向的立体货架）：
 *
 *   立面（沿 X 看向 -Z）              俯视（4 排 x 10 列）
 *   ┌─┬─┬─┬─┬─┬─┬─┬─┬─┬─┐          ┌───────────────────┐
 *   │ │ │ │ │ │ │ │ │ │ │ ← 第4层    │ 排4  □□□□□□□□□□  │
 *   ├─┼─┼─┼─┼─┼─┼─┼─┼─┼─┤          │ 排3  □□□□□□□□□□  │
 *   │ │ │ │ │ │ │ │ │ │ │ ← 第3层    │ 排2  □□□□□□□□□□  │
 *   ├─┼─┼─┼─┼─┼─┼─┼─┼─┼─┤          │ 排1  □□□□□□□□□□  │
 *   │ │ │ │ │ │ │ │ │ │ │ ← 第2层    └───────────────────┘
 *   ├─┼─┼─┼─┼─┼─┼─┼─┼─┼─┤            ↑ 立柱只立在前后两个立面上
 *   │ │ │ │ │ │ │ │ │ │ │ ← 第1层
 *   └─┴─┴─┴─┴─┴─┴─┴─┴─┴─┘
 *    ↑ 立柱位于每条"列分隔线"上（columns + 1 根）
 *
 * 构件数量（4 排 x 10 列 x 4 层）：
 *   立柱 (10+1) x 2 = 22、横梁 4 x 2 = 8、搁板 4 x 4 = 16，合计 46 根。
 *   立柱只布置在朝向巷道的前后两个立面（贯通式货架的常见做法），
 *   中间排靠搁板通长承托 —— 这样既保留货架的结构辨识度，
 *   又把单组货架的构件数从"每个交点一根"（55 根以上）压到 46 根。
 */
export function createRackLayout(config: RackConfig): RackLayout {
  const { id, area, rows, columns, layers, position, rotation } = config

  /** 货架外形尺寸：列数 / 排数 x 步距，高度为底部净空 + 层高累加 */
  const length = columns * columnPitch
  const depth = rows * rowPitch
  const height = RACK_FRAME.baseHeight + layers * layerPitch

  const halfLength = length / 2
  const halfDepth = depth / 2

  /** 第 layer 层（0 起）搁板底面的标高 */
  const deckBottomY = (layer: number) => RACK_FRAME.baseHeight + layer * layerPitch

  const frame: FrameMember[] = []

  // 立柱：沿 X 的每条列分隔线（columns + 1 条）x 前后两个立面
  for (let i = 0; i <= columns; i += 1) {
    const x = -halfLength + i * columnPitch
    for (const z of [-halfDepth, halfDepth]) {
      frame.push({
        type: 'post',
        size: [RACK_FRAME.postSize, height, RACK_FRAME.postSize],
        localPosition: [x, height / 2, z],
      })
    }
  }

  // 纵向横梁：每层 x 前后两个立面，通长贯穿货架长度，构成货架立面轮廓
  for (let layer = 0; layer < layers; layer += 1) {
    const y = deckBottomY(layer) + RACK_FRAME.beamHeight / 2
    for (const z of [-halfDepth, halfDepth]) {
      frame.push({
        type: 'beam',
        size: [length, RACK_FRAME.beamHeight, RACK_FRAME.postSize],
        localPosition: [0, y, z],
      })
    }
  }

  // 搁板：每排每层一块，通长承托该排货位
  for (let layer = 0; layer < layers; layer += 1) {
    const y = deckBottomY(layer) + RACK_FRAME.deckThickness / 2
    for (let row = 0; row < rows; row += 1) {
      frame.push({
        type: 'deck',
        size: [length, RACK_FRAME.deckThickness, SLOT_SIZE.depth],
        localPosition: [0, y, -halfDepth + (row + 0.5) * rowPitch],
      })
    }
  }

  const slots: SlotLayout[] = []

  /*
   * 货位坐标推导（局部坐标系，原点在货架底面中心）：
   *   x = -半长 + (列序号 + 0.5) x 列步距   → 首列中心距货架边缘半个步距
   *   z = -半深 + (排序号 + 0.5) x 排步距
   *   y = 该层搁板顶面 + 半个货位高          → 货位"坐"在搁板上
   * 遍历顺序与货位 ID 的字段顺序一致（排 → 列 → 层），便于人工核对。
   */
  for (let row = 0; row < rows; row += 1) {
    const z = -halfDepth + (row + 0.5) * rowPitch
    for (let column = 0; column < columns; column += 1) {
      const x = -halfLength + (column + 0.5) * columnPitch
      for (let layer = 0; layer < layers; layer += 1) {
        const y = deckBottomY(layer) + RACK_FRAME.deckThickness + SLOT_SIZE.height / 2
        const localPosition: [number, number, number] = [x, y, z]
        slots.push({
          id: `slot-${area}-${pad2(row + 1)}-${pad2(column + 1)}-${pad2(layer + 1)}`,
          rackId: id,
          area,
          row: row + 1,
          column: column + 1,
          layer: layer + 1,
          localPosition,
          position: toWorld(localPosition, position, rotation),
        })
      }
    }
  }

  return { id, area, position, rotation, size: [length, height, depth], frame, slots }
}

/**
 * 全部货架的布局结果（模块级常量）
 *
 * 配置是静态的，布局只需在模块首次导入时计算一次；
 * 渲染组件重渲染时直接复用同一份结果，不会重复做数百次坐标推导。
 */
export const RACK_LAYOUTS: RackLayout[] = RACKS.map(createRackLayout)

/** 货位总数（4 组 x 160 = 640），供概览面板 / 性能对比引用 */
export const TOTAL_SLOT_COUNT = RACK_LAYOUTS.reduce((sum, rack) => sum + rack.slots.length, 0)

/** 钢架构件总数（4 组 x 46 = 184），性能分析时用于估算静态 draw call */
export const TOTAL_FRAME_COUNT = RACK_LAYOUTS.reduce((sum, rack) => sum + rack.frame.length, 0)
