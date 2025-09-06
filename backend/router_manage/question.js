const express = require('express');
const router = express.Router();
const db = require('../db');
const { sendResponse } = require('../utils/responseUtils');

// 获取问题列表
router.get('/', async (req, res) => {
  let connection;
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      keyword = '', 
      needReview,
      startDate = '',
      endDate = ''
    } = req.query;
    
    const offset = (page - 1) * pageSize;
    connection = await db.getConnection();

    // 基础查询
    let query = `
      SELECT 
        q.*,
        u.username,
        COUNT(a.answer_id) as answer_count,
        SUM(CASE WHEN a.status = 0 THEN 1 ELSE 0 END) as pending_answers
      FROM question q
      LEFT JOIN user u ON q.user_id = u.user_id
      LEFT JOIN answer a ON q.question_id = a.question_id
    `;

    const where = [];
    const params = [];

    // 关键词搜索
    if (keyword) {
      where.push('q.content LIKE ?');
      params.push(`%${keyword}%`);
    }

    // 待审核筛选
    if (needReview === 'true') {
      where.push('EXISTS (SELECT 1 FROM answer WHERE question_id = q.question_id AND status = 0)');
    }

    // 时间范围筛选
    if (startDate && endDate) {
      where.push('q.time BETWEEN ? AND ?');
      params.push(startDate, endDate + ' 23:59:59');
    } else if (startDate) {
      where.push('q.time >= ?');
      params.push(startDate);
    } else if (endDate) {
      where.push('q.time <= ?');
      params.push(endDate + ' 23:59:59');
    }

    // 添加WHERE条件
    if (where.length > 0) {
      query += ' WHERE ' + where.join(' AND ');
    }

    // 分组
    query += ' GROUP BY q.question_id';
    
    // 排序逻辑
    query += ' ORDER BY ';
    if (needReview !== 'true') {
      query += 'pending_answers > 0 DESC, ';
    }
    query += 'q.time DESC';
    
    // 分页
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), parseInt(offset));

    // 获取数据
    const [questions] = await connection.query(query, params);

    // 获取总数
    const countQuery = `
      SELECT COUNT(DISTINCT q.question_id) as total 
      FROM question q
      ${where.length > 0 ? 'WHERE ' + where.join(' AND ') : ''}
    `;
    const [[{ total }]] = await connection.query(countQuery, params.slice(0, -2));

    sendResponse(res, 200, '查询成功', {
      list: questions,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });

  } catch (err) {
    console.error('获取问题列表出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 获取问题详情
router.get('/:id', async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    
    connection = await db.getConnection();

    // 获取问题基本信息
    const [question] = await connection.query(`
      SELECT q.*, u.username 
      FROM question q
      LEFT JOIN user u ON q.user_id = u.user_id
      WHERE q.question_id = ?
    `, [id]);

    if (question.length === 0) {
      return sendResponse(res, 404, '问题不存在');
    }

    // 获取回答列表（待审核的排前面）
    const [answers] = await connection.query(`
      SELECT a.*, u.username 
      FROM answer a
      LEFT JOIN user u ON a.user_id = u.user_id
      WHERE a.question_id = ?
      ORDER BY a.status ASC, a.time DESC
    `, [id]);

    sendResponse(res, 200, '查询成功', {
      ...question[0],
      answers
    });

  } catch (err) {
    console.error('获取问题详情出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 删除问题
router.delete('/:id', async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    
    connection = await db.getConnection();

    // 检查问题是否存在
    const [question] = await connection.query(
      'SELECT 1 FROM question WHERE question_id = ?', 
      [id]
    );
    
    if (question.length === 0) {
      return sendResponse(res, 404, '问题不存在');
    }

    // 使用事务确保数据一致性
    await connection.beginTransaction();
    
    try {
      // 删除关联回答
      await connection.query('DELETE FROM answer WHERE question_id = ?', [id]);
      // 删除问题
      await connection.query('DELETE FROM question WHERE question_id = ?', [id]);
      
      await connection.commit();
      sendResponse(res, 200, '删除成功');
    } catch (err) {
      await connection.rollback();
      throw err;
    }

  } catch (err) {
    console.error('删除问题出错:', err);
    sendResponse(res, 500, '删除失败');
  } finally {
    if (connection) connection.release();
  }
});

// 审核回答
router.put('/:id/approve', async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    const { isApproved } = req.body;
    
    connection = await db.getConnection();

    // 检查回答是否存在
    const [answer] = await connection.query(
      'SELECT 1 FROM answer WHERE answer_id = ?', 
      [id]
    );
    
    if (answer.length === 0) {
      return sendResponse(res, 404, '回答不存在');
    }

    // 更新状态
    await connection.query(
      'UPDATE answer SET status = ? WHERE answer_id = ?',
      [isApproved ? 1 : 2, id]
    );

    sendResponse(res, 200, isApproved ? '回答已通过' : '回答已拒绝');

  } catch (err) {
    console.error('审核回答出错:', err);
    sendResponse(res, 500, '审核失败');
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;