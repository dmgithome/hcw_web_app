<template>
    <div class="inventory-setting">
        <!-- 工具栏 主题色-->
        <div class="mb-4 flex items-center " style="font-size: 22px ">
            <n-icon>
                <Settings />
            </n-icon>耗材库存预警设置
        </div>
        <div class="toolbar mb-4 flex gap-2 justify-end">
            <n-button type="primary" @click="handleImport">
                <template #icon>
                    <n-icon>
                        <DocumentAttachOutline />
                    </n-icon>
                </template>
                从本地耗材字典导入
            </n-button>
            <n-button type="primary" @click="handleAdd">
                <template #icon>
                    <n-icon>
                        <AddOutline />
                    </n-icon>
                </template>
                添加
            </n-button>
            <n-button @click="handleBatchEdit" type="primary">
                <template #icon>
                    <n-icon>
                        <CreateOutline />
                    </n-icon>
                </template>
                批量编辑
            </n-button>
            <n-button type="error" @click="handleBatchDelete">
                <template #icon>
                    <n-icon>
                        <DeleteOutlined />
                    </n-icon>
                </template>
                批量删除
            </n-button>
        </div>

        <!-- 数据表格 -->
        <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id"
            @update:checked-row-keys="handleCheck" />

        <!-- 分页 -->
        <TablePaginate :total="paginate.totalItems" :page-size="paginate.pageSize" :current-page="paginate.currentPage"
            @page-change="handlePageChange" />
        <add-consumable-dialog ref="addDialog" @confirm="handleAddConsumables" />
        <EditorDialog ref="editorDialog" />

    </div>
</template>

<script setup lang="tsx">
import { ref, h } from 'vue'
import {
    NButton, NTag, useMessage, useDialog
} from 'naive-ui'
import { DeleteOutlined } from '@vicons/antd'
import { DocumentAttachOutline, AddOutline, CreateOutline } from '@vicons/ionicons5'
import TablePaginate from '@/components/common/table-paginate.vue'
import AddConsumableDialog from '../add-consumable-dialog.vue'
import { Settings } from "@vicons/ionicons5"
import EditorDialog from './component/editor.vue'
import type { DataTableColumns } from 'naive-ui'

const paginate = ref<{ totalItems: number, pageSize: number, currentPage: number }>(
    { totalItems: 100, pageSize: 10, currentPage: 1 }
)
const editorDialog = ref<InstanceType<typeof EditorDialog>>()
const message = useMessage()
const dialog = useDialog()

// 新增类型定义
interface InventoryItem {
    id: number
    subCode: string
    name: string
    spec: string
    manufacturer: string
    brand: string
    unit: string
    batch: string
    packageSpec: string
    packageContent: number
    packageUnit: string
    replenishQty: number
    safetyStock: number
    maxStock: number
    reorderPoint: number
    enableApply: boolean
}

// 生成假数据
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
        packageSpec: '10盒/箱',
        packageContent: 10,
        packageUnit: '片',
        replenishQty: 20,
        safetyStock: 100,
        maxStock: 500,
        reorderPoint: 50,
        enableApply: true
    },
    {
        id: 2,
        subCode: 'HC-002',
        name: '一次性医用手套',
        spec: 'L号',
        manufacturer: '蓝帆医疗',
        brand: '蓝帆',
        unit: '双',
        batch: '202308B',
        packageSpec: '100双/箱',
        packageContent: 100,
        packageUnit: '双',
        replenishQty: 50,
        safetyStock: 200,
        maxStock: 1000,
        reorderPoint: 100,
        enableApply: false
    }
])

// 工具栏操作
// 工具栏按钮图标修改
const handleImport = () => console.log('导入操作')
const handleAdd = () => {
    addDialog.value?.open()
}

// 添加选中数据
const addDialog = ref<InstanceType<typeof AddConsumableDialog>>()


