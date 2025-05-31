<template>
    <div class="system-setting p-6" style="border:1px solid #eee">
        <!-- 标题部分 -->
        <n-card>
            <div class="flex items-center">
                <n-icon class="mr-1" size="23">
                    <Settings />
                </n-icon>
                <h1 class="text-xl font-semibold">接口管理</h1>
            </div>
        </n-card>
        <!-- 设置表单 -->
        <n-card>
            <div class="flex justify-end mb-4">
                <n-button type="primary" class="mr-2" @click="handleAdd">新增</n-button>
            </div>
            <n-data-table :columns="createColumns()" :row-key="row => row.id"  :data="tableData" @update:checked-row-keys="handleCheck" />
        </n-card>
        <edit-interface ref="editInterfaceRef" @submit="handleSubmit" v-model:show="showEditModal"/>
        <!-- 添加分页组件 -->
        <TablePaginate
            :total="pagination.totalItems"
            :page-size="pagination.pageSize"
            :current-page="pagination.currentPage"
            @page-change="handlePageChange"
        />
    </div>
</template>

<script setup lang="ts">
import { ref, watch, h } from "vue";
import {
    NIcon,
    NForm,
    NFormItem,
    NInputNumber,
    NSwitch,
    NTimePicker,
    NButton,
    NText,
    NInput,
    NDataTable
} from 'naive-ui'
import { Settings } from '@vicons/ionicons5'
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import type { DataTableColumns } from 'naive-ui'
// 修改导入语句
import { 
  fetchInterfaceManagementList,
  deleteInterfaceManagementList,
  startOrStopInterfaceManagementList 
} from '@/service/api/system';
// 当模块没有默认导出时，使用命名导入
// 若模块没有导出命名成员 'EditInterface'，尝试默认导入
import EditInterface from './component/editinterface.vue';
import { useDialog } from 'naive-ui';


// 定义行选择配置
const checkedRowKeys = ref<string[]>([]);

// 定义新的表格项类型
interface InterfaceItem {
  id: number;
  type: string; // 接口类型
  interfaceChineseName: string; // 接口中文名称
  interfaceName: string; // 接口名
  value: string; // 值
  status: string; // 接口执行状态
  page: number; // 页码
  pagesize: number; // 每页显示数量
  total: number; // 总记录数
}
// 分页配置
const pagination = ref({
    totalItems: 100,
    pageSize: paginateSize,
    currentPage: 1
  });
// 表格列定义
const handleToggleStatus = async (row: InterfaceItem) =>
 {
  console.log('切换状态:', row);
  try {
    const dialog = useDialog();
    dialog.warning({
      title: '状态切换确认',
      content: `确定要${row.status === 'enable' ? '停用' : '启用'}该接口吗？`,
      positiveText: '确认',
      negativeText: '取消',
      onPositiveClick: async () => {

        await startOrStopInterfaceManagementList({ 
          id: row.id,
          status: row.status === 'enable' ? 'stop' : 'enable'
        });
        
        // 添加本地状态更新逻辑
        const newStatus = row.status === 'enable' ? 'stop' : 'enable';
        const index = tableData.value.findIndex(item => item.id === row.id);
        if (index > -1) {
          tableData.value[index].status = newStatus;
        }
        
        window.$message?.success(`接口已${newStatus === 'enable' ? '启用' : '停用'}`);
      }
    });
  } catch (error) {
    console.error('状态切换失败:', error);
    window.$message?.error('操作失败，请检查接口状态');
  }
};

// 在createColumns函数中修改操作按钮的onClick处理
const createColumns = (): DataTableColumns<SystemManagement.getInterfaceInfoList> => {
  const baseColumns = [
    {
      type: 'selection', // 复选框列类型
      key: 'selection',
      fixed: 'left'
    },
    { 
      title: '序号', 
      key: 'index',
      render: (_: any, index: number) => index + 1 
    },
    { title: '接口类型', key: 'type' },
    { title: '接口中文名称', key: 'interfaceChineseName' },
    { title: '接口名', key: 'interfaceName' },
    { title: '值', key: 'value' },
    { 
      title: '接口执行状态', 
      key: 'status',
      render: (row: InterfaceItem) => {
        if (row.status === 'stop') {  // 修改判断条件为stop
          return h('span', { style: 'color: red;' }, '停用');
        }
        return h('span', { style: 'color: #18a058;' }, '使用中');  // 新增使用中状态显示
      }
    },
    { 
      title: '操作', 
      key: 'action',
      render: (row: InterfaceItem) => {
        return h('div', { class: 'flex gap-2' }, [
          h(NButton, {
            size: 'medium',
            type: 'primary',
            onClick: () => handleEditSingle(row)
          }, { default: () => '编辑' }),
          
          h(NButton, {
            size: 'medium',
            type: 'error',
            onClick: () => handleDeleteSingle(row.id)
          }, { default: () => '删除' }),
          
          // 保留原有状态切换按钮
          h(NButton as any, {
            type: row.status === 'enable' ? 'error' : 'success',
            onClick: () => handleToggleStatus(row)
          }, { default: () => row.status === 'enable' ? '停用' : '启用' })
        ])
      }
    }
  ];
  return baseColumns as DataTableColumns<SystemManagement.getInterfaceInfoList>;
};

