<template>
	<div>
		<!-- 添加标题和图标 -->
		<div class="flex items-center mb-2">
			<n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
			<h2 class="text-xl font-bold">有单退库</h2>
		</div>
		
		<!-- 添加统计信息提示 -->
		<div class="text-sm text-gray-600 mb-4">
			涉及退库单数：{{ statisticsData.returnOrderCount }}个，退库货柜数：{{ statisticsData.cabinetCount }}个，退货耗材数：{{ statisticsData.materialCount }}个
		</div>

		<!-- 添加分割线 -->
		<n-divider />

		<!-- 添加步骤组件 -->
		<n-space vertical :size="16" class="mb-6">
			<n-steps :current="getCurrentStepStatus()?.currentStep || 1" :status="getCurrentStepStatus()?.stepStatus || 'process'">
				<n-step title=" " description="选择退库单，点击”开始退库“" />
				<n-step title=" " description="开门取货" />
				<n-step title=" " description="关门" />
				<n-step title=" " description="确认退库" />
			</n-steps>
		</n-space>

		<!-- 添加分段类型的标签页 -->
		<n-tabs v-model:value="activeTab" type="segment" class="mb-4" @update:value="handleTabChange">
			<n-tab-pane name="退库单1" tab="退库单1">
				
			<div class="mb-4 flex justify-between items-start">
				<div class="text-sm">
					<span class="text-gray-600">退库单号：{{ tabDataMap['退库单1'].orderNo }}</span>
					<span class="text-gray-500 ml-6">生成时间：{{ tabDataMap['退库单1'].time }}</span>
					<span class="text-gray-500 ml-6">退回仓库：{{ warehouseMap['退库单1'] }}</span>
				</div>
				<n-button type="primary" @click="handleConfirmReturn">开始退库</n-button>
			</div>
		</n-tab-pane>
		<n-tab-pane name="退库单2" tab="退库单2">
			<div class="mb-4 flex justify-between items-start">
				<div class="text-sm">
					<span class="text-gray-600">退库单号：{{ tabDataMap['退库单2'].orderNo }}</span>
					<span class="text-gray-500 ml-6">生成时间：{{ tabDataMap['退库单2'].time }}</span>
					<span class="text-gray-500 ml-6">退回仓库：{{ warehouseMap['退库单2'] }}</span>
				</div>
				<n-button type="primary" @click="handleConfirmReturn">开始退库</n-button>
			</div>
		</n-tab-pane>
		<n-tab-pane name="退库单3" tab="退库单3">
			<div class="mb-4 flex justify-between items-start">
				<div class="text-sm">
					<span class="text-gray-600">退库单号：{{ tabDataMap['退库单3'].orderNo }}</span>
					<span class="text-gray-500 ml-6">生成时间：{{ tabDataMap['退库单3'].time }}</span>
					<span class="text-gray-500 ml-6">退回仓库：{{ warehouseMap['退库单3'] }}</span>
				</div>
				<n-button type="primary" @click="handleConfirmReturn">开始退库</n-button>
			</div>
		</n-tab-pane>
		<n-tab-pane name="退库单4" tab="退库单4">
			<div class="mb-4 flex justify-between items-start">
				<div class="text-sm">
					<span class="text-gray-600">退库单号：{{ tabDataMap['退库单4'].orderNo }}</span>
					<span class="text-gray-500 ml-6">生成时间：{{ tabDataMap['退库单4'].time }}</span>
					<span class="text-gray-500 ml-6">退回仓库：{{ warehouseMap['退库单4'] }}</span>
				</div>
				<n-button type="primary" @click="handleConfirmReturn">开始退库</n-button>
			</div>
		</n-tab-pane>
		</n-tabs>

		<!-- 数据表格 -->
		<n-card>
			
			<n-data-table 
			  :columns="columns" 
              :data="formData.items"
			  :max-height="415"
			  class="fixed-header-table"
			/>
		</n-card>

		<!-- 添加对话框组件 -->
		<HandleDialog
			v-model:visible="dialogVisible"
			:rowData="currentDialogData"
			@cancel="handleDialogCancel"
			@confirm="handleDialogConfirm"
		/>
	</div>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, onMounted } from "vue";
