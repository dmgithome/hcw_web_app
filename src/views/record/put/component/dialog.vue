<template>
  <n-modal
    :show="visible"
    preset="card"
    closable
    style="width: fit-content; width: 80%; height: 80vh"
    @update:show="handleCancel"
  >
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">入库上架详情</h2>
        <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
      </div>
    </template>
    <n-card>
      <div class="text-lg grid grid-cols-2 gap-4">
        <div>
          <strong>入库上架人:</strong>
          {{ rowData.user.name }}
        </div>
        <div>
          <strong>入库上架单号:</strong>
          {{ rowData.orderNo }}
        </div>
        <div>
          <strong>入库上架类型:</strong>
          {{ rowData.orderType === 'hasOrder' ? '有单入库' : '无单入库' }}
        </div>
        <div>
          <strong>入库上架时间:</strong>
          {{ rowData.time }}
        </div>
      </div>
      <n-data-table
        :columns="columns"
        :data="formData.items"
        style="margin-top: 20px"
        :style="{ height: `55vh` }"
        flex-height
      />
      <!-- 删除取消和提交按钮 -->
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { NDataTable } from 'naive-ui';
import { fetchInboundOrReturnOrderDetail, OperationType as RecordType } from '@/service/api/record'; // 导入API和类型
import { createTableHeader } from '@/composables/table-header';

interface FormData {
  items: Array<{
    code: string;
    name: string;
    spec: string;
    manufacturer: string;
    brand: string;
    unit: string;
    rfid: string;
    batch: string;
    number: number;
  }>;
}

const props = defineProps<{
  visible: boolean;
  rowData: Record<string, any>;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: FormData): void;
  (e: 'cancel'): void;
}>();

const formData = ref<FormData>({
  items: []
});

// 定义获取详情数据的函数
// 修改fetchDetailData函数中的API调用参数
const fetchDetailData = async (recordOrderNumber: number) => {
  try {
    const response = await fetchInboundOrReturnOrderDetail({
      ID: recordOrderNumber, // 使用统一的参数名
      type: RecordType.Inbound
    });
    if (response.error) {
      formData.value.items = [];
      return;
    }
    formData.value.items = response.data?.items || [];
  } catch (error) {
    console.error('获取详情失败:', error);
    formData.value.items = [];
  }
};

const columns = [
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
    title: () => createTableHeader('入库上架货柜'),
    key: 'cabinet.name'
  }
];

// 新增：当弹窗从不可见变为可见，并且 rowData 有效时，也触发一次数据加载
watch(
  () => props.visible,
  (isVisible, wasVisible) => {
    // 仅在弹窗从不可见变为可见时触发
    if (isVisible && !wasVisible && props.rowData) {
      const recordId = Number(props.rowData.id);
      fetchDetailData(recordId);
    } else if (!isVisible) {
      // 可选：当弹窗关闭时，清空数据，避免下次打开时闪现旧数据
      formData.value.items = [];
    }
  }
);

const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};

// 移除 handleSubmit 方法，因为不再需要提交按钮
// const handleSubmit = () => {
// 	emit("submit", formData.value);
// 	handleCancel();
// };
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
