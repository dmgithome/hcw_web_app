<template>
  <div>
    <!-- 添加标题和图标 -->
    <div class="flex items-center mb-2">
      <h2 class="text-xl font-bold">有单退库</h2>
    </div>
    <n-spin :show="showLoading" description="正在关联耗材数据...">
      <!-- 添加统计信息提示 -->
      <div class="text-[16px] text-gray-400 mb-4">
        涉及退库单数：{{ statisticsData.returnOrderCount }}个，退库货柜数：{{
          statisticsData.cabinetCount
        }}个，待退货耗材总数：{{ statisticsData.materialCount }}个
      </div>
      <open-order :class="['fixed', 'right-4', 'z-10', showScannerInput ? 'top-19' : 'top-19']" />
      <!-- 添加分割线 -->
      <n-divider />

      <!-- 添加步骤组件 -->
      <n-space vertical :size="16" class="mb-6">
        <n-steps :current="stepCurrentStep">
          <n-step
            v-for="step in stepCurrentSteps"
            :key="step.title"
            :title="step.title"
            :description="step.description"
          />
        </n-steps>
      </n-space>

      <!-- 添加分段类型的标签页 - 动态生成 -->
      <n-spin :show="isQueryStockLoading" description="正在查询库存...">
        <n-tabs
          v-if="returnOrderList.length > 0"
          v-model:value="activeTab"
          type="line"
          class="mb-4"
          @update:value="handleTabChange"
        >
          <n-tab-pane v-for="order in returnOrderList" :key="order.id" :name="order.id" :tab="order.name">
            <div class="mb-4 flex justify-between items-start">
              <div class="text-[18px]">
                <span class="text-gray-400">退库单号：{{ tabDataMap[order.id]?.orderNo || '' }}</span>
                <span class="text-gray-400 ml-6">生成时间：{{ tabDataMap[order.id]?.time || '' }}</span>
                <span class="text-gray-400 ml-6">退回仓库：{{ warehouseMap[order.id] || '' }}</span>
              </div>
              <div>
                <n-button type="primary" :disabled="!hasAddedItems" class="mr-1" @click="handleConfirmReturn">
                  提交退库单
                </n-button>
                <n-button type="primary" @click="fetchReturnOrderDetail('update')">同步更新退库单</n-button>
              </div>
            </div>
          </n-tab-pane>
        </n-tabs>

        <!-- 当没有退库单数据时显示提示 -->
        <div v-else class="text-center py-8 text-gray-500">
          <div style="display: flex; justify-content: flex-end">
            <n-button type="primary" @click="fetchReturnOrderDetail('update')">同步更新退库单</n-button>
          </div>
          <n-empty description="暂无退库单数据" />
        </div>
      </n-spin>
    </n-spin>
    <!-- 当没有退库单数据时，不显示数据表格 -->
    <n-card v-if="returnOrderList.length > 0" id="content">
      <div v-if="showScannerInput" class="mb-4">
        <div class="flex items-center justify-end gap-4">
          <span class="mr-2">扫码输入:</span>
          <!-- 使用普通输入框，支持全局扫码监听和软键盘禁用 -->
          <n-input
            ref="scannerInputRef"
            v-model:value.trim="scannerInput"
            placeholder="请输入院内码"
            clearable
            style="width: 300px"
            @keyup.enter="handleScannerInput"
            @focus="handleInputFocus"
            @blur="handleInputBlur"
          />
          <n-button type="primary" @click="handleScannerInput">添加</n-button>
        </div>
      </div>
      <n-data-table
        :columns="columns"
        :data="formData.items"
        :max-height="415"
        :virtual-scroll="true"
        class="fixed-header-table"
        :row-class-name="rowClassName"
      />
    </n-card>
    <!-- 加载模态框 -->
    <!-- 添加库存加载组件 -->
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, onMounted, onUnmounted, watch, h } from 'vue';
import { computed } from 'vue';
import { NTag, useDialog, useMessage } from 'naive-ui'; // 导入消息组件
import type { StepsProps } from 'naive-ui'; // 导入步骤组件类型
import { ShoppingOutlined } from '@vicons/antd';
import { debounce } from 'lodash'; // 导入防抖函数
import { MQTT_TOPICS } from '@/settings/mqttTopic'; // 导入MQTT主题
import InventoryLoading from '@/components/common/inventory-loading.vue'; // 导入加载组件
import { useInventoryStore } from '@/store/modules/inventory';
import { createTableHeader } from '@/composables/table-header';
import type { ManagementOutbound } from '~/src/typings/stock';
import {
  getHasOrderReturnDetailApi,
  consumeOrReturnConsumablesApi,
  getConsumeOrReturnConsumablesByBarcodeApi,
  submitHasOrderReturnApi,
  queryStock
} from '~/src/service'; // 导入API函数
import { useSystemStore, useMqttStore, useDeviceStore, useAuthStore } from '~/src/store'; // 导入store
import { TranscodingUtils } from '~/src/utils/transcoding';

