const express = require('express')
const db = require('../db/index')
const router = express.Router()
const { sendResponse } = require('../utils/responseUtils')

const { verifyToken } = require('../utils/authUtils')

const multer = require('multer')
const path = require('path')// 配置multer用于文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/comments/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 限制10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png']
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('只支持JPEG和PNG格式的图片'))
    }
    cb(null, true)
  }
})
router.get('/getComments/:sight_id', async (req, res) => {
    try {
        const { sight_id } = req.params;
        let { page = 1, pageSize = 5 } = req.query;

        // 转换 page 和 pageSize 为整数
        page = parseInt(page, 10);
        limit = parseInt(pageSize, 10);

        // 确保 page 和 limit 为有效值
        if (isNaN(page) || page < 1) page = 1;
        if (isNaN(limit) || limit < 1) limit = 5;

        const offset = (page - 1) * limit;

        // 修改SQL查询，添加按时间降序排序
        const [comments] = await db.query(
            'SELECT * FROM comment WHERE sight_id = ? ORDER BY time DESC LIMIT ? OFFSET ?',
            [sight_id, limit, offset]
        );

        // 如果没有找到评论，返回 404
        if (comments.length === 0) return sendResponse(res, 404, '未找到相关评论');

        // 查询所有评论的 comment_id 和 user_id
        const commentIds = comments.map(comment => comment.comment_id);
        const userIds = [...new Set(comments.map(comment => comment.user_id))]; // 去重

        // 查询 comment_photo 表中的照片
        const [photos] = await db.query(
            'SELECT * FROM comment_photo WHERE comment_id IN (?)',
            [commentIds]
        );
        // 查询 user 表中的用户信息
        const [users] = await db.query(
            'SELECT user_id, username, vip, user_image FROM user WHERE user_id IN (?)',
            [userIds]
        );
        // 处理用户数据，建立映射
        const userMap = new Map();
        users.forEach(user => {
            userMap.set(user.user_id, user);
        });

        // 处理评论数据，将照片和用户信息合并到对应的评论中
        const commentMap = new Map();
        comments.forEach(comment => {
            commentMap.set(comment.comment_id, {
                ...comment,
                user: userMap.get(comment.user_id) || null, // 关联用户信息
                photos: [] // 初始化照片数组
            });
        });

        // 关联照片数据
        photos.forEach(photo => {
            if (commentMap.has(photo.comment_id)) {
                commentMap.get(photo.comment_id).photos.push(photo);
            }
        });

        // 查询评论总数
        const [[{ total }]] = await db.query(
            'SELECT COUNT(*) AS total FROM comment WHERE sight_id = ?',
            [sight_id]
        );

        // 计算总页数
        const totalPages = Math.ceil(total / limit);

        // 返回分页数据
        sendResponse(res, 200, '获取成功', {
            comments: Array.from(commentMap.values()),
            pagination: {
                currentPage: page,
                totalPages,
                totalComments: total
            }
        });
    } catch (err) {
        console.error('获取评论数据出错:', err);
        sendResponse(res, 500);
    }
});
    
