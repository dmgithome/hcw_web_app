<template>
  <n-modal :show="visible" @update:show="handleCancel" preset="card" closable style="width: fit-content;">
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">退库耗材</h2>
      </div>
    </template>
    <n-card>
      <div class="grid grid-cols-3 gap-4 mb-4">
        <div class="flex items-center">
          <span class="mr-6">退库人:</span>
          <n-input v-model:value="searchParams.returnPerson" placeholder="退库人" style="width: 120px;" disabled />
        </div>
        <div class="flex items-center">
          <span class="mr-4">退库单号:</span>
          <n-input v-model:value="searchParams.returnNumber" placeholder="自动生成" style="width: 120px;" disabled />
        </div>
        <div class="flex items-center">
          <span class="mr-4">退库原因:</span>
          <n-select v-model:value="searchParams.reason" :options="reasonOptions" placeholder="请选择"
            style="width: 150px;" />
        </div>
      </div>
      <n-data-table :columns="createColumns()" :row-key="row => row.id" :data="tableData"
        @update:checked-row-keys="handleCheck" />
    </n-card>
    <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
      :current-page="pagination.currentPage" @page-change="handlePageChange" />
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

// 退库原因选项
const reasonOptions = ref([
  { label: "近效期", value: "nearExpiry" },
  { label: "已过期", value: "expired" },
  { label: "其他", value: "other" }
]);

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
  reason: 'nearExpiry'
});


const props = defineProps<{
  visible: boolean;
  rowData: {
    id: number, rfid: string, number: number, cabinetID: number, name: string, code: string, brand: string, spec: string, manufacture: string, cabinetName?: string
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
      reason: '',
    };
    console.log('自动生成的退库单号:', searchParams.value.returnNumber); // 添加这行
  }
}, { deep: true })


const emit = defineEmits<{
  (e: "update:visible", value: boolean): void;
  (e: "submit", payload: FormData): void;
  (e: "cancel"): void;
  (e: "confirm"): void; // 新增事件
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
const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};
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
        return {
          id: item?.id,
          rfid: item?.rfid,
          number: String(item?.number), // 转换为字符串类型
          cabinetID: item?.cabinetID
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
