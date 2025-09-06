import type { UserInfo } from '../user/type'

export interface Result<T = any> {
  code: number
  message: string
  data: T
}
export interface photo {
  comment_id: number
  photo_id: number
  src: string
}
interface sight {
  sight_id: number
  name: string
}
export interface comment {
  comment_id: number
  sight_id: number
  content: string
  user_id: number
  time: string
  useful: number
  score: number
  user: UserInfo
  photos: photo[]
  sight?: sight
  isLiked?: boolean
}
export interface pagination {
  currentPage: number
  totalPages: number
  totalComments: number
}
export interface SubmitCommentParams {
  sight_id: number
  content: string
  score: number
  photos?: File[]
}

export interface SubmitCommentRes {
  comment_id: number
  photo_count: number
}
