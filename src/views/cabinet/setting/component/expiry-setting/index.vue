<template>
    <div class="inventory-setting">
        <!-- 工具栏 主题色-->
        <div class="mb-4 flex items-center " style="font-size: 22px ">
            <n-icon>
                <Settings />
            </n-icon>耗材效期预警设置
        </div>
        <div class="mb-4 flex items-center gap-4 ">
            <label>缺省预警时间设置：</label>
            <n-select style="width: 200px;" v-model:value="selectedDefaultDays" :options="defaultDayOptions"
                @update:value="handleDaysChange" />
            <n-button v-if="showConfirmButton" type="primary" @click="handleConfirmDefault" class="mt-1">
                确定
            </n-button>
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
            <!-- 暂时隐藏批量编辑按钮：API接口目前只支持单个ID传递，不支持批量操作 -->
            <!-- 使用 v-if="false" 隐藏按钮，保留原有代码以便后续启用 -->
            <n-button @click="handleBatchEdit" type="primary" v-if="false">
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
        <!-- 添加checked-row-keys绑定，确保表格选中状态与selectedRows同步 -->
        <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id"
            :checked-row-keys="selectedRows" @update:checked-row-keys="handleCheck" />

        <!-- 分页 -->
        <TablePaginate :total="paginate.totalItems" :page-size="paginate.pageSize" :current-page="paginate.currentPage"
            @page-change="handlePageChange" />
        <add-consumable-dialog ref="addDialog" :parentTableData="tableData" @confirm="handleAddConsumables" />
        <!-- EditorDialog组件：效期预警编辑对话框 -->
        <!-- ref="editorDialog" 创建组件引用，允许父组件调用子组件的open方法 -->
        <!-- @confirm="handleEditorConfirm" 监听子组件的确认事件，处理编辑后的数据 -->
        <EditorDialog ref="editorDialog" @confirm="handleEditorConfirm" />

    </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue'
import {
    NButton, NTag, useMessage, useDialog
} from 'naive-ui'
import { DeleteOutlined } from '@vicons/antd'
import { DocumentAttachOutline, AddOutline, CreateOutline } from '@vicons/ionicons5'
import TablePaginate from '@/components/common/table-paginate.vue'
import AddConsumableDialog from './component/add-consumable-dialog.vue'
import { Settings } from "@vicons/ionicons5"
import EditorDialog from './component/editorDialog.vue'
import type { DataTableColumns } from 'naive-ui'
import { NFormItem, NSelect } from 'naive-ui'
// 导入API函数：从本地耗材字典导入和获取效期预警设置列表
import { importMaterialFromLocalDict  } from '@/service/api/parameter'
import { getExpiryWarningSettingList, getDefaultWarningTime, updateDefaultWarningTime, deleteExpirationWarningValueByID, batchDeleteNearExpiryWarningValue  } from '@/service/api/system'



// 导入分页配置
import { paginateSize } from '@/settings/table-paginate'


// 分页配置：使用统一的分页大小设置
const paginate = ref({ 
    totalItems: 100, 
    pageSize: paginateSize, 
    currentPage: 1
})
// editorDialog组件的引用：用于调用子组件的方法
// 通过ref可以访问子组件暴露的open方法
// 父组件通过 editorDialog.value?.open(type, data) 来打开编辑对话框
const editorDialog = ref<InstanceType<typeof EditorDialog>>()
const message = useMessage()
const dialog = useDialog()

// 新增类型定义
interface InventoryItem {
    id: number
    code: string
    name: string
    spec: string
    manufacturer: string
    brand: string
    unit: string
    expiryWarningTime: number  // 新增效期预警时间字段
}

// 缺省预警时间设置
const defaultDayOptions = ref([{
    label: '30天',
    value: 30
}, {
    label: '60天',
    value: 60
}, {
    label: '90天',
    value: 90
}, {
    label: '180天',
    value: 180
}]) // 可选的天数选项
const selectedDefaultDays = ref(60) // 默认选中的天数
const showConfirmButton = ref(false) // 是否显示确认按钮


// 原始默认预警时间值，用于比较是否发生变化
const originalDefaultDays = ref(60)

function handleDaysChange(value: number) {
    selectedDefaultDays.value = value;
    // 只有当选择的天数与原始值不同时才显示确认按钮
    showConfirmButton.value = value !== originalDefaultDays.value;
}

// 处理确认默认预警时间设置
async function handleConfirmDefault() {
    try {
        // 调用API更新默认预警时间
        const response = await updateDefaultWarningTime({
            expiryWarningDefaultValue: selectedDefaultDays.value
        });
        
        // 更新成功后的处理
        if (response) {
            message.success('默认预警时间设置成功');
            // 更新原始值，避免重复显示确认按钮
            originalDefaultDays.value = selectedDefaultDays.value;
            showConfirmButton.value = false;
        }
    } catch (error) {
        // 处理更新失败的情况
        console.error('更新默认预警时间失败:', error);
        message.error('更新默认预警时间失败');
    }
}

