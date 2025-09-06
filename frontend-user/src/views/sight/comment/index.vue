<script setup lang="ts">
import type { comment } from '@/api/comment/type'
import type { sightInfo } from '@/api/sight/type'
import { apiSubmitComment, checkCommentLike, getComments, toggleCommentLike } from '@/api/comment'
import Pagination from '@/components/pagination/index.vue'
import { useUserStore } from '@/stores/user'
import { GET_TOKEN } from '@/utils/token'
import { getFullUrl } from '@/utils/url'
import { Notyf } from 'notyf'
import Viewer from 'viewerjs'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import 'viewerjs/dist/viewer.css'
import 'notyf/notyf.min.css'
// 定义 props 类型
const props = defineProps<{
  sight: sightInfo | null
}>()
const notyf = new Notyf({
  duration: 3000,
  position: { x: 'right', y: 'top' },
  types: [
    { type: 'success', dismissible: true, background: '#4caf50' },
    { type: 'error', dismissible: true, background: '#f44336' },
  ],
})
const route = useRoute()
const userStore = useUserStore()
const commentList = ref<comment[]>([])
const currentPage = ref(1)
const pageSize = ref(5)
const totalPages = ref(0)
const totalComments = ref(0)
const showModal = ref(false)
const isLoading = ref(false)

// 表单数据
const newComment = ref({
  content: '',
  score: 0,
  photos: [] as File[],
})

// 表单验证状态
const formErrors = ref({
  content: '',
  score: '',
  photos: '',
})

// 添加标题元素的引用
const commentTitleRef = ref<HTMLElement | null>(null)
// 存储所有Viewer实例
const viewerInstances = ref<Viewer[]>([])
// 预览图片URL
const previewUrls = ref<string[]>([])

onMounted(async () => {
  await fetchSightData()
})

// 初始化图片查看器
function initImageViewer() {
  destroyViewers()
  nextTick(() => {
    document.querySelectorAll('.comment-photos').forEach((container) => {
      const viewer = new Viewer(container as HTMLElement, {
        toolbar: {
          zoomIn: 1,
          zoomOut: 1,
          oneToOne: 1,
          reset: 1,
          prev: 1,
          play: 0,
          next: 1,
          rotateLeft: 1,
          rotateRight: 1,
          flipHorizontal: 1,
          flipVertical: 1,
        },
        url: 'src',
        navbar: false,
        title: false,
      })
      viewerInstances.value.push(viewer)
    })
  })
}

// 销毁所有Viewer实例
function destroyViewers() {
  viewerInstances.value.forEach(viewer => viewer.destroy())
  viewerInstances.value = []
}

onUnmounted(() => {
  destroyViewers()
  // 清除预览URL避免内存泄漏
  previewUrls.value.forEach(url => URL.revokeObjectURL(url))
})

watch(commentList, initImageViewer, { deep: true })

// 修改获取评论的方法
async function fetchSightData() {
  try {
    const res = await getComments(
      Number(Array.isArray(route.params.sight_id)
        ? route.params.sight_id[0]
        : route.params.sight_id),
      currentPage.value,
      pageSize.value,
    )

    // 并行获取每条评论的点赞状态
    commentList.value = await Promise.all(
      res.data.comments.map(async (comment: comment) => ({
        ...comment,
        isLiked: await checkLikeStatus(comment.comment_id), // 预先获取状态
      })),
    )

    totalPages.value = res.data.pagination.totalPages
    totalComments.value = res.data.pagination.totalComments
  }
  catch (error) {
    console.error('获取评论失败:', error)
  }
}

