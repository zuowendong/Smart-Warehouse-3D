/**
 * 光照系统组件（P1-2）
 *
 * 将场景中的全部光源集中到独立组件统一管理，取代 P1-1 阶段散落在
 * Scene.tsx 中的占位灯光，职责：
 *   1. 环境光（ambientLight）：均匀补底色，防止阴影区死黑
 *   2. 平行光（directionalLight）：模拟太阳光，场景唯一投影光源，
 *      配置阴影相机 frustum 覆盖整个园区
 *   3. 半球光（hemisphereLight）：天光 / 地面反弹光渐变，让阴影更柔和
 *
 * 所有参数从 scene.config.ts 的 LIGHTING_CONFIG / SHADOW_CONFIG 读取，
 * 组件本身不含魔法数字，后续调光只需改配置文件。
 */

import { LIGHTING_CONFIG, SHADOW_CONFIG } from '@/config/scene.config'

const { ambient, directional, hemisphere } = LIGHTING_CONFIG

export default function Lighting() {
  return (
    <>
      {/*
       * 环境光 AmbientLight
       * 无方向、无衰减地均匀照亮所有物体，不产生阴影。
       * 作用是给画面"垫底"：保证平行光照不到的背光面仍有基础亮度。
       * 强度 0.4 只做补光，避免过高导致画面发灰、立体感丢失。
       */}
      <ambientLight color={ambient.color} intensity={ambient.intensity} />

      {/*
       * 平行光 DirectionalLight —— 模拟太阳光
       *
       * 所有光线方向平行一致，方向由 position 指向 target（默认原点）决定，
       * 与 position 的远近无关。[20, 30, 20] 从右前上方约 45° 俯射，
       * 阴影长度适中、立面受光均匀。
       *
       * 阴影相关配置（castShadow 开启后生效）：
       *   - shadow-mapSize: 阴影贴图分辨率 2048x2048，清晰度与性能的平衡点
       *   - shadow-camera-*: 阴影相机视锥。平行光的阴影相机是正交相机
       *     （OrthographicCamera），left/right/top/bottom 划定投影范围，
       *     ±60 覆盖整个仓库园区；near/far 划定深度范围。
       *     视锥外的物体不参与阴影计算——过小阴影被裁切，过大则单位面积
       *     分到的贴图像素变少、阴影发虚，因此按园区实际尺寸取值。
       *   - shadow-bias: 深度比较偏移，消除"阴影痤疮"（表面密集条纹）
       *   - shadow-normalBias: 沿法线偏移采样点，消除斜面上的自遮挡条纹
       */}
      <directionalLight
        color={directional.color}
        intensity={directional.intensity}
        position={directional.position}
        castShadow
        shadow-mapSize-width={SHADOW_CONFIG.mapSize.width}
        shadow-mapSize-height={SHADOW_CONFIG.mapSize.height}
        shadow-camera-left={SHADOW_CONFIG.camera.left}
        shadow-camera-right={SHADOW_CONFIG.camera.right}
        shadow-camera-top={SHADOW_CONFIG.camera.top}
        shadow-camera-bottom={SHADOW_CONFIG.camera.bottom}
        shadow-camera-near={SHADOW_CONFIG.camera.near}
        shadow-camera-far={SHADOW_CONFIG.camera.far}
        shadow-bias={SHADOW_CONFIG.bias}
        shadow-normalBias={SHADOW_CONFIG.normalBias}
      />

      {/*
       * 半球光 HemisphereLight
       * 在天空色（skyColor）与地面色（groundColor）之间按表面朝向渐变：
       * 法线朝上的面偏天空色，朝下的面偏地面反射色。
       * 用来模拟"天光 + 地面反弹光"，让阴影区不再是单调的灰黑，
       * 明暗过渡更柔和、更接近真实户外光照。强度 0.3 仅做修饰。
       */}
      <hemisphereLight
        color={hemisphere.skyColor}
        groundColor={hemisphere.groundColor}
        intensity={hemisphere.intensity}
      />
    </>
  )
}
