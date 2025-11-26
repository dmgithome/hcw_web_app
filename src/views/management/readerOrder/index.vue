<template>
  <div class="h-full flex flex-col">
    <!-- 顶部操作区 -->
    <div class="transparent-card p-4 mb-4 rounded-xl">
      <div class="flex justify-between items-center mb-4">
        <h1 class="text-xl font-bold m-0 text-white" style="font-size: 24px">有单读码入库</h1>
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
                  :disabled="!dialogHasData || isSubmitting || !targetLocationId"
                  :class="{ 'pointer-events-none': !dialogHasData || isSubmitting }"
                  @click="confirmShelving"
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
                  @click="confirmShelving"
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
          上架涉及订单数：{{ orders?.length }}个，上架货柜数：{{ cabinet.number }}个，上架耗材数：{{
            Object.values(inboundData).reduce((total, item) => total + item.list.length, 0) || 0
          }}个
        </h2>
        <!-- 目标位置选择 + 扫码输入 -->
        <div class="flex gap-2" style="width: 40%">
          <LocationSelect v-model="targetLocationId" auto-fill-default only-default-inbound-return />
          <n-input
            v-if="showScannerInput"
            ref="inputRef"
            v-model:value.trim="searchBarcode"
            placeholder="请输入院内码或条形码"
            clearable
            class="flex-1"
            @keyup.enter="handleSearch"
            @focus="handleInputFocus"
            @blur="handleInputBlur"
          />
          <n-button v-if="showScannerInput" type="primary" @click="handleSearch">添加</n-button>
        </div>
      </div>
    </div>

    <div v-show="orders?.length === 0">
      <p class="text-center text-2xl text-gray-400">暂无订单数据...</p>
    </div>

    <!-- 设置固定高度的容器，让左右两边都有相同的高度约束 -->
    <div class="flex flex-1 overflow-hidden gap-4">
      <!-- 左边：待上架订单名称列表 -->
      <div class="w-1/5 transparent-card p-4 overflow-y-auto h-full rounded-xl">
        <ul>
          <li
            v-for="(order, index) in orders"
            :key="index"
            class="p-2 hover:bg-white/10 cursor-pointer border-b border-white/20 text-white"
            style="
              font-size: 16px;
              text-align: center;
              width: 100%;
              padding-bottom: 4px;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            "
            @click="handleSelectedOrder(order)"
          >
            {{ order.orderNo }}
          </li>
        </ul>
      </div>
      <!-- 右边：待上架订单具体详情 -->
      <div class="w-4/5 transparent-card p-4 flex flex-col justify-between h-full rounded-xl">
        <!-- 内容区域，设置flex-1让其占据剩余空间 -->
        <div class="flex-1 overflow-y-auto transparent-table">
          <n-collapse v-model:expanded-names="activeOrder" accordion>
            <n-collapse-item
              v-for="(order, orderIndex) in orders"
              :key="orderIndex"
              :title="order.orderNo"
              :name="order.orderNo"
              :title-style="{ fontSize: '18px' }"
            >
              <template #header-extra>
                <div class="flex flex-col items-end">
                  <span class="text-gray-300 text-xs">已上架 / 待上架总数量</span>
                  <span class="text-blue-400">{{ order.shelfedNumber }} / {{ order.number }}</span>
                </div>
              </template>

              <n-collapse v-model:value="activeItem" accordion>
                <n-collapse-item
                  v-for="(child, childIndex) in order.children"
                  :key="childIndex"
                  :title="child.name"
                  :name="childIndex"
                >
                  <template #header>
                    {{ child.name }}
                  </template>
                  <template #header-extra>
                    <div class="flex flex-col items-end">
                      <span class="text-gray-300 text-xs">已上架 / 待上架总数量</span>
                      <span class="text-blue-400">{{ child.shelfedNumber }} / {{ child.number }}</span>
                    </div>
                  </template>

                  <n-collapse accordion>
                    <n-collapse-item v-for="(item, itemIndex) in child.children" :key="itemIndex" :title="item.rfid">
                      <template #header-extra>
                        <span class="text-blue-400">{{ item.isShelfed === true ? item.number : '' }}</span>
                      </template>
                      <div class="grid grid-cols-4 gap-4 p-2 text-gray-200">
                        <div>
                          <strong>名称:</strong>
                          {{ item.name }}
                        </div>
                        <div>
                          <strong>批号:</strong>
                          {{ item.batch }}
                        </div>
                        <div>
                          <strong>生产日期:</strong>
                          {{ item.productionDate }}
                        </div>
                        <div>
                          <strong>失效日期:</strong>
                          {{ item.expiryDate }}
                        </div>
                      </div>
                    </n-collapse-item>
                  </n-collapse>
                </n-collapse-item>
              </n-collapse>
            </n-collapse-item>
          </n-collapse>
        </div>
      </div>
    </div>
    <!-- 添加弹窗组件 -->
    <warning-dialog :error-tags="errorTags" @confirm="handleErrorConfirm" />

    <!-- RFID 批量异常提示弹窗（未在待上架单中的标签） -->
    <n-modal
      :show="showExceptionDialog"
      preset="dialog"
      type="warning"
      title="耗材异常提示"
      style="width: auto"
      @update:show="showExceptionDialog = $event"
    >
      <n-card title="" style="min-width: 45vw; max-width: 50vw" content-style="overflow-x: auto; padding: 2px">
        <div v-if="errorTags.length > 0">
          <div class="font-bold mb-1">不在待上架单中的标签</div>
          <div v-for="(it, i) in errorTags" :key="i">{{ it.RFID }}（{{ it.CabinetName || '未知货柜' }}）</div>
        </div>
        <template #footer>
          <div class="flex justify-end">
            <n-button type="primary" @click="handleErrorConfirm">确认</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted, computed, onActivated, onDeactivated } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import dayjs from 'dayjs';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '@/store';
