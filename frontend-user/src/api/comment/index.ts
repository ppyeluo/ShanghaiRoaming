import type { SubmitCommentParams } from './type'
import request from '@/utils/request'

// 得到景区评论信息
export function getComments(sight_id: number, page: number, pageSize: number) {
  return request.get(`/comment/getComments/${sight_id}`, { params: {
    page,
    pageSize,
  } })
}
// 得到用户我的评价
export function getUserComments() {
  return request.get('/comment/user-comments')
}

export function apiSubmitComment(params: SubmitCommentParams) {
  const formData = new FormData()

  // 添加基本字段
  formData.append('sight_id', params.sight_id.toString())
  formData.append('content', params.content)
  formData.append('score', params.score.toString())

  // 添加图片文件（如果有）
  if (params.photos && params.photos.length > 0) {
    params.photos.forEach((file, _index) => {
      formData.append(`photos`, file)
    })
  }

  return request.post('/comment/submit', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}
// 点赞/取消点赞接口
export function toggleCommentLike(commentId: number) {
  return request.post('/comment/toggleLike', {
    comment_id: commentId,
  })
}
// 检查是否点赞过某评论
export function checkCommentLike(commentId: number) {
  return request.get('/comment/checkLike', {
    params: {
      comment_id: commentId,
    },
  })
}
