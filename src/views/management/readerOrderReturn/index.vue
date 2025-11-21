<template>
  <div class="h-full flex flex-col">
    <!-- 顶部操作区 -->
    <div class="transparent-card p-4 mb-4 rounded-xl">
      <div class="flex justify-between items-center mb-4">
        <h1 class="text-xl font-bold m-0 text-white" style="font-size: 24px">有单读码退库</h1>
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
                  :disabled="!hasAddedItems || isSubmitting || !targetLocationId"
                  :class="{ 'pointer-events-none': !hasAddedItems || isSubmitting }"
                  @click="handleConfirmReturn"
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
                  :disabled="!hasAddedItems || isSubmitting"
                  @click="handleConfirmReturn"
                >
                  确认退库
                </n-button>
              </span>
            </template>
            确认退库
          </n-tooltip>
        </div>
      </div>

      <div class="flex justify-between items-center">
        <h2 class="text-sm text-white flex-1" style="font-size: 16px">
          退库涉及订单数：{{ returnOrderList.length }}个，退库货柜数：{{
            statisticsData.cabinetCount
          }}个，退库耗材数：{{ statisticsData.materialCount }}个
        </h2>
        <div class="flex gap-2" style="width: 40%">
          <LocationSelect v-model="targetLocationId" auto-fill-default only-default-inbound-return />
          <n-input
            v-if="showScannerInput"
            ref="scannerInputRef"
            v-model:value.trim="scannerInput"
            placeholder="请输入院内码或条形码"
            clearable
            class="flex-1"
            @keyup.enter="handleScannerInput"
            @focus="handleInputFocus"
            @blur="handleInputBlur"
          />
          <n-button v-if="showScannerInput" type="primary" @click="handleScannerInput">添加</n-button>
        </div>
      </div>
    </div>

    <div v-show="returnOrderList.length === 0">
      <p class="text-center text-2xl text-gray-400">暂无退库单数据...</p>
    </div>

    <div v-if="returnOrderList.length > 0" class="flex flex-1 overflow-hidden gap-4">
      <div class="w-1/5 transparent-card p-4 overflow-y-auto h-full rounded-xl">
        <ul>
          <li
            v-for="order in returnOrderList"
            :key="order.id"
            class="p-2 hover:bg-white/10 cursor-pointer border-b border-white/20 text-white"
            :class="{
              'bg-blue-500/20 text-blue-300': order.id === activeTab
            }"
            style="
              font-size: 16px;
              text-align: center;
              width: 100%;
              padding-bottom: 4px;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            "
            @click="handleTabChange(order.id)"
          >
            {{ order.name }}
          </li>
        </ul>
      </div>
      <div class="w-4/5 transparent-card p-4 flex flex-col justify-between h-full rounded-xl">
        <div class="flex-1 overflow-y-auto transparent-table">
          <div v-if="formData.items.length > 0" class="space-y-3">
            <div
              v-for="(item, index) in formData.items"
              :key="item.rfid || index"
              class="border border-white/20 rounded-md p-3 bg-white/5"
            >
              <div class="flex justify-between items-center mb-2">
                <span class="font-medium text-lg text-white">{{ item.name || '未命名耗材' }}</span>
                <span v-if="item.status" class="text-xs text-green-200 bg-green-800/50 px-2 py-1 rounded">已确认</span>
              </div>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-300">
                <span>
                  <strong>唯一码：</strong>
                  {{ item.rfid }}
                </span>
                <span>
                  <strong>耗材子编码：</strong>
                  {{ item.code }}
                </span>
                <span>
                  <strong>批号：</strong>
                  {{ item.batch }}
                </span>
                <span>
                  <strong>数量：</strong>
                  {{ item.number }}
                </span>
                <span>
                  <strong>规格型号：</strong>
                  {{ item.spec }}
                </span>
                <span>
                  <strong>品牌：</strong>
                  {{ item.brand }}
                </span>
                <span>
                  <strong>生产厂家：</strong>
                  {{ item.manufacturer }}
                </span>
                <span>
                  <strong>退库仓柜：</strong>
                  {{ item.cabinet?.name || '未知货柜' }}
                </span>
              </div>
            </div>
          </div>
          <n-empty v-else description="当前退库单暂无耗材" />
        </div>
      </div>
    </div>

    <n-modal
      :show="showExceptionDialog"
      preset="dialog"
      type="warning"
      title="耗材异常提示"
      style="width: auto"
      @update:show="showExceptionDialog = $event"
    >
      <n-card title="" style="min-width: 45vw; max-width: 50vw" content-style="overflow-x: auto; padding: 2px">
        <div v-if="unknownRFIDs.size > 0">
          <div class="font-bold mb-1">不在退库单中的标签</div>
          <div v-for="(item, i) in Array.from(unknownRFIDs)" :key="i">{{ item }}</div>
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
// 导入所需的组件和API
import { ref, onMounted, onUnmounted, watch, onActivated, onDeactivated } from 'vue';
import { computed } from 'vue';
import { useMessage } from 'naive-ui';
import { debounce } from 'lodash'; // 导入防抖函数
import { MQTT_TOPICS } from '@/settings/mqttTopic'; // 导入MQTT主题
import { inventoryApiByIP } from '@/service/api';
import InventoryLoading from '@/components/common/inventory-loading.vue'; // 导入加载组件
import { useInventoryStore } from '@/store/modules/inventory';
import LocationSelect from '@/components/location/LocationSelect.vue';
import { normalizeEpc } from '@/utils/epc';
import type { ManagementOutbound } from '~/src/typings/stock';
import {
  getHasOrderReturnDetailApi,
  getConsumeOrReturnConsumablesByBarcodeApi,
  submitHasOrderReturnApi
} from '~/src/service'; // 导入API函数
import { useSystemStore, useMqttStore, useDeviceStore, useAuthStore } from '~/src/store'; // 导入store

