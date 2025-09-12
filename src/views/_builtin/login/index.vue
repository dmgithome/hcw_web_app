<template>
  <div class="relative flex-center wh-full flex-col">
    <img src="/highvalue/login-background.png" class="absolute inset-0 w-full h-full object-cover" />
    <dark-mode-switch
      :dark="theme.darkMode"
      class="absolute left-48px top-24px z-10 text-20px"
      @update:dark="theme.setDarkMode"
    />
    <div class="flex flex-col items-center gap-4 z-4">
      <div class="text-center mb-[-80px]" style="margin-top: 55px">
        <n-gradient-text
          :gradient="{
            from: '#CADFFF',
            to: '#1A469A'
          }"
          :size="28"
          style="font-size: 28px"
        >
          {{ systemName }}
        </n-gradient-text>
      </div>
      <div
        :bordered="false"
        size="large"
        class="!w-auto rounded-20px shadow-sm mt-30 relative"
        :style="{
          width: '90vw !important',
          maxWidth: '780px',
          height: 'auto',
          minHeight: '400px',
          backgroundColor: 'transparent',
          boxShadow: 'none'
        }"
      >
        <img src="/highvalue/login_x1.png" class="absolute inset-0 w-full h-full object-cover" />
        <!-- 缩小输入框容器宽度 -->
        <div class="w-[clamp(260px,80vw,325px)]" style="margin: 0 auto">
          <main class="pt-24px">
            <h3 class="text-18px text-primary font-medium">
              <n-gradient-text
                :gradient="{
                  from: '#CADFFF',
                  to: '#1A469A'
                }"
                :size="20"
                style="z-index: 9999 !important; position: relative"
              >
                {{ activeModule.label }}
              </n-gradient-text>
            </h3>
            <div :key="`container-${componentKey}`" class="pt-24px">
              <transition name="fade-slide" mode="out-in" appear>
                <component :is="activeModule.component" />
              </transition>
            </div>
          </main>
        </div>
      </div>

      <div
        :bordered="false"
        size="large"
        class="!w-auto rounded-20px shadow-sm relative"
        :style="{
          width: '90vw !important', // 保持与第一个卡片宽度一致
          maxWidth: '780px',
          height: 'auto',
          minHeight: '240px', // 降低最小高度
          backgroundColor: 'transparent',
          boxShadow: 'none',
          marginTop: '-6.5rem' // 调整顶部间距
        }"
      >
        <div class="w-full px-4" style="margin: 0 auto">
          <!-- <div class="w-[30vw] sm:w-[45vw]" style="margin: 0 auto; transform: translateX(-110px)"> -->
          <div class="alternative-login">
            <div class="divider">
              <span style="color: white !important; font-size: 20px">或使用其他方式登录</span>
            </div>
            <div class="login-methods flex justify-center">
              <div
                v-show="activeModule.key !== 'pwd-login' && enabledLoginMethods.includes('pwd-login')"
                class="login-method"
                @click="handleLoginModuleClick('pwd-login')"
              >
                <n-icon size="80">
                  <!-- 密码登录 -->
                  <img src="/highvalue/password(x1).png" alt="密码登录" style="width: 110px; height: 70px" />
                </n-icon>
                <span style="color: white !important">{{ loginModuleLabels['pwd-login'] }}</span>
              </div>

              <div
                v-show="activeModule.key !== 'face-login' && enabledLoginMethods.includes('face-login')"
                class="login-method"
                @click="handleLoginModuleClick('face-login')"
              >
                <n-icon size="80">
                  <!-- 人脸识别 -->
                  <img src="/highvalue/account(x1).png" alt="人脸识别" style="width: 110px; height: 70px" />
                </n-icon>
                <span style="color: white !important">{{ loginModuleLabels['face-login'] }}</span>
              </div>
              <div
                v-show="activeModule.key !== 'fingerprint-login' && enabledLoginMethods.includes('fingerprint-login')"
                class="login-method"
                @click="handleLoginModuleClick('fingerprint-login')"
              >
                <n-icon size="80">
                  <!-- 指静脉识别 -->
                  <img src="/highvalue/fingerprint(x1).png" alt="指静脉识别" style="width: 110px; height: 70px" />
                </n-icon>
                <span style="color: white !important">{{ loginModuleLabels['fingerprint-login'] }}</span>
              </div>
              <div
                v-show="activeModule.key !== 'nfc-login' && enabledLoginMethods.includes('nfc-login')"
                class="login-method"
                @click="handleLoginModuleClick('nfc-login')"
              >
                <n-icon size="80">
                  <!-- NFC识别 -->
                  <img src="/highvalue/nfc(x1).png" alt="NFC识别" style="width: 110px; height: 70px" />
                </n-icon>
                <span style="color: white !important">{{ loginModuleLabels['nfc-login'] }}</span>
              </div>
              <div
                v-show="activeModule.key !== 'fingermark-login' && enabledLoginMethods.includes('fingermark-login')"
                class="login-method"
                @click="handleLoginModuleClick('fingermark-login')"
              >
                <n-icon size="80">
                  <img src="/highvalue/fingerprint(x1).png" alt="指纹识别" style="width: 110px; height: 70px" />
                </n-icon>
                <span style="color: white !important">{{ loginModuleLabels['fingermark-login'] }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <login-bg :theme-color="bgThemeColor" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, watch, onBeforeUnmount } from 'vue';
