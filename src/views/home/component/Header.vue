<template>
  <dark-mode-container class="global-header" :inverted="theme.header.inverted">
    <n-layout-header bordered class="px-4 flex items-center" :style="headerStyle">
      <div class="flex-1 flex items-center gap-4">
        <hover-container class="px-12px hover:bg-opacity-20 hover:bg-gray-500" :inverted="theme.header.inverted">
          <div class="relative w-full h-full flex items-center">
            <img
              v-if="!isDoorhomeRoute"
              src="/highvalue/userbackground.png"
              class="absolute inset-0 w-full h-full object-cover"
              decoding="async"
            />
            <div class="flex items-center relative z-10">
              <img src="/highvalue/account(x1).png" class="w-9 h-9" decoding="async" />
              <n-text :class="textClass" class="text-base mx-2" style="font-size: 16px !important">
                {{ userName }}
              </n-text>
            </div>
          </div>
        </hover-container>
        <n-button v-if="auth.userInfo?.userName" text class="p-0" @click="handleLogout">
          <div class="relative">
            <!-- 路由为doorhome时移除退出图片 -->
            <img v-if="!isDoorhomeRoute" src="/highvalue/exit.png" class="w-18 h-9" alt="退出登录" decoding="async" />
            <span :class="textClass" class="absolute inset-0 flex items-center justify-center" style="font-size: 14px">
              退出登录
            </span>
          </div>
        </n-button>
        <n-button v-else text class="p-0" @click="handleLogin">
          <div class="relative">
            <img
              v-if="!isDoorhomeRoute"
              src="/highvalue/login_x1.png"
              class="w-22 h-10 mt-1"
              style="margin-left: -13px"
              alt="登录"
              decoding="async"
            />
            <span
              :class="textClass"
              class="absolute inset-0 flex items-center justify-center"
              style="font-size: 14px; margin-left: -23px"
            >
              登录
            </span>
          </div>
        </n-button>
      </div>

      <h1 :class="titleClass" class="font-bold flex-1 text-center" style="font-size: 28px">
        {{ systemName }}
      </h1>

      <div class="flex-1 flex items-center justify-end gap-4">
        <TopStatusBar />
        <n-text :class="textClass" style="font-size: 18px">{{ currentTime }}</n-text>
      </div>
    </n-layout-header>
  </dark-mode-container>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import dayjs from 'dayjs';
import { useThemeStore, useAuthStore, useSystemStore } from '@/store';
// import type { DropdownOption } from "naive-ui";
import { useIconRender } from '@/composables';
// 添加路由引入
import DarkModeContainer from '@/components/common/dark-mode-container.vue';
import TopStatusBar from '@/components/common/top-status-bar.vue';

const router = useRouter();
// 添加当前路由对象
const route = useRoute();

const systemStore = useSystemStore();
// 修改systemName计算属性，根据当前路由动态显示标题
const systemName = computed(() => {
  // 判断当前路由是否为doorhome
  if (route.path === '/doorhome') {
    return '耗材屋管理系统';
  }
  return systemStore.systemSettings?.systemName || '智能柜管理系统';
});

const theme = useThemeStore();
const auth = useAuthStore();
const { iconRender } = useIconRender();

const currentTime = ref('');
const userRole = ref('管理员');
// 修改这一行，从 auth store 中获取用户信息
const userName = computed(() => {
  return auth.userInfo?.userName || '未登录';
});

let timer: number | undefined;
onMounted(() => {
  timer = window.setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss');
  }, 1000);
});

onBeforeUnmount(() => {
  if (timer) {
    window.clearInterval(timer);
  }
});

// const options: DropdownOption[] = [
// 	{
// 		label: "用户中心",
// 		key: "user-center",
// 		icon: iconRender({ icon: "carbon:user-avatar" }),
// 	},
// 	{
// 		type: "divider",
// 		key: "divider",
// 	},
// ];

type DropdownKey = 'user-center';

function handleDropdown(optionKey: string) {
  const key = optionKey as DropdownKey;
  switch (key) {
    case 'user-center':
      window.$dialog?.info({
        title: '用户中心',
        content: '这是用户中心的内容'
      });
      break;
    default:
      break;
  }
}
// 在script setup部分添加
const isLoggedIn = computed(() => Boolean(auth.userInfo?.userName));

defineExpose({
  isLoggedIn
});

// 修改handleLogout函数
function handleLogout() {
  window.$dialog?.info({
    title: '提示',
    content: '您确定要退出登录吗？',
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      //   const systemStore = useSystemStore();
      await systemStore.initSystemSettings();

      if (systemStore.systemSettings?.systemExitLoginDisplayPage === 'loginpage') {
        auth.resetAuthStore({ redirectToLogin: true }, 'manualogout');
        isLoggedIn.value = false;
      } else {
        auth.resetAuthStore({ redirectToLogin: false }, 'manualogout');
        isLoggedIn.value = false;
      }
    }
  });
}

// 新增的切换低值柜首页的方法
// const showLowValueLayout = ref(false);
// const emit = defineEmits(['toggleLayout']);

// const switchToLowValue = () => {
//   showLowValueLayout.value = !showLowValueLayout.value;
//   emit('toggleLayout', showLowValueLayout.value); // 传递当前状态值
// };
function handleLogin() {
  // 跳转到登录页面的逻辑
  router.push('/login');
}
// 添加路由判断计算属性
const isDoorhomeRoute = computed(() => route.path === '/doorhome');

// 动态header样式
const headerStyle = computed(() => ({
  height: '100%',
  background: isDoorhomeRoute.value ? 'white' : 'linear-gradient(135deg, #02122A 0%, #031939 100%)',
  borderColor: isDoorhomeRoute.value ? '#e5e7eb' : '#1a2b44'
}));

// 文本颜色class
const textClass = computed(() => (isDoorhomeRoute.value ? 'text-black' : 'text-white'));

// 标题样式class
const titleClass = computed(() =>
  isDoorhomeRoute.value ? 'text-black' : 'bg-gradient-to-r from-blue-100 to-blue-300 bg-clip-text text-transparent'
);
</script>

<style scoped>
.global-header {
  --header-height: 60px;
  height: var(--header-height);
  background: rgb(var(--primary-color));
}

/* 移动端/安卓端：让独立页面头部在安全区内固定显示 */
.global-header {
  position: sticky;
  top: env(safe-area-inset-top, 0px);
  z-index: 1000;
  width: 100%;
  padding-top: env(safe-area-inset-top, 0px);
}

.global-header {
  box-shadow: 0 1px 2px rgb(0 21 41 / 8%);
}

.toolbar {
  overflow: hidden;
  white-space: nowrap;
}

/* 添加primary按钮样式 */
.primary-btn {
  border: none !important;
  padding: 8px 16px;
  background-color: var(--primary-color) !important;
  color: white !important;
}

/* 移除原有边框样式 */
:deep(.n-button) {
  &.primary-btn {
    border-color: transparent !important;
  }
}
</style>
