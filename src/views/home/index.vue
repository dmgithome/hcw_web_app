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
    <InventoryDialog :visible="showInventory" @update:visible="val => showInventory = val"
      @update:inventory-data="val => inStockCabinet = val" />
  </n-layout>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore, useInventoryStore } from '~/src/store';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { inventoryApiByIP, consumeOrReturnConsumablesApi, nfcLogin } from '@/service/api';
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
import { functions } from './homeConfig';
import Header from './component/Header.vue';



const isTesting = ref(false)
let testTimer: NodeJS.Timeout | null = null
const inventoryStore = useInventoryStore();

// 在顶部添加MAC地址生成器
const generateRandomMAC = () => {
  const hexDigits = '0123456789ABCDEF';
  return Array.from({ length: 6 }, () =>
    `${hexDigits[Math.floor(Math.random() * 16)]}${hexDigits[Math.floor(Math.random() * 16)]}`
  ).join(':');
}

// 修改后的自动测试方法
// const toggleAutoTest = () => {
//   isTesting.value = !isTesting.value
//   if (isTesting.value) {
//     testTimer = setInterval(() => {
//       const randomMAC = generateRandomMAC();
//       handleInventoryResult(randomMAC);
//     }, 4000)
//   } else {
//     if (testTimer) {
//       clearInterval(testTimer)
//       testTimer = null
//     }
//   }
// }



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
  userID: number; //用户ID 
  RFID: string[]; // RFID 卡号列表 
}>>({}); //key-userID： 货柜MAC地址-userID


function handleMqttMessage() {
  // 监听盘点结果消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    console.log("收到盘点消息：", payload);
    const { EPC: rawEPC, IP: MAC } = payload;
    // 新增数据处理逻辑
    const EPC = rawEPC
      .replace(/\s+/g, '')  // 去除所有空格
      .replace(/^0+|0+$/g, '') // 去除前后导零
      .padStart(16, '0'); // 补充前导零到16位长度（根据实际业务需求调整）


    if (inStockCabinet.value && inStockCabinet.value[MAC]) {
      if (!inStockCabinet.value[MAC].RFID.includes(EPC)) {
        inStockCabinet.value[MAC].RFID.push(EPC);
        // 打开dialog组件
        // showInventory.value = true;
      }
    } else {
      // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象

      if (!inStockCabinet.value[MAC]) {
        inStockCabinet.value[MAC] = {
          MAC,
          userID: Number(authStore.userInfo.userId),
          RFID: []
        };
      }
      inStockCabinet.value[MAC].RFID.push(EPC);

    }

    console.log("inStockCabinet:", JSON.stringify(inStockCabinet.value[MAC].RFID));


  })



  // 监听停止盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
    const { ReaderId: MAC } = payload;
    console.log("收到停止盘点消息：", payload, MAC);

    // 测试- 假设有数据
    inStockCabinet.value[MAC] = {
      MAC,
      userID: Number(authStore.userInfo.userId),
      RFID: [
        "202405212327250001",
        "202405212327250002",
        "202405212327250003",
        "202405212327250004",
        "202405212327250005",
      ]
    }

    // 增加存在性检查
    if (inStockCabinet.value && inStockCabinet.value[MAC] && inStockCabinet.value[MAC].RFID) {
      // 添加100ms延迟
      setTimeout(async () => {
        try {
          // 调用库存store方法
          const success = await inventoryStore.getInventoryResultByRFID(
            MAC,
            inStockCabinet.value[MAC].RFID
          );
          if (success) {
            // 判断dialog 是否已经打开，是则跳过，否则打开
            if (!showInventory.value) {
              showInventory.value = true;
            }
            // 删除已处理的盘点数据
            if (inStockCabinet.value && inStockCabinet.value[MAC]) {
              delete inStockCabinet.value[MAC];
            }
            message.success(`${MAC}盘点数据已处理`);
          }
        } catch (e) {
          message.error(`盘点数据处理失败: ${e}`);
        }
      }, 100);
    } else {
      message.warning("未找到对应的盘点数据");
    }
    console.log("收到停止盘点消息：", payload, MAC);
  });


  // 监听柜门消息
  // 由于订阅函数期望的参数类型为 (payload: any) => void，这里只传入 payload 参数
  mqttStore.subscribe(MQTT_TOPICS.CABINET_DOOR_STATUS, (payload: any, topic: string) => {
    console.log("收到柜门消息：", payload, topic);
    const topicParts = topic.split('/');
    const deviceAddress = topicParts[2]; // 假设地址在主题第三层级
    let MAC = deviceAddress
    let { Status, Timestamp } = payload;
    if (Status === "opened") {
      // 监听到柜门打开消息-记录开门时间-打开用户信息
      // inStockCabinet.value[MAC].MAC = MAC;
      inventoryStore.addOpenTime(Timestamp, MAC,);
      // 输出
    }
    else if (Status === "closed") {
      // 监听到柜门关闭消息-调用盘点接口
      inventoryStore.addCloseTime(MAC, Timestamp);
      // 调用盘点接口
      setTimeout(async () => {
        let _rs = await inventoryStore.startInventory(MAC)
      }, 100);
      // 监听到关闭消息后 200ms 结束盘点
    }


  })


  // 监听设备心跳
  mqttStore.subscribe(MQTT_TOPICS.CABINET_HEARTBEAT, (payload) => {

  })

  // 监听指静脉
  mqttStore.subscribe(MQTT_TOPICS.FINGER_VEIN_RECOGNITION, (payload) => {

  })

  // 监听NFC 读卡器
  mqttStore.subscribe(MQTT_TOPICS.NFC_CARD, (payload) => { // 添加topic参数

    // 同时从payload获取MAC地址
    const { ReaderId: MAC, Value: cardNumber } = payload;

    let device = deviceStore.getDeviceBymac(MAC)
    if (!device.ipAddress) {
      message.error("未找到改地址对应的设备信息，请先将设备添加到系统中")
    }
    if (cardNumber) {
      // 调用接口nfc 登录接口
      // let _rs = nfcLogin({
      //   nfcNumber: cardNumber,
      //   IP: device.ipAddress!
      // })
      // if (_rs) {
      //   message.success("登录成功")
      // }

    }


  })

  // 监听货柜报警消息
  mqttStore.subscribe(MQTT_TOPICS.CABINET_ALARM, (payload) => {

  })


};


