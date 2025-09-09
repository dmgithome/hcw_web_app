<template>
    <div class="user-management p-4">
        <!-- 查询条件 -->
        <n-card class="mb-4">
            <n-form :model="queryParams" label-placement="left">
                <n-grid :cols="5" :x-gap="3">
                    <n-gi :span="1">
                        <n-form-item label="用户名">
                            <n-select v-model:value="queryParams.name" :options="userOptions" filterable
                                placeholder="请选择用户" clearable style="width: 180px" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="耗材取用权限">
                            <n-select v-model:value="queryParams.dictionaryManagementPermission"
                                :options="dictionaryManagementPermissionOptions" clearable style="width: 180px" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <div class="flex justify-end;margin-left:30px">
                            <n-button type="primary" @click="handleSearch">查询</n-button>
                            <n-button type="default" class="ml-2" @click="handleReset">重置</n-button>
                        </div>
                    </n-gi>
                </n-grid>

            </n-form>
        </n-card>

        <!-- 操作工具栏 -->
        <div class="mb-4 flex justify-end gap-2">
            <n-button @click="handleRefresh">刷新</n-button>
            <n-button type="primary" @click="handleAdd">添加用户</n-button>
            <!-- <n-button type="info" @click="handleSync">同步SPD人员信息</n-button> -->
            <n-popconfirm
                :show-icon="false"
                @positive-click="handleConfirmClear"
                positive-text="确认清空"
                negative-text="取消"
                trigger="click"
                v-model:show="showClearConfirm" >
                <template #trigger>
                    <n-button type="warning">清空用户</n-button>
                </template>
                <div class="text-base font-medium">清空用户确认</div>
                <div class="text-gray-500">确定要清空所有用户数据吗？此操作不可恢复！</div>
            </n-popconfirm>
        </div>

        <!-- 数据表格 -->
        <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id" />
        <!-- 添加分页组件 -->
        <TablePaginate 
            :total="pagination.totalItems"
            :page-size="pagination.pageSize"
            :current-page="pagination.currentPage"
            @page-change="handlePageChange"
        />
        <EditAccountDialog ref="createDialog" @submit="handleSubmit" @refresh="handleRefresh" />
        <!-- 在模板底部添加密码修改对话框 -->
        <EditPassword ref="passwordDialog" @submit="handlePasswordSubmit" />
    </div>
</template>

<script setup lang="tsx">
import { h, ref, onMounted } from 'vue' // 添加生命周期钩子
import {
    NButton,
    NTag,
    NDataTable,
    NForm,
    NFormItem,
    NGrid,
    NGi,
    NSelect,
    useDialog, // 添加对话框hook引入
    useMessage
} from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import EditAccountDialog from './component/editAccountDialog.vue'
import EditPassword from './component/editPassword.vue'
import { fetchUserInfoList, clearUserInfo, deleteUserAccount, resetPassword, fetchUserSelectData } from '@/service/api/system';
import { useAuthStore } from '~/src/store'
import { createTableHeader } from '@/composables/table-header';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';

// 在setup上下文中添加对话框实例
const dialog = useDialog()
const message = useMessage()
const authStore = useAuthStore()

// 修改现有的重置密码方法
function handleResetPwd(row: any) {
    dialog.info({
        title: '确认重置密码',
        content: `确定要重置用户 ${row.name} 的密码吗？`,
        positiveText: '确认重置',
        negativeText: '取消',
        onPositiveClick: async () => {
            console.log("重置密码", 'targetUserId', row.id)
            try {
                const { data, error } = await resetPassword({
                    operatorUserId: Number(authStore.userInfo.userId), // 当前登录用户ID
                    targetUserId: row.id          // 目标用户ID

                });
                if (error) {
                    // message.error(error.msg || '密码重置失败');
                    return;
                }
                message.success('密码重置成功');
            } catch (error) {
                message.error('密码重置失败: ' + (error instanceof Error ? error.message : '未知错误'));
            }
        }
    })
    // 刷新

}


// 查询参数
const queryParams = ref({
    name: null,
    dictionaryManagementPermission: null,
    page: 1,
    pagesize: 10
})

// 修改权限选项配置
const dictionaryManagementPermissionOptions = [
    { label: '货柜组', value: 'cabinetGroup' },
    { label: '指定货柜', value: 'specifyCabinet' },
    { label: '按耗材取用权限', value: 'byOutboundOrder' }
];

