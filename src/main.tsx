// 必须最先导入：在任何 three / R3F 模块执行前接管 console.warn，
// 过滤已知无害的依赖内部弃用警告（详见文件内说明）
import './utils/suppressKnownWarnings'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