// 新增单个编辑处理方法
const handleEditSingle = (row: InterfaceItem) => {
  checkedRowKeys.value = [row.id.toString()]
  editInterfaceRef.value?.open(row);
};

const dialog = useDialog();

const handleDelete = async () => {
    try {
        if (checkedRowKeys.value.length === 0) {
            window.$message?.warning('请选择要删除的记录');
            return;
        }
        
        dialog.warning({
            title: '删除确认',
            content: '是否删除选中接口？',
            positiveText: '确认',
            negativeText: '取消',
            onPositiveClick: async () => {
                await deleteInterfaceManagementList({ IDlist: checkedRowKeys.value.map(Number) });
                window.$message?.success('删除成功');
                loadData();
                checkedRowKeys.value = [];
            }
        });
    } catch (error) {
        console.error('删除失败:', error);
        window.$message?.error('删除操作失败');
    }
};

// 修改后的单个删除处理方法 
const handleDeleteSingle = async (id: number) => {
    dialog.warning({
        title: '删除确认',
        content: '是否删除此接口？',
        positiveText: '确认',
        negativeText: '取消',
        onPositiveClick: async () => {
            try {
// 原代码中 id.toString() 会将数字转为字符串，导致类型不匹配，直接使用 id 即可
await deleteInterfaceManagementList({ IDlist: [id] });
                window.$message?.success('删除成功');
                loadData(); // 刷新数据
            } catch (error) {
                console.error('删除失败:', error);
                window.$message?.error('删除操作失败');
            }
        }
    });
};

// 移除模板中多余的编辑/删除按钮
// 移除模拟数据，初始化为空数组
const tableData = ref<InterfaceItem[]>([]);

// 添加数据加载方法
const loadData = async () => {
  try {
    
    const result = await fetchInterfaceManagementList();
    
    if (result.data) {
tableData.value = result.data.map((item: InterfaceItem) => ({
        ...item,
        type: item.type,
        interfaceChineseName: item.interfaceChineseName,
        status: item.status
      }));
      pagination.value.totalItems = result.data.total || 0; // ✅ 处理空值
    }
  } catch (error) {
    console.error('数据加载失败:', error);
    window.$message?.error('接口数据加载失败');
  }
};


// 在onMounted中添加初始化加载
import { onMounted } from 'vue';
onMounted(() => {
  loadData();
});

// 修改分页处理函数
const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  loadData();
};


const editInterfaceRef = ref<InstanceType<typeof EditInterface>>();

const handleAdd = () => {
    editInterfaceRef.value?.open();
};

// 修正后的handleEdit方法
const handleEdit = () => {
    if (checkedRowKeys.value.length === 0) {
        window.$message?.warning('请先选择要编辑的记录');
        return;
    }
// 由于 item.id 是 number 类型，checkedRowKeys.value[0] 是 string 类型，需要将字符串转为数字进行比较
const selectedData = tableData.value.find(item => item.id === Number(checkedRowKeys.value[0]));
    editInterfaceRef.value?.open(selectedData);
};
const showEditModal = ref(false) // 确保状态变量存在

// 修改后的handleSubmit回调
const handleSubmit = (formData: any) => {
    if (formData.id) {
        // 更新现有数据
        const index = tableData.value.findIndex(item => item.id === formData.id);
        if (index > -1) {
            tableData.value.splice(index, 1, formData);
        }
    } else {
        // 新增数据（保留原有逻辑）
        tableData.value = [...tableData.value, {
            id: Date.now(),
            ...formData
        }]
    }
    // 刷新数据（根据实际接口返回数据决定是否保留）
    loadData();
}


// 修改弹窗组件引用
</script>

<style scoped>
.system-setting {
    @apply bg-gray-50 min-h-screen;
}

.n-form-item {
    @apply mb-6;
}
</style>