<template>
  <div class="relative flex-center wh-full flex-col login-page">
    <img src="/highvalue/login-background.png" class="absolute inset-0 w-full h-full object-cover" decoding="async" />
    <transition name="fade">
      <div v-if="overlayVisible" class="login-overlay">
        <n-spin size="large" />
        <span class="login-overlay__text">{{ overlayText }}</span>
      </div>
    </transition>
    <dark-mode-switch :dark="theme.darkMode" class="login-dark-switch" @update:dark="theme.setDarkMode" />
    <div class="login-version"><AppVersion /></div>
    <div class="login-toolbar">
      <TopStatusBar />
      <n-button quaternary size="small" text-color="#ffffff" @click="showServerSettings = true">服务器设置</n-button>
    </div>
    <div class="flex flex-col items-center gap-4 z-4">
      <div class="login-title">
        <n-gradient-text
          :gradient="{
            from: '#cadfff',
            to: '#1a469a'
          }"
          :size="28"
        >
          {{ systemName }}
        </n-gradient-text>
      </div>
      <div class="login-card-wrap">
        <div
          :bordered="false"
          size="large"
          class="!w-auto rounded-20px shadow-sm relative"
          :style="{
            width: '90vw !important',
            maxWidth: '780px',
            height: 'auto',
            minHeight: '400px',
            backgroundColor: 'transparent',
            boxShadow: 'none'
          }"
        >
          <img src="/highvalue/login_x1.png" class="absolute inset-0 w-full h-full object-cover" decoding="async" />
          <!-- 缩小输入框容器宽度 -->
          <div class="w-[clamp(260px,80vw,325px)]" style="margin: 0 auto">
            <main class="pt-24px">
              <h3 class="text-18px text-primary font-medium">
                <n-gradient-text
                  :gradient="{ from: '#CADFFF', to: '#1A469A' }"
                  :size="20"
                  style="z-index: 9999 !important; position: relative"
                >
                  {{ activeModule.label }}
                </n-gradient-text>
              </h3>
              <div :key="`container-${componentKey}`" class="pt-24px">
                <transition :name="isAndroidBuild ? 'android-fade-fast' : 'fade-slide'" mode="out-in" appear>
                  <component :is="activeModule.component" />
                </transition>
              </div>
            </main>
          </div>

          <div v-if="showConnectivityBanner" class="connectivity-inline">
            <div class="inline-lines">
              <div class="inline-title banner-title">
                {{ bannerCopy.title }}
                <template v-if="lastCheckedAt">{{ formatTime(lastCheckedAt) }}</template>
              </div>
              <div class="inline-desc banner-desc">{{ bannerCopy.description }}</div>
            </div>
            <n-button size="small" secondary type="warning" :loading="networkStore.retrying" @click="handleRetry">
              {{ NETWORK_PROMPT.toastActions.retry }}
            </n-button>
          </div>
        </div>
      </div>

      <div
        :bordered="false"
        size="large"
        class="!w-auto rounded-20px shadow-sm relative login-methods-card"
        :style="{
          width: '90vw !important',
          maxWidth: '780px',
          height: 'auto',
          minHeight: '220px',
          backgroundColor: 'transparent',
          boxShadow: 'none'
        }"
      >
        <div class="w-full px-4 login-methods-inner">
          <div class="alternative-login">
            <div class="login-methods flex justify-center">
              <div
                v-show="activeModule.key !== 'pwd-login' && enabledLoginMethods.includes('pwd-login')"
                class="login-method"
                @click="handleLoginModuleClick('pwd-login')"
              >
                <n-icon size="80">
                  <img
                    src="/highvalue/password(x1).png"
                    alt="密码登录"
                    style="width: 110px; height: 70px"
                    decoding="async"
                  />
                </n-icon>
                <span>{{ loginModuleLabels['pwd-login'] }}</span>
              </div>

              <div
                v-show="activeModule.key !== 'face-login' && enabledLoginMethods.includes('face-login')"
                class="login-method"
                @click="handleLoginModuleClick('face-login')"
              >
                <n-icon size="80">
                  <img
                    src="/highvalue/account(x1).png"
                    alt="人脸识别"
                    style="width: 110px; height: 70px"
                    decoding="async"
                  />
                </n-icon>
                <span>{{ loginModuleLabels['face-login'] }}</span>
              </div>
              <div
                v-show="activeModule.key !== 'fingerprint-login' && enabledLoginMethods.includes('fingerprint-login')"
                class="login-method"
                @click="handleLoginModuleClick('fingerprint-login')"
              >
                <n-icon size="80">
                  <img
                    src="/highvalue/fingerprint(x1).png"
                    alt="指静脉识别"
                    style="width: 110px; height: 70px"
                    decoding="async"
                  />
                </n-icon>
                <span>{{ loginModuleLabels['fingerprint-login'] }}</span>
              </div>
              <div
                v-show="activeModule.key !== 'nfc-login' && enabledLoginMethods.includes('nfc-login')"
                class="login-method login-method--primary"
                @click="handleLoginModuleClick('nfc-login')"
              >
                <n-icon size="80">
                  <img src="/highvalue/nfc(x1).png" alt="NFC识别" style="width: 110px; height: 70px" decoding="async" />
                </n-icon>
                <span>{{ loginModuleLabels['nfc-login'] }}</span>
              </div>
              <div
                v-show="activeModule.key !== 'fingermark-login' && enabledLoginMethods.includes('fingermark-login')"
                class="login-method"
                @click="handleLoginModuleClick('fingermark-login')"
              >
                <n-icon size="80">
                  <img
                    src="/highvalue/fingerprint(x1).png"
                    alt="指纹识别"
                    style="width: 110px; height: 70px"
                    decoding="async"
                  />
                </n-icon>
                <span>{{ loginModuleLabels['fingermark-login'] }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- 服务地址配置弹窗（仅手动打开，不自动） -->
      <ServerSettings v-model:visible="showServerSettings" @saved="handleRetry" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, watch, onBeforeUnmount } from 'vue';