const inventoryStore = useInventoryStore();

type orderItem = {
  id?: number;
  cabinetID?: number;
  code: string;
  name: string;
  spec: string;
  manufacturer: string;
  brand: string;
  unit: string;
  rfid: string;
  batch: string;
  number: number;
  cabinet?: {
    name: string;
  };
  status?: boolean; // 耗材状态 true:已获取；false:未获取
};

const props = defineProps({
  selectedMaterial: {
    type: Object,
    default: () => ({})
  }
});
const hasAddedItems = computed(() => {
  return formData.value.items.some(item => item.status === true);
});

// 初始化消息组件和store
const message = useMessage();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const mqttStore = useMqttStore();
const authStore = useAuthStore();
// MQTT和RFID相关状态
const EPCList = ref<string[]>([]); // 存储所有扫描到的EPC标签列表
const inventoryData = ref<
  Record<
    string,
    {
      MAC: string; // 货柜MAC地址
      RFID: string[]; // RFID 卡号列表
      isStopInventory: boolean; // 是否已经停止盘点
    }
  >
>({}); // key: 货柜MAC地址
const showModal = ref(false); // 控制加载模态框显示
const currentCount = ref(0); // 当前扫描到的耗材数量
const isStarting = ref(false);
const isInventoryBusy = ref(false);
import { useInventoryStartAck } from '@/hooks/useInventoryStartAck';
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
  isSubmitting.value ? '正在提交…' : !hasAddedItems.value ? '请先扫码或选择耗材后再确认' : ''
);
const unknownRFIDs = ref<Set<string>>(new Set());
const showExceptionDialog = ref(false);

// API数据相关的响应式变量
// 统计信息数据
const statisticsData = ref({
  returnOrderCount: 0, // 退库单数量
  cabinetCount: 0, // 退库货柜数
  materialCount: 0 // 退货耗材数
});
// 当前盘点方式是否为扫描器
// 并存模式：始终启用扫码输入
const showScannerInput = computed(() => true);