// 修改操作列渲染
const columns = createColumns()
function createColumns(): DataTableColumns<InventoryItem> {
    return [
        {
            type: 'selection',
            fixed: 'left'
        },
        {
            title: '序号',
            key: 'index',
            render: (row: any, index: number) => index + 1
        },
        { title: '耗材子编码', key: 'subCode' },
        { title: '耗材名称', key: 'name' },
        { title: '规格型号', key: 'spec' },
        { title: '生产厂家', key: 'manufacturer' },
        { title: '品牌', key: 'brand' },
        { title: '单位', key: 'unit' },
        { title: '销售包装规格', key: 'packageSpec' },
        { title: '销售包装含量', key: 'packageContent' },
        { title: '销售包装单位', key: 'packageUnit' },
        { title: '定量补货数', key: 'replenishQty' },
        { title: '安全库存', key: 'safetyStock' },
        { title: '最大库存量', key: 'maxStock' },
        { title: '再订货点', key: 'reorderPoint' },
        {
            title: '是否参与申领',
            key: 'enableApply',
            render: (row: InventoryItem) => row.enableApply ?
                h(NTag, { type: "success" }, { default: () => '是' }) :
                h(NTag, { type: "error" }, { default: () => '否' })
        },
        {
            title: '操作',
            key: 'actions',
            render: (row: InventoryItem) => h(
                'div',
                { class: 'flex gap-2' },
                [
                    h(NButton, {
                        text: true,
                        type: 'primary',
                        onClick: () => editorDialog.value?.open('edit', row)
                    }, { default: () => '编辑' }),
                    h(NButton, { text: true, type: 'error', onClick: () => handleDelete(row) }, { default: () => '删除' })
                ]
            )
        }
    ]
}

const handleAddConsumables = (selected: any[]) => {
    tableData.value = [...tableData.value, ...selected.map(item => ({
        ...item,
        replenishQty: 0,  // 初始化数值型字段
        safetyStock: 0,
        maxStock: 0,
        reorderPoint: 0,
        enableApply: true
    }))]
}

// 在文件底部添加模板引用
const handleBatchDelete = () => {
    console.log('批量删除操作');
    //  selectedRows.value
    // 弹出提示框，dialogType 为 'batch'
    dialog.warning({
        title: '警告',
        content: '是否确认不再监测这些耗材？',
        positiveText: '确定',
        negativeText: '不确定',
        onPositiveClick: () => {
            message.success('批量删除成功！')
        },
        onNegativeClick: () => {
            // message.error('取消')
        }
    })

}

// 删除操作
const handleDelete = (row: InventoryItem) => {
    console.log('删除操作', row)
    dialog.warning({
        title: '警告',
        content: `是否确认不再监测 ${row.name} 耗材？`,
        positiveText: '确定',
        negativeText: '不确定',
        onPositiveClick: () => {
            message.success('删除成功！')
        },
        onNegativeClick: () => {
            // message.error('取消')
        }
    })
}


// 在组件顶部添加选中行数据的ref
const selectedRows = ref<InventoryItem[]>([])

// 修改勾选处理函数
const handleCheck = (keys: (string | number)[], rows: InventoryItem[]) => {
    selectedRows.value = rows
    console.log('选中行数据:', rows)
}

// 完善批量编辑处理函数
const handleBatchEdit = () => {
    if (selectedRows.value.length === 0) {
        message.warning('请先选择要编辑的记录')
        return
    }

    // 验证选中耗材是否具有相同包装含量
    const packageContents = new Set(selectedRows.value.map(item => item.packageContent))
    if (packageContents.size > 1) {
        message.error('批量编辑耗材的销售包装含量必须相同！')
        return
    }

    editorDialog.value?.open('batch', selectedRows.value)
}

// 分页处理
const handlePageChange = (page: number) => {
    paginate.value.currentPage = page
    console.log('切换到第', page, '页')
}

// 刷新表格数据
const refreshTableData = () => {
    // 这里可以添加刷新逻辑，例如重新获取数据并更新tableData
}

</script>

<style scoped>
.inventory-setting {
    @apply p-4;
}

.toolbar {
    @apply p-2 bg-gray-50 rounded;
}

.n-data-table {
    @apply shadow;

    :deep(.n-data-table-th) {
        @apply bg-gray-100;
    }
}
</style>