import { useInventoryStartAck } from '@/hooks/useInventoryStartAck';
import {
  getConsumeOrReturnConsumablesByBarcodeApi,
  getWarehousingOrderApi,
  hasOrderInboundApi,
  queryStock,
  inventoryApiByIP
} from '@/service/api';
import LocationSelect from '@/components/location/LocationSelect.vue';
import type { ApiWarehousingOrder, ManagementTakeOrReturn } from '@/typings/stock'; // 新增类型导入
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import type { ManagementSingle } from '@/typings/stock.d';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { normalizeEpc } from '@/utils/epc';
import WarningDialog from './components/warningDialog.vue'; // 新增导入

interface OrderInboundData {
  orderNumber: number;
  list: ManagementSingle.Consumable[];
}

const deviceStore = useDeviceStore();
const authStore = useAuthStore();
const mqttStore = useMqttStore();
const message = useMessage();
const systemStore = useSystemStore();

// 模拟待上架订单数据
const orders = ref<Array<any>>([]);
const EPCList = ref<string[]>([]); // 新增EPC列表
const cabinet = ref<{ number: number; cabinetlist: Array<string> }>({
  number: 0, // 货柜数
  cabinetlist: [] // 货柜列表
}); // 上架货柜数

const inboundData = ref<Record<string, OrderInboundData>>({});
const cabinetList = ref(deviceStore.getDevicesObj); // 新增货柜列表
const rfidMap = ref(new Map<string, any>());
// 异常标签
const errorTags = ref<{ RFID: string; CabinetName: string }[]>([]);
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
const dialogHasData = computed(() => Object.keys(inboundData.value).length > 0);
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
    : ''
);
const showExceptionDialog = ref(false);
// 修改类型定义
const activeOrder = ref<string[]>([]); // 严格使用字符串类型匹配订单号
const activeItem = ref<number | null>(null); // 使用数字类型匹配子项索引
const selectedOrder = ref<ApiWarehousingOrder.Datum>(); // 选中的订单
const targetLocationId = ref<string>('');
// 并存模式：始终允许扫码输入（UI 与监听始终可用）
const showScannerInput = computed(() => true);
const searchBarcode = ref('');
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const inputRef = ref<HTMLInputElement>();

function handleSelectedOrder(order: ApiWarehousingOrder.Datum) {
  selectedOrder.value = order;
  // 设置第一层激活项
  activeOrder.value = [order.orderNo];
  // 设置第二层默认展开第一个子项
  activeItem.value = 0;
}

