<template>
  <div style="width: 99%; margin: 0 auto">
    <n-data-table
      :columns="createColumns()"
      :row-key="row => String(row.id)"
      :data="paginatedData"
      :checked-row-keys="checkedRowKeys"
      @update:checked-row-keys="handleCheck"
    />
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />

    <!-- 扫码异常专用弹窗 -->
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
import { ref, watch, h, onMounted, onUnmounted, nextTick, computed } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import { useMessage } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import { useAuthStore, useDeviceStore, useSystemStore } from '~/src/store';
import { createReturnOrderApi, getConsumeOrReturnConsumablesByBarcodeApi } from '~/src/service';

const message = useMessage();
const authStore = useAuthStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const showOpenOrder = ref(false);
// 定时器类型定义
const timer = ref<ReturnType<typeof setTimeout> | null>(null);

// 扫码模式相关变量
// 并存：始终显示扫码输入框并启用键盘监听
const showScannerInput = computed(() => true);
const searchBarcode = ref('');
const inputRef = ref<HTMLInputElement>();
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const scannedBarcodes = ref<string[]>([]);

// 退库数据表格
const tableData = ref<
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
    cabinetName: string;
  }[]
>([]);

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

// 定义查询参数（退库人/单号内部使用，原因由父组件传入）
const searchParams = ref({
  returnPerson: authStore.userInfo.userName,
  returnNumber: '',
  target_location_id: ''
});

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  // 模式隔离：仅在无单退库模式下接管扫码输入，避免与其它页面互相干扰
  if (systemStore.inventoryType !== 'outbound') return;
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

// 扫码异常专用弹窗（与无单入库对齐：扫码走独立弹窗，不参加盘点会话汇总）
const showScanExceptionDialog = ref(false);
const scanExceptionLines = ref<string[]>([]);

// 扫码查询处理函数
const handleSearch = async () => {
  if (!searchBarcode.value) {
    scanExceptionLines.value = ['请输入院内码或条形码'];
    showScanExceptionDialog.value = true;
    return;
  }

  // 新增自动清空逻辑
  const currentBarcode = searchBarcode.value;
  searchBarcode.value = ''; // 清空输入框以便下次扫码

  // 与取用/归还对齐：不基于“条码字符串”去重，改为以表格中的 RFID 去重

  try {
    // 调用扫码API
    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: [currentBarcode]
    });

    if (data) {
      const {
        notInStockList = [],
        inStockList = [],
        takenList = [],
        consumedList = [],
        usedReturnList = []
      } = data as any;

      // 处理正常的退库数据：仅允许 inStock + usedReturn
      const allowedList = [...(inStockList as any[]), ...(usedReturnList as any[])];
      if (allowedList.length > 0) {
        const normalized = allowedList.map((item: any) => ({
          id: Number(item.id),
          rfid: String(item.rfid),
          number: 1,
          cabinetID: Number(item.cabinetID),
          cabinetName: item.cabinetName || deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜',
          name: item.name ?? '',
          code: item.code ?? '',
          spec: item.spec ?? '',
          batch: item.batch ?? '',
          brand: item.brand ?? '',
          manufacturer: item.manufacturer ?? ''
        }));
        const existingRfids = new Set(tableData.value.map(i => String(i.rfid)));
        const newItems = normalized.filter(n => !existingRfids.has(n.rfid));

        if (newItems.length > 0) {
          tableData.value = [...newItems, ...tableData.value];
          // 扫码模式下自动勾选新添加的耗材
          if (showScannerInput.value) {
            const newItemIds = newItems.map(item => String(item.id));
            checkedRowKeys.value.unshift(...newItemIds);
          }
          pagination.value.totalItems = tableData.value.length;
          pagination.value.currentPage = 1;
          // 正常添加不再弹窗，仅更新表格
        } else {
          scanExceptionLines.value = ['该耗材已存在，无需重复添加！'];
          showScanExceptionDialog.value = true;
        }
      }
      // 扫码场景：异常仅通过专用弹窗提示，不参与 RFID 盘点会话的异常弹窗
      if (Array.isArray(takenList) && takenList.length > 0) {
        const lines = takenList.map(
          (it: any) => `${it?.name ?? ''} (${it?.rfid ?? currentBarcode}) 取用未归还，应先归还再退库`
        );
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
      }
      if (Array.isArray(notInStockList) && notInStockList.length > 0) {
        const lines = notInStockList.map((rfid: string) => `${rfid} 未入库，不能退库`);
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
      }
      if (Array.isArray(consumedList) && consumedList.length > 0) {
        const lines = consumedList.map(
          (it: any) => `${it?.name ?? ''} (${it?.rfid ?? currentBarcode}) 已消耗，不能退库`
        );
        scanExceptionLines.value = lines;
        showScanExceptionDialog.value = true;
      }
      // 如果没有任何有效数据
      if (
        allowedList.length === 0 &&
        (!Array.isArray(takenList) || takenList.length === 0) &&
        (!Array.isArray(notInStockList) || notInStockList.length === 0) &&
        (!Array.isArray(consumedList) || consumedList.length === 0)
      ) {
        scanExceptionLines.value = ['未找到对应的耗材信息'];
        showScanExceptionDialog.value = true;
      }
    }
  } catch (error) {
    scanExceptionLines.value = ['扫码查询失败，请重试'];
    showScanExceptionDialog.value = true;
  }
};

