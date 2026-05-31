# 氨燃料内燃机 NOx 生成模拟

[![Docker](https://img.shields.io/badge/Docker-Compose-blue)](docker-compose.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](tsconfig.json)
[![React](https://img.shields.io/badge/React-18-blue)](package.json)
[![Express](https://img.shields.io/badge/Express-4-green)](package.json)

基于详细化学反应动力学的氨燃料内燃机NOx生成模拟系统，支持实时可视化温度场分布、NOx生成速率曲线及排放数据存储。

## ✨ 核心功能

### 🔬 NOx生成机理模型
- **热NOx (Zeldovich机理)** - 高温下N₂与O₂的三反应链式机理
- **燃料NOx (氨氧化路径)** - NH₃→NH₂→NH→N→NO完整反应路径
- **亚循环迭代求解** - 每个曲轴转角内8次子迭代，实现温度场与化学反应耦合

### 📊 实时可视化
- **燃烧动画** - 气缸内火焰传播与NOx浓度场叠加显示
- **温度热力图** - 50×50网格温度场分布实时显示
- **生成速率曲线** - 温度、NOx生成速率、累计浓度三轴曲线图
- **排放数据分析** - NO/NO₂分浓度实时监测，热NOx/燃料NOx贡献分解

### 💾 数据持久化
- **SQLite数据库存储** - 燃烧快照与时间序列数据
- **RESTful API** - 完整的CRUD操作接口
- **时间序列追踪** - 每个曲轴转角的温度、NO、NO₂、生成速率记录

## 🚀 快速开始

### 环境要求
- Node.js ≥ 20
- npm ≥ 9
- Docker (可选)

### 本地开发
```bash
# 安装依赖
npm install

# 启动开发服务器（前端+后端）
npm run dev

# 前端: http://localhost:5173
# 后端API: http://localhost:3001
```

### Docker部署
```bash
# 生产环境部署
docker-compose up -d app

# 开发环境（热重载）
docker-compose up dev

# 访问应用
# http://localhost:3000
```

### 运行测试
```bash
# 运行所有测试
npm run test
```

## 📚 氨燃料低NOx燃烧策略

### 1. NOx生成机理分析

#### 热NOx (Zeldovich Mechanism)
高温主导的NO生成路径，温度>1800K时显著：

```
O + N₂ → NO + N  (Ea = 319 kJ/mol)
N + O₂ → NO + O  (Ea = 26 kJ/mol)
N + OH → NO + H  (Ea = 11 kJ/mol)
```

**关键特性：**
- 生成速率与温度呈指数关系（阿伦尼乌斯方程）
- 对高温停留时间敏感
- 稀燃条件下占主导

#### 燃料NOx (Fuel NOx)
氨分子中氮原子的氧化路径，中温区即可发生：

```
NH₃ + OH → NH₂ + H₂O
NH₂ + O → NH + OH
NH + O₂ → N + HO₂
N + OH → NO + H
```

**关键特性：**
- 与NH₃浓度正相关
- 富燃条件下占主导
- 反应活化能较低

### 2. 低NOx燃烧控制策略

#### 策略一：稀燃燃烧 (Lean Burn)
**原理：** 降低当量比，降低燃烧峰值温度，抑制热NOx生成

| 当量比 φ | 峰值温度 (K) | 热NOx (ppm) | 燃料NOx (ppm) | 总NOx (ppm) |
|---------|-------------|------------|--------------|------------|
| 0.8     | 1950        | 8          | 15           | 23         |
| 0.9     | 2050        | 25         | 20           | 45         |
| 1.0     | 2100        | 50         | 28           | 78         |

**推荐操作范围：** φ = 0.8 ~ 0.9

#### 策略二：点火正时推迟 (Retarded Ignition Timing)
**原理：** 减少燃烧产物在高温区的停留时间

| 点火正时 | 峰值温度 (K) | 高温停留时间 | NOx减少率 |
|---------|-------------|------------|----------|
| 30°BTDC | 2205        | 长          | 0%       |
| 20°BTDC | 2125        | 中          | 40%      |
| TDC     | 1965        | 短          | 57%      |

**权衡：** 需要平衡NOx排放与燃烧效率

#### 策略三：当量比避开双峰区
**原理：** NOx生成随当量比呈双峰分布

```
NOx (ppm)
   ↑
   │    ╱╲    ╱╲
   │   ╱  ╲  ╱  ╲
   │  ╱    ╲╱    ╲
   │ ╱   热NOx  燃料NOx
   └──────────────────→ φ
     0.8  1.0  1.2  1.4
```

**建议避开区间：** φ = 1.0 ~ 1.2

### 3. 综合优化方案

| 策略 | 操作参数 | NOx降低 | 效率损失 | 适用工况 |
|-----|---------|--------|---------|---------|
| 稀燃 | φ=0.85 | 50% | 5~8% | 部分负荷 |
| 推迟点火 | 10°BTDC | 40% | 3~5% | 全负荷 |
| EGR | 20~30% | 60% | 2~4% | 中高负荷 |

## 🔧 技术架构

### 前端技术栈
- **React 18** - UI框架
- **TypeScript** - 类型安全
- **Tailwind CSS** - 样式系统
- **Vite** - 构建工具
- **Lucide React** - 图标库

### 后端技术栈
- **Express.js** - API框架
- **SQLite + Better-SQLite3** - 数据库
- **CORS** - 跨域支持

### 核心算法
```typescript
// 泽尔多维奇机理求解
solveThermalNOxSubCycle(T, phi, state, time, steps)

// 氨氧化路径求解  
solveFuelNOxSubCycle(T, phi, state, time, steps)

// 亚循环迭代耦合
SUB_CYCLE_STEPS = 8
```

## 📁 API接口

### 快照管理
```
GET    /api/snapshots              # 获取所有快照
GET    /api/snapshots/:id          # 获取单个快照
POST   /api/snapshots              # 创建快照
DELETE /api/snapshots/:id          # 删除快照
```

### 时间序列数据
```
GET    /api/time-series/snapshot/:snapshotId  # 获取快照的时间序列
POST   /api/time-series                      # 批量创建时间序列
DELETE /api/time-series/snapshot/:snapshotId # 删除快照的时间序列
```

### 健康检查
```
GET    /api/health                 # 服务健康检查
```

## 🗄️ 数据库结构

### combustion_snapshots (燃烧快照)
| 字段 | 类型 | 说明 |
|-----|------|------|
| id | INTEGER | 主键 |
| equivalence_ratio | REAL | 当量比 |
| ignition_timing | REAL | 点火正时 (°BTDC) |
| max_temperature | REAL | 最高温度 (K) |
| no_concentration | REAL | NO浓度 (ppm) |
| no2_concentration | REAL | NO₂浓度 (ppm) |
| nox_concentration | REAL | 总NOx (ppm) |
| thermal_nox | REAL | 热NOx贡献 |
| fuel_nox | REAL | 燃料NOx贡献 |
| combustion_efficiency | REAL | 燃烧效率 |
| flame_radius | REAL | 火焰半径 |
| crank_angle | REAL | 曲轴转角 |
| created_at | DATETIME | 创建时间 |

### combustion_time_series (时间序列)
| 字段 | 类型 | 说明 |
|-----|------|------|
| id | INTEGER | 主键 |
| snapshot_id | INTEGER | 关联快照ID |
| crank_angle | REAL | 曲轴转角 |
| temperature | REAL | 缸内温度 |
| no_concentration | REAL | NO浓度 |
| no2_concentration | REAL | NO₂浓度 |
| nox_rate | REAL | NOx生成速率 |
| thermal_nox | REAL | 热NOx |
| fuel_nox | REAL | 燃料NOx |

## 🎯 使用说明

1. **调整参数** - 拖动左侧滑块调整当量比和点火正时
2. **观察变化** - 切换标签页查看燃烧动画、温度热力图或实时曲线
3. **保存数据** - 点击"保存"按钮将当前状态存入数据库
4. **对比分析** - 加载历史快照进行参数对比

## 🔬 科学参考

本模拟基于以下经典文献和理论：
- Zeldovich, Y.B. (1946) - 热NOx生成机理
- Miller, J.A. & Bowman, C.T. (1989) - 氮氧化合物反应动力学
- Heywood, J.B. (1988) - 内燃机燃烧基础

---

**注意：** 本系统为教学演示用途，实际发动机排放预测需结合详细化学反应动力学软件（如CHEMKIN、KIVA等）进行高精度计算。
