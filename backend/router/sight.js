const express = require('express')
const db = require('../db/index')
const router = express.Router()
const { sendResponse } = require('../utils/responseUtils')

router.get('/top-sights', async (req, res) => {
    try {
      // 查询景点信息，并联表获取 region_name
      const [topSights] = await db.query(`
        SELECT s.*, r.region_name 
        FROM sight s 
        LEFT JOIN sight_region r ON s.region_id = r.region_id 
        ORDER BY s.heat DESC 
        LIMIT 9
      `);
  
      if (topSights.length === 0) return sendResponse(res, 404);
  
      // 获取每个景点的标签信息
      const tagsPromises = topSights.map(async (sight) => {
        const [tags] = await db.query('SELECT * FROM sight_tag WHERE sight_id = ?', [sight.sight_id]);
        sight.tags = tags; // 将标签信息附加到对应的景点数据上
      });
  
      // 等待所有标签查询完成
      await Promise.all(tagsPromises);
  
      sendResponse(res, 200, '获取成功', topSights);
    } catch (err) {
      console.error('获取热门景点出错:', err);
      sendResponse(res, 500);
    }
  });
  

router.get('/sight-regions', async (req, res) => {
    try {
      // 查询 region 表的所有数据
      const [regions] = await db.query('SELECT * FROM sight_region');
  
      if (regions.length === 0) return sendResponse(res, 404, '未找到区域数据');
  
      sendResponse(res, 200, '获取成功', regions);
    } catch (err) {
      console.error('获取区域数据出错:', err);
      sendResponse(res, 500);
    }
  })
  router.get('/sight-classifications', async (req, res) => {
    try {
      // 查询 sight_classification 表中的所有数据
      const [classifications] = await db.query('SELECT * FROM sight_classification');
  
      // 判断是否有数据
      if (classifications.length === 0) return sendResponse(res, 404, '未找到景点分类数据');
  
      // 成功返回数据
      sendResponse(res, 200, '获取成功', classifications);
    } catch (err) {
      console.error('获取景点分类数据出错:', err);
      sendResponse(res, 500);
    }
  });

  router.get('/filter-sights', async (req, res) => {
    try {
      let { sort = 0, classification = 0, region = 0, page = 1, pageSize = 15 } = req.query;
      
      sort = parseInt(sort);
      classification = parseInt(classification);
      region = parseInt(region);
      page = parseInt(page);
      pageSize = parseInt(pageSize);
  
      let query = `SELECT s.*, r.region_name FROM sight s LEFT JOIN sight_region r ON s.region_id = r.region_id `;
      let countQuery = `SELECT COUNT(*) as total FROM sight s`; // 计算总数的 SQL
  
      // 如果 classification 不为 0，则需要关联 sight_classification_relation 表
      if (classification !== 0) {
        query += ` JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id`;
        countQuery += ` JOIN sight_classification_relation scr ON s.sight_id = scr.sight_id`;
      }
  
      query += ` WHERE 1=1 `; 
      countQuery += ` WHERE 1=1 `; // 确保后续条件可以无缝拼接
  
      const params = [];
  
      // 按位置筛选
      if (region !== 0) {
        query += ` AND s.region_id = ?`;
        countQuery += ` AND s.region_id = ?`;
        params.push(region);
      }
  
      // 按类型筛选
      if (classification !== 0) {
        query += ` AND scr.classification_id = ?`;
        countQuery += ` AND scr.classification_id = ?`;
        params.push(classification);
      }
  
      // 排序方式
      if (sort === 1) {
        query += ` ORDER BY s.comment_score DESC`; // 好评优先
      } else if (sort === 2) {
        query += ` ORDER BY s.heat DESC`; // 热度优先
      }
  
      // 获取总条数
      const [[{ total }]] = await db.query(countQuery, params);
  
      // 处理分页
      const offset = (page - 1) * pageSize;
      query += ` LIMIT ? OFFSET ?`;
      params.push(pageSize, offset);
  
      // 执行查询
      const [sights] = await db.query(query, params);
  
      if (sights.length === 0) return sendResponse(res, 404, '未找到符合条件的景区数据');

      // 获取每个景点的标签信息
      const tagsPromises = sights.map(async (sight) => {
        const [tags] = await db.query('SELECT * FROM sight_tag WHERE sight_id = ?', [sight.sight_id]);
        sight.tags = tags;  // 将标签信息附加到对应的景点数据上
        })
        
      // 等待所有标签查询完成
      await Promise.all(tagsPromises)
      sendResponse(res, 200, '获取成功', {
        sights,
        total, // 总条数
        totalPages: Math.ceil(total / pageSize), // 总页数
        currentPage: page
      });
    } catch (err) {
      console.error('获取景区数据出错:', err);
      sendResponse(res, 500);
    }
  })
  router.get('/sightInfo/:sight_id', async (req, res) => {
    try {
      const { sight_id } = req.params;
  
      // 1. 查询 sight 表中的对应记录
      const [sights] = await db.query('SELECT * FROM sight WHERE sight_id = ?', [sight_id]);
      if (sights.length === 0) return sendResponse(res, 404, '景点不存在');
  
      const sight = sights[0]; // 获取单个景点对象
  
      // 2. 获取该 sight_id 对应的标签信息
      const [tags] = await db.query('SELECT * FROM sight_tag WHERE sight_id = ?', [sight_id]);
      sight.tags = tags; // 附加到返回对象
  
      // 3. 获取该 sight_id 对应的图片信息
      const [photos] = await db.query('SELECT * FROM sight_photo WHERE sight_id = ?', [sight_id]);
      sight.photos = photos.slice(0,5); // 只返回前5张图片
      sight.total_photos = photos.length; // 添加总图片数量
  
      // 4. 获取 region_name
      const [regions] = await db.query('SELECT region_name FROM sight_region WHERE region_id = ?', [sight.region_id]);
      sight.region_name = regions.length > 0 ? regions[0].region_name : null;
  
      // 5. 获取折扣信息
      const [discounts] = await db.query('SELECT * FROM sight_discount WHERE sight_id = ?', [sight_id]);
      sight.discounts = discounts;
  
      // 6. 获取介绍信息
      const [intros] = await db.query('SELECT * FROM sight_intro WHERE sight_id = ?', [sight_id]);
      sight.intro = intros.length > 0 ? intros : null; // 可能没有介绍信息
  
      // 返回组合后的数据
      sendResponse(res, 200, '获取成功', sight);
    } catch (err) {
      console.error('获取景点信息出错:', err);
      sendResponse(res, 500);
    }
});
  
  router.get('/random-sights', async (req, res) => {
    try {
        // 查询 heat 值在 5 到 10 之间的景点信息，并随机选取 10 条
        const [randomSights] = await db.query(`
            SELECT s.*, r.region_name 
            FROM sight s 
            LEFT JOIN sight_region r ON s.region_id = r.region_id 
            WHERE s.heat BETWEEN 5 AND 10
            ORDER BY RAND()
            LIMIT 8
        `);

        if (randomSights.length === 0) return sendResponse(res, 404);

        // 获取每个景点的标签信息
        const tagsPromises = randomSights.map(async (sight) => {
            const [tags] = await db.query('SELECT * FROM sight_tag WHERE sight_id = ?', [sight.sight_id]);
            sight.tags = tags; // 将标签信息附加到对应的景点数据上
        });

        // 等待所有标签查询完成
        await Promise.all(tagsPromises);

        sendResponse(res, 200, '获取成功', randomSights);
    } catch (err) {
        console.error('获取随机景点出错:', err);
        sendResponse(res, 500);
    }
});

