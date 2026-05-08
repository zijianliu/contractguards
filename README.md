# ContractGuard - 合同风控与履约追踪系统

一个功能完整的合同管理与风控系统，提供合同全生命周期管理、AI 智能评审、履约节点追踪等能力。

## 功能特性

### 📋 合同管理
- 合同信息管理（名称、编号、甲乙双方、金额、日期、负责人等）
- 合同 CRUD 操作（创建、查看、编辑、删除）
- 合同状态流转（草稿、评审中、已签署、履约中、已完成、已终止）
- 合同风险等级标识（低风险、中风险、高风险、严重风险）

### 🔍 筛选与搜索
- 按合同状态筛选
- 按负责人筛选（管理员可见）
- 按风险等级筛选
- 按到期日期范围筛选
- 关键词搜索（合同名称、编号、甲乙双方）

### 📎 文件管理
- 上传合同文件（支持 PDF 和 TXT 格式）
- 文件大小限制（最大 10MB）
- 文件类型校验
- 文件列表展示与删除

### 🤖 AI 合同评审
- 基于合同内容的智能分析
- 结构化评审结果：
  - 合同摘要
  - 风险条款分析
  - 付款节点分析
  - 交付义务梳理
  - 违约责任分析
  - 关键日期梳理
  - 整体风险等级
  - 处理建议
- 可替换的 AI Provider 层，默认提供 Mock 实现

### 📅 履约追踪
- 为合同创建履约节点
- 节点状态管理（未开始、进行中、已完成、已逾期）
- 节点负责人、截止日期、备注管理
- 节点状态流转

### 🔐 权限控制
- 管理员角色：查看所有合同，管理所有合同和履约节点
- 普通用户角色：只能查看和编辑自己负责的合同
- 权限控制在后端接口层实现，不依赖前端隐藏

## 技术栈

### 前端
- React 18 + TypeScript
- React Router DOM（路由）
- Axios（HTTP 客户端）
- Vite（构建工具）

### 后端
- Node.js + Express
- TypeScript
- Prisma ORM + SQLite
- JWT 认证
- express-validator（参数校验）
- Vitest + Supertest（测试）

## 项目结构

```
contractguards/
├── backend/                    # 后端项目
│   ├── prisma/
│   │   ├── schema.prisma       # 数据模型定义
│   │   └── seed.ts             # 数据库种子数据
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts          # 环境变量配置
│   │   │   └── prisma.ts       # Prisma 客户端
│   │   ├── controllers/
│   │   │   ├── authController.ts        # 认证控制器
│   │   │   ├── contractController.ts    # 合同控制器
│   │   │   ├── aiReviewController.ts    # AI评审控制器
│   │   │   └── milestoneController.ts   # 履约节点控制器
│   │   ├── middleware/
│   │   │   └── auth.ts         # 认证中间件
│   │   ├── providers/
│   │   │   ├── ai-provider-factory.ts   # AI Provider 工厂
│   │   │   └── mock-ai-provider.ts      # Mock AI 实现
│   │   ├── routes/
│   │   │   ├── auth.ts         # 认证路由
│   │   │   ├── contracts.ts    # 合同路由
│   │   │   ├── aiReview.ts     # AI评审路由
│   │   │   └── milestones.ts   # 履约节点路由
│   │   ├── types/
│   │   │   └── index.ts        # TypeScript 类型定义
│   │   ├── utils/
│   │   │   └── fileUtils.ts    # 文件工具函数
│   │   └── index.ts            # 应用入口
│   ├── tests/
│   │   ├── contract.test.ts    # 合同相关测试
│   │   ├── aiReview.test.ts    # AI评审测试
│   │   └── milestone.test.ts   # 履约节点测试
│   ├── .env.example            # 环境变量示例
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/                   # 前端项目
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.tsx      # 布局组件
│   │   │   └── ProtectedRoute.tsx  # 路由保护组件
│   │   ├── context/
│   │   │   └── AuthContext.tsx # 认证上下文
│   │   ├── pages/
│   │   │   ├── Login.tsx       # 登录页
│   │   │   ├── ContractList.tsx    # 合同列表页
│   │   │   ├── ContractForm.tsx    # 合同表单页
│   │   │   └── ContractDetail.tsx  # 合同详情页
│   │   ├── services/
│   │   │   └── api.ts          # API 服务
│   │   ├── styles/
│   │   │   └── global.css      # 全局样式
│   │   ├── types/
│   │   │   └── index.ts        # 类型定义
│   │   ├── utils/
│   │   │   ├── constants.ts    # 常量配置
│   │   │   └── helpers.ts      # 工具函数
│   │   ├── App.tsx             # 应用组件
│   │   └── main.tsx            # 应用入口
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── package.json                # 根目录配置（Workspaces）
└── README.md
```

## 本地启动

### 前置要求
- Node.js >= 18
- npm >= 9 或 yarn

### 1. 安装依赖

在项目根目录执行：

```bash
npm install
```

### 2. 配置环境变量

复制后端环境变量示例文件：

```bash
cp backend/.env.example backend/.env
```

编辑 `backend/.env` 文件（可选，使用默认值也可以运行）：

```env
PORT=3001
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="7d"
AI_PROVIDER="mock"
```

### 3. 初始化数据库

```bash
# 进入后端目录
cd backend

# 生成 Prisma 客户端
npx prisma generate

# 创建数据库表
npx prisma migrate dev --name init

# 填充种子数据
npx prisma db seed
```

或者使用根目录脚本：

```bash
npm run db:init
npm run db:seed
```

### 4. 启动项目

