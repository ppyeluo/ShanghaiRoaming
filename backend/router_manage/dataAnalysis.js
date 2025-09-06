// routes/sight.js
const express = require('express');
const router = express.Router();
const db = require('../db/index');
const { sendResponse } = require('../utils/responseUtils');

/**
 * 获取所有景区的地理位置数据（用于地图展示）
 */
router.get('/mapData', async (req, res) => {
  try {
      // 1. 执行查询
      const query = `
          SELECT 
              s.sight_id,
              s.name,
              s.heat,
              ST_X(s.coordinate) AS longitude,
              ST_Y(s.coordinate) AS latitude,
              GROUP_CONCAT(sc.classification_name) AS types
          FROM sight s
          LEFT JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id
          LEFT JOIN sight_classification sc ON scr.classification_id = sc.classification_id
          GROUP BY s.sight_id
      `;
      
      const [sights] = await db.query(query);

      // 2. 格式化数据
      const result = sights.map(sight => ({
          id: sight.sight_id,
          name: sight.name,
          value: [parseFloat(sight.longitude), parseFloat(sight.latitude), sight.heat],
          type: sight.types ? sight.types.split(',')[0] : '其他'
      }));

      // 3. 返回结果
      sendResponse(res, 200, '查询成功', result);

  } catch (err) {
      console.error('获取地图数据出错:', err);
      sendResponse(res, 500, '服务器内部错误');
  }
});

/**
 * 获取热门景区TOP10
 */
router.get('/top10', async (req, res) => {
  try {
      const query = `
          SELECT 
              s.sight_id,
              s.name,
              s.heat,
              s.comment_score,
              s.cover_image,
              COUNT(DISTINCT uc.user_id) AS favorite_count
          FROM sight s
          LEFT JOIN user_collect uc ON s.sight_id = uc.sight_id
          GROUP BY s.sight_id
          ORDER BY heat DESC
          LIMIT 10
      `;
      
      const [sights] = await db.query(query);
      
      sendResponse(res, 200, '查询成功', sights);
      
  } catch (err) {
      console.error('获取热门景区出错:', err);
      sendResponse(res, 500, '服务器内部错误');
  }
});

/**
 * 获取景区评分分布（兼容only_full_group_by模式）
 */
router.get('/scoreDistribution', async (req, res) => {
    try {
        const query = `
            SELECT 
                level,
                COUNT(*) AS count
            FROM (
                SELECT 
                    CASE 
                        WHEN comment_score >= 4.5 THEN '5星'
                        WHEN comment_score >= 3.5 THEN '4星'
                        WHEN comment_score >= 2.5 THEN '3星'
                        WHEN comment_score >= 1.5 THEN '2星'
                        ELSE '1星'
                    END AS level,
                    CASE 
                        WHEN comment_score >= 4.5 THEN 5
                        WHEN comment_score >= 3.5 THEN 4
                        WHEN comment_score >= 2.5 THEN 3
                        WHEN comment_score >= 1.5 THEN 2
                        ELSE 1
                    END AS level_order
                FROM sight
                WHERE comment_score IS NOT NULL
            ) AS temp
            GROUP BY level, level_order
            ORDER BY level_order DESC
        `;
        
        const [distribution] = await db.query(query);
        
        // 移除临时排序字段
        const result = distribution.map(item => ({
            level: item.level,
            count: item.count
        }));
        
        sendResponse(res, 200, '查询成功', result);
        
    } catch (err) {
        console.error('获取评分分布出错:', err);
        sendResponse(res, 500, '服务器内部错误');
    }
  });

/**
 * 获取景区类型分布
 */
router.get('/typeDistribution', async (req, res) => {
  try {
      const query = `
          SELECT 
              sc.classification_name AS type,
              COUNT(*) AS count
          FROM sight_classification_relation scr
          JOIN sight_classification sc ON scr.classification_id = sc.classification_id
          GROUP BY sc.classification_id
          ORDER BY count DESC
      `;
      
      const [distribution] = await db.query(query);
      
      sendResponse(res, 200, '查询成功', distribution);
      
  } catch (err) {
      console.error('获取类型分布出错:', err);
      sendResponse(res, 500, '服务器内部错误');
  }
});

/**
 * 获取用户收藏TOP10
 */
router.get('/favoriteTop10', async (req, res) => {
  try {
      const query = `
          SELECT 
              s.sight_id,
              s.name,
              COUNT(uc.user_id) AS favorite_count
          FROM sight s
          JOIN user_collect uc ON s.sight_id = uc.sight_id
          GROUP BY s.sight_id
          ORDER BY favorite_count DESC
          LIMIT 10
      `;
      
      const [favorites] = await db.query(query);
      
      sendResponse(res, 200, '查询成功', favorites);
      
  } catch (err) {
      console.error('获取收藏排行出错:', err);
      sendResponse(res, 500, '服务器内部错误');
  }
});

/**
 * 获取核心指标数据
 */
router.get('/coreMetrics', async (req, res) => {
    try {
      const [
        [[{ total_sights }]],  // 关键修正：三层解构
        [[{ today_visits }]],
        [[{ total_favorites }]],
        [[{ avg_score }]]
      ] = await Promise.all([
        db.query('SELECT COUNT(*) AS total_sights FROM sight'),
        db.query(`
          SELECT COUNT(*) AS today_visits 
          FROM browsing_history 
          WHERE DATE(time) = CURRENT_DATE()
        `),
        db.query('SELECT COUNT(*) AS total_favorites FROM user_collect'),
        db.query('SELECT AVG(comment_score) AS avg_score FROM sight WHERE comment_score IS NOT NULL')
      ]);
  
      const result = {
        totalSights: Number(total_sights),
        todayVisits: Number(today_visits),
        totalFavorites: Number(total_favorites),
        avgScore: Number(parseFloat(avg_score).toFixed(1))
      };
  
      sendResponse(res, 200, '查询成功', result);
  
    } catch (err) {
      console.error('获取核心指标出错:', err);
      sendResponse(res, 500, '服务器内部错误');
    }
  });

module.exports = router;