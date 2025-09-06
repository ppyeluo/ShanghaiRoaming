const express = require('express')
const path = require('path')
const app = express()
const bodyParser = require("body-parser")
const userRouter = require("./router/user")
const cors = require('cors')
const sightRouter = require('./router/sight')
const recommendationRouter = require('./router/recommendation')
const QACommunityRouter = require('./router/QACommunity')
const commentRouter = require('./router/comment')
const searchRouter = require('./router/search')
const adminManageRouter = require('./router_manage/admin')
const dataAnalysisManageRouter = require('./router_manage/dataAnalysis')
const sightManageRouter = require('./router_manage/sight')
const commentManageRouter = require('./router_manage/comment')
const userManageRouter = require('./router_manage/user')
const questionManageRouter = require('./router_manage/question')

const PORT = 8083

// 设置静态文件目录
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')))


// 解析 application/x-www-form-urlencoded
app.use(express.urlencoded({ extended: false }));
// 解析 application/json
app.use(express.json());
// 中间件
app.use(cors())

app.use(bodyParser.json());

// 路由处理
app.use("/api/user", userRouter);
app.use("/api/sight", sightRouter);
app.use("/api/recommendation", recommendationRouter);
app.use("/api/QACommunity", QACommunityRouter)
app.use("/api/comment", commentRouter)
app.use("/api/search", searchRouter)
app.use("/api/manage/admin", adminManageRouter)
app.use("/api/manage/dataAnalysis", dataAnalysisManageRouter)
app.use("/api/manage/sight", sightManageRouter)
app.use("/api/manage/comment", commentManageRouter)
app.use("/api/manage/user", userManageRouter)
app.use("/api/manage/question", questionManageRouter)


// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器已启动 ${PORT} 端口监听中……`);
})
