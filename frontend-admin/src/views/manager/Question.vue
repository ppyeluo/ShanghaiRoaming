<template>
  <div class="question-management">
    <!-- 搜索区域 -->
    <div class="card search-area">
      <el-input
        v-model="searchParams.keyword"
        placeholder="搜索问题内容"
        clearable
        @clear="loadQuestions"
        style="width: 220px"
      />
      <el-select
        v-model="searchParams.needReview"
        placeholder="回答状态"
        clearable
        style="width: 120px"
      >
        <el-option label="全部" value="" />
        <el-option label="待审核" value="true" />
      </el-select>
      <el-date-picker
        v-model="searchParams.dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        value-format="YYYY-MM-DD"
        @change="loadQuestions"
        style="width: 240px"
      />
      <el-button type="primary" @click="loadQuestions" style="margin-left: 10px">查询</el-button>
      <el-button @click="resetSearch">重置</el-button>
    </div>

    <!-- 表格区域 -->
    <div class="card table-area">
      <el-table
        :data="tableData"
        v-loading="loading"
        :row-class-name="tableRowClassName"
        style="width: 100%"
      >
        <el-table-column prop="question_id" label="ID" width="80" />
        <el-table-column label="问题内容" min-width="200">
          <template #default="{ row }">
            <div class="content-wrapper">
              {{ row.content }}
              <el-tag v-if="row.pending_answers > 0" type="warning" size="small">
                待审({{ row.pending_answers }})
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="提问用户" width="120" />
        <el-table-column prop="answer_count" label="回答数" width="100" />
        <el-table-column 
          prop="time" 
          label="提问时间" 
          width="160"
          :formatter="formatTime"
        />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button
              :type="row.pending_answers > 0 ? 'primary' : 'info'"
              size="small"
              @click="handleOpenDetail(row)"
            >
              {{ row.pending_answers > 0 ? '审核' : '查看' }}
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleDelete(row.question_id)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页区域 -->
    <div class="card pagination-area">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        @current-change="handlePageChange"
        layout="total, prev, pager, next, jumper"
      />
    </div>

    <!-- 审核对话框 -->
    <el-dialog v-model="detailVisible" title="问题详情" width="70%">
      <div v-if="currentQuestion">
        <div class="question-header">
          <div class="question-content">{{ currentQuestion.content }}</div>
          <div class="question-meta">
            <span>提问用户: {{ currentQuestion.username }}</span>
            <span>提问时间: {{ formatTime(currentQuestion.time) }}</span>
          </div>
        </div>
        <el-divider />
        <div class="answers-list">
          <div v-if="currentQuestion.answers.length === 0" class="empty-answers">
            暂无回答
          </div>
          <div v-for="answer in currentQuestion.answers" :key="answer.answer_id" class="answer-item">
            <div class="answer-status">
              <el-tag :type="answer.status === 0 ? 'warning' : 'success'" size="small">
                {{ answer.status === 0 ? '待审核' : '已通过' }}
              </el-tag>
            </div>
            <div class="answer-content">{{ answer.content }}</div>
            <div class="answer-footer">
              <span>回答用户: {{ answer.username }}</span>
              <span>回答时间: {{ formatTime(answer.time) }}</span>
              <div v-if="answer.status === 0" class="review-actions">
                <el-button type="success" size="small" @click="approveAnswer(answer.answer_id)">
                  通过
                </el-button>
                <el-button type="danger" size="small" @click="rejectAnswer(answer.answer_id)">
                  拒绝
                </el-button>
              </div>
            </div>
            <el-divider />
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'
import dayjs from 'dayjs'

// 格式化时间
const formatTime = (row, column, cellValue) => {
  return dayjs(cellValue).format('YYYY-MM-DD HH:mm:ss')
}

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)
const detailVisible = ref(false)
const currentQuestion = ref(null)

const searchParams = reactive({
  keyword: '',
  needReview: '',
  dateRange: []
})

onMounted(() => {
  loadQuestions()
})

const loadQuestions = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value,
      keyword: searchParams.keyword,
      needReview: searchParams.needReview,
      startDate: searchParams.dateRange?.[0] || '',
      endDate: searchParams.dateRange?.[1] || ''
    }

    const res = await request.get('/api/manage/question', { params })
    tableData.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('获取问题列表失败')
  } finally {
    loading.value = false
  }
}

const handleOpenDetail = async (row) => {
  try {
    const res = await request.get(`/api/manage/question/${row.question_id}`)
    currentQuestion.value = res.data
    detailVisible.value = true
  } catch (error) {
    ElMessage.error('获取详情失败')
  }
}

const approveAnswer = async (answerId) => {
  try {
    await request.put(`/api/manage/question/${answerId}/approve`, { isApproved: true })
    ElMessage.success('回答已通过')
    await handleOpenDetail(currentQuestion.value)
    await loadQuestions()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const rejectAnswer = async (answerId) => {
  try {
    await request.put(`/api/manage/question/${answerId}/approve`, { isApproved: false })
    ElMessage.success('回答已拒绝')
    await handleOpenDetail(currentQuestion.value)
    await loadQuestions()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const handleDelete = async (questionId) => {
  try {
    await ElMessageBox.confirm('确定删除该问题吗？', '删除确认')
    await request.delete(`/api/manage/question/${questionId}`)
    ElMessage.success('删除成功')
    loadQuestions()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const resetSearch = () => {
  searchParams.keyword = ''
  searchParams.needReview = ''
  searchParams.dateRange = []
  currentPage.value = 1
  loadQuestions()
}

const handlePageChange = (page) => {
  currentPage.value = page
  loadQuestions()
}

const tableRowClassName = ({ row }) => {
  return row.pending_answers > 0 ? 'has-pending-answers' : ''
}
</script>

<style scoped>
.question-management {
  padding: 20px;
}

.card {
  background: #fff;
  padding: 15px;
  margin-bottom: 15px;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.1);
}

.search-area {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.content-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.has-pending-answers {
  background-color: #fff8e6;
}

.question-header {
  margin-bottom: 15px;
}

.question-content {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
}

.question-meta {
  display: flex;
  gap: 15px;
  color: #909399;
  font-size: 14px;
}

.answer-item {
  padding: 15px;
  background: #fafafa;
  border-radius: 4px;
  margin-bottom: 10px;
}

.answer-status {
  margin-bottom: 10px;
}

.answer-content {
  margin-bottom: 10px;
  line-height: 1.6;
}

.answer-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #909399;
  font-size: 14px;
}

.review-actions {
  display: flex;
  gap: 10px;
}

.empty-answers {
  text-align: center;
  color: #909399;
  padding: 20px;
}
</style>