<template>
    <div>
        <!-- 越权取用界面 -->
        <div class="table-area">
            <div>
                <!-- 描述 -->
                <label class="mr-2 " style="width: 5rem;color: #797979;">
                    越权取用数量：{{ tableData.length }}
                </label>

            </div>
            <n-data-table :columns="columns" :data="tableData" />
            <!-- 分页组件 -->
            <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
                :current-page="pagination.currentPage" @page-change="handlePageChange" />
        </div>
        <HandleDialog v-model:visible="dialogVisible" :row-data="currentRow.value" @submit="handleDialogSubmit"
            @cancel="handleCancel" />
    </div>
</template>

<script setup lang="tsx">
import { ref, h } from 'vue';
import { NButton } from 'naive-ui'
import TablePaginate from "@/components/common/table-paginate.vue"
import { paginateSize } from "@/settings/table-paginate"
import HandleDialog from './component/dialog.vue';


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
    { title: '单位', key: 'unit' },
    { title: '唯一码', key: 'uniqueCode' },
    { title: '批号', key: 'batchNumber' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '操作人', key: 'operator' },
    { 
        title: '处理方式', 
        key: 'handleType',
        render(row: { handleType: number; }) {
            return row.handleType === 1 ? '协商退回' : '本次允许'
        }
    },
    {
        title: '操作',
        key: 'actions',
        render(row: any) {
            return h(NButton, {
                type: 'primary',
                onClick: () => handleOpenDialog(row)
            }, '处理')
        }
    }
]);

const tableData = ref([
    {
        code: 'HC-2023-001',
        name: '医用外科口罩',
        spec: 'YY 0469-2011',
        brand: '稳健',
        unit: '盒',
        uniqueCode: '3b9d7f2b-1f7a-4b8d-e4d9-09c76c0b8d7f',
        batchNumber: 'BN202308A01',
        manufacturer: '稳健医疗',
        operator: '张三',
        handleType: 1,
        takeTime: '2023-08-15 14:30:00',
        cabinet: 'A区货柜1',
        quantity: 50
    },
    {
        code: 'HC-2023-002',
        name: '无菌注射器',
        spec: 'GB 15810-2019',
        brand: '康德莱',
        unit: '支',
        uniqueCode: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
        batchNumber: 'BN202309B02',
        manufacturer: '康德莱医疗',
        operator: '李四',
        handleType: 2,
        takeTime: '2023-09-01 09:15:00',
        cabinet: 'B区货柜3',
        quantity: 200
    },
    {
        code: 'HC-2023-003',
        name: '医用棉签',
        spec: 'YY/T 0855-2011',
        brand: '振德',
        unit: '包',
        uniqueCode: '550e8400-e29b-41d4-a716-446655440000',
        batchNumber: 'BN202310C03',
        manufacturer: '振德医疗',
        operator: '王五',
        handleType: 1,
        takeTime: '2023-09-05 16:45:00',
        cabinet: 'C区货柜2',
        quantity: 1000
    }
]);

// 添加对话框控制逻辑
const dialogVisible = ref(false);
const currentRow = ref<Record<string, any>>({});

const handleOpenDialog = (row: Record<string, any>) => {
    currentRow.value = row;
    dialogVisible.value = true;
};



// 添加处理逻辑
const handleDialogSubmit = (formData: any) => {
    console.log('处理表单数据:', formData);
    // 这里添加实际的处理逻辑
    dialogVisible.value = false;
};

// 取消
const handleCancel = () => {
    dialogVisible.value = false;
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