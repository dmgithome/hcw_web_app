<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 80vw; max-width: 1200px" title="添加耗材" :bordered="false">
            <!-- 查询条件 -->
            <n-form :model="queryParams" label-placement="left" label-width="auto">
                <n-grid :cols="24" :x-gap="24">
                    <n-gi :span="8">
                        <n-form-item label="耗材子编码">
                            <n-input v-model:value="queryParams.code" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="8">
                        <n-form-item label="耗材名称">
                            <n-input v-model:value="queryParams.name" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="8">
                        <n-form-item label="规格型号">
                            <n-input v-model:value="queryParams.spec" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="8">
                        <n-form-item label="品牌">
                            <n-input v-model:value="queryParams.brand" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="8">
                        <n-form-item label="生产厂家">
                            <n-input v-model:value="queryParams.manufacturer" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="8" class="flex items-center">
                        <n-button type="primary" @click="handleSearch">查询</n-button>
                        <n-button class="ml-4" @click="resetSearch">重置</n-button>
                    </n-gi>
                </n-grid>
            </n-form>

            <!-- 数据表格 -->
            <!-- 显示已选中的耗材数量，使用 selectedRows 的长度而不是 selectedKeys -->
            <n-p class="mb-4">已选中 {{ selectedRows.length }} 项耗材</n-p>
            <!-- 添加checked-row-keys绑定，确保表格选中状态与checkedRowKeys同步 -->
            <n-data-table 
                :columns="columns" 
                :data="consumableList" 
                :row-key="row => String(row.id)"
                :checked-row-keys="checkedRowKeys"
                @update:checked-row-keys="handleCheck" 
                :default-checked-row-keys="checkedRowKeys"
                :loading="loading" 
                :row-props="rowProps" />
            <TablePaginate :total="paginate.totalItems" :page-size="paginate.pageSize"
                :current-page="paginate.currentPage" @page-change="handlePageChange" />

            <template #footer>
                <div class="flex justify-end gap-2">
                    <n-button @click="visible = false">取消</n-button>
                    <n-button type="primary" @click="handleConfirm">确定</n-button>
                </div>
            </template>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, defineEmits, onMounted, onUnmounted, watch } from 'vue'
import TablePaginate from '@/components/common/table-paginate.vue'
import type { DataTableColumns } from 'naive-ui'
// API调用：从字典服务获取耗材字典列表
import { fetchConsumableDictionaryList } from '@/service/api/dictionary'
import { paginateSize } from '@/settings/table-paginate';
import { NButton, NTag, useMessage, useDialog } from 'naive-ui'
import { addExpiryWarningConsumable, Type } from '@/service/api/system'

// 新增：接收父组件的表格数据，用于对比耗材子编码
const props = defineProps<{
    parentTableData?: any[]; // 父组件的表格数据，用于对比耗材子编码
}>();

const visible = ref(false)
// 跨页选择机制：使用 checkedRowKeys 存储选中行的 id，支持跨页选择
const checkedRowKeys = ref<string[]>([])
// 跨页选择机制：使用 selectedRows 存储选中行的完整数据，确保翻页后数据不丢失
const selectedRows = ref<ConsumableItem[]>([])
const paginate = ref({ 
    totalItems: 100, 
    pageSize: paginateSize, 
    currentPage: 1
})

const loading = ref(false)
const message = useMessage()
// API数据存储：存储从 fetchConsumableDictionaryList 获取的耗材列表
const consumableList = ref<ConsumableItem[]>([])

// 修改后的列定义
function createColumns(): DataTableColumns<ConsumableItem> {
    return [
        { 
            type: 'selection',
            fixed: 'left',
            multiple: true,
            disabled: (row) => false, // 所有行都可选
            options: ['none', 'all']
        },
        { title: '耗材子编码', key: 'subCode' },
        { title: '耗材名称', key: 'name' },
        { title: '规格型号', key: 'specifiacation' },
        { title: '生产厂家', key: 'manufacturer' },
        { title: '品牌', key: 'brand' },
        { title: '单位', key: 'unit' },
    ]
}

// 修改后的columns使用
const columns = createColumns()
const open = () => {
    visible.value = true
    loadConsumableData()  // 在打开弹窗时加载数据
}

// 移除onMounted钩子中的loadConsumableData调用
onMounted(() => {
    // 这里不再需要加载数据
})

const emit = defineEmits(['confirm'])

// 初始化查询参数
const queryParams = ref({
    code: '',
    name: '',
    spec: '',
    brand: '',
    manufacturer: ''
})