import type { Component } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { FingerPrintOutline, PersonCircleOutline, WifiOutline } from '@vicons/ionicons5';
import { loginModuleLabels } from '@/constants';
import { useThemeStore } from '@/store';
import { getColorPalette, mixColor } from '@/utils';
import { useSystemStore } from '@/store/modules/system';
import { useVeinStore } from '@/store/modules/vein';
import { $t } from '@/locales';
// 移除LoginBg的导入
import { PwdLogin, ResetPwd, FaceLogin, FingerprintLogin, FingermarkLogin, NFCLogin } from './components';
import CameraDisplay from './components/CameraDisplay.vue';
const router = useRouter();

interface Props {
  /** 登录模块分类 */
  module: UnionKey.LoginModule;
}

const props = defineProps<Props>();

const theme = useThemeStore();

interface LoginModule {
  key: UnionKey.LoginModule;
  label: string;
  component: Component;
}

const modules: LoginModule[] = [
  {
    key: 'pwd-login',
    label: loginModuleLabels['pwd-login'],
    component: PwdLogin
  },
  {
    key: 'fingerprint-login',
    label: loginModuleLabels['fingerprint-login'],
    component: FingerprintLogin
  },
  {
    key: 'face-login',
    label: loginModuleLabels['face-login'],
    component: FaceLogin
  },
  {
    key: 'reset-pwd',
    label: loginModuleLabels['reset-pwd'],
    component: ResetPwd
  },
  {
    key: 'reset-pwd',
    label: loginModuleLabels['reset-pwd'],
    component: ResetPwd
  },
  {
    key: 'fingermark-login',
    label: loginModuleLabels['fingermark-login'],
    component: FingermarkLogin
  },
  // 添加NFC登录模块
  {
    key: 'nfc-login',
    label: loginModuleLabels['nfc-login'],
    component: NFCLogin
  }
];

// 使用 ref 维护当前活动模块的 key
const activeModuleKey = ref<UnionKey.LoginModule>(props.module);

// 添加组件key用于强制重新渲染
const componentKey = ref(0);

// 控制组件是否应该渲染
const shouldRenderComponent = ref(true);

const activeModule = computed(() => {
  const findItem = modules.find(item => item.key === activeModuleKey.value);
  return findItem || modules[0];
});

const bgThemeColor = computed(() => (theme.darkMode ? getColorPalette(theme.themeColor, 7) : theme.themeColor));

const bgColor = computed(() => {
  const COLOR_WHITE = '#ffffff';
  const ratio = theme.darkMode ? 0.5 : 0.2;
  return mixColor(COLOR_WHITE, theme.themeColor, ratio);
});

// 新增语音播报函数
const speakText = () => {
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance($t('page.login.nfcLogin.tips'));
  synth.speak(utterance);
};

// 处理登录模块点击事件
const systemStore = useSystemStore();
const veinStore = useVeinStore();
const route = useRoute();
const systemName = computed(() => systemStore.systemSettings?.systemName || '智能柜管理系统');
const enabledLoginMethods = ref<string[]>(['pwd-login']); // 默认包含密码登录

