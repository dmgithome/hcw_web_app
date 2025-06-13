<template>
  <!-- 背景色从主题中获取theme -->
  <n-layout class="h-screen flex flex-col" style="opacity: 1; background: linear-gradient(135deg, #02122A 0%, #031939 100%) !important">
    <!-- Header -->
    <Header />
    <!-- Content Area -->
    <n-layout-content class="flex-1 p-4" style="background: linear-gradient(135deg, #02122A 0%, #031939 100%) !important">


      <!-- 第一行卡片 -->
      <div class="flex flex-wrap gap-4 justify-center items-center">
        <!-- 库存查询 -->
        <n-card hoverable @click="handleFunctionClick(functions[0])" class="w-[13vw] h-[33vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/inventory(x1).png'); background-size: cover;
                ">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[0].meta.title }}</h3>
        </n-card>
        <!-- 记录查询 -->
        <n-card hoverable @click="handleFunctionClick(functions[1])" class="w-[15vw] h-[39vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/record(x1).png'); background-size: cover;">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[1].meta.title }}</h3>
        </n-card>
        <!-- 科室申领 -->
        <n-card hoverable @click="handleFunctionClick(functions[2])" class="w-[13vw] h-[33vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/apply(x1).png'); background-size: cover;">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[2].meta.title }}</h3>
        </n-card>
      </div>

      <!-- 第二行卡片（横跨） -->
      <div class="flex flex-wrap gap-4 justify-center">
        <!-- 预警 -->
        <n-card hoverable @click="handleFunctionClick(functions[3])" class="w-[42vw] h-[11vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/alert(x1).png'); 
                background-size: 100% 100%; background-repeat: no-repeat;">
          <template #cover>
            <div class="p-4 text-center">
              <n-icon :component="functions[3].meta.icon" class="text-4xl text-white" />
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[3].meta.title }}</h3>
        </n-card>
      </div>

      <!-- 第三行卡片 -->
      <div class="flex flex-wrap gap-4 justify-center items-center">
        <!-- 入库退库 -->
        <n-card hoverable @click="handleFunctionClick(functions[4])" class="w-[13vw] h-[33vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/management(x1).png'); background-size: cover;">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[4].meta.title }}</h3>
        </n-card>
        <!-- 系统管理 -->
        <n-card hoverable @click="handleFunctionClick(functions[5])" class="w-[15vw] h-[39vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/system(x1).png'); background-size: cover;">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[5].meta.title }}</h3>
        </n-card>
        <!-- 货柜设置 -->
        <n-card hoverable @click="handleFunctionClick(functions[6])" class="w-[13vw] h-[33vh]" 
                style="background: transparent; border: none; box-shadow: none; 
                background-image: url('/src/assets/home/highvalue/cabinet(x1).png'); background-size: cover;">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
          <h3 class="text-center text-lg font-medium text-white font-bold">{{ functions[6].meta.title }}</h3>
        </n-card>
      </div>

      <!-- 开门模块（保持fixed定位） -->
      <div class="fixed bottom-8 right-8 z-10">
        <n-card hoverable @click="handleFunctionClick(functions[7])" 
                class="w-[8vw] h-[8vw]"
                style="background: transparent; border: none; box-shadow: none; background-image: url('/src/assets/home/highvalue/door.png'); background-size: cover;">
          <template #cover>
            <div class="p-4 text-center">
            </div>
          </template>
        </n-card>
      </div>


      <!-- Function Drawer -->
      <n-drawer v-model:show="showDrawer" style="width: 100%" placement="right" class="rounded-l-lg">
        <n-drawer-content :title="activeFunction?.meta.title">
          <template #header>
            <div style="display: flex">
              <n-button type="primary" class="mr-6 mt-5" @click="backHome">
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
            <component :is="activeTab" />
          </div>
        </n-drawer-content>
      </n-drawer>
    </n-layout-content>
    <InventoryDialog :visible="showInventory" @update:visible="val => showInventory = val"
      @update:inventory-data="val => inStockCabinet = val" />
    <LoadingDialog :visible="loadingVisible" @update:visible="val => loadingVisible = val"
      :rfid-count="currentRFIDCount" />
  </n-layout>
</template>


<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore, useInventoryStore } from '~/src/store';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { inventoryApiByIP, consumeOrReturnConsumablesApi, nfcLogin } from '@/service/api';
import { ManagementTakeOrReturn } from '@/typings/stock.d';

import { useRouter } from 'vue-router';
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
import { functions } from './homeConfig';
import Header from './component/Header.vue';
import { openDoor } from '@/service/api/door';
import { debounce } from 'lodash-es';
import LoadingDialog from './component/loadingDialog.vue';  // 新增导入
import { initInventoryHandlers } from '@/mqtt';

let testTimer: NodeJS.Timeout | null = null
const inventoryStore = useInventoryStore();
const router = useRouter();
// 抽屉控制
const showDrawer = ref<boolean>(false);
const activeFunction = ref<any>(null);
const activeTab = ref<string>('');

const subMenus = computed(() => activeFunction.value?.children || []);
const hasSubComponents = computed(() => subMenus.value.length > 0);
const activeComponent = computed(() => {
  if (hasSubComponents.value) {
    const found = subMenus.value.find((m: { name: string }) => m.name === activeTab.value);
    return found ? found.meta.component : subMenus.value[0]?.meta.component;
  }
  return activeFunction.value?.meta.component;
});
// 实时时间显示
const currentTime = ref('');
let timer: NodeJS.Timer;

