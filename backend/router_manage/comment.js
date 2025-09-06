const express = require('express');
const router = express.Router();
const db = require('../db/index');
const { sendResponse } = require('../utils/responseUtils');

// 获取评论列表
router.get('/list', async (req, res) => {
    try {
      const { 
        page = 1, 
        pageSize = 10, 
        username, 
        sight_name, 
        score 
      } = req.query;
      
      const offset = (page - 1) * pageSize;
      
      let query = `
        SELECT 
          c.*,
          u.username,
          u.user_image,
          s.name AS sight_name
        FROM comment c
        LEFT JOIN user u ON c.user_id = u.user_id
        LEFT JOIN sight s ON c.sight_id = s.sight_id
      `;
      
      const whereClauses = [];
      const params = [];
      
      if (username) {
        whereClauses.push('u.username LIKE ?');
        params.push(`%${username}%`);
      }
      
      if (sight_name) {
        whereClauses.push('s.name LIKE ?');
        params.push(`%${sight_name}%`);
      }
      
      if (score) {
        whereClauses.push('c.score = ?');
        params.push(score);
      }
      
      if (whereClauses.length > 0) {
        query += ' WHERE ' + whereClauses.join(' AND ');
      }
      
      query += ' ORDER BY c.time DESC LIMIT ? OFFSET ?';
      params.push(parseInt(pageSize), parseInt(offset));
      
      // 总数查询
      let countQuery = `
        SELECT COUNT(*) AS total 
        FROM comment c
        LEFT JOIN user u ON c.user_id = u.user_id
        LEFT JOIN sight s ON c.sight_id = s.sight_id
      `;
      
      if (whereClauses.length > 0) {
        countQuery += ' WHERE ' + whereClauses.join(' AND ');
      }
      
      const [[{ total }]] = await db.query(countQuery, params.slice(0, -2));
      const [comments] = await db.query(query, params);
      
      // 获取每条评论的图片
      for (let comment of comments) {
        const [photos] = await db.query(
          'SELECT src FROM comment_photo WHERE comment_id = ?',
          [comment.comment_id]
        );
        comment.photos = photos;
      }
      
      sendResponse(res, 200, '查询成功', {
        list: comments,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
      
    } catch (err) {
      console.error('获取评论列表出错:', err);
      sendResponse(res, 500, '服务器内部错误');
    }
  });
  
// 删除评论
router.delete('/delete/:id', async (req, res) => {
    let connection; // 声明connection变量用于事务管理
    
    try {
      const { id } = req.params;
      
      // 从连接池获取连接
      connection = await db.getConnection();
      
      // 先检查评论是否存在
      const [rows] = await connection.query('SELECT * FROM comment WHERE comment_id = ?', [id]);
      if (rows.length === 0) {
        return sendResponse(res, 404, '评论不存在');
      }
      
      // 开始事务
      await connection.beginTransaction();
      
      try {
        // 删除评论图片
        await connection.query('DELETE FROM comment_photo WHERE comment_id = ?', [id]);
        
        // 删除评论
        await connection.query('DELETE FROM comment WHERE comment_id = ?', [id]);
        
        // 更新景区的评论数和平均分
        await connection.query(`
          UPDATE sight s
          SET 
            comment_count = (
              SELECT COUNT(*) FROM comment 
              WHERE sight_id = s.sight_id
            ),
            comment_score = (
              SELECT IFNULL(AVG(score), 0) FROM comment 
              WHERE sight_id = s.sight_id
            )
          WHERE s.sight_id = ?
        `, [rows[0].sight_id]);
        
        // 提交事务
        await connection.commit();
        sendResponse(res, 200, '删除成功');
        
      } catch (err) {
        // 回滚事务
        if (connection) await connection.rollback();
        console.error('删除评论事务出错:', err);
        throw err;
      }
    } catch (err) {
      console.error('删除评论出错:', err);
      sendResponse(res, 500, '服务器内部错误');
    } finally {
      // 释放连接回连接池
      if (connection) connection.release();
    }
  });
// 批量删除评论
router.delete('/batchDelete', async (req, res) => {
  let connection; // 声明connection变量用于事务管理
  
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return sendResponse(res, 400, '请选择要删除的评论');
    }
    
    // 从连接池获取连接
    connection = await db.getConnection();
    
    // 检查所有评论是否存在
    const [rows] = await connection.query(
      'SELECT comment_id, sight_id FROM comment WHERE comment_id IN (?)', 
      [ids]
    );
    
    if (rows.length !== ids.length) {
      return sendResponse(res, 404, '部分评论不存在');
    }
    
    // 获取需要更新的景区ID
    const sightIds = [...new Set(rows.map(row => row.sight_id))];
    
    // 开始事务
    await connection.beginTransaction();
    
    try {
      // 删除评论图片
      await connection.query('DELETE FROM comment_photo WHERE comment_id IN (?)', [ids]);
      
      // 删除评论
      await connection.query('DELETE FROM comment WHERE comment_id IN (?)', [ids]);
      
      // 更新相关景区的评论数和平均分
      await connection.query(`
        UPDATE sight s
        SET 
          comment_count = (
            SELECT COUNT(*) FROM comment 
            WHERE sight_id = s.sight_id
          ),
          comment_score = (
            SELECT IFNULL(AVG(score), 0) FROM comment 
            WHERE sight_id = s.sight_id
          )
        WHERE s.sight_id IN (?)
      `, [sightIds]);
      
      // 提交事务
      await connection.commit();
      sendResponse(res, 200, `成功删除 ${ids.length} 条评论`);
      
    } catch (err) {
      // 回滚事务
      if (connection) await connection.rollback();
      console.error('批量删除评论事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('批量删除评论出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    // 释放连接回连接池
    if (connection) connection.release();
  }
});
module.exports = router;