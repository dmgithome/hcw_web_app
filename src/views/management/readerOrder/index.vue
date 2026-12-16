<template>
  <div class="h-full flex flex-col">
    <n-alert v-if="pending" type="warning" class="mb-2">
      {{ pending.timestamp }} 有 {{ pending.items.length }} 个标签待确认，仓库绑定 {{ pending.bindingId }}，
      目标库位 {{ pending.target_location_id }}，原单 {{ pending.request_id }}。
      若上次未提交成功，重试会按原内容入库。
      <n-button :disabled="isSubmitting" @click="recoverInbound">核对并重试原单</n-button>
    </n-alert>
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

          <n-button v-if="consumedLines.length" type="info" secondary @click="showConsumed = true">
            未入库已消耗 {{ countUnits(consumedLines) }} 件
          </n-button>
          <!-- 移除单据按钮（非医生/护士角色可见） -->
          <n-button v-if="canShowExclusion && orders.length > 0" type="warning" @click="showExclusionDialog = true">
            移除单据
          </n-button>
        </div>
      </div>

      <div class="flex justify-between items-center">
        <h2 class="text-sm text-white flex-1" style="font-size: 16px">
          上架涉及订单数：{{ orders?.length }}个，上架货柜数：{{ cabinet.number }}个，上架耗材数：{{
            Object.values(inboundData).reduce((total, item) => total + countUnits(item.list), 0) || 0
          }}个
        </h2>
        <!-- 目标位置选择（扫码自动添加唯一码，不再展示手动输入框） -->
        <div class="flex gap-2" style="width: 40%">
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

    <div v-show="orders?.length === 0">
      <p class="text-center text-2xl text-gray-400">暂无订单数据...</p>
    </div>

    <!-- 设置固定高度的容器，让左右两边都有相同的高度约束 -->
    <div class="flex flex-1 overflow-hidden gap-4">
      <!-- 左边：待上架订单名称列表（增加勾选功能） -->
      <div class="w-1/5 transparent-card p-4 overflow-y-auto h-full rounded-xl">
        <ul>
          <li
            v-for="(order, index) in orders"
            :key="index"
            class="p-2 hover:bg-white/10 cursor-pointer border-b border-white/20 text-white text-center"
            style="font-size: 16px; padding-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis"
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
              :name="order.orderNo"
              :title-style="{ fontSize: '18px' }"
            >
              <template #header>
                <span>
                  {{ order.orderNo }}
                  <span v-if="order.consumedWithoutInboundNumber" class="text-amber-300 ml-2">
                    未入库已消耗 {{ order.consumedWithoutInboundNumber }} 件
                  </span>
                  <span v-if="order.rpNameTo" class="text-blue-300 ml-2">[{{ order.rpNameTo }}]</span>
                </span>
              </template>
              <template #header-extra>
                <div class="flex items-center gap-4">
                  <n-checkbox
                    :checked="selectedOrders.has(order.orderNo)"
                    @update:checked="(checked: boolean) => toggleOrderSelection(order.orderNo, checked)"
                    @click.stop
                  />
                  <div class="flex flex-col items-end">
                    <span class="text-gray-300 text-xs">匹配 / 待上架 / 总数</span>
                    <span class="text-blue-400">
                      {{ getOrderMatchedCount(order) }} / {{ getOrderPendingCount(order) }} /
                      {{ order.number }}
                    </span>
                  </div>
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
                      <span class="text-gray-300 text-xs">匹配 / 待上架 / 总数</span>
                      <span class="text-blue-400">
                        {{ getChildMatchedCount(order, child) }} / {{ getChildPendingCount(child) }} /
                        {{ child.number }}
                      </span>
                    </div>
                  </template>

                  <n-collapse accordion>
                    <n-collapse-item v-for="(item, itemIndex) in child.children" :key="itemIndex" :title="item.rfid">
                      <template #header-extra>
                        <span class="text-blue-400">{{ item.requiresReview ? '待核对' : item.isShelfed ? item.number : '' }}</span>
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

    <n-modal v-model:show="showConsumed" preset="card" title="未入库已消耗" style="width: 80vw">
      <p class="mb-3">以下耗材已从待上架数量中扣除，不计入实上架数量和库存。</p>
      <div style="max-height: 60vh; overflow: auto">
        <n-table size="small">
          <thead>
            <tr><th>单号</th><th>耗材名称</th><th>子码</th><th>RFID</th><th>数量</th><th>SPD 消耗时间</th></tr>
          </thead>
          <tbody>
            <tr v-for="line in consumedLines" :key="line.id">
              <td>{{ line.orderNo }}</td><td>{{ line.name }}</td><td>{{ line.code }}</td>
              <td>{{ line.rfid }}</td><td>{{ line.number }}</td><td>{{ line.consumedAt }}</td>
            </tr>
          </tbody>
        </n-table>
      </div>
    </n-modal>

    <!-- 移除待上架单据弹窗 -->
    <ExclusionDialog
      v-model:visible="showExclusionDialog"
      :orders="orders"
      @success="handleExclusionSuccess"
      @go-to-records="handleGoToRecords"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted, computed, onActivated, onDeactivated } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import dayjs from 'dayjs';
