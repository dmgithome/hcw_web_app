<template>
  <!-- 修改 style 属性来增大弹窗尺寸 -->
  <n-modal :show="visible" preset="card" closable style="width: 80%; max-width: 1200px" @update:show="handleCancel">
    <template #header>
      <div class="flex justify-between items-center w-full">
        <!-- 调整为 flex 布局，让标题和提示文字在一行 -->
        <div class="flex items-center">
          <h2 class="text-xl font-bold">校正库存</h2>
          <!-- 减小字体大小 -->
          <p style="font-size: 0.8em; color: #666; margin-left: 10px">库存数量(账面库存)少于实盘数量</p>
        </div>
        <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
      </div>
    </template>
    <n-card>
      <!-- 添加当前状态信息 -->
      <div>
        <!-- 修改字体大小 -->
        <p style="text-align: center; font-weight: bold; font-size: 1.2em">
          耗材{{ props.rowData.name }}耗材XXX不受当前智能柜管理，该耗材一码追溯记录如下：
        </p>
        <p>当前状态：{{ props.rowData.checkStatus || '未知' }}</p>
        <n-descriptions :column="4" class="mb-2">
          <n-descriptions-item label="耗材子编码">{{ props.rowData.code || '无' }}</n-descriptions-item>
          <n-descriptions-item label="耗材名称">{{ props.rowData.name || '无' }}</n-descriptions-item>
          <n-descriptions-item label="规格型号">{{ props.rowData.spec || '无' }}</n-descriptions-item>
          <n-descriptions-item label="生产厂家">{{ props.rowData.manufacturer || '无' }}</n-descriptions-item>
          <n-descriptions-item label="品牌">{{ props.rowData.brand || '无' }}</n-descriptions-item>
          <n-descriptions-item label="单位">{{ props.rowData.unit || '无' }}</n-descriptions-item>
          <n-descriptions-item label="唯一码">{{ props.rowData.rfid || '无' }}</n-descriptions-item>
          <n-descriptions-item label="批号">{{ props.rowData.batch || '无' }}</n-descriptions-item>
        </n-descriptions>
      </div>
      <n-data-table
        :columns="createColumns()"
        :row-key="row => row.id"
        :data="tableData"
        :virtual-scroll="true"
        :max-height="'70vh'"
        @update:checked-row-keys="handleCheck"
      />
      <!-- 修改此处，添加 flex 布局 -->

      <div class="mt-4 flex items-center">
        <span class="mr-2">校正方式：</span>
        <n-select
          v-model:value="searchParams.method"
          :options="methodOptions"
          placeholder="请选择校正方式"
          style="width: 170px"
        />
      </div>
      <!-- 添加校正说明及文本框 -->
      <div class="mt-4">
        <span class="mr-2">校正说明：</span>
        <n-input v-model:value="correctionDescription" type="textarea" placeholder="请输入校正说明" />
      </div>
    </n-card>
    <!-- 将按钮移到弹窗右下角 -->
    <div class="flex justify-end mt-4 space-x-4 pr-4 pb-4">
      <n-button @click="handleCancel">取消</n-button>
      <!-- 修改按钮文本为确定 -->
      <n-button type="primary" @click="handleSubmit">确定</n-button>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import { NButton, useMessage } from 'naive-ui';
import dayjs from 'dayjs';
import type { ManagementInventory } from '@/typings/stock.d';
import { fetchSearchByrfidList, handleInventoryApi } from '@/service/api';
import { createTableHeader } from '@/composables/table-header';
import { useAuthStore, useDeviceStore } from '~/src/store';
import { speakText } from '~/src/utils';
const message = useMessage();
const authStore = useAuthStore();
const deviceStore = useDeviceStore();

const props = defineProps<{
  visible: boolean;
  cabinetName: string;
  rowData: ManagementInventory.DetailDatum; // 使用明确类型
}>();
// 更新表格项类型
type ConsumablesItem = {
  cabinetName: string;
  date: string;
  orderNo: string;
  type: 'take' | 'return' | 'inbound' | 'outbound' | 'pending';
  userName: string;
};

// 修改模拟数据，添加 status 字段
const tableData = ref<
  {
    date: 'string';
    userName: 'string';
    type: 'take';
    cabinetName: 'string';
    orderNo: 'string';
  }[]
>([]);
// 添加接口调用
const loading = ref(false);

// 监听弹窗打开事件
watch(
  () => props.visible,
  async newVal => {
    if (newVal && props.rowData?.rfid) {
      loading.value = true;
      try {
        const { data } = await fetchSearchByrfidList({ rfid: props.rowData.rfid });
        tableData.value = data!.items || [];
      } finally {
        loading.value = false;
      }
    }
  }
);

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: { method: string; rfid: string }): void;
  (e: 'cancel'): void;
  (e: 'confirm', selected: ConsumablesItem[]): void; // 新增事件
}>();

// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

// 校正方式
const methodOptions = ref([
  { label: '取走耗材', value: 'disappear' },
  { label: '修正库存记录', value: 'modify' }
  // 可根据实际情况添加更多选项
]);

// 定义 searchParams
// 确保searchParams.method默认值为methodOptions的第一项
const searchParams = ref({
  method: methodOptions.value[0].value
});

// 重新定义表格列
const createColumns = (): DataTableColumns<ConsumablesItem> => {
  const baseColumns = [
    {
      title: () => createTableHeader('序号'),
      key: 'index',
      render: (row: ConsumablesItem | undefined, index: number) => index + 1
    },
    { title: () => createTableHeader('操作时间'), key: 'date' },
    { title: () => createTableHeader('操作人'), key: 'userName' },
    {
      title: () => createTableHeader('操作类型'),
      key: 'type',
      render: (row: ConsumablesItem) => {
        const typeMap = {
          take: '取用',
          return: '归还',
          inbound: '入库',
          outbound: '出库',
          pending: '待上架入库'
        };
        return h('span', typeMap[row.type] || '未知操作');
      }
    },
    { title: () => createTableHeader('操作货柜'), key: 'cabinetName' },
    { title: () => createTableHeader('操作记录单据编号'), key: 'orderNo' }
  ];
  return baseColumns;
};

const handleCheck = (keys: (string | number)[]) => {
  checkedRowKeys.value = keys as string[];
};

const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};

const correctionDescription = ref('');

// 可以在 handleSubmit 方法中使用这些数据
const handleSubmit = async () => {
  // if (searchParams.value.method === "disappear") {
  //   speakText("请取走该耗材");
  //   emit('submit', {
  //     method: searchParams.value.method,
  //     rfid: props.rowData.rfid,
  //   });
  //   emit('update:visible', false);
  //   checkedRowKeys.value = []; // 清空选中
  //   return;
  // }
  const cabinetID = deviceStore.getDeviceByName(props.cabinetName);
  if (!cabinetID) {
    message.error('未找到对应的货柜信息');
    return;
  }

  const { error } = await handleInventoryApi({
    userID: Number(authStore.userInfo.userId),
    timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    rfid: props.rowData.rfid,
    type: searchParams.value.method,
    remark: correctionDescription.value,
    cabinetID,
    inventoryTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    errorType: 'overData'
  });

  if (error) {
    return;
  }

  message.success('状态修改成功');
  emit('submit', {
    method: searchParams.value.method,
    rfid: props.rowData.rfid
  });
  emit('update:visible', false);
  checkedRowKeys.value = []; // 清空选中
};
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
