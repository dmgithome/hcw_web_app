<template>
    <div>
      <!-- 添加上架入库图标、文字和无单入库标题 -->
      <div class="center-title">
        <div class="stock-in">
          <h1 class="text-2xl font-bold mb-4">上架入库</h1>
        </div>
      </div>
      <!-- 添加显示数量的文字 -->
      <div class="mt-2">
        入库货柜数量：{{ storageCabinetCount }} 个，入库耗材数量：{{ consumableCount }} 个
      </div>
      <n-data-table :columns="columns" :data="tableData" />
      <!-- 添加分页组件 -->
      <TablePaginate
        :total="pagination.totalItems"
        :page-size="pagination.pageSize"
        :current-page="pagination.currentPage"
        @page-change="handlePageChange"
      />
      <div class="flex justify-center mt-4">
        <n-button type="primary" @click="handleConfirm">确定上架</n-button>
      </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, h } from 'vue';
import { NDataTable, NButton, NIcon } from 'naive-ui';
import { ArrowUpCircle } from '@vicons/ionicons5';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';

// 定义确定上架方法
const handleConfirm = () => {
  console.log('执行确定上架操作');
};

// 定义取消方法
const handleCancel = (row: any) => {
  console.log('执行取消操作，当前行数据:', row);
};

// 表格列配置
const columns = [
  {
    title: '序号',
    key: 'index',
    render: (row: any, index: number) => index + 1
  },
  {
    title: '耗材子编码',
    key: 'subCode'
  },
  {
    title: '耗材名称',
    key: 'name'
  },
  {
    title: '规格型号',
    key: 'spec'
  },
  {
    title: '生产厂家',
    key: 'manufacturer'
  },
  {
    title: '品牌',
    key: 'brand'
  },
  {
    title: '单位',
    key: 'unit'
  },
  {
    title: '唯一码',
    key: 'uniqueCode'
  },
  {
    title: '批号',
    key: 'batchNumber'
  },
  {
    title: '入库货柜',
    key: 'storageCabinet'
  },
  {
    title: '操作',
    key: 'actions',
    render: (row: any) => {
      return h(NButton, { type: 'error', onClick: () => handleCancel(row) }, '取消');
    }
  }
];

// 表格数据，这里使用模拟数据
const tableData = ref([
  {
    subCode: '001',
    name: '示例耗材1',
    spec: '规格1',
    manufacturer: '厂家1',
    brand: '品牌1',
    unit: '个',
    uniqueCode: 'U001',
    batchNumber: 'B001',
    storageCabinet: '货柜A'
  },
  {
    subCode: '002',
    name: '示例耗材2',
    spec: '规格2',
    manufacturer: '厂家2',
    brand: '品牌2',
    unit: '盒',
    uniqueCode: 'U002',
    batchNumber: 'B002',
    storageCabinet: '货柜B'
  }
]);

// 计算入库货柜数量
const storageCabinetCount = computed(() => {
  const cabinets = new Set(tableData.value.map(item => item.storageCabinet));
  return cabinets.size;
});

// 计算入库耗材数量
const consumableCount = computed(() => tableData.value.length);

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
.center-title {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}

.stock-in {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  font-size: larger;
}

.special-title {
  text-align: center; /* 文字居中对齐 */
  font-size: 1.5em; /* 字体调大 */
  flex-grow: 1; /* 让标题占据剩余空间 */
}

/* 可以根据需要添加样式 */
</style>