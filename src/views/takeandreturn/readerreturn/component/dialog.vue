<template>
  <div style="width: 99%; margin: 0 auto">
    <n-data-table :columns="createColumns()" :row-key="row => String(row.id)" :data="paginatedData">
      <template #empty>
        <div class="py-10 text-center text-gray-400">暂无可提交项，请先扫码或通过 RFID 读码添加</div>
      </template>
    </n-data-table>
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, h, onMounted, onUnmounted, nextTick, computed } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import { useMessage, NButton } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import { request } from '@/service/request';
import { useAuthStore, useDeviceStore, useSystemStore } from '~/src/store';
import { createTakeAndReturnLogApi, getConsumeOrReturnConsumablesByBarcodeApi } from '~/src/service';

const message = useMessage();
const authStore = useAuthStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();

const showOpenOrder = ref(false);
// 定时器类型定义
const timer = ref<ReturnType<typeof setTimeout> | null>(null);
// 退库原因选项
const reasonOptions = ref([
  { label: '近效期', value: 'nearExpiry' },
  { label: '已过期', value: 'expired' },
  { label: '其他', value: 'other' }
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
const showScannerInput = computed(() => true);
const searchBarcode = ref('');
const inputRef = ref<HTMLInputElement>();
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const scannedBarcodes = ref<string[]>([]);
const loading = ref(false);
// 定义查询参数
const searchParams = ref({
  // 修改为新的查询参数
  returnPerson: authStore.userInfo.userName,
  returnNumber: '',
  reason: 'nearExpiry'
});

// 位置字典：用于将 current_location_id 映射为名称
const locMap = ref<Record<string, string>>({});
const locationName = (id?: string | number) => {
  const key = id != null ? String(id) : '';
  return (key && locMap.value[key]) || (key ? `#${key}` : '-');
};

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  // 防止回车触发聚焦按钮的默认 click 行为，隔离扫码回车
  if (e.key === 'Enter') {
    e.preventDefault();
    e.stopPropagation();
  }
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

// 页面常驻扫码：组件挂载即监听键盘输入，卸载时移除
onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown);
});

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

  // 取消基于条码的本地重复校验，改为以表格中的 rfid 去重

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

      // 处理正常的归还数据：允许 taken（取用未归还）和 usedReturn（消耗退回）
      const returnableList = [...((takenList as any[]) || []), ...((usedReturnList as any[]) || [])];
      if (returnableList.length > 0) {
        const newItems = returnableList
          .map((item: any) => ({
            ...item,
            cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜',
            number: 1, // 设置退库数量默认值为1
            returnQuantity: 1
          }))
          .filter(newItem => !tableData.value.some(existingItem => existingItem.rfid === newItem.rfid));

        if (newItems.length > 0) {
          tableData.value.unshift(...newItems);
          // 无勾选模式：列表中的即为待提交项
          pagination.value.totalItems = tableData.value.length;
          pagination.value.currentPage = 1;
          message.success(`成功添加 ${newItems.length} 个耗材`);
          emit('has-data-change', tableData.value.length > 0);
        } else {
          message.warning('该耗材已存在，无需重复添加！');
        }
      }
      // 处理异常数据提醒
      if (Array.isArray(notInStockList) && notInStockList.length > 0) {
        message.warning(`发现 ${notInStockList.length} 个未入库记录，不能归还`);
      }
      if (Array.isArray(inStockList) && inStockList.length > 0) {
        message.warning(`发现 ${inStockList.length} 个已在耗材屋的耗材，无需归还`);
      }
      if (Array.isArray(consumedList) && consumedList.length > 0) {
        message.warning(`发现 ${consumedList.length} 个已消耗耗材，不能归还`);
      }

      // 如果没有任何有效数据
      if (
        returnableList.length === 0 &&
        (!notInStockList || notInStockList.length === 0) &&
        (!inStockList || inStockList.length === 0) &&
        (!consumedList || consumedList.length === 0)
      ) {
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
    from_location_id?: string;
    from_location_name?: string;
    current_location_id?: string | number;
    current_location_name?: string;
    cabinetName?: string;
    expiryStatus?: string;
  }[];
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'cancel'): void;
  (e: 'confirm'): void; // 新增事件
  (e: 'has-data-change', value: boolean): void; // 子向父同步是否有数据
  (e: 'row-removed', row: { id: number; rfid: string }): void;
}>();

