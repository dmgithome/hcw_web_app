<template>
    <div>
        <!-- 越权取用界面 -->
        <div class="table-area">
            <div style="margin-bottom: 2px;">
                <!-- 描述 -->
                <label class="mr-2 " style="width: 5rem;color: #797979;">
                    近效期耗材: {{ nearExpiryCount }} 个，已过期耗材：{{ expiredCount }} 个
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

// 近效期耗材数
const nearExpiryCount = ref<number>(0);
// 已过期耗材数
const expiredCount = ref<number>(0);

// 表格列配置
const columns = ref([
    { title: '货柜', key: 'cabinet' },
    { title: '耗材子编码', key: 'code' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'spec' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '数量', key: 'quantity' },
    { title: '唯一码', key: 'uniqueCode' },
    { title: '批号', key: 'batchNumber' },
    { title: '生产日期', key: 'productionDate' },
    { title: '失效日期', key: 'expiryDate' },
    { title: '近效期天数', key: 'daysToExpire' },
    {
        title: '效期状态', key: 'expiryStatus', render(row: any) {
            return h('span',
                { class: row.expiryStatus === '近效期' ? 'text-green-500' : 'text-red-500' }, row.expiryStatus)
        }
    },
    {
        title: '操作',
        key: 'actions',
        render(row: any) {
            return h(NButton, {
                type: 'error',
                onClick: () => handleReturnStock(row)
            }, '退库')
        }
    }
]);

const tableData = ref([
    {
        cabinet: 'A区货柜1',
        code: 'HC-2023-001',
        name: '医用外科口罩',
        spec: 'YY 0469-2011',
        manufacturer: '振德医疗',
        quantity: 150,
        uniqueCode: '3b9d7f2b-1f7a-4b8d-e4d9-09c76c0b8d7f',
        batchNumber: 'BN202308A01',
        productionDate: '2023-01-15',
        expiryDate: '2025-01-14',
        daysToExpire: 180,
        expiryStatus: '近效期'
    },
    {
        cabinet: 'B区货柜2',
        code: 'HC-2023-002',
        name: '一次性PE手套',
        spec: 'GB 10213-2006',
        manufacturer: '蓝帆医疗',
        quantity: 200,
        uniqueCode: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
        batchNumber: 'BN202302B02',
        productionDate: '2022-06-01',
        expiryDate: '2024-05-31',
        daysToExpire: -45,
        expiryStatus: '过期'
    },
    {
        cabinet: 'C区货柜3',
        code: 'HC-2023-003',
        name: '无菌手术衣',
        spec: 'EN 13795:2019',
        manufacturer: '稳健医疗',
        quantity: 80,
        uniqueCode: '550e8400-e29b-41d4-a716-446655440000',
        batchNumber: 'BN202305C03',
        productionDate: '2023-03-20',
        expiryDate: '2024-03-19',
        daysToExpire: 28,
        expiryStatus: '近效期'
    }
]);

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