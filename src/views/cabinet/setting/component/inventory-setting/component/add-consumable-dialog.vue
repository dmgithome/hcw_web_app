<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 80vw; max-width: 1200px;font-size: 20px;" title="添加耗材" :bordered="false">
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
            <n-p class="mb-4">已选中 {{ selectedKeys.length }} 项耗材</n-p>
            <n-data-table :columns="columns" :data="consumableList" :row-key="row => row.id"
                @update:checked-row-keys="handleCheck" :loading="loading" />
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
import { ref, onMounted, onUnmounted } from 'vue'
import TablePaginate from '@/components/common/table-paginate.vue'
import type { DataTableColumns } from 'naive-ui'
import { fetchLocalConsumableDictionaryList } from '@/service/api/dictionary'
import { paginateSize } from '@/settings/table-paginate';
import { NButton, NTag, useMessage, useDialog } from 'naive-ui'
import { addStockWarningConsumable } from '@/service/api/parameter'
import { createTableHeader } from '~/src/composables/table-header';

const visible = ref(false)
const selectedKeys = ref<string[]>([])
const paginate = ref({
    totalItems: 0,
    pageSize: paginateSize,
    currentPage: 1
})

const loading = ref(false)
const message = useMessage()
// 删除模拟数据
const consumableList = ref<ConsumableItem[]>([])

// 修改后的列定义
function createColumns(): DataTableColumns<ConsumableItem> {
    return [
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
        { title: () => createTableHeader('销售包装规格'), key: 'sellPkgSpec' }, 
        { title: () => createTableHeader('销售包装含量'), key: 'sellPkgUnitNum' },
        { title: () => createTableHeader('销售包装单位'), key: 'sellPkgUnit' }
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

const emit = defineEmits(["refresh"])

// 初始化查询参数
const queryParams = ref({
    code: '',
    name: '',
    spec: '',
    brand: '',
    manufacturer: ''
})

// 处理选中行
const handleCheck = (keys: (string | number)[]) => {
    selectedKeys.value = keys as string[] // 根据实际id类型进行断言
    console.log('选中行:', keys);

    // 或使用类型转换
    // selectedKeys.value = keys.map(String)
}

// 确认选择
const handleConfirm = async () => {
    try {
        const selected = consumableList.value.filter(item =>
            selectedKeys.value.includes(item.id)
        )

        if (selected.length === 0) {
            message.error('请至少选择一项耗材')
            return
        }

        // 调用API添加库存预警耗材
        const { error } = await addStockWarningConsumable({
            list: selected.map(item => ({
                code: item.subCode,
                name: item.name,
                spec: item.specifiacation,
                manufacturer: item.manufacturer,
                brand: item.brand,
                unit: item.unit,
                sellPkgSpec: item.sellPkgSpec,
                sellPkgUnit: item.sellPkgUnit,
                sellPkgUnitNum: item.sellPkgUnitNum
            }))
        });
        if (error) {
            return;
        }
        emit("refresh")
        visible.value = false
        selectedKeys.value = [] // 清空选中
        message.success('添加成功')
    } catch (error) {
        console.error('添加库存预警耗材失败:', error)
        message.error('添加库存预警耗材失败: ' + (error instanceof Error ? error.message : '未知错误'))
    }
}


// 添加类型定义
interface ConsumableItem {
    id: string | number
    subCode: string
    name: string
    specifiacation: string
    manufacturer: string
    brand: string
    unit: string
    sellPkgSpec: string |undefined
    sellPkgUnitNum: number
    sellPkgUnit: string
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



// 获取所有耗材字典数据的方法
const loadConsumableData = async () => {
    try {
        const { data, error } = await fetchLocalConsumableDictionaryList({
            ...queryParams.value,
            page: paginate.value.currentPage,
            pagesize: paginate.value.pageSize,
            type: ''
        });

        if (error) {
            message.error('获取所有耗材字典列表失败: ' + error);
            return;
        }

        if (data) {
            consumableList.value = data.items; // 将返回的数据项赋值给consumableList
            paginate.value.totalItems = data.total; // 更新总条数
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

// 修改handlePageChange方法
async function handlePageChange(page: number) {
    paginate.value.currentPage = page
    await loadConsumableData()
}

onUnmounted(() => {
    // 清空缓存
    selectedKeys.value = [];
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
