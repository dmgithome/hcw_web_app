<template>
  <n-modal :show="visible" @update:show="handleCancel" preset="card" closable style="width: fit-content;"
    @keydown.enter.prevent :maskClosable="false">
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">退库耗材</h2>
      </div>
    </template>
    <n-card>
      <div class="grid grid-cols-3 gap-4 mb-4">
        <div class="flex items-center">
          <span class="mr-6">退库人:</span>
          <n-input v-model:value="searchParams.returnPerson" placeholder="退库人" style="width: 180px;" disabled />
        </div>
        <div class="flex items-center">
          <span class="mr-4">退库单号:</span>
          <n-input v-model:value="searchParams.returnNumber" placeholder="自动生成" style="width: 180px;" disabled />
        </div>
        <div class="flex items-center">
          <span class="mr-4">退库原因:</span>
          <n-select v-model:value="searchParams.reason" :options="reasonOptions" placeholder="请选择"
            style="width: 180px;" />
        </div>
      </div>
      <!-- 扫码模式下的扫码输入框 -->
      <div v-if="showScannerInput" class="mb-4">
        <div class="flex items-center gap-4">
          <span class="mr-2">扫码输入:</span>
          <!-- 使用普通输入框，支持全局扫码监听和软键盘禁用 -->
          <n-input ref="inputRef" v-model:value.trim="searchBarcode" placeholder="请输入院内码" clearable
            :allow-input="(value: string) => /^\d*$/.test(value)" style="width: 300px;" @keyup.enter="handleSearch"
            @focus="handleInputFocus" @blur="handleInputBlur" />
          <n-button type="primary" @click="handleSearch">查询</n-button>
        </div>
        <div class="text-sm text-gray-500 mt-1">提示：扫描条码后按回车键或点击查询按钮</div>
      </div>
      <n-data-table :columns="createColumns()" :row-key="row => String(row.id)" :data="paginatedData"
        :checked-row-keys="checkedRowKeys" @update:checked-row-keys="handleCheck" />
    </n-card>
    <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
      :current-page="pagination.currentPage" @page-change="handlePageChange" />
    <div class="flex justify-end mt-4 space-x-4 pr-4 pb-4">
      <n-button @click="handleCancel">取消</n-button>
      <n-button type="primary" @click="handleSubmit">提交退库单</n-button>
    </div>
    <open-order class="fixed top-13 right-4 z-50 hover:scale-110 active:scale-95 transition-transform shadow-lg"
      style="transition-duration: 4s" />
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h, onMounted, onUnmounted, nextTick, computed } from "vue";
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { DataTableColumns, useMessage } from 'naive-ui'
import { useAuthStore, useDeviceStore, useSystemStore } from "~/src/store";
import { createReturnOrderApi, getConsumeOrReturnConsumablesByBarcodeApi } from "~/src/service";
import dayjs from "dayjs";


const message = useMessage()
const authStore = useAuthStore()
const deviceStore = useDeviceStore()
const systemStore = useSystemStore()
const showOpenOrder = ref(false)
// 定时器类型定义
const timer = ref<ReturnType<typeof setTimeout> | null>(null)
// 退库原因选项
const reasonOptions = ref([
  { label: "近效期", value: "nearExpiry" },
  { label: "已过期", value: "expired" },
  { label: "其他", value: "other" }
]);

// 扫码模式相关变量
/**
 * 扫码模式功能变量
 * showScannerInput: 是否显示扫码输入框（根据系统设置中的inventoryCountingMethod判断）
 * searchBarcode: 扫码输入框的值
 * inputRef: 扫码输入框的引用，用于自动聚焦和软键盘控制
 * scanBuffer: 扫码缓冲区，用于全局键盘监听
 * isInputFocused: 输入框是否聚焦状态
 * scannedBarcodes: 已扫描的条码列表，用于防重复扫描
 */
