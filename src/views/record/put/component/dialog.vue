<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">入库上架详情</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>
			<div class="grid grid-cols-2 gap-4">
				<div>
					<strong>入库上架人:</strong> {{ rowData.user.name }}
				</div>
				<div>
					<strong>入库上架单号:</strong> {{ rowData.orderNo }}
				</div>
				<div>
					<strong>入库上架类型:</strong> {{ rowData.orderType }}
				</div>
				<div>
					<strong>入库上架时间:</strong> {{ rowData.time}}
				</div>
			</div>
			<n-data-table :columns="columns" :data="formData.items" style="margin-top: 20px;" />
			<!-- 删除取消和提交按钮 -->
		</n-card>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { fetchInboundOrReturnOrderDetail, OperationType as RecordType } from '@/service/api/record'; // 导入API和类型
import { NDataTable } from 'naive-ui';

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
}>();

const formData = ref<FormData>({
	items: []
});

// 定义获取详情数据的函数
// 修改fetchDetailData函数中的API调用参数
const fetchDetailData = async (recordOrderNumber: number) => {
  try {
    const response = await fetchInboundOrReturnOrderDetail({
      ID: recordOrderNumber, // 使用统一的参数名
      type: RecordType.Inbound
    });
    if (response.error) {
      formData.value.items = [];
      return;
    }
    formData.value.items = response.data?.items || [];
  } catch (error) {
    console.error('获取详情失败:', error);
    formData.value.items = [];
  }
};

// 修改watch中的调用
watch(
	() => props.rowData,
	(newVal) => {
		if (newVal && newVal.id) {
      // 直接使用字符串ID，不需要转换为数字
      fetchDetailData(newVal.id);
		} else {
      formData.value.items = [];
    }
	},
  { deep: true }
);



const columns = [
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
		title: '入库上架货柜',
		key: 'cabinet.name'
	},
	{
		title: '入库上架数量',
		key: 'number'
	}
];

watch(
	() => props.rowData,
	(newVal) => {
		if (newVal && Object.keys(newVal).length > 0) {
      // 当 rowData 更新时，获取详细的物品列表
      const recordId = Number(newVal.id);
      fetchDetailData(recordId);
		} else {
      // 如果 rowData 为空或无效，清空 items
      formData.value.items = [];
    }
	},
  { deep: true } // 使用 deep watch 以便 rowData 内部属性变化也能触发
);

// 新增：当弹窗从不可见变为可见，并且 rowData 有效时，也触发一次数据加载
watch(() => props.visible,
  (isVisible, wasVisible) => {
    // 仅在弹窗从不可见变为可见时触发
    if (isVisible && !wasVisible && props.rowData) {
      const recordId = Number(props.rowData.id);
      fetchDetailData(recordId);
    } else if (!isVisible) {
      // 可选：当弹窗关闭时，清空数据，避免下次打开时闪现旧数据
      // formData.value.items = [];
      // formData.value.user = '';
      // ...其他字段
    }
  }
);

const handleCancel = () => {
	emit("update:visible", false);
	emit("cancel");
};

// 移除 handleSubmit 方法，因为不再需要提交按钮
// const handleSubmit = () => {
// 	emit("submit", formData.value);
// 	handleCancel();
// };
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