const scannerInput = ref('');
const scannerInputRef = ref<HTMLInputElement>();
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);

// 带退库单数据
const formData = ref<{
  orderNo: string;
  orderType: string;
  reason: string;
  time: string;
  items: Array<orderItem>;
}>({
  orderNo: '',
  orderType: 'hasOrder',
  reason: 'other',
  time: '',
  items: []
});

// 退库单列表（用于动态生成标签页）
const returnOrderList = ref<Array<{ id: string; name: string }>>([]);
// 动态生成的标签页数据
const tabDataMap = ref<Record<string, any>>({});
// 标签页相关数据
const activeTab = ref(''); // 当前激活的标签页，初始为空

// 从效期预警跳转好退库单耗材页面
watch(
  () => props.selectedMaterial,
  (newVal: any) => {
    if (newVal && newVal.rfid) {
      setTimeout(() => {
        const targetOrder = Object.values(tabDataMap.value).find(order =>
          order.items.some((item: any) => item.rfid === newVal.rfid)
        );

        if (targetOrder) {
          const tabKey = Object.keys(tabDataMap.value).find(
            key => tabDataMap.value[key].orderNo === targetOrder.orderNo
          );
          if (tabKey) {
            activeTab.value = tabKey;
            formData.value.items = targetOrder.items;
          }
        } else {
          message.warning(`${newVal.rfid} 耗材不在任何退库单中，无法进行退库操作。`);
        }
      }, 300);
    }
  },
  {
    immediate: true,
    deep: true
  }
);
// API接口函数
// 获取退库单详情的API函数
const fetchReturnOrderDetail = async (type?: string) => {
  try {
    // 清空现有数据，确保刷新时数据正确
    returnOrderList.value = [];
    tabDataMap.value = {};
    activeTab.value = '';
    formData.value.items = [];

    const response = await getHasOrderReturnDetailApi(type ? type : 'get');
    if (response && response.orders && response.orders.length > 0) {
      // 更新退库单数据
      const orders = response.orders;

      // 更新统计信息
      statisticsData.value = {
        returnOrderCount: orders.length,
        cabinetCount: new Set(
          orders
            .flatMap(order => order.items.map((item: { cabinet: { name: any } }) => item.cabinet?.name || ''))
            .filter(name => name)
        ).size,
        materialCount: orders.reduce(
          (total, order) =>
            total + order.items.reduce((sum: any, item: { number: any }) => sum + (item.number || 0), 0),
          0
        )
      };

      // 动态生成标签页数据
      tabDataMap.value = {};
      returnOrderList.value = [];

      orders.forEach((order, index) => {
        const tabKey = order.orderNo || `退库单${index + 1}`;

        // 添加到标签页列表
        returnOrderList.value.push({
          id: tabKey,
          name: tabKey
        });

        // 设置标签页数据
        tabDataMap.value[tabKey] = {
          orderNo: order.orderNo,
          orderType: 'hasOrder',
          reason: order.reason || 'other',
          time: order.createAt,
          items: order.items.map((item: { cabinet: { name: any } }) => ({
            ...item,
            cabinet: { name: item.cabinet?.name || '未知货柜' },
            status: false // 初始状态为未获取
          }))
        };
      });

      // 设置默认激活的标签页为第一个
      if (returnOrderList.value.length > 0) {
        activeTab.value = returnOrderList.value[0].id;
      }

      // 更新当前显示的表格数据
      const currentTabData = tabDataMap.value[activeTab.value];
      if (currentTabData) {
        formData.value.items = currentTabData.items;
      }
    } else {
      message.warning('暂无退库单');
      statisticsData.value = {
        returnOrderCount: 0,
        cabinetCount: 0,
        materialCount: 0
      };
    }
  } catch (error) {
    console.error('获取退库单详情失败:', error);
    message.error('获取退库单详情失败');
    statisticsData.value = {
      returnOrderCount: 0,
      cabinetCount: 0,
      materialCount: 0
    };
  }
};