const showScannerInput = computed(() => {
  return systemStore.systemSettings?.inventoryCountingMethod === 'scanner';
});
const searchBarcode = ref('');
const inputRef = ref<HTMLInputElement>();
const scanBuffer = ref('');  // 扫码缓冲区
const isInputFocused = ref(false);
const scannedBarcodes = ref<string[]>([]);

// 定义查询参数
const searchParams = ref({// 修改为新的查询参数
  returnPerson: authStore.userInfo.userName,
  returnNumber: '',
  reason: 'nearExpiry'
});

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

// 输入框聚焦处理
const handleInputFocus = () => {
  isInputFocused.value = true;
  // 激活软件盘（移除只读属性）
  if (inputRef.value) {
    inputRef.value.readOnly = false;
    inputRef.value.focus({ preventScroll: true }); // 防止页面滚动
  }
};

// 输入框失焦处理
const handleInputBlur = () => {
  isInputFocused.value = false;
  // 设置只读属性阻止软件盘弹出
  if (inputRef.value) {
    inputRef.value.readOnly = true;
    // 触发虚拟键盘隐藏（Android/iOS通用方案）
    inputRef.value.blur();
  }
};

// 初始化输入框为只读状态（禁用软键盘）
const initInputReadonly = () => {
  if (inputRef.value) {
    inputRef.value.readOnly = true;
  }
};

// 扫码查询处理函数
/**
 * 处理扫码查询的核心函数
 * 1. 验证输入是否为空
 * 2. 检查是否重复扫描
 * 3. 调用getConsumeOrReturnConsumablesByBarcodeApi API
 * 4. 处理返回数据：takeList(正常数据)、errorData(异常数据)、notInStockData(未入库数据)
 * 5. 更新表格数据并提供用户反馈
 */
const handleSearch = async () => {
  if (!searchBarcode.value) {
    message.error('请输入院内码或条形码');
    return;
  }

  // 新增自动清空逻辑
  const currentBarcode = searchBarcode.value;
  searchBarcode.value = ''; // 清空输入框以便下次扫码

  // 检查是否已经扫描过
  if (scannedBarcodes.value.includes(currentBarcode)) {
    message.warning('该条码已经扫描过了');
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
        const newItems = takeList.map((item: any) => ({
          ...item,
          cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜',
          number: 1, // 设置退库数量默认值为1
          returnQuantity: 1
        })).filter(newItem =>
          !tableData.value.some(existingItem => existingItem.rfid === newItem.rfid)
        );

        if (newItems.length > 0) {
          tableData.value.push(...newItems);
          scannedBarcodes.value.push(currentBarcode);
          // Scanner模式下自动勾选新添加的耗材
          // 注意：只有在scanner模式下才会自动勾选，RFID模式下需要手动勾选
          // 确保row-key返回string类型以匹配checkedRowKeys的string[]类型
          if (showScannerInput.value) {
            const newItemIds = newItems.map(item => String(item.id));
            checkedRowKeys.value.push(...newItemIds);
          }
          pagination.value.totalItems = tableData.value.length;
          pagination.value.currentPage = 1;
          message.success(`成功添加 ${newItems.length} 个耗材`);
        } else {
          message.warning('该耗材已存在，无需重复添加！')
        }
      }
      // 处理异常数据提醒
      if (errorData && errorData.length > 0) {
        message.warning(`发现 ${errorData.length} 个异常耗材`);
      }
      if (notInStockData && notInStockData.length > 0) {
        message.warning(`发现 ${notInStockData.length} 个未入库耗材`);
      }
      if (returnList && returnList.length > 0) {
        message.warning(`发现 ${returnList.length} 个已退库耗材`);
      }
      // 如果没有任何有效数据
      if ((!takeList || takeList.length === 0) && (!returnList || returnList.length === 0) && (!errorData || errorData.length === 0) && (!notInStockData || notInStockData.length === 0)) {
        message.error('未找到对应的耗材信息');
      }
    }
  } catch (error) {
    message.error('扫码查询失败，请重试');
  }
};