onMounted(async () => {
  console.log("监听mqtt消息");

  systemStore.updateInventoryType("other");
  timer = setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss');
  }, 1000);

  handleMqttMessage(); //监听mqtt盘点消息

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

// // 新增处理方法
// async function handleInventoryResult(MAC: string) {
//   const cabinet = deviceStore.getDeviceBymac(MAC);

//   if (!cabinet) {
//     message.error(`未找到MAC地址: ${MAC}对应的设备`);
//     return;
//   }

//   try {
//     let params = {
//       userID: Number(authStore.userInfo.userId),
//       cabinetName: cabinet.name || '未知',
//       cabinetID: Number(cabinet.id),
//       openDoorTime: inStockCabinet.value?.[MAC]?.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
//       closeDoorTime: inStockCabinet.value?.[MAC]?.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
//       dataList: inStockCabinet.value?.[MAC]?.RFID || [],
//       // 移除重复的 dataList 属性，保留之前的逻辑
//     }
//     const { data, error } = await consumeOrReturnConsumablesApi({
//       list: [params]
//     });
//     if (error) {
//       message.error("操作提交失败");
//       return;
//     }
//     // 更新对话框状态
//     const cabinetName = cabinet.name || '未知';

//     // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象
//     if (!inventoryResult.value) {
//       inventoryResult.value = {};
//     }
//     if (showInventory.value === false) {
//       showInventory.value = true;
//     }
//     inventoryResult.value[MAC] = {
//       MAC,
//       cabinetName,
//       cabinetID: Number(cabinet.id),
//       openDoorTime: params.openDoorTime,
//       closeDoorTime: params.closeDoorTime,
//       userID: Number(authStore.userInfo.userId),
//       RFID: data as ManagementTakeOrReturn.consumeOrReturnConsumablesResponseData
//     };

//   } catch (e) {
//     message.error("请求处理异常");
//     console.error("handleInventoryResult error:", e);
//   }
// }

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
