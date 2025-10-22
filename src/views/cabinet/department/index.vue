<template>
  <!-- 使用 flex 布局并设置 justify-content 为 flex-end 来实现右对齐 -->
  <div class="flex justify-end">
    <!-- 右上角保存按钮 -->
    <div>
      <n-button type="primary" @click="handleSaveAllChanges">保存所有修改</n-button>
    </div>
  </div>
  <!-- 使用 flex 布局的容器 -->
  <div class="mt-8 flex gap-4">
    <!-- 货柜组信息卡片 -->
    <div class="flex-1 h-full">
      <n-card class="h-full" title="货柜组信息">
        <!-- 展示货柜信息 -->
        <div>
          <span>
            货柜组名称:
            <span v-if="!isEditingGroupName">
              {{ cabinetGroupInfo.name }}
            </span>
          </span>
          <n-icon
            v-if="!isEditingGroupName"
            :component="EditOutlined"
            class="ml-2 cursor-pointer"
            @click="handleEditGroupName"
          />
          <n-input v-else v-model:value="cabinetGroupInfo.name" :disabled="isSaving" style="width: 160px" />
          <span class="ml-4">
            货柜组唯一编码:
            <span v-if="!isEditingGroupName">
              {{ cabinetGroupInfo.sdCode }}
            </span>
          </span>
          <n-icon
            v-if="!isEditingGroupName"
            :component="EditOutlined"
            class="ml-2 cursor-pointer"
            @click="handleEditGroupName"
          />
          <n-input v-else v-model:value="cabinetGroupInfo.sdCode" :disabled="isSaving" style="width: 160px" />
        </div>
        <div>
          <span>绑定SPD仓库名称: {{ cabinetGroupInfo.rpName }}</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="showSpdEditDialog = true" />
          <span class="ml-4">仓库ID: {{ cabinetGroupInfo.rpId }}</span>
        </div>
      </n-card>
    </div>
    <!-- 科室信息卡片 -->
    <div class="flex-1 h-full">
      <n-card class="h-full" title="科室信息">
        <div v-if="!isEditingDepartmentName" class="inline-flex items-center mb-2">
          <span>科室名称: {{ cabinetGroupInfo.dept?.name }}</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="handleEditDepartmentName" />
        </div>
        <div v-else class="inline-flex items-center mb-2">
          <span class="mr-2">科室名称:</span>
          <n-input v-model:value="cabinetGroupInfo.dept.name" :disabled="isSaving" size="small" style="width: 200px" />
        </div>
        <n-button type="primary" class="ml-2 mb-2" @click="showDeptSelectDialog = true">选择</n-button>
        <span class="ml-4">科室编号: {{ cabinetGroupInfo.dept?.code }}</span>
        <div v-if="!isEditingDepartmentLocation" class="mt-2">
          <span>科室位置: {{ cabinetGroupInfo.dept?.address }}</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="handleEditDepartmentLocation" />
        </div>
        <div v-else class="inline-flex items-center mt-2">
          <span class="mr-2">科室位置:</span>
          <n-input
            v-model:value="cabinetGroupInfo.dept.address"
            :disabled="isSaving"
            size="small"
            style="width: 200px"
          />
        </div>
      </n-card>
    </div>
  </div>
  <!-- 批量添加货柜按钮 -->
  <div class="mt-4">
    <n-button type="primary" @click="showBatchAddContainersDialog = true">批量添加货柜</n-button>
  </div>
  <!-- 货柜表格 -->
  <div class="mt-4">
    <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id" :virtual-scroll="true" :max-height="'70vh'" />
  </div>
  <!-- 添加对话框组件 -->
  <HandleDialog
    v-model:visible="showSpdEditDialog"
    :row-data="{}"
    :rp-name="cabinetGroupInfo.rpName"
    :rp-id="cabinetGroupInfo.rpId"
    @bind-success="handleBindSuccess"
  />
  <!-- 添加编辑货柜对话框组件 -->
  <EditCabinetDialog
    v-model:visible="showEditCabinetDialog"
    :row-data="editCabinetCabinetParams"
    @submit="handleSubmitCabinetEdit"
    @refresh="refreshTableData"
  />
  <!-- 添加设置主柜对话框组件 -->
  <SetAsMainCabinetDialog v-model:visible="showSetAsMainCabinetDialog" :row-data="selectedCabinetParams" />

  <BatchAddContainersDialog
    v-model:visible="showBatchAddContainersDialog"
    :existing-cabinets="tableData"
    :cabinet-group-id="cabinetGroupInfo.id"
    @refresh="refreshTableData"
  />
  <!-- 科室选择对话框组件 -->
  <DeptSelectDialog
    v-model:visible="showDeptSelectDialog"
    :dept-name="cabinetGroupInfo.dept?.name || ''"
    :dept-id="cabinetGroupInfo.dept?.id || null"
    :dept-code="cabinetGroupInfo.dept?.code || ''"
    @bind-success="handleDeptBindSuccess"
  />