const props = defineProps<{
  visible: boolean;
  rowData: {
    id: number, rfid: string, number: number, cabinetID: number, name: string, code: string, brand: string, spec: string, manufacture: string, cabinetName?: string; expiryStatus?: string;
  }[]
}>();



const emit = defineEmits<{
  (e: "update:visible", value: boolean): void;
  (e: "cancel"): void;
  (e: "confirm"): void; // 新增事件
}>();


// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

// 表格字段定义
type ConsumablesItem = {
  id: number;
  rfid: string;
  number: number;
  cabinetID: number;
  cabinetName: string;
  // 新增字段
  name: string;
  code: string;
  spec: string;
  batch: string;
  brand: string;
  manufacture: string;
};

const createColumns = (): DataTableColumns<ConsumablesItem> => {
  return [
    { type: 'selection' },
    { title: '耗材名称', key: 'name' },
    { title: '子编码', key: 'code' },
    { title: '规格型号', key: 'spec' },
    { title: '批号', key: 'batch' },
    { title: '品牌', key: 'brand' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '货柜名称', key: 'cabinetName' },
    { title: '退库数量', key: 'number' },
    { title: '唯一码', key: 'rfid' },
    { title: '货柜ID', key: 'cabinetID', render: (row) => h('span', row.cabinetID) }
  ];
};

// 数据初始化逻辑调整
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    // 确保系统设置已加载
    if (!systemStore.systemSettings) {
      await systemStore.initSystemSettings();
    }

    // 根据模式初始化数据
    if (showScannerInput.value) {
      // 扫码模式：清空表格数据，等待用户扫码
      tableData.value = [];
      scannedBarcodes.value = [];
      searchBarcode.value = ''; // 清空扫码输入框
      checkedRowKeys.value = []; // 清空选中状态
    }
    if (props.rowData[0]?.expiryStatus) {
      searchParams.value.reason = props.rowData[0]?.expiryStatus;
    }

    tableData.value = props.rowData.filter((item, index, self) =>
      index === self.findIndex(t =>
        t.id === item.id &&
        t.rfid === item.rfid
      )
    ).map(item => ({
      ...item,
      cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜'
    }));
    checkedRowKeys.value = tableData.value.map(item => String(item.id)); // 保持全量选中

    // 添加分页初始化
    pagination.value.totalItems = tableData.value.length;
    pagination.value.currentPage = 1;

  }
});


// 处理表格行选择变化
// 由于row-key返回string类型，这里的keys应该都是string类型
// 但为了类型安全，仍然进行类型转换
const handleCheck = (keys: (string | number)[]) => {
  checkedRowKeys.value = keys.map(key => String(key));
};
// 添加模拟数据
const tableData = ref<{
  id: number,
  rfid: string,
  number: number,
  cabinetID: number,
  name: string,
  code: string,
  brand: string,
  spec: string,
  manufacture: string,
  cabinetName: string  // 新增缺失的cabinetName属性
}[]>([

  // 可以根据需要添加更多模拟数据
]);

// 分页配置
const pagination = ref({
  totalItems: tableData.value.length, // 修改为动态获取数据长度
  pageSize: paginateSize,
  currentPage: 1
});

// 添加分页数据计算
const paginatedData = computed(() => {
  const start = (pagination.value.currentPage - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  // 添加跨页选中保持逻辑
  return tableData.value.slice(start, end).map(item => ({
    ...item,
    _checked: checkedRowKeys.value.includes(String(item.id))
  }));
});

// 处理分页变化（添加数据长度更新）
const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  // 增加去重逻辑
  pagination.value.totalItems = [...new Set(tableData.value)].length;
};


const handleCancel = () => {
  // 清空扫码相关数据
  if (showScannerInput.value) {
    scannedBarcodes.value = [];
    searchBarcode.value = ''; // 清空扫码输入框
  }
  emit('update:visible', false);
  emit('cancel');
};

