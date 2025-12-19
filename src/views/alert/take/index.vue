<template>
  <div class="h-full flex flex-col">
    <!-- 搜索框区域：使用统一的记录查询头组件 -->
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFields"
      class="transparent-card"
      :date-config="{
        type: 'datetimerange',
        shortcuts: true,
        shortcutsList: rangeShortcuts,
        actions: ['confirm'],
        disabledDate: disableFutureDateTime
      }"
      @search="search"
      @reset="resetSearch"
    >
      <template #extra-actions>
        <n-button type="primary" secondary size="medium" @click="onExport">导出</n-button>
        <n-button size="medium" @click="refreshTable">刷新</n-button>
      </template>
    </record-query-header-v2>

    <!-- 顶部统计描述，使用统一卡片样式 -->
    <div class="transparent-card p-4 mb-4 rounded-xl flex items-center gap-8">
      <div class="text-base text-[var(--hcw-text-secondary)] leading-relaxed">
        未归还耗材数：
        <span class="text-lg font-semibold text-yellow-400 mx-1">{{ pagination.totalItems }}</span>
        个
      </div>
      <div class="text-base text-[var(--hcw-text-secondary)] leading-relaxed">
        最大未归还时长：
        <span class="text-lg font-semibold text-yellow-400 mx-1">{{ maxDurationText }}</span>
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
import { listLocations } from '@/service/api/locations';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';

// 搜索参数类型定义
interface SearchParams {
  /** 关键字：RFID/名称/编码 */
  keyword: string | null;
  /** 取用人（多选） */
  userIds: (number | string)[];
  /** 地点（多选） */
  locationIds: (number | string)[];
  /** 未归还时长分档 */
  durationType: 'ge6h' | 'ge12h' | 'ge24h' | null;
  /** 取用时间 */
  date: [number, number] | null;
}

const searchParams = ref<SearchParams>({
  keyword: null,
  userIds: [],
  locationIds: [],
  durationType: null,
  date: null
});

// 查询头字段配置，对齐记录查询组件格式
const headerFields = ref<any[]>([
  {
    label: '所在地',
    prop: 'locationIds',
    type: 'select',
    options: [] as any[],
    filterable: true,
    virtual: true,
    multiple: true,
    lg: 3,
    placeholder: '选择地点'
  },
  {
    label: '取用人',
    prop: 'userIds',
    type: 'select',
    options: [] as any[],
    filterable: true,
    virtual: true,
    multiple: true,
    lg: 3,
    placeholder: '选择取用人'
  },
  {
    label: '未归还时长',
    prop: 'durationType',
    type: 'select',
    options: [
      { label: '全部', value: null },
      { label: '≥6小时', value: 'ge6h' },
      { label: '≥12小时', value: 'ge12h' },
      { label: '≥24小时', value: 'ge24h' }
    ],
    lg: 3,
    placeholder: '选择分档'
  },
  {
    label: '关键字',
    prop: 'keyword',
    type: 'input',
    lg: 3,
    placeholder: 'RFID/名称/编码'
  },
  {
    label: '取用时间',
    prop: 'date',
    type: 'datetimerange',
    lg: 6
  }
]);

// 禁用未来时间
const disableFutureDateTime = (ts: number) => ts > Date.now();

// 快捷时间选项
const rangeShortcuts = [
  {
    label: '近24小时',
    value: () => [dayjs().subtract(24, 'hour').valueOf(), dayjs().valueOf()]
  },
  {
    label: '今天',
    value: () => [dayjs().startOf('day').valueOf(), dayjs().endOf('day').valueOf()]
  },
  {
    label: '昨天',
    value: () => [
      dayjs().subtract(1, 'day').startOf('day').valueOf(),
      dayjs().subtract(1, 'day').endOf('day').valueOf()
    ]
  },
  {
    label: '近7天',
    value: () => [dayjs().subtract(6, 'day').startOf('day').valueOf(), dayjs().endOf('day').valueOf()]
  },
  {
    label: '本月',
    value: () => [dayjs().startOf('month').valueOf(), dayjs().endOf('month').valueOf()]
  }
];

