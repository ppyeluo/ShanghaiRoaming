<template>
    <div class="comment-management">
      <!-- 搜索区域 -->
      <div class="card" style="margin-bottom: 5px">
        <el-input 
          v-model="searchParams.username" 
          prefix-icon="User" 
          style="width: 240px; margin-right: 10px" 
          placeholder="按用户名查询"
          clearable
          @clear="handleSearchClear('username')"
        ></el-input>
        <el-input 
          v-model="searchParams.sight_name" 
          prefix-icon="Location" 
          style="width: 240px; margin-right: 10px" 
          placeholder="按景区名称查询"
          clearable
          @clear="handleSearchClear('sight_name')"
        ></el-input>
        <el-select 
          v-model="searchParams.score" 
          style="width: 240px; margin-right: 10px" 
          placeholder="按评分筛选"
          clearable
          @clear="handleSearchClear('score')"
        >
          <el-option label="1星" :value="1"></el-option>
          <el-option label="2星" :value="2"></el-option>
          <el-option label="3星" :value="3"></el-option>
          <el-option label="4星" :value="4"></el-option>
          <el-option label="5星" :value="5"></el-option>
        </el-select>
        <el-button type="primary" plain @click="loadComments">查询</el-button>
        <el-button type="info" plain @click="resetSearch">重置</el-button>
      </div>
  
      <!-- 操作按钮区域 -->
      <div class="card" style="margin-bottom: 5px">
        <el-button 
          type="danger" 
          plain 
          @click="handleBatchDelete" 
          :disabled="selectedIds.length === 0"
          :loading="batchDeleting"
        >
          批量删除 ({{ selectedIds.length }})
        </el-button>
      </div>
  
      <!-- 表格区域 -->
      <div class="card" style="margin-bottom: 5px">
        <el-table 
          stripe 
          :data="tableData" 
          @selection-change="handleSelectionChange"
          v-loading="loading"
          style="width: 100%"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column prop="comment_id" label="ID" width="90" fixed="left" />
          <el-table-column prop="username" label="用户" width="150" fixed="left">
            <template #default="scope">
              <div style="display: flex; align-items: center; gap: 8px">
                <el-avatar :size="36" :src="getFullUrl(scope.row.user_image)" />
                <span>{{ scope.row.username }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="sight_name" label="景区" width="150" />
          <el-table-column prop="content" label="评论内容" min-width="280">
            <template #default="scope">
              <div class="comment-content">{{ scope.row.content }}</div>
              <div class="comment-images" v-if="scope.row.photos && scope.row.photos.length > 0">
                <el-image 
                  v-for="(photo, index) in scope.row.photos" 
                  :key="index"
                  style="width: 60px; height: 60px; margin-right: 5px; border-radius: 5px" 
                  :src="getFullUrl(photo.src)" 
                  :preview-src-list="scope.row.photos.map(p => getFullUrl(p.src))" 
                  preview-teleported
                  hide-on-click-modal
                  fit="cover"
                />
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="score" label="评分" width="80"></el-table-column>
          <el-table-column prop="time" label="评论时间" width="160"></el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="scope">
              <el-button 
                type="danger" 
                size="small" 
                @click="handleDelete(scope.row.comment_id)"
                :loading="deletingId === scope.row.comment_id"
              >删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
  
      <!-- 分页区域 -->
      <div class="card" v-if="total > 0">
        <el-pagination 
          @current-change="handlePageChange" 
          background 
          layout="total, prev, pager, next, jumper" 
          :page-size="pageSize" 
          v-model:current-page="currentPage" 
          :total="total" 
        />
      </div>
    </div>
  </template>
  
  <script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import request from '@/utils/request'
  import { getFullUrl } from '@/utils/url'
  
  // 数据状态
  const loading = ref(false)
  const batchDeleting = ref(false)
  const deletingId = ref(null)
  const currentPage = ref(1)
  const pageSize = ref(5)
  const total = ref(0)
  const selectedIds = ref([])
  
  const tableData = ref([])
  
  const searchParams = reactive({
    username: '',
    sight_name: '',
    score: null
  })
  
  // 加载评论列表
  const loadComments = async () => {
    loading.value = true
    try {
      const params = {
        page: currentPage.value,
        pageSize: pageSize.value,
        ...searchParams
      }
  
      // 清除空参数
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null) {
          delete params[key]
        }
      })
  
      const res = await request.get('/api/manage/comment/list', { params })
      
      if (res.code === 200) {
        tableData.value = res.data.list.map(item => ({
          ...item,
          // 确保photos始终是数组
          photos: item.photos || []
        }))
        total.value = res.data.total
      } else {
        ElMessage.error(res.msg || '获取评论列表失败')
      }
    } catch (error) {
      console.error('获取评论列表出错:', error)
      ElMessage.error('获取评论列表失败')
    } finally {
      loading.value = false
    }
  }
  
  // 分页变化
  const handlePageChange = (page) => {
    currentPage.value = page
    loadComments()
  }
  
  // 重置搜索条件
  const resetSearch = () => {
    currentPage.value = 1
    searchParams.username = ''
    searchParams.sight_name = ''
    searchParams.score = null
    loadComments()
  }
  
  // 清空单个搜索条件
  const handleSearchClear = (field) => {
    searchParams[field] = field === 'score' ? null : ''
    currentPage.value = 1
    loadComments()
  }
  
  // 处理选择变化
  const handleSelectionChange = (rows) => {
    selectedIds.value = rows.map(row => row.comment_id)
  }
  
  // 删除单条评论
  const handleDelete = async (id) => {
    try {
      await ElMessageBox.confirm('确定删除该评论吗？删除后数据将无法恢复！', '删除确认', {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消'
      })
      
      deletingId.value = id
      const res = await request.delete(`/api/manage/comment/delete/${id}`)
      
      if (res.code === 200) {
        ElMessage.success('删除成功')
        // 如果当前页只剩这一条数据且不是第一页，则返回上一页
        if (tableData.value.length === 1 && currentPage.value > 1) {
          currentPage.value -= 1
        }
        loadComments()
      } else {
        ElMessage.error(res.msg || '删除失败')
      }
    } catch (error) {
      if (error !== 'cancel') {
        ElMessage.error('删除失败')
      }
    } finally {
      deletingId.value = null
    }
  }
  
  // 批量删除评论
  const handleBatchDelete = async () => {
    if (selectedIds.value.length === 0) return
    
    try {
      await ElMessageBox.confirm(
        `确定删除选中的 ${selectedIds.value.length} 条评论吗？删除后数据将无法恢复！`,
        '批量删除确认',
        {
          type: 'warning',
          confirmButtonText: '确定删除',
          cancelButtonText: '取消'
        }
      )
      
      batchDeleting.value = true
      const res = await request.delete('/api/manage/comment/batchDelete', { 
        data: { ids: selectedIds.value } 
      })
      
      if (res.code === 200) {
        ElMessage.success(`成功删除 ${selectedIds.value.length} 条评论`)
        selectedIds.value = []
        // 如果删除后当前页没有数据且不是第一页，则返回上一页
        if (tableData.value.length === selectedIds.value.length && currentPage.value > 1) {
          currentPage.value -= 1
        }
        loadComments()
      } else {
        ElMessage.error(res.msg || '批量删除失败')
      }
    } catch (error) {
      if (error !== 'cancel') {
        ElMessage.error('批量删除失败')
      }
    } finally {
      batchDeleting.value = false
    }
  }
  // 初始化加载
  onMounted(() => {
    loadComments()
  })
  </script>
  
  <style lang="scss" scoped>
  .comment-management {
    padding: 20px;
    
    .card {
      background-color: #fff;
      border-radius: 4px;
      padding: 15px;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
      margin-bottom: 10px;
    }
    
    .comment-content {
      white-space: pre-wrap;
      word-break: break-word;
      line-height: 1.6;
    }
    
    .comment-images {
      margin-top: 10px;
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    
    :deep(.el-table) {
      .el-table__fixed-right {
        height: 100% !important;
      }
    }
  }
  </style>