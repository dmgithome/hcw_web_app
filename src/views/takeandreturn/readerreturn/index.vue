<template>
  <div class="h-full flex flex-col">
    <!-- 顶部操作区 -->
    <div class="transparent-card p-4 mb-4 flex justify-between items-center rounded-xl">
      <div class="flex items-center">
        <h1 class="text-xl font-bold m-0 text-white" style="font-size: 24px !important">读码归还</h1>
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
                确认归还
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
                确认归还
              </n-button>
            </span>
          </template>
          确认归还
        </n-tooltip>
        <!-- 新增：确认归还并登出按钮 -->
        <n-tooltip v-if="submitDisabledReason" trigger="click">
          <template #trigger>
            <span>
              <n-button
                attr-type="button"
                type="warning"
                :disabled="!dialogHasData || isSubmitting"
                :class="{ 'pointer-events-none': !dialogHasData || isSubmitting }"
                @click="handleParentSubmitAndLogout"
              >
                确认归还并登出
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
                type="warning"
                :disabled="!dialogHasData || isSubmitting"
                @click="handleParentSubmitAndLogout"
              >
                确认归还并登出
              </n-button>
            </span>
          </template>
          确认归还并登出
        </n-tooltip>
      </div>
    </div>

    <!-- 主要内容区 -->
    <div class="flex-1 transparent-table">
      <!-- 为 Dialog 组件添加 rowData 属性，这里假设初始值为空对象 -->
      <Dialog
        ref="dialogRef"
        :visible="showDialog"
        :row-data="returnData"
        @update:visible="showDialog = $event"
        @confirm="handleConfirm"
        @has-data-change="childHasData = $event"
        @row-removed="handleRowRemoved"
      />
    </div>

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
          <div class="font-bold mb-1">未取用无法归还</div>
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
import { ref, onMounted, onUnmounted, watch, computed, nextTick } from 'vue';
import { useMessage } from 'naive-ui';
import { debounce } from 'lodash';
import dayjs from 'dayjs';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { normalizeEpc } from '@/utils/epc';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { useInventoryStartAck } from '@/hooks/useInventoryStartAck';
import { useSystemStore, useMqttStore, useDeviceStore, useAuthStore } from '~/src/store';
import { getConsumeOrReturnConsumablesByBarcodeApi, inventoryApiByIP } from '~/src/service';
// 已移除开门控件
import { speakText } from '~/src/utils';
import Dialog from './component/dialog.vue';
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
const authStore = useAuthStore();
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
    manufacturer: string;
    unit?: string;
    // 来源地点：最近一次取用时的来源仓库（用于展示）
    from_location_id?: string;
    from_location_name?: string;
    // 当前库存所在地点（用于并发校验）
    current_location_id?: string | number;
    current_location_name?: string;
    addedAt?: string;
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
const dialogRef = ref<any>();
// 同时兼容父级（RFID批量）与子组件（扫码添加）的数据源
const dialogHasData = computed(() => returnData.value.length > 0 || childHasData.value);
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
const showExceptionDialog = ref(false);
const exceptionSummary = ref({
  modeConflicts: [] as string[],
  notInStockData: [] as string[],
  errorData: [] as string[]
});
// 新增：异常结果缓冲（会话内聚合），仅在盘点结束后统一弹窗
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

// 始终支持扫码添加
const showScannerInput = computed(() => true);

// 注释：移除父组件的全局键盘监听，改为在弹窗组件中处理
// 这样可以确保只有在弹窗打开时才进行扫码监听，避免在父页面误触发

// 注释：移除父组件的扫码查询函数，该功能已移至弹窗组件中处理

// 开始读码盘点（归还）按钮点击事件处理函数
const handleStartReturn = async () => {
  // 先使按钮失焦，隔离扫码回车再次触发
  (document.activeElement as HTMLElement)?.blur?.();
  if (isStarting.value || isInventoryBusy.value) return;
  isStarting.value = true;
  // 显示弹窗
  showDialog.value = true;

  try {
    // 优先选择主柜，否则退化为所有已知设备 IP
    const mainIP = deviceStore.getMainCabinet?.ipAddress;
    const cabinetIPList = (mainIP ? [mainIP] : deviceStore.devices.map(d => d.ipAddress).filter(Boolean)) as string[];

    if (!cabinetIPList.length) {
      message.error('未获取到货柜IP，无法启动读码盘点');
      return;
    }

    const { error } = await inventoryApiByIP({ cabinetIPList });
    if (error) {
      message.error(`启动读码盘点失败：${error}`);
      isInventoryBusy.value = false;
      return;
    }
    beginAck();
    message.info('已开始读码盘点，请将耗材置于读区');
  } catch (e) {
    console.error('启动读码盘点失败:', e);
    message.error('启动读码盘点失败，请检查网络或设备状态');
  } finally {
    if (!isAwaitingStartAck.value && !isInventoryBusy.value) {
      isStarting.value = false;
    }
  }
};

