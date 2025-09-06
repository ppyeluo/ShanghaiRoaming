<script setup lang='ts'>
import type { sightInfo } from '@/api/sight/type'
import { checkCollectStatus, toggleCollect } from '@/api/user'
import { GET_TOKEN } from '@/utils/token'
import { getFullUrl } from '@/utils/url'
import { Icon } from '@iconify/vue'
import { Notyf } from 'notyf'
import { defineProps, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import 'notyf/notyf.min.css'

// 定义 props 类型
const props = defineProps<{
  sight: sightInfo | null
}>()
// 点击评论数量时触发滚动
const emit = defineEmits(['scroll-to-comment'])
const notyf = new Notyf({
  duration: 3000,
  position: { x: 'right', y: 'top' },
  types: [
    { type: 'success', dismissible: true, background: '#4caf50' },
    { type: 'error', dismissible: true, background: '#f44336' },
  ],
})
const router = useRouter()
const photoNum = ref(0)
function handleCommentClick() {
  // eslint-disable-next-line vue/custom-event-name-casing
  emit('scroll-to-comment')
}
// 收藏状态
const isCollected = ref(false)
// 检查用户是否收藏
async function checkCollection() {
  if (!GET_TOKEN())
    return
  try {
    const res = await checkCollectStatus({ sight_id: props.sight!.sight_id })
    isCollected.value = res.data.is_collected
  }
  catch (error) {
    console.error('检查收藏状态失败:', error)
  }
}
// 处理收藏点击
async function handleCollect() {
  if (!GET_TOKEN()) {
    notyf.error('请登录后再试！')
    return
  }
  try {
    await toggleCollect({ sight_id: props.sight!.sight_id })
    isCollected.value = !isCollected.value
    if (isCollected.value) {
      notyf.success('收藏成功！')
    }
    else {
      notyf.success('取消收藏成功！')
    }
  }
  catch (error) {
    console.error('收藏操作失败:', error)
  }
}
// 添加对 sight 和 token 的监听
watch(() => [props.sight, GET_TOKEN()], ([newSight, newToken]) => {
  if ((newSight as sightInfo)?.sight_id && newToken) {
    checkCollection()
  }
}, { immediate: true })

// 修改 onMounted 确保在正确的时机检查
onMounted(() => {
  if (props.sight?.sight_id && GET_TOKEN()) {
    checkCollection()
  }
})
</script>

<template>
  <div class="content-area">
    <div class="total-container">
      <div class="left">
        <div class="big-img">
          <img :src="getFullUrl(props.sight?.photos[photoNum].src!)" alt="">
          <div class="total_photos" @click="router.push(`/photo/${props.sight?.sight_id}`)">
            共{{ props.sight?.total_photos }}张
          </div>
        </div>
        <div class="small-img">
          <img v-for="(i, index) in props.sight?.photos.slice(0, 4)" :key="i.photo_id" :src="getFullUrl(i.src)" alt="" :class="{ active: index === photoNum }" @click="photoNum = index">
        </div>
      </div>
      <div class="right">
        <div class="titleView">
          <div class="title">
            {{ props.sight?.name }}
          </div>
          <div class="heatView">
            <div class="key">
              {{ props.sight?.heat }}
            </div>
            <div class="word">
              热度
            </div>
          </div>
        </div>
        <div class="comment">
          <div class="commentScore">
            <div class="commentScoreNum">
              {{ props.sight?.comment_score }}
            </div>
            <div class="commentScoreText">
              /5分
            </div>
          </div>
          <div class="commentCount" @click="handleCommentClick">
            <span>{{ props.sight?.comment_count }}条点评</span><i> ></i>
          </div>
        </div>
        <div class="baseInfoContent">
          <div class="baseInfoItem">
            <p class="baseInfoTitle">
              地址
            </p><p class="baseInfoText">
              {{ props.sight?.address }}
            </p>
          </div>
          <div class="baseInfoItem">
            <p class="baseInfoTitle">
              开放时间
            </p><p class="baseInfoText">
              {{ props.sight?.opentime_simple }}
            </p>
          </div>
        </div>
        <div class="price">
          <div v-if="props.sight?.price_type === 1" class="one">
            {{ props.sight.price_desc }}
          </div>
          <div v-if="props.sight?.price_type === 2 && props.sight.price" class="two">
            <div class="text">
              {{ props.sight.price_desc }}&yen;
            </div>
            <div class="value">
              {{ props.sight.price }}
            </div>
            <div class="qi">
              起
            </div>
          </div>
          <div v-if="props.sight?.price_type === 3" class="three">
            <div class="text">
              门市价&yen;
            </div>
            <div class="value">
              {{ props.sight.price }}
            </div>
            <div class="qi">
              起
            </div>
          </div>
          <div v-if="props.sight?.price_type === 4" class="four">
            {{ props.sight.price_desc }}
          </div>
        </div>
        <div class="collect" @click="handleCollect">
          <Icon icon="mdi:heart" class="icon" :class="{ active: isCollected }" /><span v-if="!isCollected" class="word">收藏</span><span v-else class="word">已收藏</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.total-container {
  width: 100%;
  display: flex;
  background-color: white;
  padding: 1rem;

  .left {
    display: flex;
    .big-img {
      position: relative;
      width: 30rem;
      height: 22.5rem;
      img {
        width: 100%;
        height: 100%;
      }
      .total_photos {
        position: absolute;
        bottom: 0;
        right: 0;
        background-color: rgba($color: $primary-color, $alpha: 0.4);
        padding: 0.3rem 0.8rem;
        font-size: 0.9rem;
        cursor: pointer;
        color: white;
      }
    }
    .small-img {
      margin-left: 0.5rem;
      img {
        width: 6.7rem;
        height: 5.6rem;
        border: 0.3rem solid transparent;
        &.active {
          border: 0.3rem solid $primary-color;
        }
      }
    }
  }
  .right {
    position: relative;
    flex: 1;
    margin-left: 1rem;
    .titleView {
      display: flex;
      justify-content: space-between;
      margin-top: 0.5rem;
      .title {
        font-size: 2rem;
        font-weight: 800;
      }
      .heatView {
        display: flex;
        flex-direction: column;
        align-items: center;
        color: red;
        background-color: rgba($color: #cf2525, $alpha: 0.1);
        padding: 0.3rem;
        border-radius: 0.3rem;
        white-space: nowrap;
        .key {
          margin-bottom: 0.3rem;
        }
      }
    }
    .comment {
      margin-top: 0.4rem;
      display: flex;
      align-items: baseline;
      .commentScore {
        display: flex;
        align-items: baseline;
        .commentScoreNum {
          color: $primary-color;
          font-size: 1.5rem;
          font-weight: bold;
        }
      }
      .commentCount {
        margin-left: 0.7rem;
        color: $primary-color;
        font-size: 0.9rem;
        cursor: pointer;
      }
    }
    .baseInfoContent {
      .baseInfoItem {
        margin-top: 1.4rem;
        display: flex;
        .baseInfoTitle {
          width: 5rem;
          font-weight: 900;
        }
      }
    }
    .collect {
      position: absolute;
      right: 1rem;
      bottom: 1rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
      .icon {
        font-size: 2rem;
        color: #ddd;
        &.active {
          color: $orange;
        }
      }
      .word {
        font-size: 0.9rem;
      }
    }
    .price {
      position: absolute;
      left: 0;
      bottom: 5rem;
      .one,
      .four {
        font-size: 1.3rem;
        font-weight: 900;
      }
      .two,
      .three {
        display: flex;
        align-items: baseline;
        .text,
        .qi {
          font-weight: 900;
        }
        .value {
          font-size: 2rem;
          font-weight: 900;
          color: $primary-color;
        }
      }
    }
  }
}
</style>
