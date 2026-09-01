# 3D 智慧仓库 / 园区管理系统 — 开发指导文档

> 本文档是项目的**需求规格 + 实施路线图 + 开发约定**三合一指南。
> 每次开发前对照本文档确认"当前在哪个阶段、该做什么、验收标准是什么"。
> 文档随项目演进持续更新，保持与代码同步。

---

## 一、项目概述

### 1.1 项目定位

构建一个**企业级 3D 数字孪生可视化系统**，以智慧仓库 / 物流园区为业务场景，实现"数据即视觉"的实时映射。系统不是炫技 Demo，而是一个具备数据层、逻辑层、渲染层完整架构的可工程化交付产品。

### 1.2 核心业务场景

| 场景 | 说明 | 3D 表现 |
|------|------|---------|
| 货位管理 | 货架上千个货位的占用 / 空闲 / 预留状态 | 货位格子颜色映射（绿=空闲、红=占用、黄=预留） |
| AGV 调度 | 多台 AGV 小车在巷道间移动搬运 | 小车模型沿路径移动，实时位置更新 |
| 设备监控 | 输送线、提升机、堆垛机运行状态 | 设备动画（旋转 / 升降）+ 状态颜色 |
| 车辆管理 | 园区出入口车辆进出、停车位占用 | 车辆模型移动 + 车位高亮 |
| 环境监测 | 温湿度、烟感等传感器数据 | 传感器点位的 2D 标签 + 异常告警闪烁 |
| 告警事件 | 货位超时、设备故障、区域入侵等 | 告警点位脉冲动画 + 列表面板联动 |

### 1.3 项目价值目标

- 掌握 Three.js 核心价值链：场景搭建 → 模型加载 → 数据驱动 → 性能优化 → 交互增强
- 沉淀企业级 3D 可视化架构方案：可复用的数据层 / 渲染层 / 交互层分离设计
- 形成可演示、可量化的作品集项目（含性能指标、架构图、关键代码）

---

## 二、技术栈与依赖

### 2.1 核心技术栈

| 分类 | 选型 | 版本建议 | 用途 |
|------|------|----------|------|
| 框架 | React | 18.x | UI 框架 |
| 语言 | TypeScript | 5.x | 类型安全 |
| 构建工具 | Vite | 5.x | 极速 HMR 开发体验 |
| 3D 引擎 | three | ^0.160 | 底层 3D 渲染 |
| React 绑定 | @react-three/fiber | ^8.x | React 风格声明式 3D 场景 |
| 辅助工具 | @react-three/drei | ^9.x | OrbitControls / Html / Stats 等 |
| 状态管理 | zustand | ^4.x | 轻量全局状态，3D 场景状态首选 |
| 数据请求 | axios | ^1.x | HTTP 请求（模拟接口） |
| 工具库 | lodash-es | ^4.x | 节流 / 防抖 / 深拷贝 |
| 唯一 ID | uuid | ^9.x | 生成实体唯一标识 |

### 2.2 开发依赖

| 依赖 | 用途 |
|------|------|
| @types/three | Three.js 类型定义 |
| @types/lodash-es | Lodash 类型 |
| @types/uuid | UUID 类型 |
| eslint + prettier | 代码规范 |
| @react-three/drei `<Stats />` | 开发期 FPS / DrawCall 监控 |

### 2.3 安装命令（Phase 0 执行）

```bash
# 1. 初始化项目
npm create vite@latest . -- --template react-ts

# 2. 安装核心依赖
npm install three @react-three/fiber @react-three/drei zustand axios lodash-es uuid

# 3. 安装开发依赖
npm install -D @types/three @types/lodash-es @types/uuid
```

---

## 三、项目目录结构规划

采用**功能分层 + 特性模块**混合结构，确保可维护性与可扩展性。

