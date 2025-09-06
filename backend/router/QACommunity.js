const express = require('express')
const db = require('../db/index')
const router = express.Router()
const { sendResponse } = require('../utils/responseUtils')

const { verifyToken } = require('../utils/authUtils')


router.get('/temp', async (req, res) => {
  sendResponse(res, 200, '接口测试成功')
})
router.get('/top-questions', async (req, res) => {
  try {
    // 查询按 question_id 分组的记录数量，按数量降序排序，限制返回前 30 条记录
    const [topQuestions] = await db.query(`
      SELECT question_id
      FROM answer
      GROUP BY question_id
      ORDER BY COUNT(*) DESC
      LIMIT 30
    `);

    // 如果没有数据，返回404
    if (topQuestions.length === 0) return sendResponse(res, 404);

    // 获取这些 question_id 的 question 表记录
    const questionIds = topQuestions.map(item => item.question_id);
    const [questions] = await db.query(`
      SELECT * 
      FROM question
      WHERE question_id IN (?);
    `, [questionIds]);

    // 如果没有对应的 question 记录，返回404
    if (questions.length === 0) return sendResponse(res, 404);

    // 返回成功响应
    sendResponse(res, 200, '获取成功', questions);
    
  } catch (err) {
    console.error('获取问题记录出错:', err);
    sendResponse(res, 500);
  }
})

