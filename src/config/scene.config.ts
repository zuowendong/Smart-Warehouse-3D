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
 *     [45, 35, 45] 放在仓库右前上方，从斜 45° 俯瞰整个园区。
 *     P1-3 随场景尺度扩大（占位方块 → 50x30 仓库建筑）同步后移，
 *     确保建筑主体与门前道路完整入画。
 * - fov: 视野角度（Field of View），单位：度
 *     50° 接近人眼舒适视角，过大画面畸变，过小视野受限。
 * - near / far: 相机近 / 远裁剪面距离
 *     只有在 [near, far] 范围内的物体才会被渲染。
 *     near=0.1 近距离不裁剪；far=1000 足以覆盖整个园区场景。
 */
export const CAMERA_CONFIG = {
  initialPosition: [45, 35, 45] as [number, number, number],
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
 * 取值逻辑（P1-3 随场景尺度同步调整）：相机距原点约 73 单位，
 * 若 near 小于该距离，仓库主体会被雾提前"吃掉"导致画面发暗。
 * 故 near=70 保证建筑主体清晰，far=280 让地面边缘（距原点 100+）自然淡出。
 */
export const FOG_CONFIG = {
  color: '#1a1a2e',
  near: 70,
  far: 280,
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
 * - bias: 深度偏移，消除"阴影痤疮"（shadow acne，表面出现的密集条纹）
 *     负值让深度比较略微向光源方向偏移，-0.0005 是常用经验值。
 * - normalBias: 沿法线方向的偏移，进一步消除斜面上的自遮挡条纹，
 *     对大视锥 + 有限分辨率的阴影贴图尤为有效。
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
  bias: -0.0005,
  normalBias: 0.02,
}

/**
 * 光照系统配置（P1-2）
 *
 * 三种光源分工协作，构成"底色 + 主光 + 天光"的经典布光方案：
 *
 * - ambient（环境光）：无方向的均匀光，给整个场景补底色，
 *     防止背光面 / 阴影区完全死黑。强度不宜过高，否则画面"发灰"、立体感丢失。
 * - directional（平行光）：模拟太阳光，所有光线方向一致，是场景唯一的投影光源。
 *     position 决定光线方向（从 position 指向原点），仅方向有意义、与距离无关；
 *     [20, 30, 20] 从右前上方 ~45° 角照射，阴影长度适中且立面受光均匀。
 *     color 取暖白 #fff4e5 模拟午后阳光色温，与冷色背景形成冷暖对比。
 * - hemisphere（半球光）：天空色与地面色之间的渐变光，
 *     朝上的面染上天空色、朝下的面染上地面反射色，让阴影区域的过渡更柔和自然。
 *     skyColor 取冷蓝模拟天光，groundColor 与地面色一致模拟地面反弹光。
 *
 * 强度配比逻辑（ACES 色调映射下）：
 *   平行光 1.2 为主光源 > 环境光 0.4 补底 > 半球光 0.3 修饰，
 *   三者叠加后画面明暗层次分明且不过曝。
 */
export const LIGHTING_CONFIG = {
  ambient: {
    color: '#ffffff',
    intensity: 0.4,
  },
  directional: {
    color: '#fff4e5',
    intensity: 1.2,
    position: [20, 30, 20] as [number, number, number],
  },
  hemisphere: {
    skyColor: '#8fb8de',
    groundColor: '#2a2a3e',
    intensity: 0.3,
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

/**
 * OrbitControls 配置（P1-5）
 *
 * 对裸 OrbitControls 做四项增强，解决 P1-4 调试时发现的问题
 * （十几格滚轮就能穿进墙体、拖拽可翻到地面以下）：
 *
 * - target: 相机注视焦点，设为世界原点（仓库中心），
 *     OrbitControls 的旋转 / 缩放 / 平移均以此为圆心。
 * - enableDamping + dampingFactor: 开启阻尼（惯性），松开鼠标后相机
 *     渐停而非急停，0.05 是"顺滑但不拖泥带水"的常用经验值。
 *     注意：阻尼开启后需要每帧调用 controls.update()，drei 的
 *     <OrbitControls> 内部已通过 useFrame 自动处理。
 * - minDistance / maxDistance: 缩放距离区间，防止穿墙 / 退到场景之外。
 *     minDistance 15 保证相机不会穿入仓库墙体（墙距原点 15）；
 *     maxDistance 150 远超相机初始距离（~73），允许全局俯瞰但不出雾。
 * - minPolarAngle / maxPolarAngle: 俯仰角限制（弧度），防止穿地 / 翻转。
 *     maxPolarAngle 85° ≈ 1.4835 rad，留 5° 余量防止 gizmo 指针穿地；
 *     minPolarAngle 10° ≈ 0.1745 rad，保持最低俯视角度，不让相机完全平视。
 */
export const ORBIT_CONTROLS_CONFIG = {
  target: [0, 0, 0] as [number, number, number],
  enableDamping: true,
  dampingFactor: 0.05,
  minDistance: 15,
  maxDistance: 150,
  minPolarAngle: (Math.PI / 180) * 10,
  maxPolarAngle: (Math.PI / 180) * 85,
}

/**
 * 开发辅助元素配置（P1-6）
 *
 * 坐标轴辅助器（AxesHelper）与性能监控面板（Stats）均为开发期工具，
 * 通过 import.meta.env.DEV 条件渲染，生产构建自动剔除。
 *
 * - axesHelperSize: 坐标轴辅助器线段长度。30 覆盖仓库宽度的一半，
 *     开发时一眼看清坐标原点与轴向。
 */
export const DEV_CONFIG = {
  axesHelperSize: 30,
}