```
Smart-Warehouse-3D/
├── public/
│   └── models/                    # 静态模型资源（.glb / .gltf / 压缩后）
│       ├── warehouse.glb
│       └── agv.glb
├── src/
│   ├── main.tsx                   # 应用入口
│   ├── App.tsx                    # 根组件：布局编排
│   ├── App.css
│   │
│   ├── types/                     # 全局类型定义
│   │   ├── index.ts               # 通用类型
│   │   ├── warehouse.ts           # 仓库业务类型（货位、货架、设备）
│   │   ├── vehicle.ts             # 车辆 / AGV 类型
│   │   └── alarm.ts               # 告警类型
│   │
│   ├── store/                     # Zustand 状态管理
│   │   ├── useSceneStore.ts       # 3D 场景状态（相机、选中、聚焦）
│   │   ├── useWarehouseStore.ts   # 仓库业务数据状态
│   │   └── useUIStore.ts          # UI 面板状态（面板开关、告警列表）
│   │
│   ├── services/                  # 数据服务层（模拟实时数据源）
│   │   ├── mockData.ts            # 初始化模拟数据生成
│   │   ├── dataSimulator.ts       # 实时数据模拟器（定时推送）
│   │   └── api.ts                 # 预留真实 API 请求封装
│   │
│   ├── hooks/                     # 自定义 Hooks
│   │   ├── useSimulation.ts       # 启动 / 停止数据模拟
│   │   ├── useHover.ts            # 鼠标悬停高亮
│   │   └── useFrameAnimation.ts   # 帧动画辅助
│   │
│   ├── components/                # 通用 UI 组件（2D 面板）
│   │   ├── layout/
│   │   │   ├── Header.tsx         # 顶部导航栏
│   │   │   ├── Sidebar.tsx        # 左侧功能菜单
│   │   │   └── StatusBar.tsx      # 底部状态栏
│   │   ├── panels/
│   │   │   ├── OverviewPanel.tsx  # 仓库概览数据面板
│   │   │   ├── DetailPanel.tsx    # 选中对象详情面板
│   │   │   ├── AlarmPanel.tsx     # 告警列表面板
│   │   │   └── DevicePanel.tsx    # 设备监控面板
│   │   └── common/
│   │       ├── StatCard.tsx       # 统计卡片
│   │       └── LoadingScreen.tsx  # 加载过渡
│   │
│   ├── three/                     # 3D 场景核心（R3F 组件）
│   │   ├── Scene.tsx              # 场景根组件：Canvas + Lights + Controls
│   │   ├── lighting/
│   │   │   └── Lighting.tsx       # 环境光 / 平行光 / 阴影配置
│   │   ├── environment/
│   │   │   ├── Ground.tsx         # 地面 / 网格
│   │   │   ├── Building.tsx       # 建筑外墙 / 屋顶
│   │   │   └── Roads.tsx          # 园区道路
│   │   ├── warehouse/
│   │   │   ├── RackSystem.tsx     # 货架系统（InstancedMesh 渲染）
│   │   │   ├── Slot.tsx           # 单个货位（颜色映射状态）
│   │   │   └── Conveyor.tsx       # 输送线
│   │   ├── vehicles/
│   │   │   ├── AGV.tsx            # AGV 小车（路径移动）
│   │   │   ├── AGVFleet.tsx       # AGV 车队管理
│   │   │   └── Truck.tsx          # 园区货车
│   │   ├── devices/
│   │   │   ├── Stacker.tsx        # 堆垛机
│   │   │   └── Lift.tsx           # 提升机
│   │   ├── overlays/
│   │   │   ├── HtmlLabel.tsx      # CSS2D / Html 标签
│   │   │   └── AlarmMarker.tsx    # 告警脉冲标记
│   │   ├── effects/
│   │   │   └── PostProcessing.tsx # 后期处理（可选：Bloom）
│   │   └── controllers/
│   │       └── CameraController.tsx # 相机控制（聚焦 / 飞行）
│   │
│   ├── utils/                     # 工具函数
│   │   ├── color.ts               # 状态颜色映射
│   │   ├── math.ts                # 3D 数学辅助
│   │   ├── path.ts                # AGV 路径计算
│   │   └── performance.ts         # 性能监控辅助
│   │
│   ├── config/
│   │   ├── scene.config.ts        # 场景配置（光照、相机参数）
│   │   ├── warehouse.config.ts    # 仓库布局配置（行列、间距）
│   │   └── colors.ts              # 颜色常量
│   │
│   └── constants/
│       └── enums.ts               # 枚举常量（状态、类型）
│
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── AGENTS.md                      # ← 本文档
```

---

## 四、核心数据模型设计

> 数据模型是整个系统的根基。先定义清楚数据结构，再写渲染逻辑。

### 4.1 货位数据模型

```typescript
// types/warehouse.ts

/** 货位状态枚举 */
enum SlotStatus {
  EMPTY = 'empty',       // 空闲
  OCCUPIED = 'occupied', // 已占用
  RESERVED = 'reserved', // 预留
  ERROR = 'error',       // 异常
}

/** 货位实体 */
interface Slot {
  id: string;                // 唯一标识 'slot-A-01-03-02'
  rackId: string;            // 所属货架 ID
  area: string;              // 区域 'A' / 'B' / 'C'
  row: number;               // 行
  column: number;            // 列
  layer: number;             // 层
  position: [number, number, number]; // 3D 世界坐标 [x, y, z]
  status: SlotStatus;
  cargoId?: string;          // 关联货物 ID（占用时）
  updatedAt: number;         // 最后更新时间戳
}
```

### 4.2 货架数据模型

```typescript
/** 货架配置 */
interface Rack {
  id: string;
  area: string;
  rows: number;              // 货位行数
  columns: number;           // 货位列数
  layers: number;            // 货位层数
  position: [number, number, number]; // 货架基准坐标
  rotation: number;          // 旋转角度
  slotIds: string[];         // 包含的货位 ID 列表
}
```

### 4.3 AGV / 车辆数据模型

```typescript
// types/vehicle.ts

enum AGVStatus {
  IDLE = 'idle',             // 空闲
  MOVING = 'moving',         // 移动中
  LOADING = 'loading',       // 装货中
  UNLOADING = 'unloading',   // 卸货中
  CHARGING = 'charging',     // 充电中
  ERROR = 'error',           // 故障
}

interface AGV {
  id: string;
  name: string;
  position: [number, number, number]; // 实时位置
  rotation: number;          // 朝向角度
  status: AGVStatus;
  battery: number;           // 电量 0-100
  speed: number;             // 当前速度
  currentPath?: [number, number, number][]; // 当前路径点序列
  targetSlotId?: string;     // 目标货位
}
```

### 4.4 设备数据模型

```typescript
// types/warehouse.ts

enum DeviceStatus {
  RUNNING = 'running',
  STOPPED = 'stopped',
  ERROR = 'error',
  MAINTENANCE = 'maintenance',
}

type DeviceType = 'conveyor' | 'stacker' | 'lift' | 'sensor';

interface Device {
  id: string;
  name: string;
  type: DeviceType;
  position: [number, number, number];
  status: DeviceStatus;
  metrics: Record<string, number>; // 运行参数（转速、温度等）
  utilization: number;       // 利用率 0-1
}
```

