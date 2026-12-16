<template>
  <div class="h-full flex flex-col">
    <n-alert v-if="pending" type="warning" class="mb-2">
      {{ pending.timestamp }} 有 {{ pending.items.length }} 个标签待确认，仓库绑定 {{ pending.bindingId }}，
      目标库位 {{ pending.target_location_id }}，原单 {{ pending.request_id }}。
      若上次未提交成功，重试会按原内容入库。
      <n-button :disabled="isSubmitting" @click="recoverInbound">核对并重试原单</n-button>
    </n-alert>
    <!-- 顶部操作区：布局与有单入库保持一致 -->
    <div class="transparent-card p-4 mb-4 rounded-xl">
      <div class="flex justify-between items-center mb-4">
        <h1 class="text-xl font-bold m-0 text-white" style="font-size: 24px">无单上架入库</h1>
        <div class="flex items-center gap-2">
          <n-tooltip v-if="startDisabledReason" trigger="click">
            <template #trigger>
              <span>
                <n-button
                  attr-type="button"
                  type="primary"
                  :disabled="isInventoryBusy || isStarting"
                  :class="{ 'pointer-events-none': isInventoryBusy || isStarting }"
                  @click="handleStartInventory"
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
                  @click="handleStartInventory"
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
                  @click="handleParentConfirm"
                >
                  确认上架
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
                  @click="handleParentConfirm"
                >
                  确认上架
                </n-button>
              </span>
            </template>
            确认上架
          </n-tooltip>
        </div>
      </div>

      <div class="flex justify-between items-center">
        <h2 class="text-sm text-white flex-1" style="font-size: 16px">
          入库货柜数量：{{ storageCabinetCount }} 个，入库耗材数量：{{ consumableCount }} 个
        </h2>
        <div class="flex items-center gap-2" style="width: 40%">
          <LocationSelect v-model="targetLocationId" auto-fill-default only-center />
        </div>
        <div class="flex items-center gap-2" style="width: 30%">
          <span class="text-xs text-white whitespace-nowrap">SPD 仓库：</span>
          <n-select
            v-model:value="selectedBindingId"
            :options="spdRepositories.map(it => ({ label: it.rpName || it.rpId, value: it.id }))"
            placeholder="请选择SPD仓库"
          />
        </div>
      </div>
    </div>

    <!-- 主体区域：使用统一的卡片布局包裹无单入库表格 -->
    <div class="transparent-card p-4 rounded-xl flex-1 overflow-hidden flex flex-col">
      <n-data-table :columns="columns" :data="paginatedData" :max-height="480" />
      <TablePaginate
        :total="pagination.totalItems"
        :page-size="pagination.pageSize"
        :current-page="pagination.currentPage"
        @page-change="handlePageChange"
      />
    </div>

    <!-- 盘点加载提示（与有单入库保持一致） -->
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />

    <!-- RFID 批量异常提示弹窗（与读码取用一致的汇总呈现） -->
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
          <div class="font-bold mb-1">取用未归还/已出库的耗材</div>
          <div v-for="(item, i) in exceptionSummary.modeConflicts" :key="i">{{ item }}</div>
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

    <!-- 扫码异常专用弹窗：仅展示本次扫码的异常明细 -->
    <n-modal
      :show="showScanExceptionDialog"
      preset="dialog"
      type="warning"
      title="耗材异常提示"
      style="width: auto"
      @update:show="showScanExceptionDialog = $event"
    >
      <n-card title="" style="min-width: 40vw; max-width: 45vw" content-style="overflow-x: auto; padding: 2px">
        <div v-for="(line, i) in scanExceptionLines" :key="i">{{ line }}</div>
        <template #footer>
          <div class="flex justify-end">
            <n-button type="primary" @click="showScanExceptionDialog = false">确认</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted, onUnmounted, watch, onActivated, onDeactivated } from 'vue';
