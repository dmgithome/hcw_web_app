<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 将 gap-6 替换为 gap-2 或 gap-4 -->
        <div class="grid grid-cols-4 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">取用人</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.userID"
              :options="userOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">取用货柜</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.cabinetID"
              :options="cabinetOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">取用耗材</label>
            <!-- 设置输入框宽度 -->
            <n-input v-model:value="searchParams.consumableName" placeholder="请输入取用耗材" style="width: 170px" />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">处理方式</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.handlingMethod"
              :options="typeOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>

          <div class="flex items-center">
            <!-- 处理日期标签和日期选择器容器 -->
            <div class="flex items-center">
              <label class="mr-2" style="width: 5rem">处理日期</label>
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
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchovertakeHandleRecordList } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';

// 搜索参数类型定义
interface SearchParams {
  userID: number | null;
  handlingMethod: string | null;
  cabinetID: number | null;
  consumableName: string | null;
  date: [number, number] | null;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  handlingMethod: null,
  cabinetID: null,
  consumableName: null,
  date: null
});

// 取用人选项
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

// 取用货柜选项
const cabinetOptions = ref<CabinetManagement.CabinetSelectData[]>([]);

// 定义获取货柜选项方法
const fetchCabinetOptions = async () => {
  try {
    const response = await fetchCabinetSelectData();

    if (response.data && Array.isArray(response.data)) {
      cabinetOptions.value = response.data;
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

// 处理方式选项
const typeOptions = ref([
  { label: '协商退回', value: 'negotiateReturn' },
  { label: '本次允许', value: 'thisTimeAllowed' }
  // 可根据实际情况添加更多选项
]);

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search(); // 页码变化时重新搜索数据
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' }, // 耗材的子编码标识
  { title: () => createTableHeader('耗材名称'), key: 'name' }, // 耗材的名称
  { title: () => createTableHeader('规格型号'), key: 'spec' }, // 耗材的规格型号信息
  { title: () => createTableHeader('单位'), key: 'unit' }, // 耗材的计量单位
  { title: () => createTableHeader('唯一码'), key: 'rfid' }, // 耗材的RFID唯一标识码
  { title: () => createTableHeader('取用人'), key: 'userName' }, // 越权取用的用户姓名
  { title: () => createTableHeader('取用时间'), key: 'takeTime' }, // 越权取用时间
  {
    title: () => createTableHeader('处理方式'), // 处理方式列
    key: 'handlingMethod',
    // 自定义渲染函数，将处理方式代码转换为中文显示
    render: (row: { handlingMethod: 'negotiateReturn' | 'thisTimeAllowed' }) => {
      const statusMap = {
        negotiateReturn: '协商退回', // 协商退回处理方式
        thisTimeAllowed: '本次允许' // 本次允许处理方式
      } as const; // 添加类型断言确保类型安全
      return h('span', statusMap[row.handlingMethod]); // 返回对应的中文显示
    }
  },
  { title: () => createTableHeader('处理人'), key: 'handler' }, // 处理人姓名
  { title: () => createTableHeader('处理时间'), key: 'handleTime' } // 处理时间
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
    const response = await fetchovertakeHandleRecordList({
      userID: searchParams.value.userID,
      cabinetID: searchParams.value.cabinetID,
      consumable: searchParams.value.consumableName,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
          ]
        : undefined,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      handlingMethod: searchParams.value.handlingMethod as any // 处理方式参数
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
    console.error('获取越权处理记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    userID: null,
    handlingMethod: null,
    cabinetID: null,
    consumableName: null,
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

// 添加刷新表格的方法
const refreshTable = () => {
  search(); // 重新执行搜索获取最新数据
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
