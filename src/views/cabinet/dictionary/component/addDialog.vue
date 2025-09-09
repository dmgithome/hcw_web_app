<template>
    <n-modal v-model:show="showModal">
        <n-card style="width: 80vw;height: 80vh; max-width: 1200px; font-size: 20px;" title="添加耗材" :bordered="false">
            <!-- 查询条件 -->
            <n-form :model="searchParams" label-placement="left">
                <n-grid :cols="24" :x-gap="24">
                    <n-gi :span="6">
                        <n-form-item label="耗材子编码">
                            <n-input v-model:value="searchParams.code" />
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
            <div class="mb-2 flex justify-start">
                <n-button 
                    type="primary"
                    @click="handleBatchAdd"
                    :disabled="selectedRows.length === 0"
                    style="margin-left: 8px"
                >
                    批量添加
                </n-button>
            </div>
            <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id"
                @update:checked-row-keys="handleCheck" :style="{ height: `40vh` }"
                flex-height />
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
import { fetchConsumableDictionaryList, addLocalConsumableDictionaryList } from '@/service/api/dictionary';
import { createTableHeader } from '@/composables/table-header';

const showModal = ref(false)
const selectedRows = ref<any[]>([])

// 查询参数
const searchParams = ref<{
    code: string
    name: string
    spec: string
    manufacturer: string
    brand: string
    type: 'stop' | 'enable'
    page: number
    pagesize: number
}>({
    code: '',
    name: '',
    spec: '',
    manufacturer: '',
    brand: '',
    type: 'enable',
    page: 0,
    pagesize: 0
})

//分页配置
const pagination = ref({
    totalItems: 0,
    pageSize: paginateSize,
    currentPage: 1,
});

// 删除模拟数据数组
const tableData = ref<any[]>([]); // 初始化为空数组

// 修改handleSearch方法
const handleSearch = async () => {
    try {
        const result = await fetchConsumableDictionaryList({
            ...searchParams.value,
            page: pagination.value.currentPage,
            pagesize: pagination.value.pageSize
        });

        if (result.data) {
            tableData.value = result.data.items.map(item => ({
                ...item,
                // 字段映射（根据实际接口返回字段调整）
                packageSpec: item.sellPkgSpec || '',
                packageUnit: item.sellPkgUnit || '',
                packageContent: item.sellPkgUnitNum || 0
            }));
            pagination.value.totalItems = result.data.total;
            pagination.value.currentPage = result.data.page;
            pagination.value.pageSize = result.data.pagesize;
        }
    } catch (error) {
        console.error('数据加载失败:', error);
        window.$message?.error('数据加载失败');
    }
}

// 修改handlePageChange方法
const handlePageChange = async (newPage: number) => {
    pagination.value.currentPage = newPage;
    await handleSearch();
};


// 表格列定义
const columns: DataTableColumns<any> = [
    {
            type: 'selection',
            fixed: 'left',
        },
    { title: () => createTableHeader('耗材子编码'), key: 'subCode' },
    { title: () => createTableHeader('耗材名称'), key: 'name' },
    { title: () => createTableHeader('规格型号'), key: 'specifiacation' },
    { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
    { title: () => createTableHeader('品牌'), key: 'brand' },
    { title: () => createTableHeader('单位'), key: 'unit' },
    { title: () => createTableHeader('销售包装规格'), key: 'packageSpec' },
    { title: () => createTableHeader('销售包装含量'), key: 'packageContent' },
    { title: () => createTableHeader('销售包装单位'), key: 'packageUnit' },
    {
        title: () => createTableHeader('操作'),
        key: 'actions',
        render: (row) => h(
            NButton,
            {
                type: 'primary',
                text: true,
                onClick: () => handleSelect(row)
            },
            { default: () => '添加到本地' }
        )
    }
]

const handleCheck = (keys: (string | number)[], rows: any[]) => {
    selectedRows.value = rows
}

// 新增批量添加处理函数
const handleBatchAdd = async () => {
    if (selectedRows.value.length === 0) return;

    try {
        const successRows: any[] = [];
        for (const row of selectedRows.value) {
            const { error } = await addLocalConsumableDictionaryList({ ...row });
            if (!error) {
                successRows.push(row);
            }
        }
        emit('confirm', successRows);
        if (successRows.length > 0) {
            window.$message?.success(`成功添加 ${successRows.length} 条耗材`);
        }
        selectedRows.value = [];
    } catch (error) {
        console.error('批量添加失败:', error);
        window.$message?.error('批量添加失败，请重试');
    }
}

// 新增选中处理函数
const handleSelect = async (row: any) => {
    try {
        let { data, error } = await addLocalConsumableDictionaryList({
            ...row,
        });
        if (error) {
            return
        }
        emit('confirm', [row]);  // 触发确认事件
        // 移除关闭对话框的代码，让用户可以继续添加
        // showModal.value = false;
    } catch (error) {
        console.error('添加失败:', error);
        window.$message?.error('添加失败');
    }
}


const emit = defineEmits(['confirm'])

const handleReset = () => {
    searchParams.value = {
        code: '',
        name: '',
        spec: '',
        manufacturer: '',
        brand: '',
        type: 'enable',
        page: 1,
        pagesize: pagination.value.pageSize
    }
    handleSearch()
}

const open = () => {
    showModal.value = true
    handleSearch()
}

defineExpose({
    open
})
</script>