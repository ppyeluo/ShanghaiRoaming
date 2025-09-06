import request from '@/utils/request'

export function getTopQuestions() {
  return request.get('/QACommunity/top-questions')
}
export function GetQuestions(type: number, currentPage: number, pageSize: number) {
  return request.get('/QACommunity/questions', { params: { type, currentPage, pageSize } })
}
// 得到答案列表
export function getAnswer(question_id: number, sortType: number) {
  return request.get(`/QACommunity/getAnswer/${question_id}`, { params: { sortType } })
}
// 得到用户问题列表
export function getUserQuestion() {
  return request.get('/QACommunity/user-questions')
}
// 得到用户回答列表
export function getUserAnswer() {
  return request.get('/QACommunity/user-answers')
}
// 得到搜索结果
export function getSearchQuestion(type: number, keyword: string, page: number, pageSize: number) {
  return request.get('/QACommunity/search-questions', { params: { type, keyword, page, pageSize } })
}

// 标记/取消标记回答为有用
export function toggleAnswerUseful(answerId: number) {
  return request.post('/QACommunity/toggleUseful', { answer_id: answerId })
}

// 检查用户是否标记过某回答为有用
export function checkAnswerUseful(answerId: number) {
  return request.get('/QACommunity/checkUseful', { params: { answer_id: answerId } })
}
// 创建回答
export function createAnswer(questionId: number, content: string) {
  return request({
    url: '/QACommunity/create',
    method: 'post',
    data: {
      question_id: questionId,
      content,
    },
  })
}
// 创建问题
export function createQuestion(content: string, tags: string[]) {
  return request({
    url: '/QACommunity/question/create',
    method: 'post',
    data: {
      content,
      tags,
    },
  })
}
