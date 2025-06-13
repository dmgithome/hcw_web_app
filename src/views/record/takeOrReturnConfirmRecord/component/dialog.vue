<template>
	<n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: 80%;height: 45rem; margin: 0 auto;">
		<template #header>
			<div class="flex justify-between items-center w-full">
				<h2 class="text-xl font-bold">申领详情</h2>
				<!-- 这里不需要手动添加关闭按钮，n-modal 会自动处理 -->
			</div>
		</template>
		<n-card>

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
		rfid: string;
		batch: string;
		number: number;
		operator: string;
		operationType: string;
		operationTime: string;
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
      ID: recordOrderNumber, // 使用统一的参数名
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
		title: '唯一码',
		key: 'rfid'
	},
	{
		title: '批号',
		key: 'batch'
	},
	{
		title: '耗材数量',
		key: 'number'
	},
	{
		title: '操作人',
		key: 'operator'
	},
	{
		title: '操作类型',
		key: 'operationType'
	},
	{
		title: '操作时间',
		key: 'operationTime'
	},



];


// 新增：当弹窗从不可见变为可见，并且 rowData 有效时，也触发一次数据加载
watch(() => props.visible,
  (isVisible, wasVisible) => {
    // 仅在弹窗从不可见变为可见时触发
    if (isVisible && !wasVisible && props.rowData) {
      const recordId = Number(props.rowData.id);
      // fetchDetailData(recordId); // 注释掉实际API调用
      
      // 添加模拟数据
      formData.value.items = [
        {
          id: 101,
          code: 'HV001',
          name: '一次性手套',
          spec: 'L号',
          manufacturer: '医疗用品有限公司',
          brand: '安全卫士',
          unit: '盒',
          rfid: 'RF00123456',
          batch: 'B20230501',
          number: 2,
          operator: '张三',
          operationType: '取用',
          operationTime: '2023-05-15 09:35:00',
          applyNumber: 5,
          stockQuantity: 100
        },
        {
          id: 102,
          code: 'HV002',
          name: '医用口罩',
          spec: '标准号',
          manufacturer: '健康防护用品厂',
          brand: '洁净',
          unit: '包',
          rfid: 'RF00123457',
          batch: 'B20230502',
          number: 3,
          operator: '张三',
          operationType: '取用',
          operationTime: '2023-05-15 09:36:00',
          applyNumber: 5,
          stockQuantity: 200
        }
      ];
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
