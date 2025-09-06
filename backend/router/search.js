const express = require('express')
const db = require('../db/index')
const router = express.Router()
const { sendResponse } = require('../utils/responseUtils')

router.get('/searchRecommend', async (req, res) => {
    try {
        // 1. 获取查询参数
        const { keyword } = req.query;
        
        // 2. 参数验证
        if (!keyword || keyword.trim() === '') {
            return sendResponse(res, 400, '搜索关键词不能为空');
        }

        // 3. 执行模糊查询（最多返回10条）
        const [results] = await db.query(
            `SELECT 
                sight_id,
                name
             FROM sight
             WHERE name LIKE ?
             LIMIT 10`,
            [`%${keyword}%`]  // 前后百分号实现模糊匹配
        );

        // 4. 构造返回数据
        const responseData = results.map(item => ({
            sight_id: item.sight_id,
            name: item.name
        }));

        // 5. 返回结果
        sendResponse(res, 200, '搜索成功', responseData);

    } catch (err) {
        console.error('[景点搜索异常]', err);
        sendResponse(res, 500, '服务器内部错误');
    }
});

router.get('/getSearch', async (req, res) => {
    try {
        let { keyword, currentPage = 1, pageSize = 10, activeSort = 'default' } = req.query;
        currentPage = parseInt(currentPage);
        pageSize = parseInt(pageSize);

        if (!keyword) return res.status(400).json({ message: '搜索关键字不能为空' });

        // 根据排序类型设置排序条件
        let orderByClause = '';
        switch (activeSort) {
            case 'score':
                orderByClause = 'ORDER BY s.comment_score DESC';
                break;
            case 'hot':
                orderByClause = 'ORDER BY s.heat DESC';
                break;
            case 'comments':
                orderByClause = 'ORDER BY s.comment_count DESC';
                break;
            case 'default':
            default:
                break;
        }

        // SQL 查询（添加了排序条件）
        const query = `
            SELECT DISTINCT s.*
            FROM sight s
            LEFT JOIN sight_tag st ON s.sight_id = st.sight_id
            LEFT JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id
            LEFT JOIN sight_classification sc ON scr.classification_id = sc.classification_id
            LEFT JOIN sight_intro si ON s.sight_id = si.sight_id
            WHERE s.name LIKE ? 
               OR st.content LIKE ? 
               OR sc.classification_name LIKE ? 
               OR si.text LIKE ?
            ${orderByClause}
            LIMIT ?, ?;
        `;

        // 分页参数
        const offset = (currentPage - 1) * pageSize;
        const searchKeyword = `%${keyword}%`;

        // 执行查询
        const [results] = await db.query(query, [
            searchKeyword, searchKeyword, searchKeyword, searchKeyword, offset, pageSize
        ]);

        // 统计总数（不需要排序）
        const countQuery = `
            SELECT COUNT(DISTINCT s.sight_id) AS total
            FROM sight s
            LEFT JOIN sight_tag st ON s.sight_id = st.sight_id
            LEFT JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id
            LEFT JOIN sight_classification sc ON scr.classification_id = sc.classification_id
            LEFT JOIN sight_intro si ON s.sight_id = si.sight_id
            WHERE s.name LIKE ? 
               OR st.content LIKE ? 
               OR sc.classification_name LIKE ? 
               OR si.text LIKE ?
        `;

        const [countResult] = await db.query(countQuery, [
            searchKeyword, searchKeyword, searchKeyword, searchKeyword
        ]);

        // 计算总页数
        const totalPages = Math.ceil(countResult[0].total / pageSize);

        // 返回响应            
        sendResponse(res, 200, '搜索成功', {
            total: countResult[0].total,
            totalPages,
            currentPage,
            pageSize,
            data: results
        });
    } catch (err) {
        console.error('搜索出错:', err);
        res.status(500).json({ message: '服务器错误' });
    }
});
module.exports = router