const inventoryStore = useInventoryStore();
const showLoading = ref(false);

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

// API数据相关的响应式变量
// 统计信息数据
const statisticsData = ref({
  returnOrderCount: 0, // 退库单数量
  cabinetCount: 0, // 退库货柜数
  materialCount: 0 // 退货耗材数
});
// 当前盘点方式是否为扫描器
const showScannerInput = computed(() => {
  return systemStore.systemSettings?.inventoryCountingMethod === 'scanner';
});

const scannerInput = ref('');
const scannerInputRef = ref<HTMLInputElement>();
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const dialog = useDialog();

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

// 仓库信息映射（用于动态显示退回仓库）
const warehouseMap = ref<Record<string, string>>({});

// 当前选中的仓库名称
const warehouseName = computed(() => {
  return warehouseMap.value[activeTab.value] || '未知仓库';
});

// 退库单列表（用于动态生成标签页）
const returnOrderList = ref<Array<{ id: string; name: string }>>([]);
// 动态生成的标签页数据
const tabDataMap = ref<Record<string, any>>({});
// 步骤组件相关数据 - 每个标签页独立的步骤状态
const tabStepStatus = ref<Record<string, { currentStep: number; stepStatus: StepsProps['status'] }>>({});
// 标签页相关数据
const activeTab = ref(''); // 当前激活的标签页，初始为空

// 从效期预警跳转好退库单耗材页面
watch(
  () => props.selectedMaterial,
  (newVal: any) => {
    if (newVal && newVal.rfid) {
      try {
        // showLoading.value = true;
        // 新增逻辑：检查耗材是否在退库单中

        setTimeout(() => {
          const targetOrder = Object.values(tabDataMap.value).find(order => {
            return order.items.some((item: any) => {
              return item.rfid === newVal.rfid;
            });
          });
          console.log('dialog', targetOrder);
          if (targetOrder) {
            // 激活对应标签页
            const tabKey = Object.keys(tabDataMap.value).find(
              key => tabDataMap.value[key].orderNo === targetOrder.orderNo
            );

            if (tabKey) {
              activeTab.value = tabKey;
              // 更新表格数据
              formData.value.items = targetOrder.items;
              // 将选中耗材添加到处理数据中
              // scannerInput.value = newVal.rfid;
              // handleScannerInput();
            }
          } else {
            message.warning(`${newVal.rfid} 耗材不在任何退库单中，无法进行退库操作。`);
            // dialog.create({
            //   type: 'warning',
            //   title: '提示',
            //   content: `${newVal.rfid} 耗材不在任何退库单中，无法进行退库操作。`,
            //   positiveText: '确定',
            // });
          }
          // showLoading.value = false;
        }, 500);
      } finally {
        showLoading.value = false;
      }
    }
  },
  {
    immediate: true,
    deep: true
  }
);
const stepCurrentSteps = computed(() => {
  return [
    {
      title: '选择退库单',
      description: '请选择要退库的退库单'
    },
    {
      title: '开门取货',
      description: '请打开门，准备取货'
    },
    {
      title: '关门',
      description: '请关闭门，完成取货'
    },
    {
      title: '确认退库',
      description: '请确认退库信息'
    }
  ];
});
const stepCurrentStep = computed(() => {
  return inventoryStore.scanProgress || 0;
});

// API接口函数
// 获取退库单详情的API函数
const fetchReturnOrderDetail = async (type?: string) => {
  try {
    // 清空现有数据，确保刷新时数据正确
    returnOrderList.value = [];
    tabDataMap.value = {};
    warehouseMap.value = {};
    tabStepStatus.value = {};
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
      warehouseMap.value = {};
      returnOrderList.value = [];
      tabStepStatus.value = {};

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
        // 设置仓库映射
        warehouseMap.value[tabKey] = order.warehouse || '未知仓库';

        // 初始化步骤状态
        tabStepStatus.value[tabKey] = {
          currentStep: 1,
          stepStatus: 'process' as StepsProps['status']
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
    }
  } catch (error) {
    console.error('获取退库单详情失败:', error);
    message.error('获取退库单详情失败');
  }
};

