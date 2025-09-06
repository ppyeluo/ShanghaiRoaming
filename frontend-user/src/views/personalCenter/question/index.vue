<script setup lang='ts'>
import type { Answer, Questions } from '@/api/QACommunity/type'
import { getUserAnswer, getUserQuestion } from '@/api/QACommunity'
import { Chicken, Timer } from '@element-plus/icons-vue'
import { onMounted, ref } from 'vue'

const selectedMenu = ref<'question' | 'answer'>('question')
const questionList = ref<Questions[]>([])
const answerList = ref<Answer[]>([])

async function changeMenu(value: 'question' | 'answer') {
  selectedMenu.value = value
  if (value === 'question' && questionList.value.length === 0) {
    await fetchUserQuestion()
  }
  else if (value === 'answer' && answerList.value.length === 0) {
    await fetchUserAnswer()
  }
}

async function fetchUserQuestion() {
  const res = await getUserQuestion()
  questionList.value = res.data
}

async function fetchUserAnswer() {
  const res = await getUserAnswer()
  answerList.value = res.data
}

onMounted(fetchUserQuestion)
</script>

<template>
  <div class="question-answer-container">
    <div class="menu">
      <div
        class="item"
        :class="{ active: selectedMenu === 'question' }"
        @click="changeMenu('question')"
      >
        我的提问
      </div>
      <div
        class="item"
        :class="{ active: selectedMenu === 'answer' }"
        @click="changeMenu('answer')"
      >
        我的回答
      </div>
    </div>

    <div v-if="selectedMenu === 'question'" class="list-container">
      <div v-if="questionList.length === 0" class="empty-tip">
        暂无提问记录
      </div>
      <div v-else>
        <div v-for="i in questionList" :key="i.question_id" class="item">
          <div class="content">
            {{ i.content }}
          </div>
          <div class="tagList">
            <div v-for="tag in i.tags" :key="tag.tag_id" class="tag">
              {{ tag.content }}
            </div>
          </div>
          <div class="info">
            <div class="time">
              <Timer class="icon" />
              <span class="word">
                发布于{{ i.time }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="selectedMenu === 'answer'" class="list-container">
      <div v-if="answerList.length === 0" class="empty-tip">
        暂无回答记录
      </div>
      <div v-else>
        <div v-for="i in answerList" :key="i.answer_id" class="item">
          <div class="content">
            {{ i.content }}
          </div>
          <div class="info">
            <div class="time">
              <Timer class="icon" />
              <span class="word">
                {{ i.time }}
              </span>
            </div>
            <div class="useful">
              <Chicken class="icon" />
              <span class="word">
                {{ i.useful }}人觉得有用
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.question-answer-container {
  padding: 1rem 0;
  .menu {
    display: flex;
    margin-bottom: 1rem;
    border-bottom: 1px solid #eee;

    .item {
      padding: 0.5rem 0.5rem;
      margin: 0 0.5rem;
      cursor: pointer;
      font-weight: 500;
      transition: 0.3s;
      border-radius: 0.5rem;
      color: #666;

      &:hover {
        color: $purple;
        background-color: rgba($color: #ddd, $alpha: 0.1);
      }

      &.active {
        color: $purple;
        background-color: rgba($color: $purple, $alpha: 0.1);
        border-bottom: 1px solid $primary-color;
      }
    }
  }

  .list-container {
    .empty-tip {
      text-align: center;
      padding: 40px 0;
      color: #999;
      font-size: 14px;
    }

    .item {
      padding: 1rem;
      margin-bottom: qrem;
      background-color: #fff;
      border-radius: 0.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      transition: box-shadow 0.3s;
      cursor: pointer;

      &:hover {
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
      }

      .content {
        margin-bottom: 12px;
        line-height: 1.6;
      }

      .tagList {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;

        .tag {
          font-size: 0.8rem;
          padding: 0.3em 0.8em;
          color: $primary-color;
          background-color: rgba($color: $primary-color, $alpha: 0.1);
          border-radius: 0.5rem;
        }
      }

      .info {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 0.9rem;
        color: #999;
        .time,
        .useful {
          display: flex;
          align-items: center;
          white-space: nowrap;
          .icon {
            width: 1rem;
            height: 1rem;
            margin-right: 0.1rem;
          }
        }
      }

      .time {
        display: flex;
        align-items: center;
        font-size: 12px;
        color: #999;

        .el-icon {
          margin-right: 4px;
          font-size: 14px;
        }
      }
    }
  }
}
</style>