import { NDataTable, NButton, useMessage, useDialog } from 'naive-ui';
import { debounce } from 'lodash';
import dayjs from 'dayjs';
import type { SavedBatch } from '@/service/api/inbound-pending';
import type { InboundReceipt } from '@/service/api/inbound-receipt';
import { readPendingInbound, retryInbound } from '@/service/api/stock';
import { inboundSummary } from '@/service/api/inbound-receipt';
import { useMqttStore, useSystemStore, useDeviceStore, useAuthStore } from '@/store';
import { useInventoryStartAck } from '@/hooks/useInventoryStartAck';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { createTableHeader } from '@/composables/table-header';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { normalizeEpc } from '@/utils/epc';
import LocationSelect from '@/components/location/LocationSelect.vue';
import {
  getConsumeOrReturnConsumablesByBarcodeApi,
  hasOrderInboundApi,
  inventoryApiByIP,
  queryStock,
  getSpdRepositoriesApi
} from '~/src/service/api';
// 已移除开门控件
import { speakText } from '~/src/utils';
import { TranscodingUtils } from '~/src/utils/transcoding';
import { generateMockConsumables } from './utils';

type TableDataItem = {
  batch: string;
  brand: string;
  code: string;
  expiryDate: string;
  id: string;
  manufacturer: string;
  name: string;
  num: string;
  price: string;
  productionDate: string;
  rfid: string;
  serialNumber: string;
  sn: string;
  spec: string;
  sphCode: string;
  sphId: number;
  spsId: number;
  unit: string;
  cabinetName: string;
};

const mqttStore = useMqttStore();
const EPCList = ref<string[]>([]);
const message = useMessage();
const authStore = useAuthStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const targetLocationId = ref<string>('');
// SPD 仓库列表与当前选择
const spdRepositories = ref<Array<{ id: number; rpId: string; rpName: string }>>([]);
const selectedBindingId = ref<number | null>(null);
const showModal = ref<boolean>(false); // 加载状态
const currentCount = ref<number>(0);
// 与读码取用对齐：EPC 待处理集合
const pendingEPCs = ref<Set<string>>(new Set());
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
const pending = ref<SavedBatch>();
async function refreshPending() {
  const actor = Number(authStore.userInfo.userId);
  pending.value = undefined;
  if (!actor) return;
  try {
    const saved = await readPendingInbound(actor, 'noOrder');
    if (actor === Number(authStore.userInfo.userId)) pending.value = saved;
  } catch {
    message.error('无法读取入库原单，请核对存储权限');
  }
}
onMounted(refreshPending);
onActivated(refreshPending);
async function recoverInbound() {
  if (!pending.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const receipt = await retryInbound(Number(authStore.userInfo.userId), 'noOrder', pending.value.request_id);
    await applyInboundReceipt(receipt);
  } catch (e) {
    message.error(e instanceof Error ? e.message : '原单未确认');
  } finally {
    isSubmitting.value = false;
    await refreshPending();
  }
}
// RFID 盘点会话异常弹窗与缓冲
const showExceptionDialog = ref(false);
const exceptionSummary = ref<{ modeConflicts: string[]; errorData: string[] }>({ modeConflicts: [], errorData: [] });
const exceptionBuffer = ref<{ modeConflicts: Set<string>; errorData: Set<string> }>({
  modeConflicts: new Set<string>(),
  errorData: new Set<string>()
});
const exceptionDialogShownInSession = ref(false);

