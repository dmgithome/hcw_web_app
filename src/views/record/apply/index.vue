<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 将 gap-6 替换为 gap-2 或 gap-4 -->
        <div class="grid grid-cols-4 gap-4">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">申领人</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.userID"
              :options="userOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">申领类型</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.type"
              :options="typeOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">申领结果</label>
            <n-select
              v-model:value="searchParams.result"
              :options="reasonOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">申领单号</label>
            <!-- 设置输入框宽度 -->
            <n-input v-model:value="searchParams.orderNo" placeholder="请输入" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <!-- 申领日期标签和日期选择器容器 -->
            <div class="flex items-center">
              <label class="mr-2" style="width: 5rem">申领日期</label>
              <!-- 修改 type 为 daterange -->
              <n-date-picker
                v-model:value="searchParams.date"
                type="daterange"
                placeholder="请选择日期范围"
                :disabled-date="disableFutureDate"
                style="width: 265px"
              />
            </div>
            <!-- 今日和昨日按钮容器 -->
            <div class="flex items-center ml-4">
              <n-button type="primary" style="margin-left: 10px" @click="setTodayRange">今日</n-button>
              <n-button type="primary" style="margin-left: 5px" @click="setYesterdayRange">昨日</n-button>
            </div>
          </div>
        </div>
        <!-- 将查询和重置按钮移到新的一行并右对齐 -->
        <div class="flex justify-end mt-18">
          <n-button type="primary" @click="search">查询</n-button>
          <n-button type="primary" style="margin-left: 8px" @click="resetSearch">重置</n-button>
        </div>
      </n-form>
    </div>
    <!-- 添加刷新按钮 -->
    <div class="mt-2">
      <n-button type="primary" @click="refreshTable">刷新</n-button>
    </div>
    <!-- 表格区域 -->
    <div class="mt-4">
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
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
import dayjs from 'dayjs';
import { paginateSize } from '@/settings/table-paginate';
import TablePaginate from '@/components/common/table-paginate.vue';
import type { Type, Result } from '@/service/api/record';
import { fetchApplicationOrderRecordList } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';
import HandleDialog from './component/dialog.vue';

// 搜索参数类型定义
interface SearchParams {
  userID: number | null;
  type: string | null;
  result: string | null;
  orderNo: string | null;
  date: [number, number] | null;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  type: null,
  result: null,
  orderNo: null,
  date: null
});

// 申领人选项
const userOptions = ref<SystemManagement.UserSelectData[]>([]);

// 定义获取用户选项方法
const fetchUserOptions = async () => {
  try {
    const response = await fetchUserSelectData();
    if (response.data && Array.isArray(response.data)) {
      userOptions.value = response.data;
    }
  } catch (error) {
    console.error('获取用户数据失败:', error);
  }
};

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  search();
});

// 申领类型选项
const typeOptions = ref([
  { label: '手动申领', value: 'manual' },
  { label: '自动申领', value: 'auto' }
  // 可根据实际情况添加更多选项
]);

// 申领结果选项
const reasonOptions = ref([
  { label: '成功', value: 'true' },
  { label: '失败', value: 'false' }
]);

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
      userID: searchParams.value.userID,
      orderNo: searchParams.value.orderNo,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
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
  searchParams.value = {
    userID: null,
    type: null,
    result: null,
    orderNo: null,
    date: null
  };
  search();
};

// 设置日期范围为今日
const setTodayRange = () => {
  const today = dayjs().startOf('day');
  searchParams.value.date = [today.valueOf(), today.valueOf()];
};

// 设置日期范围为昨日
const setYesterdayRange = () => {
  const yesterday = dayjs().subtract(1, 'day').startOf('day');
  searchParams.value.date = [yesterday.valueOf(), yesterday.valueOf()];
};

// 修改禁用未来日期函数以支持日期范围
const disableFutureDate = (timestamp: number) => {
  const today = new Date().setHours(0, 0, 0, 0);
  return timestamp > today;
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