import type { SavedBatch } from '@/service/api/inbound-pending';
import type { InboundReceipt } from '@/service/api/inbound-receipt';
import { readPendingInbound, retryInbound } from '@/service/api/stock';
import { inboundSummary } from '@/service/api/inbound-receipt';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '@/store';
import { useInventoryStartAck } from '@/hooks/useInventoryStartAck';
import {
  getConsumeOrReturnConsumablesByBarcodeApi,
  getWarehousingOrderApi,
  hasOrderInboundApi,
  inventoryApiByIP,
  getSpdRepositoriesApi
} from '@/service/api';
import LocationSelect from '@/components/location/LocationSelect.vue';
import type { ApiWarehousingOrder, ManagementTakeOrReturn, ManagementSingle } from '@/typings/stock';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { completeOrder, countUnits, partitionInbound } from '@/service/api/inbound-units';
import { registerUpdateBlocker } from '@/utils/update-guard';
import { normalizeEpc } from '@/utils/epc';
import ExclusionDialog from './components/ExclusionDialog.vue';

// 定义向父组件发送的事件
const emit = defineEmits<{
  (e: 'apply-stock', params: { type: string; isRecordValue?: number }): void;
}>();

interface OrderInboundData {
  orderNumber: number;
  list: ManagementSingle.Consumable[];
}

const deviceStore = useDeviceStore();
const authStore = useAuthStore();
const mqttStore = useMqttStore();
const message = useMessage();
const systemStore = useSystemStore();
const spdRepositories = ref<Array<{ id: number; rpId: string; rpName: string }>>([]);
const selectedBindingId = ref<number | null>(null);

// 模拟待上架订单数据
const orders = ref<ApiWarehousingOrder.Datum[]>([]);
const showConsumed = ref(false);
const consumedLines = ref<(ApiWarehousingOrder.ConsumedLine & { orderNo: string })[]>([]);
const consumedTags = computed(() => new Set(consumedLines.value.map(item => item.rfid)));
const EPCList = ref<string[]>([]); // 新增EPC列表
const cabinet = ref<{ number: number; cabinetlist: Array<string> }>({
  number: 0, // 货柜数
  cabinetlist: [] // 货柜列表
}); // 上架货柜数

const inboundData = ref<Record<string, OrderInboundData>>({});
const cabinetList = ref(deviceStore.getDevicesObj); // 新增货柜列表
const rfidMap = ref(new Map<string, any>());
// 新增：勾选的订单号集合
const selectedOrders = ref<Set<string>>(new Set());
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
const pending = ref<SavedBatch>();
async function refreshPending() {
  const actor = Number(authStore.userInfo.userId);
  pending.value = undefined;
  if (!actor) return;
  try {
    const saved = await readPendingInbound(actor, 'hasOrder');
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
    const receipt = await retryInbound(Number(authStore.userInfo.userId), 'hasOrder', pending.value.request_id);
    await applyInboundReceipt(receipt);
  } catch (e) {
    message.error(e instanceof Error ? e.message : '原单未确认');
  } finally {
    isSubmitting.value = false;
    await refreshPending();
  }
}
const dialogHasData = computed(() => Object.keys(inboundData.value).length > 0);
onUnmounted(registerUpdateBlocker(() => isInventoryBusy.value || isSubmitting.value || dialogHasData.value));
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
const showExceptionDialog = ref(false);
// 移除弹窗
const showExclusionDialog = ref(false);
// 权限控制：非医生/护士角色可见移除按钮
const canShowExclusion = computed(() => {
  const role = authStore.userInfo.userRole;
  return role !== '医生/护士';
});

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
// 修改类型定义
const activeOrder = ref<string[]>([]); // 严格使用字符串类型匹配订单号
const activeItem = ref<number | null>(null); // 使用数字类型匹配子项索引
const selectedOrder = ref<ApiWarehousingOrder.Datum>(); // 选中的订单
const targetLocationId = ref<string>('');
// 并存模式：始终允许扫码输入（UI 不再展示手动输入框，仅保留扫码自动添加逻辑）
const searchBarcode = ref('');
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const inputRef = ref<HTMLInputElement>();

