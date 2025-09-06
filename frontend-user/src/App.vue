<script setup lang="ts">
import Footer from '@/components/footer/index.vue'
import SHRHeader from '@/components/shrHeader/index.vue'
</script>

<template>
  <div class="app-container">
    <main class="main-content">
      <SHRHeader />
      <router-view />
    </main>
    <Footer />
  </div>
</template>

<style scoped lang="scss">
.app-container {
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  .main-content {
    flex: 1;
  }
}
</style>
