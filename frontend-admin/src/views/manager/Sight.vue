<template>
  <div class="sight-management">
    <!-- 搜索区域 -->
    <div class="card" style="margin-bottom: 5px">
      <el-input 
        v-model="data.sightName" 
        prefix-icon="Search" 
        style="width: 240px; margin-right: 10px" 
        placeholder="请输入景区名称查询"
      ></el-input>
      <el-select 
        v-model="data.regionId" 
        style="width: 240px; margin-right: 10px" 
        placeholder="请选择所在区域"
        clearable
      >
        <el-option 
          v-for="region in data.regionOptions" 
          :key="region.region_id" 
          :label="region.region_name" 
          :value="region.region_id"
        ></el-option>
      </el-select>
      <el-select 
        v-model="data.classificationId" 
        style="width: 240px; margin-right: 10px" 
        placeholder="请选择景区分类"
        clearable
      >
        <el-option 
          v-for="classification in data.classificationOptions" 
          :key="classification.classification_id" 
          :label="classification.classification_name" 
          :value="classification.classification_id"
        ></el-option>
      </el-select>
      <el-button type="primary" plain @click="load">查询</el-button>
      <el-button type="warning" plain style="margin: 0 10px" @click="reset">重置</el-button>
      <el-button type="success" plain @click="handleAdd">新增景区</el-button>
    </div>

    <!-- 操作按钮区域 -->
    <div class="card" style="margin-bottom: 5px">
      <el-button type="danger" plain @click="delBatch">批量删除</el-button>
    </div>

    <!-- 表格区域 -->
    <div class="card" style="margin-bottom: 5px">
      <el-table 
        stripe 
        :data="data.tableData" 
        @selection-change="handleSelectionChange"
        v-loading="data.loading"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="sight_id" label="景区ID" width="100"></el-table-column>
        <el-table-column prop="cover_image" label="封面图" width="120">
          <template #default="scope">
            <el-image 
              style="width: 100px; height: 60px; border-radius: 5px" 
              :src="getFullUrl(scope.row.cover_image)" 
              :preview-src-list="[getFullUrl(scope.row.cover_image)]" 
              preview-teleported
              hide-on-click-modal
            >
              <template #error>
                <div class="image-error">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="景区名称"></el-table-column>
        <el-table-column prop="level" label="景区等级" width="100">
          <template #default="scope">
            <el-tag v-if="scope.row.level" type="success">{{ scope.row.level }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="region_name" label="所在区域" width="120"></el-table-column>
        <el-table-column prop="price" label="门票价格" width="120">
          <template #default="scope">
            <span v-if="scope.row.price_type === 1">免费预约</span>
            <span v-else-if="scope.row.price_type === 2 && scope.row.price">门票: ¥{{ scope.row.price }}</span>
            <span v-else-if="scope.row.price_type === 3">门市价: ¥{{ scope.row.price }}</span>
            <span v-else-if="scope.row.price_type === 4">免费</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="comment_score" label="评分" width="100"></el-table-column>
        <el-table-column prop="heat" label="热度" width="120">
          <template #default="scope">
            <el-progress :percentage="scope.row.heat * 10" :color="getHeatColor(scope.row.heat)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button type="primary" size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button 
              type="danger" 
              size="small" 
              @click="del(scope.row.sight_id)"
            >删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页区域 -->
    <div class="card" v-if="data.total">
      <el-pagination 
        @current-change="handlePageChange" 
        background 
        layout="total, prev, pager, next" 
        :page-size="data.pageSize" 
        v-model:current-page="data.pageNum" 
        :total="data.total" 
      />
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog 
      :title="data.form.sight_id ? '编辑景区' : '新增景区'" 
      v-model="data.formVisible" 
      width="50%" 
      destroy-on-close
    >
      <el-form 
        ref="formRef" 
        :model="data.form" 
        label-width="100px" 
        style="padding: 20px"
        :rules="rules"
      >
        <el-form-item label="景区名称" prop="name">
          <el-input v-model="data.form.name" placeholder="请输入景区名称"></el-input>
        </el-form-item>
        <el-form-item label="景区等级" prop="level">
          <el-select v-model="data.form.level" placeholder="请选择景区等级">
            <el-option label="5A" value="5A"></el-option>
            <el-option label="4A" value="4A"></el-option>
            <el-option label="3A" value="3A"></el-option>
            <el-option label="2A" value="2A"></el-option>
            <el-option label="A" value="A"></el-option>
            <el-option label="无评级" value=""></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="所在区域" prop="region_id">
          <el-select v-model="data.form.region_id" placeholder="请选择所在区域">
            <el-option 
              v-for="region in data.regionOptions" 
              :key="region.region_id" 
              :label="region.region_name" 
              :value="region.region_id"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="景区分类" prop="classifications">
          <el-select 
            v-model="data.form.classifications" 
            multiple 
            placeholder="请选择景区分类"
            style="width: 100%"
          >
            <el-option 
              v-for="classification in data.classificationOptions" 
              :key="classification.classification_id" 
              :label="classification.classification_name" 
              :value="classification.classification_id"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="门票类型" prop="price_type">
          <el-radio-group v-model="data.form.price_type">
            <el-radio-button :label="1">免费预约</el-radio-button>
            <el-radio-button :label="2">门票</el-radio-button>
            <el-radio-button :label="3">门市价</el-radio-button>
            <el-radio-button :label="4">免费</el-radio-button>
            <el-radio-button :label="5">无</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="门票价格" prop="price" v-if="[2, 3].includes(data.form.price_type)">
          <el-input-number 
            v-model="data.form.price" 
            :min="0" 
            :precision="2" 
            controls-position="right"
          ></el-input-number>
          <span style="margin-left: 10px">元</span>
        </el-form-item>
        <el-form-item label="封面图片" prop="cover_image">
          <el-upload
            class="avatar-uploader"
            :action="uploadActionUrl"
            :show-file-list="false"
            :on-success="handleCoverImageSuccess"
            :before-upload="beforeImageUpload"
          >
            <img v-if="data.form.cover_image" :src="getFullUrl(data.form.cover_image)" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="开放时间" prop="opentime_simple">
          <el-input v-model="data.form.opentime_simple" placeholder="例如：08:30-17:00"></el-input>
        </el-form-item>
        <el-form-item label="详细开放时间" prop="opentime_detail">
          <el-input 
            v-model="data.form.opentime_detail" 
            type="textarea" 
            :rows="3" 
            placeholder="请输入详细开放时间"
          ></el-input>
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="data.form.phone" placeholder="请输入景区联系电话"></el-input>
        </el-form-item>
        <el-form-item label="景区地址" prop="address">
          <el-input v-model="data.form.address" placeholder="请输入景区详细地址"></el-input>
        </el-form-item>
        <el-form-item label="景区简介" prop="intro">
          <el-input 
            v-model="data.form.intro" 
            type="textarea" 
            :rows="4" 
            placeholder="请输入景区简介"
          ></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="data.formVisible = false">取 消</el-button>
          <el-button type="primary" @click="submitForm">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Picture } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { getFullUrl } from '@/utils/url'

