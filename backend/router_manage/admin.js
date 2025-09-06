const express = require('express');
const router = express.Router();
const db = require('../db/index');
const { sendResponse } = require('../utils/responseUtils');
const { upload } = require('../utils/upload');


// 管理员登录
router.post('/login', async (req, res) => {
  let connection;
  try {
    const { username, password, role } = req.body;
    
    // 1. 参数校验
    if (!username || !password || !role) {
      return sendResponse(res, 400, '用户名、密码和角色不能为空');
    }

    // 验证角色值是否合法
    if (!['ADMIN', 'SUPERADMIN'].includes(role)) {
      return sendResponse(res, 400, '无效的角色类型');
    }

    connection = await db.getConnection();
    
    // 2. 数据库查询
    const [rows] = await connection.query(
      'SELECT admin_id, username, password, is_super_admin, phone, email, avatar, name FROM admin WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return sendResponse(res, 401, '用户名或密码错误');
    }

    const adminInfo = rows[0];

    // 3. 验证密码
    if (password !== adminInfo.password) {
      return sendResponse(res, 401, '用户名或密码错误');
    }

    // 4. 权限验证
    const isRequestingSuperAdmin = role === 'SUPERADMIN';
    const isActuallySuperAdmin = adminInfo.is_super_admin === 1;

    // 如果请求的是超级管理员但实际不是
    if (isRequestingSuperAdmin && !isActuallySuperAdmin) {
      return sendResponse(res, 403, '权限不足，无法以超级管理员身份登录');
    }

    // 5. 构造返回数据（排除密码字段）
    const responseData = {
      admin_id: adminInfo.admin_id,
      username: adminInfo.username,
      role: isActuallySuperAdmin ? 'SUPERADMIN' : 'ADMIN',
      phone: adminInfo.phone,
      email: adminInfo.email,
      avatar: adminInfo.avatar,
      name: adminInfo.name
    };

    // 6. 返回结果
    sendResponse(res, 200, '登录成功', responseData);

  } catch (err) {
    console.error('管理员登录出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 获取管理员列表
router.get('/list', async (req, res) => {
  let connection;
  try {
    const { page = 1, pageSize = 10, username, name, is_super_admin } = req.query;
    const offset = (page - 1) * pageSize;
    
    connection = await db.getConnection();
    
    let query = 'SELECT * FROM admin';
    const whereClauses = [];
    const params = [];
    
    if (username) {
      whereClauses.push('username LIKE ?');
      params.push(`%${username}%`);
    }
    
    if (name) {
      whereClauses.push('name LIKE ?');
      params.push(`%${name}%`);
    }
    
    if (is_super_admin !== undefined && is_super_admin !== '') {
      whereClauses.push('is_super_admin = ?');
      params.push(is_super_admin);
    }
    
    if (whereClauses.length > 0) {
      query += ' WHERE ' + whereClauses.join(' AND ');
    }
    
    // 总数查询
    const countQuery = query.replace(/SELECT \*/, 'SELECT COUNT(*) AS total');
    const [[{ total }]] = await connection.query(countQuery, params);
    
    // 数据查询
    query += ' ORDER BY admin_id ASC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), parseInt(offset));
    const [admins] = await connection.query(query, params);
    
    sendResponse(res, 200, '查询成功', {
      list: admins,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
    
  } catch (err) {
    console.error('获取管理员列表出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 新增管理员
router.post('/add', async (req, res) => {
  let connection;
  try {
    const { username, password, name, phone, email, is_super_admin = 0, avatar = '' } = req.body;
    
    connection = await db.getConnection();
    
    // 检查用户名是否已存在
    const [existing] = await connection.query('SELECT * FROM admin WHERE username = ?', [username]);
    
    if (existing.length > 0) {
      return sendResponse(res, 400, '用户名已存在');
    }
    
    await connection.beginTransaction();
    
    try {
      // 插入管理员数据
      const [result] = await connection.query(
        'INSERT INTO admin (username, password, name, phone, email, is_super_admin, avatar) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [username, password, name, phone, email, is_super_admin, avatar]
      );
      
      await connection.commit();
      
      sendResponse(res, 200, '新增成功', {
        admin_id: result.insertId
      });
      
    } catch (err) {
      if (connection) await connection.rollback();
      console.error('新增管理员事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('新增管理员出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 更新管理员信息
router.put('/update/:id', async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    const { username, password, name, phone, email, is_super_admin, avatar } = req.body;
    
    connection = await db.getConnection();
    
    // 检查管理员是否存在
    const [existing] = await connection.query('SELECT * FROM admin WHERE admin_id = ?', [id]);
    if (existing.length === 0) {
      return sendResponse(res, 404, '管理员不存在');
    }
    
    // 检查用户名是否已被其他管理员使用
    const [usernameCheck] = await connection.query(
      'SELECT * FROM admin WHERE username = ? AND admin_id != ?', 
      [username, id]
    );
    
    if (usernameCheck.length > 0) {
      return sendResponse(res, 400, '用户名已被其他管理员使用');
    }
    
    await connection.beginTransaction();
    
    try {
      // 如果有密码则更新密码
      let updateFields = 'username = ?, name = ?, phone = ?, email = ?, is_super_admin = ?, avatar = ?';
      const updateParams = [username, name, phone, email, is_super_admin, avatar];
      
      if (password) {
        updateFields += ', password = ?';
        updateParams.push(password);
      }
      
      updateParams.push(id);
      
      await connection.query(
        `UPDATE admin SET ${updateFields} WHERE admin_id = ?`,
        updateParams
      );
      
      await connection.commit();
      sendResponse(res, 200, '更新成功');
      
    } catch (err) {
      if (connection) await connection.rollback();
      console.error('更新管理员事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('更新管理员出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 删除管理员
router.delete('/delete/:id', async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    
    connection = await db.getConnection();
    
    // 检查管理员是否存在
    const [existing] = await connection.query('SELECT * FROM admin WHERE admin_id = ?', [id]);
    if (existing.length === 0) {
      return sendResponse(res, 404, '管理员不存在');
    }
    
    // 不能删除超级管理员
    if (existing[0].is_super_admin) {
      return sendResponse(res, 403, '不能删除超级管理员');
    }
    
    await connection.beginTransaction();
    
    try {
      // 删除管理员
      await connection.query('DELETE FROM admin WHERE admin_id = ?', [id]);
      
      await connection.commit();
      sendResponse(res, 200, '删除成功');
      
    } catch (err) {
      if (connection) await connection.rollback();
      console.error('删除管理员事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('删除管理员出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
  }
});

// 批量删除管理员
router.delete('/batchDelete', async (req, res) => {
  let connection;
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return sendResponse(res, 400, '请选择要删除的管理员');
    }
    
    connection = await db.getConnection();
    
    // 检查所有管理员是否存在
    const [rows] = await connection.query(
      'SELECT admin_id, is_super_admin FROM admin WHERE admin_id IN (?)', 
      [ids]
    );
    
    if (rows.length !== ids.length) {
      return sendResponse(res, 404, '部分管理员不存在');
    }
    
    // 检查是否包含超级管理员
    const hasSuperAdmin = rows.some(row => row.is_super_admin === 1);
    if (hasSuperAdmin) {
      return sendResponse(res, 403, '不能删除超级管理员');
    }
    
    await connection.beginTransaction();
    
    try {
      // 删除管理员
      await connection.query('DELETE FROM admin WHERE admin_id IN (?)', [ids]);
      
      await connection.commit();
      sendResponse(res, 200, `成功删除 ${ids.length} 条管理员`);
      
    } catch (err) {
      if (connection) await connection.rollback();
      console.error('批量删除管理员事务出错:', err);
      throw err;
    }
  } catch (err) {
    console.error('批量删除管理员出错:', err);
    sendResponse(res, 500, '服务器内部错误');
  } finally {
    if (connection) connection.release();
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