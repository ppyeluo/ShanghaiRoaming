<template>
  <div class="user-management">
    <!-- 搜索区域 -->
    <div class="card" style="margin-bottom: 5px">
      <el-input 
        v-model="searchParams.username" 
        prefix-icon="User" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按用户名查询"
        clearable
      ></el-input>
      <el-input 
        v-model="searchParams.phone" 
        prefix-icon="Phone" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按手机号查询"
        clearable
      ></el-input>
      <el-input 
        v-model="searchParams.email" 
        prefix-icon="Message" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按邮箱查询"
        clearable
      ></el-input>
      <el-select 
        v-model="searchParams.vip" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按VIP状态筛选"
        clearable
      >
        <el-option label="普通用户" :value="0"></el-option>
        <el-option label="VIP用户" :value="1"></el-option>
      </el-select>
      <el-button type="primary" plain @click="loadUsers">查询</el-button>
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
        <el-table-column prop="user_id" label="用户ID" width="100" />
        <el-table-column label="用户头像" width="120">
          <template #default="scope">
            <el-avatar :size="50" :src="getFullUrl(scope.row.user_image)" />
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="email" label="邮箱" width="200" />
        <el-table-column label="VIP状态" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.vip ? 'success' : ''">
              {{ scope.row.vip ? 'VIP用户' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="scope">
            <el-button 
              type="danger" 
              size="small" 
              @click="handleDelete(scope.row.user_id)"
              :loading="deletingId === scope.row.user_id"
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
import { ref, reactive } from 'vue'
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
  phone: '',
  email: '',
  vip: null
})

// 加载用户列表
const loadUsers = async () => {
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

    const res = await request.get('/api/manage/user/list', { params })
    
    if (res.code === 200) {
      tableData.value = res.data.list
      total.value = res.data.total
    } else {
      ElMessage.error(res.msg || '获取用户列表失败')
    }
  } catch (error) {
    console.error('获取用户列表出错:', error)
    ElMessage.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

// 分页变化
const handlePageChange = (page) => {
  currentPage.value = page
  loadUsers()
}

// 重置搜索条件
const resetSearch = () => {
  currentPage.value = 1
  searchParams.username = ''
  searchParams.phone = ''
  searchParams.email = ''
  searchParams.vip = null
  loadUsers()
}

// 处理选择变化
const handleSelectionChange = (rows) => {
  selectedIds.value = rows.map(row => row.user_id)
}

// 删除用户
const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该用户吗？此操作不可恢复！', '删除确认', {
      type: 'warning',
      confirmButtonText: '确定删除',
      cancelButtonText: '取消'
    })
    
    deletingId.value = id
    const res = await request.delete(`/api/manage/user/delete/${id}`)
    
    if (res.code === 200) {
      ElMessage.success('删除成功')
      // 如果当前页只剩这一条数据且不是第一页，则返回上一页
      if (tableData.value.length === 1 && currentPage.value > 1) {
        currentPage.value -= 1
      }
      loadUsers()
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

// 批量删除用户
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) return
  
  try {
    await ElMessageBox.confirm(
      `确定删除选中的 ${selectedIds.value.length} 个用户吗？删除后数据将无法恢复！`,
      '批量删除确认',
      {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消'
      }
    )
    
    batchDeleting.value = true
    const res = await request.delete('/api/manage/user/batchDelete', { 
      data: { ids: selectedIds.value } 
    })
    
    if (res.code === 200) {
      ElMessage.success(`成功删除 ${selectedIds.value.length} 个用户`)
      selectedIds.value = []
      // 如果删除后当前页没有数据且不是第一页，则返回上一页
      if (tableData.value.length === selectedIds.value.length && currentPage.value > 1) {
        currentPage.value -= 1
      }
      loadUsers()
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
loadUsers()
</script>

<style lang="scss" scoped>
.user-management {
  padding: 20px;
  
  .card {
    background-color: #fff;
    border-radius: 4px;
    padding: 15px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
    margin-bottom: 10px;
  }
  
  :deep(.el-table) {
    .el-table__fixed-right {
      height: 100% !important;
    }
  }
}
</style>