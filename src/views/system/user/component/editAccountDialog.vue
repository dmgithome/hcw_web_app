<template>
  <n-modal v-model:show="showModal" :auto-focus="false" :mask-closable="false">
    <div>
      <!-- 添加包裹层 -->
      <n-card
        style="width: 600px"
        :title="isEditMode ? '编辑用户信息' : '添加新用户'"
        :header-style="{ padding: '20px 24px', fontSize: '20px' }"
        :content-style="{ padding: '0 24px 20px' }"
      >
        <n-form :model="formData" label-placement="left" label-width="120">
          <!-- 用户基本信息 -->
          <n-divider class="!mb-6">用户基本信息</n-divider>
          <n-form-item label="用户名" required>
            <n-input
              v-model:value.trim="formData.name"
              :minlength="2"
              :maxlength="20"
              placeholder="请输入用户名"
              @blur="validateName"
            />
          </n-form-item>
          <n-form-item label="用户角色" required>
            <n-select v-model:value="formData.role" :options="roleOptions" />
          </n-form-item>
          <n-form-item v-if="!isEditMode" label="初始密码">
            <n-input v-model:value="formData.password" placeholder="A123456p+" disabled />
          </n-form-item>
          <n-form-item label="所属科室" required>
            <div class="flex items-center gap-2">
              <n-select v-model:value="formData.deptID" :options="deptOptions" style="width: 260px" />
              <n-button size="small" tertiary @click="openAddDept">新增科室</n-button>
            </div>
          </n-form-item>

          <!-- 耗材取用权限 -->
          <n-divider class="!mb-6">耗材取用权限</n-divider>
          <n-form-item label="用户权限" required>
            <n-select
              v-model:value="formData.dictionaryManagementPermission"
              :options="dictionaryManagementPermissionOptions"
            />
          </n-form-item>
          <n-form-item v-if="formData.dictionaryManagementPermission === 'specifyCabinet'" label="指定货柜">
            <n-select v-model:value="formData.specifyCabinetID" :options="cabinetOptions" multiple />
          </n-form-item>

          <!-- 生物信息录入 - 仅在编辑模式下显示 -->
          <template v-if="isEditMode">
            <n-divider class="!mb-6">生物信息录入</n-divider>
            <div class="flex gap-4 justify-center mb-6">
              <n-button
                :type="currentUserInfo?.face?.id ? 'primary' : 'tertiary'"
                :ghost="!currentUserInfo?.face?.id"
                @click="handleFaceRecord"
              >
                人脸录入
              </n-button>
              <n-button
                :type="currentUserInfo?.vein.id ? 'primary' : 'tertiary'"
                :ghost="!currentUserInfo?.vein?.id"
                @click="handleFingerprintRecord"
              >
                指静脉录入
              </n-button>
              <n-button
                :type="currentUserInfo?.nfc?.cardNumber ? 'primary' : 'tertiary'"
                :ghost="!currentUserInfo?.nfc?.cardNumber"
                @click="handleNfcRecord"
              >
                NFC卡录入
              </n-button>
            </div>
          </template>
        </n-form>

        <!-- 对话框底部 -->
        <template #footer>
          <n-divider class="!m-0" />
          <div class="flex justify-end gap-3 px-4 py-3">
            <n-button size="medium" @click="handleCancel">返回</n-button>
            <n-button size="medium" type="primary" @click="handleSubmit">
              {{ isEditMode ? '确认修改' : '确认添加' }}
            </n-button>
          </div>
        </template>
      </n-card>
      <!-- 新增科室弹窗 -->
      <n-modal v-model:show="showAddDept">
        <n-card style="width: 420px" title="新增科室" :mask-closable="false">
          <n-form :model="addDeptForm" label-placement="left" label-width="82">
            <n-form-item label="科室名称" required>
              <n-input v-model:value="addDeptForm.name" placeholder="请输入科室名称" />
            </n-form-item>
          </n-form>
          <template #footer>
            <div class="flex justify-end gap-3">
              <n-button @click="showAddDept = false">取消</n-button>
              <n-button type="primary" :loading="addingDept" @click="submitAddDept">确定</n-button>
            </div>
          </template>
        </n-card>
      </n-modal>
      <nfc-dialog ref="nfcDialogRef" @save-success="handleNfcUpdate" />
      <face-dialog ref="faceDialogRef" @save-success="handleFaceUpdate" />
      <fingerprint-dialog
        ref="fingerprintDialogRef"
        @update:vein="handleVeinUpdate"
        @save-success="handleFingerprintUpdate"
      />
      <n-modal v-model:show="showRecoverDialog">
        <n-card style="width: 500px" title="恢复用户确认">
          <div class="py-4" style="font-size: 18px">
            该用户:"{{ existingUserName }}"已经存在且被逻辑删除，是否恢复正常?
          </div>

          <template #footer>
            <div class="flex justify-end gap-3">
              <n-button @click="showRecoverDialog = false">取消</n-button>
              <n-button type="primary" @click="handleRecoverConfirm">确认恢复</n-button>
            </div>
          </template>
        </n-card>
      </n-modal>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue';
