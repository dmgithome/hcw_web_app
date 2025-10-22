<template>
  <div>
    <!-- 添加标题和图标 -->
    <div class="flex items-center mb-4">
      <n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
      <h2 class="text-xl font-bold" style="font-size: 24px">新建申领单</h2>
    </div>
    <!-- 表格区域 -->
    <div class="table-container mt-4 relative">
      <!-- 添加提示文字 -->
      <div class="mb-4" style="font-size: 20px">
        申领耗材种类：{{ consumablesSummary.totalTypes }}种，总申领数： {{ consumablesSummary.totalQuantity }}
      </div>
      <!-- 将按钮移至表格右上方 -->
      <div class="button-container absolute top-0 right-0">
        <n-button type="primary" @click="addOutOfStockMaterial">添加缺货耗材</n-button>
        <n-button type="primary" style="margin-left: 10px" @click="addOtherMaterial">添加其他耗材</n-button>
        <a
          href="javascript:void(0)"
          class="text-link"
          style="
            margin-left: 10px;
            color: #2080f0;
            text-decoration: underline;
            --n-color-hover: #4098fc;
            --n-text-color-hover: #4098fc;
            font-size: 18px;
          "
          @click="jumpApplicationRecord"
        >
          申领记录
        </a>
      </div>
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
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
      <n-button type="primary" style="margin-left: 10px" @click="submitApplication">提交申领单</n-button>
    </div>
    <!-- 添加对话框组件 -->
    <Dialog
      :visible="dialogVisible"
      :row-data="selectedRowData"
      :parent-table-data="tableData"
      @update:visible="dialogVisible = $event"
      @cancel="dialogVisible = false"
      @confirm="handleAddConsumables"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, h, onMounted, computed, watch, onUnmounted } from 'vue';
import { NButton, NDataTable, NIcon, NInputNumber } from 'naive-ui';
import { ShoppingOutlined } from '@vicons/antd'; // 导入图标
// 分页相关导入 - 已注释掉
// import TablePaginate from '@/components/common/table-paginate.vue';
// import { paginateSize } from '@/settings/table-paginate';
import dayjs from 'dayjs';
import { useAuthStore } from '@/store';
import { fetchInventoryConsumables, createApplyOrder } from '@/service/api/apply';
import { createTableHeader } from '@/composables/table-header';
import Dialog from './component/dialog.vue'; // 导入对话框组件
// 引入 dayjs 库

// 添加props接收数据
const props = defineProps({
  selectedMaterial: {
    type: Object,
    default: () => ({})
  }
});

const authStore = useAuthStore();
// 定义对话框显示状态
const dialogVisible = ref(false);
// 定义传递给对话框的行数据
const selectedRowData = ref({});
// 表格列配置
const columns = ref([
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    render: (row: any, index: number) => index + 1
  },
  {
    title: () => createTableHeader('耗材子编码'),
    key: 'code'
  },
  {
    title: () => createTableHeader('耗材名称'),
    key: 'name'
  },
  {
    title: () => createTableHeader('规格型号'),
    key: 'spec'
  },
  {
    title: () => createTableHeader('单位'),
    key: 'unit'
  },

  {
    title: () => createTableHeader('申领数量'),
    key: 'applyQuantity',
    render: row => {
      return h(NInputNumber, {
        value: row.applyQuantity,
        'onUpdate:value': value => {
          const unit = row.sellPkgUnitNum || 1;
          // 四舍五入到最小单位的整数倍
          const validValue = value ? Math.max(1, Math.round(value / unit) * unit) : 1;
          // 确保最终值是最小单位的整数倍
          row.applyQuantity = validValue;
          updateConsumablesSummary();
        },
        step: row.sellPkgUnitNum || 1, // 设置步长为最小单位值
        min: 1,
        controlsPosition: 'both',
        style: 'width: 100px;'
      });
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render(row: any) {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: () => handleApplyStock(row)
        },
        '移除'
      );
    }
  }
]);
// 表格数据
const tableData = ref<any[]>([]);
// 耗材统计信息
const consumablesSummary = ref({
  totalTypes: 0,
  totalQuantity: 0
});

