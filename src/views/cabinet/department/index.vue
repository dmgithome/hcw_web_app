<template>
  <n-tabs v-model:value="activeTab" type="line" class="mb-4">
    <n-tab-pane name="cabinet" tab="设备/货柜" />
    <n-tab-pane name="location" tab="地点维护" />
  </n-tabs>
  <div v-show="activeTab === 'cabinet'">
    <!-- 货柜组表格 -->
    <n-card title="货柜组管理" class="mb-4">
      <template #header-extra>
        <n-space>
          <n-button type="warning" @click="showForceUnbindDialog = true">强制解绑SPD</n-button>
          <n-button type="primary" @click="handleAddCabinetGroup">新增货柜组</n-button>
        </n-space>
      </template>
      <n-data-table
        :columns="cabinetGroupColumns"
        :data="cabinetGroupList"
        :row-key="row => row.id"
        :loading="loadingCabinetGroup"
      />
    </n-card>

    <!-- 新增货柜按钮 -->
    <div class="mt-4">
      <n-button type="primary" @click="showAddCabinetDialog = true">新增货柜</n-button>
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

    <!-- SPD仓库绑定对话框 -->
    <HandleDialog
      v-model:visible="showSpdEditDialog"
      :current-rp-id="currentEditingGroup?.rpId"
      :cabinet-group-id="currentEditingGroup?.id"
      @bind-success="handleBindSuccess"
      @unbind-success="handleUnbindSuccess"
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

    <!-- 新增货柜对话框组件 -->
    <AddCabinetDialog
      v-model:visible="showAddCabinetDialog"
      :cabinet-group-id="cabinetGroupList[0]?.id || null"
      @refresh="refreshTableData"
    />

    <!-- 新增/编辑货柜组对话框 -->
    <n-modal v-model:show="showCabinetGroupDialog" preset="dialog" :title="isEditingCabinetGroup ? '编辑货柜组' : '新增货柜组'">
      <n-form ref="cabinetGroupFormRef" :model="cabinetGroupForm" :rules="cabinetGroupRules" label-placement="left" label-width="100">
        <n-form-item label="货柜组名称" path="name">
          <n-input v-model:value="cabinetGroupForm.name" placeholder="请输入货柜组名称" />
        </n-form-item>
        <n-form-item label="分组方式" path="groupType">
          <n-select v-model:value="cabinetGroupForm.groupType" :options="groupTypeOptions" placeholder="请选择分组方式" />
        </n-form-item>
      </n-form>
      <template #action>
        <n-button @click="showCabinetGroupDialog = false">取消</n-button>
        <n-button type="primary" :loading="savingCabinetGroup" @click="handleSaveCabinetGroup">保存</n-button>
      </template>
    </n-modal>

    <!-- 强制解绑SPD仓库对话框 -->
    <n-modal v-model:show="showForceUnbindDialog" preset="card" title="强制解绑SPD仓库" style="width: 600px">
      <n-alert type="warning" class="mb-4">
        此功能用于处理本地数据还原后，SPD系统仍保持绑定状态的情况。选择一个仓库后将直接向SPD发送解绑命令。
      </n-alert>
      <n-spin :show="loadingForceUnbind">
        <n-data-table
          :columns="forceUnbindColumns"
          :data="spdRepositoryList"
          :row-key="row => row.id"
          size="small"
          :max-height="300"
        />
      </n-spin>
    </n-modal>
  </div>
  <div v-show="activeTab === 'location'">
    <LocationManager />
  </div>
</template>