import { useMessage } from 'naive-ui';
import { number } from 'echarts/core';
import { FlashlightOutline } from '@vicons/ionicons5';
import {
  addOrEditUserInfoList,
  fetchUserRoleList,
  fetchUserDepartmentList,
  fetchCabinetSelectData
} from '@/service/api'; // 新增API引入
import { createDepartment } from '@/service/api/system';

// 新增引入
import { useDeviceStore } from '~/src/store';
import NfcDialog from './nfcDialog.vue';
import FaceDialog from './faceDialog.vue';
import FingerprintDialog from './fingerprintDialog.vue';

const deviceStore = useDeviceStore();
const fingerprintDialogRef = ref<InstanceType<typeof FingerprintDialog>>();
const nfcDialogRef = ref<InstanceType<typeof NfcDialog>>();
const faceDialogRef = ref<InstanceType<typeof FaceDialog>>();

const props = defineProps<{
  currentUser?: any;
}>();

const showModal = ref(false);
const isEditMode = ref(false);
const message = useMessage();
const currentUserInfo = ref<any>({});
const showRecoverDialog = ref(false);
const existingUserName = ref('');
// 表单数据
const formData = ref<{
  id?: number;
  name: string;
  role: string;
  password?: string;
  deptID: number | null;
  dictionaryManagementPermission: string;
  specifyCabinetID: number[];
  existenabled?: boolean | null;
}>({
  name: '',
  role: '',
  deptID: null,
  password: 'A123456p+',
  dictionaryManagementPermission: '',
  specifyCabinetID: [],
  existenabled: null
  // biometrics: {
  //   face: false,
  //   fingerprint: false,
  //   nfc: false
  // }
});

// 模拟选项数据
const roleOptions = ref<SystemManagement.UserRoleList[]>([]);

const deptOptions = ref<SystemManagement.UserRoleList[]>([]);
const showAddDept = ref(false);
const addingDept = ref(false);
const addDeptForm = ref<{ name: string }>({ name: '' });

const openAddDept = () => {
  addDeptForm.value = { name: '' };
  showAddDept.value = true;
};

const submitAddDept = async () => {
  const name = addDeptForm.value.name?.trim();
  if (!name) {
    message.error('请填写科室名称');
    return;
  }
  try {
    addingDept.value = true;
    const { data, error } = await createDepartment({ name, parent: 0 });
    if (error) return;
    await fetchDepartmentList();
    // 选中新创建的科室（按名称匹配）
    const found = deptOptions.value.find(opt => opt.label === name);
    if (found) formData.value.deptID = found.value as unknown as number;
    showAddDept.value = false;
    message.success('新增科室成功');
  } catch (e) {
    console.error('新增科室失败', e);
    message.error('新增科室失败');
  } finally {
    addingDept.value = false;
  }
};

const dictionaryManagementPermissionOptions = [
  { label: '货柜组', value: 'cabinetGroup' },
  { label: '指定货柜', value: 'specifyCabinet' },
  { label: '按耗材取用权限', value: 'byOutboundOrder' }
];

