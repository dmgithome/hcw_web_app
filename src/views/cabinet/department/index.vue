<template>
  <!-- 使用 flex 布局并设置 justify-content 为 flex-end 来实现右对齐 -->
  <div class="flex justify-end">
    <!-- 右上角保存按钮 -->
    <div>
      <n-button type="primary">保存所有修改</n-button>
    </div>
  </div>
  <!-- 使用 flex 布局的容器 -->
  <div class="mt-8 flex gap-4">
    <!-- 货柜组信息卡片 -->
    <div class="flex-1 h-full">
      <n-card class="h-full" title="货柜组信息">
        <!-- 展示货柜信息 -->
        <div v-if="!isEditingGroupName">
          <span>货柜组名称: {{ cabinetGroupName }}</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="handleEditGroupName" />
          <span class="ml-4">IP地址: 192.168.31.217</span>
        </div>
        <div v-else>
          <n-input
            v-model="newCabinetGroupName"
            @keyup.enter="handleSaveGroupName"
            @blur="handleSaveGroupName"
            :disabled="isSaving"
          />
          <n-button type="primary" class="ml-2" @click="handleSaveGroupName" :loading="isSaving" :disabled="isSaving || !newCabinetGroupName.trim()">
            保存
          </n-button>
          <n-button class="ml-2" @click="cancelEditGroupName" :disabled="isSaving">
            取消
          </n-button>
        </div>
        <div>
          <span>绑定SPD仓库名称: 手术室高值耗材库</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="showSpdEditDialog = true" />
          <span class="ml-4">仓库ID: 4</span>
        </div>
      </n-card>
    </div>
    <!-- 科室信息卡片 -->
    <div class="flex-1 h-full">
      <n-card class="h-full" title="科室信息">
        <div v-if="!isEditingDepartmentName">
          <span>科室名称: {{ departmentName }}</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="handleEditDepartmentName" />
        </div>
        <div v-else>
          <n-input
            v-model="newDepartmentName"
            @keyup.enter="handleSaveDepartmentName"
            @blur="handleSaveDepartmentName"
            :disabled="isSaving"
          />
          <n-button type="primary" class="ml-2" @click="handleSaveDepartmentName" :loading="isSaving" :disabled="isSaving || !newDepartmentName.trim()">
            保存
          </n-button>
          <n-button class="ml-2" @click="cancelEditDepartmentName" :disabled="isSaving">
            取消
          </n-button>
        </div>
        <div v-if="!isEditingDepartmentLocation">
          <span>科室位置: {{ departmentLocation }}</span>
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="handleEditDepartmentLocation" />
        </div>
        <div v-else>
          <n-input
            v-model="newDepartmentLocation"
            @keyup.enter="handleSaveDepartmentLocation"
            @blur="handleSaveDepartmentLocation"
            :disabled="isSaving"
          />
          <n-button type="primary" class="ml-2" @click="handleSaveDepartmentLocation" :loading="isSaving" :disabled="isSaving || !newDepartmentLocation.trim()">
            保存
          </n-button>
          <n-button class="ml-2" @click="cancelEditDepartmentLocation" :disabled="isSaving">
            取消
          </n-button>
        </div>
      </n-card>
    </div>
  </div>
  <!-- 批量添加货柜按钮 -->
  <div class="mt-4">
    <n-button type="primary">批量添加货柜</n-button>
  </div>
  <!-- 货柜表格 -->
  <div class="mt-4">
    <n-data-table
      :columns="columns"
      :data="tableData"
      :row-key="(row) => row.id"
    />
  </div>
  <!-- 添加对话框组件 -->
  <HandleDialog v-model:visible="showSpdEditDialog" :rowData="{}" />
  <!-- 添加编辑货柜对话框组件 -->
  <EditCabinetDialog v-model:visible="showEditCabinetDialog" :rowData="editCabinetRowData" />
  <!-- 添加设置主柜对话框组件 -->
  <SetAsMainCabinetDialog v-model:visible="showSetAsMainCabinetDialog" :rowData="selectedRowData" />
</template>

<script setup lang="ts">
import { ref, h } from 'vue';
import { NDataTable, NButton, NIcon, NInput } from 'naive-ui';
import { EditOutlined } from '@vicons/antd'; // 导入编辑图标
import HandleDialog from "./edit-warehouse-name/dialog.vue"; // 导入对话框组件
import EditCabinetDialog from "./edit-cabinet/dialog.vue"; // 导入编辑货柜对话框组件
// 导入设置主柜对话框组件
import SetAsMainCabinetDialog from "./setas-main-cabinet/dialog.vue";


// 新增控制编辑货柜对话框显示状态的响应式变量
const showEditCabinetDialog = ref(false);

// 货柜组名称
const cabinetGroupName = ref('检验试剂组');
const newCabinetGroupName = ref('检验试剂组');
const isEditingGroupName = ref(false);
const isSaving = ref(false);