async function changePage(newPage: number) {
  currentPage.value = newPage
  await fetchSightData()
  await nextTick()
  commentTitleRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// 图片上传处理
function handleFileUpload(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files?.length)
    return

  // 清空之前的错误
  formErrors.value.photos = ''

  // 验证图片数量和大小
  const files = Array.from(target.files)
  if (newComment.value.photos.length + files.length > 10) {
    formErrors.value.photos = '最多只能上传10张图片'
    return
  }

  for (const file of files) {
    if (file.size > 10 * 1024 * 1024) {
      formErrors.value.photos = '单张图片大小不能超过10MB'
      continue
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      formErrors.value.photos = '只支持JPEG和PNG格式'
      continue
    }

    newComment.value.photos.push(file)
    previewUrls.value.push(URL.createObjectURL(file))
  }

  // 重置文件输入，允许重复选择相同文件
  target.value = ''
}

function removePhoto(index: number) {
  URL.revokeObjectURL(previewUrls.value[index])
  newComment.value.photos.splice(index, 1)
  previewUrls.value.splice(index, 1)
}

// 表单验证
function validateForm() {
  let isValid = true
  formErrors.value = { content: '', score: '', photos: '' }

  if (!newComment.value.content.trim()) {
    formErrors.value.content = '请输入点评内容'
    isValid = false
  }
  else if (newComment.value.content.trim().length < 1) {
    formErrors.value.content = '点评内容至少需要1个字符'
    isValid = false
  }

  if (newComment.value.score === 0) {
    formErrors.value.score = '请选择评分'
    isValid = false
  }

  return isValid
}

// 提交点评
async function submitComment() {
  if (!validateForm())
    return

  if (!userStore.userInfo?.user_id) {
    notyf.error('请先登录')
    return
  }

  isLoading.value = true

  try {
    const commentData = {
      sight_id: props.sight!.sight_id,
      content: newComment.value.content,
      score: newComment.value.score,
      photos: newComment.value.photos, // 这是File数组
    }

    await apiSubmitComment(commentData)

    notyf.success('点评提交成功')
    showModal.value = false
    resetForm()
    await fetchSightData() // 刷新评论列表
  }
  catch (error) {
    console.error('提交点评失败:', error)
    notyf.error('提交点评失败，请稍后重试')
  }
  finally {
    isLoading.value = false
  }
}

// 重置表单
function resetForm() {
  newComment.value = {
    content: '',
    score: 0,
    photos: [],
  }
  previewUrls.value = []
  formErrors.value = {
    content: '',
    score: '',
    photos: '',
  }
}
// 在组件中调用
async function checkLikeStatus(commentId: number) {
  try {
    const res = await checkCommentLike(commentId)
    return res.data.is_liked
  }
  catch (error) {
    console.error('检查点赞状态失败:', error)
    return false
  }
}
// 处理点赞点击
async function handleUseful(commentId: number) {
  if (!GET_TOKEN()) {
    notyf.error('请登录后再试！')
    return
  }

  try {
    // 执行点赞/取消点赞操作
    await toggleCommentLike(commentId)

    // 更新评论列表中的对应评论
    commentList.value = commentList.value.map((comment) => {
      if (comment.comment_id === commentId) {
        const newUseful = comment.isLiked ? comment.useful - 1 : comment.useful + 1
        return {
          ...comment,
          isLiked: !comment.isLiked,
          useful: newUseful,
        }
      }
      return comment
    })

    // 根据新状态显示提示
    const updatedComment = commentList.value.find(c => c.comment_id === commentId)
    if (updatedComment) {
      notyf.success(updatedComment.isLiked ? '点赞成功！' : '取消点赞成功！')
    }
  }
  catch (error) {
    console.error('点赞操作失败:', error)
    notyf.error('操作失败，请稍后重试')
  }
}
</script>