// 微批解析：统一走条码解析接口（归还页使用 returnList）
const pendingEPCs = ref<Set<string>>(new Set());
const debouncedProcess = debounce(async () => {
  try {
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

    // 允许 taken 和 usedReturn 状态的耗材归还
    const list = [...((takenList as any[]) || []), ...((usedReturnList as any[]) || [])];
    if (list.length > 0) {
      const items = list
        .map((item: any) => ({
          rfid: item.rfid,
          id: item.id,
          number: 1,
          name: item.name,
          code: item.code,
          spec: item.spec,
          batch: item.batch,
          manufacturer: item.manufacturer,
          unit: item.unit,
          brand: item.brand,
          cabinetID: item.cabinetID,
          // 地点相关字段从接口透传，用于展示与并发校验
          from_location_id: item.from_location_id,
          from_location_name: item.from_location_name,
          current_location_id: item.current_location_id,
          current_location_name: item.current_location_name,
          addedAt: dayjs().format('YYYY-MM-DD HH:mm:ss')
        }))
        .filter(newItem => !returnData.value.some(existingItem => existingItem.rfid === newItem.rfid));
      returnData.value.push(...items);
    }
    // 归还模式的异常汇总：
    // inStockList（已在耗材屋，无需归还）、notInStockList、consumed / usedReturn 归为 errorData
    const modeConflicts = Array.isArray(inStockList)
      ? (inStockList as any[]).map(it => `${it.name ?? ''} (${it.rfid ?? ''}) 已在耗材屋，无需归还`).filter(Boolean)
      : [];
    const notInStock = Array.isArray(notInStockList) ? (notInStockList as string[]) : [];
    const errorArr: string[] = [];
    if (Array.isArray(consumedList)) {
      (consumedList as any[]).forEach(it => errorArr.push(`${it?.name ?? ''} (${it?.rfid ?? ''}) 已消耗，不能归还`));
    }
    // 批处理阶段仅累加异常，不立即弹窗，等盘点结束统一展示
    if (modeConflicts.length || notInStock.length || errorArr.length) {
      modeConflicts.forEach(s => exceptionBuffer.value.modeConflicts.add(s));
      notInStock.forEach(s => exceptionBuffer.value.notInStockData.add(String(s)));
      errorArr.forEach(s => exceptionBuffer.value.errorData.add(s));
    }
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
  // 订阅标签 EPC
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    const raw = String(payload?.EPC ?? ''); // 不做trim，保持原值
    if (!raw) return;
    const EPC = normalizeEpc(raw);
    if (pendingEPCs.value.has(EPC)) return;
    pendingEPCs.value.add(EPC);
    currentCount.value = pendingEPCs.value.size;
    debouncedProcess();
  });

  // 订阅盘点状态用于提示
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS, (payload, topic) => {
    const t = payload?.Type;
    if (t === 'fast_inventory_start') {
      if (isAwaitingStartAck.value) ackStart();
      // 设备确认开始后，按钮不应再保持“启动中”
      isStarting.value = false;
      isInventoryBusy.value = true;
      message.info('盘点开始');
      // 会话开始：复位缓冲与弹窗开关
      exceptionBuffer.value.modeConflicts.clear();
      exceptionBuffer.value.notInStockData.clear();
      exceptionBuffer.value.errorData.clear();
      exceptionDialogShownInSession.value = false;
      showExceptionDialog.value = false;
    }
    if (t === 'fast_inventory_end') {
      // 盘点结束：解除忙态并确保启动态复位
      isInventoryBusy.value = false;
      isStarting.value = false;
      message.success('盘点结束');
      // 会话结束：若存在异常，合并一次性弹窗
      if (!exceptionDialogShownInSession.value) {
        const mc = Array.from(exceptionBuffer.value.modeConflicts);
        const ns = Array.from(exceptionBuffer.value.notInStockData);
        const er = Array.from(exceptionBuffer.value.errorData);
        if (mc.length || ns.length || er.length) {
          exceptionSummary.value = { modeConflicts: mc, notInStockData: ns, errorData: er };
          showExceptionDialog.value = true;
          exceptionDialogShownInSession.value = true;
        }
      }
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

// 子组件移除行时同步更新去重数据源
const handleRowRemoved = (row: { id: number; rfid: string }) => {
  returnData.value = returnData.value.filter(item => !(item.id === row.id && item.rfid === row.rfid));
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
          manufacturer: newVal.manufacturer,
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
  showDialog.value = true; // 页面打开即可支持扫码
  handletMqttMessage();
});

onUnmounted(() => {
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS);
  emit('clear-stock');
});

const emit = defineEmits(['clear-stock']);

// 父级“确认归还”按钮回调，调用子组件 submit
const handleParentSubmit = () => {
  if (dialogRef.value?.submit) {
    isSubmitting.value = true;
    Promise.resolve(dialogRef.value.submit())
      .catch(() => {})
      .finally(() => (isSubmitting.value = false));
  }
};

// 新增：父级“确认归还并登出”按钮回调，提交成功后执行登出
const handleParentSubmitAndLogout = async () => {
  if (!dialogRef.value?.submit) return;
  isSubmitting.value = true;
  try {
    const success: boolean = await dialogRef.value.submit();
    if (!success) return;

    await systemStore.initSystemSettings();
    if (systemStore.systemSettings?.systemExitLoginDisplayPage === 'loginpage') {
      authStore.resetAuthStore({ redirectToLogin: true }, 'manualogout');
    } else {
      authStore.resetAuthStore({ redirectToLogin: false }, 'manualogout');
    }
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<style scoped></style>
