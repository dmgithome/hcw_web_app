<template>
  <!-- 背景色从主题中获取theme -->
  <n-layout class="h-screen flex flex-col">
    <!-- Header -->
    <Header />
    <!-- Content Area -->
    <n-layout-content class="flex-1 p-4 bg-[#f0f2f5]">
      <n-grid :cols="4" :x-gap="16" :y-gap="16">
        <n-grid-item v-for="item in functions" :key="item.name">
            <n-card hoverable class="cursor-pointer transition-all duration-300 hover:shadow-lg"
              @click="handleFunctionClick(item)">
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
            <component :is="activeTab" />
            <component :is="activeTab" />
          </div>
        </n-drawer-content>
      </n-drawer>
      <!-- <n-button @click="toggleAutoTest" type="warning" class="fixed bottom-4 right-44 z-50">
        {{ isTesting ? '停止测试' : '开始自动测试' }}
      </n-button> -->
      <!-- <n-button @click="toggleAutoTest" type="warning" class="fixed bottom-4 right-44 z-50">
        {{ isTesting ? '停止测试' : '开始自动测试' }}
      </n-button> -->
    </n-layout-content>
    <InventoryDialog :visible="showInventory" :inventory-data="inventoryResult"
      @update:visible="val => showInventory = val" @update:inventory-data="val => inStockCabinet = val" />
    <InventoryDialog :visible="showInventory" :inventory-data="inventoryResult"
      @update:visible="val => showInventory = val" @update:inventory-data="val => inStockCabinet = val" />
  </n-layout>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '~/src/store';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { inventoryApiByIP, consumeOrReturnConsumablesApi } from '@/service/api';
import { ManagementTakeOrReturn } from '@/typings/stock.d';

// import { useRouter } from 'vue-router';
import { NIcon, NTab, NTabs, useMessage } from 'naive-ui';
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
import InventoryDialog from './component/inventoryDialog.vue'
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


const isTesting = ref(false)
let testTimer: NodeJS.Timeout | null = null

// 在顶部添加MAC地址生成器
const generateRandomMAC = () => {
  const hexDigits = '0123456789ABCDEF';
  return Array.from({ length: 6 }, () =>
    `${hexDigits[Math.floor(Math.random() * 16)]}${hexDigits[Math.floor(Math.random() * 16)]}`
  ).join(':');
}

// 修改后的自动测试方法
const toggleAutoTest = () => {
  isTesting.value = !isTesting.value
  if (isTesting.value) {
    testTimer = setInterval(() => {
      const randomMAC = generateRandomMAC();
      handleInventoryResult(randomMAC);
    }, 4000)
  } else {
    if (testTimer) {
      clearInterval(testTimer)
      testTimer = null
    }
  }
}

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
      title: '入库退库',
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
      { name: 'system_error', meta: { title: '异常记录查询', component: ErrorRecord } }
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
const showInventory = ref(false)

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

// 订阅mqtt 消息
const mqttStore = useMqttStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const authStore = useAuthStore();
const message = useMessage();



// 记录所有在盘点的货柜信息
const inStockCabinet = ref<Record<string, {
  MAC: string; //货柜MAC地址
  loginTime: string; //登录时间
  openDoorTime: string; //开门时间
  closeDoorTime: string; //关门时间
  // 耗材列表
  userID: number; //用户ID
  RFID: string[]; // RFID 卡号列表
}>>(); //key-userID： 货柜MAC地址-userID

// 记录盘点并返回数据信息列表
const inventoryResult = ref<Record<string, {
  MAC: string; //货柜MAC地址
  cabinetID: number; // 库柜ID
  cabinetName: string; // 库柜名称
  openDoorTime: string; //开门时间
  closeDoorTime: string; //关门时间
  // 耗材列表
  userID: number; //用户ID
  RFID: ManagementTakeOrReturn.consumeOrReturnConsumablesResponseData; // RFID 卡号列表
}>>({
  // 初始化一个空对象，避免undefined错误

})


