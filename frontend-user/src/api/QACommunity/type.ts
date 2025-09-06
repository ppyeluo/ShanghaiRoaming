export interface Result<T = any> {
  code: number
  message: string
  data: T
}
export interface question {
  question_id: number
  content: string
}
export interface QuestionTag {
  tag_id: number
  content: string
}
export interface Questions {
  question_id: number
  content: string
  answer_count?: number
  tags: QuestionTag[]
  time: string
  username?: string
}
export interface getQuestionsType {
  total: number // 总问题数
  totalPages: number // 总页数
  currentPage?: number // 当前页
  pageNum?: number// 当前页面
  pageSize: number // 每页条数
  questions: Questions[] // 问题列表
}
// 定义 Answer 类型
export interface Answer {
  answer_id: number
  question_id?: number
  content: string
  time: string
  useful: number
  user_id: number
  username: string
  user_image: string
  vip: number // 0-普通用户, 1-VIP
  isUseful?: boolean
}
