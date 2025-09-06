<script setup lang='ts'>
import { useUserStore } from '@/stores/user'

import { ArrowDown, ChatDotRound, Filter, House, Medal, MoonNight, Refresh, Star, Timer, VideoCamera } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'

import Avatar from './avatar/index.vue'

const userStore = useUserStore()
const router = useRouter()
</script>

<template>
  <header class="shr-header w">
    <section class="quick-access-bar">
      <div class="logo">
        <router-link to="/">
          <div class="bg" />
        </router-link>
      </div>
      <div class="links">
        <div class="avatar">
          <Avatar />
        </div>
        <div class="home" @click="router.push('/')">
          <House class="out-icon" style="width: 1.3em; height: 1.3em;" />
          <div class="out-text">
            首页
          </div>
        </div>
        <div class="vip">
          <Medal class="out-icon" style="width: 1.3em; height: 1.3em;" />
          <div class="out-text">
            VIP
          </div>
          <div class="vipcard">
            <div class="guoduqu" />
            <div class="header">
              VIP特权
            </div>
            <div class="content">
              <div class="li">
                <MoonNight class="icon" />
                <div class="text">
                  专属身份标识
                </div>
              </div>
              <div class="li">
                <Filter class="icon" />
                <div class="text">
                  热门景点优先看
                </div>
              </div>
              <div class="li">
                <Refresh class="icon" />
                <div class="text">
                  VIP专属加速
                </div>
              </div>
              <div class="li">
                <VideoCamera class="icon" />
                <div class="text">
                  隐藏攻略免费领
                </div>
              </div>
            </div>
            <div class="bottom">
              <div class="left">
                <div v-if="userStore.userInfo.vip" class="yes">
                  <div class="up">
                    您的VIP剩余不足一个月
                  </div>
                  <div class="dowm">
                    续费享9折优惠
                  </div>
                </div>
                <div v-else class="no">
                  <div class="up">
                    您的VIP已过期
                  </div>
                  <div class="dowm">
                    立即开通继续享受VIP特权
                  </div>
                </div>
              </div>
              <div class="right">
                <span>成为VIP</span>
              </div>
            </div>
          </div>
        </div>
        <!-- <div class="notice">
          <ChatDotRound class="out-icon" style="width: 1.3em; height: 1.3em;" />
          <div class="out-text">
            消息
          </div>
          <div class="number">
            9
          </div>
        </div> -->
        <div class="collect" @click="router.push('/personalCenter/collect')">
          <Star class="out-icon" style="width: 1.3em; height: 1.3em;" />
          <div class="out-text">
            收藏
          </div>
        </div>
        <div class="history" @click="router.push('/personalCenter/history')">
          <Timer class="out-icon" style="width: 1.3em; height: 1.3em;" />
          <div class="out-text">
            历史
          </div>
        </div>
        <!-- <div class="language">
          简体中文<ArrowDown style="width: 1em; height: 1em;" />
        </div> -->
      </div>
    </section>
  </header>
</template>

<style scoped lang='scss'>
.shr-header {
  .quick-access-bar {
    display: flex;
    align-items: end;
    justify-content: space-between;
    margin-top: 0.5rem;
    padding: 0.4rem 0;
    border-bottom: 1px solid #ddd;

    .logo {
      width: 12rem;
      height: 3rem;
      .bg {
        width: 100%;
        height: 100%;
        background: url('@/assets/logo.png') no-repeat center center/cover;
      }
    }
    .links {
      display: flex;
      align-items: center;
      gap: 1rem;
      .vip {
        position: relative;
        &:hover {
          .vipcard {
            display: flex;
          }
        }
        .vipcard {
          position: absolute;
          top: 3rem;
          left: -10rem;
          z-index: 90;
          background-color: white;
          width: fit-content;
          display: flex;
          flex-direction: column;
          padding: 1rem;
          border-radius: 0.5rem;
          display: none;
          box-shadow:
            0 12px 20px rgba(0, 0, 0, 0.15),
            0 2px 6px rgba(0, 0, 0, 0.1);
          .guoduqu {
            position: absolute;
            top: -1rem;
            left: 0;
            width: 100%;
            height: 1rem;
            background-color: transparent;
          }
          &:hover {
            display: flex;
          }
          .header {
            font-size: 1.2rem;
            font-weight: bold;
          }
          .content {
            display: grid;
            grid-template-columns: 1fr 1fr;
            padding: 1rem 0;
            padding-left: 0.4rem;
            .li {
              white-space: nowrap;
              display: flex;
              align-items: center;
              padding: 0.3rem 0;
              .icon {
                width: 1.3rem;
                height: 1.3rem;
                margin-right: 0.2rem;
              }
              .text {
                font-size: 1rem;
              }
            }
          }
          .bottom {
            padding: 1rem;
            display: flex;
            justify-content: space-between;
            white-space: nowrap;
            border-radius: 0.5rem;
            background-color: rgba($color: $primary-color, $alpha: 0.2);
            .left {
              color: $primary-color;
              line-height: 1.2;
              .up {
                font-size: 1rem;
                font-weight: 800;
              }
              .down {
                font-size: 0.9rem;
              }
            }
            .right {
              position: relative;
              background-color: $primary-color;
              color: white;
              width: 7rem;
              padding: 0.5rem 1.5rem;
              border-radius: 0.3rem;
              margin-left: 1rem;
              span {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
              }
            }
          }
        }
      }
      .home,
      .vip,
      .notice,
      .collect,
      .history {
        position: relative;
        color: #444;
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
        &:hover {
          .out-text {
            color: $primary-color;
          }
          .out-icon {
            color: $primary-color;
          }
        }
        .out-text {
          margin-top: 0.2em;
          font-size: 0.85rem;
        }
        .out-icon {
          font-size: 0.9rem;
        }
        .number {
          position: absolute;
          top: -0.3rem;
          right: -0.3rem;
          background-color: rgba($color: $primary-color, $alpha: 0.7);
          padding: 0.2rem 0.3rem;
          border-radius: 0.5rem;
          font-size: 0.8rem;
          color: white;
        }
      }
      .language {
        color: #444;
        cursor: pointer;
      }
    }
  }
}
</style>
