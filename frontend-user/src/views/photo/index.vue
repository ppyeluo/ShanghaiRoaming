<script setup lang='ts'>
import type { sightPhoto } from '@/api/sight/type'
import { getSightPhoto } from '@/api/sight'
import { getFullUrl } from '@/utils/url'
import Viewer from 'viewerjs'
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import 'viewerjs/dist/viewer.css'

const route = useRoute()
const sight = ref<sightPhoto>({
  sight_id: 0,
  name: '',
  intro_text: '',
  photos: [],
})

// 存储Viewer实例
const viewerInstance = ref<Viewer | null>(null)

onMounted(async () => {
  const res = await getSightPhoto(Array.isArray(route.params.sight_id)
    ? Number(route.params.sight_id[0])
    : Number(route.params.sight_id))
  sight.value.name = res.data.name
  sight.value.intro_text = res.data.intro_text
  sight.value.photos = res.data.photos

  // 数据加载完成后初始化图片查看器
  nextTick(() => {
    initImageViewer()
  })
})

// 初始化图片查看器
function initImageViewer() {
  // 先销毁已有的实例
  destroyViewer()

  const container = document.querySelector('.photos') as HTMLElement
  if (container) {
    viewerInstance.value = new Viewer(container, {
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
  }
}

// 销毁Viewer实例
function destroyViewer() {
  if (viewerInstance.value) {
    viewerInstance.value.destroy()
    viewerInstance.value = null
  }
}

onUnmounted(() => {
  destroyViewer()
})
</script>

<template>
  <div class="photo-container w">
    <div class="bgc" />
    <div class="info">
      <div class="name">
        {{ sight.name }}
      </div>
      <div class="intro_text">
        {{ sight.intro_text }}
      </div>
    </div>
    <div class="photos">
      <div v-for="p in sight.photos" :key="p.photo_id" class="photo">
        <img :src="getFullUrl(p.src)" :alt="`${sight.name}图片`" :data-original="getFullUrl(p.src)">
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.photo-container {
  padding: 1rem;
  margin-bottom: 10rem;

  .bgc {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 11rem;
    z-index: -1;
    background: linear-gradient(to bottom, transparent -100px, #f6eef0 300px),
      linear-gradient(to right, #d2eef9, #ffd1de);
  }

  .info {
    margin-bottom: 2rem;

    .name {
      font-size: 1.8rem;
      font-weight: bold;
      margin-bottom: 0.8rem;
    }

    .intro_text {
      line-height: 1.3;
      color: #363535;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      text-overflow: ellipsis;
      word-break: break-word;
    }
  }

  .photos {
    column-count: 5; /* 设置5列瀑布流 */
    column-gap: 1rem; /* 列间距 */

    .photo {
      break-inside: avoid; /* 防止图片被分割到不同列 */
      margin-bottom: 1rem;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      transition: transform 0.3s ease;
      cursor: zoom-in; /* 添加手型光标提示可点击 */

      &:hover {
        transform: scale(1.02);
      }

      img {
        width: 100%;
        height: auto;
        display: block;
        border-radius: 8px;
      }
    }
  }

  /* 响应式调整 */
  @media (max-width: 1200px) {
    .photos {
      column-count: 4;
    }
  }

  @media (max-width: 900px) {
    .photos {
      column-count: 3;
    }
  }

  @media (max-width: 600px) {
    .photos {
      column-count: 2;
    }
  }

  @media (max-width: 400px) {
    .photos {
      column-count: 1;
    }
  }
}
</style>

<style>
/* 全局Viewer样式覆盖 */
.viewer-container {
  z-index: 9999 !important;
}

.viewer-toolbar > ul > li {
  margin: 0 5px;
}

.viewer-navbar {
  display: none;
}
</style>