<script setup lang="ts">
import { ref, h, onMounted, computed, watch } from 'vue';
import { NDataTable, NButton, NIcon, NInput, NModal, NForm, NFormItem, NSelect, useMessage, useDialog, NTabs, NTabPane, NSpace, NSpin, NAlert, NCard } from 'naive-ui';
import type { DataTableColumns, FormInst } from 'naive-ui';
import { EditOutlined, DeleteOutlined, LinkOutlined, DisconnectOutlined } from '@vicons/antd';
import { useDeviceStore } from '@/store';
import { fetchDevicesApi } from '@/service/api/cabinet';
import {
  getCabinetGroupList,
  createCabinetGroup,
  updateCabinetGroup,
  deleteCabinetGroup,
  deleteCabinetByID,
  setAsMainCabinet,
  forceUnbindSpdWarehouse,
  getAllRepositoryTree
} from '@/service/api/deptcabinetgroup';
import { createTableHeader } from '@/composables/table-header';
import LocationManager from './location/LocationManager.vue';
import AddCabinetDialog from './add-cabinet/dialog.vue';
import HandleDialog from './edit-warehouse-name/dialog.vue';
import EditCabinetDialog from './edit-cabinet/dialog.vue';
import SetAsMainCabinetDialog from './setas-main-cabinet/dialog.vue';

const showEditCabinetDialog = ref(false);
const activeTab = ref<'cabinet' | 'location'>('cabinet');

const message = useMessage();
const dialog = useDialog();
const deviceStore = useDeviceStore();

// ============ 货柜组相关 ============
const cabinetGroupList = ref<DeptCabinetGroup.CabinetGroupItem[]>([]);
const loadingCabinetGroup = ref(false);
const showCabinetGroupDialog = ref(false);
const isEditingCabinetGroup = ref(false);
const savingCabinetGroup = ref(false);
const currentEditingGroup = ref<DeptCabinetGroup.CabinetGroupItem | null>(null);
const cabinetGroupFormRef = ref<FormInst | null>(null);

const cabinetGroupForm = ref({
  id: null as number | null,
  name: '',
  groupType: 2
});

const cabinetGroupRules = {
  name: { required: true, message: '请输入货柜组名称', trigger: 'blur' }
};

const groupTypeOptions = [
  { label: '按子码分组', value: 1 },
  { label: '按院内码分组', value: 2 }
];

// 货柜组表格列配置
const cabinetGroupColumns = computed<DataTableColumns<DeptCabinetGroup.CabinetGroupItem>>(() => [
  {
    title: () => createTableHeader('货柜组名称'),
    key: 'name'
  },
  {
    title: () => createTableHeader('绑定SPD仓库'),
    key: 'rpName',
    render: row => row.rpName || '未绑定'
  },
  {
    title: () => createTableHeader('仓库ID'),
    key: 'rpId',
    render: row => row.rpId || '-'
  },
  {
    title: () => createTableHeader('分组方式'),
    key: 'groupType',
    render: row => (row.groupType === 1 ? '按子码分组' : '按院内码分组')
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    width: 280,
    render: (row: DeptCabinetGroup.CabinetGroupItem) => {
      const buttons = [];

      // 编辑按钮
      buttons.push(
        h(
          NButton,
          {
            type: 'primary',
            size: 'small',
            class: 'mr-2',
            onClick: () => handleEditCabinetGroup(row)
          },
          { default: () => '编辑', icon: () => h(NIcon, null, { default: () => h(EditOutlined) }) }
        )
      );

      // 绑定/解绑SPD仓库按钮
      if (row.rpId) {
        buttons.push(
          h(
            NButton,
            {
              type: 'warning',
              size: 'small',
              class: 'mr-2',
              onClick: () => handleOpenSpdDialog(row)
            },
            { default: () => '更换仓库', icon: () => h(NIcon, null, { default: () => h(LinkOutlined) }) }
          )
        );
        // 独立解绑按钮
        buttons.push(
          h(
            NButton,
            {
              type: 'error',
              size: 'small',
              class: 'mr-2',
              onClick: () => handleUnbindDirect(row)
            },
            { default: () => '解绑', icon: () => h(NIcon, null, { default: () => h(DisconnectOutlined) }) }
          )
        );
      } else {
        buttons.push(
          h(
            NButton,
            {
              type: 'success',
              size: 'small',
              class: 'mr-2',
              onClick: () => handleOpenSpdDialog(row)
            },
            { default: () => '绑定仓库', icon: () => h(NIcon, null, { default: () => h(LinkOutlined) }) }
          )
        );
      }

      // 删除按钮
      buttons.push(
        h(
          NButton,
          {
            type: 'error',
            size: 'small',
            onClick: () => handleDeleteCabinetGroup(row)
          },
          { default: () => '删除', icon: () => h(NIcon, null, { default: () => h(DeleteOutlined) }) }
        )
      );

      return buttons;
    }
  }
]);

