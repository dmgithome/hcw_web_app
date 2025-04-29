<template>
    <div>
        <!-- 越权取用界面 -->
        <div class="table-area">
            <div style="margin-bottom: 2px;">
                <!-- 描述 -->
                <label class="mr-2 " style="width: 5rem;color: #797979;">
                    当前耗材库存不足: {{ tableData.length }} 种,耗材已申领: {{ appliedCount }} 种,未申领: {{ unappliedCount }} 种
                </label>

            </div>
            <n-data-table :columns="columns" :data="tableData" />
            <!-- 分页组件 -->
            <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
                :current-page="pagination.currentPage" @page-change="handlePageChange" />
        </div>
    </div>
</template>

<script setup lang="tsx">
import { ref, h } from 'vue';
import { NButton } from 'naive-ui'
import TablePaginate from "@/components/common/table-paginate.vue"
import { paginateSize } from "@/settings/table-paginate"


// 已申领耗材数
const appliedCount = ref<number>(0);
// 未申领耗材数
const unappliedCount = ref<number>(0);

//分页配置
const pagination = ref({
    totalItems: 100,
    pageSize: paginateSize,
    currentPage: 1
})
const handlePageChange = (newPage: number) => {
    console.log('当前页码:', newPage);
    pagination.value.currentPage = newPage;
    // 这里执行数据加载逻辑
};


// 表格列配置
const columns = ref([
    { title: '耗材子编码', key: 'code' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'spec' },
    { title: '品牌', key: 'brand' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '库存', key: 'stock' },
    { title: '库存预警值', key: 'warningValue' },
    {
        title: '库存预警',
        key: 'stockAlert',
        render(row: any) {
            const alertText = row.stock <= row.warningValue ?
                (row.applied ? '缺货已申领' : h('span', { style: { color: 'red' } }, '缺货未申领')) :
                '正常';
            return h('span', alertText);
        }
    },
    {
        title: '操作',
        key: 'actions',
        render(row: any) {
            return h(NButton, {
                type: 'primary',
                onClick: () => handleApplyStock(row)
            }, '申领')
        }
    }
]);

const tableData = ref([
    {
        code: 'HC-2023-001',
        name: '医用外科口罩',
        spec: 'YY 0469-2023',
        brand: '稳健',
        manufacturer: '稳健医疗',
        stock: 50,
        warningValue: 100,
        applied: true
    },
    {
        code: 'HC-2023-002',
        name: '无菌注射器',
        spec: 'GB 15810-2020',
        brand: '康德莱',
        manufacturer: '康德莱医疗',
        stock: 30,
        warningValue: 50,
        applied: false
    },
    {
        code: 'HC-2023-003',
        name: '医用棉签',
        spec: 'YY/T 0855-2022',
        brand: '振德',
        manufacturer: '振德医疗',
        stock: 20,
        warningValue: 150,
        applied: false
    }
]);

function handleApplyStock(row: Record<string, any>) {
    // 打开申领库存对话框并传递当前行数据
    console.log('申领库存:', row);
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