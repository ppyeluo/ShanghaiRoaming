<script setup lang='ts'>
import type { Answer, QuestionTag } from '@/api/QACommunity/type'
import { checkAnswerUseful, createAnswer, getAnswer, toggleAnswerUseful } from '@/api/QACommunity'

import { GET_TOKEN } from '@/utils/token'
import { getFullUrl } from '@/utils/url'
import { Chicken, Loading, Ship } from '@element-plus/icons-vue'
import { Notyf } from 'notyf'
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import 'notyf/notyf.min.css'

const notyf = new Notyf({
  duration: 3000,
  position: { x: 'right', y: 'top' },
  types: [
    { type: 'success', dismissible: true, background: '#4caf50' },
    { type: 'error', dismissible: true, background: '#f44336' },
  ],
})

const route = useRoute()
const sortType = ref(1)
const question_time = ref('')
const question_content = ref('')
const question_tags = ref<QuestionTag[]>([])
const answerList = ref<Answer[]>([])
const usefulLoadingIds = ref<number[]>([]) // 正在操作的有用状态的回答ID

const answerContent = ref('')
// 获取回答数据并预加载有用状态
async function fetchData() {
  try {
    const res = await getAnswer(
      Array.isArray(route.params.question_id)
        ? Number(route.params.question_id[0])
        : Number(route.params.question_id),
      sortType.value,
    )

    // 并行获取每个回答的有用状态
    answerList.value = await Promise.all(
      res.data.answers.map(async (answer: Answer) => ({
        ...answer,
        isUseful: await checkAnswerUsefulStatus(answer.answer_id),
      })),
    )

    question_time.value = res.data.question_time
    question_content.value = res.data.question_content
    question_tags.value = res.data.tags
  }
  catch (error) {
    console.error('获取数据失败:', error)
    notyf.error('获取数据失败，请稍后重试')
  }
}

// 检查有用状态
async function checkAnswerUsefulStatus(answerId: number) {
  try {
    const res = await checkAnswerUseful(answerId)
    return res.data.is_useful
  }
  catch (error) {
    console.error('检查有用状态失败:', error)
    return false
  }
}

// 处理有用点击
async function handleUseful(answerId: number) {
  if (!GET_TOKEN()) {
    notyf.error('请登录后再操作')
    return
  }

  if (usefulLoadingIds.value.includes(answerId))
    return

  usefulLoadingIds.value.push(answerId)

  try {
    await toggleAnswerUseful(answerId)

    // 更新回答列表中的对应回答
    answerList.value = answerList.value.map((answer) => {
      if (answer.answer_id === answerId) {
        const newUseful = answer.isUseful ? answer.useful - 1 : answer.useful + 1
        return {
          ...answer,
          isUseful: !answer.isUseful,
          useful: newUseful,
        }
      }
      return answer
    })

    // 根据新状态显示提示
    const updatedAnswer = answerList.value.find(a => a.answer_id === answerId)
    if (updatedAnswer) {
      notyf.success(updatedAnswer.isUseful ? '标记为有用成功！' : '取消有用标记成功！')
    }
  }
  catch (error) {
    console.error('操作失败:', error)
    notyf.error('操作失败，请稍后重试')
  }
  finally {
    usefulLoadingIds.value = usefulLoadingIds.value.filter(id => id !== answerId)
  }
}
onMounted(fetchData)
// 提交回答
async function submitAnswer() {
  if (!GET_TOKEN()) {
    notyf.error('请登录后再回答')
    return
  }

  if (!answerContent.value.trim() || answerContent.value.trim().length < 1) {
    notyf.error('回答内容至少需要1个字符')
    return
  }
  try {
    await createAnswer(
      Array.isArray(route.params.question_id)
        ? Number(route.params.question_id[0])
        : Number(route.params.question_id),
      answerContent.value.trim(),
    )

    notyf.success('回答提交成功')
    answerContent.value = ''
  }
  catch (error) {
    console.error('提交回答失败:', error)
    notyf.error('提交回答失败，请稍后重试')
  }
}
</script>