// 获取货柜组列表
const fetchCabinetGroupList = async () => {
  loadingCabinetGroup.value = true;
  try {
    const res = await getCabinetGroupList();
    cabinetGroupList.value = res.data || [];
  } catch (_error) {
    // 获取货柜组列表失败
  } finally {
    loadingCabinetGroup.value = false;
  }
};

// 新增货柜组
const handleAddCabinetGroup = () => {
  isEditingCabinetGroup.value = false;
  cabinetGroupForm.value = { id: null, name: '', groupType: 2 };
  showCabinetGroupDialog.value = true;
};

// 编辑货柜组
const handleEditCabinetGroup = (row: DeptCabinetGroup.CabinetGroupItem) => {
  isEditingCabinetGroup.value = true;
  cabinetGroupForm.value = {
    id: row.id,
    name: row.name,
    groupType: row.groupType || 2
  };
  showCabinetGroupDialog.value = true;
};

// 保存货柜组
const handleSaveCabinetGroup = async () => {
  try {
    await cabinetGroupFormRef.value?.validate();
  } catch {
    return;
  }

  savingCabinetGroup.value = true;
  try {
    if (isEditingCabinetGroup.value && cabinetGroupForm.value.id) {
      // 编辑
      await updateCabinetGroup({
        id: cabinetGroupForm.value.id,
        name: cabinetGroupForm.value.name,
        groupType: cabinetGroupForm.value.groupType
      } as any);
      message.success('更新成功');
    } else {
      // 新增
      await createCabinetGroup({
        name: cabinetGroupForm.value.name,
        groupType: cabinetGroupForm.value.groupType
      });
      message.success('创建成功');
    }
    showCabinetGroupDialog.value = false;
    fetchCabinetGroupList();
  } catch (_error) {
    message.error('保存失败');
  } finally {
    savingCabinetGroup.value = false;
  }
};

// 删除货柜组
const handleDeleteCabinetGroup = (row: DeptCabinetGroup.CabinetGroupItem) => {
  dialog.warning({
    title: '确认删除',
    content: `是否确认删除货柜组"${row.name}"？${row.rpId ? '该货柜组已绑定SPD仓库，删除后将自动解绑。' : ''}`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteCabinetGroup(row.id);
        message.success('删除成功');
        fetchCabinetGroupList();
      } catch (_error) {
        message.error('删除失败');
      }
    }
  });
};

// 打开SPD仓库绑定对话框
const showSpdEditDialog = ref(false);
const handleOpenSpdDialog = (row: DeptCabinetGroup.CabinetGroupItem) => {
  currentEditingGroup.value = row;
  showSpdEditDialog.value = true;
};

// 绑定成功回调
const handleBindSuccess = (payload: { rpName: string; rpId: number }) => {
  if (currentEditingGroup.value) {
    const idx = cabinetGroupList.value.findIndex(g => g.id === currentEditingGroup.value?.id);
    if (idx !== -1) {
      cabinetGroupList.value[idx].rpName = payload.rpName;
      cabinetGroupList.value[idx].rpId = String(payload.rpId);
    }
  }
  fetchCabinetGroupList();
};

// 解绑成功回调
const handleUnbindSuccess = () => {
  if (currentEditingGroup.value) {
    const idx = cabinetGroupList.value.findIndex(g => g.id === currentEditingGroup.value?.id);
    if (idx !== -1) {
      cabinetGroupList.value[idx].rpName = null;
      cabinetGroupList.value[idx].rpId = null;
    }
  }
  fetchCabinetGroupList();
};

