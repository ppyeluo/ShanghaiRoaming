const express = require('express');
const router = express.Router();
const db = require('../db/index');
const { sendResponse } = require('../utils/responseUtils');

// 获取用户列表
router.get('/list', async (req, res) => {
  let connection;
  try {
    const { page = 1, pageSize = 10, username, phone, email, vip } = req.query;
    const offset = (page - 1) * pageSize;
    
    connection = await db.getConnection();
    
    let query = 'SELECT * FROM user';
    const whereClauses = [];
    const params = [];
    
    if (username) {
      whereClauses.push('username LIKE ?');
      params.push(`%${username}%`);
    }
    
    if (phone) {
      whereClauses.push('phone LIKE ?');
      params.push(`%${phone}%`);
    }
    
    if (email) {
      whereClauses.push('email LIKE ?');
      params.push(`%${email}%`);
    }
    
    if (vip !== undefined && vip !== '') {
      whereClauses.push('vip = ?');
      params.push(vip);
    }
    
    if (whereClauses.length > 0) {
      query += ' WHERE ' + whereClauses.join(' AND ');
    }
    
    // 总数查询
    const countQuery = query.replace(/SELECT \*/, 'SELECT COUNT(*) AS total');
    const [[{ total }]] = await connection.query(countQuery, params);
    
    // 数据查询
    query += ' ORDER BY user_id DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), parseInt(offset));
    const [users] = await connection.query(query, params);
    
    sendResponse(res, 200, '查询成功', {
      list: users,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
    
  } catch (err) {
    console.error('获取用户列表出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 删除用户
router.delete('/delete/:id', async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    
    connection = await db.getConnection();
    
    // 检查用户是否存在
    const [existing] = await connection.query('SELECT * FROM user WHERE user_id = ?', [id]);
    if (existing.length === 0) {
      return sendResponse(res, 404, '用户不存在');
    }
    
    await connection.beginTransaction();
    
    try {
      // 先删除用户相关数据（如收藏、评论等）
      await connection.query('DELETE FROM user_collect WHERE user_id = ?', [id]);
      await connection.query('DELETE FROM comment WHERE user_id = ?', [id]);
      await connection.query('DELETE FROM browsing_history WHERE user_id = ?', [id]);
      
      // 删除用户
      await connection.query('DELETE FROM user WHERE user_id = ?', [id]);
      
      await connection.commit();
      sendResponse(res, 200, '删除成功');
      
    } catch (err) {
      if (connection) await connection.rollback();
      console.error('删除用户事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('删除用户出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 批量删除用户
router.delete('/batchDelete', async (req, res) => {
  let connection;
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return sendResponse(res, 400, '请选择要删除的用户');
    }
    
    connection = await db.getConnection();
    
    // 检查所有用户是否存在
    const [rows] = await connection.query(
      'SELECT user_id FROM user WHERE user_id IN (?)', 
      [ids]
    );
    
    if (rows.length !== ids.length) {
      return sendResponse(res, 404, '部分用户不存在');
    }
    
    await connection.beginTransaction();
    
    try {
      // 先删除用户相关数据
      await connection.query('DELETE FROM user_collect WHERE user_id IN (?)', [ids]);
      await connection.query('DELETE FROM comment WHERE user_id IN (?)', [ids]);
      await connection.query('DELETE FROM browsing_history WHERE user_id IN (?)', [ids]);
      
      // 删除用户
      await connection.query('DELETE FROM user WHERE user_id IN (?)', [ids]);
      
      await connection.commit();
      sendResponse(res, 200, `成功删除 ${ids.length} 个用户`);
      
    } catch (err) {
      if (connection) await connection.rollback();
      console.error('批量删除用户事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('批量删除用户出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;