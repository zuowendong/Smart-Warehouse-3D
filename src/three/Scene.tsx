/**
 * 3D 场景根组件
 *
 * Phase 1-6 阶段：在 P1-4 货架系统基础上，集成 OrbitControls 增强
 * （阻尼 / 角度限制 / 缩放范围）、开发辅助元素（AxesHelper / Stats）
 * 与加载过渡回调，场景交互基础设施全部就位。
 *
 * 职责：
 *   1. 创建 Canvas（WebGL 渲染画布）并配置抗锯齿、阴影、色调映射
 *   2. 配置透视相机的初始位置与 FOV
 *   3. 添加雾效（fog）增强空间纵深感
 *   4. 设置场景背景色
 *   5. 编排场景内容：光照（Lighting）+ 环境外壳（Ground / Building / Roads）
 *      + 仓库业务实体（RackSystem）
 *   6. 配置 OrbitControls 阻尼 / 角度限制 / 缩放范围（P1-5）
 *   7. 渲染开发辅助元素：坐标轴辅助器 / 性能监控面板（P1-6）
 *   8. Canvas 创建后通知 UI 层隐藏加载过渡界面（P1-6）
 */

import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stats } from '@react-three/drei'
import * as THREE from 'three'
import Lighting from '@/three/lighting/Lighting'
import Ground from '@/three/environment/Ground'
import Building from '@/three/environment/Building'
import Roads from '@/three/environment/Roads'
import RackSystem from '@/three/warehouse/RackSystem'
import { useUIStore } from '@/store/useUIStore'
import {
  CAMERA_CONFIG,
  DEV_CONFIG,
  FOG_CONFIG,
  ORBIT_CONTROLS_CONFIG,
  SCENE_BACKGROUND,
  TONE_MAPPING_CONFIG,
} from '@/config/scene.config'

/**
 * 场景根组件
 *
 * 统一管理 Canvas 及其内部所有 3D 内容，作为整个 3D 渲染层的入口。
 * App 组件只需引入 <Scene /> 即可，无需关心 Canvas 内部配置细节。
 */
