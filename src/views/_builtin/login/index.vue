<template>
  <div class="relative flex-center wh-full" :style="{ backgroundColor: bgColor }">
    <dark-mode-switch
      :dark="theme.darkMode"
      class="absolute left-48px top-24px z-3 text-20px"
      @update:dark="theme.setDarkMode"
    />
    <!-- Camera Display Component -->
    <!-- <camera-display class="z-4 rounded-20px shadow-sm"/> -->
    <n-card :bordered="false" size="large" class="z-4 !w-auto rounded-20px shadow-sm">
      <div class="w-300px sm:w-360px " style="margin: 0 auto;">
        <header class="flex-y-center justify-between">
          <system-logo class="text-64px text-primary" />
          <n-gradient-text type="primary" :size="28">{{ $t('system.title') }}</n-gradient-text>
        </header>
        <main class="pt-24px">
          <h3 class="text-18px text-primary font-medium">{{ activeModule.label }}</h3>
          <div class="pt-24px">
            <transition name="fade-slide" mode="out-in" appear>
              <component :is="activeModule.component" />
            </transition>
          </div>
        </main>
      </div>
      <div class="flex-y-center justify-between">
        <div class="alternative-login">
          <div class="divider">
            <span>或使用其他方式登录</span>
          </div>
          <div class="login-methods">
            <div class="login-method" @click="handleLoginModuleClick('pwd-login')" v-show="activeModule.key!== 'pwd-login'">
              <n-icon size="24">
                <!-- 账号登录 -->
                <PersonCircleOutline />
              </n-icon>
              <span>{{ loginModuleLabels['pwd-login'] }}</span>
            </div>
            <div class="login-method" @click="handleLoginModuleClick('face-login')" v-show="activeModule.key!== 'face-login'">
              <n-icon size="24">
                <!-- 人脸识别 -->
                
                <PersonCircleOutline /></n-icon>
              <span> {{ loginModuleLabels['face-login'] }}</span>
            </div>
            <div class="login-method" @click="handleLoginModuleClick('fingerprint-login')" v-show="activeModule.key !== 'fingerprint-login'">
              <n-icon size="24"><FingerPrintOutline /></n-icon>
              <span>{{ loginModuleLabels['fingerprint-login'] }}</span>
            </div>
            <div class="login-method" @click="speakText" v-show="activeModule.key !== 'nfc-login'">
              <n-icon size="24"><WifiOutline /></n-icon>
              <span>  {{ loginModuleLabels['nfc-login'] }}</span>
            </div>
          </div>
        </div>
      </div>
    </n-card>
    <login-bg :theme-color="bgThemeColor" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Component } from 'vue';
import { loginModuleLabels } from '@/constants';
import { useThemeStore } from '@/store';
import { getColorPalette, mixColor } from '@/utils';
import { $t } from '@/locales';
import { LoginBg, PwdLogin, ResetPwd, FaceLogin, FingerprintLogin } from './components';
import CameraDisplay from './components/CameraDisplay.vue';
import {
  
  FingerPrintOutline,
  PersonCircleOutline,
  WifiOutline,
} from "@vicons/ionicons5";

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
  { key: 'pwd-login', label: loginModuleLabels['pwd-login'], component: PwdLogin },
  { key: 'fingerprint-login', label: loginModuleLabels['fingerprint-login'], component: FingerprintLogin },
  { key: 'face-login', label: loginModuleLabels['face-login'], component: FaceLogin },
  { key: 'reset-pwd', label: loginModuleLabels['reset-pwd'], component: ResetPwd },
  { key: 'reset-pwd', label: loginModuleLabels['reset-pwd'], component: ResetPwd },
];

// 使用 ref 维护当前活动模块的 key
const activeModuleKey = ref<UnionKey.LoginModule>(props.module);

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
const handleLoginModuleClick = (moduleKey: UnionKey.LoginModule) => {
  activeModuleKey.value = moduleKey;
};
</script>

<style scoped>
/* 定义主题色变量 */
:root {
  --primary-color: #60A5FA; /* 默认主题色 */
  --primary-dark-color: #3B82F6;
  --primary-light-color: #93C5FD;
  --text-color: #9CA3AF;
  --hover-bg-color: rgba(59, 130, 246, 0.15);
}

/* 如果是深色模式，调整主题色 */
.dark-mode {
  --primary-color: #3B82F6;
  --primary-dark-color: #2563EB;
  --primary-light-color: #60A5FA;
  --text-color: #E5E7EB;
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
  content: "";
  flex: 1;
  border-bottom: 1px solid rgba(var(--primary-color), 0.2);
}

.login-methods {
  display: flex;
  justify-content: center;
  gap: 2.5rem;
  padding: 1rem;
}

.login-method {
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
  color: #E5E7EB !important;
}

:deep(.n-input-wrapper) {
  border-radius: 8px !important;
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