import type { Component } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useDocumentVisibility } from '@vueuse/core';
import { loginModuleLabels } from '@/constants';
import { useAuthStore, useThemeStore } from '@/store';
import { getColorPalette, mixColor } from '@/utils';
import { NETWORK_PROMPT } from '@/constants/system';
import { useSystemStore } from '@/store/modules/system';
import { useVeinStore } from '@/store/modules/vein';
import { useNetworkStore } from '@/store/modules/network';
import { $t } from '@/locales';
import AppVersion from '@/components/common/app-version.vue';
import TopStatusBar from '@/components/common/top-status-bar.vue';
import { PwdLogin, ResetPwd, FaceLogin, FingerprintLogin, FingermarkLogin, NFCLogin } from './components';
import ServerSettings from './components/ServerSettings.vue';
import { useDriverHeartbeatStore } from '@/store/modules/driver-heartbeat';
import { useDeviceStore } from '@/store/modules/cabinet';
import { useMqttStore } from '@/store/mqtt';
import { recoverDriver } from '@/utils/mqtt/driver-recovery';
import { assertUpdateIdle } from '@/utils/update-guard';
import { useLoginRecovery } from './use-login-recovery';
const router = useRouter();

interface Props {
  /** 登录模块分类 */
  module: UnionKey.LoginModule;
}

const props = defineProps<Props>();

const theme = useThemeStore();
const authStore = useAuthStore();
const networkStore = useNetworkStore();
const handleRetry = useLoginRecovery(networkStore, useDocumentVisibility());
const bootLoading = ref(false);
const overlayVisible = computed(() => authStore.loginLoading || bootLoading.value);
const overlayText = computed(() => (authStore.loginLoading ? '正在登录，请稍候…' : NETWORK_PROMPT.retrying));
const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';