### 4.5 告警数据模型

```typescript
// types/alarm.ts

enum AlarmLevel {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

interface Alarm {
  id: string;
  level: AlarmLevel;
  sourceType: 'slot' | 'device' | 'agv' | 'zone';
  sourceId: string;          // 关联实体 ID
  message: string;
  position: [number, number, number]; // 3D 定位
  timestamp: number;
  acknowledged: boolean;
}
```

### 4.6 状态管理 Store 设计

```typescript
// store/useWarehouseStore.ts
interface WarehouseState {
  slots: Record<string, Slot>;       // 货位 Map（O(1) 查找）
  racks: Rack[];                     // 货架列表
  agvs: AGV[];                       // AGV 列表
  devices: Device[];                 // 设备列表
  alarms: Alarm[];                   // 告警列表

  // Actions
  updateSlotStatus: (id: string, status: SlotStatus) => void;
  updateAGVPosition: (id: string, pos: [number, number, number]) => void;
  addAlarm: (alarm: Alarm) => void;
  acknowledgeAlarm: (id: string) => void;
}

// store/useSceneStore.ts
interface SceneState {
  selectedId: string | null;         // 当前选中实体 ID
  hoveredId: string | null;          // 当前悬停实体 ID
  focusedId: string | null;          // 相机聚焦实体 ID
  cameraTarget: [number, number, number] | null;

  setSelected: (id: string | null) => void;
  setHovered: (id: string | null) => void;
  focusOn: (id: string) => void;
}
```

---

## 五、架构分层设计

系统采用**四层架构**，职责清晰分离：

```
┌─────────────────────────────────────────────┐
│           UI 层 (2D 面板组件)                │
│  OverviewPanel / DetailPanel / AlarmPanel   │
│  职责：数据展示、用户操作入口、面板联动       │
├─────────────────────────────────────────────┤
│         渲染层 (R3F 3D 组件)                 │
│  Scene / RackSystem / AGV / Devices         │
│  职责：3D 渲染、动画、交互事件响应            │
├─────────────────────────────────────────────┤
│         状态层 (Zustand Store)               │
│  useWarehouseStore / useSceneStore / useUI  │
│  职责：全局状态管理、数据与视图的桥梁          │
├─────────────────────────────────────────────┤
│         数据层 (Services)                    │
│  dataSimulator / mockData / api             │
│  职责：数据生成、实时推送模拟、API 对接预留    │
└─────────────────────────────────────────────┘
```

**数据流向：**

```
数据层 ──(定时推送/事件)──→ 状态层(Store) ──(订阅)──→ 渲染层(3D组件)
                                                    ↕
                           状态层(Store) ──(订阅)──→ UI层(2D面板)
                                                    ↕
                     渲染层 ──(点击/悬停事件)──→ 状态层(Store)
                     UI层   ──(按钮操作)──────→ 状态层(Store)
```

**关键设计原则：**

1. **单向数据流**：数据层 → Store → 渲染层，禁止渲染层直接修改数据
2. **状态最小订阅**：每个 3D 组件只订阅自身需要的切片，避免全量 re-render
3. **数据与视图解耦**：Store 存储纯数据，3D 组件负责将数据映射为视觉表现
4. **可替换数据源**：数据层封装统一接口，mockData 和真实 API 可无缝切换

---

## 六、分阶段实施路线

> 以下为项目的核心实施计划。每个阶段有明确的**目标、任务清单、验收标准**。
> 严格按照阶段顺序推进，每个阶段验收通过后再进入下一阶段。

### Phase 0 — 项目初始化与工程搭建（预计 1-2 天）

**目标：** 搭建可运行的项目骨架，验证技术栈可用性。

**任务清单：**

- [x] P0-1 使用 Vite 创建 React + TypeScript 项目
  ```bash
  npm create vite@latest . -- --template react-ts
  ```
- [x] P0-2 安装全部依赖（见第二章安装命令）
- [x] P0-3 配置 `vite.config.ts`（路径别名 `@` → `src/`）
  ```typescript
  // vite.config.ts
  import { defineConfig } from 'vite'
  import react from '@vitejs/plugin-react'
  import path from 'path'

  export default defineConfig({
    plugins: [react()],
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
  })
  ```
- [x] P0-4 配置 `tsconfig.json` 的 `paths` 别名，与 vite 别名保持一致
- [x] P0-5 创建第四章定义的全部目录骨架和占位文件
- [x] P0-6 创建最小可运行 3D 场景：一个旋转的立方体
  ```tsx
  // src/App.tsx
  import { Canvas } from '@react-three/fiber'
  import { OrbitControls } from '@react-three/drei'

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
      <Canvas camera={{ position: [3, 3, 3], fov: 50 }} shadows>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} castShadow />
        <Box />
        <OrbitControls />
      </Canvas>
    )
  }
  ```
- [x] P0-7 配置 ESLint + Prettier（可选但推荐）
- [x] P0-8 提交初始 Git commit

**验收标准：**
- ✅ `npm run dev` 启动后浏览器显示一个橙色立方体
- ✅ 鼠标可旋转 / 缩放 / 平移视角（OrbitControls 生效）
- ✅ `@/` 路径别名在 import 中可用
- ✅ TypeScript 无类型报错

