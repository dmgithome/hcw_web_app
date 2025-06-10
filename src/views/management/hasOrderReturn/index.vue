<template>
	<div>
		<!-- 添加标题和图标 -->
		<div class="flex items-center mb-4">
			<n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
			<h2 class="text-xl font-bold">有单退库</h2>
		</div>

		<!-- 数据表格 -->
		<n-card>
			<div class="grid grid-cols-2 gap-4 mb-4">
				<div v-if="currentRow.user">
					<strong>退库人:</strong> {{ currentRow.user?.name }}
				</div>
				<div v-if="currentRow.orderNo">
					<strong>退库单号:</strong> {{ currentRow.orderNo }}
				</div>
				<div v-if="currentRow.orderType !== undefined">
					<strong>退库类型:</strong> {{ currentRow.orderType === 'hasOrder' ? '有单入库' : '无单入库' }}
				</div>
				<div v-if="currentRow.reason">
					<strong>退库原因:</strong> {{reasonOptions.find(option => option.value === currentRow.reason)?.label || '其他' }}
				</div>
			</div>
			<div class="grid grid-cols-1 gap-4 mt-4 mb-4" v-if="currentRow.time">
				<div>
					<strong>退库时间:</strong> {{ currentRow.time }}
				</div>
			</div>
			<n-data-table 
			  :columns="columns" 
			  :data="formData.items" 
			  :max-height="415"
			  class="fixed-header-table"
			/>
			
			<!-- 添加确认退库按钮到表格右下角 -->
			<div class="flex justify-end mt-4">
				<n-button type="primary" @click="handleConfirmReturn">确认退库</n-button>
			</div>
			
			<!-- 添加提示文字到按钮下方 -->
			<div class="flex justify-end mt-2">
				<div class="text-sm text-gray-500">点击【确认退库】按钮，确认退库信息无误后提交。</div>
			</div>
		</n-card>
	</div>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, onMounted } from "vue";
import { ShoppingOutlined } from '@vicons/antd';
import { useMessage } from 'naive-ui'; // 导入消息组件
// 移除不需要的API导入
// import { fetchInboundOrReturnOrderDetail, OperationType as RecordType, fetchInboundOrReturnOrderRecordList } from '@/service/api/record';

// 初始化消息组件
const message = useMessage();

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

// 初始化表格数据
const formData = ref<FormData>({
	items: []
});

// 当前选中的行数据
const currentRow = ref<InboundOrReturnOrderRecordItem>({} as InboundOrReturnOrderRecordItem);

// 处理确认退库按钮点击事件
const handleConfirmReturn = () => {
  // 这里可以添加确认退库的逻辑，例如调用API提交退库信息
  // 示例：显示确认消息
  message.success('退库信息已确认提交');
  
  // 在实际应用中，这里可能需要调用API提交数据
  // 例如：submitReturnOrderApi(formData.value);
  
  // 提交成功后可以清空表格数据
  // formData.value.items = [];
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

// 在组件挂载时加载示例数据
onMounted(() => {
  // 加载示例数据
  const exampleData = {
    id: "1",
    key: "1",
    index: 1,
    user: {
      name: "张三"
    },
    cabinet: {
      name: "货柜-7"
    },
    orderNo: "RET20230501001",
    orderType: "hasOrder",
    reason: "nearExpiry",
    time: "2023-05-01 10:30:00"
  };
  
  // 设置当前行数据
  currentRow.value = exampleData as InboundOrReturnOrderRecordItem;
  
  // 直接设置示例表格数据，不调用API
  formData.value.items = [
    {
      code: "00002-0001",
      name: "高值耗材演示商品",
      spec: "TEST-1",
      manufacturer: "待补充",
      brand: "待补充",
      unit: "个",
      rfid: "202405212327250007",
      batch: "2024052103",
      number: 5,
      cabinet: {
        name: "货柜-7"
      }
    },
    {
      code: "00002-0002",
      name: "高值耗材演示商品",
      spec: "TEST-3",
      manufacturer: "待补充",
      brand: "待补充",
      unit: "包",
      rfid: "202405212327250008",
      batch: "2024052101",
      number: 10,
      cabinet: {
        name: "货柜-7"
      }
    },
    {
      code: "00002-0003",
      name: "高值耗材演示商品",
      spec: "TEST-2",
      manufacturer: "待补充",
      brand: "待补充",
      unit: "双",
      rfid: "202405212327250009",
      batch: "2024052102",
      number: 20,
      cabinet: {
        name: "货柜-7"
      }
    }
  ];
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
