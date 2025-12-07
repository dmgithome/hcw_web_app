<template>
  <div class="h-full flex flex-col">
    <!-- 顶部统计与操作区，对齐记录查询页的卡片式布局 -->
    <div class="transparent-card p-4 mb-4 rounded-xl flex items-center justify-between">
      <div class="text-base text-[var(--hcw-text-secondary)] leading-relaxed">
        当前耗材库存不足：
        <span class="text-lg font-semibold text-[var(--hcw-accent)] mx-1">{{ tableData.length }}</span>
        种， 耗材已申领：
        <span class="text-lg font-semibold text-green-400 mx-1">{{ appliedCount }}</span>
        种，未申领：
        <span class="text-lg font-semibold text-red-400 mx-1">{{ unappliedCount }}</span>
        种
      </div>
      <div class="flex items-center gap-2">
        <n-button type="primary" secondary size="medium" @click="onExport">导出</n-button>
        <n-button quaternary size="medium" type="primary" @click="jumpApplicationRecord">申领记录</n-button>
      </div>
    </div>

    <!-- 表格区域，复用透明表格样式 -->
    <div class="flex-1 transparent-table">
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
    </div>

    <!-- 分页组件 -->
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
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

// 导出全量库存预警明细（重新调用API获取所有数据）
const onExport = async () => {
  try {
    // 重新调用API获取全量数据
    const response = await fetchInventoryWarningList({
      page: 1,
      pagesize: 50000,
      ...searchParams.value
    });

    const exportData = response.data?.items ?? [];
    if (!exportData.length) {
      window.$message?.warning('当前筛选条件下没有可导出的数据');
      return;
    }

    const headers = [
      '序号',
      '耗材子编码',
      '耗材名称',
      '规格型号',
      '品牌',
      '生产厂家',
      '库存数量',
      '库存预警值',
      '预警状态'
    ];

    const statusLabelMap: Record<string, string> = {
      applied: '缺货已申领',
      unapplied: '缺货未申领',
      normal: '库存正常'
    };

    const escapeCell = (val: unknown) => {
      const s = val == null ? '' : String(val);
      if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const rows = exportData.map((item: any, index: number) => [
      index + 1,
      item.code ?? '',
      item.name ?? '',
      item.spec ?? '',
      item.brand ?? '',
      item.manufacturer ?? '',
      item.number ?? '',
      item.safeStockQuantity ?? '',
      statusLabelMap[String(item.status)] ?? item.status ?? ''
    ]);

    const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
    const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const now = new Date();
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const yyyy = now.getFullYear();
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const HH = pad(now.getHours());
    const MM = pad(now.getMinutes());
    const SS = pad(now.getSeconds());
    const filename = `库存预警_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

    const url = window.URL || (window as any).webkitURL;
    const downloadUrl = url.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      url.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    }, 100);
  } catch (error) {
    console.error('导出库存预警失败:', error);
    window.$message?.error('导出失败，请重试');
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

<style scoped></style>
