<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: 80%;height: 45rem; margin: 0 auto;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">申领详情</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>
			<div class="text-lg grid grid-cols-2 gap-4">
				<div>
					<strong>申领人:</strong> {{ rowData.userName }}
				</div>
				<div>
					<strong>申领单号:</strong> {{ rowData.applyNo }}
				</div>
				<div>
					<strong>申领类型:</strong> {{ rowData.type === 'manual' ? '手动申领' : '自动申领' }}
				</div>
				<div>
					<strong>申领结果:</strong> {{ rowData.result=== 'true' ? '成功' : '失败'}}
				</div>
				<div>
					<strong>申领时间:</strong> {{ rowData.created_at}}
				</div>
			</div>
			<n-data-table :columns="columns" :data="formData.items" style="margin-top: 20px;" :max-height="415"/>
			<!-- 删除取消和提交按钮 -->
		</n-card>
		<!-- 添加返回和重新申领按钮 -->
		<div class="flex justify-end mt-4">
			<n-button @click="handleCancel">返回</n-button>
			<!-- 添加条件判断：只有当申领结果不是成功时才显示重新申领按钮 -->
			<n-button v-if="rowData.result !== 'true'" type="primary" style="margin-left: 10px" @click="handleReapply">重新申领</n-button>
		</div>
	</n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { fetchApplicationOrderDetail } from '@/service/api/record'; // 导入API和类型
import { NDataTable } from 'naive-ui';

interface FormData {//参考api.d.ts的“根据申领单ID查询申领记录返回响应表格“
	items: Array<{
		applyNumber: number;
		brand: string;
		code: string;
		id: number;
		manufacturer: string;
		name: string;
		spec: string;
		stockQuantity: number;
		unit: string;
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
const fetchDetailData = async (recordOrderNumber: number) => {
  try {
    const response = await fetchApplicationOrderDetail({
      id: recordOrderNumber, // 使用统一的参数名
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
		title: '当时库存量',
		key: 'stockQuantity'
	},
	{
		title: '申领数量',
		key: 'applyNumber'
	}
];


// 新增：当弹窗从不可见变为可见，并且 rowData 有效时，也触发一次数据加载
watch(() => props.visible,
  (isVisible, wasVisible) => {
    // 仅在弹窗从不可见变为可见时触发
    if (isVisible && !wasVisible && props.rowData) {
      const recordId = Number(props.rowData.id);
      fetchDetailData(recordId);
    } else if (!isVisible) {
      // 可选：当弹窗关闭时，清空数据，避免下次打开时闪现旧数据
      formData.value.items = [];
    }
  }
);

const handleCancel = () => {
	emit("update:visible", false);
	emit("cancel");
};

// 定义重新申领方法
const handleReapply = () => {
  // 这里可以添加重新申领的逻辑
  console.log('执行重新申领操作');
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
