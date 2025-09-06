<script setup lang="ts">
import type { Questions } from '@/api/QACommunity/type'
import { getSearchQuestion } from '@/api/QACommunity'
import Pagination from '@/components/pagination/index.vue' // 导入分页组件
import { defineExpose, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const type = ref(1)
const total = ref(0)
const totalPages = ref(0)
const currentPage = ref(1)
const pageSize = ref(15)
const questions = ref<Questions[]>([])

// 弹窗相关状态
const showQuestionModal = ref(false)
const questionTitle = ref('')
const questionTags = ref<string[]>([])
const currentTagInput = ref('')

onMounted(async () => {
  await fetchQuestionData()
})

async function fetchQuestionData() {
  const res = await getSearchQuestion(type.value, route.query.keyword as string, currentPage.value, pageSize.value)
  total.value = res.data.total
  totalPages.value = res.data.totalPages
  questions.value = res.data.questions
}

const questionSearchRef = ref<HTMLElement | null>(null)
function changePage(newPage: number) {
  currentPage.value = newPage
  fetchQuestionData().then(() => {
    // 数据加载完成后滚动到
    if (questionSearchRef.value) {
      questionSearchRef.value.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  })
}

// 暴露方法给父组件
defineExpose({
  openQuestionModal,
})

function openQuestionModal() {
  showQuestionModal.value = true
}

function closeQuestionModal() {
  showQuestionModal.value = false
  resetForm()
}

function resetForm() {
  questionTitle.value = ''
  questionTags.value = []
  currentTagInput.value = ''
}

function addTag() {
  const tag = currentTagInput.value.trim()
  if (tag && !questionTags.value.includes(tag)) {
    questionTags.value.push(tag)
    currentTagInput.value = ''
  }
}

function removeTag(index: number) {
  questionTags.value.splice(index, 1)
}

function submitQuestion() {
  if (!questionTitle.value.trim()) {
    return
  }
  closeQuestionModal()
}
</script>

<template>
  <div ref="questionSearchRef" class="questions-container">
    <div class="classification">
      <div class="class-item" :class="{ active: type === 1 }" @click="type = 1; fetchQuestionData()">
        热门问题
      </div>
      <div class="class-item" :class="{ active: type === 2 }" @click="type = 2; fetchQuestionData()">
        最新问题
      </div>
      <div class="class-item" :class="{ active: type === 3 }" @click="type = 3; fetchQuestionData()">
        待回答问题
      </div>
    </div>

    <div class="question-list">
      <div
        v-for="i in questions"
        :key="i.question_id"
        class="item"
        @click="router.push(`/community/questionDetail/${i.question_id}`)"
      >
        <div class="answer-count">
          <div class="value">
            {{ i.answer_count }}
          </div>
          <div class="text">
            回答
          </div>
        </div>
        <div class="main">
          <div class="content">
            {{ i.content }}
          </div>
          <div class="tags">
            <div v-for="tag in i.tags" :key="tag.tag_id" class="tag">
              {{ tag.content }}
            </div>
          </div>
        </div>
        <div class="add-info">
          <div class="time">
            {{ i.time }}
          </div>
          <div class="username">
            {{ i.username }}
          </div>
        </div>
      </div>
    </div>

    <!-- 使用分页组件 -->
    <Pagination
      v-if="totalPages > 1"
      :current-page="currentPage"
      :total-pages="totalPages"
      :is-loading="false"
      class="qa-pagination"
      @page-change="changePage"
    />

    <!-- 提问弹窗 -->
    <div v-if="showQuestionModal" class="question-modal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>提问</h3>
          <span class="close" @click="closeQuestionModal">&times;</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>问题标题</label>
            <input
              v-model="questionTitle"
              type="text"
              placeholder="清晰具体的问题，会有助于你获得满意的解答。"
              maxlength="50"
            >
            <div class="char-count">
              {{ questionTitle.length }}/50
            </div>
          </div>
          <div class="form-group">
            <label>标签</label>
            <div class="tags-input">
              <div v-for="(tag, index) in questionTags" :key="index" class="tag">
                {{ tag }}
                <span @click="removeTag(index)">&times;</span>
              </div>
              <input
                v-model="currentTagInput"
                type="text"
                placeholder="查找并添加标签"
                @keyup.enter="addTag"
              >
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="closeQuestionModal">
            取消
          </button>
          <button class="submit-btn" @click="submitQuestion">
            发布问题
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.questions-container {
  padding: 1rem 0.4rem;

  .classification {
    display: flex;
    .class-item {
      cursor: pointer;
      padding: 0.5rem 1.3rem;
      border: 1px solid #eee;
      &.active {
        border: 1px solid #ddd;
        border-top: 2px solid $primary-color;
      }
    }
  }

  .question-list {
    .item {
      cursor: pointer;
      position: relative;
      padding: 2rem;
      display: flex;
      border-bottom: 1px solid #ddd;

      .answer-count {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 1rem 0.5rem;
        border: 1px solid #ccc;
        font-size: 0.9rem;
        color: $primary-color;

        .value {
          margin-bottom: 0.2rem;
        }
      }

      .main {
        padding-left: 1rem;
        flex-grow: 1;

        .content {
          font-size: 1.1rem;
          margin-bottom: 0.5rem;
        }

        .tags {
          margin-top: 1rem;
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;

          .tag {
            padding: 0.3rem 1rem;
            color: $primary-color;
            font-weight: 800;
            background-color: rgba($color: $primary-color, $alpha: 0.1);
            border-radius: 1rem;
          }
        }
      }

      .add-info {
        position: absolute;
        right: 2rem;
        color: #555;
        font-size: 0.9rem;
        text-align: right;

        .username {
          padding-top: 1rem;
        }
      }
    }
  }

  .qa-pagination {
    margin: 30px 0;
  }

  /* 提问弹窗样式 */
  .question-modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;

    .modal-content {
      background-color: white;
      width: 90%;
      max-width: 600px;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);

      .modal-header {
        padding: 16px 24px;
        border-bottom: 1px solid #eee;
        display: flex;
        justify-content: space-between;
        align-items: center;

        h3 {
          margin: 0;
          font-size: 18px;
        }

        .close {
          font-size: 24px;
          cursor: pointer;
          color: #999;

          &:hover {
            color: #333;
          }
        }
      }

      .modal-body {
        padding: 24px;

        .form-group {
          margin-bottom: 20px;

          label {
            display: block;
            margin-bottom: 8px;
            font-weight: bold;
          }

          input[type='text'] {
            width: 100%;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 4px;
            font-size: 14px;

            &:focus {
              border-color: $primary-color;
              outline: none;
            }
          }

          .char-count {
            text-align: right;
            font-size: 12px;
            color: #999;
            margin-top: 4px;
          }

          .tags-input {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
            padding: 8px;
            border: 1px solid #ddd;
            border-radius: 4px;

            .tag {
              background-color: rgba($color: $primary-color, $alpha: 0.1);
              color: $primary-color;
              padding: 4px 8px;
              border-radius: 4px;
              display: flex;
              align-items: center;
              font-size: 14px;

              span {
                margin-left: 4px;
                cursor: pointer;
                font-size: 16px;
              }
            }

            input {
              flex: 1;
              min-width: 100px;
              border: none;
              outline: none;
              padding: 6px;
            }
          }
        }
      }

      .modal-footer {
        padding: 16px 24px;
        border-top: 1px solid #eee;
        display: flex;
        justify-content: flex-end;
        gap: 12px;

        button {
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;

          &.cancel-btn {
            background-color: #f0f0f0;
            border: 1px solid #ddd;
            color: #333;

            &:hover {
              background-color: #e0e0e0;
            }
          }

          &.submit-btn {
            background-color: $primary-color;
            border: none;
            color: white;

            &:disabled {
              opacity: 0.6;
              cursor: not-allowed;
            }
          }
        }
      }
    }
  }
}
</style>
