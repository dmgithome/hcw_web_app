<template>
  <div class="table-container mt-4 relative">
    <!-- 添加提示文字 -->
    <!-- <div class="mb-4 ml-2">无单退库操作：打开柜门，取出所有需要退库的耗材，关闭柜门，核对退库的耗材信息，确认无误后点击"提交退库单"按钮</div> -->
    <div class="center-title">
      <div class="stock-in">
        <h1 class="text-xl font-bold mb-4" style="font-size: 24px !important; margin-top: -16px">无单退库</h1>
      </div>
    </div>
    <!-- 为 Dialog 组件添加 rowData 属性，这里假设初始值为空对象 -->
    <Dialog
      :visible="showDialog"
      :row-data="returnData"
      @update:visible="showDialog = $event"
      @confirm="handleConfirm"
    />
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import { useMessage } from 'naive-ui';
import { debounce } from 'lodash';
import { Dialog } from '@/views/management/return/component/dialog.vue';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { useSystemStore, useMqttStore, useDeviceStore } from '~/src/store';
import { consumeOrReturnConsumablesApi, getConsumeOrReturnConsumablesByBarcodeApi } from '~/src/service';
import openOrder from '~/src/components/common/open-order.vue';
import { speakText } from '~/src/utils';
import { TranscodingUtils } from '~/src/utils/transcoding';

const props = defineProps({
  selectedMaterial: {
    type: Object,
    default: () => ({})
  }
});

const deviceStore = useDeviceStore();
const message = useMessage();
const systemStore = useSystemStore();
const mqttStore = useMqttStore();
const EPCList = ref<string[]>([]);
const inventoryData = ref<
  Record<
    string,
    {
      MAC: string; // 货柜MAC地址
      RFID: string[]; // RFID 卡号列表
      isStopInventory: boolean; // 是否已经停止盘点
    }
  >
>({}); // key-userID： 货柜MAC地址-userID
const showDialog = ref<boolean>(false);
const returnData = ref<
  {
    id: number;
    rfid: string;
    number: number;
    cabinetID: number;
    name: string;
    code: string;
    brand: string;
    spec: string;
    manufacture: string;
    expiryStatus?: string;
  }[]
>([]);

const showModal = ref(false);
const currentCount = ref(0);
const exposedData = {
  showPopover: ref(false),
  handleUpdateShow(show: boolean) {
    // message.success(`${show}`)
  }
};

// 扫码模式相关变量
const scanBuffer = ref('');
const scannedBarcodes = ref<string[]>([]);

// 计算属性：判断是否为扫码模式
const showScannerInput = computed(() => {
  return systemStore.systemSettings?.inventoryCountingMethod !== 'RFID';
});

// 注释：移除父组件的全局键盘监听，改为在弹窗组件中处理
// 这样可以确保只有在弹窗打开时才进行扫码监听，避免在父页面误触发

// 注释：移除父组件的扫码查询函数，该功能已移至弹窗组件中处理

// 开始退库按钮点击事件处理函数
const handleStartReturn = () => {
  // 显示弹窗
  showDialog.value = true;
  if (showScannerInput.value) {
    message.info('请使用扫码枪扫描要退库的耗材条码');
  } else {
    message.info('请打开柜门,取出要退库的耗材');
  }
};

const debouncedProcess = debounce(async MAC => {
  try {
    // inventoryData.value[MAC].isStopInventory = true;
    const cabinetID = deviceStore.getDeviceBymac(MAC)?.id;

    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }

    const { data } = await consumeOrReturnConsumablesApi({
      cabinetID,
      dataList: inventoryData.value[MAC] ? inventoryData.value[MAC].RFID : []
    });

    if (data?.takeList && data.takeList.length > 0) {
      const _rs = data.takeList
        .map((item: any) => {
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
          };
        })
        .filter(newItem => !returnData.value.some(existingItem => existingItem.rfid === newItem.rfid));
      returnData.value.push(..._rs);
    } else if (data?.takeList && data.takeList.length === 0) {
      message.warning('没有找到对应的耗材信息，请检查！');
      // speakText("本次无退库耗材，请检查！")
    }
  } catch (e) {
    console.error('处理失败:', e);
  } finally {
    // inventoryData.value[MAC].isStopInventory = false;
    showModal.value = false;
    currentCount.value = 0;
    EPCList.value = [];
    inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
    debouncedProcess.cancel();
  }
}, 500);

