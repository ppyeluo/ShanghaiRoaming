<script setup lang="ts">

</script>

<template>
  <div class="search-container">
    <input type="text" class="search-input" placeholder="输入关键字解锁更多美景">
    <button class="search-button">
      搜索
    </button>
    <div class="drop-down-card">
      <div v-if="false" class="search-history">
        <div class="title">
          历史搜索：
        </div>
        <div class="search-list">
          <li v-for="i in 10" :key="i">
            上海迪士尼
          </li>
          <li>动物</li>
        </div>
        <div class="clean">
          清除历史搜索记录
        </div>
      </div>
      <div v-if="false" class="immediate-feedback">
        <div v-for="i in 15" :key="i" class="feedback-list">
          上海动物园
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.search-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;

  .search-input {
    width: 30rem;
    height: 2.5rem;
    padding: 0.6rem 1rem;
    font-size: 0.9rem;
    border: 1px solid #007bff;
    border-right: none;
    border-radius: 0.5rem 0 0 0.5rem;
  }
  .search-button {
    height: 2.5rem;
    padding: 0 20px;
    font-size: 0.9rem;
    background-color: #007bff;
    color: #fff;
    border: none;
    border-radius: 0 0.5rem 0.5rem 0;
    cursor: pointer;
  }
  .drop-down-card {
    z-index: 99;
    position: absolute;
    top: 2.3rem;
    left: 0.3rem;
    width: 20rem;
    max-height: 20rem;
    background-color: #fff;
    border-radius: 0.5rem;
    box-shadow:
      0 12px 20px rgba(0, 0, 0, 0.15),
      0 2px 6px rgba(0, 0, 0, 0.1);
    overflow: hidden;

    .search-history {
      padding: 0.5rem;
      .title {
        font-size: 0.8rem;
        color: #999;
        margin-bottom: 0.25rem;
        cursor: default;
      }
      .clean {
        font-size: 0.8rem;
        color: #999;
        margin-top: 0.25rem;
        cursor: pointer;

        &:hover {
          color: red;
          transition: 0.3s;
        }
      }
      .search-list {
        li {
          padding: 0.25rem 0;
          font-size: 0.9rem;
          cursor: pointer;
        }
      }
    }
    .immediate-feedback {
      padding: 0.5rem;
      .feedback-list {
        padding: 0.25rem 0;
        font-size: 0.9rem;
        cursor: pointer;
      }
    }
  }
}
</style>