// 统一：将异常写入缓冲并（可选）立即弹窗（手动扫码用）
function pushException(opts: { mode?: 'conflict' | 'error'; lines: string[]; openNow?: boolean }) {
  const { mode = 'error', lines, openNow } = opts;
  const set = mode === 'conflict' ? exceptionBuffer.value.modeConflicts : exceptionBuffer.value.errorData;
  lines.filter(Boolean).forEach(l => set.add(l));
  if (openNow) {
    exceptionSummary.value = {
      modeConflicts: Array.from(exceptionBuffer.value.modeConflicts),
      errorData: Array.from(exceptionBuffer.value.errorData)
    } as any;
    showExceptionDialog.value = true;
  }
}
// 扫码异常专用弹窗
const showScanExceptionDialog = ref(false);
const scanExceptionLines = ref<string[]>([]);
// 表格数据，这里使用模拟数据
const tableData = ref<Array<TableDataItem>>([]);
const searchBarcode = ref('');
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const inputRef = ref<HTMLInputElement>(); // 添加输入框引用
// 并存：始终允许扫码输入
const showScannerInput = computed(() => true);

// 初始化SPD仓库列表
onMounted(async () => {
  try {
    const { data } = await getSpdRepositoriesApi();
    if (Array.isArray(data) && data.length > 0) {
      spdRepositories.value = data;
      selectedBindingId.value = data[0].id;
    }
  } catch (_e) {
    // 加载SPD仓库列表失败
  }
});

// 顶部按钮禁用理由（与读码取用一致）
const dialogHasData = computed(() => tableData.value.length > 0);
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
  isSubmitting.value
    ? '正在提交…'
    : !dialogHasData.value
    ? '请先扫码或选择耗材后再确认'
    : !targetLocationId.value
    ? '请选择目标位置'
    : !selectedBindingId.value
    ? '请选择SPD仓库'
    : ''
);

// 定义取消方法
const handleCancel = (row: any) => {
  const index = tableData.value.findIndex((item: { rfid: any }) => item.rfid === row.rfid);
  if (index > -1) {
    tableData.value.splice(index, 1);
    updatePaginationTotal(); // 更新分页总数
    message.success('已取消该耗材入库');
  }
};

// 表格列配置
const columns = [
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    render: (_row: any, index: number) => index + 1
  },
  {
    title: () => createTableHeader('耗材子编码'),
    key: 'code'
  },
  {
    title: () => createTableHeader('耗材名称'),
    key: 'name'
  },
  {
    title: () => createTableHeader('规格型号'),
    key: 'spec'
  },
  {
    title: () => createTableHeader('生产厂家'),
    key: 'manufacturer'
  },
  {
    title: () => createTableHeader('品牌'),
    key: 'brand'
  },
  {
    title: () => createTableHeader('单位'),
    key: 'unit'
  },
  {
    title: () => createTableHeader('唯一码'),
    key: 'rfid'
  },
  {
    title: () => createTableHeader('批号'),
    key: 'batch'
  },
  {
    title: () => createTableHeader('入库货柜'),
    key: 'cabinetName'
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: (row: any) => {
      return h(NButton, { type: 'error', onClick: () => handleCancel(row) }, '取消');
    }
  }
];

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const inStockCabinet = ref<
  Record<
    string,
    {
      MAC: string; // 货柜MAC地址
      RFID: string[]; // RFID 卡号列表
      isStopInventory: boolean; // 是否已经停止盘点
    }
  >
>({}); // key-userID： 货柜MAC地址-userID

// 计算入库货柜数量
const storageCabinetCount = computed(() => {
  return Object.keys(inStockCabinet.value).length; // 假设 inStockCabinet 是一个对象，计算其键的数量
});

// 计算入库耗材数量
const consumableCount = computed(() => {
  // inStockCabinet.
  return tableData.value.length;
});