onMounted(async () => {
  await systemStore.initSystemSettings();
  systemStore.initBusinessSettings();

  // 切换到指静脉登录，激活检测
  veinStore.activateDetection();

  document.title = systemStore.systemSettings?.systemName || '智能柜管理系统';
  if (systemStore.systemSettings?.systemLoginMethods) {
    enabledLoginMethods.value = [
      ...enabledLoginMethods.value,
      ...systemStore.systemSettings.systemLoginMethods
        .map(method => {
          switch (method) {
            case 'face':
              return 'face-login';
            case 'finger':
              return 'fingermark-login';
            case 'vein':
              return 'fingerprint-login';
            case 'nfc':
              return 'nfc-login';
            default:
              return '';
          }
        })
        .filter(Boolean)
    ];
  }
});

// 监听活动模块变化，控制指静脉检测和人脸登录资源清理
watch(
  activeModuleKey,
  (newKey, oldKey) => {
    console.log(`🔄 登录方式切换: ${oldKey} → ${newKey}`);

    // 处理人脸登录的特殊清理逻辑
    if (oldKey === 'face-login' && newKey !== 'face-login') {
      console.log('🎥 从人脸登录切换，开始彻底重建组件渲染');

      // 第一步：立即停止组件渲染
      shouldRenderComponent.value = false;
      console.log('🔄 已停止组件渲染');
    }

    // 处理指静脉检测
    // if (newKey === 'fingerprint-login') {
    // 	veinStore.activateDetection();
    // } else if (oldKey === 'fingerprint-login') {
    // 	veinStore.deactivateDetection();
    // }

    // 重置登录状态
  },
  { immediate: true }
);

// 监听路由变化，确保离开登录页面时停止检测
watch(
  () => route.name,
  newRouteName => {
    if (newRouteName !== 'login') {
      console.log('离开登录页面，停用指静脉检测');
      veinStore.deactivateDetection();
    }
  }
);

// 监听人脸登录清理完成事件
onMounted(() => {
  // 监听人脸登录组件的清理完成事件
  window.addEventListener('face-login-cleanup-complete', handleFaceLoginCleanupComplete);
  window.addEventListener('face-login-final-cleanup', handleFaceLoginFinalCleanup);
});

// 处理人脸登录清理完成
const handleFaceLoginCleanupComplete = () => {
  console.log('📢 收到人脸登录清理完成通知，强制更新页面');
  // 强制触发页面重新渲染
  setTimeout(() => {
    const event = new Event('resize');
    window.dispatchEvent(event);
    // 强制重新计算布局
    document.body.style.display = 'none';
    document.body.offsetHeight; // 触发重排
    document.body.style.display = '';
  }, 50);
};

// 处理人脸登录最终清理完成
const handleFaceLoginFinalCleanup = () => {
  console.log('📢 收到人脸登录最终清理完成通知，彻底重建组件');

  // 彻底重建组件渲染
  shouldRenderComponent.value = false;
  console.log('🔄 停止组件渲染以进行彻底重建');

  setTimeout(() => {
    componentKey.value += 1;
    shouldRenderComponent.value = true;
    console.log(`🔄 最终清理后组件重建完成，key更新为: ${componentKey.value}`);

    // 延迟再次确保组件正常渲染
    setTimeout(() => {
      shouldRenderComponent.value = false;
      setTimeout(() => {
        // componentKey.value += 1;
        shouldRenderComponent.value = true;
        console.log(`🔄 延迟后组件key再次更新为: ${componentKey.value}`);
      }, 50);

      // 强制DOM重新计算
      const loginContainer = document.querySelector('.pt-24px');
      if (loginContainer) {
        loginContainer.style.display = 'none';
        loginContainer.offsetHeight; // 触发重排
        loginContainer.style.display = '';
      }
    }, 100);
  }, 100);
};

// 组件卸载时确保停止检测
onBeforeUnmount(() => {
  console.log('登录组件卸载，停用指静脉检测');
  veinStore.deactivateDetection();
  // 移除事件监听器
  window.removeEventListener('face-login-cleanup-complete', handleFaceLoginCleanupComplete);
  window.removeEventListener('face-login-final-cleanup', handleFaceLoginFinalCleanup);
});

// 修改handleLoginModuleClick函数
const handleLoginModuleClick = (moduleKey: UnionKey.LoginModule) => {
  if (enabledLoginMethods.value.includes(moduleKey)) {
    // 如果切换到指静脉登录，激活检测
    if (moduleKey === 'fingerprint-login') {
      veinStore.activateDetection();
    } else {
      // 如果切换到其他登录方式，停用指静脉检测
      veinStore.deactivateDetection();
    }
    activeModuleKey.value = moduleKey;
  }
};