const userId = computed(() => authStore.userInfo?.userId);

watch(
  () => props.selectedMaterial,
  (newVal: any) => {
    if (newVal) {
      //  判断newVal 是否是数组
      if (Array.isArray(newVal)) {
        newVal.forEach((item: any) => {
          addMaterialToTable(item);
        });
      } else {
        addMaterialToTable(newVal);
      }
    }
  },
  {
    immediate: true
  }
);

function addMaterialToTable(material: any) {
  const exists = tableData.value.some(item => item.code === material.code);
  if (!exists) {
    tableData.value.push({
      ...material,
      applyQuantity: material.applyQuantity || 1 // 默认申领数量为1
    });
    updateConsumablesSummary();
  }
}

function jumpApplicationRecord() {
  emit('apply-stock', { type: 'record_apply', isRecordValue: 7 });
}

// 初始化统计信息
onMounted(() => {
  updateConsumablesSummary();
});

onUnmounted(() => {
  emit('clear-stock');
});

// 添加缺货耗材方法
const addOutOfStockMaterial = async () => {
  try {
    const response = await fetchInventoryConsumables();
    console.log('response:', response);

    // 修正：按照成功案例，应该访问 response.data.items
    if (response && response.data && Array.isArray(response.data)) {
      if (response.data.length === 0) {
        window.$message?.warning('暂无缺货耗材');
        return;
      }
      // 使用handleAddConsumables处理数据，合并重复项
      handleAddConsumables(response.data);
    } else {
      window.$message?.info('暂无缺货耗材');
    }
  } catch (error) {
    console.error('获取货柜数据失败:', error);
  }
};

// 添加其他耗材方法
const addOtherMaterial = () => {
  // 这里可以添加实际的添加其他耗材逻辑
  dialogVisible.value = true; // 显示对话框
};
// 更新申领耗材种类和总申领数统计
function updateConsumablesSummary() {
  const totalTypes = tableData.value.length;
  const totalQuantity = tableData.value.reduce((sum, item) => sum + Number(item.applyQuantity || 0), 0);

  // 更新页面上的统计信息
  consumablesSummary.value.totalTypes = totalTypes;
  consumablesSummary.value.totalQuantity = totalQuantity;
}

// 清空申领单方法
const clearApplication = () => {
  tableData.value = [];
  // 更新统计信息
  updateConsumablesSummary();
};

// 修改 handleApplyStock 函数
function handleApplyStock(row: Record<string, any>) {
  // 过滤掉当前行的数据，使用正确的字段名进行比较
  // 根据表格列配置，耗材子编码字段显示为'code'，但数据中可能是'subCode'或'code'
  tableData.value = tableData.value.filter(item => (item.subCode || item.code) !== (row.subCode || row.code));
  // 更新统计信息
  updateConsumablesSummary();
}

// 提交申领单方法
const submitApplication = async () => {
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
      userID: Number(userId.value), // 申领人ID
      timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss') // 申领时间
    };
    // 调用API创建申领单
    const response = await createApplyOrder(applyOrderData);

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
    const existingItemIndex = tableData.value.findIndex(
      item =>
        item.subCode === newItem.subCode &&
        item.name === newItem.name &&
        item.spec === newItem.spec &&
        item.unit === newItem.unit
    );

    // 如果找到相同的耗材，则跳过不添加（避免重复添加和累加申领数量）
    if (existingItemIndex !== -1) {
      // 不进行任何操作，直接跳过
    } else {
      // 如果不存在相同的耗材，则直接添加新行
      // 确保新添加的耗材有申领数量字段，如果没有则默认为1
      if (newItem.applyQuantity === undefined) {
        newItem.applyQuantity = 1;
      }

      // 添加到表格数据中
      tableData.value.push(newItem);
    }
  });

  // 更新申领耗材种类和总申领数统计
  updateConsumablesSummary();
};
const emit = defineEmits(['clear-stock', 'goToRecordQuery', 'apply-stock']);
</script>

<style scoped>
.button-container {
  margin-bottom: 20px;
}

.table-container {
  position: relative;
}
</style>
