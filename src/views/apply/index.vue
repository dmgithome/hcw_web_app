<template>
  <div>
    <!-- 添加标题和图标 -->
    <div class="flex items-center mb-4">
      <n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
      <h2 class="text-xl font-bold">新建申领单</h2>
    </div>
    <!-- 表格区域 -->
    <div class="table-container mt-4 relative">
      <!-- 添加提示文字 -->
      <div class="mb-4">申领耗材种类：{{ consumablesSummary.totalTypes }}种，总申领数： {{ consumablesSummary.totalQuantity }}</div>
      <!-- 将按钮移至表格右上方 -->
      <div class="button-container absolute top-0 right-0">
        <n-button type="primary" @click="addOutOfStockMaterial">添加缺货耗材</n-button>
        <n-button type="primary" style="margin-left: 10px;" @click="addOtherMaterial">添加其他耗材</n-button>
      </div>
      <n-data-table :columns="columns" :data="tableData" />
    </div>
    <!-- 添加分页组件 - 已注释掉 -->
    <!-- <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    /> -->
    <!-- 添加清空和提交按钮 -->
    <div class="button-container mt-4 flex justify-end">
      <n-button @click="clearApplication">清空申领单</n-button>
      <n-button type="primary" style="margin-left: 10px;" @click="submitApplication">提交申领单</n-button>
    </div>
    <!-- 添加对话框组件 -->
    <Dialog 
      :visible="dialogVisible" 
      :rowData="selectedRowData" 
      @update:visible="dialogVisible = $event"
      @cancel="dialogVisible = false"
      @confirm="handleAddConsumables" 
    />
  </div>
</template>

<script setup lang="ts">
import { ref, h, onMounted, computed } from 'vue';
import { NButton, NDataTable, NIcon } from 'naive-ui';
import { ShoppingOutlined } from '@vicons/antd'; // 导入图标
// 分页相关导入 - 已注释掉
// import TablePaginate from '@/components/common/table-paginate.vue';
// import { paginateSize } from '@/settings/table-paginate';
import Dialog from './component/dialog.vue'; // 导入对话框组件
import { NInputNumber } from 'naive-ui';
import { fetchInventoryConsumables, createApplyOrder } from '@/service/api/apply';

// 新增代码（假设使用Pinia）
import { useAuthStore } from '@/store';
const authStore = useAuthStore();
const userId = computed(() => authStore.userInfo?.userId);

// 定义对话框显示状态
const dialogVisible = ref(false);
// 定义传递给对话框的行数据
const selectedRowData = ref({});



// 表格列配置
const columns = ref([
  {
    title: '序号',
    key: 'index',
    render: (row: any, index: number) => index + 1
  },
  {
    title: '耗材子编码',
    key: 'code'
  },
  {
    title: '耗材名称',
    key: 'name'
  },
  {
    title: '规格型号',
    key: 'spec'
  },
  {
    title: '单位',
    key: 'unit'
  },

  {
    title: '申领数量',
    key: 'applyQuantity',
    render: (row) => {
      return h(NInputNumber, {
        value: row.applyQuantity,
        'onUpdate:value': (value) => {
          row.applyQuantity = value;
          // 当申领数量发生变化时，同步更新总申领数统计
          updateConsumablesSummary();
        },
        controlsPosition: 'both', // 将按钮放在两侧
        style: 'width: 100px;' // 设置组件宽度，可根据需求调整
      });
    }
  },
  {
    title: "操作",
    key: "actions",
    render(row: any) {
      return h(
        NButton,
        {
          type: "primary",
          onClick: () => handleApplyStock(row),
        },
        "移除",
      );
    },
  },
]);

// 表格数据
const tableData = ref<any[]>([]);


// 耗材统计信息
const consumablesSummary = ref({
  totalTypes: 0,
  totalQuantity: 0
});

// 初始化统计信息
onMounted(() => {
  updateConsumablesSummary();
});

// 分页配置 - 已注释掉
// const pagination = ref({
//   totalItems: 100,
//   pageSize: paginateSize,
//   currentPage: 1
// });

// 处理分页变化 - 已注释掉
// const handlePageChange = (newPage: number) => {
//   console.log('当前页码:', newPage);
//   pagination.value.currentPage = newPage;
//   // 这里执行数据加载逻辑
// };

// 添加缺货耗材方法
const addOutOfStockMaterial = async () => {
  console.log('执行添加缺货耗材逻辑');
  try {
    const response = await fetchInventoryConsumables();
    console.log('fetchInventoryConsumables返回的完整响应:', response);
    
    // 修正：按照成功案例，应该访问 response.data.items
    if (response && response.data && response.data.items && Array.isArray(response.data.items)) {
      console.log('准备处理的items数据:', response.data.items);
      
      // 使用handleAddConsumables处理数据，合并重复项
      handleAddConsumables(response.data.items);
    } else {
      console.log('响应数据格式不正确或items为空:', response);
      console.log('response.data:', response?.data);
      console.log('response.data.items:', response?.data?.items);
    }
  } catch (error) {
    console.error('获取货柜数据失败:', error);
  }
};

