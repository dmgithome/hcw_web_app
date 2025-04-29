<template>
    <div>
        <!-- 条件查询区域 -->
        <div class="query-area">
            <n-form :model="queryForm" :label-width="100" label-placement="left" inline>
                <!-- 修改为网格布局 -->
                <div class="grid grid-cols-4 gap-4">
                    <!-- label和select 并列 -->
                    <div class="flex items-center">
                        <label class="mr-2 " style="width: 5rem;">取用人</label>
                        <n-select v-model="queryForm.user" :options="userOptions" placeholder="请选择取用人" />
                    </div>
                    <div class="flex items-center">
                        <label class="mr-2 " style="width: 5rem;">取用货柜</label>
                        <n-select v-model="queryForm.cabinet" :options="cabinetOptions" placeholder="请选择取用货柜" />
                    </div>
                    <div class="flex items-center">
                        <label class="mr-2 " style="width: 5rem;">耗材名称</label>
                        <n-input v-model="queryForm.consumableName" placeholder="请输入耗材名称" />
                    </div>
                    <div class="flex items-center">
                        <label class="mr-2 " style="width: 5rem;">唯一码</label>
                        <n-input v-model="queryForm.uniqueCode" placeholder="请输入唯一码" />
                    </div>
                    <div class="flex items-center"> <!-- 日期范围 -->
                        <label class="mr-2 " style="width: 5rem;">取用时间</label>
                        <n-date-picker v-model:value="queryForm.dateRange" type="daterange" placeholder="请选择日期范围"
                            :disabled-date="disableFutureDate" />
                    </div>
                    <div>
                        <!-- 添加两个日期按钮 -->
                        <n-button type="primary" @click="handleToday" class="mx-2">今天</n-button>
                        <n-button type="primary" @click="handleYesterday">昨天</n-button>
                    </div>

                    <!-- 为查询按钮添加跨 4 列的样式 -->
                    <n-form-item class="col-span-4 flex justify-end">
                        <n-button type="primary" @click="handleQuery">查询</n-button>
                        <n-button type="primary" style="margin-left: 10px;" @click="handleReset">重置</n-button>
                    </n-form-item>
                </div>
            </n-form>
        </div>
        <!-- 内容显示区域 -->
        <div class="table-area">
            <div>
                <!-- 描述 -->
                <label class="mr-2 " style="width: 5rem;color: #797979;">
                    未归还耗材数：{{ tableData.length }}
                </label>

            </div>
            <n-data-table :columns="columns" :data="tableData" />
            <!-- 分页组件 -->
            <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
                :current-page="pagination.currentPage" @page-change="handlePageChange" />
        </div>
    </div>
</template>

<script setup lang="tsx">
import { ref } from 'vue';
import TablePaginate from "@/components/common/table-paginate.vue";
import { paginateSize } from "@/settings/table-paginate"



// 查询表单数据 
const queryForm = ref<{
    user: string,
    cabinet: string,
    consumableName: string,
    uniqueCode: string,
    dateRange: number | [number, number] | undefined |null
}>({
    user: '',
    cabinet: '',
    consumableName: '',
    uniqueCode: '',
    dateRange: undefined,
});

// 取用人选项
const userOptions = ref([
    { label: '用户1', value: 'user1' },
    { label: '用户2', value: 'user2' },
    // 可根据实际情况添加更多选项
]);

// 取用货柜选项
const cabinetOptions = ref([
    { label: '货柜1', value: 'cabinet1' },
    { label: '货柜2', value: 'cabinet2' },
    // 可根据实际情况添加更多选项
]);

//分页配置
const pagination = ref({
    totalItems: 100,
    pageSize: paginateSize,
    currentPage: 1
})
const handlePageChange = (newPage: number) => {
    console.log('当前页码:', newPage);
    pagination.value.currentPage = newPage;
    // 这里执行数据加载逻辑
};

// 表格列配置
const columns = ref([
    { title: '耗材自编码', key: 'code' },
    { title: '耗材名称', key: 'name' },
    { title: '规格型号', key: 'spec' },
    { title: '生产厂家', key: 'manufacturer' },
    { title: '唯一码', key: 'uniqueCode' },
    { title: '批号', key: 'batchNumber' },
    { title: '取用人', key: 'user' },
    { title: '取用时间', key: 'takeTime' },
    { title: '取用货柜', key: 'cabinet' },
    { title: '数量', key: 'quantity' },
]);

// 表格数据
const tableData = ref([
    // 可根据实际情况添加更多数据
]);

// 处理查询操作
const handleQuery = () => {
    console.log('查询参数:', queryForm.value);
    // 这里可以添加实际的查询逻辑
};

// 处理重置操作
const handleReset = () => {
    queryForm.value = {
        user: '',
        cabinet: '',
        consumableName: '',
        uniqueCode: '',
        dateRange: null,
    };
};

// 处理今天操作
const handleToday = () => {
    
    const today = new Date().getTime();
    
    queryForm.value.dateRange = [today, today];
}

// 处理昨天操作
const handleYesterday = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    queryForm.value.dateRange = [yesterday.getTime(), yesterday.getTime()];
}

// 禁用未来日期函数
const disableFutureDate = (timestamp: number) => {
    const today = new Date().setHours(0, 0, 0, 0);
    return timestamp > today;
};
</script>

<style scoped>
.query-area {
    margin-bottom: 20px;
}

.table-area {
    margin-top: 20px;
}
</style>