---

### Phase 1 — 核心场景搭建与基础交互（预计 1-2 周）

**目标：** 用基础几何体搭建出仓库 / 园区的静态雏形，具备完整的光照、阴影和相机控制。

**任务清单：**

- [x] P1-1 搭建场景基础设施
  - 创建 `Scene.tsx` 作为 3D 场景根组件
  - 配置 Canvas：抗锯齿、阴影、色调映射（toneMapping）
  - 配置相机初始位置和 FOV
  - 添加雾效（fog）增强空间纵深感

- [x] P1-2 搭建光照系统（`Lighting.tsx`）
  - 环境光（ambientLight）补底色
  - 平行光（directionalLight）模拟太阳光，开启阴影投射
  - 配置阴影相机（shadow camera）的 frustum 覆盖整个场景
  - 可选：添加半球光（hemisphereLight）让阴影更柔和

- [x] P1-3 搭建地面与环境（`Ground.tsx` / `Building.tsx`）
  - 地面：大尺寸 Plane，接收阴影，添加网格纹理（GridHelper 或贴图）
  - 仓库外墙：用 BoxGeometry 搭建四面墙体（只渲染可见面优化）
  - 屋顶：可切换显示 / 隐藏（便于查看室内）
  - 园区道路：用 Plane + 不同材质绘制路径

- [x] P1-4 构建货架系统骨架（`RackSystem.tsx`）
  - 定义货架配置参数（行、列、层数、间距）
  - 用 BoxGeometry 搭建货架框架结构（立柱、横梁）
  - 计算每个货位的世界坐标位置
  - 暂时用统一颜色的 Box 占位表示货位

- [x] P1-5 集成 OrbitControls 增强
  - 限制相机角度（防止穿地 / 翻转）
  - 限制缩放范围（minDistance / maxDistance）
  - 配置阻尼（damping）让操作更顺滑
  - 设置场景中心点（target）为仓库中心

- [x] P1-6 添加场景辅助元素
  - 添加坐标轴辅助器（AxesHelper）开发期使用
  - 添加 `<Stats />`（drei）监控 FPS / DrawCall
  - 添加加载过渡界面

- [x] P1-7 搭建基础 UI 布局
  - Header：项目标题 + 视图切换按钮
  - 3D 场景占据中央主区域
  - 预留侧边栏和底部状态栏位置

**关键配置参考：**

```typescript
// config/scene.config.ts
export const SCENE_CONFIG = {
  camera: {
    initialPosition: [30, 25, 30] as [number, number, number],
    fov: 50,
    near: 0.1,
    far: 1000,
  },
  controls: {
    minDistance: 5,
    maxDistance: 100,
    maxPolarAngle: Math.PI / 2.1, // 防止穿到地下
    enableDamping: true,
    dampingFactor: 0.05,
    target: [0, 0, 0] as [number, number, number],
  },
  fog: {
    color: '#1a1a2e',
    near: 50,
    far: 150,
  },
  shadows: {
    enabled: true,
    type: 'PCFSoftShadowMap',
  },
}

// config/warehouse.config.ts
export const WAREHOUSE_CONFIG = {
  groundSize: { width: 80, depth: 60 },
  racks: [
    { area: 'A', rows: 4, columns: 10, layers: 4, position: [-20, 0, -10] as [number, number, number] },
    { area: 'B', rows: 4, columns: 10, layers: 4, position: [-20, 0, 10] as [number, number, number] },
    { area: 'C', rows: 4, columns: 10, layers: 4, position: [5, 0, -10] as [number, number, number] },
    { area: 'D', rows: 4, columns: 10, layers: 4, position: [5, 0, 10] as [number, number, number] },
  ],
  slotSize: { width: 1.2, height: 1.0, depth: 1.5 },
  slotGap: 0.1,
}
```

**验收标准：**
- ✅ 场景中可见地面、4 组货架框架、仓库墙体
- ✅ 光照产生柔和阴影，地面正确接收阴影
- ✅ OrbitControls 可流畅旋转 / 缩放，有阻尼感，不会穿地
- ✅ Stats 显示 FPS 稳定 55+
- ✅ 场景布局合理，视角下能看到完整仓库结构
- ✅ 代码结构清晰，配置参数抽离到 config 文件

---

### Phase 2 — 数据驱动的动态可视化（预计 2-3 周）⭐核心

**目标：** 建立完整数据层，让场景“活”起来——货位状态变化、AGV 移动、设备运转、告警触发全部由数据驱动。

**任务清单：**

- [x] P2-1 实现数据模型与 Store（2026-08-28）
  - [x] 创建第四章定义的全部 `types/` 类型文件
    （enum 因 tsconfig 的 erasableSyntaxOnly 改为 const 对象 + 同名类型模式；
    Slot 继承 rackLayout 的 SlotLayout，业务数据与渲染几何同源）
  - [x] 实现 `useWarehouseStore.ts`：slots（Map 结构）、agvs、devices、alarms
    （含增量维护的 slotStats 派生统计、告警容量裁剪、独立选择器；
    验证脚本 54 项断言全部通过，见 docs/p2-1.md）
  - [x] 实现 `useSceneStore.ts`：selectedId、hoveredId、focusedId
    （全部幂等写入，focusOn 防御性拷贝坐标）
  - [x] 实现 `useUIStore.ts`：面板开关、过滤条件
    （activeView 视图切换 + slotStatusFilter 货位状态过滤；
    Sidebar 导航已激活，StatusBar 已接入实时统计并支持未初始化降级）