// 初始化数据的函数
const initializeData = async () => {
  await fetchReturnOrderDetail();
};

// 定义记录项类型
interface InboundOrReturnOrderRecordItem {
  id: string;
  key: string;
  index: number;
  user: {
    name: string;
  };
  cabinet: {
    name: string;
  };
  orderNo: string;
  orderType: string;
  reason: string;
  time: string;
}

// 当前选中的行数据
const currentRow = ref<InboundOrReturnOrderRecordItem | null>(null);

// const dialogVisible = ref(false); // 已移除，使用showModal
// const currentDialogData = ref<any>({}); // 已移除，直接使用formData

// 处理确认退库按钮点击事件
const handleConfirmReturn = async () => {
  // 需要判断当前的formatData中的每一项的status是否为true，如果有一项为false，则不能提交
  inventoryStore.scanProgress = 4;
  const hasUnaddedItems = formData.value.items.some(item => !item.status);
  if (hasUnaddedItems) {
    message.warning('该退库单中有未添加的耗材，请先添加耗材');
    return;
  }
  // 构建提交参数

  const submitParams: ManagementOutbound.HasOrderReturnParams = {
    userID: Number(authStore.userInfo.userId),
    orderNo: formData.value.orderNo || activeTab.value,
    type: 'hasOrder',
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
    // 更新当前行数据
    currentRow.value = {
      id: selectedData.orderNo,
      key: selectedData.orderNo,
      index: 1,
      user: selectedData.user,
      cabinet: selectedData.items[0]?.cabinet || { name: '' },
      orderNo: selectedData.orderNo,
      orderType: selectedData.orderType,
      reason: selectedData.reason,
      time: selectedData.time
    } as InboundOrReturnOrderRecordItem;
  } else {
    console.error('未找到标签页数据:', value);
  }
};