// 初始化数据的函数
const initializeData = async () => {
  await fetchReturnOrderDetail();
};

// const dialogVisible = ref(false); // 已移除，使用showModal
// const currentDialogData = ref<any>({}); // 已移除，直接使用formData

// 处理确认退库按钮点击事件
const targetLocationId = ref<string>('');
const handleConfirmReturn = async () => {
  // 需要判断当前的formatData中的每一项的status是否为true，如果有一项为false，则不能提交
  inventoryStore.scanProgress = 4;
  const hasUnaddedItems = formData.value.items.some(item => !item.status);
  if (hasUnaddedItems) {
    message.warning('该退库单中有未添加的耗材，请先添加耗材');
    return;
  }
  // 构建提交参数

  const submitParams: ManagementOutbound.HasOrderReturnParams & { target_location_id: string } = {
    userID: Number(authStore.userInfo.userId),
    orderNo: formData.value.orderNo || activeTab.value,
    type: 'hasOrder',
    target_location_id: targetLocationId.value,
    items: formData.value.items.map(item => ({
      id: item.id || 0,
      rfid: item.rfid,
      number: item.number,
      cabinetID: item.cabinetID || 0
    }))
  };
  // 调用API提交退库单
  const { error, data, message: msg } = await submitHasOrderReturnApi(submitParams);
  if (error) {
    inventoryStore.scanProgress = 3;
    return;
  }
  if (data) {
    message.success(`${msg}`);
    inventoryStore.scanProgress = 1;
    // 刷新数据
    initializeData();
  }
};
// 处理标签页切换事件（可选）
const handleTabChange = (value: string) => {
  // 根据选中的标签页更新表格数据
  const selectedData = tabDataMap.value[value as keyof typeof tabDataMap.value];

  if (selectedData) {
    // 更新表格数据
    formData.value.orderNo = selectedData.orderNo;
    formData.value.orderType = selectedData.orderType;
    formData.value.reason = selectedData.reason;
    formData.value.time = selectedData.time;
    formData.value.items = selectedData.items.map((item: { status: boolean }) => ({
      ...item,
      status: false // 确保status属性存在
    }));
  } else {
    console.error('未找到标签页数据:', value);
  }
};