- [x] P2-2 生成初始化模拟数据（`mockData.ts`）（2026-08-31）
  - [x] 根据货架配置生成全部货位数据，随机分配状态（约 60% 占用）
    （实测 seed=42：occupied 60.3% / reserved 11.9% / error 1.4% / empty 26.4%，
    口径占用率 72.2%；cargoId 为 cargo-0001..N 连续序列）
  - [x] 生成 5-8 台 AGV，分布在各巷道
    （8 台出生表：4 IDLE + 2 MOVING + 1 LOADING + 1 CHARGING；
    位置全部从巷道几何推导，MOVING 附 L 形可行走路径，
    LOADING 停靠目标列作业面）
  - [x] 生成设备数据（输送线、堆垛机、传感器）
    （2 输送线 + 4 堆垛机 + 4 传感器；堆垛机位置与货架作业面
    同源推导 rackApproach；C 区堆垛机初始 ERROR 供告警锚定）
  - [x] 生成初始告警数据
    （3 条全部锚定真实异常实体：ERROR 设备 / ERROR 货位 / 大门 ZONE，
    时间倒序排列）
  - [x] 输出函数：`generateInitialData(): { slots, racks, agvs, devices, alarms }`
    （mulberry32 种子化随机，同种子完全可复现；经 hooks/useSimulation
    幂等灌入 store，StatusBar 占位指标自动切换为真实数字；
    验证脚本 44 项断言全部通过，见 docs/p2-2.md）

- [ ] P2-3 实现实时数据模拟器（`dataSimulator.ts`）⭐
  - 核心类 `DataSimulator`，支持 `start()` / `stop()` / `setInterval(ms)`
  - 模拟行为：
    - 货位状态随机变化（空 → 占用 / 占用 → 空）
    - AGV 沿预设路径移动（位置插值更新）
    - AGV 状态切换（移动 → 装货 → 移动 → 卸货）
    - 设备利用率波动
    - 随机触发告警事件
  - 每次更新调用 Store 的 action 方法
  - **设计为可替换接口**：后续可无缝替换为真实 WebSocket

  ```typescript
  // services/dataSimulator.ts 核心接口设计
  interface DataSource {
    start(): void;
    stop(): void;
    onUpdate(callback: (update: DataUpdate) => void): void;
  }

  interface DataUpdate {
    type: 'slot' | 'agv' | 'device' | 'alarm';
    payload: Partial<Slot | AGV | Device | Alarm>;
  }
  ```

- [ ] P2-4 货位状态可视化（`Slot.tsx`）
  - 根据状态映射颜色：空闲=绿、占用=红、预留=黄、异常=闪烁红
  - 状态变化时使用过渡动画（颜色渐变 / 缩放脉冲）
  - 颜色映射函数抽离到 `utils/color.ts`

  ```typescript
  // utils/color.ts
  const STATUS_COLOR_MAP: Record<SlotStatus, string> = {
    [SlotStatus.EMPTY]: '#22c55e',     // 绿
    [SlotStatus.OCCUPIED]: '#ef4444',  // 红
    [SlotStatus.RESERVED]: '#eab308',  // 黄
    [SlotStatus.ERROR]: '#dc2626',     // 深红闪烁
  }
  ```

- [ ] P2-5 AGV 动态移动（`AGV.tsx` / `AGVFleet.tsx`）
  - 使用 `useFrame` 在每帧更新 AGV 位置（沿路径插值）
  - 根据 status 显示不同颜色 / 动画
  - 移动时车头朝向跟随行进方向（lookAt）
  - 装货 / 卸货时显示状态指示

- [ ] P2-6 设备运行可视化（`Conveyor.tsx` / `Stacker.tsx`）
  - 输送线：滚筒旋转动画（useFrame 驱动 rotation）
  - 堆垛机：沿 Z 轴 / Y 轴移动动画
  - 设备状态颜色映射（运行=绿、停止=灰、故障=红）

- [ ] P2-7 数据统计 UI 面板（`OverviewPanel.tsx`）
  - 实时显示：总货位数 / 占用率 / AGV 在线数 / 活跃告警数
  - 数据从 Store 订阅，自动更新
  - 货位占用率进度条

- [ ] P2-8 模拟控制
  - 添加“暂停 / 继续 / 加速”模拟控制按钮
  - 可调节数据更新频率

**数据流向验证（必须跑通）：**
```
DataSimulator.start()
  → 每 2s 生成 Slot 状态变更
  → 调用 useWarehouseStore.updateSlotStatus()
  → Slot 组件订阅到状态变化
  → 颜色从绿渐变到红
```

**验收标准：**
- ✅ 场景加载后自动开始数据模拟，货位颜色每隔几秒发生变化
- ✅ AGV 小车在巷道间平滑移动，朝向正确
- ✅ 输送线滚筒持续旋转，堆垛机上下移动
- ✅ 概览面板数据实时更新（占用率动态变化）
- ✅ 可暂停 / 继续 / 加速模拟
- ✅ 关闭再开启模拟，数据状态连续不丢失
- ✅ 暂停模拟时 FPS 不受影响（说明渲染与数据解耦）

---

### Phase 3 — 性能优化与交互增强（预计 2-3 周）⭐拉开差距

**目标：** 解决海量数据渲染性能问题，实现专业级交互体验。这是体现资深经验的关键阶段。

**任务清单：**