// 统一统计函数：A/B/C = 匹配 / 待上架 / 总数
function getOrderMatchedCount(order: any): number {
  const data = inboundData.value[order.orderNo];
  return data ? countUnits(data.list) : 0;
}

function getOrderPendingCount(order: any): number {
  return countUnits(order.children.flatMap((group: ApiWarehousingOrder.DatumChild) => group.children));
}

function getChildMatchedCount(order: any, child: any): number {
  const data = inboundData.value[order.orderNo];
  if (!data) return 0;
  // 根据名称分组匹配（与后端按 name 聚合保持一致）
  return countUnits(data.list.filter(item => item.name === child.name));
}

function getChildPendingCount(child: any): number {
  return countUnits(child.children);
}

function handleSelectedOrder(order: ApiWarehousingOrder.Datum) {
  selectedOrder.value = order;
  // 设置第一层激活项
  activeOrder.value = [order.orderNo];
  // 设置第二层默认展开第一个子项
  activeItem.value = 0;
}

// 订单勾选/取消勾选
function toggleOrderSelection(orderNo: string, checked: boolean) {
  if (checked) {
    selectedOrders.value.add(orderNo);
  } else {
    selectedOrders.value.delete(orderNo);
  }
}

async function confirmShelving() {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    if (pending.value) return message.warning("请先核对并重试原单");
    await submitSelectedOrders();
  } catch (error) {
    message.error(error instanceof Error ? error.message : '入库未确认，请核对库存');
  } finally {
    isSubmitting.value = false;
    await refreshPending();
  }
}

async function submitSelectedOrders() {
  // 检查是否有勾选的订单
  if (selectedOrders.value.size === 0) {
    message.error('请至少勾选一个订单进行上架');
    return;
  }

  const pendingOrders = [...selectedOrders.value].filter(no => !inboundData.value[no]);

  // 过滤：只处理勾选的订单，且必须是整单完成（仅允许整单入库）
  const validEntries = Object.entries(inboundData.value).filter(([orderNo, data]) => {
    // 如果订单未被勾选，直接跳过
    if (!selectedOrders.value.has(orderNo)) {
      return false;
    }
    // 检查订单是否完成（整单）
    const order = orders.value.find(row => row.orderNo === orderNo);
    const isValid = order && completeOrder(order.children.flatMap(group => group.children), data.list);
    if (!isValid) {
      pendingOrders.push(orderNo);
    }
    return isValid;
  });

  // 存在未完成的订单时，阻止提交，避免“半单入库”
  if (pendingOrders.length > 0) {
    message.error(`以下待上架入库单耗材未全部入库，不能提交：${pendingOrders.join(', ')}`);
    return;
  }

  if (validEntries.length === 0) {
    message.error('没有可提交的入库单');
    return;
  }

  if (!authStore.userInfo.userId) {
    message.error('获取用户信息失败，请先登录');
    return;
  }

  const allItems = validEntries.flatMap(([orderNo, data]) => data.list.map(item => ({ ...item, orderNo })));

  // 提交前：像无单入库一样，直接基于 SPD 返回数据封装明细
  // 1) 收集本次提交的 RFID 与对应的 cabinetID
  const rfids = Array.from(new Set(allItems.map(i => i.rfid))).filter(Boolean);
  if (rfids.length === 0) {
    message.error('没有可提交的耗材');
    return;
  }
  if (rfids.length !== allItems.length) throw new Error('订单存在重复或空标签，请核对来源单');

  // 2) 批量校验库存状态：仅允许 notInStock 入库
  const { data: stockData } = await getConsumeOrReturnConsumablesByBarcodeApi({
    dataList: rfids
  });

  if (!stockData) {
    message.error('未能获取耗材库存状态，请稍后重试');
    return;
  }

  const {
    notInStockList = [],
    inStockList = [],
    takenList = [],
    consumedList = [],
    usedReturnList = []
  } = stockData as any;

  const statusMap = new Map<string, string>();
  (notInStockList as string[]).forEach(rfid => statusMap.set(String(rfid), 'notInStock'));
  (inStockList as any[]).forEach(it => statusMap.set(String(it.rfid), 'inStock'));
  (takenList as any[]).forEach(it => statusMap.set(String(it.rfid), 'taken'));
  (consumedList as any[]).forEach(it => statusMap.set(String(it.rfid), 'consumed'));
  (usedReturnList as any[]).forEach(it => statusMap.set(String(it.rfid), 'usedReturn'));

  const invalidNotInStock: string[] = [];
  const invalidTaken: string[] = [];
  const invalidConsumed: string[] = [];
  const invalidUsedReturn: string[] = [];
  const invalidUnknown: string[] = [];

  rfids.forEach(rfid => {
    const status = statusMap.get(String(rfid));
    switch (status) {
      case 'notInStock':
        // 合法状态，允许入库
        break;
      case 'inStock':
        invalidNotInStock.push(rfid);
        break;
      case 'taken':
        invalidTaken.push(rfid);
        break;
      case 'consumed':
        invalidConsumed.push(rfid);
        break;
      case 'usedReturn':
        invalidUsedReturn.push(rfid);
        break;
      default:
        invalidUnknown.push(rfid);
        break;
    }
  });

  const errorLines: string[] = [];
  if (invalidNotInStock.length > 0) {
    errorLines.push(`以下耗材已在耗材屋库存中，不能重复入库：${invalidNotInStock.join(', ')}`);
  }
  if (invalidTaken.length > 0) {
    errorLines.push(`以下耗材处于取用未归还状态，不能入库：${invalidTaken.join(', ')}`);
  }
  if (invalidConsumed.length > 0) {
    errorLines.push(`以下耗材已消耗，不能入库：${invalidConsumed.join(', ')}`);
  }
  if (invalidUsedReturn.length > 0) {
    errorLines.push(`以下耗材为消耗退回记录，不走首次有单上架：${invalidUsedReturn.join(', ')}`);
  }
  if (invalidUnknown.length > 0) {
    errorLines.push(`以下耗材库存状态异常，暂不入库：${invalidUnknown.join(', ')}`);
  }

  if (errorLines.length > 0) {
    message.error(errorLines.join('；'));
    return;
  }

  // 3) 构造精简版明细，仅提交识别所需字段，其余字段统一由后端字典/SPD 补齐
  const itemsForSubmit = allItems.map(item => ({ ...item, cabinetID: item.cabinetID || 0 }));

  const receipt = await hasOrderInboundApi({
    userID: Number(authStore.userInfo.userId),
    type: 'hasOrder',
    timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    items: itemsForSubmit,
    target_location_id: targetLocationId.value,
    bindingId: selectedBindingId.value
  });

  await applyInboundReceipt(receipt);
}

