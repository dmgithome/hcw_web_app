<template>
    <div class="system-setting p-6" style="border:1px solid #eee">
        <!-- 标题部分 -->
        <n-card>
            <div class="flex items-center">
                <n-icon class="mr-1" size="23">
                    <Settings />
                </n-icon>
                <h1 class="text-xl font-semibold">接口管理</h1>
            </div>
        </n-card>
        <!-- 设置表单 -->
        <n-card>
            <n-data-table :columns="createColumns()" :row-key="row => row.id"  :data="tableData" @update:checked-row-keys="handleCheck" />
        </n-card>
        <!-- 添加分页组件 -->
        <TablePaginate
            :total="pagination.totalItems"
            :page-size="pagination.pageSize"
            :current-page="pagination.currentPage"
            @page-change="handlePageChange"
        />
    </div>
</template>

<script setup lang="ts">
import { ref, watch, h } from "vue";
import {
    NIcon,
    NForm,
    NFormItem,
    NInputNumber,
    NSwitch,
    NTimePicker,
    NButton,
    NText,
    NInput,
    NDataTable
} from 'naive-ui'
import { Settings } from '@vicons/ionicons5'
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import type { DataTableColumns } from 'naive-ui'

interface FormData {
    logoutTimeout: number;
    inventoryRounds: number;
    reportInterval: number;
    enableMessage: boolean;
    enableReboot: boolean;
    rebootTime: string;
}

const formData = ref<FormData>({
    logoutTimeout: 900,    // 默认15分钟
    inventoryRounds: 3,
    reportInterval: 30,
    enableMessage: true,
    enableReboot: false,
    rebootTime: '03:00'
})

const handleSave = () => {
    console.log('保存系统设置:', formData.value)
    // 这里可以添加保存到服务器的逻辑
}

// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

// 定义新的表格项类型
interface InterfaceItem {
  id: number;
  interfaceType: string; // 接口类型
  chineseName: string; // 接口中文名称
  interfaceName: string; // 接口名
  value: string; // 值
  executionStatus: string; // 接口执行状态
}

// 表格列定义
const createColumns = (): DataTableColumns<InterfaceItem> => {
  const baseColumns = [
    { 
      title: '序号', 
      key: 'index',
      render: (_: any, index: number) => index + 1 
    },
    { title: '接口类型', key: 'interfaceType' },
    { title: '接口中文名称', key: 'chineseName' },
    { title: '接口名', key: 'interfaceName' },
    { title: '值', key: 'value' },
    { 
      title: '接口执行状态', 
      key: 'executionStatus',
      render: (row: InterfaceItem) => {
        if (row.executionStatus === '停用') {
          return h('span', { style: 'color: red;' }, row.executionStatus);
        }
        return row.executionStatus;
      }
    },
    { 
      title: '操作', 
      key: 'action',
      render: (row: InterfaceItem) => {
        const buttonType = row.executionStatus === '启用' ? 'info' : 'error';
        const buttonText = row.executionStatus === '启用' ? '停用' : '启用';
        console.log('Rendering button with type:', buttonType, 'and text:', buttonText);
// 由于错误信息通常与组件类型不匹配有关，这里尝试通过类型断言解决
return h(NButton as any, {
          type: buttonType,
          onClick: () => {
            // 这里可以添加点击按钮后的逻辑
            console.log(`点击了 ${buttonText} 按钮，接口 ID: ${row.id}`);
          }
        }, { default: () => buttonText });
      }
    }
  ];
  return baseColumns;
};

// 修改模拟数据
const tableData = ref<InterfaceItem[]>([
  {
    id: 1,
    interfaceType: '类型1',
    chineseName: '示例接口1',
    interfaceName: 'exampleInterface1',
    value: '值1',
    executionStatus: '启用'
  },
  {
    id: 2,
    interfaceType: '类型2',
    chineseName: '示例接口2',
    interfaceName: 'exampleInterface2',
    value: '值2',
    executionStatus: '停用'
  },
  // 新增三条模拟数据
  {
    id: 3,
    interfaceType: '类型3',
    chineseName: '示例接口3',
    interfaceName: 'exampleInterface3',
    value: '值3',
    executionStatus: '启用'
  },
  {
    id: 4,
    interfaceType: '类型4',
    chineseName: '示例接口4',
    interfaceName: 'exampleInterface4',
    value: '值4',
    executionStatus: '启用'
  },
  {
    id: 5,
    interfaceType: '类型5',
    chineseName: '示例接口5',
    interfaceName: 'exampleInterface5',
    value: '值5',
    executionStatus: '停用'
  }
]);

// 处理选中行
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

</script>

<style scoped>
.system-setting {
    @apply bg-gray-50 min-h-screen;
}

.n-form-item {
    @apply mb-6;
}
</style>