// 组件挂载时初始化
/**
 * 确保系统设置已加载，并检查当前的盘点模式
 * 注释：移除在挂载时就添加全局监听的逻辑，改为在弹窗显示时才添加
 */
onMounted(async () => {
  // 初始化输入框为只读状态，禁用软键盘
  if (showScannerInput.value) {
    nextTick(() => {
      initInputReadonly();
    });
  }
  setTimeout(() => {
    showOpenOrder.value = true
  }, 1000)

});

onUnmounted(() => {
  // 组件卸载时移除全局键盘监听（如果存在）
  if (showScannerInput.value) {
    document.removeEventListener('keydown', handleGlobalKeydown);
  }

});

// 监听弹窗显示状态
watch(() => props.visible, (newVisible) => {
  // 根据弹窗显示状态和扫码模式控制全局键盘监听
  if (showScannerInput.value) {
    if (newVisible) {
      // 弹窗显示时添加全局键盘监听
      document.addEventListener('keydown', handleGlobalKeydown);
    } else {
      // 弹窗隐藏时移除全局键盘监听
      document.removeEventListener('keydown', handleGlobalKeydown);
    }
  }
});
// 定义提交申领单方法
const handleSubmit = async () => {
  try {
    if (!searchParams.value.reason) {
      message.error('请选择退库原因');
      return;
    }
    if (checkedRowKeys.value.length === 0) {
      message.error('请选择要退库的耗材');
      return;
    }

    const params = {
      userID: Number(authStore.userInfo?.userId),
      type: "noOrder",
      reason: searchParams.value.reason,
      list: checkedRowKeys.value.map(id => {
        const item = tableData.value.find(i => i.id === Number(id));
        // 确保所有必需字段都不为undefined，符合NoOrderReturnParams接口要求
        if (!item || item.id === undefined || !item.rfid || item.cabinetID === undefined) {
          throw new Error('选中的数据项缺少必需字段');
        }
        return {
          id: item.id, // 确保为number类型
          rfid: item.rfid, // 确保为string类型
          number: String(item.number), // 转换为字符串类型
          cabinetID: item.cabinetID // 确保为number类型
        }
      })
    };

    const { data } = await createReturnOrderApi(params);
    if (data) {
      message.success("退库单提交成功");
      // 清空数据和关闭弹窗
      tableData.value = [];
      checkedRowKeys.value = [];

      // 清空扫码相关数据
      if (showScannerInput.value) {
        scannedBarcodes.value = [];
        searchBarcode.value = ''; // 清空扫码输入框
      }

      searchParams.value = {
        returnPerson: authStore.userInfo.userName,
        returnNumber: `TK${dayjs().format('YYYYMMDDHHmmss')}`,
        reason: ""
      };
      emit('update:visible', false);
      emit('confirm'); // 添加这行，通知父组件清空数据
    }
  } catch (error) {
    message.error('退库单提交失败');
    console.error('API Error:', error);
  }
};

watch(() => props.rowData, (newVal) => {
  if (newVal) {
    // 初始化表格数据
    tableData.value = props.rowData.map(item => ({
      ...item,
      cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜',
      number: 1, // 设置退库数量默认值为1
      returnQuantity: item.number || 1
    }));
    nextTick(() => {
      checkedRowKeys.value = tableData.value.map(item => String(item.id));
    });

    // 初始化表单数据
    searchParams.value = {
      returnPerson: authStore.userInfo.userName,
      returnNumber: `TK${dayjs().format('YYYYMMDDHHmmss')}`,
      reason: '',
    };

    pagination.value.totalItems = tableData.value.length;
    pagination.value.currentPage = 1;
  }
}, { deep: true, immediate: true })
</script>

<style>
/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>

<script lang="ts">
export { default as Dialog } from './dialog.vue';
</script>
