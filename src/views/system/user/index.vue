<template>
    <div class="user-management p-4">
        <!-- 查询条件 -->
        <n-card class="mb-4">
            <n-form :model="queryParams" label-placement="left">
                <n-grid :cols="24" :x-gap="24">
                    <n-gi :span="6">
                        <n-form-item label="用户名">
                            <n-input v-model:value="queryParams.username" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <n-form-item label="耗材权限">
                            <n-select v-model:value="queryParams.permission" :options="permissionOptions" />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="6">
                        <div class="flex justify-end">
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
            <n-button type="warning" @click="handleClear">清空用户</n-button>
            <n-button type="primary" @click="handleAdd">添加用户</n-button>
            <n-button type="info" @click="handleSync">同步SPD人员信息</n-button>
        </div>

        <!-- 数据表格 -->
        <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id" />
        <EditAccountDialog ref="createDialog" @submit="handleSubmit"  />
    </div>
</template>

<script setup lang="tsx">
import { h, ref } from 'vue'
import {
    NButton,
    NTag,
    NDataTable,
    NForm,
    NFormItem,
    NGrid,
    NGi,
    NSelect
} from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import EditAccountDialog from './component/editAccountDialog.vue'

// 查询参数
const queryParams = ref({
    username: '',
    permission: null
})

// 权限选项
const permissionOptions = [
    { label: '货柜组', value: 1 },
    { label: '指定货柜', value: 2 },
    { label: '按出库单', value: 3 }
]

// 表格列定义
const columns: DataTableColumns<any> = [
    {
        title: '序号',
        key: 'index',
        render: (_, index) => index + 1
    },
    { title: '用户名', key: 'username' },
    { title: '用户角色', key: 'role' },
    { title: '所属科室', key: 'department' },
    {
        title: '耗材权限',
        key: 'permission',
        render: row => h(
            NTag,
            { type: row.permission ? 'success' : 'error' },
            { default: () => row.permission ? '已授权' : '未授权' }
        )
    },
    {
        title: '指静脉',
        key: 'fingerprint',
        render: row => h(NTag, { type: row.fingerprint ? 'success' : 'default' },
            { default: () => row.fingerprint ? '已录入' : '未录入' })
    },
    {
        title: '人脸',
        key: 'face',
        render: row => h(NTag, { type: row.face ? 'success' : 'default' },
            { default: () => row.face ? '已录入' : '未录入' })
    },
    {
        title: 'NFC',
        key: 'nfc',
        render: row => h(NTag, { type: row.nfc ? 'success' : 'default' },
            { default: () => row.nfc ? '已录入' : '未录入' })
    },
    {
        title: '操作',
        key: 'actions',
        render: (row) => h('div', { class: 'flex gap-2' }, [
            h(NButton, { size: 'small', onClick: () => handleEdit(row) }, '编辑'),
            h(NButton, { size: 'small', onClick: () => handleChangePwd(row) }, '修改密码'),
            row.role === '管理员' && h(NButton, {
                size: 'small',
                onClick: () => handleResetPwd(row)
            }, '重置密码'),
            h(NButton, {
                size: 'small',
                type: 'error',
                onClick: () => handleDelete(row)
            }, '删除')
        ])
    }
]

// 模拟数据
const tableData = ref([
    {
        id: 1,
        username: 'admin',
        role: '管理员',
        department: '信息科',
        permission: true,
        fingerprint: true,
        face: true,
        nfc: false
    },
    {
        id: 2,
        username: 'doctor_zhang',
        role: '医生',
        department: '外科',
        permission: true,
        fingerprint: false,
        face: true,
        nfc: true
    },
    {
        id: 3,
        username: 'nurse_li',
        role: '护士',
        department: '护理部',
        permission: false,
        fingerprint: true,
        face: false,
        nfc: true
    }
])

// 修改对话框引用声明
const createDialog = ref<{
    open: (rowData?: any) => void
    close: () => void
}>()

// 操作方法
const handleRefresh = () => console.log('刷新操作')
const handleClear = () => console.log('清空用户')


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
        permission: formData.permissionType === '已授权'
      }
    }
  } else {
    // 添加模式：插入新数据
    tableData.value = [...tableData.value, {
      id: Date.now(),
      ...formData,
      permission: formData.permissionType === '已授权',
      fingerprint: formData.biometrics.fingerprint,
      face: formData.biometrics.face,
      nfc: formData.biometrics.nfc
    }]
  }
}
const handleSync = () => console.log('同步SPD人员信息')
const handleEdit = (row: any) => {
    createDialog.value?.open(row) // 直接传递当前行数据
}

const handleChangePwd = (row: any) => console.log('修改密码:', row)
const handleResetPwd = (row: any) => console.log('重置密码:', row)
const handleDelete = (row: any) => console.log('删除:', row)

function handleSearch() {
    console.log('查询参数:', queryParams.value)
}

function handleReset() {
    queryParams.value = {
        username: '',
        permission: null
    }
}


</script>

<style scoped>
.user-management {
    @apply bg-white rounded-lg shadow;
}

.n-form-item {
    @apply mb-4;
}
</style>