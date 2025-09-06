<script setup lang="ts">
import { Icon } from '@iconify/vue'

const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="footer-container">
      <!-- 左侧导航 -->
      <div class="footer-section">
        <h3 class="footer-title">
          快速链接
        </h3>
        <ul class="footer-links">
          <li>
            <router-link to="/" class="footer-link">
              <Icon icon="mdi:home" class="link-icon" />
              <span>回到首页</span>
            </router-link>
          </li>
          <li>
            <router-link to="/" class="footer-link">
              <Icon icon="mdi:information" class="link-icon" />
              <span>关于我们</span>
            </router-link>
          </li>
          <li>
            <router-link to="/" class="footer-link">
              <Icon icon="mdi:email" class="link-icon" />
              <span>联系我们</span>
            </router-link>
          </li>
          <li>
            <router-link to="/" class="footer-link">
              <Icon icon="mdi:help-circle" class="link-icon" />
              <span>常见问题</span>
            </router-link>
          </li>
        </ul>
      </div>

      <div class="footer-section">
        <h3 class="footer-title">
          个人中心
        </h3>
        <ul class="footer-links">
          <li>
            <router-link to="/personalCenter/collect" class="footer-link">
              <Icon icon="mdi:heart" class="link-icon" />
              <span>我的收藏</span>
            </router-link>
          </li>
          <li>
            <router-link to="/personalCenter/comment" class="footer-link">
              <Icon icon="mdi:comment" class="link-icon" />
              <span>我的评论</span>
            </router-link>
          </li>
          <li>
            <router-link to="/personalCenter/question" class="footer-link">
              <Icon icon="mdi:chat-question" class="link-icon" />
              <span>我的问答</span>
            </router-link>
          </li>
          <li>
            <router-link to="/personalCenter/history" class="footer-link">
              <Icon icon="mdi:history" class="link-icon" />
              <span>浏览记录</span>
            </router-link>
          </li>
        </ul>
      </div>

      <!-- 右侧联系方式 -->
      <div class="footer-section">
        <h3 class="footer-title">
          联系方式
        </h3>
        <ul class="contact-info">
          <li>
            <Icon icon="mdi:phone" class="contact-icon" />
            <span>150-2880-1092</span>
          </li>
          <li>
            <Icon icon="mdi:email" class="contact-icon" />
            <span>3184182513@qq.com</span>
          </li>
          <li>
            <Icon icon="mdi:map-marker" class="contact-icon" />
            <span>上海市浦东新区金海路2360号</span>
          </li>
        </ul>

        <div class="social-links">
          <router-link to="/" class="social-icon wx" aria-label="微信">
            <Icon icon="mdi:wechat" />
          </router-link>
          <router-link to="/" class="social-icon qq" aria-label="QQ">
            <Icon icon="mdi:qqchat" />
          </router-link>
        </div>
      </div>
    </div>

    <div class="footer-bottom">
      <p>© {{ currentYear }} 上海第二工业大学 版权所有</p>
      <div class="legal-links">
        <router-link to="/">
          隐私政策
        </router-link>
        <span>|</span>
        <router-link to="/">
          服务条款
        </router-link>
        <span>|</span>
        <router-link to="/">
          网站地图
        </router-link>
      </div>
    </div>
  </footer>
</template>

<style scoped lang="scss">
.footer {
  background: linear-gradient(to bottom, transparent -100px, $purple 300px),
    linear-gradient(to right, $complementary-color, $orange);
  color: #fff;
  padding: 30px 0 10px;
  font-family: 'Helvetica Neue', Arial, sans-serif;

  .footer-container {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
    gap: 30px;
  }

  .footer-section {
    flex: 1;
    min-width: 200px;
    margin-bottom: 30px;
  }

  .footer-title {
    font-size: 1.2rem;
    font-weight: 600;
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 2px solid rgba(255, 255, 255, 0.1);
    position: relative;

    &::after {
      content: '';
      position: absolute;
      left: 0;
      bottom: -2px;
      width: 50px;
      height: 2px;
      background: $primary-color;
    }
  }

  .footer-links {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
      margin-bottom: 12px;
      transition: transform 0.3s ease;

      &:hover {
        transform: translateX(1px);
      }
    }
  }

  .footer-link {
    display: flex;
    align-items: center;
    color: #ecf0f1;
    text-decoration: none;
    font-size: 0.95rem;
    transition: color 0.3s ease;

    &:hover {
      color: $primary-color;
    }

    .link-icon {
      margin-right: 10px;
      font-size: 1.1rem;
    }
  }

  .contact-info {
    list-style: none;
    padding: 0;
    margin: 0 0 20px;

    li {
      display: flex;
      align-items: center;
      margin-bottom: 15px;
      font-size: 0.95rem;
      color: #ecf0f1;

      .contact-icon {
        margin-right: 10px;
        color: $primary-color;
        font-size: 1.2rem;
        min-width: 20px;
      }
    }
  }

  .social-links {
    display: flex;
    gap: 15px;
    margin-top: 20px;
  }

  .social-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    color: white;
    font-size: 1.2rem;
    transition: all 0.3s ease;

    &.wx {
      &:hover {
        background-color: #07c160;
        transform: translateY(-1px);
      }
    }
    &.qq {
      &:hover {
        background-color: #12b7f5;
        transform: translateY(-1px);
      }
    }
  }

  .footer-bottom {
    text-align: center;
    padding-top: 5px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    font-size: 0.85rem;
    color: #bdc3c7;

    p {
      margin: 0 0 10px;
    }
  }

  .legal-links {
    display: flex;
    justify-content: center;
    gap: 15px;
    flex-wrap: wrap;

    a {
      color: #bdc3c7;
      text-decoration: none;
      transition: color 0.3s;

      &:hover {
        color: $primary-color;
      }
    }

    span {
      color: rgba(255, 255, 255, 0.3);
    }
  }

  @media (max-width: 768px) {
    .footer-container {
      flex-direction: column;
      gap: 30px;
    }

    .footer-section {
      width: 100%;
    }

    .footer-title {
      font-size: 1.1rem;
    }

    .footer-link,
    .contact-info li {
      font-size: 0.9rem;
    }
  }
}
</style>