export default function Scene() {
  /*
   * 订阅 setLoaded action：Canvas onCreated 回调中调用它通知 UI 层
   * 隐藏加载过渡界面。action 引用稳定，不会引发重渲染。
   */
  const setLoaded = useUIStore((state) => state.setLoaded)

  return (
    /*
     * Canvas 根节点 —— R3F 核心
     *
     * 创建 WebGL 渲染画布，自动管理渲染循环、窗口尺寸自适应、高 DPI 适配。
     *
     * 关键属性说明：
     *   - shadows: 开启阴影渲染并指定阴影贴图类型。
     *       取值 "percentage" 即 PCFShadowMap（百分比渐进过滤）。
     *       不用布尔写法的原因：布尔值会让 R3F 默认设置 PCFSoftShadowMap，
     *       而该类型在 three r185+ 已弃用（内部自动回退到 PCFShadowMap 并报警告），
     *       显式指定可消除警告且渲染结果一致。
     *       需配合光源 castShadow + 网格 castShadow/receiveShadow 使用。
     *   - gl: WebGLRenderer 初始化参数
     *       antialias: true  开启抗锯齿（MSAA），让物体边缘更平滑，消除锯齿状像素。
     *   - camera: 透视相机配置（PerspectiveCamera）
     *       position: [30, 25, 30]  从仓库右前上方斜 45° 俯瞰整个园区
     *       fov: 50    人眼舒适视野角度
     *       near/far: 0.1 / 1000  裁剪面范围，覆盖整个园区
     *   - onCreated: Canvas 创建后的回调，用于设置 renderer 的高级属性
     *       toneMapping: ACES Filmic 色调映射，让画面光照更接近真实人眼感知
     *       toneMappingExposure: 曝光强度，1.0 为标准曝光
     */
    <Canvas
      shadows="percentage"
      gl={{ antialias: true }}
      camera={{
        position: CAMERA_CONFIG.initialPosition,
        fov: CAMERA_CONFIG.fov,
        near: CAMERA_CONFIG.near,
        far: CAMERA_CONFIG.far,
      }}
      onCreated={({ gl }) => {
        // 色调映射：将 HDR 光照值映射到显示器可呈现的 LDR 区间
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = TONE_MAPPING_CONFIG.exposure

        // 通知 UI 层：WebGL 上下文已创建，可隐藏加载过渡界面（P1-6）
        setLoaded()
      }}
    >
      {/*
       * 场景背景色
       * 通过 <color> 元素设置 scene.background，深色背景突出 3D 实体轮廓，
       * 符合数字孪生大屏视觉风格。与雾色同色系，确保远处物体自然融入。
       */}
      <color attach="background" args={[SCENE_BACKGROUND]} />

      {/*
       * 雾效（Fog）
       * 让远处物体逐渐融入背景色，产生空间纵深感。
       * args: [color, near, far]
       *   color: 雾的颜色（与背景色一致）
       *   near:  50  近距离内物体不受雾影响
       *   far:   200 远处物体完全被雾遮盖
       */}
      <fog attach="fog" args={[FOG_CONFIG.color, FOG_CONFIG.near, FOG_CONFIG.far]} />

      {/*
       * 光照系统（P1-2）
       * 环境光 + 平行光（阴影投射）+ 半球光，统一由 Lighting 组件管理，
       * 参数集中在 scene.config.ts 的 LIGHTING_CONFIG / SHADOW_CONFIG。
       */}
      <Lighting />

      {/*
       * 地面与环境（P1-3）
       * Ground：200x200 地面 + 网格线，接收全场景阴影
       * Building：仓库四面墙（含大门洞口）+ 可切换显隐的屋顶
       * Roads：园区主干道 + 大门引道
       * 参数均收敛于 environment.config.ts
       */}
      <Ground />
      <Building />
      <Roads />

      {/*
       * 货架系统（P1-4）
       * 四组货架（A/B/C/D）共 640 个货位，按"十"字巷道布置在仓库室内。
       * 布局参数收敛于 warehouse.config.ts，坐标推导在 utils/rackLayout.ts。
       * 屋顶默认隐藏（useUIStore.roofVisible=false），初次加载即可俯瞰货架布局。
       */}
      <RackSystem />

      {import.meta.env.DEV && (
        /*
         * 坐标轴辅助器（P1-6，开发期专用）
         * 红=X / 绿=Y / 蓝=Z 三轴，长度 30 覆盖仓库宽度一半，
         * 开发时快速定位坐标原点与朝向。生产构建自动剔除。
         */
        <axesHelper args={[DEV_CONFIG.axesHelperSize]} />
      )}

      {import.meta.env.DEV && (
        /*
         * 性能监控面板（P1-6，开发期专用）
         * drei <Stats /> 在左上角创建 DOM 面板，实时显示 FPS、DrawCall、
         * 几何体数 / 纹理数。位置偏移避开 Sidebar / Header。
         * 生产构建自动剔除。
         */
        <Stats className="stats-panel" />
      )}

      {/*
       * 轨道控制器 OrbitControls（P1-5 增强）
       * 绑定默认相机，提供鼠标 / 触摸交互：
       *   左键拖拽 → 旋转视角（受 maxPolarAngle 限制，不可穿地）
       *   滚轮     → 缩放（受 min/maxDistance 限制，不可穿墙 / 退场）
       *   右键拖拽 → 平移
       * 阻尼开启后松开鼠标相机渐停，操作手感更接近真实大屏。
       * makeDefault: 设为场景默认控制器，后续 CameraController 可通过
       * useThree().controls 获取引用。
       */}
      <OrbitControls
        makeDefault
        target={ORBIT_CONTROLS_CONFIG.target}
        enableDamping={ORBIT_CONTROLS_CONFIG.enableDamping}
        dampingFactor={ORBIT_CONTROLS_CONFIG.dampingFactor}
        minDistance={ORBIT_CONTROLS_CONFIG.minDistance}
        maxDistance={ORBIT_CONTROLS_CONFIG.maxDistance}
        minPolarAngle={ORBIT_CONTROLS_CONFIG.minPolarAngle}
        maxPolarAngle={ORBIT_CONTROLS_CONFIG.maxPolarAngle}
      />
    </Canvas>
  )
}