// 取消复选逻辑：不再需要选中行状态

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
  /** 来源地点ID（最近一次取用时的来源仓库） */
  from_location_id?: string;
  /** 来源地点名称 */
  from_location_name?: string;
  /** 当前库存所在地点ID（用于并发校验） */
  current_location_id?: string | number;
  current_location_name?: string;
};

const removeRow = (row: ConsumablesItem) => {
  tableData.value = tableData.value.filter(item => !(item.id === row.id && item.rfid === row.rfid));
  pagination.value.totalItems = tableData.value.length;
  if ((pagination.value.currentPage - 1) * pagination.value.pageSize >= pagination.value.totalItems) {
    pagination.value.currentPage = Math.max(
      1,
      Math.ceil(Math.max(1, pagination.value.totalItems) / pagination.value.pageSize)
    );
  }
  emit('has-data-change', tableData.value.length > 0);
  emit('row-removed', { id: row.id, rfid: row.rfid });
};

const createColumns = (): DataTableColumns<ConsumablesItem> => {
  return [
    { title: () => createTableHeader('耗材名称'), key: 'name' },
    { title: () => createTableHeader('耗材子编码'), key: 'code' },
    { title: () => createTableHeader('规格型号'), key: 'spec' },
    { title: () => createTableHeader('批号'), key: 'batch' },
    { title: () => createTableHeader('品牌'), key: 'brand' },
    { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
    { title: () => createTableHeader('货柜名称'), key: 'cabinetName' },
    {
      title: () => createTableHeader('来源仓库'),
      key: 'from_location_name',
      render: row => row.from_location_name || '-'
    },
    {
      title: () => createTableHeader('当前所在地点'),
      key: 'current_location_name',
      render: row => row.current_location_name || locationName(row.current_location_id)
    },
    { title: () => createTableHeader('归还数量'), key: 'number' },
    { title: () => createTableHeader('唯一码'), key: 'rfid' },
    {
      title: () => createTableHeader('操作'),
      key: 'actions',
      width: 90,
      render: (row: ConsumablesItem) =>
        h(
          NButton,
          { tertiary: true, size: 'small', type: 'error', onClick: () => removeRow(row) },
          { default: () => '移除' }
        )
    }
  ];
};

// 数据初始化逻辑调整
onMounted(async () => {
  // 确保系统设置已加载
  if (!systemStore.systemSettings) {
    await systemStore.initSystemSettings();
  }
  if (showScannerInput.value) {
    nextTick(() => {
      initInputReadonly();
    });
  }

  // 加载位置字典，用于根据 current_location_id 映射地点名称
  try {
    const locRes = await request.get<{ items: { id: string | number; name: string }[] }>('/api/locations/list');
    const items = (locRes?.data?.items || []) as { id: string | number; name: string }[];
    locMap.value = items.reduce(
      (acc, it) => {
        acc[String(it.id)] = it.name;
        return acc;
      },
      {} as Record<string, string>
    );
  } catch (e) {
    console.warn('加载地点字典失败：', e);
  }

  // 根据模式初始化数据
  if (showScannerInput.value) {
    // 扫码模式：清空表格数据，等待用户扫码
    tableData.value = [];
    scannedBarcodes.value = [];
    searchBarcode.value = '';
    // 仅在 window 上注册一次键盘监听，避免重复绑定导致字符翻倍
  }
  if (props.rowData[0]?.expiryStatus) {
    searchParams.value.reason = props.rowData[0]?.expiryStatus;
  }

  tableData.value = props.rowData
    .filter((item, index, self) => index === self.findIndex(t => t.id === item.id && t.rfid === item.rfid))
    .map(item => ({
      ...item,
      cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜'
    }));
  // 取消复选逻辑：列表中的即为待提交项

  // 添加分页初始化
  pagination.value.totalItems = tableData.value.length;
  pagination.value.currentPage = 1;
  emit('has-data-change', tableData.value.length > 0);
});

// 无复选：取消行选择相关逻辑
// 添加模拟数据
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
    cabinetName: string; // 新增缺失的cabinetName属性
  }[]
