<template>
  <n-modal :show="visible" @update:show="handleCancel" preset="card" closable style="width: fit-content;">
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">基础信息</h2>
        <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
      </div>
    </template>
    <n-card>
      <!-- 修改为 flex 布局 -->
      <div class="grid grid-cols-3 gap-4 mb-4">
        <div class="flex items-center">
          <span class="mr-6">退库人:</span>
          <n-input v-model:value="searchParams.returnPerson" placeholder="退库人" style="width: 120px;" />
        </div>
        <div class="flex items-center">
          <span class="mr-4">退库单号:</span>
          <n-input v-model:value="searchParams.returnNumber" placeholder="退库单号" style="width: 120px;" />
        </div>
        <div class="flex items-center">
          <span class="mr-4">退库时间:</span>
          <n-input v-model:value="searchParams.returnTime" placeholder="退库时间" style="width: 120px;" />
        </div>
      </div>
      <!-- 将查询和重置按钮移动到表格上方并右对齐 -->
      <div class="flex justify-end mb-4">
        <n-button @click="handleReset">重置</n-button>
        <n-button type="primary" style="margin-left: 10px" @click="handleSearch">查询</n-button>
      </div>
      <n-data-table :columns="createColumns()" :row-key="row => row.id" :data="tableData"
        @update:checked-row-keys="handleCheck" />
    </n-card>
    <!-- 添加分页组件 -->
    <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
      :current-page="pagination.currentPage" @page-change="handlePageChange" />
    <!-- 将按钮移到弹窗右下角 -->
    <div class="flex justify-end mt-4 space-x-4 pr-4 pb-4">
      <n-button @click="handleCancel">取消</n-button>
      <n-button type="primary" @click="handleSubmit">提交退库单</n-button>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h } from "vue";
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { DataTableColumns, useMessage } from 'naive-ui'
import { useAuthStore, useDeviceStore } from "~/src/store";
import { createReturnOrderApi } from "~/src/service";
import dayjs from "dayjs";

const message = useMessage()
const authStore = useAuthStore()
const deviceStore = useDeviceStore()

interface FormData {
  user: string;
  type: string;
  applicationNumber: string;
  applicationResults: string;
  listTime: string;
  items: Array<{
    subCode: string;
    name: string;
    spec: string;
    manufacturer: string;
    brand: string;
    unit: string;
    uniqueCode: string;
    batchNumber: string;
    quantity: number;
  }>;
}
// 定义查询参数
const searchParams = ref({// 修改为新的查询参数
  returnPerson: authStore.userInfo.userName,
  returnNumber: '',
  returnTime: dayjs().format('YYYY-MM-DD HH:mm:ss'), // 使用dayjs初始化当前时间
  returnReason: ""
});


const props = defineProps<{
  visible: boolean;
  rowData: {
    id: number, rfid: string, number: number, cabinetID: number, name: string, code: string, brand: string, spec: string, manufacture: string, cabinetName: string
  }[]
}>();

watch(() => props.rowData, (newVal) => {
  if (newVal) {
    // 初始化表格数据
    tableData.value = props.rowData.map(item => ({
      ...item,
      cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜',
      returnQuantity: item.number
    }));

    // 初始化表单数据
    searchParams.value = {
      returnPerson: authStore.userInfo.userName,
      returnNumber: `TK${dayjs().format('YYYYMMDDHHmmss')}`,
      returnTime: dayjs().format('YYYY-MM-DD HH:mm:ss')
    };
  }
}, { deep: true })


const emit = defineEmits<{
  (e: "update:visible", value: boolean): void;
  (e: "submit", payload: FormData): void;
  (e: "cancel"): void;
  (e: "confirm", selected: ConsumablesItem[]): void; // 新增事件
}>();

const formData = ref<FormData>({
  user: '',
  applicationNumber: '',
  applicationResults: '',
  type: '',
  listTime: '',
  items: []
});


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
    { title: '生产厂家', key: 'manufacture' },
    { title: '货柜名称', key: 'cabinetName' },
    { title: '退库数量', key: 'number' },
    { title: '唯一码', key: 'rfid' },
    { title: '货柜ID', key: 'cabinetID', render: (row) => h('span', row.cabinetID) }
  ];
};

// 数据初始化逻辑调整
watch(() => props.visible, (newVal) => {
  if (newVal) {
    tableData.value = props.rowData.map(item => ({
      ...item,
      cabinetName: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜'
    }));
  }
});


const handleCheck = (keys: (string | number)[]) => {
  checkedRowKeys.value = keys as string[];
};


// 定义查询方法
const handleSearch = () => {
  console.log('执行查询操作，查询参数：', searchParams.value);
  // 这里可以添加实际的查询逻辑
};

// 定义重置方法
const handleReset = () => {
  searchParams.value = {
    returnPerson: "",
    returnNumber: "", //退库单号
    returnTime: "",
    returnReason: ""
  };
  console.log('执行重置操作');
  // 这里可以添加实际的重置逻辑
};
// 分页配置
const pagination = ref({
  totalItems: 100,
  pageSize: paginateSize,
  currentPage: 1
});

// 处理分页变化
const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
};


// 添加模拟数据
const tableData = ref([

  // 可以根据需要添加更多模拟数据
]);
const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};
// 定义提交申领单方法
const handleSubmit = async () => {
  try {
    if (checkedRowKeys.value.length === 0) {
      message.error('请选择要退库的耗材');
      return;
    }

    const params = {
      userID: authStore.userInfo?.userId,
      type: "noOrder",
      reason: searchParams.value.returnReason || '常规退库',
      list: checkedRowKeys.value.map(id => {
        const item = tableData.value.find(i => i.id === id);
        return {
          id: item.id,
          rfid: item.rfid,
          number: String(item.number), // 转换为字符串类型
          cabinetID: item.cabinetID
        }
      })
    };

    const { data } = await createReturnOrderApi(params);
    if (data) {
      message.success("退库单提交成功");
      // 清空数据和关闭弹窗
      tableData.value = [];
      checkedRowKeys.value = [];
      searchParams.value = {
        returnPerson: authStore.userInfo.userName,
        returnNumber: `TK${dayjs().format('YYYYMMDDHHmmss')}`,
        returnTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        returnReason: ""
      };
      emit('update:visible', false);
    }
  } catch (error) {
    message.error('退库单提交失败');
    console.error('API Error:', error);
  }
};
emit('submit', formData.value);
emit('update:visible', false);
checkedRowKeys.value = []; // 清空选中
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
