<script setup lang='ts'>
import type { topSight } from '@/api/sight/type'
import { getTopSights } from '@/api/sight/index'
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import QACommunity from './QACommunity/index.vue'

const router = useRouter()

const topSightsList = ref<topSight[]>([])
const containerRef = ref<HTMLElement | null>(null)

// 鼠标滚轮事件处理
function handleWheel(e: WheelEvent) {
  if (!containerRef.value)
    return

  // 1. 阻止默认的垂直滚动行为
  e.preventDefault()
  // 2. 阻止事件冒泡
  e.stopPropagation()

  // 调整水平滚动位置（deltaY 控制滚轮垂直方向的滚动量）
  containerRef.value.scrollLeft += e.deltaY
}

onMounted(async () => {
  const res = await getTopSights()
  topSightsList.value = res.data

  // 添加鼠标滚轮事件监听
  if (containerRef.value) {
    containerRef.value.addEventListener('wheel', handleWheel, { passive: false })
  }
})

// 组件卸载时移除事件监听，避免内存泄漏
onUnmounted(() => {
  if (containerRef.value) {
    containerRef.value.removeEventListener('wheel', handleWheel)
  }
})
</script>

<template>
  <div id="popularity" class="popularity-container">
    <section>
      <div class="qacommunity">
        <QACommunity />
      </div>
      <div v-if="topSightsList.length > 0" class="top-one">
        <div class="title">
          热门推荐
        </div>
        <div class="item" @click="router.push(`/sight/${topSightsList[0].sight_id}`)">
          <div class="top">
            <span class="key">TOP</span>
            <span class="value">01</span>
          </div>
          <img :src="topSightsList[0].cover_image" alt="">
          <div class="overlay">
            <div class="name">
              {{ topSightsList[0].name }}
            </div>
            <div class="tags">
              <div v-for="i in topSightsList[0].tags" :key="i.tag_id" class="tag">
                {{ i.content }}
              </div>
            </div>
            <div class="bottom">
              <div class="address">
                {{ topSightsList[0].region_name }}
              </div>
              <div class="opentime">
                {{ topSightsList[0].opentime_simple }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    <div v-if="topSightsList.length > 0" ref="containerRef" class="container">
      <div
        v-for="(i, index) in topSightsList.slice(1)" :key="i.sight_id" class="item"
        @click="router.push(`/sight/${i.sight_id}`)"
      >
        <div class="top">
          <span class="key">TOP</span>
          <span class="value">0{{ index + 2 }}</span>
        </div>
        <img :src="i.cover_image" alt="">
        <div class="overlay">
          <div class="name">
            {{ i.name }}
          </div>
          <div class="tags">
            <div v-for="tag in i.tags" :key="tag.tag_id" class="tag">
              {{ tag.content }}
            </div>
          </div>
          <div class="bottom">
            <div class="address">
              {{ i.region_name }}
            </div>
            <div class="opentime">
              {{ i.opentime_simple }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.popularity-container {
  padding-bottom: 2rem;
  border-bottom: 1px solid #ddd;
  section {
    display: flex;
    margin-top: 1.5rem;
    margin-bottom: 1.5rem;
    .qacommunity {
      background-color: #fff;
      border-radius: 0.5rem;
      padding: 1rem 0.5rem;
    }
    .top-one {
      flex: 1;
      height: 30rem;
      margin-left: 2rem;
      cursor: pointer;
      .title {
        font-weight: 900;
        font-size: 1.5rem;
        margin: 0.5rem 0;
      }

      .item {
        position: relative;
        height: 27.5rem;
        margin-right: 10px; /* 给元素之间添加一点间距 */
        border-radius: 1rem; /* 添加圆角 */
        overflow: hidden;
        &:hover .overlay {
          opacity: 1;
        }
        img {
          width: 100%;
          height: 100%;
          object-fit: cover; /* 保持宽高比，图片完全显示 */
          overflow: hidden;
        }
        .top {
          position: absolute;
          top: 0;
          left: 0;
          background-color: $purple;
          border-bottom-right-radius: 1rem;
          display: flex;
          flex-direction: column;
          padding: 0.8rem;
          color: white;
          .key {
            font-size: 0.8rem;
          }
          .value {
            font-size: 1.2rem;
          }
        }
        .overlay {
          opacity: 0; /* 默认隐藏 */
          transition: opacity 0.3s ease;
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          width: 100%;
          background: rgba(256, 256, 256, 0.5); /* 半透明黑色背景 */
          padding-top: 1rem;
          padding-left: 1rem;

          .name {
            font-size: 1.2rem;
            font-weight: 900;
          }
          .tags {
            display: flex;
            white-space: nowrap;
            overflow: hidden;
            .tag {
              margin-top: 0.4rem;
              margin-right: 2rem;
              padding: 0.4rem 0.6rem;
              font-size: 0.9rem;
              color: rgba($color: $primary-color, $alpha: 1);
              font-weight: bold;
              background-color: rgba($color: $purple, $alpha: 0.9);
              font-weight: 900;
              border-radius: 0.4rem;
            }
          }
          .bottom {
            display: flex;
            align-items: end;
            margin-top: 0.6rem;
            margin-bottom: 1rem;
            .address {
              font-size: 1rem;
            }
            .opentime {
              margin-left: 1rem;
              font-size: 0.9rem;
            }
          }
        }
      }
    }
  }
  .container {
    width: 100%;
    height: 15rem;
    display: flex;
    overflow-x: scroll; /* 启用滚动 */
    white-space: nowrap; /* 防止换行 */

    /* 兼容所有浏览器的隐藏滚动条 */
    -ms-overflow-style: none; /* 适用于IE和Edge */
    scrollbar-width: none; /* 适用于Firefox */

    /* 隐藏滚动条（Webkit内核浏览器） */
    &::-webkit-scrollbar {
      display: none;
    }

    .item {
      position: relative;
      height: 15rem;
      width: 15rem;
      flex-shrink: 0;
      margin-right: 10px; /* 给元素之间添加一点间距 */
      border-radius: 1rem; /* 添加圆角 */
      overflow: hidden;
      &:hover .overlay {
        opacity: 1;
      }

      &:first-child {
        width: 20rem;
        height: 15rem;
      }
      &:nth-child(2) {
        width: 18rem;
        height: 15rem;
      }
      img {
        width: 100%;
        height: 100%;
        object-fit: cover; /* 保持宽高比，图片完全显示 */
        overflow: hidden;
      }
      .top {
        position: absolute;
        top: 0;
        left: 0;
        background-color: $purple;
        border-bottom-right-radius: 1rem;
        display: flex;
        flex-direction: column;
        padding: 0.8rem;
        color: white;
        .key {
          font-size: 0.8rem;
        }
        .value {
          font-size: 1.2rem;
        }
      }
      .overlay {
        opacity: 0; /* 默认隐藏 */
        transition: opacity 0.3s ease;
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        width: 100%;
        background: rgba(256, 256, 256, 0.5); /* 半透明黑色背景 */
        padding-top: 1rem;
        padding-left: 1rem;

        .name {
          font-size: 1rem;
          font-weight: 900;
        }
        .tags {
          height: 3.6rem;
          overflow: hidden;
          display: flex;
          flex-wrap: wrap;
          .tag {
            height: fit-content;
            display: inline-block;
            margin-top: 0.3rem;
            margin-right: 0.5rem;
            padding: 0.3rem 0.5rem;
            font-size: 0.9rem;
            color: rgba($color: $primary-color, $alpha: 1);
            font-weight: bold;
            background-color: rgba($color: $purple, $alpha: 0.9);
            font-weight: 900;
            border-radius: 0.4rem;
          }
        }
        .bottom {
          margin-top: 0.5rem;
          margin-bottom: 0.8rem;
          .address {
            font-size: 0.9rem;
          }
          .opentime {
            font-size: 0.75rem;
          }
        }
      }
    }
  }
}
</style>