// 表单引用
const formRef = ref(null)
// 图片上传地址
const uploadActionUrl = ref(`${import.meta.env.VITE_API_BASE_URL}/api/manage/sight/upload`)
// 数据定义
const data = reactive({
  tableData: [],
  pageNum: 1,
  pageSize: 5,
  total: 0,
  loading: false,
  formVisible: false,
  sightName: '',
  regionId: null,
  classificationId: null,
  ids: [],
  form: {
    sight_id: null,
    name: '',
    level: '',
    region_id: null,
    classifications: [],
    price_type: 5,
    price: null,
    cover_image: '',
    opentime_simple: '',
    opentime_detail: '',
    phone: '',
    address: '',
    intro: ''
  },
  regionOptions: [],
  classificationOptions: []
})

// 表单验证规则
const rules = {
  name: [{ required: true, message: '请输入景区名称', trigger: 'blur' }],
  region_id: [{ required: true, message: '请选择所在区域', trigger: 'change' }],
  classifications: [{ required: true, message: '请选择景区分类', trigger: 'change' }],
  cover_image: [{ required: true, message: '请上传封面图片', trigger: 'change' }]
}

// 加载景区列表
const load = async () => {
  data.loading = true
  try {
    const params = {
      page: data.pageNum,
      pageSize: data.pageSize,
      name: data.sightName || undefined,
      region_id: data.regionId || undefined,
      classification_id: data.classificationId || undefined
    }

    const res = await request.get('/api/manage/sight/list', { params })
    if (res.code === 200) {
      data.tableData = res.data.list
      data.total = res.data.total
    } else {
      ElMessage.error(res.msg || '获取景区列表失败')
    }
  } catch (error) {
    console.error('获取景区列表出错:', error)
    ElMessage.error('获取景区列表失败')
  } finally {
    data.loading = false
  }
}

// 加载区域选项
const loadRegions = async () => {
  try {
    const res = await request.get('/api/manage/sight/regions')
    if (res.code === 200) {
      data.regionOptions = res.data
    } else {
      ElMessage.error(res.msg || '获取区域列表失败')
    }
  } catch (error) {
    console.error('获取区域列表出错:', error)
    ElMessage.error('获取区域列表失败')
  }
}

// 加载分类选项
const loadClassifications = async () => {
  try {
    const res = await request.get('/api/manage/sight/classifications')
    if (res.code === 200) {
      data.classificationOptions = res.data
    } else {
      ElMessage.error(res.msg || '获取分类列表失败')
    }
  } catch (error) {
    console.error('获取分类列表出错:', error)
    ElMessage.error('获取分类列表失败')
  }
}