// 处理分页变化
// 修改后的分页数据计算
const paginatedData = computed(() => {
  const start = (pagination.value.currentPage - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  return tableData.value.slice(start, end);
});

// 更新分页总数
const updatePaginationTotal = () => {
  pagination.value.totalItems = tableData.value.length;
};

// 修改后的分页变化处理
const handlePageChange = (newPage: number) => {
  pagination.value = {
    ...pagination.value,
    currentPage: newPage
  };
  updatePaginationTotal(); // 确保总条目数同步更新
};

// 添加watch监听tableData变化
watch(
  () => tableData.value.length,
  () => {
    updatePaginationTotal();
    // 当数据变化时自动重置到第一页
    if (pagination.value.currentPage !== 1) {
      pagination.value.currentPage = 1;
    }
  },
  {}
);

//
const _debouncedConsumeApi = debounce(async (MAC: string) => {
  try {
    const cabinetID = deviceStore.getDeviceBymac(MAC)?.id;
    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }
    const { data, error } = await (async () => {
      // 添加300ms延迟，等待标签采集稳定
      await new Promise(resolve => {
        setTimeout(resolve, 300);
      });
      return getConsumeOrReturnConsumablesByBarcodeApi({ dataList: inStockCabinet.value[MAC].RFID });
    })();
    if (error || !data) {
      return;
    }

    const {
      notInStockList = [],
      inStockList = [],
      takenList = [],
      consumedList = [],
      usedReturnList = []
    } = data as any;

    // 异常聚合：无单入库仅允许 notInStock，其他状态全部归为异常提示
    inStockList.forEach((it: any) =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 已在耗材屋库存中，无法重复入库`)
    );
    takenList.forEach((it: any) =>
      exceptionBuffer.value.modeConflicts.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 取用未归还状态，不能入库`)
    );
    consumedList.forEach((it: any) =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 已消耗，不能入库`)
    );
    usedReturnList.forEach((it: any) =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 为消耗退回记录，不走无单入库`)
    );

    // 仅对 notInStockList 走 SPD 查询并加入待上架列表
    if (notInStockList.length > 0) {
      const RFIDString = notInStockList.join(',');

      const { data: spdData, error: spdError, msg: spdMsg } = await queryStock(RFIDString, selectedBindingId.value);
      if (spdError) {
        notInStockList.forEach((rfid: string) =>
          exceptionBuffer.value.errorData.add(`${rfid} ${spdError.msg || 'SPD 接口超时，未获取到耗材信息'}`)
        );
        return;
      }
      const items = spdData?.items as any[] | undefined;
      if (Array.isArray(items)) {
        message.success(`已获取到${items.length}条库存数据`);
        items.forEach(newItem => {
          const existingIndex = tableData.value.findIndex((item: { rfid: any }) => item.rfid === newItem.rfid);
          if (existingIndex > -1) {
            // 更新已存在条目
            tableData.value[existingIndex] = {
              ...newItem,
              cabinetName: deviceStore.getDeviceBymac(MAC)?.name || ''
            };
          } else {
            // 新增条目
            tableData.value.unshift({
              ...newItem,
              cabinetName: deviceStore.getDeviceBymac(MAC)?.name || ''
            });
          }
        });
      } else {
        notInStockList.forEach((rfid: string) =>
          exceptionBuffer.value.errorData.add(`${rfid} ${spdMsg || '未获取到 SPD 耗材信息'}`)
        );
      }
    } else {
      message.info(`暂无要上架入库的耗材信息！`);
      // speakText(`暂无要上架入库的耗材信息！`);
    }
  } catch (e) {
    message.error(`停止盘点处理失败: ${e}`);
  } finally {
    showModal.value = false; // 无论成功失败都关闭弹窗
    currentCount.value = 0; // 重置计数
    EPCList.value = []; // 清空 EPCList
    inStockCabinet.value[MAC].RFID = []; // 清空该货柜的 RFID 列表
  }
}, 500);

