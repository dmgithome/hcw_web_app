<template>
  <div>
    <!-- 内容显示区域 -->
    <div class="table-area">
      <div>
        <!-- 描述 -->
        <label class="mr-2" style="width: 5rem; color: #797979; font-size: 20px !important">
          未归还耗材数：{{ pagination.totalItems }} 个
        </label>
      </div>
      <n-data-table :columns="columns" :data="tableData" />
      <!-- 分页组件 -->
      <TablePaginate
        :total="pagination.totalItems"
        :page-size="pagination.pageSize"
        :current-page="pagination.currentPage"
        @page-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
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
  /**
   * 用户ID
   */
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

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  search();
});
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
      userID: searchParams.value.userID,
      cabinetID: searchParams.value.cabinetID,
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

// 处理今天操作
const handleToday = () => {
  const today = new Date().getTime();
  searchParams.value.date = [today, today];
};

// 处理昨天操作
const handleYesterday = () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  searchParams.value.date = [yesterday.getTime(), yesterday.getTime()];
};

// 禁用未来日期函数
const disableFutureDate = (timestamp: number) => {
  const today = new Date().setHours(0, 0, 0, 0);
  return timestamp > today;
};

// 添加刷新表格的方法
const refreshTable = () => {
  console.log('执行表格刷新逻辑');
  search();
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}

.table-area {
  margin-top: 20px;
}
</style>
