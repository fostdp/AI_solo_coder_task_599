## 1. 架构设计

```mermaid
graph TD
    subgraph 前端
        A["React@18 + Vite"]
        B["Canvas 2D渲染"]
        C["燃烧计算模块"]
        D["UI组件(Tailwind)"]
    end
    
    subgraph 后端
        E["Node.js + Express"]
        F["REST API接口"]
    end
    
    subgraph 数据库
        G["SQLite3"]
    end
    
    A --> B
    A --> C
    A --> D
    E --> F
    F --> G
    A <-->|HTTP| F
```

## 2. 技术描述
- **前端**：React@18 + TailwindCSS@3 + Vite
- **初始化工具**：Vite (npm create vite@latest)
- **后端**：Node.js + Express@4
- **数据库**：SQLite3 (better-sqlite3)
- **可视化**：原生Canvas 2D API
- **计算**：JavaScript实现简化燃烧动力学模型

## 3. 目录结构
```
project/
├── client/                 # 前端React应用
│   ├── src/
│   │   ├── components/    # UI组件
│   │   ├── engine/        # 燃烧计算引擎
│   │   ├── canvas/        # Canvas渲染器
│   │   ├── hooks/         # 自定义Hooks
│   │   └── App.jsx
│   └── package.json
├── server/                 # 后端Node.js服务
│   ├── src/
│   │   ├── controllers/   # API控制器
│   │   ├── models/        # 数据模型
│   │   ├── routes/        # 路由定义
│   │   └── db.js          # 数据库连接
│   └── package.json
└── README.md
```

## 4. 路由定义
| 路由 | 方法 | 用途 |
|------|------|------|
| / | GET | 前端主页 |
| /api/snapshots | GET | 获取所有排放快照 |
| /api/snapshots | POST | 保存新的排放快照 |
| /api/snapshots/:id | GET | 获取单个快照详情 |
| /api/snapshots/:id | DELETE | 删除指定快照 |

## 5. API定义

### 5.1 快照数据类型
```typescript
interface CombustionSnapshot {
  id?: number;
  timestamp: string;
  equivalenceRatio: number;      // 当量比
  ignitionTiming: number;          // 点火正时 (°CA BTDC)
  maxTemperature: number;          // 最高温度 (K)
  noxConcentration: number;        // NOx浓度 (ppm)
  thermalNOx: number;              // 热NOx (ppm)
  fuelNOx: number;                 // 燃料NOx (ppm)
  combustionEfficiency: number;    // 燃烧效率 (%)
  flameRadius: number;             // 火焰半径归一化值
  crankAngle: number;              // 当前曲轴转角
}
```

### 5.2 请求/响应示例
**POST /api/snapshots**
```json
{
  "equivalenceRatio": 1.0,
  "ignitionTiming": 20,
  "maxTemperature": 2450,
  "noxConcentration": 850,
  "thermalNOx": 620,
  "fuelNOx": 230,
  "combustionEfficiency": 92.5,
  "flameRadius": 0.75,
  "crankAngle": 15
}
```

**响应:**
```json
{
  "id": 1,
  "timestamp": "2024-01-15T10:30:00.000Z",
  ...
}
```

## 6. 数据模型

### 6.1 ER图
```mermaid
erDiagram
    COMBUSTION_SNAPSHOTS {
        INTEGER id PK
        REAL equivalence_ratio
        REAL ignition_timing
        REAL max_temperature
        REAL nox_concentration
        REAL thermal_nox
        REAL fuel_nox
        REAL combustion_efficiency
        REAL flame_radius
        REAL crank_angle
        DATETIME created_at
    }
```

### 6.2 DDL语句
```sql
CREATE TABLE IF NOT EXISTS combustion_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equivalence_ratio REAL NOT NULL,
    ignition_timing REAL NOT NULL,
    max_temperature REAL NOT NULL,
    nox_concentration REAL NOT NULL,
    thermal_nox REAL NOT NULL,
    fuel_nox REAL NOT NULL,
    combustion_efficiency REAL NOT NULL,
    flame_radius REAL NOT NULL,
    crank_angle REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_snapshots_created ON combustion_snapshots(created_at DESC);
```

## 7. 燃烧计算模型

### 7.1 热NOx机理 (简化Zeldovich)
```
O + N2 → NO + N
N + O2 → NO + O
N + OH → NO + H
```

### 7.2 燃料NOx机理 (氨氧化简化)
```
NH3 → NH2 → NH → N → NO
```

### 7.3 关键公式
- 阿伦尼乌斯速率: k = A·exp(-Ea/RT)
- NO生成速率: d[NO]/dt = k·[O]·[N2]