// 定义表格列
const debouncedProcess = debounce(async (MAC: string) => {
  try {
    // 标记当前货柜已停止盘点，避免重复处理
    if (inventoryData.value[MAC]) {
      inventoryData.value[MAC].isStopInventory = true;
    }

    // 获取货柜ID
    const cabinetID = deviceStore.getDeviceBymac(MAC)?.id;
    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }

    // 如果没有扫描到RFID标签，则不处理
    // if (!inventoryData.value[MAC]?.RFID || inventoryData.value[MAC].RFID.length === 0) {
    //   console.log("未扫描到RFID标签，不处理");
    //   return;
    // }

    // 调用API获取RFID对应的耗材信息（统一走条码解析）
    const response = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: inventoryData.value[MAC].RFID
    });

    // 处理API返回的耗材数据
    if (response && response.data) {
      // 获取returnList中的耗材数据（退库场景）
      const takeItems = response.data.takeList || [];
      const errorItems = response.data.errorData || [];
      const notInStockItems = response.data.notInStockData || [];
      const returnItems = response.data.returnList || [];

      const notInFormDataCodes: string[] = [];
      const _rs = takeItems.forEach((item: any) => {
        // 查找当前耗材是否在退库单中
        const existingIndex = formData.value.items.findIndex(formItem => formItem.rfid === item.rfid);
        if (existingIndex > -1) {
          // 更新状态并移动到第一行
          formData.value.items[existingIndex].status = true;
          // 加一个id字段，用于记录该耗材的id
          formData.value.items[existingIndex].id = item.id;
          formData.value.items[existingIndex].cabinetID = item.cabinetID || cabinetID;
          const [movedItem] = formData.value.items.splice(existingIndex, 1);
          formData.value.items.unshift(movedItem);
        } else {
          // 记录不在退库单中的耗材院内码
          notInFormDataCodes.push(item.rfid);
        }
      });
      // 记录异常情况
      if (errorItems.length > 0) {
        console.warn('发现异常数据:', errorItems);
        message.warning(`异常耗材:${errorItems.join(', ')}`);
      }
      // 循环结束后统一提示
      if (notInFormDataCodes.length > 0 || notInStockItems.length > 0 || returnItems.length > 0) {
        const warningParts: string[] = [];
        if (notInFormDataCodes.length > 0) {
          warningParts.push(`非本退库单耗材: ${notInFormDataCodes.join(', ')}`);
        }
        if (notInStockItems.length > 0) {
          warningParts.push(`未入库耗材: ${notInStockItems.join(', ')}`);
        }
        if (returnItems.length > 0) {
          warningParts.push(
            `取用未归还耗材: ${returnItems
              .map((item: any) => item.rfid)
              .filter(Boolean)
              .join(', ')}`
          );
        }
        if (warningParts.length > 0) {
          message.warning(warningParts.join('；'));
        }
      }
    }
  } catch (e) {
    console.error('处理失败:', e);
  } finally {
    // 重置状态，准备下一次扫描
    inventoryData.value[MAC].isStopInventory = false;
    EPCList.value = [];
    inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
    debouncedProcess.cancel();
    if (showModal.value) {
      showModal.value = false;
    }
  }
}, 500); // 3秒防抖，避免频繁调用API

function handleMqttMessage() {
  /**
   * 检查盘点方式，只有RFID模式才启用MQTT监听
   * 新增功能：支持两种盘点模式
   * 1. RFID模式：通过MQTT监听RFID标签扫描
   * 2. scanner模式：通过手动扫码输入条码
   */
  // 并存：不再基于系统设置早退，始终启用订阅
  // 订阅RFID标签消息，当用户取出耗材时，RFID读取器会发送标签信息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    if (systemStore.inventoryType === 'hasReturn') {
      // 确认当前是退库模式
      const { EPC: rawEPC, IP: MAC } = payload;
      // 处理EPC数据格式
      const EPC = normalizeEpc(String(rawEPC ?? ''));

      // 避免重复添加同一个EPC
      if (EPCList.value.includes(EPC)) {
        return;
      }
      // 添加到EPC列表并更新计数
      EPCList.value.push(EPC);
      currentCount.value++;
      // 将RFID信息保存到对应货柜的数据中
      if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(EPC)) {
        inventoryData.value[MAC].RFID.push(EPC);
      } else {
        // 如果该货柜的数据不存在，初始化一个
        if (!inventoryData.value[MAC]) {
          inventoryData.value[MAC] = {
            MAC,
            RFID: [EPC],
            isStopInventory: false
          };
        }
        // 未匹配到退库单的标签，汇总异常
        unknownRFIDs.value.add(EPC);
      }
    }
  });
  // 盘点开始/结束
  // 盘点状态：仅在本页为当前盘点模式时处理，避免多页重复 toast
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS, payload => {
    const t = payload?.Type;
    if (systemStore.inventoryType !== 'hasReturn') return;
    if (t === 'fast_inventory_start') {
      if (isAwaitingStartAck.value) ackStart();
      // 收到开始确认，结束“启动中”
      isStarting.value = false;
      isInventoryBusy.value = true;
      unknownRFIDs.value.clear();
      showExceptionDialog.value = false;
      message.info('盘点开始');
    }
    if (t === 'fast_inventory_end') {
      // 盘点结束：忙态与启动态一并复位
      isInventoryBusy.value = false;
      isStarting.value = false;
      message.success('盘点结束');
      if (unknownRFIDs.value.size > 0) showExceptionDialog.value = true;
    }
  });
}

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (!isInputFocused.value && isInputFocused.value) {
    // 仅在非聚焦状态处理扫码枪输入
    if (e.key === 'Enter') {
      if (scanBuffer.value.length > 0) {
        scannerInput.value = scanBuffer.value;
        handleScannerInput();
        scanBuffer.value = '';
      }
    } else if (e.key.length === 1) {
      scanBuffer.value += e.key;
    }
  }
};

