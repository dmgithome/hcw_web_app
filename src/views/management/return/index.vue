<template>
  <div class="h-full flex flex-col">
    <!-- 顶部操作区：与有单退库保持一致的卡片布局 -->
    <div class="transparent-card p-4 mb-4 rounded-xl">
      <div class="flex justify-between items-center mb-4">
        <h1 class="text-xl font-bold m-0 text-white" style="font-size: 24px">无单退库</h1>
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2">
            <span class="text-white text-sm">退库原因:</span>
            <n-select
              v-model:value="returnReason"
              :options="reasonOptions"
              placeholder="请选择退库原因"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center gap-2">
            <n-tooltip v-if="startDisabledReason" trigger="click">
              <template #trigger>
                <span>
                  <n-button
                    attr-type="button"
                    type="primary"
                    :disabled="isInventoryBusy || isStarting"
                    :class="{ 'pointer-events-none': isInventoryBusy || isStarting }"
                    @click="handleStartReturn"
                    @keydown.enter.prevent.stop
                  >
                    {{ isInventoryBusy ? '盘点进行中' : '开始盘点' }}
                  </n-button>
                </span>
              </template>
              {{ startDisabledReason }}
            </n-tooltip>
            <n-tooltip v-else trigger="hover">
              <template #trigger>
                <span>
                  <n-button
                    attr-type="button"
                    type="primary"
                    :disabled="isInventoryBusy || isStarting"
                    @click="handleStartReturn"
                    @keydown.enter.prevent.stop
                  >
                    {{ isInventoryBusy ? '盘点进行中' : '开始盘点' }}
                  </n-button>
                </span>
              </template>
              开始盘点
            </n-tooltip>

            <n-tooltip v-if="submitDisabledReason" trigger="click">
              <template #trigger>
                <span>
                  <n-button
                    attr-type="button"
                    type="primary"
                    :disabled="!dialogHasData || isSubmitting"
                    :class="{ 'pointer-events-none': !dialogHasData || isSubmitting }"
                    @click="handleParentSubmit"
                  >
                    确认退库
                  </n-button>
                </span>
              </template>
              {{ submitDisabledReason }}
            </n-tooltip>
            <n-tooltip v-else trigger="hover">
              <template #trigger>
                <span>
                  <n-button
                    attr-type="button"
                    type="primary"
                    :disabled="!dialogHasData || isSubmitting"
                    @click="handleParentSubmit"
                  >
                    确认退库
                  </n-button>
                </span>
              </template>
              确认退库
            </n-tooltip>
          </div>
        </div>
      </div>
    </div>

    <!-- 主体区域：无单退库明细由子 Dialog 组件呈现 -->
    <Dialog
      ref="dialogRef"
      :visible="showDialog"
      :row-data="returnData"
      :reason="returnReason"
      @update:visible="showDialog = $event"
      @confirm="handleConfirm"
      @has-data-change="childHasData = $event"
    />
    <!-- RFID 批量异常提示弹窗 -->
    <n-modal
      :show="showExceptionDialog"
      preset="dialog"
      type="warning"
      title="耗材异常提示"
      style="width: auto"
      @update:show="showExceptionDialog = $event"
    >
      <n-card title="" style="min-width: 45vw; max-width: 50vw" content-style="overflow-x: auto; padding: 2px">
        <div v-if="exceptionSummary.modeConflicts.length > 0" class="mb-2">
          <div class="font-bold mb-1">不可退库耗材</div>
          <div v-for="(item, i) in exceptionSummary.modeConflicts" :key="i">{{ item }}</div>
        </div>
        <div v-if="exceptionSummary.notInStockData.length > 0" class="mb-2">
          <div class="font-bold mb-1">未入库耗材</div>
          <div v-for="(item, i) in exceptionSummary.notInStockData" :key="'n-' + i">{{ item }}</div>
        </div>
        <div v-if="exceptionSummary.errorData.length > 0">
          <div class="font-bold mb-1">异常耗材</div>
          <div v-for="(item, i) in exceptionSummary.errorData" :key="'e-' + i">{{ item }}</div>
        </div>
        <template #footer>
          <div class="flex justify-end">
            <n-button type="primary" @click="showExceptionDialog = false">确认</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed, onActivated, onDeactivated } from 'vue';