// 跨页选择机制：处理选中行状态变化，支持跨页选择
// 当用户选中或取消选中表格行时，这个函数会被调用
// 它会更新 checkedRowKeys 和 selectedRows，确保即使翻页后，选中状态也不会丢失
const handleCheck = (keys: (string | number)[]) => {
    console.log('选中行变化，新的选中键:', keys);
    
    // 将所有键转换为字符串类型，确保类型一致性
    checkedRowKeys.value = keys.map(key => String(key));
    
    // 打印当前页面的数据，用于调试
    console.log('当前页面的表格数据:', consumableList.value);
    
    // 更新当前页面的选中行数据
    const currentPageSelected = consumableList.value.filter(item => 
        checkedRowKeys.value.includes(String(item.id))
    );
    console.log('当前页面选中的数据:', currentPageSelected);
    
    // 保留其他页面已选中但当前页面不存在的数据
    const otherPagesSelected = selectedRows.value.filter(item => 
        !consumableList.value.some(row => String(row.id) === String(item.id))
    );
    console.log('其他页面选中的数据:', otherPagesSelected);
    
    // 合并当前页面和其他页面的选中数据
    selectedRows.value = [...otherPagesSelected, ...currentPageSelected];
    
    console.log('更新后的 selectedRows 长度:', selectedRows.value.length);
    console.log('更新后的 selectedRows 内容:', JSON.stringify(selectedRows.value));
}

// 简化的确认处理：直接调用API添加耗材，不再传递数据给父组件
// 当用户点击确定按钮时，直接调用API保存数据，然后关闭对话框
// 父组件会自动刷新数据以显示最新状态
const handleConfirm = async () => {
    try {
        console.log('确认按钮点击，当前选中的行键数量:', checkedRowKeys.value.length);
        console.log('确认按钮点击，已选中的所有行数据数量:', selectedRows.value.length);
        
        if (selectedRows.value.length === 0) {
            message.error('请至少选择一项耗材')
            return
        }

        // 字段映射：将API返回的字段映射为API需要的字段格式
        // subCode -> code, specifiacation -> spec
        // 添加 expiryWarningTime 字段以满足 API 类型要求
        const selected = selectedRows.value.map(item => ({
            id: item.id,
            code: item.subCode,  // API字段映射：subCode -> code
            name: item.name,
            spec: item.specifiacation,  // API字段映射：specifiacation -> spec
            manufacturer: item.manufacturer,
            brand: item.brand,
            unit: item.unit,
            expiryWarningTime: null as number | null,  // 添加必需的 expiryWarningTime 字段，初始值为 null
        }));

        // 直接调用API添加效期预警耗材
        // 后端会处理数据保存，前端不需要再传递给父组件
        const { data, error } = await addExpiryWarningConsumable({
            list: selected
        });

        if (error) {
            message.error('添加效期预警耗材失败: ' + ( error));
            return;
        }

        // 成功后直接关闭对话框，不再向父组件传递数据
        // 父组件会通过自动刷新机制获取最新数据
        message.success('添加成功')
        visible.value = false
        // 清空选中状态
        checkedRowKeys.value = []
        selectedRows.value = []
        
        // 通知父组件刷新数据（不传递具体数据）
        emit('confirm')
    } catch (error) {
        console.error('添加效期预警耗材失败:', error)
        message.error('添加效期预警耗材失败: ' + (error instanceof Error ? error.message : '未知错误'))
    }
}


// 添加类型定义
interface ConsumableItem {
    id: string
    subCode: string  // API字段：耗材子编码
    name: string
    specifiacation: string  // API字段：规格型号（注意拼写）
    manufacturer: string
    brand: string
    unit: string
}


const resetSearch = () => {
    queryParams.value = {
        code: '',
        name: '',
        spec: '',
        brand: '',
        manufacturer: ''
    }
    loadConsumableData()
}



