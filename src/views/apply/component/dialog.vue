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
			<n-data-table 
			  :columns="columns" 
			  :row-key="row => String(row.id)"  
        :checked-row-keys="checkedRowKeys"
			  :data="tableData" 
			  @update:checked-row-keys="handleCheck" 
			  :default-checked-row-keys="checkedRowKeys"
			  :single-line="false"
			  :row-props="rowProps"
			/>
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
      <!-- 调试按钮已移除 -->
    </div>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch, h, onMounted } from "vue";
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import type { DataTableColumns } from 'naive-ui'
import { fetchLocalConsumableDictionaryList, Type } from '@/service/api/dictionary';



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
  console.log('组件挂载，初始化数据...');
  // 初始化选中状态
  checkedRowKeys.value = [];
  selectedRows.value = [];
  // 加载数据
  await search();
  console.log('初始数据加载完成');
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
	parentTableData?: any[]; // 新增：父组件的表格数据，用于对比耗材子编码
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
// checkedRowKeys 用于存储选中行的 id，这样即使翻页后，也能通过 id 找到之前选中的行
const checkedRowKeys = ref<string[]>([]);

// 调试选中状态
const debugSelection = () => {
  console.log('===== 调试选中状态 =====');
  console.log('选中的行键数量:', checkedRowKeys.value.length);
  console.log('选中的行键:', checkedRowKeys.value);
  console.log('选中的行数据数量:', selectedRows.value.length);
  console.log('选中的行数据:', selectedRows.value);
  
  // 检查当前页面中的选中行
  const currentPageSelected = tableData.value.filter(item => 
    checkedRowKeys.value.includes(String(item.id))
  );
  console.log('当前页面中的选中行数量:', currentPageSelected.length);
  console.log('当前页面中的选中行:', currentPageSelected);
  
  // 检查其他页面中的选中行
  const otherPagesSelected = selectedRows.value.filter(item => 
    !tableData.value.some(row => String(row.id) === String(item.id))
  );
  console.log('其他页面中的选中行数量:', otherPagesSelected.length);
  console.log('其他页面中的选中行:', otherPagesSelected);
  console.log('===== 调试结束 =====');
};


// 处理选中行
// 当用户选中或取消选中表格行时，这个函数会被调用
// 它会更新 checkedRowKeys 和 selectedRows，确保即使翻页后，选中状态也不会丢失
const handleCheck = (keys: (string | number)[]) => {
    console.log('选中行变化，新的选中键:', keys);
    
    // 将所有键转换为字符串类型，确保类型一致性
    checkedRowKeys.value = keys.map(key => String(key));
    
    // 打印当前页面的数据，用于调试
    console.log('当前页面的表格数据:', tableData.value);
    
    // 更新当前页面的选中行数据
    const currentPageSelected = tableData.value.filter(item => 
        checkedRowKeys.value.includes(String(item.id))
    );
    console.log('当前页面选中的数据:', currentPageSelected);
    
    // 保留其他页面已选中但当前页面不存在的数据
    const otherPagesSelected = selectedRows.value.filter(item => 
        !tableData.value.some(row => String(row.id) === String(item.id))
    );
    console.log('其他页面选中的数据:', otherPagesSelected);
    
    // 合并当前页面和其他页面的选中数据
    selectedRows.value = [...otherPagesSelected, ...currentPageSelected];
    
    console.log('更新后的 selectedRows 长度:', selectedRows.value.length);
    console.log('更新后的 selectedRows 内容:', JSON.stringify(selectedRows.value));
};

// 表格字段定义
type ConsumablesItem = {
  id: number;
  subCode: string;
  name: string;	
  specifiacation: string;	
  manufacturer: string;
  brand: string;
  unit: string;
  batch?: string;
  packageSpec?: string;
  packageUnit?: string;
  packageContent?: number;
  stock?: number; // 货柜库存
  applyQuantity?: number; // 申领数量
  sellPkgSpec?: string; // 销售包装规格
  sellPkgUnit?: string; // 销售包装单位
  sellPkgUnitNum?: number; // 销售包装数量
}

// 表格列定义

