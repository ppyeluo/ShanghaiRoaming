<script setup lang='ts'>
import Search from './search/index.vue'
</script>

<template>
  <div class="header-container">
    <header class="w">
      <div class="header">
        <router-link to="/" class="logo">
          <div class="bg" />
        </router-link>
        <Search />
      </div>
    </header>
  </div>
</template>

<style scoped lang='scss'>
.header-container {
  margin-top: 2rem;
  height: 4rem;
  margin-bottom: 1rem;

  header {
    height: 100%;
    .header {
      margin-left: 5rem;
      display: flex;
    }
    .logo {
      width: 12rem;
      height: 3rem;
      margin-right: 2rem;
      .bg {
        width: 100%;
        height: 100%;
        background: url('@/assets/logo.png') no-repeat center center/cover;
      }
    }
  }
}
</style>
