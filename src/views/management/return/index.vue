<template>
  <div>
    <!-- 添加标题和图标 -->
    <div class="flex items-center mb-4">
      <n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
      <h2 class="text-xl font-bold">新建退库单</h2>
    </div>
    <div class="table-container mt-4 relative">
      <!-- 添加提示文字 -->
      <div class="mb-4">点击【开始退库】按钮，根据提示，打开柜门，取出退库耗材。</div>
      <n-tooltip placement="bottom" trigger="click" @update:show="exposedData.handleUpdateShow">
        <template #trigger>
          <!-- 修正：将 showDialog 赋值为布尔值 true 以显示弹窗，同时可以考虑使用消息提示来显示操作说明 -->
          <n-button type="primary" @click="handleStartReturn">开始退库</n-button>
        </template>
      </n-tooltip>
      <!-- 为 Dialog 组件添加 rowData 属性，这里假设初始值为空对象 -->
      <Dialog :visible="showDialog" :rowData="returnData" @update:visible="showDialog = $event"
        @confirm="handleConfirm" />
      <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
    </div>
  </div>

</template>

<script setup lang="ts">
import { ShoppingOutlined } from '@vicons/antd'; // 导入图标
import { ref, onMounted, onUnmounted } from 'vue';
import { Dialog } from '@/views/management/return/component/dialog.vue';
import { useMessage } from 'naive-ui'
import { useSystemStore, useMqttStore, useDeviceStore } from '~/src/store';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { consumeOrReturnConsumablesApi } from '~/src/service';
import { debounce } from 'lodash-es';
import InventoryLoading from '@/components/common/inventory-loading.vue';


const deviceStore = useDeviceStore()
const message = useMessage()
const systemStore = useSystemStore()
const mqttStore = useMqttStore()
const EPCList = ref<string[]>([])
const inventoryData = ref<Record<string, {
  MAC: string; //货柜MAC地址
  RFID: string[]; // RFID 卡号列表
  isStopInventory: boolean; //是否已经停止盘点
}>>({}); //key-userID： 货柜MAC地址-userID
const showDialog = ref<boolean>(false)
const returnData = ref<{ id: number, rfid: string, number: number, cabinetID: number, name: string, code: string, brand: string, spec: string, manufacture: string }[]>([]);

const showModal = ref(false);
const currentCount = ref(0);
const exposedData = {
  showPopover: ref(false),
  handleUpdateShow(show: boolean) {
    // message.success(`${show}`)
  }
}

// 开始退库按钮点击事件处理函数
const handleStartReturn = () => {
  // 显示弹窗
  showDialog.value = true;
  message.info('请打开柜门,取出要退库的耗材')
};

// 处理监听事件
function handletMqttMessage() {

  // 订阅库存盘点开始消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    console.log("退库：", payload);
    if (systemStore.inventoryType === 'outbound') {
      const { EPC: rawEPC, IP: MAC } = payload;
      // 新增数据处理逻辑
      const EPC = rawEPC
        .replace(/\s+/g, '')  // 去除所有空格
        .replace(/0{2}$/, '') // 去除前后导零
        .padStart(18, '0'); // 补充前导零到16位长度（根据实际业务需求调整）

      if (EPCList.value.includes(EPC)) {
        return
      }
      EPCList.value.push(EPC)
      currentCount.value++
    
      if (!showModal.value && EPCList.value.length > 0) {
        showModal.value = true;
      }
      // 将信息保存到inStockCabinet
      if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(EPC)) {
        inventoryData.value[MAC].RFID.push(EPC);
      }
      else {
        // 检查 inventoryData.value 是否为 undefined，如果是则初始化为一个空对象
        if (!inventoryData.value[MAC]) {
          inventoryData.value[MAC] = {
            MAC,
            RFID: [EPC],
            isStopInventory: false,
          };
        }
      }
    }

  })

  // 订阅库存盘点结果消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
    const { ReaderId: MAC } = payload;

    // 增加存在性检查
    if (inventoryData.value && inventoryData.value[MAC] && inventoryData.value[MAC].RFID && inventoryData.value[MAC].isStopInventory === false) {
      // 使用lodash防抖函数（1000ms）
      const debouncedProcess = debounce(async () => {
        inventoryData.value[MAC].isStopInventory = true;
        try {
          // 调用库存store方法
          let cabinetID = 1 //deviceStore.getDeviceBymac(MAC)?.id
          if (!cabinetID) {
            message.error(`未找到对应的货柜ID`);
            return
          }
          const { data, error } = await consumeOrReturnConsumablesApi({
            cabinetID,
            dataList: inventoryData.value[MAC].RFID,
          })
          if (error) {
            return
          }
          showModal.value = false;
          let { takeList } = data
          // 盘点takeList 是否是数组
          if (Array.isArray(takeList)) {
            // 
            let _rs = takeList.map((item: any) => {
              return {
                rfid: item.rfid,
                id: item.id,
                number: 1,
                name: item.name,
                code: item.code,
                spec: item.spec,
                batch: item.batch,
                manufacture: item.manufacture,
                unit: item.unit,
                brand: item.brand,
                cabinetID: deviceStore.getDeviceBymac(MAC).id!
              }
            })
            returnData.value.push(..._rs)
          }
        } catch (e) {
          console.error("无单退库盘点结束，获取盘点数据失败");
        }finally {
          // 重置isStopInventory状态
          inventoryData.value[MAC].isStopInventory = false;
          showModal.value = false;
          currentCount.value = 0;
          // 重置EPCList
          EPCList.value = [];
          inventoryData.value = {}; // 清空盘点数据
        }
      }, 1000);

      await debouncedProcess();
    }
  })

}

// 添加confirm事件处理函数
const handleConfirm = () => {
  returnData.value = []; // 清空表格数据
  EPCList.value = []; // 清空EPC列表
  inventoryData.value = {}; // 清空盘点数据
};

onMounted(() => {
  systemStore.updateInventoryType("outbound");
  handletMqttMessage()
});
onUnmounted(() => {
  systemStore.updateInventoryType("other");
})

</script>

<style scoped></style>