// 添加其他耗材方法
const addOtherMaterial = () => {
  console.log('执行添加其他耗材逻辑');
  // 这里可以添加实际的添加其他耗材逻辑
  dialogVisible.value = true; // 显示对话框
};



// 更新申领耗材种类和总申领数统计
const updateConsumablesSummary = () => {
    const totalTypes = tableData.value.length;
    const totalQuantity = tableData.value.reduce((sum, item) => sum + Number(item.applyQuantity || 0), 0);
    
    // 更新页面上的统计信息
    consumablesSummary.value.totalTypes = totalTypes;
    consumablesSummary.value.totalQuantity = totalQuantity;
    
    console.log(`申领耗材种类：${totalTypes}种，总申领数：${totalQuantity}`);
};

// 清空申领单方法
const clearApplication = () => {
    console.log('执行清空申领单逻辑');
    tableData.value = [];
    // 更新统计信息
    updateConsumablesSummary();
};

// 修改 handleApplyStock 函数
function handleApplyStock(row: Record<string, any>) {
    // 过滤掉当前行的数据
    tableData.value = tableData.value.filter(item => item.subCode !== row.subCode);
    console.log("已移除行数据:", row);
    // 更新统计信息
    updateConsumablesSummary();
}

// 提交申领单方法
const submitApplication = async () => {
  console.log('执行提交申领单逻辑，表格数据:', tableData.value);
  
  // 检查是否有申领数据
  if (tableData.value.length === 0) {
    window.$message?.warning('请先添加申领耗材');
    return;
  }
  
  // 检查用户ID是否存在
  if (!userId.value) {
    window.$message?.error('用户信息获取失败，请重新登录');
    return;
  }
  
  try {
    // 构造申领单数据
    const applyOrderData: CabinetManagement.CreateApplyOrderRequest = {
      number: consumablesSummary.value.totalQuantity, // 总申领数量
      suppliesList: tableData.value.map(item => ({
        code: item.subCode || item.code, // 耗材子编码
        num: Number(item.applyQuantity) || 0 // 申领数量
      })),
      type: 'manual' as CabinetManagement.ApplyType, // 手动申领
      userID: Number(userId.value) // 申领人ID
    };
    
    console.log('准备提交的申领单数据:', applyOrderData);
    
    // 调用API创建申领单
    const response = await createApplyOrder(applyOrderData);
    
    console.log('API响应:', response);
    
    // 检查响应状态
    // 根据实际API响应结构：{"status":200,"message":"请求成功","data":"申领单提交成功"}
    // 使用类型断言解决 TypeScript 类型检查问题
    const apiResponse = response as any as CabinetManagement.Response;
    if (apiResponse?.status === 200) {
      window.$message?.success('提交成功');
      // 清空申领单
      clearApplication();
    } 
  } catch (error) {
    console.error('提交申领单失败:', error);
    window.$message?.error('提交失败，请稍后重试');
  }
};

// 处理添加耗材
// 适配器函数：处理表格数据的更新和合并
// 如果新添加的耗材与已有耗材的子编码、名称、规格型号、单位相同，则合并数据并累加申领数量
// 否则直接添加新行
const handleAddConsumables = (selected: any[]) => {
    // 对每个选中的耗材进行处理
    selected.forEach(newItem => {
        // 查找表格中是否已存在相同的耗材
        const existingItemIndex = tableData.value.findIndex(item => 
            item.subCode === newItem.subCode && 
            item.name === newItem.name && 
            item.spec === newItem.spec && 
            item.unit === newItem.unit
        );
        
        // 如果找到相同的耗材，则合并数据并累加申领数量
        if (existingItemIndex !== -1) {
            // 获取已存在的耗材
            const existingItem = tableData.value[existingItemIndex];
            
            // 累加申领数量（确保申领数量是数字类型）
            const currentQuantity = Number(existingItem.applyQuantity) || 0;
            const newQuantity = Number(newItem.applyQuantity) || 0;
            existingItem.applyQuantity = currentQuantity + newQuantity;
            
            // 更新其他可能需要更新的字段
            // 货柜库存直接显示（如果新数据中有更新的库存信息）
            if (newItem.stock !== undefined) {
                existingItem.stock = newItem.stock;
            }
            
            console.log(`合并耗材: ${newItem.name}, 累计申领数量: ${existingItem.applyQuantity}`);
        } else {
            // 如果不存在相同的耗材，则直接添加新行
            // 确保新添加的耗材有申领数量字段，如果没有则默认为1
            if (newItem.applyQuantity === undefined) {
                newItem.applyQuantity = 1;
            }
            
            // 添加到表格数据中
            tableData.value.push(newItem);
            console.log(`添加新耗材: ${newItem.name}, 申领数量: ${newItem.applyQuantity}`);
        }
    });
    
    // 更新申领耗材种类和总申领数统计
    updateConsumablesSummary();
};
</script>

<style scoped>
.button-container {
  margin-bottom: 20px;
}
.table-container {
  position: relative;
}
</style>