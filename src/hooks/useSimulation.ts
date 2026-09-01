/**
 * 数据模拟生命周期 Hook
 *
 * 当前职责（初始快照）：应用挂载后生成一份初始数据包灌入 store ——
 * StatusBar 的占位指标（--）由此切换为真实数字，UI 层零改动。
 *
 * 下一篇将扩展：启动 / 停止实时数据模拟器（dataSimulator），
 * 对外保持 useSimulation() 单一调用入口，App 不感知内部演进。
 */

import { useEffect } from 'react'
import { generateInitialData } from '@/services/mockData'
import { useWarehouseStore } from '@/store/useWarehouseStore'

export function useSimulation() {
  useEffect(() => {
    /*
     * 幂等守卫：初始数据在应用生命周期内只灌入一次。
     * StrictMode 开发期会双调用 effect，第二次执行到此直接返回
     * （initialize 的覆盖语义下结果相同，但少一次全量 set 更干净）。
     */
    if (useWarehouseStore.getState().initialized) return

    useWarehouseStore.getState().initialize(generateInitialData())
  }, [])
}