router.get('/user-comments', async (req, res) => {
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
        // 2. 查询用户所有评论
        const [comments] = await db.query(
            `SELECT * FROM comment 
                WHERE user_id = ? 
                ORDER BY time DESC`,
            [decoded.user_id]
        );

        // 如果没有评论
        if (comments.length === 0) {
            return sendResponse(res, 200, '该用户暂无评论', []);
        }

        // 3. 获取关联数据
        const commentIds = comments.map(c => c.comment_id);
        const sightIds = [...new Set(comments.map(c => c.sight_id))];

        // 查询评论图片
        const [photos] = await db.query(
            `SELECT * FROM comment_photo 
                WHERE comment_id IN (?)`,
            [commentIds]
        );

        // 查询景点信息
        const [sights] = await db.query(
            `SELECT sight_id, name FROM sight 
                WHERE sight_id IN (?)`,
            [sightIds]
        );

        // 4. 数据组装
        const sightMap = new Map(sights.map(s => [s.sight_id, s]));
        const commentMap = new Map();

        comments.forEach(comment => {
            commentMap.set(comment.comment_id, {
                ...comment,
                sight: sightMap.get(comment.sight_id) || null,
                photos: []
            });
        });
        photos.forEach(photo => {
            if (commentMap.has(photo.comment_id)) {
                commentMap.get(photo.comment_id).photos.push({
                    photo_id: photo.photo_id,
                    src: photo.src
                });
            }
        });

        // 5. 返回结果
        sendResponse(res, 200, '查询成功', Array.from(commentMap.values()));

    } catch (err) {
        console.error('[查询用户评论异常]', err);
        
        if (err.name === 'JsonWebTokenError') {
            return sendResponse(res, 401, 'Token验证失败');
        }
        if (err.name === 'TokenExpiredError') {
            return sendResponse(res, 401, 'Token已过期');
        }

        sendResponse(res, 500, '服务器内部错误');
    }
});
// 提交点评接口
router.post('/submit', upload.array('photos', 10), async (req, res) => {
    const connection = await db.getConnection();
    try {
        // 1. 验证Token
        const authHeader = req.headers['authorization'];
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return sendResponse(res, 401, 'Token格式错误');
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyToken(token);
        if (!decoded || !decoded.user_id) {
            return sendResponse(res, 401, 'Token无效或已过期');
        }

        const { user_id } = decoded;
        const { sight_id, content, score } = req.body;
        
        // 2. 参数验证
        if (!sight_id || !content || !score) {
            return sendResponse(res, 400, '缺少必要参数');
        }
        if (score < 1 || score > 5) {
            return sendResponse(res, 400, '评分必须在1-5之间');
        }
        if (content.length < 10) {
            return sendResponse(res, 400, '点评内容至少需要10个字符');
        }
        
        await connection.beginTransaction();
        
        try {
            // 3. 插入评论主表
            const [commentResult] = await connection.query(
                `INSERT INTO comment 
                (sight_id, user_id, content, score, time) 
                VALUES (?, ?, ?, ?, NOW())`,
                [sight_id, user_id, content, score]
            );
            
            const commentId = commentResult.insertId;
            
            // 4. 处理图片上传
            if (req.files && req.files.length > 0) {
                // 为每张图片生成唯一photo_id (从1开始)
                const photoInserts = req.files.map((file, index) => {
                    return connection.query(
                        `INSERT INTO comment_photo 
                        (comment_id, photo_id, src) 
                        VALUES (?, ?, ?)`,
                        [
                            commentId,
                            index + 1, // photo_id从1开始递增
                            `/uploads/comments/${file.filename}`
                        ]
                    );
                });
                
                await Promise.all(photoInserts);
            }
            
            await connection.commit();
            
            // 5. 返回成功响应
            sendResponse(res, 201, '点评提交成功', {
                comment_id: commentId,
                photo_count: req.files ? req.files.length : 0
            });
            
        } catch (err) {
            await connection.rollback();
            console.error('事务内错误:', err);
            
            // 处理重复photo_id错误
            if (err.code === 'ER_DUP_ENTRY') {
                return sendResponse(res, 400, '图片ID冲突，请重试');
            }
            
            throw err;
        }
    } catch (err) {
        console.error('[提交点评失败]', err);
        
        if (err.code === 'LIMIT_FILE_SIZE') {
            return sendResponse(res, 400, '单张图片大小不能超过10MB');
        }
        if (err.message.includes('文件格式')) {
            return sendResponse(res, 400, err.message);
        }
        
        sendResponse(res, 500, '提交点评失败');
    } finally {
        if (connection) connection.release();
    }
});
// 点赞/取消点赞 评论
router.post('/toggleLike', async (req, res) => {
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
  
        // 2. 获取评论ID参数
        const { comment_id } = req.body;
        if (!comment_id || isNaN(parseInt(comment_id))) {
            return sendResponse(res, 400, '评论ID参数不合法');
        }
  
        // 3. 检查评论是否存在
        const [[comment]] = await db.query(
            `SELECT comment_id, useful FROM comment WHERE comment_id = ?`,
            [comment_id]
        );
        
        if (!comment) {
            return sendResponse(res, 404, '评论不存在');
        }
  
        // 4. 检查是否已点赞
        const [[likeRecord]] = await db.query(
            `SELECT 1 FROM comment_like 
             WHERE user_id = ? AND comment_id = ?`,
            [decoded.user_id, comment_id]
        );
  
        let action;
        let useful_count = comment.useful;
        
        if (likeRecord) {
            // 已点赞则取消点赞
            await db.query(
                `DELETE FROM comment_like 
                 WHERE user_id = ? AND comment_id = ?`,
                [decoded.user_id, comment_id]
            );
            
            // 更新点赞数
            await db.query(
                `UPDATE comment 
                 SET useful = useful - 1 
                 WHERE comment_id = ?`,
                [comment_id]
            );
            
            action = 'unliked';
            useful_count--;
        } else {
            // 未点赞则添加点赞
            await db.query(
                `INSERT INTO comment_like (user_id, comment_id, create_time)
                 VALUES (?, ?, NOW())`,
                [decoded.user_id, comment_id]
            );
            
            // 更新点赞数
            await db.query(
                `UPDATE comment 
                 SET useful = useful + 1 
                 WHERE comment_id = ?`,
                [comment_id]
            );
            
            action = 'liked';
            useful_count++;
        }
  
        // 5. 返回操作结果
        sendResponse(res, 200, '操作成功', {
            action,
            comment_id: parseInt(comment_id),
            useful_count,
            is_liked: action === 'liked'
        });
  
    } catch (err) {
        console.error('点赞操作异常:', err);
        
        if (err.name === 'JsonWebTokenError') {
            return sendResponse(res, 401, 'Token验证失败');
        }
        if (err.name === 'TokenExpiredError') {
            return sendResponse(res, 401, 'Token已过期');
        }
        if (err.code === 'ER_DUP_ENTRY') {
            return sendResponse(res, 400, '已经点赞过该评论');
        }
  
        sendResponse(res, 500, '服务器内部错误');
    }
  });
  // 检查用户是否点赞过某评论
