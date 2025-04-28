<template>
  <!-- 背景色从主题中获取theme -->
  <n-layout class="h-screen flex flex-col" >
    <!-- Header -->
    <Header />
    <!-- Content Area -->
    <n-layout-content class="flex-1 p-4 bg-[#f0f2f5]">
      <n-grid :cols="4" :x-gap="16" :y-gap="16">
        <n-grid-item v-for="item in functions" :key="item.key">
          <n-card hoverable class="cursor-pointer transition-all duration-300 hover:shadow-lg"
            @click="handleFunctionClick(item)">
            <template #cover>
              <div class="p-4 text-center">
                <n-icon :component="item.icon" class="text-4xl text-blue-600" />
              </div>
            </template>
            <h3 class="text-center text-lg font-medium">{{ item.label }}</h3>
          </n-card>
        </n-grid-item>
      </n-grid>

      <!-- Function Drawer -->
      <n-drawer v-model:show="showDrawer" :width="502" placement="right" class="rounded-l-lg">
        <n-drawer-content :title="activeFunction?.label">
         <component :is="activeFunction?.component" />
        </n-drawer-content>
      </n-drawer>
    </n-layout-content>

    <!-- Footer -->
    <!-- <n-layout-footer class="h-12 flex items-center px-4 bg-[#001428]">
      <n-text class="text-gray-400">版本号：{{ systemVersion }}</n-text>
    </n-layout-footer> -->
  </n-layout>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { NIcon, useMessage } from 'naive-ui'
import { useRouter } from 'vue-router'
import Header from './component/Header.vue'
import { useThemeStore } from '@/store'
import {
  AlertFilled,          // 预警
  FileSearchOutlined,    // 记录查询
  ShoppingOutlined,      // 科室申领
  PieChartOutlined,      // 库存查询
  AppstoreOutlined,      // 库内管理
  SettingFilled,         // 库柜设置
  SafetyCertificateFilled, // 系统管理
  UnlockFilled          // 开门
} from '@vicons/antd'
import dayjs from 'dayjs'

const theme = useThemeStore()
// 功能列表配置
const functions = ref([
  { key: 'record', label: '记录查询', icon: FileSearchOutlined },
  { key: 'alert', label: '预警', icon: AlertFilled },
  { key: 'apply', label: '科室申领', icon: ShoppingOutlined },
  { key: 'inventory', label: '库存查询', icon: PieChartOutlined },
  { key: 'management', label: '库内管理', icon: AppstoreOutlined },
  { key: 'cabinet', label: '库柜设置', icon: SettingFilled },
  { key: 'system', label: '系统管理', icon: SafetyCertificateFilled },
  { key: 'open', label: '开门', icon: UnlockFilled }
])

// 抽屉控制
const showDrawer = ref(false)
const activeFunction = ref<any>(null)
const router = useRouter()

const handleFunctionClick = (item: any) => {
  activeFunction.value = item
  showDrawer.value = true
  // router.push(`/home/${item.key}`)
}

// 实时时间显示
const currentTime = ref('')
let timer: NodeJS.Timer

onMounted(() => {
  timer = setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
  }, 1000)
})

onBeforeUnmount(() => {
  // 将 timer 显式转换为 number 类型
  clearInterval(timer as unknown as number)
})

// 用户信息（需要从store获取）
const userRole = ref('管理员')
const userName = ref('张三')
const systemVersion = ref('V2.3.1')
</script>

<style scoped>

/* 竖屏优化 */
.n-layout {
  min-width: 1024px;
  max-height: 768px;
  /* 13寸竖屏典型分辨率 */
}

/* 功能卡片悬停动画 */
.n-card {
  transition: transform 0.3s;

  &:hover {
    transform: translateY(-5px);
  }
}

/* 科技感渐变边框 */
.n-layout-header {
  border-bottom: 1px solid rgba(0, 191, 255, 0.2);
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.15);
}
</style>