// 表格列配置
const columns = ref([
  { type: 'selection' },
  { title: '货柜组', key: 'cabinetGroup' },
  { title: '货柜名称', key: 'cabinetName' },
  { title: '货柜类型', key: 'cabinetType' },
  { title: 'IP地址', key: 'ipAddress' },
  { title: 'Mac地址', key: 'macAddress' },
  { title: '状态', key: 'status' },
  { title: '操作', key: 'actions', render: (row) => { 
      const buttons = [];

      if (row.cabinetType !== '主柜') { 
        buttons.push(h(NButton, { type: 'primary', onClick: () => handleSetMainCabinet(row), size: 'medium', class: 'mr-2' }, '设置为主柜'));
      }

      buttons.push(
        h(NButton, { type: 'primary', onClick: () => { 
          console.log('当前行数据:', row); 
          showEditCabinetDialog.value = true; 
          editCabinetRowData.value = row; 
        }, size: 'medium', class: 'mr-2' }, '编辑'), 
        h(NButton, { type: 'error', onClick: () => handleDelete(row), size: 'medium' }, '删除') 
      ); 

      if (row.cabinetType === '主柜') { 
          buttons.unshift(h(NButton, { 
              type: 'default', 
              disabled: true, 
              size: 'medium', 
              class: 'mr-2' 
          }, '已绑定')); 
      }

      return buttons; 
  } 
  }
]);

// 新增编辑货柜行数据变量
const editCabinetRowData = ref({});

// 表格数据
const tableData = ref([
  { id: 1, cabinetGroup: '组1', cabinetName: '货柜A', cabinetType: '主柜', ipAddress: '192.168.1.1', macAddress: '00:11:22:33:44:55', status: '正常' },
  { id: 2, cabinetGroup: '组1', cabinetName: '货柜B', cabinetType: '副柜', ipAddress: '192.168.1.2', macAddress: '66:77:88:99:AA:BB', status: '异常' },
  { id: 3, cabinetGroup: '组1', cabinetName: '货柜C', cabinetType: '副柜', ipAddress: '192.168.1.3', macAddress: '66:77:88:99:CC:DD', status: '正常' }
]);

// 控制设置主柜对话框显示状态的响应式变量
const showSetAsMainCabinetDialog = ref(false);
// 选中行的数据
const selectedRowData = ref({});

// 设置为主柜的处理函数
const handleSetMainCabinet = (row) => {
  selectedRowData.value = row;
  showSetAsMainCabinetDialog.value = true;
};

// 编辑的处理函数
const handleEdit = (row) => {
  console.log('编辑:', row);
  // 这里可以添加实际的编辑逻辑
};

// 删除的处理函数
const handleDelete = (row) => {
  console.log('删除:', row);
  // 这里可以添加实际的删除逻辑
  tableData.value = tableData.value.filter(item => item.id !== row.id);
};

// 编辑货柜组名称的处理函数
const handleEditGroupName = () => {
  isEditingGroupName.value = true;
  newCabinetGroupName.value = cabinetGroupName.value;
};

// 保存货柜组名称的处理函数
const handleSaveGroupName = async () => {
  if (!newCabinetGroupName.value.trim()) {
    console.log('货柜组名称不能为空');
    return;
  }
  isSaving.value = true;
  try {
    // 模拟保存操作
    await new Promise(resolve => setTimeout(resolve, 1000));
    cabinetGroupName.value = newCabinetGroupName.value;
    isEditingGroupName.value = false;
    console.log('新的货柜组名称:', cabinetGroupName.value);
    // 这里可以添加实际的保存逻辑
  } catch (error) {
    console.error('保存失败:', error);
  } finally {
    isSaving.value = false;
  }
};

// 科室名称
const departmentName = ref('科室一');
const newDepartmentName = ref('科室一');
const isEditingDepartmentName = ref(false);

// 编辑科室名称的处理函数
const handleEditDepartmentName = () => {
  isEditingDepartmentName.value = true;
  newDepartmentName.value = departmentName.value;
};

// 保存科室名称的处理函数
const handleSaveDepartmentName = async () => {
  if (!newDepartmentName.value.trim()) {
    console.log('科室名称不能为空');
    return;
  }
  isSaving.value = true;
  try {
    // 模拟保存操作
    await new Promise(resolve => setTimeout(resolve, 1000));
    departmentName.value = newDepartmentName.value;
    isEditingDepartmentName.value = false;
    console.log('新的科室名称:', departmentName.value);
    // 这里可以添加实际的保存逻辑
  } catch (error) {
    console.error('保存失败:', error);
  } finally {
    isSaving.value = false;
  }
};

// 取消编辑科室名称的处理函数
const cancelEditDepartmentName = () => {
  isEditingDepartmentName.value = false;
  newDepartmentName.value = departmentName.value;
};




// 科室位置
const departmentLocation = ref('一号楼205');
const newDepartmentLocation = ref('一号楼205');
const isEditingDepartmentLocation = ref(false);

// 编辑科室位置的处理函数
const handleEditDepartmentLocation = () => {
  isEditingDepartmentLocation.value = true;
  newDepartmentLocation.value = departmentLocation.value;
};

// 保存科室位置的处理函数
const handleSaveDepartmentLocation = async () => {
  if (!newDepartmentLocation.value.trim()) {
    console.log('科室位置不能为空');
    return;
  }
  isSaving.value = true;
  try {
    // 模拟保存操作
    await new Promise(resolve => setTimeout(resolve, 1000));
    departmentLocation.value = newDepartmentLocation.value;
    isEditingDepartmentLocation.value = false;
    console.log('新的科室位置:', departmentLocation.value);
    // 这里可以添加实际的保存逻辑
  } catch (error) {
    console.error('保存失败:', error);
  } finally {
    isSaving.value = false;
  }
};

// 取消编辑科室位置的处理函数
const cancelEditDepartmentLocation = () => {
  isEditingDepartmentLocation.value = false;
  newDepartmentLocation.value = departmentLocation.value;
};




// 新增控制SPD仓库名称编辑对话框显示状态的响应式变量
const showSpdEditDialog = ref(false);
</script>

<style scoped>
.mr-2 {
  margin-right: 0.5rem; /* 可以根据需要调整间距大小 */
}
</style>