// 分页变化
const handlePageChange = (page) => {
  data.pageNum = page
  load()
}

// 重置搜索条件
const reset = () => {
  data.sightName = ''
  data.regionId = null
  data.classificationId = null
  data.pageNum = 1
  load()
}

// 处理选择变化
const handleSelectionChange = (rows) => {
  data.ids = rows.map(v => v.sight_id)
}

// 新增景区
const handleAdd = () => {
  data.form = {
    sight_id: null,
    name: '',
    level: '',
    region_id: null,
    classifications: [],
    price_type: 5,
    price: null,
    cover_image: '',
    opentime_simple: '',
    opentime_detail: '',
    phone: '',
    address: '',
    intro: ''
  }
  data.formVisible = true
}

// 编辑景区
const handleEdit = async (row) => {
  try {
    const res = await request.get(`/api/manage/sight/detail/${row.sight_id}`)
    if (res.code === 200) {
      data.form = {
        sight_id: res.data.sight_id,
        name: res.data.name,
        level: res.data.level,
        region_id: res.data.region_id,
        classifications: res.data.classification_ids,
        price_type: res.data.price_type,
        price: res.data.price,
        cover_image: res.data.cover_image,
        opentime_simple: res.data.opentime_simple,
        opentime_detail: res.data.opentime_detail,
        phone: res.data.phone,
        address: res.data.address,
        intro: res.data.intro?.map(item => item.text).join('\n') || '',
      }
      data.formVisible = true
    } else {
      ElMessage.error(res.msg || '获取景区详情失败')
    }
  } catch (error) {
    console.error('获取景区详情出错:', error)
    ElMessage.error('获取景区详情失败')
  }
}

// 封面图片上传成功
const handleCoverImageSuccess = (response) => {
  if (response.code === 200) {
    data.form.cover_image = response.data.url
  } else {
    ElMessage.error(response.msg || '上传失败')
  }
}

// 图片上传前校验
const beforeImageUpload = (file) => {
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

// 提交表单
const submitForm = async () => {
  try {
    await formRef.value.validate()
    
    const formData = {
      ...data.form,
      intro: data.form.intro
    }
    let res
    if (formData.sight_id) {
      res = await request.put(`/api/manage/sight/update/${formData.sight_id}`, formData)
    } else {
      res = await request.post('/api/manage/sight/add', formData)
    }

    if (res.code === 200) {
      ElMessage.success(formData.sight_id ? '修改成功' : '新增成功')
      data.formVisible = false
      load()
    } else {
      ElMessage.error(res.msg || (formData.sight_id ? '修改失败' : '新增失败'))
    }
  } catch (error) {
    console.error('提交表单出错:', error)
    if (error !== 'validate') {
      ElMessage.error('提交失败')
    }
  }
}

// 删除景区
const del = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该景区吗？删除后数据将无法恢复！', '删除确认', {
      type: 'warning'
    })
    
    const res = await request.delete(`/api/manage/sight/delete/${id}`)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      load()
    } else {
      ElMessage.error(res.msg || '删除失败')
    }
  } catch (error) {
    console.error('删除景区出错:', error)
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 批量删除
const delBatch = async () => {
  if (data.ids.length === 0) {
    ElMessage.warning('请选择要删除的景区')
    return
  }
  
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${data.ids.length} 个景区吗？删除后数据将无法恢复！`, '批量删除确认', {
      type: 'warning'
    })
    
    const res = await request.delete('/api/manage/sight/batchDelete', { data: { ids: data.ids } })
    if (res.code === 200) {
      ElMessage.success(`成功删除 ${data.ids.length} 个景区`)
      load()
    } else {
      ElMessage.error(res.msg || '批量删除失败')
    }
  } catch (error) {
    console.error('批量删除景区出错:', error)
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  }
}

// 获取热度颜色
const getHeatColor = (heat) => {
  if (heat >= 8) return '#f56c6c'
  if (heat >= 6) return '#e6a23c'
  if (heat >= 4) return '#67c23a'
  return '#909399'
}

// 初始化加载
onMounted(() => {
  load()
  loadRegions()
  loadClassifications()
})
</script>

<style lang="scss" scoped>
.sight-management {
  padding: 20px;
  
  .card {
    background-color: #fff;
    border-radius: 4px;
    padding: 15px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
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
    width: 178px;
    height: 100px;
    display: block;
    object-fit: cover;
  }
  
  .avatar-uploader-icon {
    font-size: 28px;
    color: #8c939d;
    width: 178px;
    height: 100px;
    text-align: center;
    line-height: 100px;
  }
  
  .image-error {
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    background-color: #f5f7fa;
    color: #909399;
    
    .el-icon {
      font-size: 24px;
    }
  }
}
</style>