// 表格列定义
const columns: DataTableColumns<any> = [
    {
        title: () => createTableHeader('序号'),
        key: 'index',
        render: (_, index) => index + 1
    },
    { title: () => createTableHeader('用户名'), key: 'name' },
    {
        title: () => createTableHeader('用户角色'), key: 'role', render: (row) => {

            //    显示role.name
            return row.role.name
        }
    },
    { title: () => createTableHeader('所属科室'), key: 'dept' },
    {
        title: () => createTableHeader('耗材取用权限'),
        key: 'dictionaryManagementPermission',
        render: row => {
            const permissionMap = {
                'byOutboundOrder': '按耗材取用权限',
                'cabinetGroup': '货柜组',
                'specifyCabinet': '指定货柜'
            };
            // 为了避免隐式的 'any' 类型错误，先对 row.dictionaryManagementPermission 进行类型检查
            const knownPermissions: Array<keyof typeof permissionMap> = ['byOutboundOrder', 'cabinetGroup', 'specifyCabinet'];
            const permissionText = knownPermissions.includes(row.dictionaryManagementPermission as keyof typeof permissionMap)
                ? permissionMap[row.dictionaryManagementPermission as keyof typeof permissionMap]
                : '未授权';
            return h(
                'span',  // 改为使用普通span元素
                {},  // 移除所有样式属性
                { default: () => permissionText }
            );
        }
    },
    {
        title: () => createTableHeader('指静脉'),
        key: 'vein',
        render: row => h(NTag, { type: row.vein?.id ? 'success' : 'default' },
            { default: () => row.vein && row.vein.id !== null ? '已录入' : '未录入' })
    },
    {
        title: () => createTableHeader('人脸'),
        key: 'face',
        render: row => h(NTag, { type: row.face?.id ? 'success' : 'default' },
            { default: () => row.face && row.face.id !== null ? '已录入' : '未录入' })
    },
    {
        title: () => createTableHeader('NFC'),
        key: 'nfc',
        render: row => h(NTag, { type: row.nfc?.id ? 'success' : 'default' },
            { default: () => row.nfc && row.nfc.id !== null ? '已录入' : '未录入' })
    },
    {
        title: () => createTableHeader('操作'),
        key: 'actions',
        render: (row) => h('div', { class: 'flex gap-2' }, [
            h(NButton, { size: 'small', onClick: () => handleEdit(row) }, '编辑'),
            h(NButton, { size: 'small', onClick: () => handleChangePwd(row) }, '修改密码'),
            h(NButton, {
                size: 'small',
                onClick: () => handleResetPwd(row)
            }, '重置密码'),
            row.id !== 1 && h(NButton, {  // 条件判断：ID为1的用户不显示删除按钮，防止误删系统管理员账户
                size: 'small',
                type: 'error',
                onClick: () => handleDelete(row)
            }, '删除')
        ].filter(Boolean))  // 过滤空元素

    }
]

// 添加用户信息接口类型
interface UserInfoItem {
    id: number
    name: string
    role: string
    dept: string
    dictionaryManagementPermission: string
}

// 修正表格数据类型
const tableData = ref<UserInfoItem[]>([]);


// 修改后的数据加载方法
const loadUserData = async () => {
    try {
       
        const response = await fetchUserInfoList({
            name: queryParams.value.name || undefined,
            dictionaryManagementPermission: queryParams.value.dictionaryManagementPermission || undefined,
            page: queryParams.value.page,
            pagesize: queryParams.value.pagesize
        });
        if (response.error) {
            // message.error("用户数据加载失败,错误原因：" + response.error + ";" + response.data)
            return;
        }
        tableData.value = (response.data?.items || []).map((item: any) => ({
            id: item.id,
            name: item.name,
            mobile: item.mobile, // 新增手机号字段
            status: item.status === 'disabled' ? '已禁用' : '正常',
            role: item.role,
            dept: item.dept?.name || '',
            deptID: item.deptID || '',
            dictionaryManagementPermission: item.dictionaryManagementPermission,
            specifyCabinetID: item.specifyCabinetID, // 新增按耗材取用权限ID
            vein: item.vein,
            face: item.face,
            nfc: item.nfc,


        }));
        // 添加总条数赋值
        pagination.value.totalItems = response.data?.total || 0;
    } catch (error) {
        console.error('用户数据加载失败:', error);
        message.error('用户数据加载失败');
    }
};

// 修改生命周期钩子
onMounted(() => {
    loadUserData();
});

const userOptions = ref<Array<{ label: string, value: string }>>([]);

// 获取用户下拉数据
const loadUserOptions = async () => {
    try {
        const { error, data } = await fetchUserSelectData();
        if (error) {
            // message.error(error.msg || '获取用户下拉数据失败');
            return;
        }
        interface UserOption {
            label: string;
            value: any;
        }
        // 检查 response.data 是否为数组且长度大于 0
        if (Array.isArray(data) && data.length > 0) {
            userOptions.value = data.map((user: UserOption) => ({
                label: user.label,
                value: user.label
            }));
        }
    } catch (error) {
        console.error('获取用户下拉数据失败:', error);
        message.error('获取用户下拉数据失败');
    }
};

