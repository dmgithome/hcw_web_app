<template>
  <n-modal
    :show="visible"
    preset="card"
    closable
    style="width: 80%; height: 80vh; margin: 0 auto"
    @update:show="value => emit('update:visible', value)"
  >
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">取用归还确认记录详情</h2>
        <!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
      </div>
    </template>
    <n-card>
      <div class="text-lg grid grid-cols-2 gap-4">
        <div>
          <strong>确认人:</strong>
          {{ rowData.user.name }}
        </div>
        <div>
          <strong>确认类型:</strong>
          {{ getConfirmStatus(rowData.confirmType) }}
        </div>
        <div>
          <strong>确认时间:</strong>
          {{ rowData.confirmDate }}
        </div>
      </div>
      <n-data-table
        :columns="columns"
        :data="formData.items"
        style="margin-top: 20px"
        :style="{ height: `50vh` }"
        flex-height
      />
      <!-- 删除取消和提交按钮 -->
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h } from 'vue';
import { NDataTable } from 'naive-ui';
import { fetchTakeOrReturnConfirmDetail } from '@/service/api/record'; // 导入API和类型
import { createTableHeader } from '@/composables/table-header';
interface FormData {
  // 参考api.d.ts的"根据取用归还确认记录ID获取详情查询响应"
  items: Array<{
    id: number;
    brand: string;
    code: string;
    rfid: string;
    batch: string;
    number: number;
    operationType: string;
    operationDate: string;
    manufacturer: string;
    name: string;
    spec: string;
    unit: string;
    user: {
      name: string;
    };
  }>;
}

const props = defineProps<{
  visible: boolean;
  rowData: Record<string, any>;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: FormData): void;
}>();

const formData = ref<FormData>({
  items: []
});

// 定义获取详情数据的函数
const fetchDetailData = async (recordOrderNumber: number) => {
  try {
    const response = await fetchTakeOrReturnConfirmDetail({
      id: recordOrderNumber // 使用统一的参数名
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
    title: () => createTableHeader('操作人'),
    key: 'user.name'
  },
  {
    title: () => createTableHeader('操作类型'),
    key: 'operationType',
    // 自定义渲染函数，将操作类型代码转换为中文显示
    render: (row: { operationType: 'take' | 'return' }) => {
      const typeMap = {
        take: '取用', // 取用操作类型
        return: '归还' // 归还操作类型
      } as const; // 添加类型断言确保类型安全
      return h('span', typeMap[row.operationType]); // 返回对应的中文显示
    }
  },
  {
    title: () => createTableHeader('操作时间'),
    key: 'operationDate'
  }
];

// 新增：当弹窗从不可见变为可见，并且 rowData 有效时，也触发一次数据加载
watch(
  () => props.visible,
  (isVisible, wasVisible) => {
    // 仅在弹窗从不可见变为可见时触发
    if (isVisible && !wasVisible && props.rowData) {
      const recordId = Number(props.rowData.id);
      fetchDetailData(recordId); // 调用真实API获取详情数据
    } else if (!isVisible) {
      // 可选：当弹窗关闭时，清空数据，避免下次打开时闪现旧数据
      formData.value.items = [];
    }
  }
);

// 删除了handleCancel函数，现在直接通过n-modal的@update:show事件处理关闭逻辑

// 移除了重新申领按钮和相关函数，现在是纯展示组件

const statusMap = {
  true: '有异议',
  false: '确认无误'
} as const;

const getConfirmStatus = (confirmType: string) => {
  return statusMap[confirmType as keyof typeof statusMap];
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
