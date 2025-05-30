<template>
	<div>
		<!-- 越权取用界面 -->
		<div class="table-area">
			<div style="margin-bottom: 2px">
				<!-- 描述 -->
				<label class="mr-2" style="width: 5rem; color: #797979">
					当前耗材库存不足: {{ tableData.length }} 种,耗材已申领:
					{{ appliedCount }} 种,未申领: {{ unappliedCount }} 种
				</label>
			</div>
			<div>
				<n-data-table :columns="columns" :data="tableData" />
				<!-- 分页组件 -->
				<TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
					:current-page="pagination.currentPage" @page-change="handlePageChange" />
			</div>

		</div>
	</div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NButton } from 'naive-ui';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchInventoryWarningList } from '@/service/api/warning';


//分页配置
const pagination = ref({
	totalItems: 100,
	pageSize: paginateSize,
	currentPage: 1,
});

// 在现有分页配置下方添加初始化搜索参数
const searchParams = ref({

});



// 添加生命周期钩子
onMounted(() => {
	search(); // 组件挂载时自动执行搜索
});


// 已申领耗材数
const appliedCount = ref<number>(0);
// 未申领耗材数
const unappliedCount = ref<number>(0);




const handlePageChange = (newPage: number) => {
	pagination.value.currentPage = newPage;
	search();
};
const statusMap = ref<{
	[key: string]: {
		text: string;
		color: string;
	}
}>({
	applied: { text: '已申领', color: '#67C23A' },
	unapplied: { text: '未申领', color: '#F56C6C' },
	normal: { text: '库存正常', color: '#67C23A' },
});

// 更新表格列定义
const columns = ref([
	{ title: '耗材子编码', key: 'code' },
	{ title: '耗材名称', key: 'name' },
	{ title: '规格型号', key: 'spec' },
	{ title: '品牌', key: 'brand' },
	{ title: '生产厂家', key: 'manufacturer' },
	{ title: '库存', key: 'number' }, // 修改为使用number字段
	{ title: '库存预警值', key: 'safeStockQuantity' },
	{
		title: '库存预警',
		key: 'stockAlert',
		render(row: any) {
			const alertText =
				row.number <= row.safeStockQuantity
					? row.status
						? "缺货已申领"
						: h("span", { style: { color: "red" } }, "缺货未申领")
					: "正常";
			return h("span", alertText);
		}
	},
	{
		title: '操作',
		key: 'actions',
		render(row: any) {
			return row.status === 'unapplied' || row.number <= row.safeStockQuantity//这里注意，||是为了调试申领按钮而改的，之后要改为&&
				? h(
					NButton,
					{
						type: "primary",
						onClick: () => handleApplyStock(row),
					},
					"申领"
				)
				: null;
		}
	},
	{
		title: '库存状态',
		key: 'status',
		render(row: { status: string }) {

			return h('span', { style: { color: statusMap.value[row.status].color } }, statusMap.value[row.status].text);
		}
	}
]);

// 表格数据
const tableData = ref<any[]>([]);


//定义搜索方法
// 修改接口调用方法
const search = async () => {
	try {
		// 修正为库存预警接口方法
		const response = await fetchInventoryWarningList({
			page: pagination.value.currentPage,
			pagesize: pagination.value.pageSize,
			...searchParams.value
		});
		console.log("接口返回:", response, tableData);


		if (response.data) {
			tableData.value = response.data.items;
			pagination.value.totalItems = response.data.total;
			// 更新为接口返回的统计字段
			appliedCount.value = response.data.appliedNum;
			unappliedCount.value = response.data.unappliedNum;
		}
		console.log('当前库存预警:', tableData.value);


	} catch (error) {
		console.error('获取预警列表失败:', error);
		tableData.value = [];
		pagination.value.totalItems = 0;
	}
};



function handleApplyStock(row: Record<string, any>) {
	// 打开申领库存对话框并传递当前行数据
	console.log("申领库存:", row);
}
</script>

<style scoped>
.query-area {
	margin-bottom: 20px;
}

.table-area {
	margin-top: 20px;
}
</style>