方式一：同时启动前后端（推荐）

```bash
npm run dev
```

方式二：分别启动

```bash
# 启动后端
npm run dev:backend

# 新开终端，启动前端
npm run dev:frontend
```

### 5. 访问应用

- 前端地址：http://localhost:5173
- 后端 API 地址：http://localhost:3001

### 6. 默认登录账户

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | password123 |
| 普通用户 | zhangsan | password123 |
| 普通用户 | lisi | password123 |

## 数据库模型

### 核心数据表

- **users**: 用户表（管理员/普通用户）
- **contracts**: 合同主表
- **contract_files**: 合同文件表
- **ai_reviews**: AI 评审结果表
- **milestones**: 履约节点表
- **contract_logs**: 合同操作日志表

### 枚举值

**合同状态 (ContractStatus)**
- `DRAFT` - 草稿
- `UNDER_REVIEW` - 评审中
- `SIGNED` - 已签署
- `IN_PERFORMANCE` - 履约中
- `COMPLETED` - 已完成
- `TERMINATED` - 已终止

**风险等级 (RiskLevel)**
- `LOW` - 低风险
- `MEDIUM` - 中风险
- `HIGH` - 高风险
- `CRITICAL` - 严重风险

**履约节点状态 (MilestoneStatus)**
- `NOT_STARTED` - 未开始
- `IN_PROGRESS` - 进行中
- `COMPLETED` - 已完成
- `OVERDUE` - 已逾期

## AI Provider 说明

系统采用可替换的 AI Provider 架构，便于后续接入真实的大模型服务。

### 当前实现

默认使用 `MockAIProvider`，提供模拟的评审结果，不依赖任何外部 AI 服务。

### 接口定义

```typescript
interface IAIProvider {
  reviewContract(content: string, contractName: string): Promise<AIReviewResult>;
}
```

### 接入真实 AI 服务

如需接入真实的大模型服务（如 OpenAI、文心一言等）：

1. 创建新的 Provider 类实现 `IAIProvider` 接口
2. 在 `backend/src/providers/ai-provider-factory.ts` 中添加对应的 provider 类型
3. 修改环境变量 `AI_PROVIDER` 为你的 provider 名称

示例：

```typescript
// backend/src/providers/openai-provider.ts
import { IAIProvider, AIReviewResult } from '../types';

export class OpenAIProvider implements IAIProvider {
  async reviewContract(content: string, contractName: string): Promise<AIReviewResult> {
    // 调用真实的 OpenAI API
    // 返回结构化的评审结果
  }
}
```

## API 接口

### 认证接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 用户登录 |
| GET | /api/auth/me | 获取当前用户 |

### 合同接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/contracts | 获取合同列表（支持筛选） |
| GET | /api/contracts/:id | 获取合同详情 |
| POST | /api/contracts | 创建合同 |
| PUT | /api/contracts/:id | 更新合同 |
| PATCH | /api/contracts/:id/status | 更新合同状态 |
| DELETE | /api/contracts/:id | 删除合同 |
| GET | /api/contracts/users | 获取用户列表 |
| POST | /api/contracts/:id/files | 上传合同文件 |
| DELETE | /api/contracts/files/:fileId | 删除合同文件 |

### AI 评审接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/ai-review/:contractId | 运行 AI 评审 |
| GET | /api/ai-review/:contractId | 获取 AI 评审结果 |

### 履约节点接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/milestones/contract/:contractId | 获取合同的履约节点 |
| POST | /api/milestones/contract/:contractId | 创建履约节点 |
| GET | /api/milestones/:id | 获取节点详情 |
| PUT | /api/milestones/:id | 更新节点 |
| PATCH | /api/milestones/:id/status | 更新节点状态 |
| DELETE | /api/milestones/:id | 删除节点 |

## 运行测试

### 运行后端测试

```bash
npm run test
```

或者：

```bash
cd backend
npm test
```

### 测试覆盖范围

1. **合同 CRUD 测试** - 验证合同的创建、读取、更新、删除功能
2. **合同筛选测试** - 验证按状态、风险等级、关键词、日期范围筛选
3. **AI 评审测试** - 验证 AI 评审触发和结果保存
4. **权限测试** - 验证普通用户不能访问他人负责的合同
5. **履约节点测试** - 验证节点 CRUD 和状态流转

## 常见问题

### 1. 数据库迁移失败

确保 `backend/.env` 文件存在且 `DATABASE_URL` 配置正确。

### 2. 前端请求失败

检查后端服务是否启动，默认端口为 3001。Vite 已配置代理，会自动将 `/api` 请求转发到后端。

### 3. 登录失败

确保已运行种子数据 `npm run db:seed`，使用正确的默认账户登录。

### 4. Prisma 类型错误

重新生成 Prisma 客户端：

```bash
cd backend
npx prisma generate
```

## 开发建议

### 添加新的 AI Provider

1. 在 `backend/src/providers/` 下创建新的 provider 文件
2. 实现 `IAIProvider` 接口
3. 在 `ai-provider-factory.ts` 中注册
4. 更新环境变量配置

### 扩展数据模型

1. 修改 `prisma/schema.prisma`
2. 运行 `npx prisma migrate dev`
3. 运行 `npx prisma generate` 更新类型

### 生产环境部署

1. 将 SQLite 替换为 PostgreSQL/MySQL
2. 修改 `DATABASE_URL`
3. 配置真实的 JWT_SECRET
4. 配置真实的 AI Provider
5. 构建前端 (`npm run build`)
6. 使用 PM2 或 Docker 部署

## License

MIT
# contractguards