// 从父组件接收可见性、退库明细数据与退库原因
const props = defineProps<{
  visible: boolean;
  rowData: {
    id: number;
    rfid: string;
    number: number;
    cabinetID: number;
    name: string;
    code: string;
    brand: string;
    spec: string;
    manufacturer: string;
    cabinetName?: string;
    expiryStatus?: string;
  }[];
  reason?: string;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'cancel'): void;
  (e: 'confirm'): void; // 新增事件
  (e: 'has-data-change', value: boolean): void; // 子向父同步是否有数据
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
  manufacturer: string;
};

const createColumns = (): DataTableColumns<ConsumablesItem> => {
  return [
    { type: 'selection' },
    { title: () => createTableHeader('耗材名称'), key: 'name' },
    { title: () => createTableHeader('耗材子编码'), key: 'code' },
    { title: () => createTableHeader('规格型号'), key: 'spec' },
    { title: () => createTableHeader('批号'), key: 'batch' },
    { title: () => createTableHeader('品牌'), key: 'brand' },
    { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
    { title: () => createTableHeader('货柜名称'), key: 'cabinetName' },
    { title: () => createTableHeader('退库数量'), key: 'number' },
    { title: () => createTableHeader('唯一码'), key: 'rfid' }
  ];
};

// 数据初始化逻辑调整
onMounted(async () => {
  // 确保系统设置已加载
  if (!systemStore.systemSettings) {
    await systemStore.initSystemSettings();
  }
  nextTick(() => {
    initInputReadonly();
  });

  // 根据模式初始化数据
  // 并存：初始化扫码相关状态并挂载监听
  tableData.value = [];
  scannedBarcodes.value = [];
  searchBarcode.value = '';
  checkedRowKeys.value = [];
  document.addEventListener('keydown', handleGlobalKeydown);
  tableData.value = props.rowData
    .filter((item, index, self) => index === self.findIndex(t => t.id === item.id && t.rfid === item.rfid))
    .map(item => ({
      ...item,
      cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜'
    }));
  checkedRowKeys.value = tableData.value.map(item => String(item.id)); // 保持全量选中

  // 添加分页初始化
  pagination.value.totalItems = tableData.value.length;
  pagination.value.currentPage = 1;
  emit('has-data-change', tableData.value.length > 0);
});

// 同步父组件：表格数据变化时更新是否有数据
watch(
  () => tableData.value.length,
  () => emit('has-data-change', tableData.value.length > 0)
);

// 处理表格行选择变化
// 由于row-key返回string类型，这里的keys应该都是string类型
// 但为了类型安全，仍然进行类型转换
const handleCheck = (keys: (string | number)[]) => {
  checkedRowKeys.value = keys.map(key => String(key));
};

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

onUnmounted(() => {
  // 并存：统一移除键盘监听
  document.removeEventListener('keydown', handleGlobalKeydown);
});

// 定义提交申领单方法
const handleSubmit = async () => {
  try {
    if (!props.reason) {
      message.error('请选择退库原因');
      return;
    }
    if (checkedRowKeys.value.length === 0) {
      message.error('请选择要退库的耗材');
      return;
    }

    const params = {
      userID: Number(authStore.userInfo?.userId),
      type: 'noOrder',
      timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      reason: props.reason,
      target_location_id: searchParams.value.target_location_id,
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
        };
      })
    };

    const { data } = await createReturnOrderApi(params);
    if (data) {
      message.success('退库单提交成功');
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
        target_location_id: ''
      };
      emit('update:visible', false);
      emit('confirm'); // 添加这行，通知父组件清空数据
    }
  } catch (error) {
    message.error('退库单提交失败');
    console.error('API Error:', error);
  }
};

watch(
  () => props.rowData,
  newVal => {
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
        target_location_id: ''
      };

      pagination.value.totalItems = tableData.value.length;
      pagination.value.currentPage = 1;
    }
  },
  { deep: true, immediate: true }
);

// 对外暴露提交方法与状态，供父级并排按钮调用
defineExpose({
  submit: handleSubmit,
  hasData: computed(() => tableData.value.length > 0),
  selectedCount: computed(() => checkedRowKeys.value.length)
});
</script>

<script lang="ts">
export { default as Dialog } from './dialog.vue';
</script>

<style>
/* 确保关闭按钮可见，改为全局样式 */
.div__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>
