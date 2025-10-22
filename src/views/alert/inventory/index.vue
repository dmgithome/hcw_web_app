<template>
  <div>
    <!-- 库存预警界面 -->
    <div class="table-area">
      <div style="margin-bottom: 1rem; display: flex; width: 100%; justify-content: space-between">
        <!-- 描述 -->
        <label class="mr-2" style="width: 5rem; color: #797979; display: block; width: 30%; font-size: 20px !important">
          当前耗材库存不足: {{ tableData.length }} 种,耗材已申领: {{ appliedCount }} 种,未申领: {{ unappliedCount }} 种
        </label>
        <a
          href="javascript:void(0)"
          class="text-link"
          style="
            margin-left: 10px;
            color: #2080f0;
            text-decoration: underline;
            --n-color-hover: #4098fc;
            --n-text-color-hover: #4098fc;
            font-size: 18px;
          "
          @click="jumpApplicationRecord"
        >
          申领记录
        </a>
      </div>
      <div>
        <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
        <!-- 分页组件 -->
        <TablePaginate
          :total="pagination.totalItems"
          :page-size="pagination.pageSize"
          :current-page="pagination.currentPage"
          @page-change="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NButton } from 'naive-ui';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchInventoryWarningList } from '@/service/api/warning';
import { createTableHeader } from '@/composables/table-header';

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

// 已申领耗材数
const appliedCount = ref<number>(0);
// 未申领耗材数
const unappliedCount = ref<number>(0);

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search();
};
const statusMap = ref<{
  [key: string]: {
    text: string;
    color: string;
  };
}>({
  applied: { text: '缺货已申领', color: '#67C23A' },
  unapplied: { text: '缺货未申领', color: '#F56C6C' },
  normal: { text: '库存正常', color: '#67C23A' }
});

// 更新表格列定义
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('品牌'), key: 'brand' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('库存数量'), key: 'number' }, // 修改为使用number字段
  { title: () => createTableHeader('库存预警值'), key: 'safeStockQuantity' },
  {
    title: () => createTableHeader('预警状态'),
    key: 'status',
    render(row: { status: string }) {
      return h('span', { style: { color: statusMap.value[row.status].color } }, statusMap.value[row.status].text);
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render(row: any) {
      return row.status === 'unapplied'
        ? h(
            NButton,
            {
              type: 'primary',
              onClick: () => handleApplyStock(row)
            },
            '申领'
          )
        : null;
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
    const response = await fetchInventoryWarningList({
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      ...searchParams.value
    });

    if (response.data) {
      tableData.value = response.data.items;
      pagination.value.totalItems = response.data.total;
      // 更新为接口返回的统计字段
      appliedCount.value = response.data.appliedNum;
      unappliedCount.value = response.data.unappliedNum;
    }
  } catch (error) {
    console.error('获取预警列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

function jumpApplicationRecord() {
  emit('apply-stock', { type: 'record_apply', isRecordValue: 7 });
}

function handleApplyStock(row: Record<string, any>) {
  // 打开申领库存对话框并传递当前行数据
  emit('apply-stock', { type: 'apply', material: row });
  // 调用父组件的
}

const emit = defineEmits(['apply-stock']);
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}

.table-area {
  margin-top: 20px;
}
</style>
