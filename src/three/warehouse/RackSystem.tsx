/**
 * 货架系统组件（P1-4）
 *
 * 仓库内部的第一批业务实体：把 warehouse.config.ts 定义的四组货架
 * （A / B / C / D，各 4 排 x 10 列 x 4 层）渲染为立体钢架 + 货位占位体，
 * 取代 P1-3 阶段位于室内的占位立方体。
 *
 * 职责边界：
 *   - 坐标推导全部交给 utils/rackLayout.ts（纯计算），本组件只做渲染；
 *   - 本阶段不接任何数据源，全部货位使用统一颜色，只表达"这里有一个货位"。
 *     P2-4 起货位改为按状态映射颜色，P3-1 起改用 InstancedMesh 合批渲染。
 *
 * 渲染结构：
 *   <group>                       ← 货架系统
 *     <group position rotation>   ← 单组货架（局部坐标 → 世界坐标的唯一变换点）
 *       钢架构件 x 46（立柱 / 横梁 / 搁板）
 *       货位占位体 x 160
 *     ...
 *
 * 本阶段采用的三项优化（均不涉及 P3 的合批 / 合并几何体）：
 *   1. 单位立方体几何体全场景共享：整个货架系统只创建 1 个 BoxGeometry，
 *      各构件通过 scale 拉伸成所需尺寸，避免为 800+ 个 mesh 各建一份几何体；
 *   2. 材质按"钢架 / 货位"两类共享实例，渲染时材质状态切换次数最少；
 *   3. 货位占位体不参与阴影计算（既不投影也不接收），把 640 个货位从
 *      阴影渲染通道中摘除 —— 货位深藏在钢架内部，其自投影对画面几乎无贡献，
 *      而阴影通道的开销与被投影物体数量成正比，收益明显。
 */

import * as THREE from 'three'
import { RACK_FRAME, SLOT_PLACEHOLDER_COLOR, SLOT_SIZE } from '@/config/warehouse.config'
import { RACK_LAYOUTS, type RackLayout } from '@/utils/rackLayout'

/**
 * 全局共享的单位立方体几何体（1 x 1 x 1）
 *
 * 立柱、横梁、搁板、货位的形状都是长方体，差异仅在尺寸 —— 因此只需一份
 * 单位立方体，再用 mesh 的 scale 拉伸到目标尺寸即可。
 * 好处：几何体（顶点 / 索引缓冲）在显存中只存一份；
 * 副作用：非等比 scale 下法线由 three.js 自动用法线矩阵校正，光照不受影响。
 */
const unitBoxGeometry = new THREE.BoxGeometry(1, 1, 1)

/**
 * 钢架共享材质
 *
 * roughness 取 0.55 让钢架呈现半哑光金属观感（略有高光但不镜面），
 * 与地面 / 墙体的漫反射材质区分开。不使用 metalness：
 * 场景暂无环境贴图（envMap），金属材质会因缺少环境反射而发黑。
 */
const frameMaterial = new THREE.MeshStandardMaterial({
  color: RACK_FRAME.color,
  roughness: 0.55,
})

/**
 * 货位占位体共享材质（P1-4 临时）
 *
 * 640 个货位共用一份材质实例。P2-4 接入状态色后，货位需要各自独立的颜色，
 * 届时改由 InstancedMesh 的 instanceColor 承载（P3-1），仍是单一材质。
 */
const slotMaterial = new THREE.MeshStandardMaterial({
  color: SLOT_PLACEHOLDER_COLOR,
  roughness: 0.8,
})

/** 货位占位体的统一 scale：单位立方体 → 货位净尺寸 */
const slotScale: [number, number, number] = [SLOT_SIZE.width, SLOT_SIZE.height, SLOT_SIZE.depth]

/**
 * 单组货架
 *
 * 外层 group 承载该组货架的基准位置与朝向，内部所有构件 / 货位
 * 均使用货架局部坐标（原点在货架底面中心）—— 局部到世界的变换
 * 由 group 一次性完成，构件自身无需感知货架摆在园区哪个位置。
 *
 * @param layout 由 createRackLayout 展开的单组货架布局数据
 */
function Rack({ layout }: { layout: RackLayout }) {
  return (
    <group position={layout.position} rotation-y={layout.rotation}>
      {/*
       * 钢架构件（立柱 / 横梁 / 搁板）
       * castShadow: 钢架是货架的视觉主体，投影到地面才有体量感与空间层次；
       * receiveShadow: 接收上层搁板与相邻货架的投影，层间明暗自然过渡。
       * key 用索引：frame 数组由配置静态推导，顺序与长度在运行期不会变化。
       */}
      {layout.frame.map((member, index) => (
        <mesh
          key={index}
          geometry={unitBoxGeometry}
          material={frameMaterial}
          position={member.localPosition}
          scale={member.size}
          castShadow
          receiveShadow
        />
      ))}

      {/*
       * 货位占位体
       * 统一颜色的 Box，尺寸为货位净尺寸，坐落在对应层的搁板上。
       * 刻意不开启 castShadow / receiveShadow：见文件头注释第 3 点。
       * key 用货位 ID：ID 由"区域-排-列-层"生成，全局唯一且稳定，
       * P2 起货位会按 ID 订阅各自状态，稳定的 key 可避免整批重建。
       */}
      {layout.slots.map((slot) => (
        <mesh
          key={slot.id}
          geometry={unitBoxGeometry}
          material={slotMaterial}
          position={slot.localPosition}
          scale={slotScale}
        />
      ))}
    </group>
  )
}

/**
 * 货架系统根组件
 *
 * 遍历 RACK_LAYOUTS（模块级常量，导入时已算好）渲染四组货架。
 * 组件本身无状态、无副作用：布局完全由配置决定，改配置即改场景。
 */
export default function RackSystem() {
  return (
    <group>
      {RACK_LAYOUTS.map((layout) => (
        <Rack key={layout.id} layout={layout} />
      ))}
    </group>
  )
}
