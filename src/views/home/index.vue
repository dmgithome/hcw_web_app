<template>
  <!-- 背景色从主题中获取theme -->
  <n-layout class="h-screen flex flex-col">
    <!-- Header -->
    <Header />
    <!-- Content Area -->
    <n-layout-content class="flex-1 p-4 bg-[#f0f2f5]">
      <n-grid :cols="4" :x-gap="16" :y-gap="16">
        <n-grid-item v-for="item in functions" :key="item.name">
          <n-card
            hoverable
            class="cursor-pointer transition-all duration-300 hover:shadow-lg"
            @click="handleFunctionClick(item)"
          >
            <template #cover>
              <div class="p-4 text-center">
                <n-icon :component="item.meta.icon" class="text-4xl text-blue-600" />
              </div>
            </template>
            <h3 class="text-center text-lg font-medium">{{ item.meta.title }}</h3>
          </n-card>
        </n-grid-item>
      </n-grid>

      <!-- Function Drawer -->
      <n-drawer v-model:show="showDrawer" style="width: 100%" placement="right" class="rounded-l-lg">
        <n-drawer-content :title="activeFunction?.meta.title">
          <template #header>
            <div style="display: flex">
              <n-button type="primary" class="mr-6 mt-5" @click="showDrawer = false">
                <n-icon>
                  <ArrowUndoSharp />
                </n-icon>
                返回首页
              </n-button>
              <!-- 子菜单 -->
              <n-tabs v-if="subMenus.length" v-model:value="activeTab" type="line">
                <n-tab v-for="menu in subMenus" :key="menu.name" :name="menu.name">
                  {{ menu.meta.title }}
                </n-tab>
              </n-tabs>
            </div>
          </template>
          <!-- 显示对应组件的内容 -->
          <component :is="activeComponent" v-if="hasSubComponents" />
          <div v-else>
            <!-- <n-empty description="暂无子组件内容" /> -->
            <component :is="activeTab"  />
          </div>
        </n-drawer-content>
      </n-drawer>
    </n-layout-content>
  </n-layout>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
// import { useRouter } from 'vue-router';
import { NIcon, NTab, NTabs } from 'naive-ui';
import {
  AlertFilled,
  FileSearchOutlined,
  ShoppingOutlined,
  PieChartOutlined,
  AppstoreOutlined,
  SettingFilled,
  SafetyCertificateFilled,
  UnlockFilled
} from '@vicons/antd';
import { ArrowUndoSharp } from '@vicons/ionicons5';
import dayjs from 'dayjs';
// import { useThemeStore } from '@/store';
import TakeRecord from '@/views/record/take/index.vue';
import ReturnRecord from '@/views/record/return/index.vue';
import PutRecord from '@/views/record/put/index.vue';
import ReturnStockRecord from '@/views/record/returnStock/index.vue';
import ApplyRecord from '@/views/record/apply/index.vue';
import TraceRecord from '@/views/record/trace/index.vue';
import SubcodeQuery from '@/views/inventory/subcode/index.vue';
import BatchQuery from '@/views/inventory/batch/index.vue';
import UniqueQuery from '@/views/inventory/unique/index.vue';
import TakeAlert from '@/views/alert/take/index.vue';
import InventoryAlert from '@/views/alert/inventory/index.vue';
import OvertakeAlert from '@/views/alert/overtake/index.vue';
import ExpiryAlert from '@/views/alert/expiry/index.vue';
import ApplyIndex from '@/views/apply/index.vue';

import DepartmentCabinet from '@/views/cabinet/department/index.vue';
import BusinessSetting from '@/views/cabinet/setting/index.vue';
import ConsumableDictionary from '@/views/cabinet/dictionary/index.vue';

import SinglePutManagement from '@/views/management/single/index.vue';
import NonePutManagement from '@/views/management/none/index.vue';
import ReturnManagement from '@/views/management/return/index.vue';
import InventoryManagement from '@/views/management/inventory/index.vue';

import SystemSetting from '@/views/system/setting/index.vue';
import UserManagement from '@/views/system/user/index.vue';
import InterfaceManagement from '@/views/system/interface/index.vue';
import ErrorRecord from '@/views/system/error/index.vue';


import Header from './component/Header.vue';

// const theme = useThemeStore();
// const message = useMessage();