// 定义表格列
const columns = [
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    render: (row: any, index: number) => index + 1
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
    title: () => createTableHeader('退库数量'),
    key: 'number'
  },
  {
    title: () => createTableHeader('状态'),
    key: 'status',
    render: (row: { status: boolean }) => {
      const isAdded = row.status === true;
      return h(
        NTag,
        {
          type: isAdded ? 'primary' : 'default',
          style: {
            color: isAdded ? 'var(--primary-color)' : '#9ca3af',
            border: isAdded ? '1px solid var(--primary-color)' : '1px solid #e5e7eb',
            borderRadius: '4px'
          }
        },
        { default: () => (isAdded ? '已添加' : '待添加') }
      );
    }
  }
];
const isQueryStockLoading = ref(false); // 新增加载状态变量
const rowClassName = (row: orderItem) => {
  return row.status ? 'highlighted-row' : 'gray-row';
};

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

    // 调用API获取RFID对应的耗材信息
    const response = await consumeOrReturnConsumablesApi({
      dataList: inventoryData.value[MAC].RFID,
      cabinetID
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
        dialog.destroyAll(); // 添加关闭所有对话框
        dialog.create({
          type: 'warning',
          title: '未登记耗材确认',
          style: {
            width: '60%'
          },
          content: `${notInFormDataCodes.length > 0 ? `非本退库单耗材:${notInFormDataCodes.join(', ')} \n` : ''} ${
            notInStockItems.length > 0 ? `未入库耗材:${notInStockItems.join(', ')} \n` : ''
          } ${
            returnItems.length > 0
              ? `取用未归还耗材:${returnItems.reduce((pre, cur) => {
                  return `${pre}, ${cur.rfid}`;
                }, '')} `
              : ''
          }`,
          positiveText: '继续',
          negativeText: '取消',
          onPositiveClick: () => {
            console.log('用户确认继续操作');
          },
          onNegativeClick: () => {
            console.log('用户取消操作');
          }
        });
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
  if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner') {
    return;
  }
  // 订阅RFID标签消息，当用户取出耗材时，RFID读取器会发送标签信息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    if (systemStore.inventoryType === 'hasReturn') {
      // 确认当前是退库模式
      const { EPC: rawEPC, IP: MAC } = payload;
      // 处理EPC数据格式
      const EPC = rawEPC.replace(/\s+/g, ''); // 去除所有空格

      // 避免重复添加同一个EPC
      if (EPCList.value.includes(EPC)) {
        return;
      }
      // 添加到EPC列表并更新计数
      EPCList.value.push(EPC);
      currentCount.value++;
      // 将RFID信息保存到对应货柜的数据中
      const decodedEPC =
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID'
          ? TranscodingUtils.asciiToString(EPC)
          : EPC;

      if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(decodedEPC)) {
        inventoryData.value[MAC].RFID.push(decodedEPC);
      } else {
        // 如果该货柜的数据不存在，初始化一个
        if (!inventoryData.value[MAC]) {
          inventoryData.value[MAC] = {
            MAC,
            RFID: [decodedEPC],
            isStopInventory: false
          };
        }
      }
    }
  });

  // 订阅盘点结果消息，当RFID读取器完成一轮扫描后会发送此消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, async payload => {
    const { ReaderId: MAC, IsStopped = '' } = payload;
    if (IsStopped !== '' && IsStopped === false) {
      // 如果当前没有停止盘点，则处理扫描结果
      if (!inventoryData.value[MAC]) {
        inventoryData.value[MAC] = {
          MAC,
          RFID: [],
          isStopInventory: false
        };
      }
      if (inventoryData.value[MAC]?.isStopInventory === false) {
        debouncedProcess(MAC); // 调用防抖函数处理扫描结果
        showModal.value = false;
      }
    } else if (IsStopped === true) {
      // 盘点中途停止
      showLoading.value = false;
      EPCList.value = [];
      inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
      debouncedProcess.cancel();
    } else {
      // 盘点开始
      // 显示加载模态框
      if (showModal.value === false) {
        currentCount.value = 0;
        showModal.value = true;
      }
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

// 添加耗材包
const debouncedScannerHandler = debounce(async (consumablePackage?: string[]) => {
  if (!scannerInput.value && !consumablePackage) {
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
      dataList: consumablePackage && consumablePackage.length > 0 ? consumablePackage : [currentBarcode]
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
          if (!consumablePackage) {
            try {
              isQueryStockLoading.value = true;
              const { data: stockData } = (await queryStock(
                _notInStockList.reduce((pre, acc) => {
                  return pre == '' ? acc : `${pre},${acc}`;
                }, '')
              )) as { data: { items: { data: any[] } } };
              isQueryStockLoading.value = false;
              if (stockData && Array.isArray(stockData.items) && stockData.items.length > 0) {
                // 耗材包数据
                const _consumablePackage = stockData.items;
                // 并将数组对象中rfid提取出来
                const consumablePackagefidList = _consumablePackage.map(item => item.rfid);

                // 调用扫码查询函数，传入耗材包数据
                debouncedScannerHandler(consumablePackagefidList);
                return;
              }
              message.warning(`添加失败： ${_notInStockList.join(', ')} 耗材不在当前退库单中`);
            } catch (e) {
              message.error(`查询库存失败，请检查网络`);
            } finally {
              isQueryStockLoading.value = false;
            }
            return;
          }

          message.warning(`添加失败： ${_notInStockList.join(', ')} 耗材不在当前退库单中`);
          return;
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
        if (!consumablePackage) {
          const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: { data: any[] } } };

          if (stockData && Array.isArray(stockData.items) && stockData.items.length > 0) {
            // 耗材包数据
            const _consumablePackage = stockData.items;
            // 并将数组对象中rfid提取出来
            const consumablePackagefidList = _consumablePackage.map(item => item.rfid);

            // 调用扫码查询函数，传入耗材包数据
            debouncedScannerHandler(consumablePackagefidList);
          } else {
            console.log('库存查询失败');
            message.warning(`耗材未入库，请先入库： ${notInStockData.join(', ')}`);
          }
          return;
        }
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
  if (!systemStore.systemSettings) {
    await systemStore.initSystemSettings();
  }
  // 判断
  if (!showScannerInput.value) {
    handleMqttMessage(); // 调用MQTT监听方法
  } else {
    // 添加全局键盘事件监听
    window.addEventListener('keydown', handleGlobalKeydown);
    handleInputBlur();
  }
});

// 组件卸载时清理
onUnmounted(() => {
  // 重置库存类型
  window.removeEventListener('keydown', handleGlobalKeydown);
  systemStore.updateInventoryType('other');
  emit('clear-stock');
  // 清理MQTT订阅
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_END);

  inventoryStore.scanProgress = 0;
});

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
