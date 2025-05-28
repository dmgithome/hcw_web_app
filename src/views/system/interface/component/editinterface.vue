<template>
  <n-modal 
    v-model:show="showModal"
    @update:show="(value) => $emit('update:show', value)">
    <n-card style="width: 600px" :title="isEditMode ? '编辑接口' : '新增接口'" 
            :header-style="{ padding: '20px 24px' }"
            :content-style="{ padding: '0 24px 20px' }">
      <n-form :model="formData" label-placement="left" label-width="120">
        <!-- 基础配置 -->
        <n-divider class="!mb-6">基础配置</n-divider>
        <n-form-item label="接口类型" required>
          <n-select
            v-model:value="formData.type"
            :options="typeOptions"
            placeholder="请选择接口类型"
          />
        </n-form-item>
        
        <n-form-item label="接口中文名称" required>
          <n-input v-model:value="formData.interfaceChineseName" />
        </n-form-item>

        <n-form-item label="接口名称" required>
          <n-input v-model:value="formData.interfaceName" />
        </n-form-item>

        <n-form-item label="接口值" required>
          <n-input v-model:value="formData.value" />
        </n-form-item>

        <!-- 状态配置 -->
        <n-divider class="!mb-6">状态配置</n-divider>
        <n-form-item label="接口状态" required>
          <n-select
            v-model:value="formData.status"
            :options="statusOptions"
            placeholder="请选择状态"
          />
        </n-form-item>
      </n-form>

      <!-- 对话框底部 -->
      <template #footer>
        <div class="flex justify-end gap-3 px-4 py-3 border-t">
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
import { addInterfaceManagementList, editInterfaceManagementList } from '@/service/api/system'; // 更新API引用

const props = defineProps<{
  currentData?: any
}>()

const showModal = ref(false)
const isEditMode = ref(false)

// 表单数据
const formData = ref({
  type: '',
  interfaceChineseName: '',
  interfaceName: '',
  value: '',
  status: 'enable',
  id: 0  // 修改为数字类型
})

// 模拟选项数据
const typeOptions = [
  { label: 'SPD', value: 'spd' },
  { label: '账号', value: 'account' },
  { label: '密码', value: 'password' },
  { label: 'SPD地址', value: 'spdAddress' }
]

const statusOptions = [
  { label: '启用', value: 'enable' },
  { label: '停用', value: 'disable' }
]

const resetForm = () => {
  formData.value = {
    type: '',
    interfaceChineseName: '',
    interfaceName: '',
    value: '',
    status: '',
    id: 0  
  }
}

// 修改提交处理函数
const handleSubmit = async () => {
    try {
        if (isEditMode.value) {
            await editInterfaceManagementList(formData.value);
            window.$message?.success('接口修改成功');
        } else {
            await addInterfaceManagementList(formData.value);
            window.$message?.success('新增接口成功');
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
    isEditMode.value = true
    formData.value = { 
      ...rowData,
      id: Number(rowData.id)  // 确保转换为数字类型
    }
  } else {
    isEditMode.value = false
    resetForm()
  }
  emit('update:show', true) // 新增emit触发父组件状态更新
}

function close() {
  isEditMode.value = false
  showModal.value = false
  resetForm()
  emit('update:show', false)  // 新增emit触发父组件状态更新
}


const emit = defineEmits(['submit', 'update:show'])
defineExpose({ open, close })
</script>