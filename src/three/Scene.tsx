/**
 * 3D 场景根组件
 *
 * Phase 1-3 阶段：地面与环境已落地（Ground / Building / Roads），
 * 占位地面被正式地面取代。
 *
 * 职责：
 *   1. 创建 Canvas（WebGL 渲染画布）并配置抗锯齿、阴影、色调映射
 *   2. 配置透视相机的初始位置与 FOV
 *   3. 添加雾效（fog）增强空间纵深感
 *   4. 设置场景背景色
 *   5. 编排场景内容：光照（Lighting）+ 环境（Ground / Building / Roads）+ 占位实体
 *
 * 占位立方体仍保留在仓库内部，用于验证屋顶显隐切换时室内可见性，
 * P1-4 货架系统落地后将被移除。
 */

import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import Lighting from '@/three/lighting/Lighting'
import Ground from '@/three/environment/Ground'
import Building from '@/three/environment/Building'
import Roads from '@/three/environment/Roads'
import {
  CAMERA_CONFIG,
  FOG_CONFIG,
  SCENE_BACKGROUND,
  TONE_MAPPING_CONFIG,
} from '@/config/scene.config'

/**
 * 占位立方体组件
 *
 * 位于仓库建筑内部，P1-3 阶段用途：
 *   1. 屋顶显示时被遮挡、隐藏后可见 —— 验证屋顶显隐切换功能
 *   2. 室内光照参照物：屋顶遮挡时它处于阴影中，验证室内光照表现
 * P1-4 阶段将被货架系统（RackSystem）取代。
 */
function PlaceholderBox() {
  return (
    <mesh position={[0, 1, 0]} castShadow>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color="orange" />
    </mesh>
  )
}

/**
 * 场景根组件
 *
 * 统一管理 Canvas 及其内部所有 3D 内容，作为整个 3D 渲染层的入口。
 * App 组件只需引入 <Scene /> 即可，无需关心 Canvas 内部配置细节。
 */
export default function Scene() {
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

      {/* 占位立方体：位于仓库内部，验证屋顶显隐切换与室内光照，P1-4 将被货架取代 */}
      <PlaceholderBox />

      {/*
       * 轨道控制器 OrbitControls
       * 绑定默认相机，提供鼠标 / 触摸交互：
       *   左键拖拽 → 旋转视角
       *   滚轮     → 缩放
       *   右键拖拽 → 平移
       * P1-5 将配置阻尼（damping）、角度限制、缩放范围等增强参数。
       */}
      <OrbitControls />
    </Canvas>
  )
}