// 移除模拟数据，改为从API获取
const tableData = ref<InventoryItem[]>([]);

// 存储用户在表格中选中的行ID数组，用于批量操作
// 定义在这里确保在所有使用它的函数之前就已经声明
const selectedRows = ref<number[]>([])

// 组件挂载时获取默认预警时间和效期预警设置列表
// 首先获取默认预警时间设置，然后获取列表数据
onMounted(async () => {
    try {
        // 1. 首先获取默认预警时间设置
        const defaultTimeResponse = await getDefaultWarningTime();
        if (defaultTimeResponse.data && defaultTimeResponse.data.expiryWarningDefaultValue) {
            // 将获取到的默认预警时间赋值给selectedDefaultDays
            selectedDefaultDays.value = defaultTimeResponse.data.expiryWarningDefaultValue;
            originalDefaultDays.value = defaultTimeResponse.data.expiryWarningDefaultValue;
        }
        
        // 2. 然后获取效期预警设置列表数据
        const response = await getExpiryWarningSettingList({
            page: paginate.value.currentPage,
            pagesize: paginate.value.pageSize
        });
        
        // 处理API响应数据
        if (response.data && response.data.items) {
            // 处理API返回的数据，确保每个耗材都有效期预警天数设置
            tableData.value = response.data.items.map(item => ({
                ...item,
                // 如果API返回的数据中没有效期预警天数，使用默认设置
                expiryWarningTime: item.expiryWarningTime || selectedDefaultDays.value
            }));
            
            // 更新分页配置信息
            paginate.value = {
                totalItems: response.data.total,
                pageSize: response.data.pagesize,
                currentPage: response.data.page
            };
        } else {
            // 当API返回null或空数据时，清空表格数据
            tableData.value = [];
            // 重置分页信息
            paginate.value = {
                totalItems: 0,
                pageSize: paginate.value.pageSize,
                currentPage: 1
            };
        }
    } catch (error) {
        // 处理数据加载失败的情况
        console.error('获取数据失败:', error);
        message.error('获取数据失败');
        // 发生错误时也要清空表格数据
        tableData.value = [];
    }
});



// 修改后的列定义
function createColumns(): DataTableColumns<InventoryItem> {
    return [
        { type: 'selection', fixed: 'left' },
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
        { title: '效期预警时间（天）', key: 'expiryWarningTime' },
        {
            title: '操作',
            key: 'actions',
            render: (row: InventoryItem) => h(
                'div',
                { class: 'flex gap-2' },
                [
                    // 单个编辑按钮：点击时调用editorDialog的open方法
                    // 传递'edit'类型和当前行数据row给子组件
                    // 这是父子组件数据流的起点：父组件 -> 子组件
                    h(NButton, {
                        text: true,
                        type: 'primary',
                        onClick: () => editorDialog.value?.open('edit', row)
                    }, { default: () => '编辑' }),
                    h(NButton, {
                        text: true,
                        type: 'error',
                        onClick: () => handleDelete(row)
                    }, { default: () => '删除' })
                ]
            )
        }
    ]
}


