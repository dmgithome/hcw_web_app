<template>
    <dark-mode-container class="global-header" :inverted="theme.header.inverted">
        <n-layout-header bordered class="h-16 px-4 flex items-center justify-between">
            <div class="flex items-center gap-4">
                <h1 class="text-xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
                    智能柜管理系统
                </h1>

                <!-- <n-text class="text-gray-300 text-base">{{ userName }}</n-text> -->
                <n-dropdown :options="options" @select="handleDropdown">
                    <hover-container class="px-12px" :inverted="theme.header.inverted">
                        <icon-local-avatar class="text-32px" />
                        <!-- 间隔 2px -->
                        <n-text class=" text-base mx-2 " >{{ userName }}</n-text>
                        <!-- <n-tag type="info" size="medium" class="text-base">{{ userRole }}</n-tag> -->
                        <!-- <span class="pl-8px text-16px font-medium">{{ auth.userInfo.userName }}</span> -->
                    </hover-container>
                </n-dropdown>
            </div>
            <n-text class="text-gray-300">{{ currentTime }}</n-text>

        </n-layout-header>
    </dark-mode-container>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import DarkModeContainer from '@/components/common/dark-mode-container.vue'
import { useThemeStore, useAuthStore } from '@/store'
import dayjs from 'dayjs'
import type { DropdownOption } from 'naive-ui';
import { useIconRender } from '@/composables';

const theme = useThemeStore()
const auth = useAuthStore();
const { iconRender } = useIconRender();

const currentTime = ref('')
const userRole = ref('管理员')
const userName = ref('张三')

let timer: number | undefined
onMounted(() => {
    timer = window.setInterval(() => {
        currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
    }, 1000)
})

onBeforeUnmount(() => {
    if (timer) {
        window.clearInterval(timer)
    }
})

const options: DropdownOption[] = [
    {
        label: '用户中心',
        key: 'user-center',
        icon: iconRender({ icon: 'carbon:user-avatar' })
    },
    {
        type: 'divider',
        key: 'divider'
    },
    {
        label: '退出登录',
        key: 'logout',
        icon: iconRender({ icon: 'carbon:logout' })
    }
];

type DropdownKey = 'user-center' | 'logout';

function handleDropdown(optionKey: string) {
    const key = optionKey as DropdownKey;
    if (key === 'logout') {
        window.$dialog?.info({
            title: '提示',
            content: '您确定要退出登录吗？',
            positiveText: '确定',
            negativeText: '取消',
            onPositiveClick: () => {
                auth.resetAuthStore();
            }
        });
    }
}
</script>

<style scoped>
.global-header {
    --header-height: 60px;
    height: var(--header-height);
    background: rgb(var(--primary-color));
}

.global-header {
    box-shadow: 0 1px 2px rgb(0 21 41 / 8%);
}

.toolbar {
    overflow: hidden;
    white-space: nowrap;
}
</style>