/**
 * 已知无害警告过滤器
 *
 * 背景：three r183+ 弃用了 THREE.Clock（构造时打印警告），而 @react-three/fiber v9
 * 内部渲染循环仍硬编码使用 new THREE.Clock() 计时，应用层无注入口可替换。
 * 官方计划在 R3F v10 才迁移到 THREE.Timer（pmndrs/react-three-fiber#3741）。
 *
 * 策略：拦截 console.warn，仅吞掉这一条已确认来自依赖内部、且无法在
 * 应用层修复的弃用提示，其余警告原样放行，避免掩盖真实问题。
 *
 * ⚠️ 升级 @react-three/fiber 到 v10 后应删除本文件及 main.tsx 中的引用。
 */

/** 需要静默的警告特征子串列表（精确匹配已知无害警告，避免误伤） */
const SUPPRESSED_WARNING_PATTERNS = [
  // 来源：R3F v9 内部 new THREE.Clock()，等 v10 迁移 THREE.Timer 后移除
  'THREE.Clock: This module has been deprecated.',
]

const originalWarn = console.warn.bind(console)

console.warn = (...args: unknown[]) => {
  const first = args[0]
  if (
    typeof first === 'string' &&
    SUPPRESSED_WARNING_PATTERNS.some((pattern) => first.includes(pattern))
  ) {
    return
  }
  originalWarn(...args)
}