#### A. 性能优化

- [ ] P3-1 InstancedMesh 渲染货位 ⭐关键
  - 问题：4 组货架 × 4 行 × 10 列 × 4 层 = 640 个货位，单独 mesh 性能差
  - 方案：用 `InstancedMesh` 将同区域货位合并为单个 draw call
  - 每个实例通过 `instanceColor` 设置独立颜色
  - 状态变化时只更新对应实例的 color matrix，不重建几何体
  - 参考 `@react-three/drei` 的 `<Instances />` / `<Instance />` 或手动 InstancedMesh

  ```typescript
  // 核心思路：单区域货位用一个 InstancedMesh
  // 640 个货位从 640 个 draw call 降为 4 个（每区域一个）
  ```

- [ ] P3-2 LOD（细节层次）应用
  - 对复杂模型（AGV、堆垛机）使用 `<Detailed>` (drei) 或 LOD
  - 近距离：高精度模型
  - 中距离：简化模型
  - 远距离：低面数替代体

- [ ] P3-3 模型加载优化
  - 准备 GLB 模型替代纯几何体（AGV、货架等）
  - 使用 Draco 压缩模型（`DracoLoader` / gltf-pipeline）
  - 使用 `useGLTF` (drei) 悬挂加载 + preload
  - 加载进度展示

- [ ] P3-4 渲染优化
  - 开启 `frustumCulled`（视锥剔除）
  - 静态物体合并几何体（mergeBufferGeometries）
  - 复用材质实例，避免重复创建
  - 阴影只对关键物体投射，调优 shadow map 分辨率
  - 使用 `useMemo` 缓存几何体和材质

- [ ] P3-5 状态订阅优化
  - 避免组件订阅整个 slots 对象
  - 使用 selector 精确订阅：`useWarehouseStore(s => s.slots[id])`
  - 批量更新使用 transient update（`useStore.subscribe`）
  - AGV 高频位置更新使用 `useFrame` + ref 直接操作，不走 React re-render

  ```typescript
  // AGV 位置更新：用 ref 直接操作，避免每帧触发 React re-render
  const agvRef = useRef<THREE.Group>(null)
  useFrame(() => {
    const agv = useWarehouseStore.getState().agvs.find(a => a.id === id)
    if (agv && agvRef.current) {
      agvRef.current.position.set(...agv.position)
    }
  })
  ```

- [ ] P3-6 性能指标建立
  - 记录优化前后的 FPS / DrawCall / 内存占用
  - 使用 `Stats` + Chrome Performance 面板对比
  - 在文档中记录优化效果数据

#### B. 交互增强

- [ ] P3-7 鼠标悬停高亮（Raycaster）
  - 使用 R3F 的 `onPointerOver` / `onPointerOut` 事件
  - 悬停时：货位边框高亮（EdgesGeometry）或缩放放大
  - 显示 tooltip（Html 组件）展示货位基本信息

- [ ] P3-8 点击选中与详情面板
  - 点击 3D 物体 → 设置 `useSceneStore.selectedId`
  - 右侧弹出 `DetailPanel` 显示选中对象完整信息
  - 选中物体添加高亮轮廓（OutlinePass 或发光效果）
  - 点击空白处取消选中

- [ ] P3-9 CSS2D / Html 标签叠加（`HtmlLabel.tsx`）
  - 在 AGV 上方显示名称 + 状态 + 电量
  - 在设备上方显示运行参数
  - 标签随相机距离自动缩放 / 隐藏（距离过远不显示）
  - 使用 `@react-three/drei` 的 `<Html />` 组件

- [ ] P3-10 告警标记与脉冲动画（`AlarmMarker.tsx`）
  - 告警点位显示脉冲扩散圆环动画
  - 不同告警级别不同颜色
  - 点击告警标记 → 相机飞向该位置 + 弹出详情

- [ ] P3-11 相机飞行聚焦（`CameraController.tsx`）
  - 点击列表项 / 告警 → 相机平滑飞行到目标位置
  - 使用 `useFrame` 做位置插值或 GSAP / lerp
  - 飞行完成后自动看向目标

- [ ] P3-12 列表与 3D 联动
  - 告警列表点击 → 3D 场景聚焦对应位置 + 高亮
  - AGV 列表点击 → 相机跟随该 AGV
  - 3D 选中 → 列表对应项高亮

**验收标准：**
- ✅ 优化后货位渲染 DrawCall 从 640+ 降至个位数
- ✅ 1000+ 货位场景 FPS 稳定 50+
- ✅ 鼠标悬停货位有高亮反馈 + tooltip
- ✅ 点击物体弹出详情面板，选中状态有视觉区分
- ✅ AGV 上方有实时数据标签
- ✅ 告警点位有脉冲动画，点击可飞行聚焦
- ✅ 列表与 3D 场景双向联动
- ✅ 文档记录了优化前后性能对比数据

---

### Phase 4 — 完善与扩展（预计 1-2 周）

**目标：** 打磨产品完成度，增加差异化亮点功能。

**任务清单：**

- [ ] P4-1 视图模式切换
  - 俯视图 / 透视视图 / 第一人称视角
  - 货位热力图模式（按区域占用率着色）
  - X 光模式（半透明墙体，查看室内）

- [ ] P4-2 时间轴回放（可选高级功能）
  - 记录历史数据快照
  - 拖动时间轴回放历史状态

