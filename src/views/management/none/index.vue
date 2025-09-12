<template>
  <div>
    <!-- 添加上架入库图标、文字和无单入库标题 -->
    <div class="center-title">
      <div class="stock-in">
        <h1 class="text-xl font-bold mb-4" style="font-size: 24px !important">上架入库</h1>
      </div>
    </div>
    <!-- 添加显示数量的文字 -->
    <div class="mt-2 mb-2 flex justify-between items-center">
      <div class="text-gray-400" style="font-size: 20px !important">
        入库货柜数量：{{ storageCabinetCount }} 个，入库耗材数量：{{ consumableCount }} 个
      </div>
      <div v-if="showScannerInput" class="flex gap-2" style="width: 50%">
        <n-input
          ref="inputRef"
          v-model:value.trim="searchBarcode"
          placeholder="请输入院内码或条形码"
          clearable
          class="flex-1"
          @keyup.enter="handleSearch"
          @focus="handleInputFocus"
          @blur="handleInputBlur"
        />
        <n-button type="primary" @click="handleSearch">添加</n-button>
      </div>
    </div>
    <open-order :class="['fixed', 'right-4', 'z-10', showScannerInput ? 'top-11' : 'top-19']" />
    <n-data-table :columns="columns" :data="paginatedData" :max-height="480" />
    <!-- 添加分页组件 -->
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
    <div class="flex justify-center mt-4">
      <n-button type="primary" @click="handleConfirm">确定上架</n-button>
    </div>
    <!-- 替换原有n-modal为公共组件 -->
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted, onUnmounted, watch } from 'vue';
import { NDataTable, NButton, useMessage } from 'naive-ui';
import { debounce } from 'lodash';
import dayjs from 'dayjs';
import { useMqttStore, useSystemStore, useDeviceStore, useAuthStore } from '@/store';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { createTableHeader } from '@/composables/table-header';
import {
  consumeOrReturnConsumablesApi,
  getConsumeOrReturnConsumablesByBarcodeApi,
  hasOrderInboundApi,
  queryStock
} from '~/src/service/api';
import openOrder from '~/src/components/common/open-order.vue';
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
const showModal = ref<boolean>(false); // 加载状态
const currentCount = ref<number>(0);
// 表格数据，这里使用模拟数据
const tableData = ref<Array<TableDataItem>>([]);
const searchBarcode = ref('');
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const inputRef = ref<HTMLInputElement>(); // 添加输入框引用
const showScannerInput = computed(() => {
  return systemStore.systemSettings?.inventoryCountingMethod === 'scanner';
});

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
const debouncedConsumeApi = debounce(async (MAC: string) => {
  try {
    const cabinetID = deviceStore.getDeviceBymac(MAC)?.id;
    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }
    const { data, error } = await (async () => {
      // 添加300ms延迟
      await new Promise(resolve => setTimeout(resolve, 300));
      return consumeOrReturnConsumablesApi({
        cabinetID,
        dataList: inStockCabinet.value[MAC].RFID
      });
    })();
    if (error) {
      return;
    }
    const { notInStockData } = data;
    // 这些数据需要获取耗材信息
    if (notInStockData.length > 0) {
      // 将数组转换成字符串，用逗号分隔
      const RFIDString = notInStockData.join(',');

      const { data: stockData } = (await queryStock(RFIDString)) as { data: { items: { data: any[] } } };
      //  generateMockConsumables({ rfids: RFIDString })
      if (stockData && Array.isArray(stockData.items)) {
        message.success(`已获取到${stockData.items.length}条库存数据`);
        stockData.items.forEach(newItem => {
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
        message.error(`未找到对应的库存数据`);
      }
    } else if (notInStockData.length === 0) {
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
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    console.log('收到盘点结果消息:', payload);
    if (systemStore.inventoryType === 'inbound') {
      const { EPC: rawEPC, IP: MAC } = payload;
      console.log('EPC:', rawEPC);
      // 新增数据处理逻辑
      const EPC = rawEPC.replace(/\s+/g, ''); // 去除所有空格

      // 注意！！！临时移除
      // if (EPC.startsWith('E')) {
      //   console.error('检测到异常标签:', EPC);
      //   return;
      // }

      if (EPCList.value.includes(EPC)) {
        return;
      }
      EPCList.value.push(EPC);
      // 将信息保存到inStockCabinet
      const decodedEPC =
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID'
          ? TranscodingUtils.asciiToString(EPC)
          : EPC;

      if (inStockCabinet.value && inStockCabinet.value[MAC]) {
        if (!inStockCabinet.value[MAC].RFID.includes(decodedEPC)) {
          inStockCabinet.value[MAC].RFID.push(decodedEPC);
        }
      } else {
        // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象
        if (!inStockCabinet.value[MAC]) {
          inStockCabinet.value[MAC] = {
            MAC,
            RFID: [decodedEPC],
            isStopInventory: false
          };
        }
      }

      // 实时更新计数
      currentCount.value = EPCList.value.length;
      // if (!showModal.value && EPCList.value.length > 0) {
      //   showModal.value = true;
      // }
    }
  });

  // // 监听停止盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, async payload => {
    const { ReaderId: MAC, IsStopped = '' } = payload;
    // 增加存在性检查
    if (IsStopped !== '' && IsStopped === false) {
      // 无论成功失败都关闭弹窗
      // 盘点完成
      if (inStockCabinet.value && inStockCabinet.value[MAC] && inStockCabinet.value[MAC].RFID) {
        debouncedConsumeApi(MAC); // 使用防抖函数
      }
      showModal.value = false;
    } else if (IsStopped === true) {
      // 被中断
      message.warning(`盘点被中断，有可能是因为柜门被打开！`);
      showModal.value = false; // 无论成功失败都关闭弹窗
      currentCount.value = 0; // 重置计数
      EPCList.value = []; // 清空 EPCList
      inStockCabinet.value[MAC].RFID = []; // 清空该货柜的 RFID 列表
    } else {
      // 开始盘点
      // 显示加载框
      // message.info(`准备开始盘点...`);
      showModal.value = true;
      EPCList.value = [];
      if (inStockCabinet.value[MAC] && inStockCabinet.value[MAC].RFID) {
        inStockCabinet.value[MAC].RFID = [];
      }
      // inStockCabinet.value[MAC].isStopInventory = false;
    }
  });
}