async function confirmShelving() {
  const pendingOrders: string[] = [];

  // 先过滤掉未完成的订单
  const validEntries = Object.entries(inboundData.value).filter(([orderNo, data]) => {
    const isValid = data.list.length >= data.orderNumber;
    if (!isValid) {
      pendingOrders.push(orderNo);
    }
    return isValid;
  });
  console.log('validEntries', validEntries, inboundData.value, pendingOrders);

  if (validEntries.length === 0) {
    message.error('待上架单中耗材未全部入库，该单据的耗材暂时不能入库上架');
    return;
  }

  if (!authStore.userInfo.userId) {
    message.error('获取用户信息失败，请先登录');
    return;
  }

  const allItems = validEntries.flatMap(([_, data]) => data.list);

  // 提交前：像无单入库一样，直接基于 SPD 返回数据封装明细
  // 1) 收集本次提交的 RFID 与对应的 cabinetID
  const rfids = Array.from(new Set(allItems.map(i => i.rfid))).filter(Boolean);
  if (rfids.length === 0) {
    message.error('没有可提交的耗材');
    return;
  }
  const cabinetByRfid = new Map<string, number>(allItems.map(i => [i.rfid, i.cabinetID]));

  // 2) 批量查询 SPD（与无单入库一致的接口与用法）
  const { data: spdRes, error: spdErr } = await queryStock(rfids.join(','));
  if (spdErr) {
    message.error(spdErr.msg || 'SPD 接口查询失败，请稍后重试');
    return;
  }
  // 3) 兼容不同返回结构，解析 items 列表
  const spdItems = (spdRes?.items ?? spdRes?.data?.items ?? spdRes?.items?.data ?? []) as any[];
  const spdMap = new Map<string, any>(Array.isArray(spdItems) ? spdItems.map((x: any) => [x.rfid, x]) : []);

  // 4) 未命中直接阻断
  const missing = rfids.filter(r => !spdMap.has(r));
  if (missing.length > 0) {
    message.error(`以下 RFID 未从 SPD 获取到信息，已阻止提交：${missing.join(', ')}`);
    return;
  }

  // 5) 用 SPD 字段直接封装提交明细（保持每个 RFID 数量为 1，cabinetID 沿用本地映射）
  const spdItemsForSubmit: ManagementSingle.Consumable[] = rfids.map(rfid => {
    const s = spdMap.get(rfid) || {};
    const cabinetID = cabinetByRfid.get(rfid) || 0;
    return {
      rfid,
      cabinetID,
      name: s.name,
      batch: s.batch,
      code: s.code,
      spec: s.spec,
      brand: s.brand,
      manufacturer: s.manufacturer,
      productionDate: s.productionDate,
      expiryDate: s.expiryDate,
      number: 1,
      unit: s.unit ?? null,
      price: s.price ?? null
    } as ManagementSingle.Consumable;
  });

  const {
    data,
    error,
    message: msg
  } = await hasOrderInboundApi({
    userID: Number(authStore.userInfo.userId),
    type: 'hasOrder',
    timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    items: spdItemsForSubmit,
    target_location_id: targetLocationId.value
  });

  if (error) return;

  if (data) {
    // 处理未完成的订单
    if (pendingOrders.length > 0) {
      message.warning(`${pendingOrders.join(', ')} 待上架入库单上的耗材未全部入库，上述单据的耗材暂时不能入库上架`);
      // 移除未完成的条目
      pendingOrders.forEach(orderNo => {
        delete inboundData.value[orderNo];
      });
    }

    message.success(`${msg}`);
    // 仅清空已提交的数据
    validEntries.forEach(([orderNo]) => {
      delete inboundData.value[orderNo];
    });

    // 其他清理逻辑保持不变
    cabinet.value.number = 0;
    cabinet.value.cabinetlist = [];
    orders.value = [];
    EPCList.value = [];
  }

  await fetchOrders();
}

function handleErrorConfirm() {
  errorTags.value = [];
}

// 获取待上架订单数据
async function fetchOrders() {
  const { data, error } = await getWarehousingOrderApi();
  // 确保数据结构正确
  if (error) {
    console.log(error);
    orders.value = [];
    return;
  }

  orders.value = data || [];
  // 创建RFID到耗材的映射加速查找
  rfidMap.value = new Map(
    orders.value!.flatMap((order: ApiWarehousingOrder.Datum) =>
      order.children.flatMap((child: ApiWarehousingOrder.DatumChild) =>
        child.children.map(item => [item.rfid, { order, child, item }])
      )
    )
  );
}
// 处理标签数据
function handleTagData(tagData: any) {
  console.log('收到标签数据:', tagData.EPC);
  const matched = rfidMap.value.get(tagData.EPC);

  if (matched) {
    const { order, child, item } = matched;
    // 原子操作更新各级数量
    order.shelfedNumber = (order.shelfedNumber || 0) + 1;
    child.shelfedNumber = (child.shelfedNumber || 0) + 1;
    item.isShelfed = true;

    // 获取货柜ID（根据IP地址匹配）
    const cabinetID = cabinetList.value[tagData.IP]?.id;

    // 构造入库数据
    const consumable: ManagementSingle.Consumable = {
      rfid: tagData.EPC,
      cabinetID,
      name: item.name,
      batch: item.batch,
      code: item.code,
      spec: item.spec,
      brand: item.brand,
      manufacturer: item.manufacturer,
      productionDate: item.productionDate,
      expiryDate: item.expiryDate,
      number: 1, // 每个EPC对应1个耗材
      unit: null,
      price: null
    };

    if (!inboundData.value[order.orderNo]) {
      inboundData.value[order.orderNo] = {
        orderNumber: order.number,
        list: []
      };
    }
    inboundData.value[order.orderNo].list.push(consumable);
  } else {
    errorTags.value.push({ RFID: tagData.EPC, CabinetName: cabinetList.value[tagData.IP]?.name });
  }

  // 更新货柜计数
  if (!cabinet.value.cabinetlist.includes(tagData.IP)) {
    cabinet.value.cabinetlist.push(tagData.IP);
    cabinet.value.number++;
  }
}