router.get('/questions', async (req, res) => {
  try {
    const type = parseInt(req.query.type);
    const page = parseInt(req.query.currentPage) || 1; // 默认第 1 页
    const pageSize = parseInt(req.query.pageSize) || 15; // 默认每页 15 条

    if (page < 1 || pageSize < 1) {
      return sendResponse(res, 400, 'page 和 pageSize 必须大于 0');
    }

    const offset = (page - 1) * pageSize; // 计算分页偏移量

    const baseQuery = `
      SELECT 
          q.question_id,
          q.content,
          q.user_id,
          u.username,
          MAX(COALESCE(a.answer_count, 0)) AS answer_count,
          COALESCE(JSON_ARRAYAGG(JSON_OBJECT('tag_id', qt.tag_id, 'content', qt.content)), '[]') AS tags,
          q.time
      FROM question q
      LEFT JOIN user u ON q.user_id = u.user_id  -- 新增的用户表连接
      LEFT JOIN (
          SELECT question_id, COUNT(*) AS answer_count
          FROM answer
          GROUP BY question_id
      ) a ON q.question_id = a.question_id
      LEFT JOIN question_tag qt ON q.question_id = qt.question_id
      GROUP BY q.question_id, q.user_id, u.username  -- 添加分组字段
    `;

    let query = '';
    let countQuery = `SELECT COUNT(*) AS total FROM question`;

    if (type === 1) {
      query = `${baseQuery} ORDER BY answer_count DESC LIMIT ? OFFSET ?;`;
    } else if (type === 2) {
      query = `${baseQuery} ORDER BY q.time DESC LIMIT ? OFFSET ?;`;
    } else if (type === 3) {
      query = `${baseQuery} HAVING answer_count = 0 ORDER BY q.time DESC LIMIT ? OFFSET ?;`;
    } else {
      return sendResponse(res, 400, '无效的 type 参数');
    }

    // 查询总条数（用于计算总页数）
    const [[{ total }]] = await db.query(countQuery);
    const totalPages = Math.ceil(total / pageSize); // 计算总页数

    // 查询分页数据
    const [questions] = await db.query(query, [pageSize, offset]);

    if (questions.length === 0) {
      return sendResponse(res, 404, '没有找到符合条件的问题');
    }

    // 解析 JSON 格式的 tags，并格式化时间
    questions.forEach(q => {
      q.tags = JSON.parse(q.tags);
      q.time = formatDate(q.time);
    });

    return sendResponse(res, 200, '获取成功', {
      total, // 总条数
      totalPages, // 总页数
      currentPage: page, // 当前页
      pageSize, // 每页条数
      questions, // 数据列表
    });

  } catch (err) {
    console.error('获取问题出错:', err);
    sendResponse(res, 500);
  }
});
router.get('/getAnswer/:question_id', async (req, res) => {
  try {
    const question_id = parseInt(req.params.question_id);
    const sortType = parseInt(req.query.sortType) || 1; // 默认按点赞排序

    // 验证问题ID
    if (isNaN(question_id)) {
      return sendResponse(res, 400, '问题ID不合法');
    }

    // 获取问题基础信息
    const [[question]] = await db.query(
      `SELECT time, content FROM question 
       WHERE question_id = ?`,
      [question_id]
    );

    if (!question) {
      return sendResponse(res, 404, '问题不存在或未通过审核');
    }

    // 获取问题标签
    const [tags] = await db.query(
      `SELECT tag_id, content FROM question_tag 
       WHERE question_id = ?`,
      [question_id]
    );

    // 构建排序条件
    const orderBy = sortType === 1 ? 'a.useful DESC' : 'a.time DESC';
    
    // 获取已审核通过的答案
    const [answers] = await db.query(
      `SELECT 
        a.answer_id,
        a.content,
        a.time,
        a.useful,
        u.user_id,
        u.username,
        u.user_image,
        u.vip
       FROM answer a
       JOIN user u ON a.user_id = u.user_id
       WHERE a.question_id = ? 
       AND a.status = 1  -- 只返回已审核通过的答案
       ORDER BY ${orderBy}`,
      [question_id]
    );

    // 格式化响应数据
    const response = {
      question_time: formatDate(question.time),
      question_content: question.content,
      tags: tags.map(t => ({ tag_id: t.tag_id, content: t.content })),
      answers: answers.map(a => ({
        ...a,
        time: formatDate(a.time)
      }))
    };

    sendResponse(res, 200, '获取成功', response);

  } catch (err) {
    console.error('获取问题详情出错:', err);
    
    // 更详细的错误分类处理
    if (err.code === 'ER_PARSE_ERROR') {
      return sendResponse(res, 500, '数据库查询错误');
    }
    
    sendResponse(res, 500, '服务器内部错误');
  }
});
// 时间格式化函数
function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0'); // 月份从0开始，需加1
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  
  return `${year}年${month}月${day}日 ${hours}:${minutes}:${seconds}`;
}
router.get('/user-questions', async (req, res) => {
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

      // 2. 查询用户所有问题（直接从question表获取）
      const [questions] = await db.query(
          `SELECT 
              question_id,
              content,
              time
           FROM question
           WHERE user_id = ?
           ORDER BY time DESC`, 
          [decoded.user_id]
      );

      // 如果没有问题
      if (questions.length === 0) {
          return sendResponse(res, 200, '该用户暂无问题', []);
      }

      // 3. 获取问题ID集合
      const questionIds = questions.map(q => q.question_id);

      // 4. 查询关联标签（从question_tag表获取）
      const [tags] = await db.query(
          `SELECT 
              question_id,
              tag_id,
              content AS tag_content
           FROM question_tag
           WHERE question_id IN (?)`,
          [questionIds]
      );

      // 5. 组装数据
      const result = questions.map(question => ({
          question_id: question.question_id,
          content: question.content,
          time: formatDate(question.time),
          tags: tags
              .filter(tag => tag.question_id === question.question_id)
              .map(tag => ({
                  tag_id: tag.tag_id,
                  content: tag.tag_content  // 使用tag_content避免命名冲突
              }))
      }));

      // 6. 返回结果
      sendResponse(res, 200, '查询成功', result);

  } catch (err) {
      console.error('[查询用户问题异常]', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});
router.get('/user-answers', async (req, res) => {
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

      // 2. 直接查询answer表
      const [answers] = await db.query(
          `SELECT 
              answer_id,
              question_id,
              content,
              useful,
              time
           FROM answer
           WHERE user_id = ?
           ORDER BY time DESC`, 
          [decoded.user_id]
      );
      // 5. 组装数据
      const result = answers.map(answer => ({
        answer_id: answer.answer_id,
        question_id: answer.question_id,
        content: answer.content,
        useful: answer.useful,
        time: formatDate(answer.time),
    }));

      // 3. 返回原始数据
      sendResponse(res, 200, '查询成功', result);

  } catch (err) {
      console.error('[查询用户回答异常]', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});
router.get('/search-questions', async (req, res) => {
  try {
    const { keyword, type = 2 } = req.query;
    const page = parseInt(req.query.currentPage) || 1;
    const pageSize = parseInt(req.query.pageSize) || 15;

    // 参数验证
    if (!keyword || keyword.trim() === '') {
      return sendResponse(res, 400, '搜索关键词不能为空');
    }
    if (page < 1 || pageSize < 1) {
      return sendResponse(res, 400, 'page和pageSize必须大于0');
    }

    const offset = (page - 1) * pageSize;

    // 基础查询（分两步处理）
    const baseQuery = `
      SELECT 
        q.question_id,
        q.content,
        q.user_id,
        u.username,
        COUNT(DISTINCT a.answer_id) AS answer_count,
        q.time
      FROM question q
      LEFT JOIN user u ON q.user_id = u.user_id
      LEFT JOIN answer a ON q.question_id = a.question_id
      WHERE q.content LIKE ?
      GROUP BY q.question_id
    `;

    // 根据type参数构建不同查询
    let query;
    switch(parseInt(type)) {
      case 1: // 按回答数排序
        query = `${baseQuery} ORDER BY answer_count DESC LIMIT ? OFFSET ?`;
        break;
      case 2: // 按时间排序（默认）
        query = `${baseQuery} ORDER BY q.time DESC LIMIT ? OFFSET ?`;
        break;
      case 3: // 未回答的问题
        query = `${baseQuery} HAVING answer_count = 0 ORDER BY q.time DESC LIMIT ? OFFSET ?`;
        break;
      default:
        return sendResponse(res, 400, '无效的type参数');
    }

    // 查询总数
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM question WHERE content LIKE ?`,
      [`%${keyword}%`]
    );

    // 执行分页查询
    const [questions] = await db.query(query, [
      `%${keyword}%`, 
      pageSize, 
      offset
    ]);

    // 单独查询标签（兼容性更好的方式）
    if (questions.length > 0) {
      const questionIds = questions.map(q => q.question_id);
      const [tags] = await db.query(
        `SELECT 
          qt.question_id,
          qt.tag_id,
          qt.content AS tag_content
         FROM question_tag qt
         WHERE qt.question_id IN (?)`,
        [questionIds]
      );

      // 构建标签映射
      const tagMap = new Map();
      tags.forEach(tag => {
        if (!tagMap.has(tag.question_id)) {
          tagMap.set(tag.question_id, []);
        }
        tagMap.get(tag.question_id).push({
          tag_id: tag.tag_id,
          content: tag.tag_content
        });
      });

      // 合并标签数据
      questions.forEach(q => {
        q.tags = tagMap.get(q.question_id) || [];
      });
    }

    // 返回结果
    sendResponse(res, 200, '搜索成功', {
      total,
      totalPages: Math.ceil(total / pageSize),
      currentPage: page,
      pageSize,
      questions: questions.map(q => ({
        ...q,
        time: formatDate(q.time) // 格式化时间
      }))
    });

  } catch (err) {
    console.error('[问题搜索异常]', err);
    sendResponse(res, 500, '服务器内部错误');
  }
});
// 标记/取消标记回答为有用
router.post('/toggleUseful', async (req, res) => {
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

      // 2. 获取回答ID参数
      const { answer_id } = req.body;
      console.log(1)
      if (!answer_id || isNaN(parseInt(answer_id))) {
          return sendResponse(res, 400, '回答ID参数不合法');
      }

      // 3. 检查回答是否存在
      const [[answer]] = await db.query(
          `SELECT answer_id, useful FROM answer WHERE answer_id = ?`,
          [answer_id]
      );
      
      if (!answer) {
          return sendResponse(res, 404, '回答不存在');
      }

      // 4. 检查是否已标记有用
      const [[usefulRecord]] = await db.query(
          `SELECT 1 FROM answer_useful 
           WHERE user_id = ? AND answer_id = ?`,
          [decoded.user_id, answer_id]
      );

      let action;
      let useful_count = answer.useful;
      
      if (usefulRecord) {
          // 已标记则取消
          await db.query(
              `DELETE FROM answer_useful 
               WHERE user_id = ? AND answer_id = ?`,
              [decoded.user_id, answer_id]
          );
          
          // 更新有用数
          await db.query(
              `UPDATE answer 
               SET useful = useful - 1 
               WHERE answer_id = ?`,
              [answer_id]
          );
          
          action = 'unmarked';
          useful_count--;
      } else {
          // 未标记则添加
          await db.query(
              `INSERT INTO answer_useful (user_id, answer_id, create_time)
               VALUES (?, ?, NOW())`,
              [decoded.user_id, answer_id]
          );
          
          // 更新有用数
          await db.query(
              `UPDATE answer 
               SET useful = useful + 1 
               WHERE answer_id = ?`,
              [answer_id]
          );
          
          action = 'marked';
          useful_count++;
      }

      // 5. 返回操作结果
      sendResponse(res, 200, '操作成功', {
          action,
          answer_id: parseInt(answer_id),
          useful_count,
          is_useful: action === 'marked'
      });

  } catch (err) {
      console.error('标记有用操作异常:', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }
      if (err.code === 'ER_DUP_ENTRY') {
          return sendResponse(res, 400, '已经标记过该回答');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});

// 检查用户是否标记过某回答为有用
router.get('/checkUseful', async (req, res) => {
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

      // 2. 获取回答ID参数
      const { answer_id } = req.query;
      if (!answer_id || isNaN(parseInt(answer_id))) {
          return sendResponse(res, 400, '回答ID参数不合法');
      }

      // 3. 检查回答是否存在
      const [[answer]] = await db.query(
          `SELECT answer_id, useful FROM answer WHERE answer_id = ?`,
          [answer_id]
      );
      
      if (!answer) {
          return sendResponse(res, 404, '回答不存在');
      }

      // 4. 检查有用记录
      const [[usefulRecord]] = await db.query(
          `SELECT 1 FROM answer_useful 
           WHERE user_id = ? AND answer_id = ?`,
          [decoded.user_id, answer_id]
      );

      // 5. 返回查询结果
      sendResponse(res, 200, '查询成功', {
          answer_id: parseInt(answer_id),
          is_useful: !!usefulRecord,
          useful_count: answer.useful || 0
      });

  } catch (err) {
      console.error('检查有用状态异常:', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});
// 添加回答API
router.post('/create', async (req, res) => {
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

      // 2. 参数验证
      const { question_id, content } = req.body;
      if (!question_id || isNaN(parseInt(question_id))) {
          return sendResponse(res, 400, '问题ID不合法');
      }
      if (!content || content.trim().length < 1) {
          return sendResponse(res, 400, '回答内容至少需要1个字符');
      }

      // 3. 创建回答
      const [result] = await db.query(
          `INSERT INTO answer 
           (question_id, content, user_id, useful, time, status)
           VALUES (?, ?, ?, 0, NOW(), 0)`,
          [question_id, content.trim(), decoded.user_id]
      );

      // 4. 返回新创建的回答
      const [[newAnswer]] = await db.query(
          `SELECT a.*, u.username, u.user_image 
           FROM answer a
           JOIN user u ON a.user_id = u.user_id
           WHERE a.answer_id = ?`,
          [result.insertId]
      );

      sendResponse(res, 201, '回答创建成功', newAnswer);

  } catch (err) {
      console.error('创建回答异常:', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }

      sendResponse(res, 500, '服务器内部错误');
  }
});
// 创建问题API
router.post('/question/create', async (req, res) => {
  let connection;
  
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

      // 2. 参数验证
      const { content, tags = [] } = req.body; // 默认空数组
      if (!content || content.trim().length < 1) {
          return sendResponse(res, 400, '问题内容至少需要1个字符');
      }
      if (!Array.isArray(tags)) {
          return sendResponse(res, 400, '标签格式不正确');
      }

      // 3. 获取连接并开始事务
      connection = await db.getConnection();
      await connection.beginTransaction();

      // 4. 创建问题
      const [questionResult] = await connection.query(
          `INSERT INTO question 
           (content, user_id, time)
           VALUES (?, ?, NOW())`,
          [content.trim(), decoded.user_id]
      );
      const questionId = questionResult.insertId;

      let tagValues = []; // 初始化tagValues
      
      // 5. 添加标签（只有有标签时才执行）
      if (tags.length > 0) {
          tagValues = tags.map(tag => [generateTagId(), tag, questionId]);
          await connection.query(
              `INSERT INTO question_tag 
               (tag_id, content, question_id)
               VALUES ?`,
              [tagValues]
          );
      }

      // 6. 提交事务
      await connection.commit();

      // 7. 返回新创建的问题
      const [[newQuestion]] = await connection.query(
          `SELECT q.*, u.username 
           FROM question q
           JOIN user u ON q.user_id = u.user_id
           WHERE q.question_id = ?`,
          [questionId]
      );

      // 安全地处理tags返回
      const responseTags = tagValues.length > 0 
          ? tags.map((content, index) => ({
              tag_id: tagValues[index][0],
              content
          }))
          : [];

      sendResponse(res, 201, '问题创建成功', {
          ...newQuestion,
          tags: responseTags
      });

  } catch (err) {
      // 回滚事务
      if (connection) {
          await connection.rollback();
      }
      
      console.error('创建问题异常:', err);
      
      if (err.name === 'JsonWebTokenError') {
          return sendResponse(res, 401, 'Token验证失败');
      }
      if (err.name === 'TokenExpiredError') {
          return sendResponse(res, 401, 'Token已过期');
      }
      if (err.code === 'ER_DUP_ENTRY') {
          return sendResponse(res, 400, '标签已存在');
      }

      sendResponse(res, 500, '服务器内部错误');
  } finally {
      // 释放连接
      if (connection) {
          connection.release();
      }
  }
});

// 生成唯一的标签ID
function generateTagId() {
  return Math.random().toString(36).substring(2, 10);
}
module.exports = router