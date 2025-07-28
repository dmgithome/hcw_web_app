<template>
	<dark-mode-container class="global-header" :inverted="theme.header.inverted">
		<n-layout-header
			bordered
			class="px-4 flex items-center"
			style="height: 100%;background: linear-gradient(135deg, #02122A 0%, #031939 100%) !important;border-color: #1a2b44;"
		>
			<div class="flex-1 flex items-center gap-4">
				<hover-container 
					class="px-12px hover:bg-opacity-20 hover:bg-gray-500" 
					:inverted="theme.header.inverted"
				>
					<div class="relative w-full h-full flex items-center">
						<img 
							src="/highvalue/userbackground.png" 
							class="absolute inset-0 w-full h-full object-cover"
						/>
						<div class="flex items-center relative z-10">
							<img src="/highvalue/account(x1).png" class="w-9 h-9" />
							<n-text class="text-base mx-2 text-white" style="font-size: 16px!important">{{ userName }}</n-text>
						</div>
					</div>
				</hover-container>
				<n-button 
					v-if="auth.userInfo?.userName" 
					text @click="handleLogout" 
					class="p-0"
				>
					<div class="relative">
						<img src="/highvalue/exit.png" class="w-18 h-9" alt="退出登录" />
						<span class="absolute inset-0 flex items-center justify-center text-white" style="font-size: 14px">退出登录</span>
					</div>
				</n-button>
				<n-button 
					v-else 
					text @click="handleLogin" 
					class="p-0"
				>
					<div class="relative">
						<img src="/highvalue/login_x1.png" class="w-22 h-10 mt-1" style="margin-left:-13px" alt="登录" />
						<span class="absolute inset-0 flex items-center justify-center text-white" style="font-size: 14px;margin-left:-23px">登录</span>
					</div>
				</n-button>
			</div>
			
			<h1
				class="font-bold bg-gradient-to-r from-blue-100 to-blue-300 bg-clip-text text-transparent flex-1 text-center"
				style="font-size: 28px"
			>
				{{ systemName }}
			</h1>
			
			<div class="flex-1 flex justify-end">
				<n-text class="text-gray-300 text-white" style="font-size: 18px">{{ currentTime }}</n-text>
			</div>
		</n-layout-header>
	</dark-mode-container>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from "vue";
import DarkModeContainer from "@/components/common/dark-mode-container.vue";
import { useThemeStore, useAuthStore,useSystemStore } from "@/store";
import dayjs from "dayjs";
// import type { DropdownOption } from "naive-ui";
import { useIconRender } from "@/composables";
import { useRouter } from "vue-router";

const router = useRouter();

const systemStore = useSystemStore();
const systemName = computed(() => systemStore.systemSettings?.systemName || '智能柜管理系统');

const theme = useThemeStore();
const auth = useAuthStore();
const { iconRender } = useIconRender();

const currentTime = ref("");
const userRole = ref("管理员");
// 修改这一行，从 auth store 中获取用户信息
const userName = computed(() => {
  return auth.userInfo?.userName || '未登录';
});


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
// 在script setup部分添加
const isLoggedIn = computed(() => !!auth.userInfo?.userName);

defineExpose({
  isLoggedIn
});

// 修改handleLogout函数
function handleLogout() {
  window.$dialog?.info({
    title: "提示",
    content: "您确定要退出登录吗？",
    positiveText: "确定",
    negativeText: "取消",
    onPositiveClick: async () => {
    //   const systemStore = useSystemStore();
      await systemStore.initSystemSettings();
      
      if (systemStore.systemSettings?.systemExitLoginDisplayPage === 'loginpage') {
        auth.resetAuthStore();
        isLoggedIn.value = false;
      } else {
        auth.resetAuthStore({ redirectToLogin: false });
        isLoggedIn.value = false;
      }
    },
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