// 输入框聚焦处理
const handleInputFocus = () => {
  isInputFocused.value = true;
  // 激活软件盘（移除只读属性）
  if (scannerInputRef.value) {
    scannerInputRef.value.readOnly = false;
    scannerInputRef.value.focus({ preventScroll: true }); // 防止页面滚动
  }
};

// 输入框失焦处理
const handleInputBlur = () => {
  isInputFocused.value = false;
  // 设置只读属性阻止软件盘弹出
  if (scannerInputRef.value) {
    scannerInputRef.value.readOnly = true;
    // 触发虚拟键盘隐藏
    scannerInputRef.value.blur();
  }
};

// 初始化输入框为只读状态（禁用软键盘）
const initInputReadonly = () => {
  if (scannerInputRef.value) {
    scannerInputRef.value.readOnly = true;
  }
};

const debouncedScannerHandler = debounce(async () => {
  if (!scannerInput.value) return;

  if (!scannerInput.value) {
    message.error('请输入院内码或条形码');
    return;
  }

  // 新增自动清空逻辑
  const currentBarcode = scannerInput.value;
  scannerInput.value = ''; // 清空输入框以便下次扫码

  // 检查format.value.status 中的状态是否为true
  if (formData.value.items.find((item: any) => item.rfid === currentBarcode && item.status === true)) {
    message.warning(`${currentBarcode} 已添加，无需再次添加！`);
    return;
  }

  try {
    // 调用扫码API
    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: [currentBarcode]
    });

    if (data) {
      // 处理返回的数据
      const { takeList, errorData, notInStockData, returnList } = data;

      // 处理正常的退库数据
      if (takeList && takeList.length > 0) {
        // 我需要检查上述耗材是否在当前退库单中，将数据进行分类，在库保存到在库数组中_inStockList,不在库保存到不在库数组中_notInStockList
        const _inStockList: any[] = [];
        const _notInStockList: any[] = [];

        takeList.forEach((item: any) => {
          const matchInOrder = formData.value.items?.find((orderItem: any) => orderItem.rfid === item.rfid);

          if (matchInOrder) {
            // 耗材在库，添加到_inStockList
            _inStockList.push({
              ...item
            });
          } else {
            _notInStockList.push(item.rfid);
          }
        });

        // 如果不在库数组中_notInStockList有数据，显示RFID提示用户
        if (_notInStockList.length > 0) {
          message.warning(`添加失败： ${_notInStockList.join(', ')} 耗材不在当前退库单中`);
        }
        // 如果在库数组_inStockList有数据，需要判断这些耗材在formatData 中的status 是否为true将原数据删除然后将这个耗材unshift到formatData 中
        if (_inStockList.length > 0) {
          _inStockList.forEach(item => {
            // 判断是否已存在相同rfid且状态为true的耗材
            const existingItem = formData.value.items.find(i => i.rfid === item.rfid && i.status === true);

            if (existingItem) {
              message.warning(`耗材 ${item.name} (RFID:${item.rfid}) 已添加，无需重复操作`);
              return;
            }
            // 更新状态并重新添加以触发响应式更新
            const newItem = { ...item, status: true };

            // 先删除原有状态为false的条目
            formData.value.items = formData.value.items.filter(i => i.rfid !== item.rfid);
            // 添加新条目到数组开头
            formData.value.items = [newItem, ...formData.value.items];
          });
        }
      }

      // 处理异常数据提醒
      if (errorData && errorData.length > 0) {
        message.warning(`耗材异常： ${errorData.join(', ')}`);
      }

      if (notInStockData && notInStockData.length > 0) {
        message.warning(`耗材未入库，请先入库： ${notInStockData.join(', ')}`);
      }

      if (returnList && returnList.length > 0) {
        message.warning(`耗材已退库，无需再次退库${returnList.join(', ')}`);
      }

      // 如果没有任何有效数据
      if (
        (!takeList || takeList.length === 0) &&
        (!returnList || returnList.length === 0) &&
        (!errorData || errorData.length === 0) &&
        (!notInStockData || notInStockData.length === 0)
      ) {
        message.error('未找到对应的耗材信息');
      }
    }
  } catch (error) {
    console.error('扫码查询失败:', error);
    message.error('扫码查询失败，请重试');
  } finally {
    // 输入框已在开始时清空，这里只需要重新聚焦
    if (scannerInputRef.value) {
      scannerInputRef.value.focus();
    }
    scannerInput.value = '';
  }
}, 300); // 300ms防抖

