<template>
    <div>
      <!-- 搜索框区域 -->
      <div class="query-area">
        <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
          <!-- 将 gap-6 替换为 gap-2 或 gap-4 -->
          <div class="grid grid-cols-4 gap-4">
            <div class="flex items-center">
              <label class="mr-2" style="width: 4rem">异常类型</label>            <!-- 设置下拉框宽度 -->
              <n-select
                v-model:value="searchParams.ErrorType"
                :options="ErrorTypeOptions"
                placeholder="请选择"
                style="width: 150px;"
              />
            </div>
            <div class="flex items-center">
              <label class="mr-2" style="width: 4rem">货柜</label>            <!-- 设置下拉框宽度 -->
              <n-select
                v-model:value="searchParams.cabinetID"
                :options="cabinetOptions"
                placeholder="请选择"
                style="width: 150px;"
              />
            </div>

            <div class="flex items-center">
              <label class="mr-2" style="width: 4rem">处理方式</label>            <!-- 设置下拉框宽度 -->
              <n-select
                v-model:value="searchParams.handlingMethod"
                :options="typeOptions"
                placeholder="请选择"
                style="width: 150px;"
              />
            </div>

            <div class="flex items-center">
              <!-- 处理日期标签和日期选择器容器 -->
              <div class="flex items-center">
                <label class="mr-2" style="width: 4rem">处理日期</label>
                <!-- 修改 type 为 daterange -->
                <n-date-picker
                  v-model:value="searchParams.date"
                  type="daterange"
                  placeholder="请选择日期范围"
                  :disabled-date="disableFutureDate"
                  style="width: 265px;"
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
            <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
          </div>
        </n-form>
      </div>
      <!-- 添加刷新按钮 -->
      <div class="mt-2">
        <n-button type="primary" @click="refreshTable">刷新</n-button>
      </div>
      <!-- 表格区域 -->
      <div class="mt-4">
      <n-data-table :columns="columns" :data="tableData" />
      </div>
      <TablePaginate
        :total="pagination.totalItems"
        :page-size="pagination.pageSize"
        :current-page="pagination.currentPage"
        @page-change="handlePageChange"
      />
      <!-- 添加对话框组件 -->
      <HandleDialog
        v-model:visible="dialogVisible"
        :rowData="currentRow"
      />
      
      <!-- 说明查看对话框 -->
      <n-modal v-model:show="descriptionDialogVisible" preset="card" title="校正说明" style="width: 600px;">
        <n-textarea
          v-model:value="currentDescription"
          :rows="8"
          readonly
          placeholder="暂无说明内容"
        />
      </n-modal>
    </div>
  </template>
  
  <script setup lang="tsx">
  import { ref, h, onMounted } from 'vue';
  import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker, NModal, NCard, NInput as NTextarea } from 'naive-ui';
  import TablePaginate from '@/components/common/table-paginate.vue';
  import { paginateSize } from '@/settings/table-paginate';
  import HandleDialog from "./component/dialog.vue";
  import dayjs from 'dayjs';
  import { fetchCallInventoryErrorHandleRecordList } from '@/service/api/record';
  import { fetchUserSelectData } from '@/service/api/system';
  import { fetchCabinetSelectData } from '@/service/api/cabinet';

  
// 搜索参数类型定义
interface SearchParams {
  ErrorType: string| null;  
  handlingMethod: string| null;  
  cabinetID: number | null;
  date: [number, number] | null;
}

 // 搜索参数
const searchParams = ref<SearchParams>({
  ErrorType: null,
  handlingMethod: null,
  cabinetID:  null,
  date: null,
});
  
  
   // 异常类型选项
   const ErrorTypeOptions = ref([
    { label: "超量", value: "excess" },
    { label: "缺失", value: "shortage" },
    // 可根据实际情况添加更多选项
  ]);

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
}