const columns = ref<DataTableColumns<ConsumablesItem>>([{
    type: 'selection',
    multiple: true,
    disabled: (row) => false, // 所有行都可选
    options: ['none', 'all']
  },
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
    const response = await fetchLocalConsumableDictionaryList({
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
    
    // 确保每个项目都有唯一的 id
    // 使用类型断言告诉 TypeScript response.data.items 中的项目有 id 属性
    tableData.value = response.data.items.map(item => ({
    ...item,
    id: String((item as any).id) // 使用类型断言确保可以访问 id 属性
    }));
    
    pagination.value.totalItems = response.data.total;
    
    // 在数据加载完成后，检查当前页面中是否有已选中的行
    // 这确保了在搜索或翻页后，表格能够正确显示选中状态
    console.log('检查当前页面中的选中行...');
    const currentPageIds = tableData.value.map(item => String(item.id));
    const selectedIds = checkedRowKeys.value.filter(id => currentPageIds.includes(id));
    console.log('当前页面中的选中行ID:', selectedIds);
    
    // 确保 selectedRows 中包含当前页面中已选中行的完整数据
    selectedIds.forEach(id => {
      const rowData = tableData.value.find(item => String(item.id) === id);
      if (rowData && !selectedRows.value.some(item => String(item.id) === id)) {
        selectedRows.value.push(rowData);
      }
    });
    
    // 新增：对比父组件表格数据，自动选中已存在的耗材子编码
    if (props.parentTableData && props.parentTableData.length > 0) {
      console.log('开始对比父组件表格数据，自动选中已存在的耗材子编码...');
      
      // 获取父组件中已存在的耗材子编码列表
      const parentSubCodes = props.parentTableData.map(item => item.subCode || item.code).filter(Boolean);
      console.log('父组件中的耗材子编码列表:', parentSubCodes);
      
      // 遍历当前页面的表格数据，检查是否存在于父组件中
      tableData.value.forEach(item => {
        const itemSubCode = item.subCode;
        if (itemSubCode && parentSubCodes.includes(itemSubCode)) {
          const itemId = String(item.id);
          
          // 如果该项目的耗材子编码在父组件中存在，且当前未被选中，则自动选中
          if (!checkedRowKeys.value.includes(itemId)) {
            console.log(`自动选中耗材子编码: ${itemSubCode}, 耗材名称: ${item.name}`);
            checkedRowKeys.value.push(itemId);
            
            // 同时添加到 selectedRows 中
            if (!selectedRows.value.some(selectedItem => String(selectedItem.id) === itemId)) {
              selectedRows.value.push(item);
            }
          }
        }
      });
      
      console.log('自动选中完成，当前选中的行键:', checkedRowKeys.value);
      console.log('自动选中完成，当前选中的行数据数量:', selectedRows.value.length);
    }
    
    console.log('更新后的 selectedRows 长度:', selectedRows.value.length);
  } 
  catch (error) {
    console.error('获取取用记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 选中数据存储
// selectedRows 用于存储选中行的完整数据，这样在确认时可以直接使用
const selectedRows = ref<ConsumablesItem[]>([]);

// 确认选择
// 当用户点击确定按钮时，这个函数会被调用
// 它会将选中的数据通过 emit('confirm') 传递给父组件 index.vue
// 父组件通过 handleAddConsumables 函数接收这些数据并添加到表格中
const handleConfirm = () => {
    console.log('确认按钮点击，当前选中的行键数量:', checkedRowKeys.value.length);
    console.log('确认按钮点击，当前选中的行键:', checkedRowKeys.value);
    console.log('确认按钮点击，已选中的所有行数据数量:', selectedRows.value.length);
    
    // 修改：即使没有选中任何数据，也允许用户点击确定返回父组件
    // 如果没有选中数据，传递空数组给父组件
    let selected: any[] = [];
    
    if (selectedRows.value.length > 0) {
        // 直接使用 selectedRows 中的数据，确保包含所有页面的选中数据
        selected = selectedRows.value.map(item => {
            // 确保数据字段与 index.vue 表格所需字段一致
            const formattedItem = {
                id: item.id,
                code: item.subCode,
                name: item.name,
                spec: item.specifiacation,
                manufacturer: item.manufacturer,
                brand: item.brand,
                unit: item.unit,
                stock: item.stock || 0, // 默认库存为0
                applyQuantity: 1 // 默认申领数量为1
            };
            console.log('格式化后的行数据:', formattedItem);
            return formattedItem;
        });
    }
    
    console.log('选中行的数据数量:', selected.length);
    console.log('选中行的数据:', selected);
    
    // 传递数据给父组件（可能是空数组）
    emit('confirm', selected as unknown as ConsumablesItem[]);
    emit('update:visible', false);
    
    // 清空选中状态和数据
    checkedRowKeys.value = [];
    selectedRows.value = [];
    console.log('已清空选中状态');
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
// 当用户切换页码时，这个函数会被调用
// 它会更新当前页码，并执行数据加载逻辑
// 由于我们改进了 selectedRows 的存储方式，翻页后已选中的数据不会丢失
const handlePageChange = (newPage: number) => {
  console.log('页码变化，新页码:', newPage);
  pagination.value.currentPage = newPage;
  // 执行数据加载逻辑
  search();
  
  // 注意：在数据加载完成后，表格会自动根据 checkedRowKeys 显示选中状态
  // 因为我们在 handleCheck 中保留了所有页面的选中状态
};




// 定义行属性函数，用于设置表格行的样式
// 移除onClick事件，避免与表格内置选中机制冲突
// 表格的选中状态完全由 :checked-row-keys 和 @update:checked-row-keys 管理
const rowProps = (row: ConsumablesItem) => {
    return {
        style: {
            cursor: 'pointer' // 鼠标悬停时显示指针
        }
        // 注释：移除了onClick事件，因为它与表格内置的选中机制产生冲突
        // 现在选中状态完全由表格的 :checked-row-keys 绑定和 handleCheck 函数管理
    };
};

// 监听对话框可见性变化
// 当对话框关闭时，清空选中状态
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    console.log('对话框打开，重新加载数据...');
    // 对话框打开时，重新加载数据
    search();
  } else {
    console.log('对话框关闭，清空选中状态...');
    // 对话框关闭时，清空选中状态
    checkedRowKeys.value = [];
    selectedRows.value = [];
  }
});


// 处理取消按钮点击
// 当用户点击取消按钮或关闭对话框时，这个函数会被调用
const handleCancel = () => {
    console.log('用户取消操作，关闭对话框...');
    emit('update:visible', false);
    emit('cancel');
    // 清空选中状态
    checkedRowKeys.value = [];
    selectedRows.value = [];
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
