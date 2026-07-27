/**
 * 场景全局配置
 *
 * 集中管理 3D 场景的核心参数（相机、雾效、阴影、色调映射等），
 * 便于后续阶段统一调整、避免硬编码散落在各组件中。
 *
 * 所有数值单位均为 Three.js 世界单位（无特殊说明时）。
 */

/**
 * 相机配置
 *
 * - initialPosition: 相机初始位置 [x, y, z]
 *     [30, 25, 30] 放在仓库右前上方，从斜 45° 俯瞰整个园区，
 *     便于同时观察地面布局与立体货架。
 * - fov: 视野角度（Field of View），单位：度
 *     50° 接近人眼舒适视角，过大画面畸变，过小视野受限。
 * - near / far: 相机近 / 远裁剪面距离
 *     只有在 [near, far] 范围内的物体才会被渲染。
 *     near=0.1 近距离不裁剪；far=1000 足以覆盖整个园区场景。
 */
export const CAMERA_CONFIG = {
  initialPosition: [30, 25, 30] as [number, number, number],
  fov: 50,
  near: 0.1,
  far: 1000,
}

/**
 * 雾效配置（Fog）
 *
 * 雾效让远处物体逐渐融入背景色，产生空间纵深感与距离衰减效果，
 * 避免远处物体突然消失的"硬裁剪"，同时提升场景整体氛围。
 *
 * - color: 雾的颜色，应与场景背景色保持一致以实现自然过渡
 * - near: 雾开始生效的距离（该距离内物体颜色不受影响）
 * - far: 雾完全遮盖物体的距离（该距离外物体完全变为雾色）
 *
 * 取值逻辑：园区场景规模约 100x100 单位，相机距原点约 46 单位，
 * 故 near=50 让近处清晰，far=200 让远处自然淡出。
 */
export const FOG_CONFIG = {
  color: '#1a1a2e',
  near: 50,
  far: 200,
}

/**
 * 阴影配置
 *
 * 平行光（模拟太阳光）投射阴影时，阴影相机（shadow camera）的视锥范围
 * 决定了哪些区域能产生阴影。范围过小阴影被裁切，过大则精度下降。
 *
 * - mapSize: 阴影贴图分辨率（越大越清晰，越耗性能）
 *     2048x2048 在清晰度与性能间取得平衡。
 * - camera frustum: 阴影相机的视锥边界（left/right/top/bottom/near/far）
 *     覆盖整个仓库园区（约 ±60 单位），确保所有建筑 / 货架都在阴影范围内。
 */
export const SHADOW_CONFIG = {
  mapSize: {
    width: 2048,
    height: 2048,
  },
  camera: {
    left: -60,
    right: 60,
    top: 60,
    bottom: -60,
    near: 0.5,
    far: 200,
  },
}

/**
 * 色调映射配置
 *
 * 色调映射（Tone Mapping）将 HDR（高动态范围）光照值映射到 LDR（低动态范围）
 * 显示器可呈现的 [0,1] 区间，避免高光过曝、暗部死黑，让画面更接近真实人眼感知。
 *
 * ACESFilmicToneMapping：电影行业标准的色调映射曲线，
 * 对比度柔和、高光滚降自然，是 3D 可视化项目的主流选择。
 *
 * - toneMappingExposure: 曝光强度
 *     1.0 为标准曝光，>1 提亮画面，<1 压暗画面。
 */
export const TONE_MAPPING_CONFIG = {
  // 使用 ACES Filmic 色调映射，需在组件中通过 THREE.ACESFilmicToneMapping 引用
  exposure: 1.0,
}

/**
 * 场景背景色
 *
 * 深色背景能突出 3D 实体的轮廓与发光效果，符合数字孪生大屏的视觉风格。
 * 与雾色保持同色系，确保远处物体自然融入背景。
 */
export const SCENE_BACKGROUND = '#1a1a2e'