import { ShoppingOutlined } from '@vicons/antd';
import { useMessage } from 'naive-ui'; // 导入消息组件
import type { StepsProps } from 'naive-ui'; // 导入步骤组件类型
import HandleDialog from "./component/dialog.vue"; // 导入对话框组件
// 移除不需要的API导入
// import { fetchInboundOrReturnOrderDetail, OperationType as RecordType, fetchInboundOrReturnOrderRecordList } from '@/service/api/record';

// 初始化消息组件
const message = useMessage();

// API数据相关的响应式变量
// 统计信息数据
const statisticsData = ref({
  returnOrderCount: 4,    // 退库单数量
  cabinetCount: 1,        // 退库货柜数
  materialCount: 3        // 退货耗材数
});

// 仓库信息映射（用于动态显示退回仓库）
const warehouseMap = ref({
  '退库单1': '中心仓库',
  '退库单2': '分库A',
  '退库单3': '分库B',
  '退库单4': '中心仓库'
});

// 退库单列表（用于动态生成标签页）
const returnOrderList = ref([
  { id: '退库单1', name: '退库单1' },
  { id: '退库单2', name: '退库单2' },
  { id: '退库单3', name: '退库单3' },
  { id: '退库单4', name: '退库单4' }
]);

// API接口函数占位符（待开发）
// 获取退库统计信息的API函数
const fetchReturnStatistics = async () => {
  try {
    // TODO: 调用实际的API接口
    // const response = await api.getReturnStatistics();
    // statisticsData.value = response.data;
    
    // 临时使用模拟数据
    console.log('获取退库统计信息 - 使用模拟数据');
  } catch (error) {
    console.error('获取退库统计信息失败:', error);
    message.error('获取统计信息失败');
  }
};

// 获取退库单列表的API函数
const fetchReturnOrderList = async () => {
  try {
    // TODO: 调用实际的API接口
    // const response = await api.getReturnOrderList();
    // returnOrderList.value = response.data;
    // warehouseMap.value = response.warehouseMap;
    // tabDataMap.value = response.orderDetails;
    
    // 临时使用模拟数据
    console.log('获取退库单列表 - 使用模拟数据');
  } catch (error) {
    console.error('获取退库单列表失败:', error);
    message.error('获取退库单列表失败');
  }
};

// 初始化数据的函数
const initializeData = async () => {
  await Promise.all([
    fetchReturnStatistics(),
    fetchReturnOrderList()
  ]);
};

// 步骤组件相关数据 - 每个标签页独立的步骤状态
const tabStepStatus = ref({
  '退库单1': {
    currentStep: 1,
    stepStatus: 'process' as StepsProps['status']
  },
  '退库单2': {
    currentStep: 1,
    stepStatus: 'process' as StepsProps['status']
  },
  '退库单3': {
    currentStep: 1,
    stepStatus: 'process' as StepsProps['status']
  },
  '退库单4': {
    currentStep: 1,
    stepStatus: 'process' as StepsProps['status']
  }
});

// 获取当前标签页的步骤状态
const getCurrentStepStatus = () => {
  return tabStepStatus.value[activeTab.value as keyof typeof tabStepStatus.value];
};

// 更新当前标签页的步骤状态
const updateCurrentStepStatus = (step: number, status: StepsProps['status']) => {
  const currentTabStatus = tabStepStatus.value[activeTab.value as keyof typeof tabStepStatus.value];
  if (currentTabStatus) {
    currentTabStatus.currentStep = step;
    currentTabStatus.stepStatus = status;
  }
};

// 步骤控制函数已移除，现在使用tabStepStatus进行每个标签页独立的步骤状态管理

// 标签页相关数据
const activeTab = ref('退库单1'); // 当前激活的标签页

