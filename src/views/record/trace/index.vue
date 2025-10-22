<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <div class="flex items-center">
          <label class="mr-2" style="width: 4rem">唯一码</label>
          <n-input v-model:value="searchParams.rfid" placeholder="请输入" style="width: 180px" />
          <n-button type="primary" class="ml-4" @click="search">查询</n-button>
          <n-button type="primary" style="margin-left: 10px" @click="resetSearch">重置</n-button>
        </div>
      </n-form>
    </div>
    <!-- 添加描述组件 -->
    <n-descriptions :column="4" label-placement="top" style="font-size: 18px">
      <n-descriptions-item label="耗材子编码">
        {{ consumableInfo.code }}
      </n-descriptions-item>
      <n-descriptions-item label="耗材名称">
        {{ consumableInfo.name }}
      </n-descriptions-item>
      <n-descriptions-item label="规格型号">
        {{ consumableInfo.spec }}
      </n-descriptions-item>
      <n-descriptions-item label="生产厂家">
        {{ consumableInfo.manufacturer }}
      </n-descriptions-item>
      <n-descriptions-item label="品牌">
        {{ consumableInfo.brand }}
      </n-descriptions-item>
      <n-descriptions-item label="单位">
        {{ consumableInfo.unit }}
      </n-descriptions-item>
      <n-descriptions-item label="唯一码">
        {{ consumableInfo.rfid }}
      </n-descriptions-item>
      <n-descriptions-item label="批号">
        {{ consumableInfo.batch }}
      </n-descriptions-item>
    </n-descriptions>

    <!-- 表格区域 -->
    <div class="mt-4">
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
    </div>
    <!-- 暂时注释掉分页组件，因为接口不返回分页信息 -->
    <!-- <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
      :current-page="pagination.currentPage" @page-change="handlePageChange" /> -->
    <!-- 添加对话框组件 -->
    <HandleDialog v-model:visible="dialogVisible" :row-data="currentRow" />
  </div>
</template>

<script setup lang="tsx">
import { ref } from 'vue';
// 暂时注释掉分页相关导入，因为接口不返回分页信息
// import TablePaginate from '@/components/common/table-paginate.vue';
// import { paginateSize } from '@/settings/table-paginate';
import { fetchSearchByrfidList } from '@/service/api/record';
import { createTableHeader } from '@/composables/table-header';

// 搜索参数类型定义
interface SearchParams {
  rfid: string;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  rfid: ''
});

// 暂时注释掉分页配置，因为接口不返回分页信息
// const pagination = ref({
//   totalItems: 0,
//   pageSize: paginateSize,
//   currentPage: 1
// });

// const handlePageChange = (newPage: number) => {
//   console.log('当前页码:', newPage);
//   pagination.value.currentPage = newPage;
//   search();
// };

// 表格列配置
// 修改表格列配置
const columns = ref([
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    // 为 row 参数指定 any 类型，解决隐式 any 类型的问题
    render: (row: any, index: any) => index + 1
  },
  {
    title: () => createTableHeader('操作时间'),
    // 假设使用开门时间作为操作时间，可根据实际情况修改
    key: 'date'
  },
  {
    title: () => createTableHeader('操作人'),
    key: 'userName'
  },
  {
    title: () => createTableHeader('操作类型'),
    key: 'type',
    render: row => {
      const typeMap = {
        take: '取用',
        return: '归还',
        inbound: '入库',
        outbound: '出库',
        pending: '待上架入库'
      };
      // 为确保类型安全，先将 row.type 类型断言为 keyof typeof typeMap
      const typeKey = row.type as keyof typeof typeMap;
      return typeMap[typeKey] || row.type;
    }
  },
  {
    title: () => createTableHeader('操作货柜'),
    key: 'cabinetName'
  },
  {
    title: () => createTableHeader('操作记录单据编号'),
    key: 'orderNo'
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 添加耗材信息变量
const consumableInfo = ref<{
  batch: string;
  brand: string;
  code: string;
  manufacturer: string;
  name: string;
  rfid: string;
  spec: string;
  unit: string;
  [key: string]: string; // 添加索引签名，允许使用字符串索引访问
}>({
  batch: '',
  brand: '',
  code: '',
  manufacturer: '',
  name: '',
  rfid: '',
  spec: '',
  unit: ''
});

// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchSearchByrfidList({
      rfid: searchParams.value.rfid
    });
    // 检查响应是否包含错误
    if (response.error) {
      // 存在错误，清空数据
      tableData.value = [];
      // pagination.value.totalItems = 0; // 暂时注释掉分页相关代码
      // 清空耗材信息
      Object.keys(consumableInfo.value).forEach(key => {
        consumableInfo.value[key] = '';
      });
      return;
    }

    // 更新耗材信息
    if (response.data) {
      consumableInfo.value.batch = response.data.batch || '';
      consumableInfo.value.brand = response.data.brand || '';
      consumableInfo.value.code = response.data.code || '';
      consumableInfo.value.manufacturer = response.data.manufacturer || '';
      consumableInfo.value.name = response.data.name || '';
      consumableInfo.value.rfid = response.data.rfid || '';
      consumableInfo.value.spec = response.data.spec || '';
      consumableInfo.value.unit = response.data.unit || '';
    }

    // 更新表格数据和分页信息
    console.log('接口返回 items:', response.data.items);
    tableData.value = response.data.items;
  } catch (error) {
    console.error('获取唯一码记录列表失败:', error);
    tableData.value = [];
    // pagination.value.totalItems = 0; // 暂时注释掉分页相关代码
    // 清空耗材信息
    Object.keys(consumableInfo.value).forEach(key => {
      consumableInfo.value[key] = '';
    });
  }
};

// 重置方法，只重置唯一码并清空耗材信息
const resetSearch = () => {
  searchParams.value = {
    rfid: ''
  };
  // 清空耗材信息
  Object.keys(consumableInfo.value).forEach(key => {
    consumableInfo.value[key] = '';
  });
  // 清空表格数据
  tableData.value = [];
  // pagination.value.totalItems = 0; // 暂时注释掉分页相关代码
};

// 删除设置日期相关方法

// 定义对话框显示状态和当前行数据
const dialogVisible = ref(false);
const currentRow = ref({});
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
.n-descriptions {
  --n-label-width: 6rem;
}
</style>
