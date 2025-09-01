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
            <n-form :model="queryParams" label-placement="left">
                <n-grid :cols="4" :x-gap="4">
                    <n-gi :span="1">
                        <n-form-item label="耗材子编码">
                            <n-input v-model:value="queryParams.code" style="width: 180px" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="耗材名称">
                            <n-input v-model:value="queryParams.name" style="width: 180px" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="规格型号">
                            <n-input v-model:value="queryParams.spec" style="width: 180px" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="字典状态">
                            <n-select v-model:value="queryParams.type" :options="dictionaryStatusOptions"
                                style="width: 180px" />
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
        <n-data-table :columns="createColumns()" :row-key="row => row.id" :data="tableData"
            :checked-row-keys="selectedRows" @update:checked-row-keys="handleCheck" />
        <TablePaginate :total="pagination.totalItems" :page-size="pagination.pagesize"
            :current-page="pagination.currentPage" @page-change="handlePageChange" />
        <!-- 添加/编辑对话框 -->
        <add-dialog ref="addDialogRef" @confirm="handleAddConfirm" />
    </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted, watch } from 'vue'
import { NButton, NDataTable, NForm, NFormItem, NGrid, NGi, NSelect, NTag } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import AddDialog from './component/addDialog.vue'
import TablePaginate from '~/src/components/common/table-paginate.vue'
import { paginateSize } from "@/settings/table-paginate";
import {
    fetchConsumableDictionaryList,
    UpdateConsumableDictionaryList,
    clearConsumableDictionaryList,
    fetchLocalConsumableDictionaryList,
    deleteLocalConsumableDictionaryList
} from '@/service/api/dictionary'

import { isArray } from '~/src/utils'
import { createTableHeader } from '@/composables/table-header';

const activeView = ref<'local' | 'all'>('local')

//分页配置
const pagination = ref({
    totalItems: 0,
    pagesize: paginateSize,
    currentPage: 1,
});
// 修改现有方法
const handleSearch = () => {
    console.log('查询参数:', queryParams.value)
    pagination.value.currentPage = 1; // 重置页码为1
    loadData() // 新增
}

const handlePageChange = (newPage: number) => {
    // 新增：边界检查确保页码有效
    const totalPages = Math.ceil(pagination.value.totalItems / pagination.value.pagesize);
    if (newPage < 1) newPage = 1;
    if (newPage > totalPages) newPage = totalPages;
    pagination.value.currentPage = newPage;
    loadData();
}

// 查询参数
const queryParams = ref<{
    code: string;
    name: string;
    spec: string;
    type: string;
    page: number;
    pagesize: number;
}>({
    code: '',
    name: '',
    spec: '',
    type: "",
    page: pagination.value.currentPage,
    pagesize: pagination.value.pagesize,
})

interface DictionaryTableColumn {
    id: number;
    subCode: string;
    name: string;
    specifiacation: string;
    manufacturer: string;
    brand: string;
    unit: string;
    sellPkgSpec: string;
    sellPkgUnit: string;
    sellPkgUnitNum: number;
    dictionaryStatus: boolean;
}

