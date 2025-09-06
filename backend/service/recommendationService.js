
const db = require('../db/index')

class RecommendationService {
  constructor() {
    this.userSightMatrix = {};
    this.sightUserMatrix = {};
    this.allUsers = [];
    this.allSights = [];
    this.isDataLoaded = false;
    this.isLoading = false;
  }

  async loadInteractionData() {
    if (this.isLoading) return;
    this.isLoading = true;
    
    console.time('Data loading');
    try {
      const [browsingData, collectData, commentData] = await Promise.all([
        db.query('SELECT user_id, sight_id, COUNT(*) as weight FROM user_browsing GROUP BY user_id, sight_id'),
        db.query('SELECT user_id, sight_id, 3 as weight FROM user_collect'),
        db.query('SELECT user_id, sight_id, 5 as weight FROM comment WHERE is_deleted = 0')
      ]);

      // 初始化数据结构
      const newUserSightMatrix = {};
      const newSightUserMatrix = {};
      
      // 合并所有交互数据
      const allInteractions = [...browsingData[0], ...collectData[0], ...commentData[0]];
      
      // 构建矩阵
      allInteractions.forEach(({ user_id, sight_id, weight }) => {
        if (!newUserSightMatrix[user_id]) newUserSightMatrix[user_id] = {};
        newUserSightMatrix[user_id][sight_id] = (newUserSightMatrix[user_id][sight_id] || 0) + weight;
        
        if (!newSightUserMatrix[sight_id]) newSightUserMatrix[sight_id] = {};
        newSightUserMatrix[sight_id][user_id] = (newSightUserMatrix[sight_id][user_id] || 0) + weight;
      });

      // 原子性更新
      this.userSightMatrix = newUserSightMatrix;
      this.sightUserMatrix = newSightUserMatrix;
      this.allUsers = Object.keys(newUserSightMatrix);
      this.allSights = Object.keys(newSightUserMatrix);
      this.isDataLoaded = true;
      
      console.timeEnd('Data loading');
      console.log(`Loaded ${this.allUsers.length} users and ${this.allSights.length} sights`);
    } catch (err) {
      console.error('数据加载失败:', err);
      throw err;
    } finally {
      this.isLoading = false;
    }
  }

  async getCFRecommendations(targetUserId) {
    if (!this.isDataLoaded) {
      throw new Error('Recommendation data not loaded');
    }

    const targetInteractions = this.userSightMatrix[targetUserId] || {};
    if (Object.keys(targetInteractions).length === 0) {
      return []; // 新用户无行为数据
    }

    console.time('CF calculation');
    try {
      // 1. 寻找相似用户
      const similarUsers = this.findSimilarUsers(targetUserId, 5);
      
      // 2. 生成候选景点
      const candidateSights = {};
      similarUsers.forEach(({ userId, similarity }) => {
        const interactions = this.userSightMatrix[userId] || {};
        Object.keys(interactions).forEach(sightId => {
          if (!targetInteractions[sightId]) {
            candidateSights[sightId] = (candidateSights[sightId] || 0) + (similarity * interactions[sightId]);
          }
        });
      });

      // 3. 获取景点详情
      const candidateIds = Object.keys(candidateSights).slice(0, 50);
      if (candidateIds.length === 0) return [];

      const [sightDetails] = await db.query(`
        SELECT sight_id as id, name, address, cover_image as coverImage, comment_score as score
        FROM sight WHERE sight_id IN (?)
      `, [candidateIds]);

      // 4. 合并结果并排序
      return sightDetails.map(sight => ({
        ...sight,
        cfScore: candidateSights[sight.id] || 0
      })).sort((a, b) => b.cfScore - a.cfScore);
    } finally {
      console.timeEnd('CF calculation');
    }
  }

  findSimilarUsers(targetUserId, k = 5) {
    const targetInteractions = this.userSightMatrix[targetUserId] || {};
    const targetSights = new Set(Object.keys(targetInteractions));
    if (targetSights.size === 0) return [];

    // 收集候选用户（与目标用户有共同交互的用户）
    const candidateUsers = new Set();
    targetSights.forEach(sightId => {
      Object.keys(this.sightUserMatrix[sightId] || {}).forEach(userId => {
        if (userId != targetUserId) candidateUsers.add(userId);
      });
    });

    // 计算Jaccard相似度
    const similarities = [];
    candidateUsers.forEach(userId => {
      const userInteractions = new Set(Object.keys(this.userSightMatrix[userId] || {}));
      const intersection = new Set([...targetSights].filter(x => userInteractions.has(x)));
      const union = new Set([...targetSights, ...userInteractions]);
      
      if (intersection.size > 0) {
        similarities.push({
          userId,
          similarity: intersection.size / union.size
        });
      }
    });

    // 返回TopK相似用户
    return similarities.sort((a, b) => b.similarity - a.similarity).slice(0, k);
  }
}

// 创建单例实例
const recommendationService = new RecommendationService();

// 初始加载数据
recommendationService.loadInteractionData().catch(err => {
  console.error('Initial data loading failed:', err);
});

// 定时刷新数据（每小时）
setInterval(() => {
  recommendationService.loadInteractionData()
    .then(() => console.log('Data refresh completed'))
    .catch(err => console.error('Data refresh failed:', err));
}, 3600 * 1000);

module.exports = recommendationService;