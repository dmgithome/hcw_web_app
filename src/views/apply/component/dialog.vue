<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">添加其他耗材</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>
			<!-- 修改为 flex 布局 -->
			<div class="grid grid-cols-5 gap-4 mb-4">
				<div class="flex items-center">
					<span class="mr-6">耗材子编码:</span>
					<n-input v-model:value="searchParams.code" placeholder="耗材子编码" style="width: 120px;" />
				</div>
				<div class="flex items-center">
					<span class="mr-4">耗材名称:</span>
					<n-input v-model:value="searchParams.name" placeholder="耗材名称" style="width: 120px;" />
				</div>
				<div class="flex items-center">
					<span class="mr-4">规格型号:</span>
					<n-input v-model:value="searchParams.spec" placeholder="规格型号" style="width: 120px;" />
				</div>
				<div class="flex items-center">
					<span class="mr-4">生产厂家:</span>
					<n-input v-model:value="searchParams.manufacturer" placeholder="生产厂家" style="width: 120px;" />
				</div>
				<div class="flex items-center">
					<span class="mr-3">品牌:</span>
					<n-input v-model:value="searchParams.brand" placeholder="品牌" style="width: 120px;" />
				</div>
			</div>
			<!-- 将查询和重置按钮移动到表格上方并右对齐 -->
			<div class="flex justify-end mb-4">
				<n-button @click="handleReset">重置</n-button>
				<n-button type="primary" style="margin-left: 10px" @click="search">查询</n-button>
			</div>
			<n-data-table :columns="columns" :row-key="row => row.id"  :data="tableData" @update:checked-row-keys="handleCheck" />
		</n-card>
		 <!-- 添加分页组件 -->
		 <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
    <!-- 添加居中的确定按钮 -->
    <div class="flex justify-center mt-4">
      <n-button type="primary" @click="handleConfirm">确定</n-button>
    </div>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h, onMounted, computed } from "vue";
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import type { DataTableColumns } from 'naive-ui'
import { fetchConsumableDictionaryList, Type } from '@/service/api/dictionary';
// 新增代码（假设使用Pinia）
import { useAuthStore } from '@/store';
const authStore = useAuthStore();
const userId = computed(() => authStore.userInfo?.userId);


// 搜索参数类型定义
interface SearchParams {
  code: string| null;
  name: string| null;
  spec: string| null;
  manufacturer: string| null;
  brand: string| null;

}

// 初始化搜索参数
const searchParams = ref<SearchParams>({
  code: null,
  name: null,
  spec: null,
  manufacturer: null,
  brand: null,
});
// 在组件挂载时调用search方法
onMounted(async () => {
  search();
});

interface FormData {
	user: string;
	type: string;
	applicationNumber: string;
	applicationResults: string;
    listTime: string;
	items: Array<{
		subCode: string;
		name: string;
		spec: string;
		manufacturer: string;
		brand: string;
		unit: string;
		uniqueCode: string;
		batchNumber: string;
		quantity: number;
	}>;
}

const props = defineProps<{
	visible: boolean;
	rowData: Record<string, any>;
}>();

const emit = defineEmits<{
	(e: "update:visible", value: boolean): void;
	(e: "submit", payload: FormData): void;
	(e: "cancel"): void;
	(e: "confirm", selected: ConsumablesItem[]): void; // 新增事件
}>();

const formData = ref<FormData>({
	user: '',
	applicationNumber: '',
	applicationResults: '',
	type: '',
    listTime: '',
	items: []
});



// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

// 表格字段定义
type ConsumablesItem = {
  id: number;
  subCode: string;
  name: string;	
  spec: string;	
  manufacturer: string;
  brand: string;
  unit: string;
  batch: string;
  packageSpec: string;
  packageUnit: string;
  packageContent: number;
  
}

// 表格列定义

const columns = ref<DataTableColumns<ConsumablesItem>>([
      { type: 'selection' },
    { title: '耗材子编码', key: 'subCode' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'specifiacation' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '品牌', key: 'brand' },
    { title: '单位', key: 'unit' },
    { title: '销售包装规格', key: 'sellPkgSpec' },
    { title: '销售包装单位', key: 'sellPkgUnit' },
    { title: '销售包装数量', key:'sellPkgUnitNum' },
    ]);


// 表格数据
const tableData = ref<any[]>([]);





// 定义查询方法
const search = async () => {
  console.log('执行查询操作，查询参数：', searchParams.value);
  try {
    const response = await fetchConsumableDictionaryList({
      //左侧的变量名需要和api.d.ts中定义的一样
      code: searchParams.value.code,
      name: searchParams.value.name,
      spec: searchParams.value.spec,
      manufacturer: searchParams.value.manufacturer,
      brand: searchParams.value.brand,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      type: Type.Enable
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
  } 
  catch (error) {
    console.error('获取取用记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }

};

// 选中数据存储
const selectedRows = ref<ConsumablesItem[]>([]);

// 处理选中行
const handleCheck = (keys: (string | number)[]) => {
    checkedRowKeys.value = keys as string[];
    // 同步存储完整行数据
    selectedRows.value = tableData.value.filter(item => 
        checkedRowKeys.value.includes(String(item.id))
    );
};

// 确认选择
const handleConfirm = () => {
    console.log('当前选中的行键:', checkedRowKeys.value); // 打印选中的行键
    console.log('表格数据:', tableData.value); // 打印表格数据
    const selected = tableData.value.filter(item => {
        const idStr = String(item.id);
        console.log(`尝试匹配行键: ${idStr}，当前选中行键列表: ${checkedRowKeys.value}`);
        return checkedRowKeys.value.includes(idStr);
    });
    console.log('选中行的数据:', selected); // 打印选中行的数据
    emit('confirm', selected);
    emit('update:visible', false);
    checkedRowKeys.value = []; // 清空选中
};


// 定义重置方法
const handleReset = () => {
  searchParams.value = {
	code: null,
	name: null,
	spec: null,
	manufacturer: null,
	brand: null,
  };
  console.log('执行重置操作');
  // 这里可以添加实际的重置逻辑
};
// 分页配置
const pagination = ref({
  totalItems: 100,
  pageSize: paginateSize,
  currentPage: 1
});

// 处理分页变化
const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
};




const handleCancel = () => {
    emit('update:visible', false);
    emit('cancel');
};
</script>

<style>
/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>