// 订阅MQTT消息
function subscribeMQTT() {
  // 订阅主题
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, payload => {
    const raw = String(payload?.EPC ?? '');
    const EPC = normalizeEpc(raw);

    if (EPC && !EPCList.value.includes(EPC)) {
      EPCList.value.push(EPC);
      currentCount.value++;
      // if (!showModal.value && EPCList.value.length > 0) {
      //   showModal.value = true;
      // }
      handleTagData({ ...payload, EPC }); // 改为调用封装后的方法
    }
  });

  // 盘点开始/结束
  // 盘点状态：仅在本页为当前盘点模式时处理，避免多页重复 toast
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS, payload => {
    const t = payload?.Type;
    if (systemStore.inventoryType !== 'inbound') return;
    if (t === 'fast_inventory_start') {
      if (isAwaitingStartAck.value) ackStart();
      // 收到开始确认，结束“启动中”
      isStarting.value = false;
      isInventoryBusy.value = true;
      // 会话开始：清空上次异常
      errorTags.value = [];
      showExceptionDialog.value = false;
      message.info('盘点开始');
    }
    if (t === 'fast_inventory_end') {
      // 盘点结束：忙态与启动态一并复位
      isInventoryBusy.value = false;
      isStarting.value = false;
      message.success('盘点结束');
      if (errorTags.value.length > 0) showExceptionDialog.value = true;
    }
  });
}