async function applyInboundReceipt(receipt: InboundReceipt) {
  const accepted = new Set(receipt.accepted);
  for (const [orderNo, data] of Object.entries(inboundData.value)) {
    if (!data.list.some(item => accepted.has(item.rfid))) continue;
    const remaining = data.list.filter(item => !accepted.has(item.rfid));
    data.orderNumber -= countUnits(data.list.filter(item => accepted.has(item.rfid)));
    data.list = remaining;
    if (!remaining.length) {
      delete inboundData.value[orderNo];
      selectedOrders.value.delete(orderNo);
    }
  }
  EPCList.value = EPCList.value.filter(tag => !accepted.has(tag));
  if (!dialogHasData.value) {
    cabinet.value.number = 0;
    cabinet.value.cabinetlist = [];
  }
  if (receipt.rejected.length) message.warning(inboundSummary(receipt), { duration: 10000 });
  else message.success(inboundSummary(receipt));
  await fetchOrders();
}

function handleErrorConfirm() {
  // 清空异常标签并关闭弹窗，防止出现空白但无法关闭的异常提示框
  errorTags.value = [];
  showExceptionDialog.value = false;
}

// 移除成功回调
async function handleExclusionSuccess() {
  message.success('移除成功，正在刷新待上架列表...');
  await fetchOrders();
}

// 跳转到移除记录页面
function handleGoToRecords() {
  // 移除记录是 record children 的第 10 个（索引 9）
  emit('apply-stock', { type: 'record', isRecordValue: 9 });
}