const cabinetOptions = ref<SystemManagement.UserRoleList[]>([]);

const validateName = () => {
  const trimmed = formData.value.name.trim();
  if (trimmed.length < 2 || trimmed.length > 20) {
    message.error('用户名长度需在2-20个字符之间');
    return false;
  }
  return true;
};

// 操作方法
const handleFaceRecord = () => {
  if (checkMainCabinetExists.value === false) {
    message.warning('未查询到主柜信息，无法进行人脸录入。请先前往系统设置中配置主柜信息后再试。', { duration: 3000 });
  }
  if (Object.keys(currentUserInfo.value).length === 0) {
    message.warning('请先保存用户信息');
    return;
  }
  faceDialogRef?.value?.open(currentUserInfo.value);
};

const handleFingerprintRecord = () => {
  if (checkMainCabinetExists.value === false) {
    message.warning('未查询到主柜信息，无法进行指静脉录入。请先前往系统设置中配置主柜信息后再试。', { duration: 3000 });
  }
  if (Object.keys(currentUserInfo.value).length === 0) {
    message.warning('请先保存用户信息');
    return;
  }
  fingerprintDialogRef?.value?.open(currentUserInfo.value);
};

// 添加新的处理方法
const handleVeinUpdate = (veinData: { id?: number }) => {
  if (currentUserInfo.value) {
    currentUserInfo.value.vein = veinData;
  }
};
const handleNfcRecord = () => {
  if (checkMainCabinetExists.value === false) {
    message.warning('未查询到主柜信息，无法进行NFC录入。请先前往系统设置中配置主柜信息后再试。', { duration: 3000 });
  }

  const nfcData = currentUserInfo.value;
  // 如果currentUserInfo是空对象，说明是新增用户，无需传入nfcCard
  if (Object.keys(currentUserInfo.value).length === 0) {
    message.warning('请先保存用户信息');
    return;
  }
  nfcDialogRef.value?.open(nfcData, 'registering');
};

const resetForm = () => {
  formData.value = {
    name: '',
    role: '',
    deptID: null,
    password: 'A123456p+',
    dictionaryManagementPermission: '',
    specifyCabinetID: []
  };
};

const handleSubmit = async () => {
  const trimmedName = formData.value.name.trim();
  formData.value.name = trimmedName;

  // 新增用户名长度校验
  if (trimmedName.length < 2 || trimmedName.length > 20) {
    message.error('用户名长度需在2-20个字符之间');
    return;
  }
  // 增强校验逻辑
  const requiredFields = [
    { field: 'name', label: '用户名', type: 'string' },
    { field: 'role', label: '用户角色', type: 'number' }, // 假设角色值为数字类型
    { field: 'deptID', label: '所属科室', type: 'number' }, // 假设科室值为数字类型
    { field: 'dictionaryManagementPermission', label: '用户权限', type: 'string' }
  ];

  // 条件校验：当选择指定货柜时必须选择货柜
  if (
    formData.value.dictionaryManagementPermission === 'specifyCabinet' &&
    formData.value.specifyCabinetID.length === 0
  ) {
    message.error('当选择"指定货柜"权限时，必须选择至少一个货柜');
    return;
  }

  // 增强类型校验
  for (const { field, label, type } of requiredFields) {
    const value = formData.value[field as keyof typeof formData.value];
    if (!value || (typeof value !== type && type !== 'array')) {
      message.error(`请正确填写${label}`);
      return;
    }
  }

  try {
    // 添加API调用
    const {
      data,
      error,
      message: msg
    } = await addOrEditUserInfoList({
      ...formData.value,
      deptID: formData.value.deptID as number,
      dictionaryManagementPermission: formData.value.dictionaryManagementPermission
    });

    if (error) {
      // message.error(isEditMode.value ? '用户修改失败' : '用户添加失败');
      return;
    }

    if (data === '用户名已存在' && msg === '操作失败') {
      existingUserName.value = formData.value.name;
      showRecoverDialog.value = true; // 显示恢复对话框
      return;
    }

    message.success(isEditMode.value ? '用户修改成功' : '用户添加成功');
    emit('refresh');
    showModal.value = false; // 确保这行在emit之后
  } catch (error) {
    console.error('操作失败:', error);
    message.error(isEditMode.value ? '用户修改失败' : '用户添加失败');
  }
};

