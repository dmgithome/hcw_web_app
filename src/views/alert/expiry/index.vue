<template>
  <div class="h-full flex flex-col">
    <!-- 效期预警界面：统计 + 操作合并为统一卡片布局 -->
    <div class="transparent-card p-4 mb-4 rounded-xl flex items-center justify-between">
      <!-- 描述 -->
      <div class="flex items-center gap-8">
        <div class="text-lg text-white">
          近效期耗材:
          <span class="text-yellow-400 text-2xl font-bold mx-1">{{ nearExpiryCount }}</span>
          个
        </div>
        <div class="text-lg text-white">
          已过期耗材:
          <span class="text-red-500 text-2xl font-bold mx-1">{{ expiredCount }}</span>
          个
        </div>
      </div>
      <n-space>
        <n-button type="primary" secondary size="medium" @click="onExport">导出</n-button>
      </n-space>
    </div>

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
import { fetchExpiryWarningList } from '@/service/api/warning';
import { createTableHeader } from '@/composables/table-header';
import { useSystemStore } from '~/src/store';

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

// 在现有分页配置下方添加初始化搜索参数
const searchParams = ref({});
const systemStore = useSystemStore();

// 近效期耗材数
const nearExpiryCount = ref<number>(0);
// 已过期耗材数
const expiredCount = ref<number>(0);
const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search(); // 页码变化时触发搜索
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('货柜'), key: 'cabinet.name' },
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('唯一码'), key: 'rfid' }, // 修正字段名
  { title: () => createTableHeader('批号'), key: 'batch' }, // 修正字段名
  { title: () => createTableHeader('生产日期'), key: 'productionDate' },
  { title: () => createTableHeader('失效日期'), key: 'expiryDate' },
  { title: () => createTableHeader('近效期天数'), key: 'nearExpiryDays' }, // 修正字段名
  {
    title: () => createTableHeader('效期状态'),
    key: 'expiryStatus',
    render: (row: { expiryStatus: 'nearExpiry' | 'expired' | 'normal' }) => {
      const statusMap = {
        nearExpiry: '近效期',
        expired: '已过期',
        normal: '正常'
      } as const; // 添加类型断言
      return h('span', statusMap[row.expiryStatus]);
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render(row: any) {
      return h(
        NButton,
        {
          type: 'error',
          onClick: () => handleReturnStock(row)
        },
        '退库'
      );
    }
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchExpiryWarningList({
      page: pagination.value.currentPage, // 使用当前页码
      pagesize: pagination.value.pageSize,
      ...searchParams.value
    });

    if (response.data) {
      tableData.value = response.data.items;
      pagination.value.totalItems = response.data.total;
      // 更新效期统计
      nearExpiryCount.value = response.data.expireNum; // 直接使用接口返回的统计值
      expiredCount.value = response.data.expiredNum; // 直接使用接口返回的统计值
    }
    console.log('当前近效期耗材:', nearExpiryCount.value);
  } catch (error) {
    console.error('获取效期预警列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 导出全量效期预警明细（重新调用API获取所有数据）
const onExport = async () => {
  try {
    // 重新调用API获取全量数据
    const response = await fetchExpiryWarningList({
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
      '货柜',
      '耗材子编码',
      '耗材名称',
      '规格型号',
      '生产厂家',
      '唯一码',
      '批号',
      '生产日期',
      '失效日期',
      '近效期天数',
      '效期状态'
    ];

    const statusMap: Record<string, string> = {
      nearExpiry: '近效期',
      expired: '已过期',
      normal: '正常'
    };

    const escapeCell = (val: unknown, forceText = false) => {
      const s = val == null ? '' : String(val);
      // forceText: 强制作为文本处理（用于长数字如RFID），避免Excel精度丢失
      if (forceText && s) {
        return `"\t${s.replace(/"/g, '""')}"`;
      }
      if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    // rfid字段索引（从0开始，对应"唯一码"列）
    const rfidColIndex = 6;

    const rows = exportData.map((item: any, index: number) => [
      index + 1,
      item.cabinet?.name ?? '',
      item.code ?? '',
      item.name ?? '',
      item.spec ?? '',
      item.manufacturer ?? '',
      item.rfid ?? '',
      item.batch ?? '',
      item.productionDate ?? '',
      item.expiryDate ?? '',
      item.nearExpiryDays ?? '',
      statusMap[String(item.expiryStatus)] ?? item.expiryStatus ?? ''
    ]);

    const csvLines = [headers, ...rows].map(cols =>
      cols.map((cell: unknown, idx: number) => escapeCell(cell, idx === rfidColIndex)).join(',')
    );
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
    const filename = `效期预警_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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
    console.error('导出效期预警失败:', error);
    window.$message?.error('导出失败，请重试');
  }
};

function handleReturnStock(row: Record<string, any>) {
  // 直接跳转到无单退库
  emit('apply-stock', { type: 'management_return', material: row });
}

const emit = defineEmits(['apply-stock']);
// 添加生命周期钩子
onMounted(() => {
  search(); // 组件挂载时自动执行搜索
});
</script>

<style scoped></style>
