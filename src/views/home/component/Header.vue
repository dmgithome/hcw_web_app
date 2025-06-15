<template>
	<dark-mode-container class="global-header" :inverted="theme.header.inverted">
		<n-layout-header
			bordered
			class="h-16 px-4 flex items-center justify-between"
			style="background: linear-gradient(135deg, #02122A 0%, #031939 100%) !important"
		>
			<div class="flex items-center gap-4">
				<n-dropdown :options="options" @select="handleDropdown">
					<hover-container 
						class="px-12px hover:bg-opacity-20 hover:bg-gray-500" 
						:inverted="theme.header.inverted"
						style="background-image: url('/src/assets/home/highvalue/userbackground.png'); background-size: cover;"
					>
						<img src="/src/assets/home/highvalue/user.png" class="w-8 h-8" />
						<n-text class="text-base mx-2 text-white">{{ userName }}</n-text>
					</hover-container>
				</n-dropdown>
				<n-button text @click="handleLogout" class="p-0">
				  <div class="relative">
				    <img 
				      src="/src/assets/home/highvalue/exit.png" 
				      class="w-19 h-8" 
				      alt="退出登录"
				    />
				    <span class="absolute inset-0 flex items-center justify-center text-white text-xs">退出登录</span>
				  </div>
				</n-button>
			</div>
			
			<h1
				class="text-xl font-bold bg-gradient-to-r from-blue-100 to-blue-300 bg-clip-text text-transparent"
			>
				智能柜管理系统
			</h1>
			
			<n-text class="text-gray-300 text-white">{{ currentTime }}</n-text>
		</n-layout-header>
	</dark-mode-container>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from "vue";
import DarkModeContainer from "@/components/common/dark-mode-container.vue";
import { useThemeStore, useAuthStore } from "@/store";
import dayjs from "dayjs";
import type { DropdownOption } from "naive-ui";
import { useIconRender } from "@/composables";

const theme = useThemeStore();
const auth = useAuthStore();
const { iconRender } = useIconRender();

const currentTime = ref("");
const userRole = ref("管理员");
// 修改这一行，从 auth store 中获取用户信息
const userName = computed(() => auth.userInfo?.userName || '');

let timer: number | undefined;
onMounted(() => {
	timer = window.setInterval(() => {
		currentTime.value = dayjs().format("YYYY-MM-DD HH:mm:ss");
	}, 1000);
});

onBeforeUnmount(() => {
	if (timer) {
		window.clearInterval(timer);
	}
});

const options: DropdownOption[] = [
	{
		label: "用户中心",
		key: "user-center",
		icon: iconRender({ icon: "carbon:user-avatar" }),
	},
	{
		type: "divider",
		key: "divider",
	},
];

type DropdownKey = "user-center";

function handleDropdown(optionKey: string) {
	const key = optionKey as DropdownKey;
	switch (key) {
		case "user-center":
			window.$dialog?.info({
				title: "用户中心",
				content: "这是用户中心的内容",
			});
			break;
		default:
			break;
	}
}
function handleLogout() {
  window.$dialog?.info({
    title: "提示",
    content: "您确定要退出登录吗？",
    positiveText: "确定",
    negativeText: "取消",
    onPositiveClick: () => {
      auth.resetAuthStore();
    },
  });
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