// 订阅mqtt 消息
const mqttStore = useMqttStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const authStore = useAuthStore();
const message = useMessage();
const lastProcessTimestamps = ref<Record<string, number>>({}); // 新增防抖记录


// 控制盘库弹窗显示
const showInventory = computed({
  get: () => inventoryStore.showInventory,
  set: (val: boolean) => inventoryStore.setInventoryVisibility(val)
});
// 控制loading弹窗显示
const loadingVisible = computed({
  get: () => inventoryStore.loadingVisible,
  set: (val: boolean) => inventoryStore.setLoadingVisibility(val)
});
const currentRFIDCount = computed({
  get: () => inventoryStore.currentRFIDCount,
});

watch(showDrawer, (newVal: any) => {
  if (!newVal) {
    // 添加延迟确保组件完全卸载
    setTimeout(() => {
      handleMqttMessage();
    }, 100);
  }
});

// 监听showInventory变化
watch(showInventory, (newVal: boolean) => {
  if (newVal) {
    loadingVisible.value = false;
  }
});

const handleFunctionClick = (item: any) => {
  if (item.name === 'open') {
    // 获取设备store实例
    const deviceStore = useDeviceStore();
    const onlineDevices = deviceStore.devices.filter(device =>
      device.status === "online" // 根据实际状态字段调整
    );

    if (onlineDevices.length === 0) {
      message.warning('货柜组中暂无货柜设备在线或货柜组中未添加设备...');
      return;
    }

    // 批量调用开门接口
    Promise.all(onlineDevices.map(device =>
      openDoor(device.ipAddress)
        .then(() => ({ success: true, device }))
        .catch(() => ({ success: false, device }))
    )).then(results => {
      const successCount = results.filter(r => r.success).length;
      const errorCount = results.length - successCount;

      if (errorCount === 0) {
        message.success(`成功发送${successCount}个设备开门指令`);
      } else {
        message.error(`成功${successCount}个，失败${errorCount}个设备开门指令`);
      }
    });
    return;
  }

  activeFunction.value = item;
  activeTab.value = activeTab.value = item.redirect || (item.children && item.children.length > 0 ? item.children[0].name : item.meta.component);
  showDrawer.value = true;
};


// 返回首页
function backHome() {
  showDrawer.value = false;
  // 跳转到首页功能模块
  router.push({ name: 'home' });
}


// 记录所有在盘点的货柜信息
const inStockCabinet = ref<Record<string, {
  MAC: string; //货柜MAC地址 
  userID: number; //用户ID 
  RFID: string[]; // RFID 卡号列表 
}>>({}); //key-userID： 货柜MAC地址-userID


// function handleMqttMessage() {
//   // 监听盘点结果消息
//   mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {

//     const { EPC: rawEPC, IP: MAC } = payload;
//     // 新增数据处理逻辑
//     const EPC = rawEPC
//       .replace(/\s+/g, '')  // 去除所有空格
//       .replace(/0{2}$/, '') // 去除最后导零
//       .padStart(18, '0'); // 补充前导零到16位长度（根据实际业务需求调整）
//     // console.log("EPC：", EPC);

//     if (inStockCabinet.value && inStockCabinet.value[MAC]) {
//       if (!showInventory.value) {
//         // 更新计数并显示弹窗
//         currentRFIDCount.value = inStockCabinet.value[MAC]?.RFID?.length || 0;
//         if (loadingVisible.value === false) {
//           loadingVisible.value = true;
//         }

//       }
//       if (!inStockCabinet.value[MAC].RFID.includes(EPC)) {
//         inStockCabinet.value[MAC].RFID.push(EPC);
//       }
//     } else {
//       // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象

//       if (!inStockCabinet.value[MAC]) {
//         inStockCabinet.value[MAC] = {
//           MAC,
//           userID: Number(authStore.userInfo.userId),
//           RFID: [EPC]
//         };
//       }
//       inStockCabinet.value[MAC].RFID.push(EPC);

//     }

//   })


//   // 监听停止盘点消息
//   mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, (payload) => {
//     const { ReaderId: MAC } = payload;
//     console.log("停止盘点：", payload);

//     if (systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other') {
//       // 使用lodash防抖函数（1000ms）
//       const debouncedProcess = debounce(async () => {
//         try {
//           loadingVisible.value = false;
//           const success = await inventoryStore.getInventoryResultByRFID(
//             MAC,
//             inStockCabinet.value[MAC]?.RFID || [],
//           );
//           if (success) {
//             showInventory.value = true;
//           }
//         } catch (e) {
//           console.log(`停止盘点处理失败: ${e}`);
//         }

//       }, 1000);
//       debouncedProcess();
//     }
//   });


// };
// 在setup中初始化

// 初始化MQTT消息处理器参数
const { handleRFIDTags, handleInventoryResult } = initInventoryHandlers();

function handleMqttMessage() {
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, handleRFIDTags);
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, handleInventoryResult);
}

onMounted(async () => {

  systemStore.updateInventoryType("home");
  timer = setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss');
  }, 1000);

  handleMqttMessage(); //监听mqtt盘点消息

});

onBeforeUnmount(() => {

  // 将 timer 显式转换为 number 类型
  clearInterval(timer as unknown as number);
  if (testTimer) {
    clearInterval(testTimer)
  }

});



</script>

<style scoped>
/* 竖屏优化 */
.n-layout {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.n-layout-content {
  height: calc(100vh - var(--header-height));
  overflow: hidden;
}

@media (max-width: 1024px) {
  .n-layout {
    min-width: 100%;
  }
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
