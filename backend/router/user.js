const express = require('express')
const db = require('../db/index')
const router = express.Router()
const { sendResponse } = require('../utils/responseUtils')

const { upload } = require('../utils/upload');
const { hashPassword, generateToken, verifyToken } = require('../utils/authUtils')

router.post('/login', async (req, res) => {
    try {
        const { account, password } = req.body;

        // 1. 参数验证
        if (!account || !password) {
            return sendResponse(res, 400, '账号和密码不能为空');
        }

        // 2. 查询用户（匹配手机号或邮箱）
        const [users] = await db.query(
            `SELECT user_id, username, vip, password 
             FROM user 
             WHERE phone = ? OR email = ?`,
            [account, account]
        );

        // 3. 用户不存在
        if (users.length === 0) {
            return sendResponse(res, 401, '账号不存在');
        }

        const user = users[0];

        // 4. 密码验证（实际项目应该用加密验证，如bcrypt）
        if (user.password !== password) {
            return sendResponse(res, 401, '密码错误');
        }

        // 5. 生成Token（包含必要用户信息）
        const token = generateToken(user)

        // 7. 返回结果
        sendResponse(res, 200, '登录成功', token);

    } catch (err) {
        console.error('用户登录出错:', err);
        sendResponse(res, 500, '服务器内部错误');
    }
})
router.post('/register', async (req, res) => {
    try {
        const { phone, password } = req.body;

        // 1. 参数验证
        if (!phone || !password) {
            return sendResponse(res, 400, '手机号和密码不能为空');
        }

        // 验证手机号格式
        if (!/^1[3-9]\d{9}$/.test(phone)) {
            return sendResponse(res, 400, '手机号格式不正确');
        }

        // 2. 检查手机号是否已注册
        const [existingUsers] = await db.query(
            `SELECT user_id FROM user WHERE phone = ?`,
            [phone]
        );

        if (existingUsers.length > 0) {
            return sendResponse(res, 400, '该手机号已注册');
        }

        // 3. 创建用户数据
        const username = `尾号为${phone.slice(-4)}的用户`;
        // 定义一个头像数组
        const myArray = [
            'https://img1.baidu.com/it/u=3217838212,795208401&fm=253&fmt=auto&app=138&f=JPEG?w=514&h=500',
            'https://img2.baidu.com/it/u=3217685309,3688346700&fm=253&fmt=auto&app=120&f=JPEG?w=800&h=800',
            'https://img0.baidu.com/it/u=1195238836,824290916&fm=253&fmt=auto&app=120&f=JPEG?w=500&h=500',
            'https://img2.baidu.com/it/u=199363802,1916398725&fm=253&fmt=auto&app=120&f=JPEG?w=503&h=500',
            'https://img2.baidu.com/it/u=750897703,1048953093&fm=253&fmt=auto&app=120&f=JPEG?w=500&h=500',
            'https://img0.baidu.com/it/u=1810144852,3699584189&fm=253&fmt=auto&app=138&f=JPEG?w=500&h=500'
        ]
        const defaultAvatar = myArray[Math.floor(Math.random() * myArray.length)];
        const hashedPassword = password

        // 4. 插入数据库
        const [result] = await db.query(
            `INSERT INTO user 
             (username, phone, password, user_image, vip) 
             VALUES (?, ?, ?, ?, 0)`,
            [username, phone, hashedPassword, defaultAvatar]
        );

        // 5. 获取新用户信息
        const [newUsers] = await db.query(
            `SELECT user_id, username, vip, user_image 
             FROM user 
             WHERE user_id = ?`,
            [result.insertId]
        );

        const newUser = newUsers[0];

        // 6. 生成Token
        const token = generateToken({
            user_id: newUser.user_id,
            username: newUser.username,
            vip: newUser.vip
        });

        // 7. 返回结果
        sendResponse(res, 200, '注册成功', {
            token,
            userInfo: {
                user_id: newUser.user_id,
                username: newUser.username,
                user_image: newUser.user_image,
                vip: newUser.vip
            }
        });

    } catch (err) {
        console.error('用户注册出错:', err);
        sendResponse(res, 500, '服务器内部错误');
    }
});
router.get('/userInfo', async (req, res) => {
    try {
        // 1. 从Authorization头提取Bearer Token
        const authHeader = req.headers['authorization'];
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return sendResponse(res, 401, 'Token格式错误');
        }

        const token = authHeader.split(' ')[1]; // 提取真正的token

        // 2. 验证Token
        const decoded = verifyToken(token);
        if (!decoded || !decoded.user_id) {
            return sendResponse(res, 401, 'Token无效或已过期');
        }

        // 3. 查询用户信息（包含密码字段）
        const [users] = await db.query(
            `SELECT 
                user_id,
                username,
                vip,
                user_image,
                phone,
                email,
                password
             FROM user 
             WHERE user_id = ?`,
            [decoded.user_id]
        );

        if (users.length === 0) {
            return sendResponse(res, 404, '用户不存在');
        }

        // 4. 敏感信息处理（仅对密码脱敏）
        const user = users[0];
        const processedUser = {
            ...user,
            // 返回完整手机号和邮箱
            phone: user.phone, // 不再脱敏
            email: user.email, // 不再脱敏
            // 对密码进行脱敏处理
            password: user.password ? '********' : null // 全部替换为星号
        };

        // 5. 返回结果
        sendResponse(res, 200, '用户信息获取成功', processedUser);

    } catch (err) {
        console.error('[获取用户信息异常]', err);
        
        // JWT验证专用错误处理
        if (err.name === 'JsonWebTokenError') {
            return sendResponse(res, 401, 'Token验证失败');
        }
        if (err.name === 'TokenExpiredError') {
            return sendResponse(res, 401, 'Token已过期');
        }

        sendResponse(res, 500, '服务器内部错误');
    }
});
router.get('/browsingHistory', async (req, res) => {
    try {
        // 1. Token验证
        const authHeader = req.headers['authorization'];
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return sendResponse(res, 401, 'Token格式错误');
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyToken(token);
        if (!decoded || !decoded.user_id) {
            return sendResponse(res, 401, 'Token无效或已过期');
        }

        // 2. 获取分页参数
        const { pageNum = 1, pageSize = 10 } = req.query;
        const page = parseInt(pageNum);
        const size = parseInt(pageSize);

        if (isNaN(page) || isNaN(size) || page < 1 || size < 1) {
            return sendResponse(res, 400, '分页参数不合法');
        }

        // 3. 时间格式化函数
        const formatTime = (datetime) => {
            const now = new Date();
            const date = new Date(datetime);
            
            // 时间部分（保留冒号）
            const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
            
            // 日期判断
            const isToday = date.toDateString() === now.toDateString();
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const isYesterday = date.toDateString() === yesterday.toDateString();
            const isSameYear = date.getFullYear() === now.getFullYear();

            if (isToday) {
                return `今天 ${timeStr}`;
            } else if (isYesterday) {
                return `昨天 ${timeStr}`;
            } else if (isSameYear) {
                return `${date.getMonth() + 1}月${date.getDate()}日 ${timeStr}`;
            } else {
                return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日${timeStr}`;
            }
        };

        // 4. 查询浏览历史记录（分页+关联查询）
        const [historyRecords] = await db.query(
            `SELECT 
                bh.user_id,
                bh.sight_id,
                bh.time,
                s.name,
                s.cover_image
             FROM browsing_history bh
             JOIN sight s ON bh.sight_id = s.sight_id
             WHERE bh.user_id = ?
             ORDER BY bh.time DESC
             LIMIT ? OFFSET ?`,
            [decoded.user_id, size, (page - 1) * size]
        );

        // 5. 查询总记录数
        const [[{ total }]] = await db.query(
            `SELECT COUNT(*) AS total 
             FROM browsing_history 
             WHERE user_id = ?`,
            [decoded.user_id]
        );

        // 6. 构造返回数据
        const responseData = {
            pageNum: page,
            pageSize: size,
            total,
            list: historyRecords.map(record => ({
                user_id: record.user_id,
                sight_id: record.sight_id,
                name: record.name,
                cover_image: record.cover_image,
                time: formatTime(record.time)  // 格式化时间
            }))
        };

        // 7. 返回结果
        sendResponse(res, 200, '查询成功', responseData);

    } catch (err) {
        console.error('[查询浏览历史异常]', err);
        
        if (err.name === 'JsonWebTokenError') {
            return sendResponse(res, 401, 'Token验证失败');
        }
        if (err.name === 'TokenExpiredError') {
            return sendResponse(res, 401, 'Token已过期');
        }

        sendResponse(res, 500, '服务器内部错误');
    }
});
router.get('/userCollect', async (req, res) => {
    try {
        // 1. Token验证
        const authHeader = req.headers['authorization'];
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return sendResponse(res, 401, 'Token格式错误');
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyToken(token);
        if (!decoded || !decoded.user_id) {
            return sendResponse(res, 401, 'Token无效或已过期');
        }

        // 2. 获取分页参数
        const { pageNum = 1, pageSize = 12 } = req.query;
        const page = parseInt(pageNum);
        const size = parseInt(pageSize);

        if (isNaN(page) || isNaN(size) || page < 1 || size < 1) {
            return sendResponse(res, 400, '分页参数不合法');
        }

        // 3. 查询收藏记录（分页+关联查询）
        const [collectRecords] = await db.query(
            `SELECT 
                uc.user_id,
                uc.sight_id,
                s.name,
                s.cover_image
             FROM user_collect uc
             JOIN sight s ON uc.sight_id = s.sight_id
             WHERE uc.user_id = ?
             ORDER BY uc.time DESC
             LIMIT ? OFFSET ?`,
            [decoded.user_id, size, (page - 1) * size]
        );

        // 4. 查询总收藏数
        const [[{ total }]] = await db.query(
            `SELECT COUNT(*) AS total 
             FROM user_collect 
             WHERE user_id = ?`,
            [decoded.user_id]
        );

        // 5. 构造返回数据
        const responseData = {
            pageNum: page,
            pageSize: size,
            total,
            list: collectRecords
        };

        // 6. 返回结果
        sendResponse(res, 200, '查询成功', responseData);

    } catch (err) {
        console.error('[查询用户收藏异常]', err);
        
        if (err.name === 'JsonWebTokenError') {
            return sendResponse(res, 401, 'Token验证失败');
        }
        if (err.name === 'TokenExpiredError') {
            return sendResponse(res, 401, 'Token已过期');
        }

        sendResponse(res, 500, '服务器内部错误');
    }
})
router.get('/checkCollectStatus', async (req, res) => {
  try {
      // 1. Token验证
      const authHeader = req.headers['authorization'];
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return sendResponse(res, 401, 'Token格式错误');
      }

      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      if (!decoded || !decoded.user_id) {
          return sendResponse(res, 401, 'Token无效或已过期');
      }

      // 2. 获取景点ID参数
      const { sight_id } = req.query;
      if (!sight_id || isNaN(parseInt(sight_id))) {
          return sendResponse(res, 400, '景点ID参数不合法');
      }

      // 3. 查询收藏状态
      const [[collectRecord]] = await db.query(
          `SELECT 1 
           FROM user_collect 
           WHERE user_id = ? AND sight_id = ?`,
          [decoded.user_id, sight_id]
      );

      // 4. 构造返回数据
      const responseData = {
          is_collected: collectRecord ? true : false,
          sight_id: parseInt(sight_id)
      };

      // 5. 返回结果
      sendResponse(res, 200, '查询成功', responseData);

  } catch (err) {
      console.error('[查询收藏状态异常]', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});
/**
 * 添加或取消收藏景点
 * POST /toggleCollect
 * 参数: { sight_id: number }
 * 返回: { action: 'added'|'removed', is_collected: boolean, sight_id: number }
 */
router.post('/toggleCollect', async (req, res) => {
  try {
      // 1. Token验证
      const authHeader = req.headers['authorization'];
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return sendResponse(res, 401, 'Token格式错误');
      }

      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      if (!decoded || !decoded.user_id) {
          return sendResponse(res, 401, 'Token无效或已过期');
      }

      // 2. 获取景点ID参数
      const { sight_id } = req.body;
      if (!sight_id || isNaN(parseInt(sight_id))) {
          return sendResponse(res, 400, '景点ID参数不合法');
      }

      // 3. 检查景点是否存在
      const [[sight]] = await db.query(
          `SELECT sight_id FROM sight WHERE sight_id = ?`,
          [sight_id]
      );
      
      if (!sight) {
          return sendResponse(res, 404, '景点不存在');
      }

      // 4. 检查是否已收藏
      const [[collectRecord]] = await db.query(
          `SELECT 1 FROM user_collect 
           WHERE user_id = ? AND sight_id = ?`,
          [decoded.user_id, sight_id]
      );

      let action;
      if (collectRecord) {
          // 已收藏则取消收藏
          await db.query(
              `DELETE FROM user_collect 
               WHERE user_id = ? AND sight_id = ?`,
              [decoded.user_id, sight_id]
          );
          action = 'removed';
      } else {
          // 未收藏则添加收藏
          await db.query(
              `INSERT INTO user_collect (user_id, sight_id, time)
               VALUES (?, ?, NOW())`,
              [decoded.user_id, sight_id]
          );
          action = 'added';
      }

      // 5. 返回操作结果
      sendResponse(res, 200, '操作成功', {
          action,
          sight_id: parseInt(sight_id),
          is_collected: action === 'added'
      });

  } catch (err) {
      console.error('收藏操作异常:', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});
router.put('/update-user', async (req, res) => {
  try {
    // 1. Token 验证
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendResponse(res, 401, 'Token格式错误');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    if (!decoded || !decoded.user_id) {
      return sendResponse(res, 401, 'Token无效或已过期');
    }

    // 2. 获取请求参数
    const { user_id, username, email, password } = req.body;

    // 3. 参数验证
    if (!user_id || user_id != decoded.user_id) {
      return sendResponse(res, 403, '无权修改该用户信息');
    }

    if (!username) {
      return sendResponse(res, 400, '用户名不能为空');
    }

    if (username.length < 2 || username.length > 12) {
      return sendResponse(res, 400, '用户名长度需在2-12个字符');
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendResponse(res, 400, '邮箱格式不正确');
    }

    if (password && (password.length < 6 || password.length > 18)) {
      return sendResponse(res, 400, '密码长度需在6-18个字符');
    }

    // 4. 构建更新字段
    const updateFields = {
      username,
      email: email || null
    };

    // 5. 如果有密码则加密处理
    if (password) {
      updateFields.password = await hashPassword(password);
    }

    // 6. 执行更新
    const [result] = await db.query(
      `UPDATE user 
       SET ?
       WHERE user_id = ?`,
      [updateFields, user_id]
    );

    // 7. 检查更新结果
    if (result.affectedRows === 0) {
      return sendResponse(res, 404, '用户不存在或数据未变更');
    }

    // 8. 查询更新后的用户信息
    const [updatedUser] = await db.query(
      `SELECT 
          user_id,
          username,
          email,
          user_image,
          vip
       FROM user
       WHERE user_id = ?`,
      [user_id]
    );

    // 9. 生成新的 Token
    const newToken = generateToken({
      user_id: updatedUser[0].user_id,
      username: updatedUser[0].username,
      vip: updatedUser[0].vip
    });

    // 10. 返回结果
    sendResponse(res, 200, '更新成功', {
      token: newToken,
      user_info: {
        user_id: updatedUser[0].user_id,
        username: updatedUser[0].username,
        email: updatedUser[0].email,
        user_image: updatedUser[0].user_image,
        vip: updatedUser[0].vip
      }
    });
  } catch (err) {
    console.error('[更新用户信息异常]', err);
    
    // 处理唯一约束冲突
    if (err.code === 'ER_DUP_ENTRY') {
      return sendResponse(res, 409, '用户名或邮箱已被占用');
    }

    sendResponse(res, 500, '服务器内部错误');
  }
});
// 单文件上传接口
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return sendResponse(res, 400, '未上传文件')
  }

  // 构建可访问的URL
  const fileUrl = `/uploads/${req.file.filename}`
  
  sendResponse(res, 200, '上传成功', {
    url: fileUrl,
    filename: req.file.filename,
    size: req.file.size,
    mimetype: req.file.mimetype
  })
})

module.exports = router
