<script setup lang='ts'>
import SearchInput from '@/components/search/index.vue'
import { onMounted, onUnmounted, ref } from 'vue'
import Exploration from './exploration/index.vue'
import Personalized from './personalized/index.vue'
import Popularity from './popularity/index.vue'

// 定义页面锚点
const sections = [
  { id: 'popularity', name: '热门推荐' },
  { id: 'personalized', name: '个性化推荐' },
  { id: 'exploration', name: '分类探索' },
]

const activeSection = ref('popularity')
const elevatorVisible = ref(false)

// 监听滚动，更新当前激活的锚点
function handleScroll() {
  const scrollPosition = window.scrollY + 100

  for (const section of sections) {
    const element = document.getElementById(section.id)
    if (element) {
      const offsetTop = element.offsetTop
      const offsetHeight = element.offsetHeight

      if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
        activeSection.value = section.id
        break
      }
    }
  }

  // 控制电梯导航的显示/隐藏
  elevatorVisible.value = window.scrollY > 300
}

// 跳转到指定锚点
function scrollToSection(id: string) {
  const element = document.getElementById(id)
  if (element) {
    window.scrollTo({
      top: element.offsetTop + 80,
      behavior: 'smooth',
    })
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <div class="home-container w">
    <SearchInput />

    <!-- 电梯导航 -->
    <div class="elevator-nav" :class="{ visible: elevatorVisible }">
      <div
        v-for="section in sections"
        :key="section.id"
        class="elevator-item"
        :class="{ active: activeSection === section.id }"
        @click="scrollToSection(section.id)"
      >
        {{ section.name }}
      </div>
    </div>

    <!-- 人气推荐 -->
    <Popularity id="popularity" />

    <!-- 个性化推荐 -->
    <Personalized id="personalized" />

    <!-- 分类探索 -->
    <Exploration id="exploration" />
  </div>
</template>

<style scoped lang='scss'>
.home-container {
  position: relative;
}

.elevator-nav {
  position: fixed;
  right: 2rem;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s ease;
  z-index: 100;
  background-color: white;
  border-radius: 0 1rem 1rem 0;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  font-weight: 800;

  &.visible {
    opacity: 1;
    visibility: visible;
  }

  .elevator-item {
    padding: 1rem 0.7rem 1rem 1rem;
    cursor: pointer;
    font-size: 0.9rem;
    transition: all 0.3s ease;

    &:hover {
      background-color: rgba($color: $primary-color, $alpha: 0.1);
      color: $primary-color;
    }

    &.active {
      background-color: rgba($color: $primary-color, $alpha: 0.3);
      color: $primary-color;
    }
  }
}

@media (max-width: 768px) {
  .elevator-nav {
    right: 0.5rem;

    .elevator-item {
      padding: 0.6rem 0.8rem;
      font-size: 0.8rem;
    }
  }
}
</style>