// 处理监听事件
function handletMqttMessage() {
  /**
   * 检查盘点方式，只有RFID模式才启用MQTT监听
   * 新增功能：支持两种盘点模式
   * 1. RFID模式：通过MQTT监听RFID标签扫描
   * 2. scanner模式：通过手动扫码输入条码
   */
  if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner') {
    return;
  }

  // 订阅库存盘点开始消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    if (systemStore.inventoryType === 'outbound') {
      const { EPC: rawEPC, IP: MAC } = payload;
      // 新增数据处理逻辑
      console.log('收到库存盘点开始消息：', rawEPC);
      const EPC = rawEPC.replace(/\s+/g, ''); // 去除所有空格

      if (EPCList.value.includes(EPC)) {
        return;
      }
      EPCList.value.push(EPC);
      currentCount.value++;

      // if (!showModal.value && EPCList.value.length > 0) {
      //   showModal.value = true;
      // }
      // 将信息保存到inStockCabinet
      const decodedEPC =
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID'
          ? TranscodingUtils.asciiToString(EPC)
          : EPC;

      if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(decodedEPC)) {
        inventoryData.value[MAC].RFID.push(decodedEPC);
      } else {
        // 检查 inventoryData.value 是否为 undefined，如果是则初始化为一个空对象
        if (!inventoryData.value[MAC]) {
          inventoryData.value[MAC] = {
            MAC,
            RFID: [decodedEPC],
            isStopInventory: false
          };
        }
      }

      console.log('当前库存盘点数据：', inventoryData.value);
    }
  });

  // 订阅库存盘点结果消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, payload => {
    const { ReaderId: MAC, IsStopped = '' } = payload;
    if (IsStopped !== '' && IsStopped === false) {
      if (!inventoryData.value[MAC]) {
        inventoryData.value[MAC] = {
          MAC,
          RFID: [],
          isStopInventory: false
        };
      }
      debouncedProcess(MAC); // 直接调用外层防抖函数
    } else if (IsStopped === true) {
      message.warning(`盘点被中断，有可能是因为柜门被打开！`);
      showModal.value = false;
      currentCount.value = 0;
    } else {
      message.info('盘点开始...');
      showModal.value = true;
      currentCount.value = 0;
    }
  });
}

// 添加confirm事件处理函数
const handleConfirm = () => {
  returnData.value = []; // 清空表格数据
  EPCList.value = []; // 清空EPC列表
  inventoryData.value = {}; // 清空盘点数据
  scannedBarcodes.value = []; // 清空已扫描条码列表
  scanBuffer.value = ''; // 清空扫码缓冲区
};

watch(
  () => props.selectedMaterial,
  (newVal: any) => {
    if (newVal && newVal.rfid) {
      // 等待500ms后再执行
      setTimeout(() => {
        handleStartReturn();
      });

      console.log('接收到选中的耗材信息：', newVal);

      // 改用响应式数组更新
      returnData.value = [
        ...returnData.value,
        {
          id: newVal.id,
          rfid: newVal.rfid,
          number: newVal.number,
          cabinetID: newVal.cabinet.id || 0,
          name: newVal.name,
          code: newVal.code,
          brand: newVal.brand,
          spec: newVal.spec,
          manufacture: newVal.manufacture,
          expiryStatus: newVal.expiryStatus
        }
      ];
    }
  },
  {
    immediate: true
  }
);

onMounted(async () => {
  // returnData.value = []
  systemStore.updateInventoryType('outbound');
  if (!systemStore.systemSettings) {
    await systemStore.initSystemSettings();
  }
  // 根据盘点方式设置不同的监听
  if (systemStore.systemSettings?.inventoryCountingMethod !== 'scanner') {
    handletMqttMessage();
  }
  // 注释：移除扫码模式的全局键盘监听，改为在弹窗组件中处理
});

onUnmounted(() => {
  systemStore.updateInventoryType('other');
  // 注释：移除扫码模式的全局键盘监听移除逻辑，现在在弹窗组件中处理
  emit('clear-stock');
});

const emit = defineEmits(['clear-stock']);
</script>

<style scoped></style>