// API调用：获取所有耗材字典数据的方法
// 调用 fetchConsumableDictionaryList API 获取耗材字典列表
const loadConsumableData = async () => {
    try {
        const { data, error } = await fetchConsumableDictionaryList({
        ...queryParams.value,
        page: paginate.value.currentPage,
        pagesize: paginate.value.pageSize,
        type: Type.Enable,

    });
    
    if (error) {
        message.error('获取所有耗材字典列表失败: ' + error);
        return;
    }
    
    if (data) {
        // 确保每个项目都有唯一的 id
        consumableList.value = data.items.map(item => ({
            ...item,
            id: String(item.id) // 确保 id 为字符串类型
        }));
        paginate.value.totalItems = data.total; // 更新总条数
        
        // 跨页选择机制：在数据加载完成后，检查当前页面中是否有已选中的行
        // 这确保了在搜索或翻页后，表格能够正确显示选中状态
        console.log('检查当前页面中的选中行...');
        const currentPageIds = consumableList.value.map(item => String(item.id));
        const selectedIds = checkedRowKeys.value.filter(id => currentPageIds.includes(id));
        console.log('当前页面中的选中行ID:', selectedIds);
        
        // 确保 selectedRows 中包含当前页面中已选中行的完整数据
        selectedIds.forEach(id => {
            const rowData = consumableList.value.find(item => String(item.id) === id);
            if (rowData && !selectedRows.value.some(item => String(item.id) === id)) {
                selectedRows.value.push(rowData);
            }
        });
        
        // 新增：对比父组件表格数据，自动选中已存在的耗材子编码
        if (props.parentTableData && props.parentTableData.length > 0) {
            console.log('开始对比父组件表格数据，自动选中已存在的耗材子编码...');
            
            // 获取父组件中已存在的耗材子编码列表
            const parentSubCodes = props.parentTableData.map(item => item.code || item.subCode).filter(Boolean);
            console.log('父组件中的耗材子编码列表:', parentSubCodes);
            
            // 遍历当前页面的表格数据，检查是否存在于父组件中
            consumableList.value.forEach(item => {
                const itemSubCode = item.subCode;
                if (itemSubCode && parentSubCodes.includes(itemSubCode)) {
                    const itemId = String(item.id);
                    
                    // 如果该项目的耗材子编码在父组件中存在，且当前未被选中，则自动选中
                    if (!checkedRowKeys.value.includes(itemId)) {
                        console.log(`自动选中耗材子编码: ${itemSubCode}, 耗材名称: ${item.name}`);
                        checkedRowKeys.value.push(itemId);
                        
                        // 同时添加到 selectedRows 中
                        if (!selectedRows.value.some(selectedItem => String(selectedItem.id) === itemId)) {
                            selectedRows.value.push(item);
                        }
                    }
                }
            });
            
            console.log('自动选中完成，当前选中的行键:', checkedRowKeys.value);
            console.log('自动选中完成，当前选中的行数据数量:', selectedRows.value.length);
        }
        
        console.log('更新后的 selectedRows 长度:', selectedRows.value.length);
    }
    } catch (error) {
        console.error('加载耗材数据失败:', error)
        message.error('加载耗材数据失败')
    } finally {
        loading.value = false
    }
}

// 修改handleSearch方法
const handleSearch = async () => {
    paginate.value.currentPage = 1
    await loadConsumableData()
}

// 跨页选择机制：处理分页变化
// 当用户切换页码时，这个函数会被调用
// 它会更新当前页码，并执行数据加载逻辑
// 由于我们改进了 selectedRows 的存储方式，翻页后已选中的数据不会丢失
async function handlePageChange(page: number) {
    console.log('页码变化，新页码:', page);
    paginate.value.currentPage = page
    await loadConsumableData()
    
    // 注意：在数据加载完成后，表格会自动根据 checkedRowKeys 显示选中状态
    // 因为我们在 handleCheck 中保留了所有页面的选中状态
}

// 定义行属性函数，用于设置表格行的样式
// 移除onClick事件，避免与表格内置选中机制冲突
// 表格的选中状态完全由 :checked-row-keys 和 @update:checked-row-keys 管理
const rowProps = (row: ConsumableItem) => {
    return {
        style: {
            cursor: 'pointer' // 鼠标悬停时显示指针
        }
        // 注释：移除了onClick事件，因为它与表格内置的选中机制产生冲突
        // 现在选中状态完全由表格的 :checked-row-keys 绑定和 handleCheck 函数管理
    };
};

// 监听对话框可见性变化
// 当对话框关闭时，清空选中状态
watch(() => visible.value, (newVisible) => {
    if (newVisible) {
        console.log('对话框打开，重新加载数据...');
        // 对话框打开时，重新加载数据
        loadConsumableData();
    } else {
        console.log('对话框关闭，清空选中状态...');
        // 对话框关闭时，清空选中状态
        checkedRowKeys.value = [];
        selectedRows.value = [];
    }
});

onUnmounted(() => {
    // 清空缓存
    checkedRowKeys.value = [];
    selectedRows.value = [];
    queryParams.value = {
        code: '',
        name: '',
        spec: '',
        brand: '',
        manufacturer: ''
    }
})

defineExpose({ open })
</script>