// 直接解绑SPD仓库
const handleUnbindDirect = (row: DeptCabinetGroup.CabinetGroupItem) => {
  dialog.warning({
    title: '确认解绑',
    content: `确定要解除货柜组"${row.name}"与仓库"${row.rpName}"的绑定吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        // 调用 updateCabinetGroup 传入空的 rpId 来触发解绑逻辑
        const { error } = await updateCabinetGroup({
          id: row.id,
          rpId: '',
          rpName: ''
        } as any);
        if (error) {
          message.error('解绑失败');
          return;
        }
        message.success('解绑成功');
        fetchCabinetGroupList();
      } catch (_error) {
        message.error('解绑失败');
      }
    }
  });
};

// ============ 强制解绑SPD仓库 ============
const showForceUnbindDialog = ref(false);
const loadingForceUnbind = ref(false);
const spdRepositoryList = ref<any[]>([]);

// 强制解绑表格列
const forceUnbindColumns = [
  { title: '仓库名称', key: 'name' },
  { title: '仓库ID', key: 'id' },
  {
    title: '操作',
    key: 'action',
    width: 120,
    render: (row: any) => h(
      NButton,
      {
        type: 'error',
        size: 'small',
        onClick: () => handleForceUnbind(row)
      },
      () => '强制解绑'
    )
  }
];

// 强制解绑
const handleForceUnbind = (row: any) => {
  dialog.warning({
    title: '确认强制解绑',
    content: `确定要向SPD发送解绑命令，解除仓库"${row.name}"的绑定吗？此操作将直接调用SPD接口，不依赖本地绑定记录。`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const { error } = await forceUnbindSpdWarehouse(String(row.id));
        if (error) {
          message.error('强制解绑失败');
          return;
        }
        message.success('强制解绑成功');
        showForceUnbindDialog.value = false;
      } catch (_e) {
        message.error('强制解绑失败');
      }
    }
  });
};

// 获取SPD仓库列表
const fetchSpdRepositories = async () => {
  loadingForceUnbind.value = true;
  try {
    const res = await getAllRepositoryTree();
    // 扁平化树形数据
    const flatten = (items: any[], result: any[] = []): any[] => {
      items.forEach(item => {
        result.push(item);
        if (item.children?.length) flatten(item.children, result);
      });
      return result;
    };
    spdRepositoryList.value = flatten(res?.data || []);
  } catch (_e) {
    // 获取SPD仓库列表失败
  } finally {
    loadingForceUnbind.value = false;
  }
};

// 监听对话框打开
watch(showForceUnbindDialog, (val) => {
  if (val) fetchSpdRepositories();
});

// ============ 货柜相关 ============
interface CabinetParams {
  id: string | number;
  cabinetGroup: string;
  name: string;
  type: string;
  ipAddress: string;
  macAddress: string;
  status: string;
  cabinetGroupInfo: {
    id: string | number;
    name: string;
  };
}

const columns = ref<DataTableColumns<CabinetParams>>([
  {
    type: 'selection'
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

const editCabinetCabinetParams = ref({});
const tableData = ref<any[]>([]);
const showSetAsMainCabinetDialog = ref(false);
const selectedCabinetParams = ref({});

const mainCabinet = computed(() => tableData.value.find(item => item.type === 'main'));
const mainCabinetName = computed(() => mainCabinet.value?.name);

const handleSetMainCabinet = async (row: any) => {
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
      } catch (_error) {
        message.error('设置主柜失败');
      }
    }
  });
};

const handleDelete = async (row: any) => {
  dialog.warning({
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
      } catch (_error) {
        message.error('删除货柜失败');
      }
    }
  });
};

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

const refreshTableData = async () => {
  try {
    const devicesResponse = await fetchDevicesApi(1);
    tableData.value = devicesResponse.data || [];
  } catch (_error) {
    // 刷新数据失败
  }
};

const showAddCabinetDialog = ref(false);

// 初始化数据
onMounted(async () => {
  try {
    // 获取货柜组列表
    await fetchCabinetGroupList();

    // 获取货柜列表
    const devicesResponse = await fetchDevicesApi(1);
    tableData.value = devicesResponse.data || [];
  } catch (_error) {
    // 数据加载失败
  }
});
</script>

<style scoped>
.mr-2 {
  margin-right: 0.5rem;
}
span {
  font-size: 16px;
}
.mb-4 {
  margin-bottom: 1rem;
}
.mt-4 {
  margin-top: 1rem;
}
</style>
