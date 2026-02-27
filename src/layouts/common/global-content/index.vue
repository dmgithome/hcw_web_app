<template>
  <router-view v-slot="{ Component, route }">
    <transition
      :name="isAndroidBuild ? 'android-fade-fast' : theme.pageAnimateMode"
      mode="out-in"
      :appear="true"
      @before-leave="handleBeforeLeave"
      @after-enter="handleAfterEnter"
    >
      <keep-alive :include="routeStore.cacheRoutes">
        <component
          :is="Component"
          v-if="app.reloadFlag"
          :key="route.fullPath"
          :class="{ 'p-16px': showPadding }"
          class="flex-grow bg-#f6f9f8 dark:bg-#101014 transition duration-300 ease-in-out"
        />
      </keep-alive>
    </transition>
  </router-view>
</template>

<script setup lang="ts">
import { useAppStore, useRouteStore, useThemeStore } from '@/store';

defineOptions({ name: 'GlobalContent' });

interface Props {
  /** 显示padding */
  showPadding?: boolean;
}

withDefaults(defineProps<Props>(), {
  showPadding: true
});

const app = useAppStore();
const theme = useThemeStore();
const routeStore = useRouteStore();

const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';

function handleBeforeLeave() {
  if (!isAndroidBuild) {
    app.setDisableMainXScroll(true);
  }
}

function handleAfterEnter() {
  if (!isAndroidBuild) {
    app.setDisableMainXScroll(false);
  }
}
</script>

<style scoped></style>
