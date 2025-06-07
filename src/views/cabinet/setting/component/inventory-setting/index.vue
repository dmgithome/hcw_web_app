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
        <n-data-table 
            :columns="columns" 
            :data="tableData" 
            :row-key="row => row.id"
            @update:checked-row-keys="handleCheck" />

        <!-- 分页 -->
        <TablePaginate :total="paginate.totalItems" :page-size="paginate.pageSize" :current-page="paginate.currentPage"
            @page-change="handlePageChange" />
        <add-consumable-dialog ref="addDialog" @confirm="handleAddConsumables" />
        <EditorDialog ref="editorDialog" />

    </div>
</template>

<script setup lang="tsx">
import { ref, h ,onMounted} from 'vue'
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
import { getStockWarningSettingList ,importMaterialFromLocalDict} from '@/service/api/parameter'
import { paginateSize } from '@/settings/table-paginate';

const paginate = ref({ 
    totalItems: 100, 
    pageSize: paginateSize, 
    currentPage: 1
})

// 移除模拟数据
const tableData = ref<InventoryItem[]>([]);

// 获取库存预警设置列表
onMounted(async () => {
    try {
        const response = await getStockWarningSettingList({
            page: paginate.value.currentPage,
            pagesize: paginate.value.pageSize
        });
        if (response.data) {
            tableData.value = response.data.items.map(item => ({
                ...item,
                enableApply: item.participateInApplication === "1",
                maxStockQuantityQuantity: item.maxStockQuantity
            }));
            // 更新分页数据
            paginate.value = {
                totalItems: response.data.total,
                pageSize: response.data.pagesize,
                currentPage: response.data.page
            };
        }
    } catch (error) {
        console.error('获取数据失败:', error);
        message.error('获取数据失败');
    }
});


// 新增类型定义
interface InventoryItem {
    id: number
    code: string
    name: string
    spec: string
    manufacturer: string
    brand: string
    unit: string
    batch: string
    sellPkgSpec: string
    sellPkgUnitNum: number
    sellPkgUnit: string
    quantityReplenishment: number
    safeStockQuantity: number
    maxStockQuantityQuantity: number
    reorderPointQuantity: number
    enableApply: boolean
}



const editorDialog = ref<InstanceType<typeof EditorDialog>>()
const message = useMessage()
const dialog = useDialog()





// 从本地导入耗材字典
const handleImport = async () => {
  try {
    const { data, error } = await importMaterialFromLocalDict({
        targetModel: 'stock'
    });
    
    if (error) {
        message.error('导入失败: ' + error);
        return;
    }
    
    if (data) {
        message.success('导入成功');
        // 刷新表格数据
        refreshTableData();
    }
  } catch (error) {
    console.error('导入耗材字典失败:', error);
    message.error('导入耗材字典失败');
  }
};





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
        { title: '耗材子编码', key: 'code' },
        { title: '耗材名称', key: 'name' },
        { title: '规格型号', key: 'spec' },
        { title: '生产厂家', key: 'manufacturer' },
        { title: '品牌', key: 'brand' },
        { title: '单位', key: 'unit' },
        { title: '销售包装规格', key: 'sellPkgSpec' },
        { title: '销售包装含量', key: 'sellPkgUnitNum' },
        { title: '销售包装单位', key: 'sellPkgUnit' },
        { title: '定量补货数', key: 'quantityReplenishment' },
        { title: '安全库存', key: 'safeStockQuantity' },
        { title: '最大库存量', key: 'maxStockQuantity' },
        { title: '再订货点', key: 'reorderPointQuantity' },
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
    ];
}

const handleAddConsumables = async (selected: any[]) => {
    try {
        // 刷新表格数据
        const response = await getStockWarningSettingList({
            page: paginate.value.currentPage,
            pagesize: paginate.value.pageSize
        });
        console.log('刷新表格数据:', response); // 检查返回数据结构和内容，确保正确解析
        if (response.data) {
            tableData.value = response.data.items.map(item => ({
                ...item,
                enableApply: item.participateInApplication === "1",
                maxStockQuantityQuantity: item.maxStockQuantity
            }));
            message.success('添加耗材成功');
        }
    } catch (error) {
        console.error('刷新表格数据失败:', error);
        message.error('刷新表格数据失败');
    }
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
        negativeText: '取消',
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
        negativeText: '取消',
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
const handleCheck = (keys: (string | number)[], rows: any[]) => {
    selectedRows.value = rows as InventoryItem[];
    console.log('选中行数据:', rows)
}

// 完善批量编辑处理函数
const handleBatchEdit = () => {
    if (selectedRows.value.length === 0) {
        message.warning('请先选择要编辑的记录')
        return
    }

    // 验证选中耗材是否具有相同包装含量
    const sellPkgUnitNums = new Set(selectedRows.value.map(item => item.sellPkgUnitNum))
    if (sellPkgUnitNums.size > 1) {
        message.error('批量编辑耗材的销售包装含量必须相同！')
        return
    }

    editorDialog.value?.open('batch', selectedRows.value)
}

// 分页处理
const handlePageChange = (newPage: number) => {
  
  paginate.value.currentPage = newPage;
  paginate.value.pageSize = newPage
  paginate.value.totalItems = newPage
};

// 刷新表格数据
const refreshTableData = () => {
    // 这里可以添加刷新逻辑，例如重新获取数据并更新
    getStockWarningSettingList({
        page: paginate.value.currentPage,
        pagesize: paginate.value.pageSize
    })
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