// 取用人选项
const userOptions = ref<SystemManagement.UserSelectData[]>([]);
  const fetchUserOptions = async () => {
    try {
      const response = await fetchUserSelectData();
      if (response.data && Array.isArray(response.data)) {
        userOptions.value = response.data;
        headerFields.value[1].options = response.data as any;
      }
    } catch (error) {
      console.error('获取用户数据失败:', error);
    }
  };
// 地点选项
const locationOptions = ref<any[]>([]);
const fetchLocationOptions = async () => {
  try {
    const resp = await listLocations({ is_active: 1, page: 1, pagesize: 500 });
    const items = (resp.data as any)?.items || resp.data || resp?.items || [];
    locationOptions.value = (items || []).map((item: any) => ({
      label: item.name,
      value: item.id
    }));
    headerFields.value[0].options = locationOptions.value as any;
  } catch (error) {
    console.error('获取地点数据失败:', error);
  }
};

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  await fetchLocationOptions();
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

const formatDuration = (mins?: number | null) => {
  if (mins == null || Number.isNaN(mins)) return '-';
  if (mins < 1) return '<1分';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}小时`;
  return `${h}小时${m}分`;
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('唯一码'), key: 'rfid' },
  { title: () => createTableHeader('批号'), key: 'batch' },
  {
    title: () => createTableHeader('取用人'),
    key: 'user.name',
    render: (row: any) => row?.user?.name || ''
  },
  {
    title: () => createTableHeader('取用时间'),
    key: 'time',
    render: (row: any) => (row?.time ? dayjs(row.time).format('YYYY-MM-DD HH:mm') : '')
  },
  {
    title: () => createTableHeader('未归还时长'),
    key: 'durationMinutes',
    render: (row: any) => formatDuration(row?.durationMinutes)
  },
  {
    title: () => createTableHeader('当前地点'),
    key: 'location.name',
    render: (row: any) => row?.location?.name || ''
  }
]);

// 表格数据
const tableData = ref<any[]>([]);
const maxDurationText = ref<string>('-');

// 定义搜索方法
const search = async () => {
  console.log('搜索参数:', searchParams.value);
  try {
    const response = await fetchTimeoutUnreturnedConsumables({
      // 左侧的变量名需要和api.d.ts中定义的一样
      keyword: searchParams.value.keyword,
      userIds: searchParams.value.userIds,
      locationIds: searchParams.value.locationIds,
      durationType: searchParams.value.durationType,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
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
    maxDurationText.value = formatDuration(response.data.maxDurationMinutes);

    // 用后端聚合结果刷新筛选选项（带数量提示）
    if (Array.isArray(response.data.locationAgg)) {
      headerFields.value[0].options = response.data.locationAgg.map((it: any) => ({
        label: `${it.name || '未知地点'}（${it.count}）`,
        value: it.id
      }));
    }
    if (Array.isArray(response.data.userAgg)) {
      headerFields.value[1].options = response.data.userAgg.map((it: any) => ({
        label: `${it.name || '未知用户'}（${it.count}）`,
        value: it.id
      }));
    }
  } catch (error) {
    console.error('获取取用记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    keyword: null,
    userIds: [],
    locationIds: [],
    durationType: null,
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
      keyword: searchParams.value.keyword,
      userIds: searchParams.value.userIds,
      locationIds: searchParams.value.locationIds,
      durationType: searchParams.value.durationType,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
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
      '未归还时长',
      '当前地点'
    ];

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
    const rfidColIndex = 5;

    const rows = exportData.map((item: any, index: number) => [
      index + 1,
      item.code ?? '',
      item.name ?? '',
      item.spec ?? '',
      item.manufacturer ?? '',
      item.rfid ?? '',
      item.batch ?? '',
      item.user?.name ?? '',
      item.time ? dayjs(item.time).format('YYYY-MM-DD HH:mm') : '',
      formatDuration(item.durationMinutes),
      item.location?.name ?? ''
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
