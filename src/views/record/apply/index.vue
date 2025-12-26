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
    <HandleDialog v-model:visible="dialogVisible" :row-data="currentRow" @handleReapply="handleReapply" />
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
import type { Type, Result } from '@/service/api/record';
import { fetchApplicationOrderRecordList } from '@/service/api/record';
// 移除无用的用户下拉接口调用
import { createTableHeader } from '@/composables/table-header';
import HandleDialog from './component/dialog.vue';

// 搜索参数类型定义
interface SearchParams {
  type: string[] | null;
  result: string[] | null;
  orderNo: string | null;
  date: [number, number] | null;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  type: null,
  result: null,
  orderNo: null,
  date: null
});

const headerFieldsV2 = ref([
  {
    label: '申领类型',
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
    label: '申领结果',
    prop: 'result',
    type: 'select',
    options: [] as any[],
    multiple: true,
    filterable: true,
    virtual: true,
    maxTagCount: 1,
    lg: 3
  },
  { label: '申领单号', prop: 'orderNo', type: 'input', lg: 3 },
  { label: '申领日期', prop: 'date', type: 'datetimerange', lg: 6 }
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

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  search();
});

// 申领类型选项
const typeOptions = ref([
  { label: '手动申领', value: 'manual' },
  { label: '自动申领', value: 'auto' }
]);
headerFieldsV2.value[0].options = typeOptions.value as any;

// 申领结果选项
const reasonOptions = ref([
  { label: '成功', value: 'true' },
  { label: '失败', value: 'false' }
]);
headerFieldsV2.value[1].options = reasonOptions.value as any;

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
    title: () => createTableHeader('申领单号'),
    key: 'applyNo'
  },
  {
    title: () => createTableHeader('申领人'),
    key: 'userName'
  },
  {
    title: () => createTableHeader('申领时间'),
    key: 'created_at'
  },
  {
    title: () => createTableHeader('申领总数'),
    key: 'number'
  },
  {
    title: () => createTableHeader('申领类型'),
    key: 'type',
    render: (row: { type: string }) => {
      // 根据type的值显示对应的文本
      return row.type === 'manual' ? '手动申领' : '自动申领';
    }
  },
  {
    title: () => createTableHeader('申领结果'),
    key: 'result',
    render: (row: { result: boolean }) => {
      // 根据result的值显示对应的文本，并为失败结果添加红色样式
      if (row.result === false) {
        return h('span', { style: 'color: red;' }, '失败');
      }
      return '成功';
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: (row: ApplicationRecordItem) => {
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
interface ApplicationRecordItem {
  id: string;
  key: string;
  index: number;
  applyNo: string;
  userName: string;
  created_at: string;
  number: number;
  type: string;
  result: string;
}
// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchApplicationOrderRecordList({
      orderNo: searchParams.value.orderNo,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
          ]
        : undefined,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      type: searchParams.value.type as Type, // 使用类型断言将string转换为Type枚举
      result: searchParams.value.result as Result // 使用类型断言将string转换为Result枚举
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
    console.error('获取归还记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value.type = null;
  searchParams.value.result = null;
  searchParams.value.orderNo = null;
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
// 修改类型定义，使用交叉类型结合InboundRecordItem和DetailData
const currentRow = ref<ApplicationRecordItem & Partial<DetailData>>({} as ApplicationRecordItem & Partial<DetailData>);

// 处理详情点击
// 简化handleDetail函数，直接传递行数据
const handleDetail = (row: ApplicationRecordItem) => {
  // 直接传递行数据
  currentRow.value = row;
  dialogVisible.value = true;
};
// 添加刷新表格的方法
const refreshTable = () => {
  search();
};

// 重新申领方法
const handleReapply = (value: any) => {
  // 关闭dialog
  emit('apply-stock', { type: 'apply', material: value });
  dialogVisible.value = false;
};

const emit = defineEmits(['apply-stock']);
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