<template>
  <div class="question-detail-container">
    <div class="time">
      发表于{{ question_time }}
    </div>
    <div class="question">
      <Ship class="icon" />
      <div class="content">
        {{ question_content }}
      </div>
    </div>
    <div class="tags">
      <div v-for="tag in question_tags" :key="tag.tag_id" class="tag">
        {{ tag.content }}
      </div>
    </div>
    <div class="my-answer">
      <input
        v-model="answerContent"
        type="text" placeholder="分享自己的回答"
      >
      <button
        @click="submitAnswer"
      >
        回答
      </button>
    </div>
    <div class="answer-list">
      <div class="header">
        <div class="title">
          <div class="content">
            全部回答
          </div>
          <div class="sub">
            （{{ answerList.length }}）
          </div>
        </div>
        <select v-model="sortType" class="sort" @change="fetchData">
          <option value="1">
            按赞同数排序
          </option>
          <option value="2">
            按时间排序
          </option>
        </select>
      </div>
      <div v-for="i in answerList" :key="i.answer_id" class="item">
        <div class="left">
          <img :src="getFullUrl(i.user_image)" alt="">
        </div>
        <div class="right">
          <div class="info">
            <div class="username">
              {{ i.username }}
            </div>
            <div class="answer-time">
              {{ i.time }}
            </div>
          </div>
          <div class="content">
            {{ i.content }}
          </div>
          <div class="useful" :class="{ active: i.isUseful }" @click="handleUseful(i.answer_id)">
            <template v-if="usefulLoadingIds.includes(i.answer_id)">
              <LoadingIcon class="is-loading" />
              <span class="useful-text">处理中...</span>
            </template>
            <template v-else>
              <Chicken class="useful-icon" />
              <div class="useful-text">
                <span v-if="!i.isUseful">有用<span style="margin-left: .2em;">{{ i.useful }}</span></span>
                <span v-else>你认为很有用！<span style="margin-left: .2em;">{{ i.useful }}</span></span>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.question-detail-container {
  padding: 1rem;
  .time {
    font-size: 0.7rem;
    color: #777;
  }
  .question {
    margin-top: 1rem;
    font-size: 1.3rem;
    font-weight: 800;
    display: flex;
    align-content: center;
    .icon {
      width: 1.1em;
      height: 1.1em;
      margin-right: 0.3em;
    }
  }
  .tags {
    display: flex;
    margin-top: 1rem;
    .tag {
      margin-right: 1rem;
      padding: 0.3rem 1rem;
      border-radius: 0.5rem;
      background-color: rgba($color: $primary-color, $alpha: 0.1);
      color: $primary-color;
      font-weight: 900;
    }
  }
  .my-answer {
    margin: 2rem 0;
    input {
      width: 40rem;
      height: 4rem;
      padding-left: 1rem;
    }
    button {
      height: 4rem;
      padding: 0.3rem 1.2rem;
      background-color: $primary-color;
      color: white;
    }
  }
  .answer-list {
    .header {
      display: flex;
      justify-content: space-between;
      .title {
        font-size: 1.3rem;
        font-weight: 900;
        margin-top: 1rem;
        margin-bottom: 1rem;
        display: flex;
        align-items: baseline;
        .sub {
          font-size: 1rem;
          color: #777;
        }
      }
      .sort {
        margin-right: 5rem;
        padding: 0rem 1rem;
      }
    }
    .item {
      display: flex;
      padding: 1rem 0;
      border-bottom: 1px solid #ddd;
      .left {
        width: 4rem;
        height: 4rem;
        border-radius: 2rem;
        overflow: hidden;
        img {
          width: 100%;
          height: 100%;
        }
      }
      .right {
        margin-left: 1rem;
        .info {
          display: flex;
          align-items: baseline;
          .username {
            font-weight: 900;
          }
          .answer-time {
            font-size: 0.8rem;
            margin-left: 1rem;
            color: #666;
          }
        }
        .content {
          margin: 1rem auto;
        }
        .useful {
          width: fit-content;
          padding: 0.3rem 1rem;
          border: 1px solid $purple;
          background-color: rgba($color: $purple, $alpha: 0.1);
          border-radius: 0.5rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          transition: all 0.3s;
          &:hover {
            background-color: rgba($color: $purple, $alpha: 0.2);
          }

          .is-loading {
            animation: rotating 2s linear infinite;
            margin-right: 5px;
          }

          .useful-icon {
            width: 1.3em;
            height: 1.3em;
            color: $purple;
          }
          .useful-text {
            font-size: 0.9rem;
            color: $purple;
          }
          &.active {
            background-color: rgba($color: $purple, $alpha: 1);

            .useful-icon {
              width: 1.3em;
              height: 1.3em;
              color: #fff;
            }
            .useful-text {
              font-size: 0.9rem;
              color: #fff;
            }
          }
        }
      }
    }
  }
}

@keyframes rotating {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