router.get('/checkLike', async (req, res) => {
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
  
        // 2. 获取评论ID参数
        const { comment_id } = req.query;
        if (!comment_id || isNaN(parseInt(comment_id))) {
            return sendResponse(res, 400, '评论ID参数不合法');
        }
  
        // 3. 检查评论是否存在
        const [[comment]] = await db.query(
            `SELECT comment_id FROM comment WHERE comment_id = ?`,
            [comment_id]
        );
        
        if (!comment) {
            return sendResponse(res, 404, '评论不存在');
        }
  
        // 4. 检查点赞记录
        const [[likeRecord]] = await db.query(
            `SELECT 1 FROM comment_like 
             WHERE user_id = ? AND comment_id = ?`,
            [decoded.user_id, comment_id]
        );
  
        // 5. 返回查询结果
        sendResponse(res, 200, '查询成功', {
            comment_id: parseInt(comment_id),
            is_liked: !!likeRecord,  // 转换为布尔值
            useful_count: comment.useful || 0  // 如果需要可以添加这个字段
        });
  
    } catch (err) {
        console.error('检查点赞状态异常:', err);
        
        if (err.name === 'JsonWebTokenError') {
            return sendResponse(res, 401, 'Token验证失败');
        }
        if (err.name === 'TokenExpiredError') {
            return sendResponse(res, 401, 'Token已过期');
        }
  
        sendResponse(res, 500, '服务器内部错误');
    }
  });
module.exports = router