<template>
  <div>
    <!-- 越权取用界面 -->
    <div class="table-area">
      <div>
        <!-- 描述 -->
        <label class="mr-2" style="width: 5rem; color: #797979; font-size: 20px !important">
          越权取用数量：{{ tableData.length }}
        </label>
      </div>
      <n-data-table :columns="columns" :data="tableData" />
      <!-- 分页组件 -->
      <TablePaginate
        :total="pagination.totalItems"
        :page-size="pagination.pageSize"
        :current-page="pagination.currentPage"
        @page-change="handlePageChange"
      />
    </div>
    <HandleDialog
      v-model:visible="dialogVisible"
      :row-data="currentRow"
      @submit="handleDialogSubmit"
      @cancel="handleCancel"
    />
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NButton } from 'naive-ui';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchOvertakeList, fetchOvertakeListHandle } from '@/service/api/warning';
import { createTableHeader } from '@/composables/table-header';
import HandleDialog from './component/dialog.vue';

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

// 在现有分页配置下方添加初始化搜索参数
const searchParams = ref({});

// 添加生命周期钩子
onMounted(() => {
  search(); // 组件挂载时自动执行搜索
});

const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
  search();
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('品牌'), key: 'brand' },
  { title: () => createTableHeader('单位'), key: 'unit' },
  { title: () => createTableHeader('唯一码'), key: 'rfid' },
  { title: () => createTableHeader('批号'), key: 'batch' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('操作人'), key: 'user.name' },
  {
    title: () => createTableHeader('处理方式'),
    key: 'handlingMethod',
    render: (row: { handlingMethod: 'negotiateReturn' | 'thisTimeAllowed' }) => {
      const statusMap = {
        negotiateReturn: '协商退回',
        thisTimeAllowed: '本次允许'
      } as const; // 添加类型断言
      return h('span', statusMap[row.handlingMethod]);
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render(row: any) {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: () => handleOpenDialog(row)
        },
        '处理'
      );
    }
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义搜索方法
// 修改接口调用方法
const search = async () => {
  try {
    // 修正为库存预警接口方法
    const response = await fetchOvertakeList({
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      ...searchParams.value
    });

    if (response.data) {
      tableData.value = response.data.items;
      pagination.value.totalItems = response.data.total;
    }
  } catch (error) {
    console.error('获取预警列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 定义处理页的接口类型
interface handleDialogItem {
  rfid: string;
  name: string;
  code: string;
  spec: string;
  id: number;
}

// 定义处理页数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 添加对话框控制逻辑
const dialogVisible = ref(false);
const currentRow = ref<handleDialogItem & Partial<DetailData>>({} as handleDialogItem & Partial<DetailData>);

const handleOpenDialog = (row: handleDialogItem) => {
  currentRow.value = row;
  dialogVisible.value = true;
};

// 修改处理提交方法
// 这个方法接收来自子组件dialog.vue的submit事件数据
// 参数formData包含: { id: number, handlingMethod: string }
const handleDialogSubmit = async (formData: { id: number; handlingMethod: string }) => {
  try {
    // 调用后端API接口，将处理方式更新到数据库
    // fetchOvertakeListHandle是处理越权取用记录的API方法
    const response = await fetchOvertakeListHandle({
      id: formData.id, // 记录的唯一标识
      handlingMethod: formData.handlingMethod // 处理方式(negotiateReturn/thisTimeAllowed)
    });

    // 检查API调用是否成功
    // 注意：这里应该检查response.error而不是response.status
    // 因为adapter函数返回的是 { error: null|Error, data: any } 格式
    if (!response.error) {
      window.$message?.success('处理成功');
      search(); // 重新加载表格数据，显示最新的处理状态
    }
  } catch (error) {
    // 捕获异常错误（网络错误等）
    const err = error as { status?: number; message?: string };
    window.$message?.error(err.message || `请求失败 (${err.status || '无状态码'})`);
  }
};

// 取消
const handleCancel = () => {
  dialogVisible.value = false;
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}

.table-area {
  margin-top: 20px;
}
</style>
