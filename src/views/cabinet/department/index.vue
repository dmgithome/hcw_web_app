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
          货柜组名称: {{ cabinetGroupName }}
          <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="handleEditGroupName" />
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
        <p>绑定SPD仓库名称: 手术室高值耗材库
        <n-icon :component="EditOutlined" class="ml-2 cursor-pointer" @click="showSpdEditDialog = true" />
        </p>
        <p>仓库ID: 4</p>
        <p>IP地址: 192.168.31.217</p>
      </n-card>
    </div>
    <!-- 科室信息卡片 -->
    <div class="flex-1 h-full">
      <n-card class="h-full" title="科室信息">
        <p>科室名称: 科室一</p>
        <p>科室位置: 一号楼205</p>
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
    />
  </div>
  <!-- 添加对话框组件 -->
  <HandleDialog v-model:visible="showSpdEditDialog" :rowData="{}" />
  <!-- 添加编辑货柜对话框组件 -->
  <EditCabinetDialog v-model:visible="showEditCabinetDialog" :rowData="editCabinetRowData" />
</template>

<script setup lang="ts">
import { ref, h } from 'vue';
import { NDataTable, NButton, NIcon, NInput } from 'naive-ui';
import { EditOutlined } from '@vicons/antd'; // 导入编辑图标
import HandleDialog from "./edit-warehouse-name/dialog.vue"; // 导入对话框组件
import EditCabinetDialog from "./edit-cabinet/dialog.vue"; // 导入编辑货柜对话框组件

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
      return [ 
          h(NButton, { type: 'primary', onClick: () => handleSetMainCabinet(row), size: 'medium', class: 'mr-2' }, '设置为主柜'), 
          h(NButton, { type: 'primary', onClick: () => { 
            console.log('当前行数据:', row); // 添加打印语句 
              showEditCabinetDialog.value = true; 
              // 传递当前行数据给对话框 
              editCabinetRowData.value = row; 
          }, size: 'medium', class: 'mr-2' }, '编辑'), 
          h(NButton, { type: 'error', onClick: () => handleDelete(row), size: 'medium' }, '删除') 
      ]; 
  } 
  }
]);

// 新增编辑货柜行数据变量
const editCabinetRowData = ref({});

// 表格数据
const tableData = ref([
  { id: 1, cabinetGroup: '组1', cabinetName: '货柜A', cabinetType: '类型1', ipAddress: '192.168.1.1', macAddress: '00:11:22:33:44:55', status: '正常' },
  { id: 2, cabinetGroup: '组2', cabinetName: '货柜B', cabinetType: '类型2', ipAddress: '192.168.1.2', macAddress: '66:77:88:99:AA:BB', status: '异常' }
]);

// 设置为主柜的处理函数
const handleSetMainCabinet = (row) => {
  console.log('设置为主柜:', row);
  // 这里可以添加实际的设置逻辑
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

// 取消编辑货柜组名称的处理函数
const cancelEditGroupName = () => {
  isEditingGroupName.value = false;
  newCabinetGroupName.value = cabinetGroupName.value;
};

// 新增控制SPD仓库名称编辑对话框显示状态的响应式变量
const showSpdEditDialog = ref(false);
</script>

<style scoped>
.mr-2 {
  margin-right: 0.5rem; /* 可以根据需要调整间距大小 */
}
</style>
