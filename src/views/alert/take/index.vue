<template>
  <div class="h-full flex flex-col">
    <!-- 搜索框区域：使用统一的记录查询头组件 -->
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFields"
      class="transparent-card"
      :date-config="{ shortcuts: true }"
      @search="search"
      @reset="resetSearch"
    >
      <template #extra-actions>
        <n-button type="primary" secondary size="medium" @click="onExport">导出</n-button>
        <n-button size="medium" @click="refreshTable">刷新</n-button>
      </template>
    </record-query-header-v2>

    <!-- 顶部统计描述，使用统一卡片样式 -->
    <div class="transparent-card p-4 mb-4 rounded-xl flex items-center">
      <div class="text-base text-[var(--hcw-text-secondary)] leading-relaxed">
        未归还耗材数：
        <span class="text-lg font-semibold text-yellow-400 mx-1">{{ pagination.totalItems }}</span>
        个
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
import { ref, onMounted } from 'vue';
import { NButton, NDataTable } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchTimeoutUnreturnedConsumables } from '@/service/api/warning';
import { fetchUserSelectData } from '@/service/api/system';
import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';

// 搜索参数类型定义
interface SearchParams {
  /**
   * 货柜ID
   */
  cabinetID: number | null;
  /**
   * 耗材名称，名称
   */
  name: string | null;
  /** 用户ID */
  userID: number | null;
  /**
   * 唯一码
   */
  rfid: string | null;
  /**
   * 取用时间
   */
  date: [number, number] | null;
}

const searchParams = ref<SearchParams>({
  cabinetID: null,
  name: null,
  userID: null,
  rfid: null,
  date: null
});

// 查询头字段配置，对齐记录查询组件格式
const headerFields = ref<any[]>([
  {
    label: '取用货柜',
    prop: 'cabinetID',
    type: 'select',
    options: [] as any[],
    filterable: true,
    virtual: true,
    lg: 3
  },
  {
    label: '耗材名称',
    prop: 'name',
    type: 'input',
    lg: 3
  },
  {
    label: '取用人',
    prop: 'userID',
    type: 'select',
    options: [] as any[],
    filterable: true,
    virtual: true,
    lg: 3
  },
  {
    label: '唯一码',
    prop: 'rfid',
    type: 'input',
    lg: 3
  },
  {
    label: '取用时间',
    prop: 'date',
    type: 'daterange',
    lg: 3
  }
]);

// 取用人选项
const userOptions = ref<SystemManagement.UserSelectData[]>([]);
const fetchUserOptions = async () => {
  try {
    const response = await fetchUserSelectData();
    if (response.data && Array.isArray(response.data)) {
      userOptions.value = response.data;
      headerFields.value[2].options = response.data as any;
    }
  } catch (error) {
    console.error('获取用户数据失败:', error);
  }
};
// 取用货柜选项
const cabinetOptions = ref<any[]>([]);

// 定义获取货柜选项方法，并转换为 label/value 结构以适配 NSelect
const fetchCabinetOptions = async () => {
  try {
    const response = await fetchCabinetSelectData();

    if (response.data && Array.isArray(response.data)) {
      cabinetOptions.value = response.data.map((item: any) => ({
        label: item.name,
        value: item.id
      }));
      headerFields.value[0].options = cabinetOptions.value as any;
    }
  } catch (error) {
    console.error('获取货柜数据失败:', error);
  }
};

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  await fetchCabinetOptions();
  search();
});

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  search();
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('唯一码'), key: 'rfid' }, // 原 uniqueCode → rfid
  { title: () => createTableHeader('批号'), key: 'batch' }, // 原 batchNumber → batch
  { title: () => createTableHeader('取用人'), key: 'user.name' }, // 原 user → user.name
  { title: () => createTableHeader('取用时间'), key: 'time' }, // 原 takeTime → time
  { title: () => createTableHeader('取用货柜'), key: 'cabinetName' } // 原 cabinet → cabinetName
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义搜索方法
const search = async () => {
  console.log('搜索参数:', searchParams.value);
  try {
    const response = await fetchTimeoutUnreturnedConsumables({
      // 左侧的变量名需要和api.d.ts中定义的一样
      cabinetID: searchParams.value.cabinetID,
      userID: searchParams.value.userID ?? null,
      name: searchParams.value.name,
      rfid: searchParams.value.rfid,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
          ]
        : [],
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize
    });

    // 检查响应是否包含错误
    if (response.error) {
      // 存在错误，清空数据
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }

    // 更新表格数据和分页信息
    console.log('接口返回 items:', response.data.items);
    tableData.value = response.data.items;
    pagination.value.totalItems = response.data.total;
  } catch (error) {
    console.error('获取取用记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    cabinetID: null,
    name: null,
    userID: null,
    rfid: null,
    date: null
  };
  search();
};

// 添加刷新表格的方法
const refreshTable = () => {
  console.log('执行表格刷新逻辑');
  search();
};

// 导出全量取用未归还预警明细（重新调用API获取所有数据）
const onExport = async () => {
  try {
    // 重新调用API获取全量数据
    const response = await fetchTimeoutUnreturnedConsumables({
      cabinetID: searchParams.value.cabinetID,
      userID: searchParams.value.userID ?? null,
      name: searchParams.value.name,
      rfid: searchParams.value.rfid,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
          ]
        : [],
      page: 1,
      pagesize: 50000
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
      '生产厂家',
      '唯一码',
      '批号',
      '取用人',
      '取用时间',
      '取用货柜'
    ];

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
      item.manufacturer ?? '',
      item.rfid ?? '',
      item.batch ?? '',
      item.user?.name ?? '',
      item.time ?? '',
      item.cabinetName ?? ''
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
    const filename = `取用未归还预警_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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
    console.error('导出取用未归还预警失败:', error);
    window.$message?.error('导出失败，请重试');
  }
};
</script>

<style scoped></style>
