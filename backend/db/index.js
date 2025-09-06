const mysql = require('mysql2/promise')

// 创建连接池
const pool = mysql.createPool({
  host: 'localhost',       // MySQL 服务器地址
  user: 'ppyeluo',            // MySQL 用户名
  password: '123456', // MySQL 密码
  database: 'shanghaiRoaming', // 连接的数据库
  waitForConnections: true, // 等待连接池中的连接
  connectionLimit: 10,     // 最大连接数
  queueLimit: 0            // 连接队列的最大长度，0 表示没有限制
})

module.exports = pool