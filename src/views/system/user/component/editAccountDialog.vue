<template>
  <n-modal v-model:show="showModal">
    <n-card style="width: 600px" :title="isEditMode ? '编辑用户信息' : '添加新用户'" :header-style="{ padding: '20px 24px' }"
      :content-style="{ padding: '0 24px 20px' }">
      <n-form :model="formData" label-placement="left" label-width="120">
        <!-- 用户基本信息 -->
        <n-divider class="!mb-6">用户基本信息</n-divider>
        <n-form-item label="用户名" required>
          <n-input v-model:value="formData.name" />
        </n-form-item>
        <n-form-item label="用户角色" required>
          <n-select v-model:value="formData.role" :options="roleOptions" />
        </n-form-item>
        <n-form-item label="初始密码" v-if="!isEditMode">
          <n-input disabled :value="defaultPassword" placeholder="A123456p+" />
        </n-form-item>
        <n-form-item label="所属科室" required>
          <n-select v-model:value="formData.dept" :options="deptOptions" />
        </n-form-item>

        <!-- 耗材管理权限 -->
        <n-divider class="!mb-6">耗材管理权限</n-divider>
        <n-form-item label="用户权限" required>
          <n-select v-model:value="formData.dictionaryManagementPermission" :options="dictionaryManagementPermissionOptions" />
        </n-form-item>
        <n-form-item label="指定货柜" v-if="formData.dictionaryManagementPermission === '指定货柜'">
          <n-select v-model:value="formData.cabinets" :options="cabinetOptions" multiple />
        </n-form-item>

        <!-- 生物信息录入 -->
        <n-divider class="!mb-6">生物信息录入</n-divider>
        <div class="flex gap-4 justify-center mb-6">
          <n-button type="primary" ghost @click="handleFaceRecord">人脸录入</n-button>
          <n-button type="primary" ghost @click="handleFingerprintRecord">指静脉录入</n-button>
          <n-button type="primary" ghost @click="handleNfcRecord">NFC卡录入</n-button>
        </div>
      </n-form>

      <!-- 对话框底部 -->
      <template #footer>
        <div class="flex justify-end gap-3 px-4 py-3 border-t">
          <n-button size="medium" @click="showModal = false">取消</n-button>
          <n-button size="medium" type="primary" @click="handleSubmit">
            {{ isEditMode ? '确认修改' : '确认添加' }}
          </n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
// 引入 message 组件，假设从 naive-ui 引入
import  message from 'naive-ui';
import { useMessage } from 'naive-ui';
import { addOrEditUserInfoList } from '@/service/api/system'; // 新增API引入

const props = defineProps<{
  currentUser?: any
}>()

const showModal = ref(false)
const defaultPassword = 'A123456p+'
const isEditMode = ref(false)


// 表单数据
const formData = ref({
  name: '',
  role: '',
  dept: '',
  dictionaryManagementPermission: '',
  cabinets: [],
  biometrics: {
    face: false,
    fingerprint: false,
    nfc: false
  }
})

// 模拟选项数据
const roleOptions = [
  { label: '管理员', value: 'admin' },
  { label: '医生', value: 'doctor' },
  { label: '护士', value: 'nurse' }
]

const deptOptions = [
  { label: '信息科', value: 'IT' },
  { label: '外科', value: 'surgery' },
  { label: '护理部', value: 'nursing' }
]

const dictionaryManagementPermissionOptions = [
  { label: '货柜组', value: '货柜组' },
  { label: '指定货柜', value: '指定货柜' },
  { label: '按出库单', value: '按出库单' }
]

const cabinetOptions = [
  { label: '手术室货柜1', value: 'cabinet1' },
  { label: '药房货柜2', value: 'cabinet2' }
]

// 操作方法
const handleFaceRecord = () => console.log('人脸录入')
const handleFingerprintRecord = () => console.log('指静脉录入')
const handleNfcRecord = () => console.log('NFC卡录入')

const resetForm = () => {
  formData.value = {
    name: '',
    role: '',
    dept: '',
    dictionaryManagementPermission: '',
    cabinets: [],
    biometrics: {
      face: false,
      fingerprint: false,
      nfc: false
    }
  }
}

const handleSubmit = async () => {
  try {
    // 添加API调用
    const response = await addOrEditUserInfoList({
      ...formData.value,
      dictionaryManagementPermission: formData.value.dictionaryManagementPermission,
      biometrics: formData.value.biometrics
    });
    
    if (response.code === 200) {
      const message = useMessage(); // 将message移到条件判断内部
      message.success(isEditMode.value ? '用户修改成功' : '用户添加成功');
      emit('submit', formData.value);
      showModal.value = false;  // 确保这行在emit之后
    }
  } catch (error) {
    console.error('操作失败:', error);
    const message = useMessage(); // 将message移到catch内部
    message.error(isEditMode.value ? '用户修改失败' : '用户添加失败');
  }
}
function open(rowData?: any) {
  console.log("data:", isEditMode.value);

  if (rowData) {
    isEditMode.value = true
    formData.value = {
      ...rowData,
      dictionaryManagementPermission: rowData.dictionaryManagementPermission, // 修正字段名称
      biometrics: {  // 添加生物信息字段映射
        face: rowData.face,
        fingerprint: rowData.vein, // 根据字段对应关系调整
        nfc: rowData.nfc
      }
    }
  } else {
    isEditMode.value = false
    resetForm()
  }
  showModal.value = true
}
function close() {
  isEditMode.value = false
  showModal.value = false
  resetForm()
}

const emit = defineEmits(['submit'])
defineExpose({
  open, close
})
</script>