//取用货柜选项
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
}

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  await fetchCabinetOptions();
  search();
});

   // 处理方式选项
   const typeOptions = ref([
    { label: "取走耗材", value: "takeAway" },
    { label: "修正记录", value: "correctRecord" },
    { label: "放回耗材", value: "return" },

    // 可根据实际情况添加更多选项
  ]);

  
  // 分页配置
  const pagination = ref({
    totalItems: 100,
    pageSize: paginateSize,
    currentPage: 1
  });
  
  const handlePageChange = (newPage: number) => {
    pagination.value.currentPage = newPage;
    search(); // 页码变化时重新搜索数据
  };
  
// 表格列配置
const columns = ref([
	{ title: "货柜名称", key: "cabinet.name" }, // 耗材的子编码标识
	{ title: "耗材名称", key: "name" }, // 耗材的名称
	{ title: "唯一码", key: "rfid" }, // 耗材的RFID唯一标识码
  {
    title: "异常类型", // 异常类型列
    key: "errorType",
    // 自定义渲染函数，将异常类型代码转换为中文显示
    render: (row: { errorType: 'excess' | 'shortage' }) => {
      const errorTypeMap = {
        'excess': '超量', // 超量异常类型
        'shortage': '缺失', // 缺失异常类型
      } as const; // 添加类型断言确保类型安全
      return h("span", errorTypeMap[row.errorType]); // 返回对应的中文显示
    },
  }, // 异常类型
  { title: "盘点时间", key: "callInventoryTime" }, // 盘点时间
	{
		title: "处理方式", // 处理方式列
		key: "handlingMethod",
		// 自定义渲染函数，将处理方式代码转换为中文显示
		render: (row: { handleType: 'takeAway' | 'correctRecord' | 'return' }) => {
            const statusMap = {
                'takeAway': '取走耗材', // 取走耗材处理方式
                'correctRecord': '修正记录', // 修正记录处理方式
                'return': '放回耗材', // 放回耗材处理方式
            }as const;  // 添加类型断言确保类型安全
            return h("span", statusMap[row.handleType] ); // 返回对应的中文显示
        },
	},
  { 
    title: "说明", 
    key: "description",
    render: (row: ApplicationRecordItem) => {
      return h(
        NButton,
        {
          type: 'info',
          size: 'small',
          onClick: () => handleViewDescription(row)
        },
        '查看'
      );
    }
  }, // 说明
  { title: "处理人员", key: "user.name" }, // 处理人姓名
  { title: "处理时间", key: "handleTime" }, // 处理时间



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
  description: string;
  type: string;
  result: string;
}


// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchCallInventoryErrorHandleRecordList({
      cabinet: searchParams.value.cabinetID ? { id: searchParams.value.cabinetID } as const : { id: 0 },
      errorType: searchParams.value.ErrorType as any,
      handleType: searchParams.value.handlingMethod as any,
      date: searchParams.value.date ? `${dayjs(searchParams.value.date[0]).format('YYYY-MM-DD')},${dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')}` : undefined,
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
    tableData.value = response.data.items;
    pagination.value.totalItems = response.data.total;
  } 
  catch (error) {
    console.error('获取盘点异常处理记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};
  
  // 重置方法
  const resetSearch = () => {
    searchParams.value = {
      ErrorType: null,
      handlingMethod: null,
      cabinetID: null,
      date: null,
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
// 定义说明查看对话框状态
const descriptionDialogVisible = ref(false);
// 当前查看的说明内容
const currentDescription = ref('');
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

// 处理查看说明点击
const handleViewDescription = (row: ApplicationRecordItem) => {
  // 设置当前说明内容，如果没有说明则显示模拟内容
  currentDescription.value = row.description || '这是一个模拟的校正说明内容。在本次盘点异常处理中，系统检测到库存数据与实际情况存在差异。经过人工核实和校正，已对相关数据进行了调整和修正，确保库存信息的准确性。处理过程严格按照标准操作流程执行。';
  descriptionDialogVisible.value = true;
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
  
  
 
  
