# 上海漫游

本项目是聚焦上海地区景区资源的全栈旅游服务平台，采用 Vue3+Vite 构建前后端界面，通过 Node.js 实现后端业务逻辑与协同过滤算法，核心提供个性化景区推荐、景区信息展示、用户互动交流及数据可视化功能，同时满足普通用户出行查询与管理员运营管理需求。
#### 项目预览
- 用户端：http://47.116.49.82:8081
- 管理端：http://47.116.49.82:8082

## 环境版本要求

- Node.js 22.19.0
- MySQL 8.0
- pnpm（未安装可执行 `npm install -g pnpm` 安装）

## 项目目录结构
项目根目录/
├── frontend-user/       # 用户端前端（普通用户使用）
├── frontend-admin/      # 管理端前端（管理员使用）
├── backend/             # 后端服务目录
│   └── db/
│       └── index.js     # 数据库连接配置文件（需修改本地参数）
└── README.md            # 项目说明文档
## 快速启动步骤

### 1. 克隆项目
#### 克隆代码到本地
```bash
git clone https://github.com/ppyeluo/ShanghaiRoaming.git
```
#### 进入项目根目录
```bash
cd ShanghaiRoaming
```
### 2. 数据库初始化

#### （1）创建数据库并下载数据库文件

打开 MySQL 客户端或可视化工具（如 Navicat），登录本地 MySQL 服务；  
执行 SQL 命令创建数据库（建议命名为 `shanghairoaming`）；
打开网页 http://47.116.49.82:9000/ 下载数据库文件`shanghairoaming.sql`
#### （2）导入数据库文件

切换到新建的数据库，导入下载的 `shanghairoaming.sql` 文件：
- 终端执行：`SOURCE /ShanghaiRoaming/shanghairoaming.sql;`
- 可视化工具：右键数据库 → 运行 SQL 文件 → 选择目标文件

#### （3）配置数据库连接

打开 `backend/db/index.js` 文件；  
修改 MySQL 连接参数（替换为你的本地环境信息）：
```bash
const pool = mysql.createPool({
  host: 'localhost', 
  user: '',         // 你的MySQL用户名（如root）
  password: '',  // 你的MySQL登录密码
  database: 'shanghairoaming',
  port: 3306
});
```
### 3. 安装项目依赖

#### （1）一键安装所有依赖（推荐首次使用）
##### 在项目根目录执行，同时安装3个子项目依赖
```bash
pnpm run install:all
```
#### （2）单独安装某模块依赖（按需使用）
##### 安装用户端前端依赖
```bash
pnpm run install:frontend-user
```
##### 安装管理端前端依赖
```bash
pnpm run install:frontend-admin
```
##### 安装后端依赖
```bash
pnpm run install:backend
```
### 4. 启动项目

#### （1）一键启动所有服务
##### 同时启动用户端、管理端、后端
```bash
pnpm start
```
启动成功后访问地址：
- 用户端前端：http://localhost:8081
- 管理端前端：http://localhost:8082

#### （2）单独启动某服务
##### 单独启动用户端前端
```bash
pnpm run start:frontend-user
```
##### 单独启动管理端前端
```bash
pnpm run start:frontend-admin
```
##### 单独启动后端
```bash
pnpm run start:backend
```