- [ ] P4-3 后期处理效果（可选）
  - Bloom 发光（告警标记 / 高亮物体）
  - 景深效果（聚焦区域清晰，远处模糊）
  - 使用 `@react-three/postprocessing`

- [ ] P4-4 响应式适配
  - 不同屏幕尺寸下 UI 面板自适应
  - 移动端触控操作支持

- [ ] P4-5 数据导出
  - 导出当前快照为 JSON
  - 导出场景截图

- [ ] P4-6 部署准备
  - 配置生产构建优化（代码分割、资源压缩）
  - 部署到 Vercel / Netlify
  - 编写项目 README（含截图、架构图、性能数据）

**验收标准：**
- ✅ 至少 2 种视图模式可切换
- ✅ 热力图模式正确渲染
- ✅ 整体视觉打磨完成，无明显的未完成模块
- ✅ 项目可在线访问演示

---

## 七、性能优化策略详解

> 本节是对 Phase 3 性能优化任务的深度展开，作为实施时的参考手册。

### 7.1 InstancedMesh（实例化网格）

**适用场景：** 大量相同几何体（货位、货架格子、传感器点位）

**原理：** 将 N 个相同几何体合并为 1 个 draw call，通过 instanceMatrix 设置每个实例的位置 / 旋转 / 缩放，通过 instanceColor 设置独立颜色。

**R3F 中的用法：**

```tsx
import { Instances, Instance } from '@react-three/drei'

function SlotInstances({ slots }) {
  return (
    <Instances limit={slots.length} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1.2]} />
      <meshStandardMaterial vertexColors />
      {slots.map(slot => (
        <Instance
          key={slot.id}
          position={slot.position}
          color={STATUS_COLOR_MAP[slot.status]}
          onClick={(e) => handleSelect(slot.id, e)}
          onPointerOver={(e) => handleHover(slot.id, e)}
        />
      ))}
    </Instances>
  )
}
```

**动态更新颜色的关键：** 状态变化时不要重新渲染整个 Instances 列表，而是通过 ref 获取 Instance 直接修改颜色。

### 7.2 LOD（细节层次）

**适用场景：** 复杂模型（AGV、堆垛机、建筑）

**原理：** 根据相机距离切换不同精度的模型，远处用低面数模型。

```tsx
import { Detailed } from '@react-three/drei'

function AGVWithLOD({ position }) {
  return (
    <Detailed distances={[0, 15, 35]} position={position}>
      <HighPolyAGV />   {/* 近距离：精细模型 */}
      <MidPolyAGV />     {/* 中距离：简化模型 */}
      <LowPolyAGV />     {/* 远距离：低面数 */}
    </Detailed>
  )
}
```

### 7.3 模型压缩（Draco）

**流程：**
1. 用 Blender 或在线工具导出 GLB 模型
2. 使用 `gltf-pipeline` 进行 Draco 压缩
   ```bash
   npx gltf-pipeline -i model.glb -o model-draco.glb -d
   ```
3. R3F 中使用 `useGLTF` 加载，自动支持 Draco
   ```tsx
   import { useGLTF } from '@react-three/drei'
   // 需要设置 Draco 解码器路径
   useGLTF.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/')
   ```

### 7.4 状态更新性能模式对比

| 模式 | 触发 React re-render | 适用场景 |
|------|---------------------|----------|
| `useStore(selector)` | 是 | 低频更新（状态变更、选中） |
| `useStore.getState()` + ref | 否 | 高频更新（每帧位置、动画） |
| `useStore.subscribe()` (transient) | 否 | 批量数据更新、外部数据源推送 |

**黄金法则：** 高频更新（每帧）的东西绝不能走 React 渲染周期，必须用 ref 直接操作 Three.js 对象。

### 7.5 性能检查清单

- [ ] Stats 面板 FPS 稳定 50+（目标 60）
- [ ] DrawCall 数量 < 100（优化后）
- [ ] 无内存泄漏（长时间运行内存不持续增长）
- [ ] Chrome Performance 无长任务（> 50ms）
- [ ] 场景对象在卸载时正确 dispose
- [ ] texture / geometry / material 复用而非重复创建

---

## 八、交互设计规范

### 8.1 鼠标交互事件清单

| 事件 | R3F API | 用途 |
|------|---------|------|
| 悬停 | `onPointerOver` / `onPointerOut` | 高亮 + tooltip |
| 点击 | `onClick` | 选中 + 详情面板 |
| 右键 | `onContextMenu` | 上下文菜单（可选） |
| 拖拽 | `onPointerDown` + `useFrame` | 拖拽 3D 物体（可选） |

**注意：** R3F 事件使用 Raycaster 自动拾取，无需手动写 raycaster 代码。事件会冒泡，用 `e.stopPropagation()` 阻止。

### 8.2 选中与高亮视觉规范

| 状态 | 视觉表现 |
|------|----------|
| 默认 | 原始颜色 |
| 悬停 | 边缘发光（emissive 提升）+ 轻微缩放 1.05x |
| 选中 | 持续轮廓高亮 + 颜色提亮 |
| 告警 | 脉冲闪烁动画 |

### 8.3 相机飞行规范

- 飞行时长：800ms - 1200ms（太快头晕，太慢拖沓）
- 缓动函数：easeInOutCubic
- 飞行中禁用 OrbitControls，结束后恢复
- 飞行后相机距离目标约 5-8 个单位

### 8.4 Html 标签规范

