const express = require('express')
const router = express.Router()
const db = require('../db/index')
const recommendationService = require('../service/recommendationService')
const { sendResponse } = require('../utils/responseUtils')
const { verifyToken } = require('../utils/authUtils')

// 相似景区推荐
router.get('/similar-sights/:sightId', async (req, res) => {
try {
    const sightId = parseInt(req.params.sightId);
    if (isNaN(sightId)) return sendResponse(res, 400, '景区ID不合法');

    // 1. 并行获取基础数据（极简查询）
    const [[target], [classifications], [tags]] = await Promise.all([
    db.query('SELECT region_id FROM sight WHERE sight_id = ? LIMIT 1', [sightId]),
    db.query('SELECT classification_id FROM sight_classification_relation WHERE sight_id = ? LIMIT 3', [sightId]),
    db.query('SELECT content FROM sight_tag WHERE sight_id = ? LIMIT 3', [sightId])
    ]);

    if (!target) return sendResponse(res, 404, '未找到该景区信息');

    // 2. 极速查询（单次查询获取所有需要的数据）
    const [recommendations] = await db.query(`
    SELECT 
        s.sight_id, 
        s.name,
        s.level,
        s.cover_image,
        s.comment_score,
        s.comment_count,
        r.region_name,
        s.heat
    FROM sight s
    JOIN sight_region r ON s.region_id = r.region_id
    WHERE s.region_id = ? 
    AND s.sight_id != ?
    ORDER BY s.heat DESC
    LIMIT 8
    `, [target.region_id, sightId]);

    // 3. 结果补全（保持最少查询次数）
    if (recommendations.length < 8) {
    const [additional] = await db.query(`
        SELECT 
        s.sight_id, 
        s.name,
        s.level,
        s.cover_image,
        s.comment_score,
        s.comment_count,
        r.region_name
        FROM sight s
        JOIN sight_region r ON s.region_id = r.region_id
        WHERE s.sight_id != ?
        ORDER BY s.heat DESC
        LIMIT ?
    `, [sightId, 8 - recommendations.length]);
    recommendations.push(...additional);
    }

    // 4. 格式化响应数据
    const result = recommendations.map(item => ({
    id: item.sight_id,
    name: item.name,
    level: item.level,
    cover_image: item.cover_image,
    comment_score: item.comment_score,
    comment_count: item.comment_count,
    region_name: item.region_name,
    heat: item.heat
    }));

    sendResponse(res, 200, '推荐成功', result);
} catch (err) {
    console.error('获取推荐出错:', err);
    // 终极降级方案（仍然包含区域信息）
    const [fallback] = await db.query(`
    SELECT 
        s.sight_id as id,
        s.name,
        s.level,
        s.cover_image as coverImage,
        s.comment_score as score,
        s.comment_count as commentCount,
        r.region_name as region
    FROM sight s
    JOIN sight_region r ON s.region_id = r.region_id
    ORDER BY s.heat DESC
    LIMIT 8
    `);
    sendResponse(res, 200, '推荐成功(降级)', fallback);
}
});
// 协同过滤推荐接口
router.get('/cf-recommend/:userId', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({
          code: 400,
          message: '用户ID不合法',
          data: []
        });
      }
  
      const recommendations = await recommendationService.getCFRecommendations(userId);
      const top8 = recommendations.slice(0, 12).map(item => ({
        sight_id: item.id,
        name: item.name,
        cover_image: item.coverImage,
        comment_score: item.score,
        address: item.address,
        recommendationScore: item.cfScore.toFixed(2)
      }));
  
      res.json({
        code: 200,
        message: '推荐成功',
        data: top8
      });
    } catch (err) {
      console.error('CF推荐出错:', err.message);
      
      // 降级方案：返回热门景点
      try {
        const [fallback] = await db.query(`
          SELECT 
            sight_id as id, 
            name, 
            cover_image as coverImage, 
            comment_score as score
          FROM sight 
          ORDER BY heat DESC 
          LIMIT 12
        `);
        
        res.json({
          code: 200,
          message: '推荐成功(降级)',
          data: fallback.map(item => ({
            ...item,
            recommendationScore: null
          }))
        });
      } catch (dbErr) {
        console.error('降级查询失败:', dbErr);
        res.status(500).json({
          code: 500,
          message: '推荐系统异常',
          data: []
        });
      }
    }
  });
  

module.exports = router;