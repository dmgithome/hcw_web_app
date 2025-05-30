<template>
	<div>
		<!-- 效期预警界面 -->
		<div class="table-area">
			<div style="margin-bottom: 2px">
				<!-- 描述 -->
				<label class="mr-2" style="width: 5rem; color: #797979">
					近效期耗材: {{ nearExpiryCount }} 个，已过期耗材：{{
						expiredCount
					}}
					个
				</label>
			</div>
			<n-data-table :columns="columns" :data="tableData" />
			<!-- 分页组件 -->
			<TablePaginate
				:total="pagination.totalItems"
				:page-size="pagination.pageSize"
				:current-page="pagination.currentPage"
				@page-change="handlePageChange"
			/>
		</div>
	</div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from "vue";
import { NButton } from "naive-ui";
import TablePaginate from "@/components/common/table-paginate.vue";
import { paginateSize } from "@/settings/table-paginate";
import { fetchExpiryWarningList } from '@/service/api/warning';


//分页配置
const pagination = ref({
	totalItems: 100,
	pageSize: paginateSize,
	currentPage: 1,
});

// 在现有分页配置下方添加初始化搜索参数
const searchParams = ref({

});

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search(); // 页码变化时触发搜索
};

// 添加生命周期钩子
onMounted(() => {
  search(); // 组件挂载时自动执行搜索
});

// 近效期耗材数
const nearExpiryCount = ref<number>(0);
// 已过期耗材数
const expiredCount = ref<number>(0);

// 表格列配置
const columns = ref([
	{ title: "货柜", key: "cabinet.name" },
	{ title: "耗材子编码", key: "code" },
	{ title: "耗材名称", key: "name" },
	{ title: "规格型号", key: "spec" },
	{ title: "生产厂家", key: "manufacturer" },
	{ title: "数量", key: "number" },  // 修正字段名
	{ title: "唯一码", key: "rfid" }, // 修正字段名
	{ title: "批号", key: "batch" },  // 修正字段名
	{ title: "生产日期", key: "productionDate" },
	{ title: "失效日期", key: "expiryDate" },
	{ title: "近效期天数", key: "nearExpiryDays" }, // 修正字段名
	{
		title: "效期状态",
		key: "expiryStatus",
		render: (row: { expiryStatus: 'nearExpire' | 'expired ' | 'normal ' }) => {
            const statusMap = {
                'nearExpire': '近效期',
                'expired ': '已过期',//这里有个空格，如果之后调整了返回值，需要注意调整
                'normal ': '正常'//这里有个空格，如果之后调整了返回值，需要注意调整
            }as const;  // 添加类型断言
            return h("span", statusMap[row.expiryStatus] );
        },
	},
	{
		title: "操作",
		key: "actions",
		render(row: any) {
			return h(
				NButton,
				{
					type: "error",
					onClick: () => handleReturnStock(row),
				},
				"退库",
			);
		},
	},
]);

// 表格数据
const tableData = ref<any[]>([]);


//定义搜索方法
const search = async () => {
  try {
    const response = await fetchExpiryWarningList({
      page: pagination.value.currentPage, // 使用当前页码
      pagesize: pagination.value.pageSize,
      ...searchParams.value
    });

    if (response.data) {
      tableData.value = response.data.items;
      pagination.value.totalItems = response.data.total;
	// 更新效期统计
	  nearExpiryCount.value = response.data.expireNum;  // 直接使用接口返回的统计值
      expiredCount.value = response.data.expiredNum;    // 直接使用接口返回的统计值
    }
	console.log('当前近效期耗材:', nearExpiryCount.value);
	
  } catch (error) {
    console.error('获取效期预警列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};




const currentRow = ref<Record<string, any>>({});

function handleReturnStock(row: Record<string, any>) {
	// 打开对话框并传递当前行数据
	currentRow.value = row;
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