import { useMessage } from 'naive-ui';
import { debounce } from 'lodash';
import dayjs from 'dayjs';
import { Dialog } from '@/views/management/return/component/dialog.vue';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { useInventoryStartAck } from '@/hooks/useInventoryStartAck';
import { normalizeEpc } from '@/utils/epc';
import { useSystemStore, useMqttStore, useDeviceStore } from '~/src/store';
import { getConsumeOrReturnConsumablesByBarcodeApi, inventoryApiByIP } from '~/src/service';
// 已移除开门控件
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
const showDialog = ref<boolean>(true);
const dialogRef = ref<any>();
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
const isStarting = ref(false);
const isInventoryBusy = ref(false);
const {
  isAwaitingStartAck,
  begin: beginAck,
  ack: ackStart
} = useInventoryStartAck({
  onTimeout: () => {
    if (!isInventoryBusy.value) {
      message.warning('盘点命令发送成功，但未接收到MQTT消息');
      isStarting.value = false;
    }
  }
});
const isSubmitting = ref(false);
const childHasData = ref(false);
const dialogHasData = computed(() => returnData.value.length > 0 || childHasData.value);

// 退库原因选项与当前选择（移动到父级，供顶部选择框与提交共用）
const returnReason = ref<string>('nearExpiry');
const reasonOptions = [
  { label: '近效期', value: 'nearExpiry' },
  { label: '已过期', value: 'expired' },
  { label: '其他', value: 'other' }
];
const startDisabledReason = computed(() =>
  isInventoryBusy.value
    ? '盘点进行中，请稍后'
    : isStarting.value
    ? '正在启动盘点…'
    : isAwaitingStartAck.value
    ? '正在等待设备响应…'
    : ''
);
const submitDisabledReason = computed(() =>
  isSubmitting.value ? '正在提交…' : !dialogHasData.value ? '请先扫码或选择耗材后再确认' : ''
);

// 异常汇总
const showExceptionDialog = ref(false);
const exceptionSummary = ref({
  modeConflicts: [] as string[],
  notInStockData: [] as string[],
  errorData: [] as string[]
});
const exceptionBuffer = ref({
  modeConflicts: new Set<string>(),
  notInStockData: new Set<string>(),
  errorData: new Set<string>()
});
const exceptionDialogShownInSession = ref(false);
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
// 并存：始终允许扫码输入（页面输入或子组件处理）
const showScannerInput = computed(() => true);

// 注释：移除父组件的全局键盘监听，改为在弹窗组件中处理
// 这样可以确保只有在弹窗打开时才进行扫码监听，避免在父页面误触发

// 注释：移除父组件的扫码查询函数，该功能已移至弹窗组件中处理

// 开始退库按钮点击事件处理函数
const handleStartReturn = async () => {
  (document.activeElement as HTMLElement)?.blur?.();
  if (isStarting.value || isInventoryBusy.value) return;
  isStarting.value = true;
  try {
    // 确保设备列表已初始化
    if (!deviceStore.devices || deviceStore.devices.length === 0) {
      await deviceStore.fetchDevices?.();
    }
    const mainIP = deviceStore.getMainCabinet?.ipAddress;
    const cabinetIPList = (mainIP ? [mainIP] : deviceStore.devices.map(d => d.ipAddress).filter(Boolean)) as string[];
    if (!cabinetIPList.length) {
      message.error('未获取到货柜IP，无法启动读码盘点');
      return;
    }
    const { error } = await inventoryApiByIP({ cabinetIPList });
    if (error) {
      isInventoryBusy.value = false;
      return;
    }
    showDialog.value = true;
    beginAck();
    message.info('已开始读码盘点，请取出要退库的耗材');
  } catch (e) {
    console.error('启动读码盘点失败:', e);
  } finally {
    if (!isAwaitingStartAck.value && !isInventoryBusy.value) {
      isStarting.value = false;
    }
  }
};

// 统一 EPC 微批解析（与取用一致）
const pendingEPCs = ref<Set<string>>(new Set());
const debouncedProcess = debounce(async () => {
  try {
    // 模式切换加固：仅在无单退库盘点模式下处理 EPC，防止切到其它页后仍消费旧会话数据
    if (systemStore.inventoryType !== 'outbound') return;
    const batch = Array.from(pendingEPCs.value);
    if (batch.length === 0) return;
    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({ dataList: batch });
    if (!data) return;

    const {
      notInStockList = [],
      inStockList = [],
      takenList = [],
      consumedList = [],
      usedReturnList = []
    } = data as any;

    // 允许退库：在库 + 消耗退回
    const allowedList = [...(inStockList as any[]), ...(usedReturnList as any[])];
    if (allowedList.length > 0) {
      const items = allowedList
        .map((item: any) => ({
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
          cabinetID: item.cabinetID,
          addedAt: dayjs().format('YYYY-MM-DD HH:mm:ss')
        }))
        .filter(newItem => !returnData.value.some(existingItem => existingItem.rfid === newItem.rfid));
      returnData.value.push(...items);
    }

    // 未入库 → 独立分组
    (notInStockList as string[]).forEach(rfid => exceptionBuffer.value.notInStockData.add(`${rfid} 未入库，不能退库`));
    // 取用未归还 → 不可退库
    (takenList as any[]).forEach(it =>
      exceptionBuffer.value.modeConflicts.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 取用未归还，应先归还再退库`)
    );
    // 已消耗 → 异常耗材
    (consumedList as any[]).forEach(it =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 已消耗，不能退库`)
    );
  } catch (e) {
    console.error('处理失败:', e);
  } finally {
    showModal.value = false;
    currentCount.value = 0;
    pendingEPCs.value.clear();
  }
}, 400);