</template>

<script setup lang="ts">
import { ref, h, onMounted, computed } from 'vue';
import { NDataTable, NButton, NIcon, NInput, useMessage, useDialog } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { EditOutlined } from '@vicons/antd'; // 导入编辑图标
import { useDeviceStore } from '@/store';
import { fetchDevicesApi } from '@/service/api/cabinet';
import {
  getCabinetGroupAndDepartment,
  updateCabinetGroup,
  deleteCabinetByID,
  setAsMainCabinet
} from '@/service/api/deptcabinetgroup';
import { createTableHeader } from '@/composables/table-header';
import HandleDialog from './edit-warehouse-name/dialog.vue'; // 导入对话框组件
import DeptSelectDialog from './edit-dept-name/dialog.vue'; // 导入科室选择对话框组件
import EditCabinetDialog from './edit-cabinet/dialog.vue'; // 导入编辑货柜对话框组件
// 导入设置主柜对话框组件
import SetAsMainCabinetDialog from './setas-main-cabinet/dialog.vue';
import BatchAddContainersDialog from './batch-add-containers/dialog.vue';
// 从 vue 中导入 computed

// 新增控制编辑货柜对话框显示状态的响应式变量
const showEditCabinetDialog = ref(false);

const message = useMessage();
const dialog = useDialog(); // 添加这行

// 货柜组名称
const isEditingGroupName = ref(false);
const isSaving = ref(false);
const deviceStore = useDeviceStore();

// 表格列配置
// 定义table数据类型
interface CabinetParams {
  id: string | number;
  cabinetGroup: string;
  name: string;
  type: string;
  ipAddress: string;
  macAddress: string;
  status: string;
  sdCode: string;
  cabinetGroupInfo: {
    id: string | number;
    name: string;
  };
}

// 定义科室与货柜组信息数据类型
interface cabinetGroupInfo {
  addressIp: string;
  created_at: string;
  depID: number;
  dept: {
    // 修改为对象类型
    id: string;
    name: string;
    address: string;
    code: string;
  };
  id: number;
  name: string;
  rpId: number | null;
  rpName: string;
  sdCode: string;
  sdIp: string;
  sdType: 'main' | 'secondary';
  updated_at: string;
}

