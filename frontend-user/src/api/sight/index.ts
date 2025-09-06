import request from '@/utils/request'

export function getTopSights() {
  return request.get('/sight/top-sights')
}
export function getSightRegions() {
  return request.get('/sight/sight-regions')
}
export function getSightClassifications() {
  return request.get('/sight/sight-classifications')
}
export function getFilterSights(sort: number, classification: number, region: number, page: number, pageSize: number) {
  return request.get('/sight/filter-sights', { params: {
    sort,
    classification,
    region,
    page,
    pageSize,
  } })
}
export function getSightInfo(sight_id: number) {
  return request.get(`/sight/sightInfo/${sight_id}`)
}
export function getRandomSight() {
  return request.get('/sight/random-sights')
}
export function getSightPhoto(sight_id: number) {
  return request.get(`/sight/sight_photo`, { params: { sight_id } })
}
/**
 * 获取个性化推荐
 * @param limit 推荐数量
 */
export function getPersonalizedRecommendations(limit: number = 12) {
  return request.get('/recommendation/personalized', { params: { limit } })
}

/**
 * 获取热门推荐列表（无需认证）
 * @param limit 请求的推荐数量
 */
export function getPopularRecommendations(limit: number = 12) {
  return request({
    url: '/recommendation/popular',
    method: 'get',
    params: { limit },
  })
}

// 相似景区推荐
export function getSimilarRecommendations(sightId: number) {
  return request.get(`/recommendation/similar-sights/${sightId}`)
}

// 相似景区推荐
export function getCollaborativeFilteringRecommendations(userId: number) {
  return request.get(`/recommendation/cf-recommend/${userId}`)
}
