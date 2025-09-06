<template>
  <div class="admin-management">
    <!-- 搜索区域 -->
    <div class="card" style="margin-bottom: 5px">
      <el-input 
        v-model="searchParams.username" 
        prefix-icon="User" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按账号查询"
        clearable
      ></el-input>
      <el-input 
        v-model="searchParams.name" 
        prefix-icon="User" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按姓名查询"
        clearable
      ></el-input>
      <el-select 
        v-model="searchParams.is_super_admin" 
        style="width: 240px; margin-right: 10px" 
        placeholder="按管理员类型筛选"
        clearable
      >
        <el-option label="普通管理员" :value="0"></el-option>
        <el-option label="超级管理员" :value="1"></el-option>
      </el-select>
      <el-button type="primary" plain @click="loadAdmins">查询</el-button>
      <el-button type="info" plain @click="resetSearch">重置</el-button>
      <el-button type="success" plain @click="handleAdd">新增管理员</el-button>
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
        <el-table-column prop="admin_id" label="ID" width="80" />
        <el-table-column prop="username" label="账号" width="150" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column label="头像" width="120">
          <template #default="scope">
            <el-avatar :size="50" :src="getFullUrl(scope.row.avatar)" />
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="email" label="邮箱" width="200" />
        <el-table-column label="管理员类型" width="150">
          <template #default="scope">
            <el-tag :type="scope.row.is_super_admin ? 'danger' : ''">
              {{ scope.row.is_super_admin ? '超级管理员' : '普通管理员' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button 
              type="primary" 
              :disabled="scope.row.is_super_admin"
              size="small" 
              @click="handleEdit(scope.row)"
            >编辑</el-button>
            <el-button 
              type="danger" 
              size="small" 
              @click="handleDelete(scope.row.admin_id)"
              :disabled="scope.row.is_super_admin"
              :loading="deletingId === scope.row.admin_id"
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

    <!-- 新增/编辑对话框 -->
    <el-dialog 
      :title="dialogTitle" 
      v-model="dialogVisible" 
      width="600px"
      @closed="resetForm"
    >
      <el-form 
        ref="formRef" 
        :model="formData" 
        :rules="formRules" 
        label-width="100px"
      >
        <el-form-item label="账号" prop="username">
          <el-input v-model="formData.username" placeholder="请输入管理员账号" />
        </el-form-item>
        <el-form-item label="密码" prop="password" :rules="formData.admin_id ? [] : formRules.password">
          <el-input 
            v-model="formData.password" 
            type="password" 
            placeholder="请输入密码" 
            show-password
          />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="formData.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="formData.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="formData.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="管理员类型" prop="is_super_admin">
          <el-radio-group v-model="formData.is_super_admin">
            <el-radio :label="1">超级管理员</el-radio>
            <el-radio :label="0">普通管理员</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="头像">
          <el-upload
            class="avatar-uploader"
            :action="uploadActionUrl"
            :show-file-list="false"
            :on-success="handleAvatarSuccess"
            :before-upload="beforeAvatarUpload"
          >
            <img v-if="formData.avatar" :src="getFullUrl(formData.avatar)" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { getFullUrl } from '@/utils/url'

// 数据状态
const loading = ref(false)
const batchDeleting = ref(false)
const deletingId = ref(null)
const submitting = ref(false)
const currentPage = ref(1)
const pageSize = ref(5)
const total = ref(0)
const dialogVisible = ref(false)
const formRef = ref(null)

const tableData = ref([])
const selectedIds = ref([])

const searchParams = reactive({
  username: '',
  name: '',
  is_super_admin: null
})

const formData = reactive({
  admin_id: null,
  username: '',
  password: '',
  name: '',
  phone: '',
  email: '',
  is_super_admin: 0,
  avatar: ''
})

// 表单验证规则
const formRules = {
  username: [
    { required: true, message: '请输入账号', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在3到20个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 4, max: 20, message: '长度在6到20个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' }
  ],
  phone: [
    { pattern: /^\d{11}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ],
  email: [
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
}

// 计算属性
const dialogTitle = computed(() => {
  return formData.admin_id ? '编辑管理员' : '新增管理员'
})

const uploadActionUrl = computed(() => {
  return `${import.meta.env.VITE_API_BASE_URL}/api/manage/admin/upload`
})

// 方法
const loadAdmins = async () => {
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

    const res = await request.get('/api/manage/admin/list', { params })
    
    if (res.code === 200) {
      tableData.value = res.data.list
      total.value = res.data.total
    } else {
      ElMessage.error(res.msg || '获取管理员列表失败')
    }
  } catch (error) {
    console.error('获取管理员列表出错:', error)
    ElMessage.error('获取管理员列表失败')
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  currentPage.value = page
  loadAdmins()
}

const resetSearch = () => {
  currentPage.value = 1
  searchParams.username = ''
  searchParams.name = ''
  searchParams.is_super_admin = null
  loadAdmins()
}

const handleSelectionChange = (rows) => {
  selectedIds.value = rows.map(row => row.admin_id)
}

const handleAdd = () => {
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(formData, {
    admin_id: row.admin_id,
    username: row.username,
    password: '',
    name: row.name,
    phone: row.phone,
    email: row.email,
    is_super_admin: row.is_super_admin,
    avatar: row.avatar
  })
  dialogVisible.value = true
}

const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该管理员吗？此操作不可恢复！', '删除确认', {
      type: 'warning',
      confirmButtonText: '确定删除',
      cancelButtonText: '取消'
    })
    
    deletingId.value = id
    const res = await request.delete(`/api/manage/admin/delete/${id}`)
    
    if (res.code === 200) {
      ElMessage.success('删除成功')
      // 如果当前页只剩这一条数据且不是第一页，则返回上一页
      if (tableData.value.length === 1 && currentPage.value > 1) {
        currentPage.value -= 1
      }
      loadAdmins()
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

const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) return
  
  try {
    await ElMessageBox.confirm(
      `确定删除选中的 ${selectedIds.value.length} 条管理员吗？删除后数据将无法恢复！`,
      '批量删除确认',
      {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消'
      }
    )
    
    batchDeleting.value = true
    const res = await request.delete('/api/manage/admin/batchDelete', { 
      data: { ids: selectedIds.value } 
    })
    
    if (res.code === 200) {
      ElMessage.success(`成功删除 ${selectedIds.value.length} 条管理员`)
      selectedIds.value = []
      // 如果删除后当前页没有数据且不是第一页，则返回上一页
      if (tableData.value.length === selectedIds.value.length && currentPage.value > 1) {
        currentPage.value -= 1
      }
      loadAdmins()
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

const handleAvatarSuccess = (response) => {
  if (response.code === 200) {
    formData.avatar = response.data.url
  } else {
    ElMessage.error(response.msg || '上传失败')
  }
}

const beforeAvatarUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过5MB!')
    return false
  }
  return true
}

const resetForm = () => {
  formRef.value?.resetFields()
  Object.assign(formData, {
    admin_id: null,
    username: '',
    password: '',
    name: '',
    phone: '',
    email: '',
    is_super_admin: 0,
    avatar: ''
  })
}

const submitForm = async () => {
  try {
    await formRef.value.validate()
    
    submitting.value = true
    const data = { ...formData }
    
    // 如果是编辑且未修改密码，则不传密码字段
    if (data.admin_id && !data.password) {
      delete data.password
    }
    
    let res
    if (data.admin_id) {
      res = await request.put(`/api/manage/admin/update/${data.admin_id}`, data)
    } else {
      res = await request.post('/api/manage/admin/add', data)
    }
    
    if (res.code === 200) {
      ElMessage.success(data.admin_id ? '修改成功' : '新增成功')
      dialogVisible.value = false
      loadAdmins()
    } else {
      ElMessage.error(res.msg || (data.admin_id ? '修改失败' : '新增失败'))
    }
  } catch (error) {
    console.error('提交表单出错:', error)
  } finally {
    submitting.value = false
  }
}

// 初始化加载
loadAdmins()
</script>

<style lang="scss" scoped>
.admin-management {
  padding: 20px;
  
  .card {
    background-color: #fff;
    border-radius: 4px;
    padding: 15px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
    margin-bottom: 10px;
  }
  
  .avatar-uploader {
    :deep(.el-upload) {
      border: 1px dashed var(--el-border-color);
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: var(--el-transition-duration-fast);
      
      &:hover {
        border-color: var(--el-color-primary);
      }
    }
  }
  
  .avatar {
    width: 120px;
    height: 120px;
    display: block;
    object-fit: cover;
  }
  
  :deep(.avatar-uploader-icon) {
    font-size: 28px;
    color: #8c939d;
    width: 120px;
    height: 120px;
    text-align: center;
    line-height: 120px;
  }
}
</style>