type OfflineReason = 'browser' | 'request-timeout' | 'manual' | 'server' | 'unknown';
type BannerStatus = 'online' | 'network-offline' | 'server-unreachable' | 'timeout' | 'unknown';
const statusKey = computed<BannerStatus>(() => {
  if (!networkStore.isOffline) return 'online';
  const r = networkStore.reason as OfflineReason;
  switch (r) {
    case 'browser':
      return 'network-offline';
    case 'request-timeout':
      return 'timeout';
    case 'server':
    case 'manual':
      return 'server-unreachable';
    default:
      return 'unknown';
  }
});
const showConnectivityBanner = computed(() =>
  ['network-offline', 'server-unreachable', 'timeout'].includes(statusKey.value)
);
const bannerCopy = computed(
  () =>
    NETWORK_PROMPT.failure[statusKey.value as 'network-offline' | 'server-unreachable' | 'timeout'] ||
    NETWORK_PROMPT.failure.unknown
);
const lastCheckedAt = computed(() => networkStore.lastChangeAt);
function formatTime(ts: number | null) {
  if (!ts) return '';
  const d = new Date(ts);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// 取消宽度测量：提示文本贴合登录框内部，不占用额外高度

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
const showServerSettings = ref(false);
const heartbeats = useDriverHeartbeatStore();
const cabinet = useDeviceStore();
const broker = useMqttStore();
watch(() => heartbeats.now, now => {
  // 仅 117 的本地壳支持此功能。保持旧壳、浏览器和登录后业务页面原有行为。
  if (broker.config?.host !== '172.25.5.250' || route.name !== 'login') return;
  const status = heartbeats.view(cabinet.getMainCabinet.macAddress);
  const idle = status.timedOut && !document.hidden && !overlayVisible.value && !networkStore.isOffline &&
    !showServerSettings.value && !document.querySelector('input:focus, textarea:focus, [role="dialog"]') &&
    !Array.from(document.querySelectorAll<HTMLInputElement>('input:not([type="hidden"]), textarea'))
      .some(field => field.value && field.offsetWidth);
  if (idle) {
    try {
      assertUpdateIdle();
    } catch {
      return;
    }
  }
  void recoverDriver(status, idle, broker.isConnected, now);
});
// 取消全局 Toast 提示节流逻辑

function syncLoginMethods() {
  const defaults = new Set<string>(['pwd-login']);
  const methods = systemStore.systemSettings?.systemLoginMethods;
  if (Array.isArray(methods) && methods.length > 0) {
    methods.forEach(method => {
      switch (method) {
        case 'face':
          defaults.add('face-login');
          break;
        case 'finger':
          defaults.add('fingermark-login');
          break;
        case 'vein':
          defaults.add('fingerprint-login');
          break;
        case 'nfc':
          defaults.add('nfc-login');
          break;
        default:
          break;
      }
    });
  } else {
    ['fingerprint-login', 'fingermark-login', 'nfc-login', 'face-login'].forEach(item => defaults.add(item));
  }
  enabledLoginMethods.value = Array.from(defaults);
}

onMounted(async () => {
  syncLoginMethods();
  window.addEventListener('face-login-cleanup-complete', handleFaceLoginCleanupComplete);
  window.addEventListener('face-login-final-cleanup', handleFaceLoginFinalCleanup);
  bootLoading.value = true;
  try {
    await networkStore.retryConnectivity(undefined, 5000);
  } finally {
    bootLoading.value = false;
  }
});

// 监听活动模块变化，控制指静脉检测和人脸登录资源清理
watch(
  activeModuleKey,
  (newKey, oldKey) => {
    console.log(`🔄 登录方式切换: ${oldKey} → ${newKey}`);

    // 处理人脸登录的特殊清理逻辑
    if (oldKey === 'face-login' && newKey !== 'face-login') {
      console.log('🎥 从人脸登录切换，触发布局重计算');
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

// 移除自动探测相关的离线 watch，仅保留必要的指静脉控制在模块切换处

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
  setTimeout(() => {
    componentKey.value += 1;
    console.log(`🔄 最终清理后组件重建完成，key更新为: ${componentKey.value}`);
    // 强制DOM重新计算
    setTimeout(() => {
      const loginContainer = document.querySelector('.pt-24px');
      if (loginContainer) {
        (loginContainer as HTMLElement).style.display = 'none';
        // 触发重排
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        (loginContainer as HTMLElement).offsetHeight;
        (loginContainer as HTMLElement).style.display = '';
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

// 修改handleLoginModuleClick函数：不再依赖连通性就绪，允许自由切换；真实操作时由请求层面判错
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

// 不再对服务器设置弹窗做自动控制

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
/* 登录页整体背景：复用深蓝主题并叠加原有背景图 */
.login-page {
  background: var(--hcw-bg-main, linear-gradient(135deg, #02122a 0%, #031939 100%));
}

.login-dark-switch {
  position: absolute;
  left: 48px;
  top: 24px;
  z-index: 10;
}

.login-version {
  position: absolute;
  top: 22px;
  left: 90px;
  z-index: 10;
}
@media (max-width: 800px) {
  .login-version { left: 16px; top: 68px; }
}
.login-toolbar {
  position: absolute;
  right: 48px;
  top: 24px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 24px;
}

.login-title {
  margin-top: 88px;
  margin-bottom: 24px;
  text-align: center;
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

.offline-result {
  width: min(520px, 92vw);
  padding: 48px 24px;
}

/* 登录卡包裹容器：用于承载浮动提示条 */
.login-card-wrap {
  position: relative;
  width: min(780px, 92vw);
  margin: 30px auto 0;
}

.login-methods-inner {
  margin: 0 auto;
  max-width: 780px;
}

/* 浮动提示条：吸附登录卡底部，不挤占下方空间 */
/* 登录卡内部底部提示：不占高度，覆盖在卡底部内边距区域 */
.connectivity-inline {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  pointer-events: none;
}

.connectivity-inline .n-button {
  pointer-events: auto;
}

.inline-lines {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: center;
}

/* 登录页内联提示条样式 */
.connectivity-banner {
  width: min(780px, 92vw);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255, 170, 0, 0.1);
  border: 1px solid rgba(255, 170, 0, 0.35);
}
.banner-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.banner-title {
  color: #ffd27a;
  font-weight: 600;
}
.banner-desc {
  color: #f0e6cc;
  font-size: 12px;
}
.banner-actions {
  display: none;
}
.banner-time {
  color: #cbd5e1;
  font-size: 12px;
}

/* 四登录方式卡片容器：固定与登录卡之间的距离，避免提示条重叠 */
.login-methods-card {
  margin-top: 24px;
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
  padding: 1rem 1.25rem;
  border-radius: 12px;
  min-width: 100px;
  background: radial-gradient(circle at top, rgba(96, 165, 250, 0.25), transparent 55%), rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(96, 165, 250, 0.35);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.55);
}

.login-method .n-icon {
  font-size: 2rem !important;
  color: #60a5fa;
  transition: all 0.3s;
  height: 2em;
  width: 2em;
}

.login-method span {
  font-size: 1rem;
  color: var(--hcw-text-main, #e5e7eb);
  transition: all 0.3s;
}

.login-method:hover {
  background: radial-gradient(circle at top, rgba(147, 197, 253, 0.35), transparent 55%), rgba(15, 23, 42, 0.95);
  border-color: rgba(96, 165, 250, 0.75);
  transform: translateY(-2px);
  box-shadow: 0 14px 40px rgba(15, 23, 42, 0.7);
}

.login-method:hover .n-icon {
  color: #93c5fd;
  transform: scale(1.1);
}

.login-method:hover span {
  color: var(--hcw-text-main, #e5e7eb);
}

/* NFC 登录：默认强调光效，突出主推荐方式 */
.login-method--primary {
  border-color: rgba(96, 165, 250, 0.9);
  box-shadow: 0 0 30px rgba(56, 189, 248, 0.7);
}

.login-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(2px);
  z-index: 50;
  pointer-events: all;
}

:global(html.android-build) .login-overlay {
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

:global(html.android-build) .login-method--primary {
  box-shadow: 0 0 12px rgba(56, 189, 248, 0.45);
}

.login-overlay__text {
  margin-top: 16px;
  color: #ffffff;
  font-size: 16px;
  pointer-events: none;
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