// 从本地导入耗材字典
// 从本地导入耗材字典功能实现
// 这个功能模仿了库存预警设置页面的导入功能
// 主要区别是使用了不同的targetModel参数('expire'而不是'stock')
const handleImport = async () => {
  try {
    // 调用API导入本地耗材字典，指定目标模型为效期预警
    const { data, error } = await importMaterialFromLocalDict({
        targetModel: 'expire'  // 效期预警使用不同的目标模型
    });
    
    // 处理导入错误
    if (error) {
        message.error('导入失败: ' + error);
        return;
    }
    
    // 导入成功后的处理
    if (data) {
        message.success('导入成功');
        // 刷新表格数据以显示新导入的耗材
        refreshTableData();
    }
  } catch (error) {
    // 捕获并处理异常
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



// 简化的添加耗材处理：子组件已直接调用API保存数据
// 父组件只需要刷新表格数据以显示最新状态
const handleAddConsumables = async () => {
    // 刷新表格数据，从服务器获取最新的耗材列表
    await refreshTableData();
}

// 批量删除操作
// 检查选中状态后调用批量删除API
const handleBatchDelete = () => {
    // 验证是否有选中的记录
    if (selectedRows.value.length === 0) {
        message.warning('请先选择要删除的记录');
        return;
    }
    
    console.log('批量删除操作，选中的ID:', selectedRows.value);
    
    // 弹出确认对话框
    dialog.warning({
        title: '警告',
        content: `是否确认不再监测这 ${selectedRows.value.length} 个耗材？`,
        positiveText: '确定',
        negativeText: '取消',
        onPositiveClick: async () => {
            try {
                // 调用批量删除API，传递选中的ID数组
                await batchDeleteNearExpiryWarningValue(selectedRows.value);
                message.success('批量删除成功！');
                
                // 删除成功后刷新表格数据
                await refreshTableData();
                
                // 清空选中状态
                selectedRows.value = [];
            } catch (error) {
                console.error('批量删除失败:', error);
                message.error('批量删除失败');
            }
        },
        onNegativeClick: () => {
            // 用户取消操作，不需要额外处理
        }
    });
}

// 单个删除操作
// 调用单个删除API删除指定的耗材效期预警设置
const handleDelete = (row: InventoryItem) => {
    console.log('删除操作', row);
    
    dialog.warning({
        title: '警告',
        content: `是否确认不再监测 ${row.name} 耗材？`,
        positiveText: '确定',
        negativeText: '取消',
        onPositiveClick: async () => {
            try {
                // 调用单个删除API，传递耗材ID
                await deleteExpirationWarningValueByID({ ID: row.id });
                message.success('删除成功！');
                
                // 删除成功后刷新表格数据
                await refreshTableData();
            } catch (error) {
                console.error('删除失败:', error);
                message.error('删除失败');
            }
        },
        onNegativeClick: () => {
            // 用户取消操作，不需要额外处理
        }
    });
}


// selectedRows已在文件前面定义，这里移除重复定义

// 修改勾选处理函数
// 当用户在表格中勾选/取消勾选行时触发
// 更新selectedRows数组，为批量编辑做准备
const handleCheck = (keys: (string | number)[]) => {
    selectedRows.value = keys as number[] // 根据实际id类型进行断言
    console.log('选中行数据:', keys)
}

// 完善批量编辑处理函数
// 这是批量编辑的入口点，检查选中状态后调用editorDialog
const handleBatchEdit = () => {
    // 验证是否有选中的记录
    if (selectedRows.value.length === 0) {
        message.warning('请先选择要编辑的记录')
        return
    }

    // 调用editorDialog的open方法，传递批量编辑类型和选中的ID数组
    // 这是父子组件数据流的另一个起点：父组件 -> 子组件（批量模式）
    editorDialog.value?.open('batch', selectedRows.value)
}

// 处理EditorDialog组件的确认事件
// 当用户在编辑对话框中点击确定按钮时触发
// 子组件会自行处理API调用，父组件只需要刷新数据即可
const handleEditorConfirm = async () => {
    // 编辑成功后刷新表格数据，显示最新的设置
    await refreshTableData();
    
    // 清空选中状态（批量编辑后）
    selectedRows.value = [];
}

// 分页处理函数
// 当用户切换页码时，重新从服务器获取对应页面的数据
// 这个实现确保了分页数据的实时性和准确性
const handlePageChange = async (newPage: number) => {
    // 更新当前页码
    paginate.value.currentPage = newPage;
    // 重新获取数据，显示新页面的内容
    await refreshTableData();
}

// 刷新表格数据
// 从服务器重新获取效期预警设置列表数据
// 每次刷新都会清空选中状态，确保数据的一致性
const refreshTableData = async () => {
    try {
        // 清空选中状态，确保刷新后不保留之前的选中记录
        // 这样可以避免页面刷新后selectedRows.value仍然保留旧数据的问题
        selectedRows.value = [];
        
        // 调用API获取效期预警设置列表
        const response = await getExpiryWarningSettingList({
            page: paginate.value.currentPage,
            pagesize: paginate.value.pageSize
        });
        
        // 处理API响应数据
        if (response.data && response.data.items) {
            // 处理返回的数据，确保每个项目都有效期预警天数
            tableData.value = response.data.items.map(item => ({
                ...item,
                // 如果没有设置效期预警天数，使用默认值
                expiryWarningTime: item.expiryWarningTime || selectedDefaultDays.value
            }));
            
            // 更新分页信息
            paginate.value = {
                totalItems: response.data.total,
                pageSize: response.data.pagesize,
                currentPage: response.data.page
            };
        } else {
            // 当API返回null或空数据时，清空表格数据
            tableData.value = [];
            // 重置分页信息
            paginate.value = {
                totalItems: 0,
                pageSize: paginate.value.pageSize,
                currentPage: 1
            };
        }
    } catch (error) {
        // 处理获取数据失败的情况
        console.error('获取数据失败:', error);
        message.error('获取数据失败');
        // 发生错误时也要清空表格数据
        tableData.value = [];
    }
};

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