// 更新columns定义
const columns = ref<DataTableColumns<CabinetParams>>([
  {
    type: 'selection'
    // 移除key属性
  },
  {
    title: () => createTableHeader('货柜组名称'),
    key: 'cabinetGroup.name'
  },
  {
    title: () => createTableHeader('货柜名称'),
    key: 'name'
  },
  {
    title: () => createTableHeader('货柜类型'),
    key: 'type',
    render: row => {
      return row.type === 'main' ? '主柜' : '副柜';
    }
  },
  {
    title: () => createTableHeader('IP地址'),
    key: 'ipAddress'
  },
  {
    title: () => createTableHeader('Mac地址'),
    key: 'macAddress'
  },
  {
    title: () => createTableHeader('状态'),
    key: 'status',
    render: row => {
      return h(
        'span',
        {
          style: {
            color: row.status === 'offline' ? 'red' : 'inherit'
          }
        },
        row.status === 'online' ? '在线' : '离线'
      );
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: (row: CabinetParams) => {
      const buttons = [];

      if (row.type !== 'main') {
        buttons.push(
          h(
            NButton,
            { type: 'primary', onClick: () => handleSetMainCabinet(row), size: 'medium', class: 'mr-2' },
            '设置为主柜'
          )
        );
      }

      buttons.push(
        h(
          NButton,
          {
            type: 'primary',
            onClick: () => {
              console.log('当前行数据:', row);
              showEditCabinetDialog.value = true;
              editCabinetCabinetParams.value = row;
            },
            size: 'medium',
            class: 'mr-2'
          },
          '编辑'
        ),
        h(NButton, { type: 'error', onClick: () => handleDelete(row), size: 'medium' }, '删除')
      );

      if (row.type === 'main') {
        buttons.unshift(
          h(
            NButton,
            {
              type: 'default',
              disabled: true,
              size: 'medium',
              class: 'mr-2'
            },
            '已绑定'
          )
        );
      }

      return buttons;
    }
  }
]);

// 新增编辑货柜行数据变量
const editCabinetCabinetParams = ref({});

// 表格数据
const tableData = ref<any[]>([]);

// 科室信息
const departmentName = ref(''); // 修改为 departmentName
const address = ref('');
const departmentCode = ref(''); // 新增科室编号

const cabinetGroupInfo = ref<any>({}); // 新增货柜组信息响应式变量

// 在onMounted中获取数据
onMounted(async () => {
  try {
    // 获取货柜列表
    const devicesResponse = await fetchDevicesApi(1);
    tableData.value = devicesResponse.data || [];

    // 获取货柜组和科室信息
    const cabinetGroupResponse = await getCabinetGroupAndDepartment();
    if (cabinetGroupResponse.data) {
      cabinetGroupInfo.value = cabinetGroupResponse.data;
      // 确保dept对象存在
      if (cabinetGroupInfo.value.dept) {
        departmentName.value = cabinetGroupInfo.value.dept.name || '';
        address.value = cabinetGroupInfo.value.dept.address || '';
        departmentCode.value = cabinetGroupInfo.value.dept.code || ''; // 新增科室编号
        console.log('-----------', cabinetGroupInfo.value.dept);
      }
    }
  } catch (error) {
    console.error('数据加载失败:', error);
  }
});

// 控制设置主柜对话框显示状态的响应式变量
const showSetAsMainCabinetDialog = ref(false);
// 选中行的数据
const selectedCabinetParams = ref({});

const mainCabinet = computed(() => tableData.value.find(item => item.type === 'main'));

const mainCabinetName = computed(() => mainCabinet.value?.name);

// 设置为主柜的处理函数
const handleSetMainCabinet = async (row: any) => {
  try {
    dialog.warning({
      title: '确认设置',
      content: mainCabinetName.value
        ? `当前主柜为${mainCabinetName.value}，是否解绑并设置${row.name}为主柜？`
        : `是否确定将${row.name}设置为主柜？`,
      positiveText: '确定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          const response = await setAsMainCabinet({ newMainCabinetId: row.id });
          if (response.error) return;
          message.success('设置成功');
          deviceStore.fetchDevices();
          refreshTableData();
        } catch (error) {
          console.error('设置主柜失败:', error);
          message.error('设置主柜失败');
        }
      }
    });
  } catch (error) {
    console.error('设置操作异常:', error);
  }
};

// 删除的处理函数
const handleDelete = async (row: any) => {
  try {
    dialog.warning({
      // 直接使用已初始化的dialog
      title: '确认删除',
      content: `是否确认删除货柜${row.name}?`,
      positiveText: '确定',
      negativeText: '取消',
      onPositiveClick: async () => {
        try {
          const { data, error } = await deleteCabinetByID({ ID: row.id });
          if (error) {
            return;
          }
          message.success(`${data}`);
          refreshTableData();
          deviceStore.fetchDevices();
        } catch (error) {
          console.error('删除货柜失败:', error);
          message.error('删除货柜失败');
        }
      }
    });
  } catch (error) {
    console.error('删除操作异常:', error);
  }
};

