const express = require('express');
const router = express.Router();
const db = require('../db/index');
const { sendResponse } = require('../utils/responseUtils');
const { upload } = require('../utils/upload');

// 获取景区列表
router.get('/list', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, name, region_id, classification_id } = req.query;
    const offset = (page - 1) * pageSize;
    
    let query = `
      SELECT 
        s.*,
        sr.region_name,
        GROUP_CONCAT(sc.classification_name) AS classifications
      FROM sight s
      LEFT JOIN sight_region sr ON s.region_id = sr.region_id
      LEFT JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id
      LEFT JOIN sight_classification sc ON scr.classification_id = sc.classification_id
    `;
    
    const whereClauses = [];
    const params = [];
    
    if (name) {
      whereClauses.push('s.name LIKE ?');
      params.push(`%${name}%`);
    }
    
    if (region_id) {
      whereClauses.push('s.region_id = ?');
      params.push(region_id);
    }
    
    if (classification_id) {
      whereClauses.push('scr.classification_id = ?'); // 修改这里
      params.push(classification_id);
    }
    
    if (whereClauses.length > 0) {
      query += ' WHERE ' + whereClauses.join(' AND ');
    }
    
    query += ' GROUP BY s.sight_id ORDER BY s.sight_id ASC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), parseInt(offset));
    
    // 修正后的总数查询
    let countQuery = `
      SELECT COUNT(DISTINCT s.sight_id) AS total 
      FROM sight s
      LEFT JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id
    `;
    
    if (whereClauses.length > 0) {
      countQuery += ' WHERE ' + whereClauses.join(' AND ');
    }
    
    const [[{ total }]] = await db.query(countQuery, params.slice(0, -2));
    const [sights] = await db.query(query, params);
    
    // 处理分类数据
    const processedSights = sights.map(sight => ({
      ...sight,
      classifications: sight.classifications ? sight.classifications.split(',') : []
    }));
    
    sendResponse(res, 200, '查询成功', {
      list: processedSights,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
    
  } catch (err) {
    console.error('获取景区列表出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  }
});

// 获取单个景区详情
router.get('/detail/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        s.*,
        sr.region_name,
        GROUP_CONCAT(sc.classification_id) AS classification_ids,
        GROUP_CONCAT(sc.classification_name) AS classifications
      FROM sight s
      LEFT JOIN sight_region sr ON s.region_id = sr.region_id
      LEFT JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id
      LEFT JOIN sight_classification sc ON scr.classification_id = sc.classification_id
      WHERE s.sight_id = ?
      GROUP BY s.sight_id
    `;
    
    const [[sight]] = await db.query(query, [id]);
    
    if (!sight) {
      return sendResponse(res, 404, '景区不存在');
    }
    
    // 获取景区图片
    const [photos] = await db.query('SELECT * FROM sight_photo WHERE sight_id = ?', [id]);
    
    // 获取景区简介段落
    const [intro] = await db.query('SELECT * FROM sight_intro WHERE sight_id = ? ORDER BY order_index', [id]);
    
    // 获取景区标签
    const [tags] = await db.query('SELECT * FROM sight_tag WHERE sight_id = ?', [id]);
    
    // 获取景区优惠信息
    const [discounts] = await db.query('SELECT * FROM sight_discount WHERE sight_id = ?', [id]);
    
    sendResponse(res, 200, '查询成功', {
      ...sight,
      classification_ids: sight.classification_ids ? sight.classification_ids.split(',').map(Number) : [],
      classifications: sight.classifications ? sight.classifications.split(',') : [],
      photos,
      intro,
      tags,
      discounts
    });
    
  } catch (err) {
    console.error('获取景区详情出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  }
});

// 新增景区（仅保留封面图片）
router.post('/add', upload.single('cover'), async (req, res) => {
  let connection; // 声明connection变量用于事务管理
  
  try {
    const {
      name,
      level,
      region_id,
      classifications,
      price_type,
      price,
      opentime_simple,
      opentime_detail,
      phone,
      address,
      cover_image,
      intro
    } = req.body;
    const classification_ids = classifications;
    // 验证必填字段
    if (!name || !region_id || !classification_ids) {
      console.log(name, region_id, classification_ids);
      return sendResponse(res, 400, '缺少必要参数');
    }
    
    // 从连接池获取连接
    connection = await db.getConnection();
    
    // 开始事务
    await connection.beginTransaction();
    
    try {
      // 插入景区基本信息
      const [result] = await connection.query(
        `INSERT INTO sight SET 
          name = ?, 
          level = ?, 
          region_id = ?, 
          price_type = ?, 
          price = ?, 
          opentime_simple = ?, 
          opentime_detail = ?, 
          phone = ?, 
          address = ?,
          cover_image = ?`,
        [
          name,
          level || null,
          region_id,
          price_type || 5,
          price || null,
          opentime_simple || null,
          opentime_detail || null,
          phone || null,
          address || null,
          cover_image || null
        ]
      );
      
      const sightId = result.insertId;
      
      // 插入景区分类关系
      const classificationIds = Array.isArray(classification_ids) 
        ? classification_ids 
        : JSON.parse(classification_ids);
      
      if (classificationIds.length > 0) {
        const values = classificationIds.map(id => [sightId, id]);
        await connection.query(
          'INSERT INTO sight_classification_relation (sight_id, classification_id) VALUES ?', 
          [values]
        );
      }
      
      // 插入景区简介（如果存在）
      if (intro) {
        const paragraphs = intro.split('\n').filter(p => p.trim());
        const introValues = paragraphs.map((text, index) => [sightId, index, text, 0]);
        if (introValues.length > 0) {
          await connection.query(
            'INSERT INTO sight_intro (sight_id, order_index, text, is_strong) VALUES ?', 
            [introValues]
          );
        }
      }
      
      // 提交事务
      await connection.commit();
      
      sendResponse(res, 200, '新增景区成功', { sight_id: sightId });
      
    } catch (err) {
      // 回滚事务
      if (connection) await connection.rollback();
      throw err;
    }
  } catch (err) {
    console.error('新增景区出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    // 释放连接回连接池
    if (connection) connection.release();
  }
});
// 更新景区（仅保留封面图片）
router.put('/update/:id', upload.single('cover'), async (req, res) => {
  let connection; // 声明connection变量用于事务管理
  
  try {
    const { id } = req.params;
    const {
      name,
      level,
      region_id,
      classifications,
      price_type,
      price,
      opentime_simple,
      opentime_detail,
      phone,
      cover_image,
      address,
      intro,
    } = req.body;
    const classification_ids = classifications;
    
    // 验证必填字段
    if (!name || !region_id || !classification_ids) {
      return sendResponse(res, 400, '缺少必要参数');
    }
    
    // 从连接池获取连接
    connection = await db.getConnection();
    
    // 开始事务
    await connection.beginTransaction();
    
    try {
      // 更新景区基本信息
      await connection.query(
        `UPDATE sight SET 
          name = ?, 
          level = ?, 
          region_id = ?, 
          price_type = ?, 
          price = ?, 
          opentime_simple = ?, 
          opentime_detail = ?, 
          phone = ?, 
          address = ?, 
          cover_image = COALESCE(?, cover_image)
          WHERE sight_id = ?`,
        [
          name,
          level || null,
          region_id,
          price_type || 5,
          price || null,
          opentime_simple || null,
          opentime_detail || null,
          phone || null,
          address || null,
          req.file?.path || cover_image || null, // 优先使用新上传的图片
          id
        ]
      );
      
      // 更新景区分类关系
      // 先删除旧的关系
      await connection.query('DELETE FROM sight_classification_relation WHERE sight_id = ?', [id]);
      
      // 插入新的关系
      const classificationIds = Array.isArray(classification_ids) 
        ? classification_ids 
        : JSON.parse(classification_ids);
      
      if (classificationIds.length > 0) {
        const values = classificationIds.map(cid => [id, cid]);
        await connection.query(
          'INSERT INTO sight_classification_relation (sight_id, classification_id) VALUES ?', 
          [values]
        );
      }
      
      // 更新景区简介
      // 先删除旧的简介
      await connection.query('DELETE FROM sight_intro WHERE sight_id = ?', [id]);
      
      // 插入新的简介
      if (intro) {
        const paragraphs = intro.split('\n').filter(p => p.trim());
        const introValues = paragraphs.map((text, index) => [id, index, text, 0]);
        if (introValues.length > 0) {
          await connection.query(
            'INSERT INTO sight_intro (sight_id, order_index, text, is_strong) VALUES ?', 
            [introValues]
          );
        }
      }
      
      // 提交事务
      await connection.commit();
      
      sendResponse(res, 200, '更新景区成功');
      
    } catch (err) {
      // 回滚事务
      if (connection) await connection.rollback();
      console.error('更新景区事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('更新景区出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    // 释放连接回连接池
    if (connection) connection.release();
  }
});
// 删除景区
router.delete('/delete/:id', async (req, res) => {
  let connection; // 声明connection变量用于事务管理
  
  try {
    const { id } = req.params;
    
    // 从连接池获取连接
    connection = await db.getConnection();
    
    // 开始事务
    await connection.beginTransaction();
    
    try {
      // 删除景区分类关系
      await connection.query('DELETE FROM sight_classification_relation WHERE sight_id = ?', [id]);
      
      // 删除景区图片
      await connection.query('DELETE FROM sight_photo WHERE sight_id = ?', [id]);
      
      // 删除景区简介
      await connection.query('DELETE FROM sight_intro WHERE sight_id = ?', [id]);
      
      // 删除景区标签
      await connection.query('DELETE FROM sight_tag WHERE sight_id = ?', [id]);
      
      // 删除景区优惠信息
      await connection.query('DELETE FROM sight_discount WHERE sight_id = ?', [id]);
      
      // 删除用户收藏记录
      await connection.query('DELETE FROM user_collect WHERE sight_id = ?', [id]);
      
      // 删除用户浏览记录
      await connection.query('DELETE FROM user_browsing WHERE sight_id = ?', [id]);
      
      // 删除景区评论
      await connection.query('DELETE FROM comment WHERE sight_id = ?', [id]);
      
      // 最后删除景区基本信息
      await connection.query('DELETE FROM sight WHERE sight_id = ?', [id]);
      
      // 提交事务
      await connection.commit();
      
      sendResponse(res, 200, '删除景区成功');
      
    } catch (err) {
      // 回滚事务
      if (connection) await connection.rollback();
      console.error('删除景区事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('删除景区出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    // 释放连接回连接池
    if (connection) connection.release();
  }
});
// 批量删除景区
router.delete('/batchDelete', async (req, res) => {
  let connection; // 声明connection变量用于事务管理
  
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids)) {
      return sendResponse(res, 400, '参数错误');
    }
    
    // 从连接池获取连接
    connection = await db.getConnection();
    
    // 开始事务
    await connection.beginTransaction();
    
    try {
      // 删除景区分类关系
      await connection.query('DELETE FROM sight_classification_relation WHERE sight_id IN (?)', [ids]);
      
      // 删除景区图片
      await connection.query('DELETE FROM sight_photo WHERE sight_id IN (?)', [ids]);
      
      // 删除景区简介
      await connection.query('DELETE FROM sight_intro WHERE sight_id IN (?)', [ids]);
      
      // 删除景区标签
      await connection.query('DELETE FROM sight_tag WHERE sight_id IN (?)', [ids]);
      
      // 删除景区优惠信息
      await connection.query('DELETE FROM sight_discount WHERE sight_id IN (?)', [ids]);
      
      // 删除用户收藏记录
      await connection.query('DELETE FROM user_collect WHERE sight_id IN (?)', [ids]);
      
      // 删除用户浏览记录
      await connection.query('DELETE FROM user_browsing WHERE sight_id IN (?)', [ids]);
      
      // 删除景区评论
      await connection.query('DELETE FROM comment WHERE sight_id IN (?)', [ids]);
      
      // 最后删除景区基本信息
      await connection.query('DELETE FROM sight WHERE sight_id IN (?)', [ids]);
      
      // 提交事务
      await connection.commit();
      
      sendResponse(res, 200, `成功删除 ${ids.length} 个景区`);
      
    } catch (err) {
      // 回滚事务
      if (connection) await connection.rollback();
      console.error('批量删除景区事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('批量删除景区出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    // 释放连接回连接池
    if (connection) connection.release();
  }
});
// 获取区域列表
router.get('/regions', async (req, res) => {
  try {
    const [regions] = await db.query('SELECT * FROM sight_region ORDER BY region_id');
    sendResponse(res, 200, '查询成功', regions);
  } catch (err) {
    console.error('获取区域列表出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  }
});
// 获取分类列表
router.get('/classifications', async (req, res) => {
  try {
    const [classifications] = await db.query('SELECT * FROM sight_classification ORDER BY classification_id');
    sendResponse(res, 200, '查询成功', classifications);
  } catch (err) {
    console.error('获取分类列表出错:', err);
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
module.exports = router;