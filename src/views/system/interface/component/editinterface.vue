<template>
  <n-modal v-model:show="showModal" @update:show="value => $emit('update:show', value)">
    <n-card
      style="width: 600px"
      :title="isEditMode ? '编辑接口' : '新增接口'"
      :header-style="{ padding: '20px 24px', fontSize: '20px' }"
      :content-style="{ padding: '0 24px 20px' }"
    >
      <n-form :model="formData" label-placement="left" label-width="120">
        <!-- 基础配置 -->
        <n-divider class="!mb-6">基础配置</n-divider>
        <n-form-item label="接口类型" required>
          <n-select v-model:value="formData.type" :options="typeOptions" placeholder="请选择接口类型" />
        </n-form-item>

        <n-form-item label="接口中文名称" required style="white-space: nowrap">
          <n-input v-model:value="formData.interfaceChineseName" />
        </n-form-item>

        <n-form-item label="接口名称" required>
          <n-select
            v-model:value="formData.interfaceName"
            :options="interfaceNameOptions"
            placeholder="请选择接口名称"
          />
        </n-form-item>

        <n-form-item label="接口值" required>
          <n-input v-model:value="formData.value" />
        </n-form-item>

        <!-- 状态配置 -->
        <n-divider class="!mb-6">状态配置</n-divider>
        <n-form-item label="接口状态" required>
          <n-select v-model:value="formData.status" :options="statusOptions" placeholder="请选择状态" />
        </n-form-item>
      </n-form>

      <!-- 对话框底部 -->
      <template #footer>
        <n-divider class="!m-0" />
        <div class="flex justify-end gap-3 px-4 py-3">
          <n-button size="medium" @click="close">取消</n-button>
          <n-button size="medium" type="primary" @click="handleSubmit">
            {{ isEditMode ? '确认修改' : '确认添加' }}
          </n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useMessage } from 'naive-ui';
import { addInterfaceManagementList, editInterfaceManagementList } from '@/service/api/system'; // 更新API引用

const props = defineProps<{
  currentData?: any;
}>();

const showModal = ref(false);
const isEditMode = ref(false);
const message = useMessage();

// 表单数据
const formData = ref<{
  type: string;
  interfaceChineseName: string;
  interfaceName: string;
  value: string;
  status: string;
  id?: number; // id 字段
}>({
  type: '',
  interfaceChineseName: '',
  interfaceName: '',
  value: '',
  status: 'enable'
});

// 模拟选项数据
const typeOptions = [
  { label: 'SPD', value: 'spd' },
  { label: '账号', value: 'account' },
  { label: '密码', value: 'password' },
  { label: 'SPD地址', value: 'spdAddress' }
];

const statusOptions = [
  { label: '启用', value: 'enable' },
  { label: '停用', value: 'stop' }
];
// 接口名称选项数据
const interfaceNameOptions = [
  { label: 'spd地址', value: 'spd地址' },
  { label: '所有仓库', value: '所有仓库' },
  { label: '绑定仓库', value: '绑定仓库' },
  { label: '解绑仓库', value: '解绑仓库' },
  { label: '获取上架单', value: '获取上架单' },
  { label: '获取退库单', value: '获取退库单' },
  { label: '耗材字典', value: '耗材字典' },
  { label: '获取消耗单', value: '获取消耗单' },
  { label: '唯一码查询', value: '唯一码查询' },
  { label: '科室申领', value: '科室申领' },
  { label: '提交无单入库', value: '提交无单入库' },
  { label: '提交无单退库', value: '提交无单退库' },
  { label: '提交取用归还', value: '提交取用归还' },
  { label: '提交异常确认单', value: '提交异常确认单' },
  { label: '获取科室信息', value: '获取科室信息' },
  { label: '提交有单入库', value: '提交有单入库' },
  { label: '提交有单退库', value: '提交有单退库' },
  { label: '获取手术与患者信息列表', value: '获取手术与患者信息列表' },
  { label: '提交盘点数据异常反馈', value: '提交盘点数据异常反馈' },
  { label: '提交手术取用归还记录', value: '提交手术取用归还记录' }
];

const resetForm = () => {
  formData.value = {
    type: '',
    interfaceChineseName: '',
    interfaceName: '',
    value: '',
    status: ''
  };
};

// 修改提交处理函数
const handleSubmit = async () => {
  // 新增类型安全校验
  type FormKey = keyof typeof formData.value;
  const requiredFields: { field: FormKey; label: string }[] = [
    { field: 'type', label: '接口类型' },
    { field: 'interfaceChineseName', label: '接口中文名称' },
    { field: 'interfaceName', label: '接口名称' },
    { field: 'value', label: '接口值' },
    { field: 'status', label: '接口状态' }
  ];

  const missingField = requiredFields.find(item => !formData.value[item.field]);
  if (missingField) {
    window.$message?.error(`请填写${missingField.label}`);
    return;
  }

  try {
    if (isEditMode.value) {
      const { data, error } = await editInterfaceManagementList({
        list: [{ ...formData.value, id: formData.value.id! }]
      });
      if (error) {
        return;
      }
      message.success(`${data}`);
    } else {
      const { data, error } = await addInterfaceManagementList(formData.value);
      if (error) {
        return;
      }
      message.success(`${data}`);
    }
    emit('submit', formData.value);
    emit('update:show', false);
    resetForm();
  } catch (error) {
    window.$message?.error(isEditMode.value ? '接口修改失败' : '新增接口失败');
    console.error('提交失败:', error);
  }
};

// 修复open方法状态同步
// 修复open方法中的类型转换
function open(rowData?: any) {
  if (rowData) {
    isEditMode.value = true;
    formData.value = {
      ...rowData
    };
  } else {
    isEditMode.value = false;
    resetForm();
  }
  emit('update:show', true); // 新增emit触发父组件状态更新
}

function close() {
  isEditMode.value = false;
  showModal.value = false;
  resetForm();
  emit('update:show', false); // 新增emit触发父组件状态更新
}

const emit = defineEmits(['submit', 'update:show']);
defineExpose({ open, close });
</script>
