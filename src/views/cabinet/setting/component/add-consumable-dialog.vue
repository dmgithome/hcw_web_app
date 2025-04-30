<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 80vw; max-width: 1200px" title="添加耗材" :bordered="false">
            <!-- 查询条件 -->
            <n-form :model="queryParams" label-placement="left" label-width="auto">
                <n-grid :cols="24" :x-gap="24">
                    <n-gi :span="8">
                        <n-form-item label="耗材子编码">
                            <n-input v-model:value="queryParams.subCode" />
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
            <n-data-table 
                :columns="columns" 
                :data="consumableList" 
                :row-key="row => row.id"
                @update:checked-row-keys="handleCheck" 
                :loading="loading" />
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
import { ref, defineEmits, onMounted, onUnmounted } from 'vue'
import TablePaginate from '@/components/common/table-paginate.vue'
import type { DataTableColumns } from 'naive-ui'

const visible = ref(false)
const selectedKeys = ref<string[]>([])
const paginate = ref<{ totalItems: number, pageSize: number, currentPage: number }>(
    { totalItems: 100, pageSize: 10, currentPage: 1 }
)
const loading = ref(false)

// 模拟数据
const consumableList = ref([
    { id: '1', subCode: 'HC-0011', name: '医用外科口罩', spec: '50片/盒', manufacturer: '3M中国', brand: '3M', unit: '盒', batch: 'B001', packageSpec: '100片/盒', packageContent: 100, packageUnit: '盒' },
    { id: '2', subCode: 'HC-002', name: '医用外科手套', spec: 'L号', manufacturer: '蓝帆医疗', brand: '蓝帆', unit: '双', batch: '202308B', packageSpec: '100双/箱', packageContent: 100, packageUnit: '双' }
]) // 结构需与父组件表格数据一致

// 修改后的列定义
function createColumns(): DataTableColumns<ConsumableItem> {
    return [
        { 
            type: 'selection',
            fixed: 'left',
        },
        { title: '耗材子编码', key: 'subCode' },
        { title: '耗材名称', key: 'name' },
        { title: '规格型号', key: 'spec' },
        { title: '生产厂家', key: 'manufacturer' },
        { title: '品牌', key: 'brand' },
        { title: '单位', key: 'unit' },
        { title: '批号', key: 'batch' },
        { title: '销售包装规格', key: 'packageSpec' },
        { title: '销售包装含量', key: 'packageContent' },
        { title: '销售包装单位', key: 'packageUnit' }
    ]
}

// 修改后的columns使用
const columns = createColumns()
const open = () => {
    visible.value = true
}

const emit = defineEmits(['confirm'])

// 初始化查询参数
const queryParams = ref({
    subCode: '',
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
const handleConfirm = () => {
    // 发送请求

    const selected = consumableList.value.filter(item =>
        selectedKeys.value.includes(item.id)
    )
    emit('confirm', selected)
    visible.value = false
    selectedKeys.value = [] // 清空选中
}


// 添加类型定义
interface ConsumableItem {
    id: string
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
}

// 查询和重置方法
const handleSearch = () => {
    // 实际应调用API，此处模拟过滤
    console.log('执行查询:', queryParams.value)
}

const resetSearch = () => {
    queryParams.value = {
        subCode: '',
        name: '',
        spec: '',
        brand: '',
        manufacturer: ''
    }
}


function handlePageChange(page: number) {
    paginate.value.currentPage = page;
    console.log('当前页码:', page);
}

onMounted(() => {
    // 初始化查询
    // 请求数据

})

onUnmounted(() => {
    // 清空缓存
    selectedKeys.value = [];
    queryParams.value = {
        subCode: '',
        name: '',
        spec: '',
        brand: '',
        manufacturer: ''
    }
})

defineExpose({ open })
</script>