// 不同退库单的示例数据
const tabDataMap = ref({
  '退库单1': {
    user: { name: "张三" },
    orderNo: "RET20230501001",
    orderType: "hasOrder",
    reason: "nearExpiry",
    time: "2023-05-01 10:30:00",
    items: [
      {
        code: "00002-0001",
        name: "高值耗材演示商品A",
        spec: "TEST-1",
        manufacturer: "厂家A",
        brand: "品牌A",
        unit: "个",
        rfid: "202405212327250007",
        batch: "2024052103",
        number: 5,
        cabinet: { name: "货柜-7" }
      },
      {
        code: "00002-0002",
        name: "高值耗材演示商品B",
        spec: "TEST-2",
        manufacturer: "厂家A",
        brand: "品牌A",
        unit: "包",
        rfid: "202405212327250008",
        batch: "2024052101",
        number: 3,
        cabinet: { name: "货柜-7" }
      }
    ]
  },
  '退库单2': {
    user: { name: "李四" },
    orderNo: "RET20230501002",
    orderType: "hasOrder",
    reason: "expired",
    time: "2023-05-01 11:15:00",
    items: [
      {
        code: "00003-0001",
        name: "医用导管套装",
        spec: "规格C",
        manufacturer: "厂家B",
        brand: "品牌B",
        unit: "套",
        rfid: "202405212327250009",
        batch: "2024052102",
        number: 2,
        cabinet: { name: "货柜-8" }
      },
      {
        code: "00003-0002",
        name: "一次性手术器械",
        spec: "规格D",
        manufacturer: "厂家B",
        brand: "品牌B",
        unit: "盒",
        rfid: "202405212327250010",
        batch: "2024052104",
        number: 8,
        cabinet: { name: "货柜-8" }
      },
      {
        code: "00003-0003",
        name: "医用敷料",
        spec: "规格E",
        manufacturer: "厂家C",
        brand: "品牌C",
        unit: "片",
        rfid: "202405212327250011",
        batch: "2024052105",
        number: 15,
        cabinet: { name: "货柜-8" }
      }
    ]
  },
  '退库单3': {
    user: { name: "王五" },
    orderNo: "RET20230501003",
    orderType: "hasOrder",
    reason: "other",
    time: "2023-05-01 14:20:00",
    items: [
      {
        code: "00004-0001",
        name: "心脏支架",
        spec: "型号F",
        manufacturer: "厂家D",
        brand: "品牌D",
        unit: "个",
        rfid: "202405212327250012",
        batch: "2024052106",
        number: 1,
        cabinet: { name: "货柜-9" }
      }
    ]
  },
  '退库单4': {
    user: { name: "赵六" },
    orderNo: "RET20230501004",
    orderType: "hasOrder",
    reason: "nearExpiry",
    time: "2023-05-01 16:45:00",
    items: [
      {
        code: "00005-0001",
        name: "血管造影导丝",
        spec: "型号G",
        manufacturer: "厂家E",
        brand: "品牌E",
        unit: "根",
        rfid: "202405212327250013",
        batch: "2024052107",
        number: 4,
        cabinet: { name: "货柜-10" }
      },
      {
        code: "00005-0002",
        name: "球囊扩张导管",
        spec: "型号H",
        manufacturer: "厂家E",
        brand: "品牌E",
        unit: "个",
        rfid: "202405212327250014",
        batch: "2024052108",
        number: 6,
        cabinet: { name: "货柜-10" }
      }
    ]
  }
});

// 定义表单数据类型
interface FormData {
	items: Array<{
		code: string;
		name: string;
		spec: string;
		manufacturer: string;
		brand: string;
		unit: string;
		rfid: string;
		batch: string;
		number: number;
		cabinet?: {
			name: string;
		};
	}>;
}

// 定义记录项类型
interface InboundOrReturnOrderRecordItem {
  id: string;
  key: string;
  index: number;
  user: {
    name: string;
  };
  cabinet: {
    name: string;
  };
  orderNo: string;
  orderType: string;
  reason: string;
  time: string;
}

// 退库原因选项
const reasonOptions = ref([
	{ label: "近效期", value: "nearExpiry" },
	{ label: "已过期", value: "expired" },
	{ label: "其他", value: "other" }
]);

// 初始化表格数据 - 使用退库单1的数据
const formData = ref<FormData>({
	items: tabDataMap.value['退库单1'].items
});

