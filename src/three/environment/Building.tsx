/**
 * 仓库建筑组件（P1-3）
 *
 * 用 BoxGeometry 搭建仓库主体：四面墙 + 可切换显隐的屋顶。
 * 建筑以世界原点为中心，正面（+Z 面）墙体预留大门洞口，
 * 供后续 AGV / 货车进出动线使用。
 *
 * 结构拆解（俯视图，X 向宽 50 / Z 向深 30）：
 *
 *        ┌───────── 后墙（-Z，整面）─────────┐
 *   左墙 │                                  │ 右墙
 *  （-X）│           仓库内部                │（+X）
 *        └──── 前墙左段 ──┐门洞┌── 前墙右段 ──┘
 *                        └ 门楣（洞口上方）┘
 *
 * 优化点：
 *   1. 墙体共用一份材质实例（walls 数组统一渲染），减少材质切换开销
 *   2. 侧墙长度扣除前后墙厚度，墙角不交叠，无重叠面渲染浪费
 *   3. 屋顶隐藏时直接不渲染（条件渲染），完全跳过其渲染与阴影计算
 *
 * 屋顶显隐由 useUIStore.roofVisible 驱动（UI 层按钮 → Store → 本组件）。
 * 尺寸 / 颜色参数从 environment.config.ts 的 BUILDING_CONFIG 读取。
 */

import * as THREE from 'three'
import { useUIStore } from '@/store/useUIStore'
import { BUILDING_CONFIG } from '@/config/environment.config'

const { width, depth, wallHeight, wallThickness, door, wallColor, roofColor, roofThickness } =
  BUILDING_CONFIG

/**
 * 墙体共享材质（模块级单例）
 *
 * 六段墙体共用同一份材质实例：GPU 渲染时无需在墙体之间切换材质状态，
 * 也避免每段墙各自实例化材质的内存浪费。
 * 注意：共享材质意味着改颜色会同时影响所有墙段，对纯装饰性墙体正合适。
 */
const wallMaterial = new THREE.MeshStandardMaterial({ color: wallColor })

/**
 * 墙体分段布局计算
 *
 * 每段墙 = 一个 Box，用 size（尺寸）+ position（中心点）描述。
 * 所有墙体内缩到建筑轮廓内侧（中心点偏移半个墙厚），
 * 确保建筑外轮廓精确等于 width x depth 占地。
 */

/** 前墙左右两段的宽度：(总宽 - 门洞宽) / 2 */
const frontSegmentWidth = (width - door.width) / 2

/** 门楣（门洞上方横梁）高度：墙高 - 门洞高 */
const lintelHeight = wallHeight - door.height

/** 侧墙长度：扣除前后墙厚度，墙角处不交叠 */
const sideWallLength = depth - wallThickness * 2

/** 墙体中心距原点的偏移：半尺寸 - 半墙厚（内贴轮廓线） */
const halfW = width / 2 - wallThickness / 2
const halfD = depth / 2 - wallThickness / 2

/** 墙体分段定义：[尺寸 w/h/d, 中心位置 x/y/z] */
const walls: { size: [number, number, number]; position: [number, number, number] }[] = [
  // 后墙（-Z）：整面无开口
  {
    size: [width, wallHeight, wallThickness],
    position: [0, wallHeight / 2, -halfD],
  },
  // 前墙左段（+Z，门洞左侧）
  {
    size: [frontSegmentWidth, wallHeight, wallThickness],
    position: [-(door.width / 2 + frontSegmentWidth / 2), wallHeight / 2, halfD],
  },
  // 前墙右段（+Z，门洞右侧）
  {
    size: [frontSegmentWidth, wallHeight, wallThickness],
    position: [door.width / 2 + frontSegmentWidth / 2, wallHeight / 2, halfD],
  },
  // 门楣（+Z，门洞正上方）
  {
    size: [door.width, lintelHeight, wallThickness],
    position: [0, door.height + lintelHeight / 2, halfD],
  },
  // 左墙（-X）
  {
    size: [wallThickness, wallHeight, sideWallLength],
    position: [-halfW, wallHeight / 2, 0],
  },
  // 右墙（+X）
  {
    size: [wallThickness, wallHeight, sideWallLength],
    position: [halfW, wallHeight / 2, 0],
  },
]

export default function Building() {
  /*
   * 只订阅 roofVisible 单个切片（selector 写法），
   * store 中其他状态变化时本组件不会重渲染 —— 状态最小订阅原则。
   */
  const roofVisible = useUIStore((state) => state.roofVisible)

  return (
    <group>
      {/*
       * 四面墙体（含前墙三段拆分）
       * castShadow: 墙体向地面 / 室内投影，体现建筑体量
       * receiveShadow: 接收屋顶与相邻墙体的阴影，墙面明暗更真实
       */}
      {walls.map((wall, index) => (
        <mesh key={index} position={wall.position} material={wallMaterial} castShadow receiveShadow>
          <boxGeometry args={wall.size} />
        </mesh>
      ))}

      {/*
       * 屋顶（可切换显隐）
       * 条件渲染：隐藏时组件树中不存在该 mesh，渲染与阴影计算完全跳过。
       * 显示时向室内投影（castShadow），室内呈现"背光"的封闭感；
       * 隐藏后阳光直入室内，便于俯瞰内部货架布局（P1-4 起使用）。
       * 屋顶中心 y = 墙高 + 半个板厚，恰好搭在墙体顶面。
       */}
      {roofVisible && (
        <mesh position={[0, wallHeight + roofThickness / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, roofThickness, depth]} />
          <meshStandardMaterial color={roofColor} />
        </mesh>
      )}
    </group>
  )
}