// 扫码有单入库
async function handleSearch() {
  if (!searchBarcode.value) {
    message.error('请输入院内码或条形码');
    return;
  }
  // 新增自动清空逻辑
  const currentBarcode = searchBarcode.value;
  searchBarcode.value = ''; // 清空输入框以便下次扫码

  // 当前扫描是否直接在待上架单中
  const directMatched = rfidMap.value.get(currentBarcode);

  // 待查询库存状态的 RFID 列表
  let rfidListForApi: string[] = [];
  // 耗材包数据（如存在）
  let consumablePackage: Array<any> | null = null;

  if (directMatched) {
    // 普通单品：直接用当前 RFID 查询库存状态
    rfidListForApi = [currentBarcode];
  } else {
    // 不在待上架单中：尝试按耗材包处理
    const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: any[] } };
    if (stockData && Array.isArray(stockData.items) && stockData.items.length > 0) {
      consumablePackage = stockData.items;
      rfidListForApi = consumablePackage.map(item => item.rfid);
    } else {
      message.error('该标签不在待上架入库单中，无法入库！');
      return;
    }
  }

  const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
    dataList: rfidListForApi
  });

  if (!data) {
    message.error('未能获取耗材库存状态，请稍后重试');
    return;
  }

  const {
    notInStockList = [],
    inStockList = [],
    takenList = [],
    consumedList = [],
    usedReturnList = []
  } = data as any;

  // 构造 RFID → 状态 的映射，便于逐条处理
  type ScanStatus = ManagementTakeOrReturn.ScanStatus;
  const statusMap = new Map<
    string,
    {
      status: ScanStatus;
      item?: any;
    }
  >();

  (notInStockList as string[]).forEach(rfid => {
    statusMap.set(String(rfid), { status: 'notInStock' });
  });
  (inStockList as any[]).forEach(it => {
    statusMap.set(String(it.rfid), { status: 'inStock', item: it });
  });
  (takenList as any[]).forEach(it => {
    statusMap.set(String(it.rfid), { status: 'taken', item: it });
  });
  (consumedList as any[]).forEach(it => {
    statusMap.set(String(it.rfid), { status: 'consumed', item: it });
  });
  (usedReturnList as any[]).forEach(it => {
    statusMap.set(String(it.rfid), { status: 'usedReturn', item: it });
  });

  const handleSingleRfid = (matched: any, rfid: string) => {
    const record = statusMap.get(String(rfid));
    if (!record) {
      message.warning(`标签 ${rfid} 状态未知，暂不处理`);
      return;
    }

    switch (record.status) {
      case 'notInStock':
        // 仅 notInStock + 在当前订单中 → 允许有单上架入库
        searchRfidInOrders(matched, rfid);
        break;
      case 'inStock':
        message.warning(`耗材 ${rfid} 已在耗材屋库存中，无法重复入库`);
        break;
      case 'taken':
        message.warning(`耗材 ${rfid} 处于取用未归还状态，不能上架入库`);
        break;
      case 'consumed':
        message.warning(`耗材 ${rfid} 已消耗，不能上架入库`);
        break;
      case 'usedReturn':
        message.warning(`耗材 ${rfid} 为消耗退回记录，不走首次有单上架`);
        break;
      default:
        message.warning(`标签 ${rfid} 状态异常，暂不处理`);
        break;
    }
  };

  if (consumablePackage) {
    // 耗材包：逐条检查是否在当前待上架单中 + 库存状态
    let successCount = 0;
    for (const item of consumablePackage) {
      const rfid = item.rfid;
      const matched = rfidMap.value.get(rfid);
      if (!matched) {
        message.warning(`该耗材包中的 ${rfid} 不在待上架入库单中，无法入库！`);
        continue;
      }
      const before = inboundData.value[matched.order.orderNo]?.list.length ?? 0;
      handleSingleRfid(matched, rfid);
      const after = inboundData.value[matched.order.orderNo]?.list.length ?? 0;
      if (after > before) successCount++;
    }
    if (successCount > 0) {
      message.success(`已成功添加 ${successCount} 个耗材`);
    }
  } else if (directMatched) {
    // 单个耗材：直接按状态处理
    const before = inboundData.value[directMatched.order.orderNo]?.list.length ?? 0;
    handleSingleRfid(directMatched, currentBarcode);
    const after = inboundData.value[directMatched.order.orderNo]?.list.length ?? 0;
    if (after > before) {
      message.success('已成功添加该耗材');
    }
  }

  function searchRfidInOrders(matched: any, rfid: string) {
    const { order, child, item } = matched;
    if (item.isShelfed && item.isShelfed === true) {
      message.warning('该耗材已添加，无需再次入库！');
      return;
    }
    // 原子操作更新各级数量
    order.shelfedNumber = (order.shelfedNumber || 0) + 1;
    child.shelfedNumber = (child.shelfedNumber || 0) + 1;
    item.isShelfed = true;

    // 获取主柜货架ID，若无主柜则回退到设备列表第一个
    const cabinetID = deviceStore.getMainCabinet?.id || Object.values(deviceStore.getDevicesObj)[0]?.id || 0;

    // 构造入库数据
    const consumable: ManagementSingle.Consumable = {
      rfid,
      cabinetID,
      name: item.name,
      batch: item.batch,
      code: item.code,
      spec: item.spec,
      brand: item.brand,
      manufacturer: item.manufacturer,
      productionDate: item.productionDate,
      expiryDate: item.expiryDate,
      number: 1, // 每个EPC对应1个耗材
      unit: null,
      price: null
    };
    if (!inboundData.value[order.orderNo]) {
      inboundData.value[order.orderNo] = {
        orderNumber: order.number,
        list: []
      };
    }
    inboundData.value[order.orderNo].list.push(consumable);
  }
}

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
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

const handleInputFocus = () => {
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

// 防重复订阅：keep-alive 场景下 activated 多次触发，需保证只订一次
let mqttBound = false;
function ensureMqttBound() {
  if (mqttBound) return;
  subscribeMQTT();
  mqttBound = true;
}

onMounted(async () => {
  systemStore.updateInventoryType('inbound');
  // 清空数据
  inboundData.value = {};
  cabinet.value.number = 0;
  cabinet.value.cabinetlist = [];
  orders.value = [];
  EPCList.value = [];
  await fetchOrders();
  // 启用并存：同时启用扫码监听与MQTT订阅
  window.addEventListener('keydown', handleGlobalKeydown);
  handleInputBlur();
  ensureMqttBound();
});

onUnmounted(() => {
  // 并存：统一清理两类监听
  window.removeEventListener('keydown', handleGlobalKeydown);
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  systemStore.updateInventoryType('other');
  inboundData.value = {};
});

// keep-alive：切换激活恢复
onActivated(() => {
  systemStore.updateInventoryType('inbound');
  // 避免重复订阅
  ensureMqttBound();
});
onDeactivated(() => {
  systemStore.updateInventoryType('other');
});

// 顶部“开始盘点”
const handleStartInventory = async () => {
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
</script>

<style scoped></style>