// 当前选中的行数据 - 初始化为退库单1的信息
const currentRow = ref<InboundOrReturnOrderRecordItem>({
  id: tabDataMap.value['退库单1'].orderNo,
  key: tabDataMap.value['退库单1'].orderNo,
  index: 1,
  user: tabDataMap.value['退库单1'].user,
  cabinet: tabDataMap.value['退库单1'].items[0]?.cabinet || { name: '' },
  orderNo: tabDataMap.value['退库单1'].orderNo,
  orderType: tabDataMap.value['退库单1'].orderType,
  reason: tabDataMap.value['退库单1'].reason,
  time: tabDataMap.value['退库单1'].time
} as InboundOrReturnOrderRecordItem);

// 对话框相关状态
const dialogVisible = ref(false);
const currentDialogData = ref<any>({});

// 处理确认退库按钮点击事件
const handleConfirmReturn = () => {
  // 获取当前标签页的数据
  const selectedData = tabDataMap.value[activeTab.value as keyof typeof tabDataMap.value];
  if (selectedData) {
    // 设置对话框数据
    currentDialogData.value = {
      user: selectedData.user,
      orderNo: selectedData.orderNo,
      orderType: selectedData.orderType,
      reason: selectedData.reason,
      time: selectedData.time,
      items: selectedData.items
    };
    
    // 显示对话框
    dialogVisible.value = true;
  }
  
  // 显示确认消息
  message.success(`${activeTab.value}开始退库操作`);
  
  console.log(`${activeTab.value}: 打开退库详情对话框`);
};

// 处理对话框确认事件（步骤切换逻辑）
const handleDialogConfirm = () => {
  // 获取当前标签页的步骤状态
  const currentTabStatus = getCurrentStepStatus();
  
  if (currentTabStatus && currentTabStatus.currentStep === 1) {
    // 步骤1完成，进入finish状态
    updateCurrentStepStatus(1, 'finish');
    
    // 延迟一下，然后步骤2进入process状态
    setTimeout(() => {
      updateCurrentStepStatus(2, 'process');
    }, 300);
    
    console.log(`${activeTab.value}: 步骤1完成，步骤2开始`);
  }
};

// 处理对话框取消事件
const handleDialogCancel = () => {
  // dialogVisible会通过v-model自动更新，这里只需要清空数据
  currentDialogData.value = {};
};

// 处理标签页切换事件（可选）
const handleTabChange = (value: string) => {
  console.log('切换到标签页:', value);
  // 根据选中的标签页更新表格数据
  const selectedData = tabDataMap.value[value as keyof typeof tabDataMap.value];
  if (selectedData) {
    // 更新表格数据
    formData.value.items = selectedData.items;
    // 更新当前行数据
    currentRow.value = {
      id: selectedData.orderNo,
      key: selectedData.orderNo,
      index: 1,
      user: selectedData.user,
      cabinet: selectedData.items[0]?.cabinet || { name: '' },
      orderNo: selectedData.orderNo,
      orderType: selectedData.orderType,
      reason: selectedData.reason,
      time: selectedData.time
    } as InboundOrReturnOrderRecordItem;
    console.log('已切换到', value, '的数据:', selectedData);
    console.log('表格数据已更新，当前商品数量:', formData.value.items.length);
  } else {
    console.error('未找到标签页数据:', value);
  }
};

// 定义表格列
const columns = [
	{
		title: '退库货柜',
		key: 'cabinet.name'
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
		title: '生产厂家',
		key: 'manufacturer'
	},
	{
		title: '品牌',
		key: 'brand'
	},
	{
		title: '单位',
		key: 'unit'
	},
	{
		title: '唯一码',
		key: 'rfid'
	},
	{
		title: '批号',
		key: 'batch'
	},
	{
		title: '退库数量',
		key: 'number'
	}
];

// 组件挂载时的初始化（已经在数据定义时完成，这里不需要额外操作）
onMounted(async () => {
  console.log('组件已挂载，开始初始化数据');
  // 初始化API数据
  await initializeData();
  console.log('数据初始化完成，当前显示退库单1的数据');
});
</script>

<style>
/* 确保表格样式正确 */
.fixed-header-table .n-data-table-thead {
	position: sticky;
	top: 0;
	z-index: 1;
}
</style>
