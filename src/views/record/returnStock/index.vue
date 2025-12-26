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
        <n-button type="primary" @click="refreshTable">刷新</n-button>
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
import { fetchInboundOrReturnOrderRecordList, OperationType } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';
import HandleDialog from './component/dialog.vue';

// 搜索参数类型定义
interface SearchParams {
  userID: number[] | null;
  cabinetID: number[] | null;
  orderNo: string | null;
  returnReason: string | null;
  operationType: 'return';
  date: [number, number] | null;
  type: string | null; // 单据类型
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  cabinetID: null,
  orderNo: null,
  returnReason: null,
  operationType: 'return',
  date: null,
  type: null
});

const headerFieldsV2 = ref([
  {
    label: '退库人',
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
    label: '退库货柜',
    prop: 'cabinetID',
    type: 'select',
    options: [] as any[],
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3
  },
  {
    label: '退库类型',
    prop: 'type',
    type: 'select',
    options: [] as any[],
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3
  },
  {
    label: '退库原因',
    prop: 'returnReason',
    type: 'select',
    options: [] as any[],
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3
  },
  { label: '退库单号', prop: 'orderNo', type: 'input', lg: 3 },
  { label: '退库日期', prop: 'date', type: 'datetimerange', lg: 6 }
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

// 退库人选项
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
// 退库货柜选项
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

// 退库类型选项
const typeOptions = ref([
  { label: '有单退库', value: 'hasOrder' },
  { label: '无单退库', value: 'noOrder' }
]);
headerFieldsV2.value[2].options = typeOptions.value as any;
// 退库原因选项
const reasonOptions = ref([
  { label: '近效期', value: 'nearExpiry' },
  { label: '已过期', value: 'expired' },
  { label: '其他', value: 'other' }
]);
headerFieldsV2.value[3].options = reasonOptions.value as any;

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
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
    title: () => createTableHeader('退库单号'),
    key: 'orderNo'
  },
  {
    title: () => createTableHeader('退库人'),
    key: 'user.name'
  },
  {
    title: () => createTableHeader('退库时间'),
    key: 'time'
  },
  {
    title: () => createTableHeader('退库类型'),
    key: 'orderType',
    render: row => {
      // 根据orderType的值显示对应的文本
      return row.orderType === 'hasOrder' ? '有单退库' : '无单退库';
    }
  },
  {
    title: () => createTableHeader('退库总数'),
    key: 'number'
  },
  {
    title: () => createTableHeader('退库原因'),
    key: 'reason',
    render: row => {
      const reasonMap = {
        nearExpiry: '近效期',
        expired: '已过期',
        other: '其他'
      };
      const reasonKey = row.reason as keyof typeof reasonMap;
      return reasonMap[reasonKey] || '其他';
    }
  },
  {
    title: () => createTableHeader('退库货柜'),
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
interface InboundOrReturnOrderRecordItem {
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
  console.log('搜索参数:', searchParams.value);
  try {
    const response = await fetchInboundOrReturnOrderRecordList({
      userID: searchParams.value.userID,
      cabinetID: searchParams.value.cabinetID,
      orderNo: searchParams.value.orderNo,
      returnReason: searchParams.value.returnReason,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
          ]
        : undefined,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      operationType: OperationType.Return,
      type: searchParams.value.type
    });

    // 检查响应是否包含错误
    if (response.error) {
      // 存在错误，清空数据
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }

    // 更新表格数据和分页信息

    tableData.value = response.data.items;
    pagination.value.totalItems = response.data.total;
  } catch (error) {
    console.error('获取退库记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value.userID = null;
  searchParams.value.cabinetID = null;
  searchParams.value.orderNo = null;
  searchParams.value.returnReason = null;
  searchParams.value.operationType = 'return';
  searchParams.value.date = null;
  searchParams.value.type = null;
  search();
};

// 设置日期范围为今日
const setTodayRange = () => {
  searchParams.value.date = todayRange();
};
const setYesterdayRange = () => {
  searchParams.value.date = yesterdayRange();
};

// 修改禁用未来日期函数以支持日期范围
// 未来日期禁用由共享组件提供

// 定义对话框显示状态和当前行数据
const dialogVisible = ref(false);
// 定义详情数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 定义当前行数据的响应值类型
// 修改类型定义，使用交叉类型结合InboundOrReturnOrderRecordItem和DetailData
const currentRow = ref<InboundOrReturnOrderRecordItem & Partial<DetailData>>(
  {} as InboundOrReturnOrderRecordItem & Partial<DetailData>
);

// 处理详情点击
// 简化handleDetail函数，直接传递行数据
const handleDetail = (row: InboundOrReturnOrderRecordItem) => {
  // 直接传递行数据
  currentRow.value = row;
  dialogVisible.value = true;
};
// 添加刷新表格的方法
const refreshTable = () => {
  search(); // 假设search方法用于重新加载数据
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
