<script setup lang="ts">
import { type ComponentPublicInstance, ref } from 'vue'
import { useRouter } from 'vue-router'

interface QuestionListComponent {
  openQuestionModal: () => void
}

const router = useRouter()
const searchQuery = ref('')
const questionListRef = ref<ComponentPublicInstance & QuestionListComponent>()

function handleSearch() {
  const query = searchQuery.value.trim()
  if (query) {
    router.push(`/community/search?keyword=${encodeURIComponent(query)}`)
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    handleSearch()
  }
}

function handleAskClick() {
  questionListRef.value?.openQuestionModal()
}
</script>

<template>
  <div class="search-container w">
    <input
      v-model="searchQuery"
      type="text"
      placeholder="提问前不妨先搜索下，看看你的问题是否已经有人询问过"
      class="search-input"
      aria-label="搜索问题"
      @keydown="handleKeydown"
    >
    <button
      class="search-button"
      aria-label="执行搜索"
      @click="handleSearch"
    >
      搜索
    </button>
    <button
      class="ask-button"
      aria-label="我要提问"
      @click="handleAskClick"
    >
      <span class="icon">+</span> 我要提问
    </button>
  </div>

  <div class="community-container w">
    <router-view v-slot="{ Component }">
      <component :is="Component" ref="questionListRef" />
    </router-view>
  </div>
</template>

<style scoped lang="scss">
.search-container {
  display: flex;
  margin-top: 1.2rem;

  .search-input {
    width: 70%;
    height: 3rem;
    padding: 0.5rem;
    margin-left: 2rem;
    border: 2px solid $primary-color;
    border-radius: 0.3rem 0 0 0.3rem;
    color: #333;
    border-right: none;

    &:focus {
      outline: none;
      border-color: $primary-color;
      box-shadow: 0 0 0 2px rgba($primary-color, 0.1);
    }
  }

  .search-button {
    background-color: $primary-color;
    color: white;
    border: none;
    padding: 0.5rem 1.7rem;
    border-radius: 0 0.3rem 0.3rem 0;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      background-color: rgba($primary-color, 0.9);
    }
  }

  .ask-button {
    margin-left: 2rem;
    background-color: #ffa940;
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 0.3rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    transition: background-color 0.2s;

    &:hover {
      background-color: #fa8c16;
    }
  }

  .icon {
    font-weight: 800;
    margin-right: 0.5rem;
  }
}

.community-container {
  margin-top: 2rem;
  border: 1px solid #e2e2e2;
  padding: 1rem;
}
</style>