// 获取待上架订单数据
async function fetchOrders() {
  const { data, error } = await getWarehousingOrderApi('Get');
  // 确保数据结构正确
  if (error) {
    console.log(error);
    return;
  }

  const { active, consumed } = partitionInbound(data || []);
  orders.value = active;
  consumedLines.value = consumed;
  // 这里只剔除本次扫描中已核销的标签，绝不改写已经发送的原单。
  for (const [orderNo, scanned] of Object.entries(inboundData.value)) {
    const remaining = scanned.list.filter(item => !consumedTags.value.has(item.rfid));
    if (remaining.length === scanned.list.length) continue;
    if (remaining.length) scanned.list = remaining;
    else delete inboundData.value[orderNo];
  }
  for (const order of orders.value) {
    const scanned = inboundData.value[order.orderNo];
    if (!scanned) continue;
    scanned.orderNumber = getOrderPendingCount(order);
    const tags = new Set(scanned.list.map(item => item.rfid));
    for (const child of order.children) {
      for (const item of child.children) if (tags.has(item.rfid)) item.isShelfed = true;
    }
  }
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
  if (consumedTags.value.has(tagData.EPC)) {
    message.warning('该标签未入库已消耗，已核销，无需上架');
    return;
  }
  const matched = rfidMap.value.get(tagData.EPC);

  if (matched) {
    const { order, item } = matched;
    if (item.requiresReview || !Number.isSafeInteger(Number(item.number)) || Number(item.number) <= 0) {
      message.warning(item.reviewReason || '待办件数无效，请先核对');
      return;
    }

    // 已经标记入库的耗材再次被读到时，不再重复计数，避免跨轮盘点重复累加
    if (item.isShelfed) {
      message.warning('该耗材已添加，无需再次入库！');
      return;
    }

    // 标记当前会话内已匹配，避免重复累加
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
      number: Number(item.number),
      orderNo: order.orderNo,
      unit: item.unit || null,
      price: null
    };

    if (!inboundData.value[order.orderNo]) {
      inboundData.value[order.orderNo] = {
        orderNumber: getOrderPendingCount(order),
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
    // 仅在有单入库盘点模式下处理 EPC，避免跨页面互相干扰
    if (systemStore.inventoryType !== 'inbound') return;

    const raw = String(payload?.EPC ?? '');
    const EPC = normalizeEpc(raw);

    if (!EPC) return;

    // 单轮盘点内做 EPC 去重统计；跨轮盘点通过 inventory_status 重置计数
    if (!EPCList.value.includes(EPC)) {
      EPCList.value.push(EPC);
      currentCount.value++;
    }

    // 统一交由标签解析函数进行明细匹配与缓存
    handleTagData({ ...payload, EPC });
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
      // 新一轮盘点：重置本轮 EPC 统计
      EPCList.value = [];
      currentCount.value = 0;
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

// 扫码有单入库：仅作为唯一码采集方式，复用与 RFID 盘点一致的匹配与缓存逻辑
function handleSearch() {
  if (!searchBarcode.value) {
    message.error('请输入院内码或条形码');
    return;
  }
  const currentBarcode = searchBarcode.value;
  searchBarcode.value = ''; // 清空输入框以便下次扫码

  const EPC = normalizeEpc(String(currentBarcode));
  if (!EPC) {
    message.error(`无法识别标签：${currentBarcode}`);
    return;
  }

  const matched = rfidMap.value.get(EPC);

  if (matched) {
    // 扫码视作一条“来自默认货柜”的 EPC，与 RFID 盘点统一处理
    const mainIP = deviceStore.getMainCabinet?.ipAddress;
    const fallbackIP =
      mainIP ||
      ((deviceStore.devices || []).find(d => d.ipAddress)?.ipAddress as string | undefined) ||
      Object.keys(deviceStore.getDevicesObj)[0] ||
      '';

    if (!EPCList.value.includes(EPC)) {
      EPCList.value.push(EPC);
      currentCount.value++;
    }

    handleTagData({ EPC, IP: fallbackIP });
  } else {
    // 不在入库单中：与盘点逻辑保持一致，计入异常，并即时提示
    errorTags.value.push({
      RFID: EPC,
      CabinetName: deviceStore.getMainCabinet?.name || Object.values(deviceStore.getDevicesObj)[0]?.name || '未知货柜'
    });
    message.error(`该标签 ${EPC} 不在待上架入库单中，无法入库！`);
  }
}

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  // 仅在当前处于有单入库盘点模式时接管扫码输入，避免与其他页面互相干扰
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
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_STATUS);
  systemStore.updateInventoryType('other');
  inboundData.value = {};
  EPCList.value = [];
  currentCount.value = 0;
  errorTags.value = [];
  showExceptionDialog.value = false;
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
  } catch (_e) {
    message.error('启动读码盘点失败，请检查网络或设备状态');
  } finally {
    if (!isAwaitingStartAck.value && !isInventoryBusy.value) {
      isStarting.value = false;
    }
  }
};
</script>

<style scoped></style>
