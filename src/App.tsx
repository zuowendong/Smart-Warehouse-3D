/**
 * 应用根组件
 *
 * Phase 0 阶段最小可运行 3D 场景：渲染一个可旋转视角的橙色立方体，
 * 用于验证 React + Three.js (@react-three/fiber) 技术栈可用性。
 *
 * 验收标准：
 *   1. npm run dev 启动后浏览器显示橙色立方体
 *   2. 鼠标可旋转 / 缩放 / 平移视角（OrbitControls 生效）
 *   3. TypeScript 无类型报错
 *
 * 后续阶段将替换为完整的智慧仓库 3D 场景
 * （货架系统、AGV 调度、设备监控、告警标记等）。
 */

// Canvas：@react-three/fiber 核心组件
//   它会创建一个 <canvas> 元素并初始化 WebGL 渲染上下文，
//   所有 3D 对象（灯光、相机、网格等）必须作为其子组件声明。
import { Canvas } from '@react-three/fiber'
// OrbitControls：来自 @react-three/drei 的相机控制器
//   让用户通过鼠标拖拽旋转视角、滚轮缩放、右键平移，
//   是 3D 可视化项目最常用的交互控件。
import { OrbitControls } from '@react-three/drei'

/**
 * 占位立方体组件
 *
 * 用 Three.js 基础几何体搭建一个橙色立方体，
 * 用于 Phase 0 验证渲染管线是否通畅。
 *
 * 结构说明：
 *   - <mesh>            3D 对象容器，承载几何体 + 材质，决定对象在场景中的变换（位置/旋转/缩放）
 *     rotation={[0,0,0]} 旋转角度 [x, y, z]（弧度），这里全部为 0 表示不旋转
 *   - <boxGeometry>     立方体几何体
 *     args={[1,1,1]}     参数 [width, height, depth]，单位为 Three.js 世界单位
 *   - <meshStandardMaterial> 基于物理渲染(PBR)的标准材质
 *     color="orange"     设置材质颜色为橙色
 *
 * 后续阶段将被实际仓库实体组件（RackSystem / AGV / Device 等）取代。
 */
function Box() {
  return (
    <mesh rotation={[0, 0, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="orange" />
    </mesh>
  )
}

export default function App() {
  return (
    /*
     * Canvas 根节点
     *
     * 作用：创建 WebGL 渲染画布，自动管理渲染循环（每帧渲染）、
     *      窗口尺寸自适应、高 DPI 屏幕适配、WebGL 上下文丢失恢复等。
     *
     * 主要属性说明：
     *   - camera：透视相机(PerspectiveCamera)配置
     *       position: [3, 3, 3]
     *         相机在世界坐标系中的位置 [x, y, z]。
     *         这里放在 (3,3,3) 偏右上方，便于从斜上方观察原点处的立方体。
     *         x=3  右移 3 个单位（控制水平偏移）
     *         y=3  上移 3 个单位（控制俯仰高度）
     *         z=3  前移 3 个单位（控制纵深距离）
     *       fov: 50
     *         Field of View（视野角度），单位：度。
     *         表示相机能看到多宽的范围。fov 越大视野越广（类似广角镜头），
     *         越小视野越窄（类似长焦镜头）。50° 接近人眼舒适视角。
     *
     *   - shadows
     *       开启阴影渲染。开启后需要配合光源的 castShadow
     *       和网格的 castShadow / receiveShadow 才能真正产生阴影。
     *       Phase 0 仅开启能力，立体阴影效果在后续阶段完善。
     */
    <Canvas camera={{ position: [3, 3, 3], fov: 50 }} shadows>
      {/*
       * 环境光 ambientLight
       * 均匀照亮场景中所有物体，没有方向，不产生阴影。
       * intensity: 0.5  光照强度（0~1 较柔和，>1 偏亮）。
       * 作用：给阴影区域补底色，避免背光面完全漆黑。
       */}
      <ambientLight intensity={0.5} />

      {/*
       * 平行光 directionalLight
       * 模拟无限远的点光源（如太阳），光线方向一致，能产生阴影。
       * position: [5, 5, 5]  光源位置（决定光线方向，不是距离）
       *   光从 (5,5,5) 指向原点 (0,0,0)，形成右上前方照射效果。
       * castShadow  开启该光源的阴影投射能力。
       */}
      <directionalLight position={[5, 5, 5]} castShadow />

      {/* 占位立方体：验证渲染管线通畅 */}
      <Box />

      {/*
       * 轨道控制器 OrbitControls
       * 绑定到默认相机，提供鼠标 / 触摸交互：
       *   左键拖拽 → 围绕目标点旋转视角
       *   滚轮     → 缩放（拉近 / 拉远）
       *   右键拖拽 → 平移视角
       * 后续阶段将配置阻尼(damping)、角度限制、缩放范围等参数。
       */}
      <OrbitControls />
    </Canvas>
  )
}
