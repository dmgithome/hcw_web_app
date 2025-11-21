<template>
  <n-tabs v-model:value="activeTab" type="line" class="mb-4">
    <n-tab-pane name="cabinet" tab="设备/货柜" />
    <n-tab-pane name="location" tab="地点维护" />
  </n-tabs>
  <div v-show="activeTab === 'cabinet'">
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
            <n-button
              v-if="cabinetGroupInfo.rpId !== null && cabinetGroupInfo.rpId !== undefined"
              type="error"
              size="small"
              class="ml-4 mr-2"
              :loading="isUnbinding"
              @click="handleUnbindWarehouse"
            >
              解除绑定
            </n-button>
            <span>仓库ID: {{ cabinetGroupInfo.rpId }}</span>
          </div>
        </n-card>
      </div>
      <!-- 科室信息区域按新口径移除 -->
    </div>
    <!-- 批量添加货柜按钮 -->
    <div class="mt-4 flex gap-2">
      <n-button type="primary" @click="showBatchAddContainersDialog = true">批量添加货柜</n-button>
      <n-button @click="showAddCabinetDialog = true">新增货柜</n-button>
    </div>
    <!-- 货柜表格 -->
    <div class="mt-4">
      <n-data-table
        :columns="columns"
        :data="tableData"
        :row-key="row => row.id"
        :virtual-scroll="true"
        :max-height="'70vh'"
      />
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
    <!-- 单个新增货柜对话框组件 -->
    <AddCabinetDialog
      v-model:visible="showAddCabinetDialog"
      :cabinet-group-id="cabinetGroupInfo.id || null"
      @refresh="refreshTableData"
    />
    <!-- 科室选择对话框组件已删除 -->
  </div>
  <div v-show="activeTab === 'location'">
    <LocationManager />
  </div>
</template>

<script setup lang="ts">
import { ref, h, onMounted, computed } from 'vue';
import { NDataTable, NButton, NIcon, NInput, useMessage, useDialog, NTabs, NTabPane } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { EditOutlined } from '@vicons/antd'; // 导入编辑图标
import { useDeviceStore } from '@/store';
import { fetchDevicesApi } from '@/service/api/cabinet';
import {
  getCabinetGroupAndDepartment,
  updateCabinetGroup,
  deleteCabinetByID,
  setAsMainCabinet,
  unbindSpdWarehouse
} from '@/service/api/deptcabinetgroup';
import { createTableHeader } from '@/composables/table-header';
import LocationManager from './location/LocationManager.vue';
import AddCabinetDialog from './add-cabinet/dialog.vue';
import HandleDialog from './edit-warehouse-name/dialog.vue'; // 导入对话框组件
import EditCabinetDialog from './edit-cabinet/dialog.vue'; // 导入编辑货柜对话框组件
// 导入设置主柜对话框组件
import SetAsMainCabinetDialog from './setas-main-cabinet/dialog.vue';
import BatchAddContainersDialog from './batch-add-containers/dialog.vue';
// 从 vue 中导入 computed

// 新增控制编辑货柜对话框显示状态的响应式变量
const showEditCabinetDialog = ref(false);
const activeTab = ref<'cabinet' | 'location'>('cabinet');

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

// 不再维护科室信息

const cabinetGroupInfo = ref<any>({}); // 新增货柜组信息响应式变量

// 在onMounted中获取数据
onMounted(async () => {
  try {
    // 获取货柜列表
    const devicesResponse = await fetchDevicesApi(1);
    tableData.value = devicesResponse.data || [];

    // 获取货柜组信息
    const cabinetGroupResponse = await getCabinetGroupAndDepartment();
    if (cabinetGroupResponse.data) {
      cabinetGroupInfo.value = cabinetGroupResponse.data;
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

// 删除科室编辑状态与方法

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

// 解绑loading
const isUnbinding = ref(false);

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
    // 重置编辑状态
    isEditingGroupName.value = false;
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

// 解除绑定SPD仓库
const handleUnbindWarehouse = async () => {
  dialog.warning({
    title: '确认解除绑定',
    content: `是否解除与仓库(名称: ${cabinetGroupInfo.value.rpName || '-'} , ID: ${
      cabinetGroupInfo.value.rpId ?? '-'
    })的绑定？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        isUnbinding.value = true;
        const sdCode = cabinetGroupInfo.value.sdCode || cabinetGroupInfo.value.sdcode;
        if (!sdCode) {
          message.error('缺少sdCode，无法解绑');
          return;
        }
        // 仅通过 updateCabinetGroup 触发服务端解绑与本地置空，避免重复调用
        cabinetGroupInfo.value.rpName = '';
        cabinetGroupInfo.value.rpId = null;
        await updateCabinetGroup({
          sdCode,
          name: cabinetGroupInfo.value.name,
          rpId: null,
          rpName: ''
        });
        message.success('已解除绑定');
      } catch (e) {
        console.error('解绑失败', e);
        message.error('解绑失败');
      } finally {
        isUnbinding.value = false;
      }
    }
  });
};

// 新增控制批量添加货柜对话框显示状态的响应式变量
const showBatchAddContainersDialog = ref(false);
const showAddCabinetDialog = ref(false);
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
