<template>
    <div class="dictionary-view p-4">
        <!-- 视图切换 -->
        <div class="mb-4 flex gap-2">
            <n-button :type="activeView === 'local' ? 'primary' : 'default'"
                @click="activeView = 'local'">本地耗材字典</n-button>
            <n-button :type="activeView === 'all' ? 'primary' : 'default'" @click="activeView = 'all'">所有耗材字典</n-button>
        </div>

        <!-- 查询条件 -->
        <n-card class="mb-4">
            <n-form :model="queryParams"  label-placement="left">
                <n-grid :cols="24" :x-gap="24">
                    <n-gi :span="6">
                        <n-form-item label="耗材子编码">
                            <n-input v-model:value="queryParams.subCode" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="耗材名称">
                            <n-input v-model:value="queryParams.name" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="规格型号">
                            <n-input v-model:value="queryParams.spec" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="字典状态">
                            <n-select v-model:value="queryParams.status" :options="statusOptions" />
                        </n-form-item>
                    </n-gi>
                </n-grid>
                <div class="mb-4 flex gap-2 justify-end">
                    <n-button type="primary" @click="handleSearch">查询</n-button>
                    <n-button type="default" @click="handleReset">重置</n-button>
                </div>
            </n-form>
        </n-card>

        <!-- 功能按钮 -->
        <div class="mb-4 flex gap-2 justify-end">
            <template v-if="activeView === 'local'">
                <n-button type="primary" @click="handleAdd">添加</n-button>
                <n-button type="error" @click="handleDelete">删除</n-button>
            </template>
            <template v-else>
                <n-button type="primary" @click="handleSync">同步</n-button>
                <n-button type="warning" @click="handleClear">清空</n-button>
            </template>
        </div>

        <!-- 数据表格 -->
        <n-data-table 
          :columns="createColumns()" 
          :row-key="row => row.id"  
          :data="tableData"
          @update:checked-row-keys="handleCheck"
        />
        <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
        :current-page="pagination.currentPage" @page-change="handlePageChange" />
        <!-- 添加/编辑对话框 -->
        <add-dialog ref="addDialogRef" />
    </div>
</template>

<script setup lang="tsx">
import { ref, h } from 'vue'
import { NButton, NDataTable, NForm, NFormItem, NGrid, NGi, NSelect, NTag } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import AddDialog from './component/addDialog.vue'
import TablePaginate from '~/src/components/common/table-paginate.vue'
import { paginateSize } from "@/settings/table-paginate";

const activeView = ref<'local' | 'all'>('local')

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

// 查询参数
const queryParams = ref({
    subCode: '',
    name: '',
    spec: '',
    status: null
})

// 表格字段定义
type DictionaryItem = {
    id: number
    subCode: string
    name: string
    spec: string
    manufacturer: string
    brand: string
    unit: string
    batch: string
    packageSpec: string
    packageUnit: string
    packageContent: number
    status: boolean
}

// 表格列定义
const createColumns = (): DataTableColumns<DictionaryItem> => {
    const baseColumns = [
        { title: '耗材子编码', key: 'subCode' },
        { title: '耗材名称', key: 'name' },
        { title: '规格型号', key: 'spec' },
        { title: '生产厂家', key: 'manufacturer' },
        { title: '品牌', key: 'brand' },
        { title: '单位', key: 'unit' },
        { title: '批号', key: 'batch' },
        { title: '销售包装规格', key: 'packageSpec' },
        { title: '销售包装单位', key: 'packageUnit' },
        { title: '销售包装含量', key: 'packageContent' },
        {
            title: '字典状态',
            key: 'status',
            render: (row: DictionaryItem) => h(
                NTag,
                { type: row.status ? 'success' : 'error' },
                { default: () => row.status ? '使用中' : '停用' }
            )
        }
    ];

    return activeView.value === 'local'
        ? [{ type: 'selection' }, ...baseColumns]
        : baseColumns;
}

// 模拟数据
const tableData = ref([
    {
        id: 1,
        subCode: 'HC-001',
        name: '医用外科口罩',
        spec: '50片/盒',
        manufacturer: '3M中国',
        brand: '3M',
        unit: '盒',
        batch: '202307A',
        packageSpec: '100盒/箱',
        packageUnit: '盒',
        packageContent: 100,
        status: true
    },
    {
        id: 2,
        subCode: 'HC-002',
        name: '医用外科手套',
        spec: 'L号',
        manufacturer: '蓝帆医疗',
        brand: '蓝帆',
        unit: '双',
        batch: '202308B',
        packageSpec: '100双/箱',
        packageUnit: '双',
        packageContent: 100,
        status: true
    },
    {
        id: 3,
        subCode: 'HC-003',
        name: '医用消毒液',
        spec: '500ml/瓶',
        manufacturer: '利尔康',
        brand: '利尔康',
        unit: '瓶',
        batch: '202309C',
        packageSpec: '24瓶/箱',
        packageUnit: '瓶',
        packageContent: 24,
        status: false
    },
    {
        id: 4,
        subCode: 'HC-004',
        name: '一次性注射器',
        spec: '5ml',
        manufacturer: 'BD医疗',
        brand: 'Becton',
        unit: '支',
        batch: '202310D',
        packageSpec: '100支/盒',
        packageUnit: '支',
        packageContent: 100,
        status: true
    }
])

// 字典状态选项
const statusOptions = [
    { label: '使用中', value: 1 },
    { label: '停用', value: 0 }
]
// 在组件顶部添加选中行数据的ref
const selectedRows = ref<number[]>([])

// 修改勾选处理函数
const handleCheck = (keys: (string | number)[]) => {
  selectedRows.value = keys as number[]
}

// 操作方法
const addDialogRef = ref<InstanceType<typeof AddDialog>>()

const handleAdd = () => {
    addDialogRef.value?.open()
}

const handleAddConfirm = (selected: any[]) => {
  tableData.value = [...tableData.value, ...selected.map(item => ({
    ...item,
    status: true  // 默认启用状态
  }))]
}
const handleDelete = () => {
  if (selectedRows.value.length === 0) {
    window.$message?.warning('请选择要删除的内容')
    return
  }
  // 直接操作数据源
  tableData.value = tableData.value.filter(
    item => !selectedRows.value.includes(item.id)
  )
  selectedRows.value = [] // 清空选中状态
}
const handleSync = () => console.log('同步操作')
const handleClear = () => console.log('清空操作')

function handleSearch() {
    console.log('查询参数:', queryParams.value)
}
function handleReset() {
    queryParams.value = {
        subCode: '',
        name: '',
        spec: '',
        status: null
    }
}
</script>

<style scoped>
.dictionary-view {
    @apply bg-white rounded-lg shadow;
}
</style>

<!-- 在模板最后添加对话框组件 -->
<add-dialog ref="addDialog" @confirm="handleAddConfirm" />