<template>
  <div class="comment-container">
    <!-- 添加ref引用 -->
    <div ref="commentTitleRef" class="header">
      <div class="title">
        用户点评（{{ totalComments }}）
      </div>
      <div class="comment-btn" @click="showModal = true">
        写点评
      </div>
    </div>
    <div class="commentList">
      <div v-for="i in commentList" :key="i.comment_id" class="item">
        <div class="avatar">
          <img :src="getFullUrl(i.user.user_image)">
          <div class="username">
            {{ i.user.username }}
          </div>
        </div>
        <div class="content">
          <div class="score">
            <div class="value">
              {{ i.score }}分
            </div>
            <div class="desc">
              {{ i.score === 5 ? '超棒'
                : i.score === 4 ? '满意'
                  : i.score === 3 ? '还行'
                    : i.score === 2 ? '一般'
                      : '不佳' }}
            </div>
          </div>
          <div class="text">
            <div class="word">
              {{ i.content }}
            </div>
            <div class="comment-photos">
              <div v-for="p in i.photos" :key="p.photo_id" class="photo">
                <img :src="getFullUrl(p.src)" :alt="`评论图片${p.photo_id}`" :data-original="p.src">
              </div>
            </div>
          </div>
          <div class="bottom">
            <div class="time">
              {{ i.time }}
            </div>
            <div class="useful" @click="handleUseful(i.comment_id)">
              <span v-if="i.isLiked" class="active">已点赞（{{ i.useful }}）</span>
              <span v-else>点赞（{{ i.useful }}）</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <Pagination
      v-if="totalPages > 1"
      :current-page="currentPage"
      :total-pages="totalPages"
      :is-loading="false"
      class="comment-pagination"
      @page-change="changePage"
    />

    <!-- 点评弹窗 -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <div class="photo">
            <img :src="getFullUrl(props.sight!.cover_image)" alt="">
          </div>
          <div class="info">
            <h3>{{ props.sight!.name }}</h3>
            <p>{{ props.sight!.address }}</p>
          </div>
        </div>

        <div class="modal-body">
          <div class="overall-rating">
            <h4>总体点评：</h4>
            <div class="rating-stars">
              <span
                v-for="star in 5"
                :key="star"
                :class="{ active: star <= newComment.score }"
                @click="newComment.score = star"
              >★</span>
            </div>
          </div>

          <div class="comment-content">
            <h4>点评内容：</h4>
            <div class="textarea">
              <textarea
                v-model="newComment.content"
                placeholder="旅行中有哪些亮点？哪些发现？给迷茫的游友们指条明路吧~"
              />
              <div class="photo-upload">
                <label for="photo-upload" class="upload-btn">+ 添加图片</label>
                <input
                  id="photo-upload"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png"
                  style="display: none"
                  @change="handleFileUpload"
                >
                <span class="upload-hint">最多可上传10张，每张图片大小不超过10M，支持jpg、png</span>

                <div class="preview-images">
                  <div v-for="(url, index) in previewUrls" :key="index" class="preview-item">
                    <img :src="url" alt="预览图">
                    <span class="remove-btn" @click="removePhoto(index)">×</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="cancel-btn" @click="showModal = false">
              取消
            </button>
            <button
              class="submit-btn"
              :disabled="!newComment.content || newComment.content.length < 1"
              @click="submitComment"
            >
              提交点评
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.comment-container {
  background-color: white;
  padding: 1rem;
  margin-top: 1rem;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;

    .title {
      font-size: 1.4rem;
      font-weight: bold;
      margin: 1rem 0;
    }

    .comment-btn {
      margin-right: 3rem;
      padding: 0.4rem 1rem;
      border: 1px solid $primary-color;
      background-color: rgba($color: $primary-color, $alpha: 0.1);
      color: $primary-color;
      font-weight: 800;
      cursor: pointer;

      &:hover {
        background-color: rgba($color: $primary-color, $alpha: 0.2);
      }
    }
  }

  .commentList {
    .item {
      width: 100%;
      display: flex;
      padding: 1rem;

      .avatar {
        width: 5rem;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-right: 1rem;

        img {
          width: 3rem;
          height: 3rem;
          border-radius: 50%;
        }

        .username {
          width: 100%;
          padding: 0.1rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .content {
        flex: 1;
        padding-bottom: 1.5rem;
        border-bottom: 1px solid #eee;
        line-height: 1.3;

        .score {
          width: fit-content;
          display: flex;
          font-size: 0.8rem;
          padding: 0.1rem 0.3rem;
          border-radius: 0.7rem;
          color: $primary-color;
          font-weight: 900;
          background-color: rgba($color: $complementary-color, $alpha: 0.2);

          .value {
            margin-right: 0.1rem;
          }
        }

        .text {
          margin-top: 0.7rem;

          .comment-photos {
            display: flex;
            flex-wrap: wrap;

            .photo {
              width: 6rem;
              height: 6rem;
              margin: 0.4rem;
              cursor: zoom-in;

              img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                transition: transform 0.3s;

                &:hover {
                  transform: scale(1.02);
                }
              }
            }
          }
        }

        .bottom {
          margin-top: 0.5rem;
          display: flex;
          justify-content: space-between;
          margin-top: 0.5rem;
          color: #777;

          .time {
            font-size: 0.8rem;
          }

          .useful {
            font-size: 0.9rem;
            margin-right: 1rem;
            cursor: pointer;
            .active {
              color: $complementary-color;
            }
          }
        }
      }
    }
  }
  .comment-pagination {
    margin: 20px 0;
  }

  /* 弹窗样式 */
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
  }

  .modal-content {
    background-color: white;
    width: 600px;
    max-height: 80vh;
    overflow-y: auto;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    padding: 20px;
  }

  .modal-header {
    display: flex;
    background-color: rgba($color: $primary-color, $alpha: 0.15);
    padding: 1rem;

    .photo {
      width: 7rem;

      img {
        width: 100%;
      }
    }

    .info {
      display: flex;
      flex-direction: column;
      justify-content: space-around;
      margin-left: 1rem;

      h3 {
        font-size: 1.5rem;
        font-weight: 800;
        color: $primary-color;
      }

      p {
        color: #666;
        font-size: 0.9rem;
      }
    }
  }

  .modal-body {
    .overall-rating {
      display: flex;
      align-items: baseline;

      .rating-stars {
        h4 {
          width: 6em;
          text-align: justify;
        }

        font-size: 24px;
        margin: 1rem 0;

        span {
          color: #ccc;
          cursor: pointer;

          &.active {
            color: #ffc107;
          }
        }
      }
    }

    .comment-content {
      display: flex;

      h4 {
        width: 6em;
        text-align: justify;
      }

      .textarea {
        width: 100%;

        textarea {
          flex: 1;
          width: 100%;
          min-height: 6rem;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 4px;
          resize: vertical;

          &:focus {
            outline: none;
            border-color: $primary-color;
          }
        }
      }
    }

    .photo-upload {
      margin-top: 0.3rem;

      .upload-btn {
        display: inline-block;
        padding: 8px 15px;
        background-color: #f5f5f5;
        border: 1px dashed #ddd;
        border-radius: 4px;
        cursor: pointer;

        &:hover {
          background-color: #eee;
        }
      }

      .upload-hint {
        display: block;
        font-size: 0.8rem;
        color: #999;
        margin-top: 5px;
      }

      .preview-images {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 10px;

        .preview-item {
          position: relative;
          width: 80px;
          height: 80px;

          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 4px;
          }

          .remove-btn {
            position: absolute;
            top: -8px;
            right: -8px;
            width: 20px;
            height: 20px;
            background-color: #ff4d4f;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 12px;
          }
        }
      }
    }

    .submit-hint {
      color: #ff4d4f;
      font-size: 0.9rem;
      margin-top: 10px;
    }
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 20px;

    button {
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
    }

    .cancel-btn {
      background-color: #f5f5f5;
      border: 1px solid #ddd;

      &:hover {
        background-color: #eee;
      }
    }

    .submit-btn {
      background-color: $primary-color;
      color: white;
      border: none;

      &:disabled {
        background-color: #ccc;
        cursor: not-allowed;
      }
    }
  }
}

/* Viewer.js 覆盖样式 */
.viewer-container {
  z-index: 9999 !important;

  img {
    max-width: 100% !important;
    max-height: 100% !important;
  }
}
</style>