// 表格列定义
const createColumns = (): DataTableColumns<DictionaryTableColumn> => {
    const baseColumns = [
        { title: () => createTableHeader('耗材子编码'), key: 'subCode' },
        { title: () => createTableHeader('耗材名称'), key: 'name' },
        { title: () => createTableHeader('规格型号'), key: 'specifiacation' },
        { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
        { title: () => createTableHeader('品牌'), key: 'brand' },
        { title: () => createTableHeader('单位'), key: 'unit' },
        { title: () => createTableHeader('销售包装规格'), key: 'sellPkgSpec' },
        { title: () => createTableHeader('销售包装单位'), key: 'sellPkgUnit' },
        { title: () => createTableHeader('销售包装含量'), key: 'sellPkgUnitNum' },
        {
            title: () => createTableHeader('字典状态'),
            key: 'dictionaryStatus',
            render: (row: DictionaryTableColumn) => h(
                NTag,
                { type: row.dictionaryStatus ? 'success' : 'error' },
                { default: () => row.dictionaryStatus ? '使用中' : '停用' }
            )
        }
    ];

    return activeView.value === 'local'
        ? [{ type: 'selection' }, ...baseColumns]
        : baseColumns;
}

// 模拟数据
const tableData = ref<CabinetManagement.DictionItemsParams[]>([]); // 初始化为空数组

// 修改数据加载方法
const loadData = async () => {
    try {
        selectedRows.value = [];
        // 新增：同步当前页码到查询参数
        queryParams.value.page = pagination.value.currentPage;
        if (activeView.value === 'all') {
            const { data, error } = await fetchConsumableDictionaryList({
                ...queryParams.value
            });

            if (error) {
                return;
            }

            if (data.items && isArray(data.items)) {
                tableData.value = data.items.map(item => ({
                    ...item,
                    // 转换字典状态值
                    dictionaryStatus: item.dictionaryStatus ? 'enable' : 'stop'
                }));
                pagination.value.totalItems = data.total;
                pagination.value.currentPage = data.page;
                pagination.value.pagesize = data.pagesize;
            }
        } else {
            // 本地字典分页参数同步
            queryParams.value.page = pagination.value.currentPage;
            // 调用本地耗材字典接口
            const { data, error } = await fetchLocalConsumableDictionaryList({
                ...queryParams.value
            });
            if (error) {
                return
            }
            if (data && isArray(data.items)) {
                tableData.value = data.items;
                pagination.value.totalItems = data.total;
            }
            pagination.value.currentPage = data.page;
            pagination.value.pagesize = data.pagesize;
        }
    } catch (error) {
        console.error('数据加载失败:', error);
        window.$message?.error('数据加载失败');
    }
};

// 修改视图切换监听
watch(activeView, (newVal) => {
    handleReset()

    loadData()
});
// 字典状态选项
const dictionaryStatusOptions = [
    { label: '使用中', value: 'enable' },
    { label: '停用', value: 'stop' }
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


// 修改处理方法
const handleAddConfirm = async (successRows: any[]) => {
    try {
        await loadData(); 
        selectedRows.value = []; 
        // 仅在有新添加时显示提示
        if (successRows.length > 0) {
            window.$message?.success('添加成功');
        }
    } catch (error) {
        console.error('数据刷新失败:', error);
    }
}
const handleDelete = () => {
    if (selectedRows.value.length === 0) {
        window.$message?.warning('请选择要删除的内容');
        return;
    }

    // 获取选中项的耗材名称
    const selectedNames = tableData.value
        .filter(item => selectedRows.value.includes(item.id))
        .map(item => item.name)
        .join('、');

    window.$dialog?.warning({
        title: '删除确认',
        content: `是否确认删除耗材「${selectedNames}」？`,
        positiveText: '确认',
        negativeText: '取消',
        onPositiveClick: async () => {
            try {
                const { data, error } = await deleteLocalConsumableDictionaryList({
                    idList: selectedRows.value
                });
                if (error) {
                    return
                }
                window.$message?.success(data + "");
                // 删除成功后刷新数据
                loadData();
                selectedRows.value = [];
            } catch (error) {
                console.error('删除失败:', error);
                window.$message?.error('删除失败');
            }
        }
    });
}
const handleSync = async () => {
    const isSyncing = ref(false); // 新增加载状态变量
    window.$dialog?.warning({
        title: '同步确认',
        content: () => h('div', [
            h('div', { style: 'font-size:18px;' }, '是否从SPD同步所有耗材信息？'),
            isSyncing.value && h('div', {
                style: 'display: flex; align-items: center; margin-top: 8px; color: #999'
            }, [
                h('div', {
                    style: 'width: 14px; height: 14px; border: 2px solid #ccc; border-top-color: #2d8cf0; border-radius: 50%; margin-right: 8px; animation: spin 1s linear infinite;font-size:18px;'
                }),
                '数据同步中...'
            ])
        ]),
        positiveText: '确认',
        negativeText: '取消',
        positiveButtonProps: {          // 新增按钮配置
            loading: isSyncing.value,   // 绑定加载状态
            disabled: isSyncing.value   // 加载时禁用
        },
        negativeButtonProps: {
            disabled: isSyncing.value   // 加载时禁用取消按钮
        },
        onPositiveClick: async () => {
            isSyncing.value = true;    // 开始加载
            try {
                const { data, error } = await UpdateConsumableDictionaryList();
                if (error) {
                    isSyncing.value = false; // 错误时重置状态
                    return
                }
                window.$message?.success(data + "");
                loadData();
            } catch (error) {
                console.error('同步失败:', error);
                window.$message?.error('同步失败');
            } finally {
                isSyncing.value = false; // 最终重置加载状态
            }
        }
    });
}

const handleClear = () => {
    const isSyncing = ref(false); // 新增加载状态变量
    window.$dialog?.warning({
        title: '清空确认',
        content: () => h('div', [
            h('div', {
                style: 'font-size:18px;'
            }, '是否清空所有耗材字典信息？'),
            isSyncing.value && h('div', {
                style: 'display: flex; align-items: center; margin-top: 8px; color: #999'
            }, [
                h('div', {
                    style: 'width: 14px; height: 14px; border: 2px solid #ccc; border-top-color: #2d8cf0; border-radius: 50%; margin-right: 8px; animation: spin 1s linear infinite;font-size:18px;'
                }),
                '数据清空中...'
            ])
        ]),
        positiveText: '确认',
        negativeText: '取消',
        onPositiveClick: async () => {
            try {
                const { data, error } = await clearConsumableDictionaryList();
                if (error) {
                    return
                }
                window.$message?.success(data + "");
                loadData(); // 清空成功后刷新数据
            } catch (error) {
                console.error('清空失败:', error);
                window.$message?.error('清空失败');
            } finally {
                isSyncing.value = false; // 最终重置加载状态
            }
        }
    });
}


function handleReset() {
    queryParams.value = {
        code: '',
        name: '',
        spec: '',
        type: "",
        page: 1,
        pagesize: pagination.value.pagesize,
    }
    pagination.value.currentPage = 1;
    loadData()
}

// 初始化加载数据
onMounted(() => {
    loadData()
})
</script>

<style scoped>
.dictionary-view {
    @apply rounded-lg;
}

@keyframes spin {
    0% {
        transform: rotate(0deg);
    }

    100% {
        transform: rotate(360deg);
    }
}
</style>