// 处理扫码输入
/**
 * 处理扫码输入的核心函数
 * 1. 验证输入是否为空
 * 2. 检查是否重复扫描
 * 3. 调用getConsumeOrReturnConsumablesByBarcodeApi API
 * 4. 处理返回数据：takeList(正常数据)、errorData(异常数据)、notInStockData(未入库数据)
 * 5. 更新表格数据并提供用户反馈
 * 6. 验证扫描的耗材是否在退库单中
 */
const handleScannerInput = async () => {
  debouncedScannerHandler();
};

// 扫码器模式下的处理逻辑

// 防重复订阅：keep-alive 场景下 activated 多次触发，需保证只订一次
let mqttBound = false;
function ensureMqttBound() {
  if (mqttBound) return;
  handleMqttMessage();
  mqttBound = true;
}

// 组件挂载时的初始化
onMounted(async () => {
  formData.value = {
    orderNo: '',
    orderType: '',
    reason: '',
    time: '',
    items: []
  };

  // 初始化API数据
  await initializeData();
  // 设置库存类型为出库
  systemStore.updateInventoryType('hasReturn');
  /**
   * 确保系统设置已加载
   * 这是新增功能的关键：需要先获取系统设置中的盘点方式
   * 以决定使用RFID模式还是扫码模式
   */
  // 并存：同时启用扫码监听与 MQTT 订阅
  window.addEventListener('keydown', handleGlobalKeydown);
  handleInputBlur();
  ensureMqttBound();
});

// 组件卸载时清理
onUnmounted(() => {
  // 并存：统一清理
  window.removeEventListener('keydown', handleGlobalKeydown);
  systemStore.updateInventoryType('other');
  emit('clear-stock');
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS);
  inventoryStore.scanProgress = 0;
});

// keep-alive
onActivated(() => {
  systemStore.updateInventoryType('hasReturn');
  // 避免重复订阅
  ensureMqttBound();
});
onDeactivated(() => {
  systemStore.updateInventoryType('other');
});

// 顶部“开始盘点”
const handleStartReturn = async () => {
  (document.activeElement as HTMLElement)?.blur?.();
  if (isStarting.value || isInventoryBusy.value) return;
  isStarting.value = true;
  try {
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

const emit = defineEmits(['clear-stock']);
</script>

<style scoped>
/* 确保表格样式正确 */
.fixed-header-table .n-data-table-thead {
  position: sticky;
  top: 0;
  z-index: 1;
}

:deep(.highlighted-row td) {
  /* background-color: rgba(0, 128, 0, 0.1) !important; */
  background-color: rgba(211, 211, 211, 0.1) !important;
  color: rgb(var(--primary-color)) !important;
}

:deep(.gray-row td) {
  color: #d1d5db !important;
}
</style>