// 添加恢复确认处理方法
const handleRecoverConfirm = async () => {
  showRecoverDialog.value = false;
  formData.value.existenabled = true; // 设置恢复标志
  await handleSubmit(); // 重新提交表单
  formData.value.existenabled = false; // 重置恢复标志
};

function open(rowData?: any) {
  if (rowData) {
    currentUserInfo.value = rowData;
    isEditMode.value = true;
    formData.value = {
      id: rowData.id,
      name: rowData.name,
      password: rowData.password,
      deptID: rowData.deptID, // 修正字段名称
      specifyCabinetID: rowData.specifyCabinetID, // 修正字段名称
      role: rowData.role.id, // 修正字段名称
      dictionaryManagementPermission: rowData.dictionaryManagementPermission // 修正字段名称
      // biometrics: {  // 添加生物信息字段映射
      //   face: rowData.face,
      //   fingerprint: rowData.vein, // 根据字段对应关系调整
      //   nfc: rowData.nfc
      // }
    };
  } else {
    isEditMode.value = false;
    resetForm();
  }
  showModal.value = true;
}
function close() {
  isEditMode.value = false;
  showModal.value = false;
  resetForm();
}

// 获取用户角色列表
const fetchRoleList = async () => {
  try {
    const { data, error } = await fetchUserRoleList();
    if (error) {
      console.error('获取用户角色列表失败:', error);
      return;
    }
    roleOptions.value = data || [];
  } catch (error) {
    console.error('获取用户角色列表失败:', error);
  }
};

// 获取用户部门列表
const fetchDepartmentList = async () => {
  try {
    const { data, error } = await fetchUserDepartmentList();
    if (error) {
      console.error('获取用户部门列表失败:', error);
      return;
    }
    deptOptions.value = data || [];
  } catch (error) {
    console.error('获取用户部门列表失败:', error);
  }
};

// 获取货柜列表
const fetchCabinetSelectDataFun = async () => {
  try {
    const { data, error } = await fetchCabinetSelectData();

    if (error) {
      console.error('获取货柜列表失败:', error);
      return;
    }
    if (data && Array.isArray(data)) cabinetOptions.value = data || [];
  } catch (error) {
    console.error('获取用货柜列表失败:', error);
  }
};

watch(
  () => formData.value.dictionaryManagementPermission,
  (newUser: string) => {
    if (newUser === 'specifyCabinet') {
      fetchCabinetSelectDataFun();
    }
  }
);

onMounted(() => {
  fetchRoleList();
  fetchDepartmentList();
});

const emit = defineEmits(['submit', 'refresh']);
defineExpose({
  open,
  close
});

const checkMainCabinetExists = computed(() => {
  return deviceStore.devices.some(device => device.type === 'main' && device.status === 'online');
});

const handleNfcUpdate = (newCard: string) => {
  if (currentUserInfo.value) {
    currentUserInfo.value.nfc = newCard;
    if (newCard === '') {
      currentUserInfo.value.nfc = {};

      return;
    }
    currentUserInfo.value.nfc = {
      id: currentUserInfo.value.nfc?.id,
      cardNumber: newCard,
      userId: currentUserInfo.value.id
    };
  }
};

const handleFaceUpdate = (faceData: string) => {
  if (currentUserInfo.value) {
    currentUserInfo.value.face.face_img = faceData;
  } else {
    message.warning('用户信息获取失败，请先保存用户信息');
  }
};
const handleFingerprintUpdate = (fingerprintData: string) => {
  if (currentUserInfo.value) {
    currentUserInfo.value.fingerprint = fingerprintData;
  }
};
const handleCancel = () => {
  showModal.value = false;
  emit('refresh'); // 添加刷新事件触发
};
</script>