const handleLogout = () => {
  const exitPage = systemStore.systemSettings?.systemExitLoginDisplayPage || 'loginpage';
  if (exitPage === 'homepage') {
    router.push('/');
  } else {
    // 默认显示登录页
    router.push('/login');
  }
};
</script>

<style scoped>
/* 定义主题色变量 */

:root {
  --primary-color: #60a5fa;
  /* 默认主题色 */
  --primary-dark-color: #3b82f6;
  --primary-light-color: #93c5fd;
  --text-color: #9ca3af;
  --hover-bg-color: rgba(59, 130, 246, 0.15);
}

/* 如果是深色模式，调整主题色 */
.dark-mode {
  --primary-color: #3b82f6;
  --primary-dark-color: #2563eb;
  --primary-light-color: #60a5fa;
  --text-color: #e5e7eb;
  --hover-bg-color: rgba(37, 99, 235, 0.15);
}

.divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 2rem 0;
  color: var(--text-color);
  font-size: 1.1rem;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid rgba(var(--primary-color), 0.2);
}

.login-methods {
  display: flex;
  flex-wrap: wrap;
  /* 改为不换行 */
  justify-content: center;
  gap: 1rem;
  padding: 1rem;
  width: 100%;
  /* 添加宽度100% */
  overflow-x: auto;
  /* 添加水平滚动 */
}

.login-method {
  min-width: 80px;
  width: 20vw;
  max-width: 120px;
  flex-shrink: 0;
  /* 防止缩小 */

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.8rem;
  cursor: pointer;
  transition: all 0.3s;
  padding: 1rem;
  border-radius: 12px;
  min-width: 100px;
  background: rgba(31, 41, 55, 0.4);
  border: 1px solid rgba(var(--primary-color), 0.2);
}

.login-method .n-icon {
  font-size: 2rem !important;
  color: var(--primary-color);
  transition: all 0.3s;
  height: 2em;
  width: 2em;
}

.login-method span {
  font-size: 1rem;
  color: var(--text-color);
  transition: all 0.3s;
}

.login-method:hover {
  background: var(--hover-bg-color);
  border-color: rgba(var(--primary-color), 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(var(--primary-dark-color), 0.2);
}

.login-method:hover .n-icon {
  color: var(--primary-light-color);
  transform: scale(1.1);
}

.login-method:hover span {
  color: var(--text-color);
}

:deep(.n-form-item-label) {
  font-size: 1.1rem !important;
  color: #e5e7eb !important;
}

:deep(.n-input-wrapper) {
  border-radius: 8px !important;
  background-color: transparent !important;
  box-shadow: none !important;
}

:deep(.n-input) {
  background-color: transparent !important;
  color: white !important;
}

:deep(.n-input__input-el) {
  color: white !important;
}

:deep(.n-input__placeholder) {
  color: rgba(255, 255, 255, 0.7) !important;
}

/* 添加表单验证反馈样式，确保错误提示能够正常显示 */
:deep(.n-form-item-feedback-wrapper) {
  position: relative !important;
  z-index: 999 !important;
  border-radius: 4px !important;
  padding: 4px 8px !important;
  margin-top: 4px !important;
}

:deep(.n-form-item-feedback) {
  color: #ff6b6b !important;
  font-size: 12px !important;
  line-height: 1.4 !important;
  visibility: visible !important;
  opacity: 1 !important;
  display: block !important;
  position: relative !important;
  z-index: 1000 !important;
}

/* 确保表单项有足够的空间显示错误提示 */
:deep(.n-form-item) {
  margin-bottom: 5px !important;
  min-height: 15px !important;
}

@keyframes rotate-slow {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@keyframes rotate-reverse {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(-360deg);
  }
}

@keyframes pulse {
  0% {
    transform: scale(0.9);
    opacity: 0.7;
  }

  100% {
    transform: scale(1.1);
    opacity: 1;
  }
}

@keyframes pulse-slow {
  0% {
    transform: scale(0.98);
    opacity: 0.6;
  }

  100% {
    transform: scale(1.02);
    opacity: 0.9;
  }
}

@keyframes scan-line {
  0% {
    transform: translateY(-500px);
  }

  50% {
    transform: translateY(500px);
  }

  100% {
    transform: translateY(-500px);
  }
}
</style>
