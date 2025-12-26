<template>
  <div>
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFieldsV2"
      :date-config="{
        type: 'datetimerange',
        shortcuts: true,
        shortcutsList: rangeShortcuts,
        actions: ['confirm'],
        disabledDate: disableFutureDateTime
      }"
      class="transparent-card"
      @search="search"
      @reset="resetSearch"
    >
      <template #extra-actions>
        <n-button size="medium" type="primary" secondary @click="onExport">导出</n-button>
        <n-button size="medium" @click="refreshTable">刷新</n-button>
      </template>
    </record-query-header-v2>
    <!-- 表格区域 -->
    <div class="mt-4 transparent-table">
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
    </div>

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
    <!-- 添加对话框组件 -->
    <HandleDialog v-model:visible="dialogVisible" :row-data="currentRow" />
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NButton, NDataTable } from 'naive-ui';
import dayjs from 'dayjs';
import { paginateSize } from '@/settings/table-paginate';
import TablePaginate from '@/components/common/table-paginate.vue';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import { useQueryHeader } from '@/composables/use-query-header';
import { fetchInboundRecordList, Type, exportInboundRecordListExcel } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';
import HandleDialog from './component/dialog.vue';

// 搜索参数类型定义
interface SearchParams {
  userID: number[] | null;
  cabinetId: number[] | null;
  recordOrderNumber: string | null;
  date: [number, number] | null;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  cabinetId: null,
  recordOrderNumber: null,
  date: null
});

const headerFieldsV2 = ref([
  {
    label: '归还人',
    prop: 'userID',
    type: 'select',
    options: [] as any[],
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3
  },
  {
    label: '归还货柜',
    prop: 'cabinetId',
    type: 'select',
    options: [] as any[],
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3
  },
  { label: '归还单号', prop: 'recordOrderNumber', type: 'input', lg: 3 },
  { label: '归还日期', prop: 'date', type: 'datetimerange', lg: 6 }
]);

const { todayRange, yesterdayRange } = useQueryHeader();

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

// 归还人选项
const userOptions = ref<SystemManagement.UserSelectData[]>([]);
const fetchUserOptions = async () => {
  try {
    const response = await fetchUserSelectData();
    if (response.data && Array.isArray(response.data)) {
      userOptions.value = response.data;
      headerFieldsV2.value[0].options = response.data as any;
    }
  } catch (error) {
    console.error('获取用户数据失败:', error);
  }
};
// 归还货柜选项
const cabinetOptions = ref<CabinetManagement.CabinetSelectData[]>([]);

// 定义获取货柜选项方法
const fetchCabinetOptions = async () => {
  try {
    const response = await fetchCabinetSelectData();

    if (response.data && Array.isArray(response.data)) {
      cabinetOptions.value = response.data;
      headerFieldsV2.value[1].options = response.data as any;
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
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
  search();
};

// 表格列配置
const columns = ref([
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    render: (row: any, index: number) => index + 1
  },
  {
    title: () => createTableHeader('归还单号'),
    key: 'id'
  },
  {
    title: () => createTableHeader('归还人'),
    key: 'user.name'
  },
  {
    title: () => createTableHeader('开门时间'),
    key: 'openDoorTime'
  },
  {
    title: () => createTableHeader('关门时间'),
    key: 'closeDoorTime'
  },
  {
    title: () => createTableHeader('归还总数'),
    key: 'returnNum'
  },
  {
    title: () => createTableHeader('归还货柜'),
    key: 'cabinet.name'
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: row => {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: () => handleDetail(row)
        },
        '详情'
      );
    }
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 查询方法
// 定义接口类型
interface InboundRecordItem {
  id: string;
  key: string;
  index: number;
  user: {
    name: string;
  };
  cabinet: {
    name: string;
  };
  openDoorTime: string;
  closeDoorTime: string;
  outboundNum: number;
}

// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchInboundRecordList({
      userID: searchParams.value.userID,
      cabinetId: searchParams.value.cabinetId,
      recordOrderNumber: searchParams.value.recordOrderNumber,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
          ]
        : undefined,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      type: Type.Return
    });

    // 检查响应是否包含错误
    if (response.error) {
      // 存在错误，清空数据
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }

    tableData.value = response.data.items;
    pagination.value.totalItems = response.data.total;
  } catch (error) {
    console.error('获取归还记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value.userID = null;
  searchParams.value.cabinetId = null;
  searchParams.value.recordOrderNumber = null;
  searchParams.value.date = null;
  search();
};

// 设置日期范围为今日
const setTodayRange = () => {
  searchParams.value.date = todayRange();
};
const setYesterdayRange = () => {
  searchParams.value.date = yesterdayRange();
};

// 定义对话框显示状态和当前行数据
const dialogVisible = ref(false);
// 定义详情数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 定义当前行数据的响应值类型
// 修改类型定义，使用交叉类型结合InboundRecordItem和DetailData
const currentRow = ref<InboundRecordItem & Partial<DetailData>>({} as InboundRecordItem & Partial<DetailData>);

// 处理详情点击
// 简化handleDetail函数，直接传递行数据
const handleDetail = (row: InboundRecordItem) => {
  // 直接传递行数据
  currentRow.value = row;
  dialogVisible.value = true;
};
// 添加刷新表格的方法
const refreshTable = () => {
  console.log('执行表格刷新逻辑');
  search();
};

// 导出当前筛选条件下的归还记录（最多 5 万条）
const onExport = async () => {
  try {
    await exportInboundRecordListExcel({
      userID: searchParams.value.userID,
      cabinetId: searchParams.value.cabinetId,
      recordOrderNumber: searchParams.value.recordOrderNumber,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
          ]
        : undefined,
      page: 1,
      pagesize: 50000,
      type: Type.Return
    } as any);
  } catch (error) {
    console.error('导出归还记录失败:', error);
  }
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