// 编辑货柜组名称的处理函数
const handleEditGroupName = () => {
  isEditingGroupName.value = true;
};

// 科室名称
const isEditingDepartmentName = ref(false);

// 编辑科室名称的处理函数
const handleEditDepartmentName = () => {
  isEditingDepartmentName.value = true;
};

// 科室位置
const isEditingDepartmentLocation = ref(false);

// 编辑科室位置的处理函数
const handleEditDepartmentLocation = () => {
  isEditingDepartmentLocation.value = true;
};

// 新增控制SPD仓库名称编辑对话框显示状态的响应式变量
const showSpdEditDialog = ref(false);
const handleSubmitCabinetEdit = (formData: any) => {
  const index = tableData.value.findIndex(item => item.id === formData.id);
  if (index !== -1) {
    tableData.value[index] = {
      ...tableData.value[index],
      name: formData.name,
      type: formData.type === 'main' ? '主柜' : '副柜'
    };
  }
};

// 新增选择对话框显示状态的响应式变量
const showDeptSelectDialog = ref(false);

const refreshTableData = async () => {
  try {
    const devicesResponse = await fetchDevicesApi(1);
    tableData.value = devicesResponse.data || [];
  } catch (error) {
    console.error('刷新数据失败:', error);
  }
};

// 保存所有修改的处理函数
const handleSaveAllChanges = async () => {
  try {
    isSaving.value = true;
    const params = {
      sdCode: cabinetGroupInfo.value.sdCode,
      name: cabinetGroupInfo.value.name,
      deptName: cabinetGroupInfo.value.dept?.name,
      deptCode: cabinetGroupInfo.value.dept?.code, // 添加科室编号
      deptAddress: cabinetGroupInfo.value.dept?.address,
      addressIP: cabinetGroupInfo.value.addressIp,
      rpId: cabinetGroupInfo.value.rpId,
      rpName: cabinetGroupInfo.value.rpName
    };
    console.log('999', params);

    const { data, error } = await updateCabinetGroup(params);
    if (error) {
      return;
    }
    message.success('保存成功');
    // 新增：重置所有编辑状态
    isEditingGroupName.value = false;
    isEditingDepartmentName.value = false;
    isEditingDepartmentLocation.value = false;
    departmentCode.value = ''; // 新增：重置科室编号
    refreshTableData();
  } catch (error) {
    console.error('保存失败:', error);
    message.error('保存失败');
  } finally {
    isSaving.value = false;
  }
};

const handleBindSuccess = (payload: { rpName: string; rpId: number | null }) => {
  cabinetGroupInfo.value.rpName = payload.rpName;
  cabinetGroupInfo.value.rpId = payload.rpId;
};

// 科室绑定成功返回处理函数
const handleDeptBindSuccess = (payload: { name: string; id: string | null; orgcode: string; deptaddress: string }) => {
  if (!cabinetGroupInfo.value.dept) {
    cabinetGroupInfo.value.dept = {};
  }
  cabinetGroupInfo.value.dept.name = payload.name;
  cabinetGroupInfo.value.dept.id = payload.id;
  cabinetGroupInfo.value.dept.code = payload.orgcode; // 科室编号
  cabinetGroupInfo.value.dept.address = payload.deptaddress; // 科室地址
  message.success('科室选择成功');
  console.log('2222', cabinetGroupInfo.value.dept);
};

// 新增控制批量添加货柜对话框显示状态的响应式变量
const showBatchAddContainersDialog = ref(false);
</script>

<style scoped>
.mr-2 {
  margin-right: 0.5rem;
  /* 可以根据需要调整间距大小 */
}
span {
  font-size: 16px;
}
</style>