// 功能列表配置
const functions = ref([
  {
    name: 'record',
    // 重定向到子菜单
    redirect: 'record_take',
    meta: {
      title: '记录查询',
      icon: FileSearchOutlined,
      component: 'RecordIndex'
    },
    children: [
      { name: 'record_take', meta: { title: '取用记录', component: TakeRecord } },
      { name: 'record_return', meta: { title: '归还记录', component: ReturnRecord } },
      { name: 'record_put', meta: { title: '上架入库记录', component: PutRecord } },
      { name: 'record_returnStock', meta: { title: '退库记录', component: ReturnStockRecord } },
      { name: 'record_apply', meta: { title: '申领记录', component: ApplyRecord } },
      { name: 'record_trace', meta: { title: '唯一码追溯', component: TraceRecord } }
    ]
  },
  {
    name: 'alert',
    redirect: 'alert_take',
    meta: {
      title: '预警',
      icon: AlertFilled,
      component: 'AlertIndex'
    },
    children: [
      { name: 'alert_take', meta: { title: '取用未归还预警', component: TakeAlert } },
      { name: 'alert_inventory', meta: { title: '库存预警', component: InventoryAlert } },
      { name: 'alert_expiry', meta: { title: '效期预警', component: ExpiryAlert } },
      { name: 'alert_overtake', meta: { title: '越权取用预警', component: OvertakeAlert } }
    ]
  },
  {
    name: 'apply',
    meta: {
      title: '科室申领',
      icon: ShoppingOutlined,
      component: ApplyIndex

    }
  },
  {
    name: 'inventory',
    redirect: 'inventory_department',
    meta: {
      title: '库存查询',
      icon: PieChartOutlined,
      component: 'InventoryIndex'
    },
    children: [
      { name: 'inventory_subcode', meta: { title: '按耗材子编码展示', component: SubcodeQuery } },
      { name: 'inventory_batch', meta: { title: '按批号展示', component: BatchQuery } },
      { name: 'inventory_unique', meta: { title: '按唯一码展示', component: UniqueQuery } }
    ]
  },
  {
    name: 'management',
    redirect: 'management_single',
    meta: {
      title: '库内管理',
      icon: AppstoreOutlined,
      component: 'ManagementIndex'
    },
    children: [
      { name: 'management_single', meta: { title: '有单入库', component: SinglePutManagement } },
      { name: 'management_none', meta: { title: '无单入库', component: NonePutManagement } },
      { name: 'management_return', meta: { title: '退库', component: ReturnManagement } },
      { name: 'management_inventory', meta: { title: '库存盘点', component: InventoryManagement } }
    ]
  },
  {
    name: 'cabinet',
    redirect: 'cabinet_business',
    meta: {
      title: '库柜设置',
      icon: SettingFilled,
      component: 'CabinetIndex'
    },
    children: [
      { name: 'cabinet_business', meta: { title: '业务设置', component: BusinessSetting } },
      { name: 'cabinet_consumable', meta: { title: '耗材字典', component: ConsumableDictionary } },
      { name: 'cabinet_department', meta: { title: '科室与货柜组', component: DepartmentCabinet } }
    ]
  },
  {
    name: 'system',
    redirect: 'system_setting',
    meta: {
      title: '系统管理',
      icon: SafetyCertificateFilled,
      component: 'SystemIndex'
    },
    children: [
      { name: 'system_setting', meta: { title: '系统设置', component: SystemSetting } },
      { name: 'system_user', meta: { title: '用户管理', component: UserManagement } },
      { name: 'system_interface', meta: { title: '接口管理', component: InterfaceManagement } },
      { name:'system_error', meta: { title: '异常记录查询', component: ErrorRecord } }
    ]
  },
  {
    name: 'open',
    meta: {
      title: '开门',
      icon: UnlockFilled,
      component: 'OpenIndex'
    }
  }
]);

// 抽屉控制
const showDrawer = ref(false);
const activeFunction = ref<any>(null);
const activeTab = ref('');

const subMenus = computed(() => activeFunction.value?.children || []);
const hasSubComponents = computed(() => subMenus.value.length > 0);
const activeComponent = computed(() => {
  if (hasSubComponents.value) {
    const found = subMenus.value.find((m: { name: string }) => m.name === activeTab.value);
    return found ? found.meta.component : subMenus.value[0]?.meta.component;
  }
  return activeFunction.value?.meta.component;
});

const handleFunctionClick = (item: any) => {
  activeFunction.value = item;
  console.log('item.name: ', item.name);

  activeTab.value = item.redirect || (item.children && item.children.length > 0 ? item.children[0].name : item.meta.component);
  showDrawer.value = true;
};

// 实时时间显示
const currentTime = ref('');
let timer: NodeJS.Timer;

onMounted(() => {
  timer = setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss');
  }, 1000);
});

onBeforeUnmount(() => {
  // 将 timer 显式转换为 number 类型
  clearInterval(timer as unknown as number);
});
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

/* 子菜单样式 */
.n-tabs {
  margin-top: 12px;
}
</style>
