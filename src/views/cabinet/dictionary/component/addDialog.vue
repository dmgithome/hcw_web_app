<template>
    <n-modal v-model:show="showModal">
        <n-card style="width: 80vw; max-width: 1200px" title="添加耗材" :bordered="false">
            <!-- 查询条件 -->
            <n-form :model="searchParams" label-placement="left">
                <n-grid :cols="24" :x-gap="24">
                    <n-gi :span="6">
                        <n-form-item label="耗材子编码">
                            <n-input v-model:value="searchParams.subCode" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="耗材名称">
                            <n-input v-model:value="searchParams.name" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="规格型号">
                            <n-input v-model:value="searchParams.spec" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="品牌">
                            <n-input v-model:value="searchParams.brand" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="生产厂家">
                            <n-input v-model:value="searchParams.manufacturer" />
                        </n-form-item>
                    </n-gi>
                </n-grid>
                <div class="mb-4 flex gap-2 justify-end">
                    <n-button type="primary" @click="handleSearch">查询</n-button>
                    <n-button type="default" @click="handleReset">重置</n-button>
                </div>
            </n-form>

            <!-- 数据表格 -->
            <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id"
                @update:checked-row-keys="handleCheck" />
            <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
                :current-page="pagination.currentPage" @page-change="handlePageChange" />

            <template #header>
                <div class="flex justify-between items-center">
                    <label class="text-ml">添加耗材</label>
                    <n-icon class="cursor-pointer hover:text-gray-600" @click="showModal = false">
                        <CloseOutline />
                    </n-icon>
                </div>
            </template>
        </n-card>
    </n-modal>
</template>

<script setup lang="tsx">
import { ref, h } from 'vue'
import { NModal, NCard, NForm, NFormItem, NGrid, NGi, NDataTable, NButton } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import { CloseOutline } from '@vicons/ionicons5'
import TablePaginate from '~/src/components/common/table-paginate.vue'
import { paginateSize } from "@/settings/table-paginate";

const showModal = ref(false)
const selectedRows = ref<any[]>([])

// 查询参数
const searchParams = ref({
    subCode: '',
    name: '',
    spec: '',
    brand: '',
    manufacturer: ''
})

//分页配置
const pagination = ref({
    totalItems: 100,
    pageSize: paginateSize,
    currentPage: 1,
});
const handlePageChange = (newPage: number) => {
    console.log("当前页码:", newPage);
    pagination.value.currentPage = newPage;
    // 这里执行数据加载逻辑
};


// 表格列定义
const columns: DataTableColumns<any> = [
    { title: '耗材子编码', key: 'subCode' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'spec' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '品牌', key: 'brand' },
    { title: '单位', key: 'unit' },
    { title: '销售包装规格', key: 'packageSpec' },
    { title: '销售包装含量', key: 'packageContent' },
    { title: '销售包装单位', key: 'packageUnit' },
    {
        title: '操作',
        key: 'actions',
        render: (row) => h(
            NButton,
            {
                type: 'primary',
                text: true,
                onClick: () => handleSelect(row)
            },
            { default: () => '选中' }
        )
    }
]

// 模拟数据
const tableData = ref([
    {
        id: 5,
        subCode: 'HC-005',
        name: '医用防护服',
        spec: 'XL号',
        manufacturer: '杜邦',
        brand: '杜邦',
        unit: '件',
        packageSpec: '50件/箱',
        packageUnit: '箱',
        packageContent: 50
    },
    {
        id: 6,
        subCode: 'HC-006',
        name: '护目镜',
        spec: '防雾型',
        manufacturer: '霍尼韦尔',
        brand: 'Honeywell',
        unit: '副',
        packageSpec: '100副/箱',
        packageUnit: '箱',
        packageContent: 100
    }
])

const handleCheck = (keys: (string | number)[], rows: any[]) => {
    selectedRows.value = rows
}

// 新增选中处理函数
const handleSelect = (row: any) => {
    selectedRows.value = [row]
}

// 修改确认处理逻辑
const handleConfirm = () => {
    if (selectedRows.value.length === 0) {
        window.$message?.warning('请至少选择一条记录')
        return
    }
    emit('confirm', selectedRows.value)
    showModal.value = false
}

const emit = defineEmits(['confirm'])

const handleReset = () => {
    searchParams.value = {
        subCode: '',
        name: '',
        spec: '',
        brand: '',
        manufacturer: ''
    }
}

const handleSearch = () => {

}

defineExpose({
    open: () => showModal.value = true
})
</script>