// 在生命周期钩子中调用
onMounted(() => {
    loadUserData();
    loadUserOptions(); // 新增调用
});

async function handleDelete(row: any) {
    dialog.error({
        title: '删除用户确认',
        content: `确定要删除用户「${row.name}」吗？此操作不可恢复！`,
        positiveText: '确认删除',
        negativeText: '取消',
        onPositiveClick: async () => {
            try {
                const { error, data } = await deleteUserAccount({ id: row.id });
                if (error) {
                    // message.error(error.msg || '用户删除失败');
                    return;
                }
                await loadUserData();
                await loadUserOptions();
                message.success(data?.message || '用户删除成功');
            } catch (error) {
                console.error('删除失败:', error);
                message.error('用户删除失败: ' + (error instanceof Error ? error.message : '未知错误'));
            }
        }
    });
}

function handleSearch() {
    console.log('查询参数:', queryParams.value);
    queryParams.value.page = 1;
    loadUserData(); // 直接调用现有的数据加载方法
}

// 修改重置方法
function handleReset() {
    queryParams.value = {
        name: null,
        dictionaryManagementPermission: null,
        page: 1,
        pagesize: pagination.value.pageSize
    };
    pagination.value.currentPage = 1;
    loadUserData();
}

// 在setup顶部声明对话框引用 (约第50行)
const createDialog = ref<{
    open: (data?: any) => void
}>()

// 修正后的handleAdd方法 (约第174行)
const handleAdd = () => {
    createDialog.value?.open()
}


const handleSubmit = (formData: any) => {
    if (formData.id) {
        // 编辑模式：更新现有数据
        const index = tableData.value.findIndex(item => item.id === formData.id)
        if (index > -1) {
            tableData.value[index] = {
                ...tableData.value[index],
                ...formData,
                dictionaryManagementPermission: formData.dictionaryManagementPermissionType === '已授权'
            }
        }
    } else {
        // 添加模式：插入新数据
        tableData.value = [...tableData.value, {
            id: Date.now(),
            ...formData,
            dictionaryManagementPermission: formData.dictionaryManagementPermissionType === '已授权',
            vein: formData.biometrics.vein,
            face: formData.biometrics.face,
            nfc: formData.biometrics.nfc
        }]
    }
}
const handleSync = () => console.log('同步SPD人员信息')
const handleEdit = (row: any) => {
    // 删除方法内部的重复声明，直接使用顶部声明的createDialog引用

    console.log("变价", row);

    createDialog.value?.open(row)
}

// 添加密码修改对话框引用

const passwordDialog = ref<{
    open: (userData: any) => void
}>()

// 修改密码操作方法
const handleChangePwd = (row: any) => {
    passwordDialog.value?.open({
        id: row.id,
        username: row.name  // 添加用户名传递
    });
}
// 提交密码修改
const handlePasswordSubmit = (formData: any) => {
    console.log('提交密码修改:', formData)
}

// 在现有方法中添加刷新功能
const handleRefresh = async () => {
    try {
        const loadingReactive = message.loading('正在刷新数据...', { duration: 0 });
        await loadUserData();
        await loadUserOptions();
        loadingReactive.destroy();
        message.success('数据刷新成功');
    } catch (error) {
        console.error('刷新失败:', error);
        message.error('数据刷新失败');
    }
};

// 在setup上下文中添加状态控制
const showClearConfirm = ref(false);

// 修改后的清空方法
const handleConfirmClear = async () => {
    let loadingReactive: any;
    showClearConfirm.value = false; // 显示确认框
    try {
        loadingReactive = message.loading('正在清空数据中，请稍等...', { duration: 0 });
        const { data, error } = await clearUserInfo();
        if (error) return;
        
        await loadUserData();
        message.success(data.data || '用户数据清空成功');
    } catch (error) {
        console.error('清空失败:', error);
        message.error(error instanceof Error ? 
          '用户数据清空失败: ' + error.message : 
          '用户数据清空失败: 未知错误');
    } finally {
        loadingReactive?.destroy();
        await loadUserData();
        showClearConfirm.value = false; // 强制关闭确认框
    }
};

// 删除原有的 handleClear 方法
// 添加分页状态管理
const pagination = ref({
    totalItems: 0,
    pageSize: paginateSize,
    currentPage: 1
});

// 添加分页事件处理
const handlePageChange = (newPage: number) => {
    pagination.value.currentPage = newPage;
    queryParams.value.page = newPage;
    loadUserData();
};
</script>



<style scoped>
.user-management {
    @apply rounded-lg shadow;
}

.n-form-item {
    @apply mb-4;
}
</style>