function handletMqttMessage() {
  // 在这里处理接收到的 MQTT 消息
  // 监听盘点结果消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, _topic) => {
    if (systemStore.inventoryType !== 'inbound') return;
    const raw = String(payload?.EPC ?? '');
    const EPC = normalizeEpc(raw);
    if (!EPC) return;
    if (pendingEPCs.value.has(EPC)) return;
    pendingEPCs.value.add(EPC);
    currentCount.value = pendingEPCs.value.size;
    debouncedProcess();
  });

  // 盘点状态：开始/结束（仅在本页为当前盘点模式时处理，避免多页重复 toast）
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS, (payload, _topic) => {
    const t = payload?.Type;
    if (systemStore.inventoryType !== 'inbound') return;
    if (t === 'fast_inventory_start') {
      if (isAwaitingStartAck.value) ackStart();
      // 收到开始确认，结束“启动中”
      isStarting.value = false;
      isInventoryBusy.value = true;
      // 与读码取用对齐：盘点开始提示
      message.info('盘点开始');
      // 会话开始：复位缓冲与弹窗开关
      exceptionBuffer.value.modeConflicts.clear();
      exceptionBuffer.value.errorData.clear();
      exceptionDialogShownInSession.value = false;
      showExceptionDialog.value = false;
    }
    if (t === 'fast_inventory_end') {
      // 盘点结束：忙态与启动态一并复位
      isInventoryBusy.value = false;
      isStarting.value = false;
      // 与读码取用对齐：盘点结束提示
      message.success('盘点结束');
      if (!exceptionDialogShownInSession.value) {
        const mc = Array.from(exceptionBuffer.value.modeConflicts);
        const er = Array.from(exceptionBuffer.value.errorData);
        if (mc.length || er.length) {
          exceptionSummary.value = { modeConflicts: mc, errorData: er } as any;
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

// 与取用对齐：EPC 微批解析（防抖，统一在此批处理）
const debouncedProcess = debounce(async () => {
  try {
    // 模式切换加固：仅在无单入库盘点模式下处理 EPC，防止切到其它页后仍消费旧会话数据
    if (systemStore.inventoryType !== 'inbound') return;
    const batch = Array.from(pendingEPCs.value);
    if (batch.length === 0) return;
    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({ dataList: batch });
    if (!data) return;

    const notInStock = Array.isArray((data as any)?.notInStockList) ? ((data as any).notInStockList as string[]) : [];
    const inStockArr = Array.isArray((data as any)?.inStockList) ? ((data as any).inStockList as any[]) : [];
    const takenArr = Array.isArray((data as any)?.takenList) ? ((data as any).takenList as any[]) : [];
    const consumedArr = Array.isArray((data as any)?.consumedList) ? ((data as any).consumedList as any[]) : [];
    const usedReturnArr = Array.isArray((data as any)?.usedReturnList) ? ((data as any).usedReturnList as any[]) : [];

    // 情况一（批量）：已在库 / 取用未归还 / 已消耗 / 消耗退回 → 聚合到会话缓冲
    inStockArr.forEach(it =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 已在耗材屋库存中，无法重复入库`)
    );
    takenArr.forEach(it =>
      exceptionBuffer.value.modeConflicts.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 取用未归还状态，不能入库`)
    );
    consumedArr.forEach(it =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 已消耗，不能入库`)
    );
    usedReturnArr.forEach(it =>
      exceptionBuffer.value.errorData.add(`${it?.name ?? ''} (${it?.rfid ?? ''}) 为消耗退回记录，不走无单入库`)
    );

    // notInStock → 查询 SPD 明细后入表
    if (notInStock.length > 0) {
      const RFIDString = notInStock.join(',');
      const { data: spdData, error: spdError, msg: spdMsg } = await queryStock(RFIDString, selectedBindingId.value);
      if (spdError) {
        // 情况二（批量）：SPD 查询失败或超时 → 将每个 RFID 生成一行错误
        notInStock.forEach(rfid =>
          exceptionBuffer.value.errorData.add(`${rfid} ${spdError.msg || 'SPD 接口超时，未获取到耗材信息'}`)
        );
        return;
      }
      const items = spdData?.items || [];
      if (Array.isArray(items) && items.length > 0) {
        const defaultCabinetName =
          deviceStore.getMainCabinet?.name || Object.values(deviceStore.getDevicesObj)[0]?.name || '';
        const newOnes = items.filter(newItem => !tableData.value.some(existing => existing.rfid === newItem.rfid));
        if (newOnes.length > 0) {
          tableData.value.unshift(...newOnes.map(newItem => ({ ...newItem, cabinetName: defaultCabinetName })));
          message.success(`已获取到${newOnes.length}条库存数据`);
        }
      } else {
        // SPD 成功但无 items：对本批 notInStock 的每个 RFID 给一行提示
        notInStock.forEach(rfid => exceptionBuffer.value.errorData.add(`${rfid} ${spdMsg || '未获取到 SPD 耗材信息'}`));
      }
    }
  } catch (_e) {
    // 处理失败
  } finally {
    showModal.value = false;
    currentCount.value = 0;
    pendingEPCs.value.clear();
  }
}, 400);

// 扫码查询处理方法（扫码异常统一走独立弹窗，正常结果累加到明细）
const handleSearch = async () => {
  try {
    if (!searchBarcode.value) {
      scanExceptionLines.value = ['请输入院内码或条形码'];
      showScanExceptionDialog.value = true;
      return;
    }

    // 监测耗材是否已经在tableData中存在
    const existingIndex = tableData.value.findIndex((item: { rfid: any }) => item.rfid === searchBarcode.value);
    if (existingIndex > -1) {
      scanExceptionLines.value = ['该耗材已存在，无需重复添加！'];
      showScanExceptionDialog.value = true;
      return;
    }
    // 新增自动清空逻辑
    const currentBarcode = searchBarcode.value;
    searchBarcode.value = ''; // 清空输入框以便下次扫码

    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({ dataList: [currentBarcode] });

    if (data) {
      const {
        notInStockList = [],
        inStockList = [],
        takenList = [],
        consumedList = [],
        usedReturnList = []
      } = data as any;

      // 扫码场景：异常仅通过专用弹窗提示，不参与盘点会话聚合弹窗
      if (Array.isArray(inStockList) && inStockList.length > 0) {
        const lines = inStockList.map(
          (it: any) => `${it?.name ?? ''} (${it?.rfid ?? currentBarcode}) 已在耗材屋库存中，无法重复入库`
        );
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
        return;
      }
      // 取用未归还 → 不能入库
      if (Array.isArray(takenList) && takenList.length > 0) {
        const lines = takenList.map(
          (it: any) => `${it?.name ?? ''} (${it?.rfid ?? currentBarcode}) 取用未归还状态，不能入库`
        );
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
        return;
      }
      // 已消耗 / 消耗退回 → 视为异常
      if (Array.isArray(consumedList) && consumedList.length > 0) {
        const lines = consumedList.map(
          (it: any) => `${it?.name ?? ''} (${it?.rfid ?? currentBarcode}) 已消耗，不能入库`
        );
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
        return;
      }
      if (Array.isArray(usedReturnList) && usedReturnList.length > 0) {
        const lines = usedReturnList.map(
          (it: any) => `${it?.name ?? ''} (${it?.rfid ?? currentBarcode}) 为消耗退回记录，不走无单入库`
        );
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
        return;
      }

      // 仅当 status = notInStock 时，才调用 SPD 接口查询耗材详细信息
      if (!Array.isArray(notInStockList) || notInStockList.length === 0) {
        scanExceptionLines.value = ['未找到对应的耗材信息'];
        showScanExceptionDialog.value = true;
        return;
      }

      //  调用 SPD 接口查询耗材详细信息
      const { data: spdData, error: spdError, msg: spdMsg } = await queryStock(currentBarcode, selectedBindingId.value);
      if (spdError) {
        // 情况二：未入过库，但 SPD 查询失败或超时 → 扫码异常弹窗提示
        const errMsg = spdError.msg || 'SPD 接口超时，未获取到耗材信息';
        scanExceptionLines.value = [`${currentBarcode} ${errMsg}`];
        showScanExceptionDialog.value = true;
        return;
      }

      const items = spdData?.items as any[] | undefined;
      if (Array.isArray(items) && items.length > 0) {
        items.forEach(newItem => {
          const existingIndexInTable = tableData.value.findIndex((item: { rfid: any }) => item.rfid === newItem.rfid);
          if (existingIndexInTable > -1) {
            // 已存在则忽略新增（避免重复）
          } else {
            // 新增条目
            tableData.value.unshift({
              ...newItem,
              cabinetName: deviceStore.getMainCabinet?.name || Object.values(deviceStore.getDevicesObj)[0]?.name || ''
            });
          }
        });
      } else {
        // SPD 成功但无 items：通过扫码异常弹窗提示
        scanExceptionLines.value = [`${currentBarcode} ${spdMsg || '未获取到 SPD 耗材信息'}`];
        showScanExceptionDialog.value = true;
      }
    }
  } catch (error) {
    scanExceptionLines.value = [`查询失败: ${(error as Error).message}`];
    showScanExceptionDialog.value = true;
  }
};

// 确认上架
const handleConfirm = async () => {
  try {
    if (pending.value) return message.warning("请先核对并重试原单");
    // 转换数据格式并调用hasOrderInboundApi
    const params = {
      userID: Number(authStore.userInfo.userId),
      type: 'noOrder',
      timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      target_location_id: targetLocationId.value,
      bindingId: selectedBindingId.value,
      items: tableData.value.map(
        (item: {
          code: any;
          name: any;
          spec: any;
          manufacturer: any;
          brand: any;
          unit: any;
          rfid: any;
          batch: any;
          productionDate: any;
          expiryDate: any;
          num: any;
          price: any;
          cabinetName: string;
        }) => ({
          code: item.code,
          name: item.name,
          spec: item.spec,
          manufacturer: item.manufacturer,
          brand: item.brand,
          unit: item.unit,
          rfid: item.rfid,
          batch: item.batch,
          productionDate: item.productionDate,
          expiryDate: item.expiryDate,
          number: Number(item.num),
          price: item.price,
          cabinetID: deviceStore.getDeviceByName(item.cabinetName) || 0
        })
      )
    };

    if (params.items.length === 0) {
      message.warning('请选择要上架的耗材');
      return;
    }
    const receipt = await hasOrderInboundApi(params);
    await applyInboundReceipt(receipt);
  } catch (e: any) {
    message.error(e.message || "上架未确认");
  } finally {
    await refreshPending();
  }
};

async function applyInboundReceipt(receipt: InboundReceipt) {
    const accepted = new Set(receipt.accepted);
    tableData.value = tableData.value.filter(item => !accepted.has(item.rfid));
    EPCList.value = EPCList.value.filter(tag => !accepted.has(tag));
    for (const cabinet of Object.values(inStockCabinet.value)) {
      cabinet.RFID = cabinet.RFID.filter(tag => !accepted.has(tag));
    }
    if (receipt.rejected.length) message.warning(inboundSummary(receipt), { duration: 10000 });
    else message.success(inboundSummary(receipt));
    if (!tableData.value.length && !pendingEPCs.value.size) {
      inStockCabinet.value = {};
      currentCount.value = 0;
      showModal.value = false;
    }
    pagination.value.totalItems = tableData.value.length;
    pagination.value.currentPage = 1;
}

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  // 模式隔离：仅在无单入库模式下接管扫码输入，避免与其它页面互相干扰
  if (systemStore.inventoryType !== 'inbound') return;
  if (!isInputFocused.value) {
    // 仅在非聚焦状态处理扫码枪输入
    if (e.key === 'Enter') {
      if (scanBuffer.value.length > 0) {
        searchBarcode.value = scanBuffer.value;
        handleSearch();
        scanBuffer.value = '';
      }
    } else if (e.key.length === 1) {
      scanBuffer.value += e.key;
    }
  }
};
const _handleInputFocus = () => {
  isInputFocused.value = true;
  // 激活软件盘（移除只读属性）
  if (inputRef.value) {
    inputRef.value.readOnly = false;
    inputRef.value.focus({ preventScroll: true }); // 防止页面滚动
  }
};

const handleInputBlur = () => {
  isInputFocused.value = false;
  // 设置只读属性阻止软件盘弹出
  if (inputRef.value) {
    inputRef.value.readOnly = true;
    // 触发虚拟键盘隐藏（Android/iOS通用方案）
    inputRef.value.blur();
  }
};

onMounted(() => {
  // 初始化时加载第一页数据
  systemStore.updateInventoryType('inbound');
  EPCList.value = [];
  currentCount.value = 0;

  inStockCabinet.value = {};
  // 并存：初始化订阅与扫码监听（仅一次）
  ensureMqttBound();
  window.addEventListener('keydown', handleGlobalKeydown);
  handleInputBlur();

  handlePageChange(pagination.value.currentPage);
});

// keep-alive 场景：tab 切换仅触发 activated/deactivated，不会触发 unmounted/mounted。
// 因此前后切换后需恢复正确的 inventoryType，保证 RFID 事件不过滤。
onActivated(() => {
  systemStore.updateInventoryType('inbound');
  // 避免重复订阅
  ensureMqttBound();
});

onDeactivated(() => {
  // 退出当前tab时置为中性，防止其它页面收到本页条件误判
  systemStore.updateInventoryType('other');
});

onUnmounted(() => {
  systemStore.updateInventoryType('other');
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS);
  // 并存：统一移除全局键盘事件监听
  window.removeEventListener('keydown', handleGlobalKeydown);
});

// 顶部“确认上架”按钮回调（复用现有提交函数）
const handleParentConfirm = () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  Promise.resolve(handleConfirm())
    .catch(() => {})
    .finally(() => (isSubmitting.value = false));
};

// 顶部“开始盘点”按钮回调（与读码取用一致的触发路径）
const handleStartInventory = async () => {
  (document.activeElement as HTMLElement)?.blur?.();
  if (isStarting.value || isInventoryBusy.value) return;
  isStarting.value = true;
  try {
    // 确保设备列表已初始化（只存在主柜也可）
    if (!deviceStore.devices || deviceStore.devices.length === 0) {
      await deviceStore.fetchDevices?.();
    }

    // 1) 主柜 IP 优先；2) 回退所有设备 IP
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
    beginAck();
    message.info('已开始读码盘点，请将耗材置于读区');
  } catch (_e) {
    // 启动读码盘点失败
  } finally {
    if (!isAwaitingStartAck.value && !isInventoryBusy.value) {
      isStarting.value = false;
    }
  }
};
</script>

<style scoped>
.center-title {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}

.stock-in {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  font-size: larger;
}

.special-title {
  text-align: center;
  /* 文字居中对齐 */
  font-size: 1.5em;
  /* 字体调大 */
  flex-grow: 1;
  /* 让标题占据剩余空间 */
}

/* 可以根据需要添加样式 */
</style>

<style scoped>
/* 新增加载动画样式 */
.inventory-loading-dialog {
  width: 380px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.loading-content {
  display: flex;
  align-items: center;
  padding: 24px;
  gap: 16px;
}

.loading-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.progress-bar {
  height: 4px;
  background: #e8e8e8;
  border-radius: 2px;
  overflow: hidden;
  position: relative;
}

.progress-bar::after {
  content: '';
  position: absolute;
  left: -50%;
  width: 200%;
  height: 100%;
  background: linear-gradient(90deg, transparent 0%, #409eff 50%, transparent 100%);
  animation: progress 1.5s infinite linear;
}

@keyframes progress {
  0% {
    transform: translateX(0);
  }

  100% {
    transform: translateX(50%);
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