// 处理监听事件
function handletMqttMessage() {
  /**
   * 检查盘点方式，只有RFID模式才启用MQTT监听
   * 新增功能：支持两种盘点模式
   * 1. RFID模式：通过MQTT监听RFID标签扫描
   * 2. scanner模式：通过手动扫码输入条码
   */
  // 并存：不再受系统设置限制，始终订阅

  // 订阅标签 EPC（与取用一致的微批策略）
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    if (systemStore.inventoryType !== 'outbound') return;
    const raw = String(payload?.EPC ?? '');
    const EPC = normalizeEpc(raw);
    if (!EPC) return;
    if (pendingEPCs.value.has(EPC)) return;
    pendingEPCs.value.add(EPC);
    currentCount.value = pendingEPCs.value.size;
    debouncedProcess();
  });

  // 订阅盘点状态用于提示与异常汇总（仅在本页为当前盘点模式时处理，避免多页重复 toast）
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS, (payload, topic) => {
    const t = payload?.Type;
    if (systemStore.inventoryType !== 'outbound') return;
    if (t === 'fast_inventory_start') {
      if (isAwaitingStartAck.value) ackStart();
      // 收到开始确认，结束“启动中”
      isStarting.value = false;
      isInventoryBusy.value = true;
      message.info('盘点开始');
      exceptionBuffer.value.notInStockData.clear();
      exceptionBuffer.value.errorData.clear();
      exceptionBuffer.value.modeConflicts.clear();
      exceptionDialogShownInSession.value = false;
      showExceptionDialog.value = false;
    }
    if (t === 'fast_inventory_end') {
      // 盘点结束：忙态与启动态一并复位
      isInventoryBusy.value = false;
      isStarting.value = false;
      message.success('盘点结束');
      if (!exceptionDialogShownInSession.value) {
        const ns = Array.from(exceptionBuffer.value.notInStockData);
        const er = Array.from(exceptionBuffer.value.errorData);
        const mc = Array.from(exceptionBuffer.value.modeConflicts);
        if (mc.length || ns.length || er.length) {
          exceptionSummary.value = { modeConflicts: mc, notInStockData: ns, errorData: er } as any;
          showExceptionDialog.value = true;
          exceptionDialogShownInSession.value = true;
        }
      }
    }
  });
}

// 防重复订阅：keep-alive 场景下 activated 多次触发，需保证只订一次
let mqttBound = false;
function ensureMqttBound() {
  if (mqttBound) return;
  handletMqttMessage();
  mqttBound = true;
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
  // 并存：仅一次绑定订阅
  ensureMqttBound();
  // 注释：移除扫码模式的全局键盘监听，改为在弹窗组件中处理
});

// keep-alive: 在 tab 切换回本页时恢复 inventoryType，离开时置为中性，避免影响其他页的条件判断
onActivated(() => {
  systemStore.updateInventoryType('outbound');
  // 避免重复订阅
  ensureMqttBound();
});

onDeactivated(() => {
  systemStore.updateInventoryType('other');
});

onUnmounted(() => {
  systemStore.updateInventoryType('other');
  // 注释：移除扫码模式的全局键盘监听移除逻辑，现在在弹窗组件中处理
  emit('clear-stock');
});

const emit = defineEmits(['clear-stock']);

// 顶部“确认退库”按钮回调，调用子组件 submit
const handleParentSubmit = () => {
  if ((dialogRef as any)?.value?.submit) {
    isSubmitting.value = true;
    Promise.resolve((dialogRef as any).value.submit())
      .catch(() => {})
      .finally(() => (isSubmitting.value = false));
  } else {
    showDialog.value = true;
  }
};
</script>

<style scoped></style>
