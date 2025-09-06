import request from '@/utils/request'

export function searchRecommend(keyword: string) {
  return request.get('/search/searchRecommend', { params: {
    keyword,
  } })
}
export function getSearch(keyword: string, currentPage: number, pageSize: number, activeSort: 'default' | 'score' | 'hot' | 'comments') {
  return request.get('/search/getSearch', { params: {
    keyword,
    currentPage,
    pageSize,
    activeSort,
  } })
}