- 距离 > 50 单位时自动隐藏（避免远处标签堆积）
- 标签内容精简（名称 + 关键状态值）
- 标签不遮挡核心 3D 内容
- 使用 `occlude` 属性让标签被 3D 物体遮挡

---

## 九、开发约定

### 9.1 代码规范

- 组件文件名：PascalCase（`RackSystem.tsx`）
- Hook 文件名：camelCase + use 前缀（`useSimulation.ts`）
- 工具函数：camelCase（`getStatusColor`）
- 常量：UPPER_SNAKE_CASE（`STATUS_COLOR_MAP`）
- 枚举：PascalCase + 值为 camelCase

### 9.2 3D 组件编写约定

1. **几何体和材质必须 `useMemo`**：避免每帧重建
   ```tsx
   const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
   const material = useMemo(() => new THREE.MeshStandardMaterial({ color: 'red' }), [])
   ```
2. **useFrame 中的逻辑要轻量**：不要在 useFrame 中创建对象 / 数组
3. **组件卸载时 dispose**：防止内存泄漏
4. **事件处理函数用 useCallback**：避免不必要的 re-render

### 9.3 Store 编写约定

1. 每个业务域一个 Store（warehouse / scene / ui）
2. Action 命名：动词 + 名词（`updateSlotStatus` / `addAlarm`）
3. 大量数据用 Map / Record 存储，保证 O(1) 查找
4. 使用 immer 中间件简化不可变更新（可选）

### 9.4 Git 提交规范

``n
<type>: <description>
```

类型：feat（新功能）/ fix（修复）/ refactor（重构）/ perf（性能优化）/ docs（文档）/ chore（杂项）

示例：
- `feat: 实现货位状态实时颜色映射`
- `perf: 使用 InstancedMesh 优化货位渲染`
- `fix: 修复 AGV 移动时朝向错误`

### 9.5 文件大小限制

- 单个组件文件不超过 200 行，超过则拆分
- 单个 Store 文件不超过 150 行
- 工具函数文件不超过 100 行

---

## 十、常见问题与避坑指南（FAQ）

### Q1：场景很卡，FPS 很低怎么办？

**排查顺序：**
1. 打开 `<Stats />` 查看 FPS / DrawCall
2. DrawCall 过高 → 检查是否用了 InstancedMesh
3. FPS 间歇性掉帧 → 检查是否每帧创建对象（垃圾回收）
4. React re-render 过多 → 检查 Store 订阅是否过粗
5. 阴影太重 → 降低 shadow map 分辨率或减少投射阴影物体

### Q2：OrbitControls 操作不流畅 / 穿地面怎么办？

- 确保 `enableDamping={true}` 且在 Canvas 外部用 `useFrame` 调用 `controls.update()`
- 设置 `maxPolarAngle` 略小于 `Math.PI / 2`（如 `Math.PI / 2.1`）
- R3F 的 `<OrbitControls />` 自带 damping 更新，无需手动调用

### Q3：useFrame 中更新 React state 导致卡顿？

**绝不要在 useFrame 中调用 setState。** 应该：
- 用 `useRef` 存储需要每帧更新的值
- 在 useFrame 中直接修改 ref.current 的 Three.js 属性（position / rotation）
- 只有需要触发 UI 更新时才更新 state，且使用节流

### Q4：Html 标签性能差，数量多时卡顿？

- drei 的 `<Html>` 组件大量使用会拖慢性能
- 替代方案：使用 `<Billboard>` + `<Text>`（three.js 原生 Text）
- 或者：只在悬停 / 选中时显示标签，而非全部常驻
- 远距离自动隐藏标签

### Q5：模型加载慢 / 白屏？
1. 使用 Draco 压缩模型
2. 用 `useGLTF.preload()` 预加载
3. 添加 Suspense + Loading fallback
4. 模型放在 `public/models/` 目录，避免被 Vite 处理

### Q6：内存持续增长（内存泄漏）？
- 检查几何体 / 材质是否在组件卸载时 dispose
- 检查 useFrame 中是否创建了未释放的闭包引用
- 检查 Store subscribe 是否在 unmount 时取消订阅

---

## 十一、进度追踪

> 每次开发后更新本表的勾选状态，保持对整体进度的可视化。

| 阶段 | 状态 | 完成日期 | 备注 |
|------|------|----------|------|
| Phase 0 - 项目初始化 | ✅ 已完成 | 2026-07-27 | f200b0d |
| Phase 1 - 场景搭建 | ✅ 已完成 | 2026-08-26 | p1-1 ~ p1-7（e1f470d）|
| Phase 2 - 数据驱动 | 🔄 进行中 | | P2-1 已完成，P2-2 起 |
| Phase 3 - 性能与交互 | ⬜ 未开始 | | |
| Phase 4 - 完善扩展 | ⬜ 未开始 | | |

**状态图例：** ⬜ 未开始 / 🔄 进行中 / ✅ 已完成

---

## 附录：关键学习资源

| 资源 | 用途 |
|------|------|
| [React Three Fiber 文档](https://docs.pmnd.rs/react-three-fiber) | R3F 核心 API |
| [Drei 文档](https://drei.docs.pmnd.rs/) | 辅助组件库 |
| [Three.js 文档](https://threejs.org/docs/) | 底层 3D API |
| [Three.js Journey](https://threejs-journey.com/) | 系统学习课程 |
| [POIMandres 社区](https://pmnd.rs/) | R3F 生态 |

---

*本文档最后更新：项目初始版本。随开发进度持续迭代。*

---