>([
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
  return tableData.value.slice(start, end);
});

// 处理分页变化（添加数据长度更新）
const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  // 增加去重逻辑
  pagination.value.totalItems = [...new Set(tableData.value)].length;
};

onUnmounted(() => {
  // 组件卸载时已经在上方统一从 window 解除监听
});

// 获取当前用户信息
const userID = Number(authStore.userInfo?.userId);

// 获取当前设备信息
const mainCabinet = deviceStore.getMainCabinet;
const cabinetID = Number(mainCabinet?.id || 0);

// 定义提交归还记录方法（按柜分组提交）
const handleSubmit = async (): Promise<boolean> => {
  try {
    loading.value = true;
    const selected = tableData.value;
    if (selected.length === 0) {
      message.warning('请选择要提交的耗材');
      return false;
    }

    // 按柜分组
    const groups: Record<number, typeof selected> = {} as any;
    selected.forEach(item => {
      const cid = Number(item.cabinetID || 0);
      if (!groups[cid]) groups[cid] = [] as any;
      (groups[cid] as any[]).push(item);
    });

    for (const cidStr of Object.keys(groups)) {
      const cid = Number(cidStr);
      const items = groups[cid];
      const returnList = items.map(item => ({
        id: item.id,
        rfid: item.rfid,
        batch: (item as any).batch,
        expiryDate: (item as any).expiryDate,
        productionDate: (item as any).productionDate,
        code: item.code,
        name: item.name,
        spec: item.spec,
        manufacturer: item.manufacturer,
        brand: (item as any).brand,
        unit: (item as any).unit,
        number: item.number,
        // 并发校验：提交时携带客户端看到的当前库存位置
        expected_current_location_id:
          item.current_location_id != null && item.current_location_id !== ''
            ? String(item.current_location_id)
            : undefined
      }));

      const earliest =
        items
          .map(i => (i as any).addedAt as string | undefined)
          .filter(Boolean)
          .sort()[0] || dayjs().format('YYYY-MM-DD HH:mm:ss');

      const { error } = await createTakeAndReturnLogApi({
        cabinetID: cid,
        userID,
        openDoorTime: earliest,
        closeDoorTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        takeList: [],
        returnList
      });
      if (error) {
        if (String(error.code) === '409' && (error as any)?.data?.rfids?.length) {
          const rfids: string[] = (error as any).data.rfids;
          try {
            await navigator?.clipboard?.writeText?.(rfids.join('\n'));
          } catch (_) {}
          message.error(`${error.msg || '位置不一致'}（已复制冲突RFID）`);
        } else {
          message.error(`提交柜体(${cid})失败：${error.msg || ''}`);
        }
        return false;
      }
    }

    message.success('创建归还记录成功');
    tableData.value = [];
    emit('update:visible', false);
    emit('confirm');
    return true;
  } catch (error) {
    message.error('退库单提交失败');
    console.error('API Error:', error);
    return false;
  } finally {
    loading.value = false;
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
      // 无复选：无需同步选中行

      // 初始化表单数据
      searchParams.value = {
        returnPerson: authStore.userInfo.userName,
        returnNumber: `TK${dayjs().format('YYYYMMDDHHmmss')}`,
        reason: ''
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
  selectedCount: computed(() => tableData.value.length)
});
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