// 扫码查询处理方法
const handleSearch = async () => {
  try {
    if (!searchBarcode.value) {
      message.warning('请输入院内码或条形码');
      return;
    }

    // 监测耗材是否已经在tableData中存在
    const existingIndex = tableData.value.findIndex((item: { rfid: any }) => item.rfid === searchBarcode.value);
    if (existingIndex > -1) {
      message.warning('该耗材已存在，无需重复添加！');
      return;
    }
    // 新增自动清空逻辑
    const currentBarcode = searchBarcode.value;
    searchBarcode.value = ''; // 清空输入框以便下次扫码

    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: [currentBarcode]
    });

    if (data) {
      if (data.takeList.length > 0) {
        message.warning('该耗材已在其他货柜入库，无需再次入库！');
        return;
      } else if (data.returnList.length > 0) {
        message.warning('该耗材已在其他货柜出库，无需再次入库！');
        return;
      } else if (data.errorData.length > 0) {
        message.warning('耗材异常！');
        return;
      }

      //  调用spd 接口查询库存
      const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: { data: any[] } } };
      // generateMockConsumables({rfids:currentBarcode})
      if (stockData && Array.isArray(stockData.items)) {
        stockData.items.forEach(newItem => {
          const existingIndex = tableData.value.findIndex((item: { rfid: any }) => item.rfid === newItem.rfid);
          if (existingIndex > -1) {
            // 更新已存在条目
            // tableData.value[existingIndex] = {
            //   ...newItem,
            //   cabinetName: deviceStore.getMainCabinet?.name || Object.values(deviceStore.getDevicesObj)[0]?.name || "" //获取主柜信息如果主柜不存在获取第一个
            // };
          } else {
            // 新增条目
            tableData.value.unshift({
              ...newItem,
              cabinetName: deviceStore.getMainCabinet?.name || Object.values(deviceStore.getDevicesObj)[0]?.name || ''
            });
          }
        });
      } else {
        console.log(`未找到对应的库存数据`);
      }
    }
  } catch (error) {
    message.error(`查询失败: ${(error as Error).message}`);
  }
};

// 确认上架
const handleConfirm = async () => {
  try {
    // 转换数据格式并调用hasOrderInboundApi
    const params = {
      userID: Number(authStore.userInfo.userId),
      type: 'noOrder',
      timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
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
    const { data, error } = await hasOrderInboundApi(params);
    if (error) {
      return;
    }
    message.success(`${data}`);
    // 清空数据
    tableData.value = [];
    inStockCabinet.value = {};
    EPCList.value = [];
    currentCount.value = 0;
    showModal.value = false;
    pagination.value.totalItems = 0;
    pagination.value.currentPage = 1;
  } catch (e: any) {
    message.error(`上架失败：${e.message}`);
  }
};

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

onMounted(() => {
  // 初始化时加载第一页数据
  systemStore.updateInventoryType('inbound');
  EPCList.value = [];
  currentCount.value = 0;

  inStockCabinet.value = {};
  if (!showScannerInput.value) {
    handletMqttMessage();
  } else {
    // 添加全局键盘事件监听
    window.addEventListener('keydown', handleGlobalKeydown);
    handleInputBlur();
  }

  handlePageChange(pagination.value.currentPage);
});

onUnmounted(() => {
  systemStore.updateInventoryType('other');
  if (!showScannerInput.value) {
    mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
    mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_END);
  }
  if (showScannerInput.value) {
    // 移除全局键盘事件监听
    window.removeEventListener('keydown', handleGlobalKeydown);
  }
});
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
import InventoryLoading from '@/components/common/inventory-loading.vue';
