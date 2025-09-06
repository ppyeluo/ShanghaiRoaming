import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import notyf from './plugins/notyf'
import router from './router'
import '@/style/reset.scss'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
app.use(notyf, {
  options: {
    duration: 5000,
    position: {
      x: 'right',
      y: 'bottom',
    },
  },
})

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