// 管理端接口
router.get('/selectPage', async (req, res) => {
  try {
      // 1. 获取查询参数
      const { pageNum = 1, pageSize = 10, name = '' } = req.query;
      
      // 2. 参数验证
      const page = parseInt(pageNum);
      const size = parseInt(pageSize);
      
      if (isNaN(page) || isNaN(size) || page < 1 || size < 1) {
          return sendResponse(res, 400, '分页参数不合法');
      }

      // 3. 构建基础查询（包含region_id）
      let baseQuery = `
          SELECT 
              s.sight_id,
              s.name,
              s.distance,
              s.address,
              s.opentime_simple AS opentime,
              s.region_id
          FROM sight s
          WHERE 1=1
      `;

      const params = [];
      
      // 4. 添加名称筛选条件
      if (name) {
          baseQuery += ' AND s.name LIKE ?';
          params.push(`%${name}%`);
      }

      // 5. 添加分页
      const countQuery = `SELECT COUNT(*) AS total FROM (${baseQuery}) AS temp`;
      baseQuery += ' LIMIT ? OFFSET ?';
      params.push(size, (page - 1) * size);

      // 6. 执行查询
      const [sights] = await db.query(baseQuery, params);
      const [[{ total }]] = await db.query(countQuery, params.slice(0, -2));

      // 7. 查询关联的地区和分类信息
      if (sights.length > 0) {
          // 查询地区信息
          const regionIds = [...new Set(sights.map(s => s.region_id).filter(id => id))];
          
          if (regionIds.length > 0) {
              const [regions] = await db.query(`
                  SELECT region_id, region_name 
                  FROM sight_region 
                  WHERE region_id IN (?)
              `, [regionIds]);

              const regionMap = regions.reduce((map, region) => {
                  map[region.region_id] = region.region_name;
                  return map;
              }, {});
              
              sights.forEach(sight => {
                  sight.region = regionMap[sight.region_id] || null;
                  delete sight.region_id;
              });
          }

          // 查询分类信息（修正拼写为classification）
          const sightIds = sights.map(s => s.sight_id);
          const [classifications] = await db.query(`
              SELECT scr.sight_id, sc.classification_name
              FROM sight_classification_relation scr
              JOIN sight_classification sc ON scr.classification_id = sc.classification_id
              WHERE scr.sight_id IN (?)
          `, [sightIds]);

          const classificationMap = classifications.reduce((map, item) => {
              if (!map[item.sight_id]) {
                  map[item.sight_id] = [];
              }
              map[item.sight_id].push(item.classification_name);
              return map;
          }, {});

          sights.forEach(sight => {
              sight.classification = classificationMap[sight.sight_id] || [];
          });
      }

      // 8. 构造返回数据
      const responseData = {
          pageNum: page,
          pageSize: size,
          total,
          list: sights.map(sight => ({
              sight_id: sight.sight_id,
              name: sight.name,
              distance: sight.distance,
              address: sight.address,
              opentime: sight.opentime,
              region: sight.region,
              classification: sight.classification  // 修正后的拼写
          }))
      };

      // 9. 返回结果
      sendResponse(res, 200, '查询成功', responseData);

  } catch (err) {
      console.error('查询景区列表出错:', err);
      sendResponse(res, 500, '服务器内部错误');
  }
});
router.get('/sight_photo', async (req, res) => {
  try {
      // 1. 获取参数
      const { sight_id } = req.query;
      
      if (!sight_id) {
          return sendResponse(res, 400, '缺少景点ID参数');
      }

      // 2. 并行查询所有需要的数据
      const [
          [photos],
          [sightInfo],
          [intro]
      ] = await Promise.all([
          // 查询照片
          db.query(
              `SELECT photo_id, src 
               FROM sight_photo 
               WHERE sight_id = ? 
               ORDER BY photo_id`,
              [sight_id]
          ),
          // 查询景点基本信息
          db.query(
              `SELECT name 
               FROM sight 
               WHERE sight_id = ?`,
              [sight_id]
          ),
          // 查询景点简介（order_index=1）
          db.query(
              `SELECT text 
               FROM sight_intro 
               WHERE sight_id = ? AND order_index = 1`,
              [sight_id]
          )
      ]);

      // 3. 处理查询结果
      if (!sightInfo || sightInfo.length === 0) {
          return sendResponse(res, 404, '景点不存在');
      }

      // 4. 构造返回数据
      const responseData = {
          sight_id: parseInt(sight_id),
          name: sightInfo[0].name,
          intro_text: intro.length > 0 ? intro[0].text : '',
          photos: photos.map(photo => ({
              photo_id: photo.photo_id,
              src: photo.src
          }))
      };

      // 5. 返回结果
      sendResponse(res, 200, '查询成功', responseData);

  } catch (err) {
      console.error('[查询景点详情异常]', err);
      sendResponse(res, 500, '服务器内部错误');
  }
});
module.exports = router