function handleMqttMessage() {
  // 盘点到的标签
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload) => {
    // 盘点消息中的MAC 是否已经在inStockCabinet 中，如果在判断该EPC是否在该MAC的列表中，如果不在则添加；如果MAC不在inStockCabinet 中，则添加该MAC和EPC
    const { EPC, MAC } = payload;
    // 判断当前系统是否处于盘点状态
    if (systemStore.inventoryType !== "other") {
      console.log("当前状态并非处于取用或归还状态，当前处于：" + systemStore.inventoryType)
      return;
    }

    if (inStockCabinet.value && inStockCabinet.value[MAC]) {
      if (!inStockCabinet.value[MAC].RFID.includes(EPC)) {
        inStockCabinet.value[MAC].RFID.push(EPC);
        // 打开dialog组件
        // showInventory.value = true;
      }
    } else {
      // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象
      if (!inStockCabinet.value) {
        inStockCabinet.value = {};
      }
      inStockCabinet.value[MAC].RFID = [EPC];
    }

  })



  // 监听停止盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
    const { MAC } = payload;
    //  将这个消息从inStockCabinet 添加到diviceStore 中
    if (inStockCabinet.value && inStockCabinet.value[MAC]) {
      // 发送请求
      // deviceStore.updateCabinetLoginInfo(MAC, inStockCabinet.value[MAC]);
      // delete inStockCabinet.value[MAC];
      let cabinet = deviceStore.getDeviceByIP(MAC)
      let { data, error } = await consumeOrReturnConsumablesApi({
        list: [
          {
            userID: Number(authStore.userInfo.userId),
            cabinetID: Number(cabinet.id),
            openDoorTime: inStockCabinet.value?.[MAC]?.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
            closeDoorTime: inStockCabinet.value?.[MAC]?.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
            dataList: inStockCabinet.value?.[MAC]?.RFID || []
          }
        ]
      })
      if (error) {
        message.error("获取")
        return
      }

      // 判断dialog 是都已经打开，如果打开只传数据，不做其他操作，如果没有打开则打开dialog,并传数据
      // 原代码中 `showInventory.value && showInventory.value === false` 存在逻辑问题，这里修正为判断是否为 false
      if (showInventory.value === false) {
        // 传输数据
        showInventory.value = true;
      }
      if (!inventoryResult.value) {
        inventoryResult.value = {};
      }
      inventoryResult.value[cabinet.name! || '未知'] = {
        MAC: MAC,
        cabinetID: Number(cabinet.id),
        cabinetName: cabinet.name || '未知',
        openDoorTime: inStockCabinet.value[MAC].openDoorTime,
        closeDoorTime: inStockCabinet.value[MAC].closeDoorTime,
        userID: Number(authStore.userInfo.userId),
        RFID: data as ManagementTakeOrReturn.consumeOrReturnConsumablesResponseData
      }

      // 将instockCabinet 对应的数据删除
      delete inStockCabinet.value[MAC];
    }
  })

};

// 监听柜门消息
function doorStatusMessage() {
  mqttStore.subscribe(MQTT_TOPICS.CABINET_DOOR_STATUS, (payload) => {
    const { MAC, Status, Timestamp } = payload;
    if (MAC && Status && Status === 'closed') {
      if (inStockCabinet.value && inStockCabinet.value[MAC]) {
        // 记录关门时间
        inStockCabinet.value[MAC].closeDoorTime = Timestamp || dayjs().format('YYYY-MM-DD HH:mm:ss');
      }
      // 根据MAC 地址获取对应的ip地址
      const cabinet = deviceStore.getDeviceByIP(MAC);
      // 
      if (cabinet && cabinet.ipAddress) {
        inventoryApiByIP({
          cabinetIPList: [cabinet.ipAddress!],
        });


      } else {
        message.error(`未找到mac地址: ${MAC} 对应的ip地址`)
      }
    }
    if (MAC && Status && Status === 'opened') {
      // 将开门时间记录到inStockCabinet 中
      if (inStockCabinet.value && inStockCabinet.value[MAC]) {
        inStockCabinet.value[MAC].openDoorTime = Timestamp || dayjs().format('YYYY-MM-DD HH:mm:ss');
      }
    }
  })
}

onMounted(async () => {
  console.log("监听mqtt消息");

  systemStore.updateInventoryType("other");
  timer = setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss');
  }, 1000);
  doorStatusMessage(); //监听柜门消息
  handleMqttMessage(); //监听mqtt盘点消息
  await deviceStore.fetchDevices();
  doorStatusMessage(); //监听柜门消息
  handleMqttMessage(); //监听mqtt盘点消息
  await deviceStore.fetchDevices();
});

onBeforeUnmount(() => {
  console.log("卸载mqtt消息");
  console.log("卸载mqtt消息");
  // 将 timer 显式转换为 number 类型
  clearInterval(timer as unknown as number);
  if (testTimer) {
    clearInterval(testTimer)
  }
});

// 新增处理方法
async function handleInventoryResult(MAC: string) {
  const cabinet = deviceStore.getDeviceByIP(MAC);

  if (!cabinet) {
    message.error(`未找到MAC地址: ${MAC}对应的设备`);
    return;
  }

  try {
    let params = {
      userID: Number(authStore.userInfo.userId),
      cabinetName: cabinet.name || '未知',
      cabinetID: Number(cabinet.id),
      openDoorTime: inStockCabinet.value?.[MAC]?.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
      closeDoorTime: inStockCabinet.value?.[MAC]?.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
      dataList: inStockCabinet.value?.[MAC]?.RFID || [],
      // 移除重复的 dataList 属性，保留之前的逻辑
    }
    const { data, error } = await consumeOrReturnConsumablesApi({
      list: [params]
    });
    if (error) {
      message.error("操作提交失败");
      return;
    }
    // 更新对话框状态
    const cabinetName = cabinet.name || '未知';

    // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象
    if (!inventoryResult.value) {
      inventoryResult.value = {};
    }
    if (showInventory.value === false) {
      showInventory.value = true;
    }
    inventoryResult.value[MAC] = {
      MAC,
      cabinetName,
      cabinetID: Number(cabinet.id),
      openDoorTime: params.openDoorTime,
      closeDoorTime: params.closeDoorTime,
      userID: Number(authStore.userInfo.userId),
      RFID: data as ManagementTakeOrReturn.consumeOrReturnConsumablesResponseData
    };

  } catch (e) {
    message.error("请求处理异常");
    console.error("handleInventoryResult error:", e);
  }
}

// 修改MQTT订阅回调
mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, (payload) => {
  const { MAC } = payload;
  if (inStockCabinet.value?.[MAC]) {
    handleInventoryResult(MAC);
  }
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
