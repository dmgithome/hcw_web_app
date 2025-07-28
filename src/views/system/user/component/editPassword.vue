<template>
    <n-modal v-model:show="showModal" :maskClosable="false">
        <n-card style="width: 500px" title="修改密码" :header-style="{ padding: '20px 24px',fontSize: '20px' }"
            :content-style="{ padding: '0 24px 20px' }">
            <n-form ref="formRef" :model="formData" :rules="rules" label-placement="left" label-width="100">
                <n-form-item label="用户名">
                    <n-input :value="currentUser?.username" disabled />
                </n-form-item>
                <n-form-item label="旧密码" path="originalPassword">
                    <n-input v-model:value="formData.originalPassword" type="password" placeholder="请输入当前密码"
                        show-password-on="click" 
                        :allow-input="(value: string) => !value.startsWith(' ') && !value.endsWith(' ')" />
                </n-form-item>
                <n-form-item label="新密码" path="newPassword">
                    <n-input v-model:value="formData.newPassword" type="password" placeholder="6-18位，含大小字母、数字、特殊符号!@#$&*+"
                        show-password-on="click" 
                        :allow-input="(value: string) => !value.startsWith(' ') && !value.endsWith(' ')" />
                </n-form-item>
                <n-form-item label="确认密码" path="confirmNewPassword">
                    <n-input v-model:value="formData.confirmNewPassword" type="password" placeholder="请再次输入新密码"
                        show-password-on="click" 
                        :allow-input="(value: string) => !value.startsWith(' ') && !value.endsWith(' ')" />
                </n-form-item>
            </n-form>

            <template #footer>
                <n-divider class="!m-0" />
                <div class="flex justify-end gap-3 px-4 py-3">
                    <n-button @click="showModal = false">取消</n-button>
                    <n-button type="primary" :disabled="isSubmitDisabled" @click="handleSubmit">确认修改</n-button>
                </div>
            </template>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { NModal, NCard, NForm, NFormItem, NInput, NButton, useMessage } from 'naive-ui'
import type { FormInst, FormRules } from 'naive-ui'
import { changePassword } from '@/service/api/system';
import { REGEXP_PWD } from '@/config';
import { formRules } from '@/utils';

const showModal = ref(false);
const formRef = ref<HTMLElement & FormInst>();
// 添加显式的打开/关闭方法
const open = (visible: boolean) => {
    showModal.value = visible;
    if (!visible) {
        // 重置表单的逻辑...
    }
};
const currentUser = ref<any>(null)
const message = useMessage()

const formData = ref({
    originalPassword: '',
    newPassword: '',
    confirmNewPassword: ''
})

const emit = defineEmits(['submit'])

// 表单验证规则
const rules: FormRules = {
    originalPassword: [
        { required: true, message: ' ', trigger: 'blur' }
    ],
    newPassword: formRules.pwd,
    confirmNewPassword: [
        {
            validator: (rule: any, value: string) => {
                if (value !== formData.value.newPassword) {
                    return new Error('两次输入的密码不一致')
                }
                return true
            },
            trigger: 'blur'
        }
    ]
};

// 计算属性：当表单字段为空或密码格式不正确时禁用确认按钮
const isSubmitDisabled = computed(() => {
    // 检查所有必填字段是否为空
    if (!formData.value.originalPassword.trim() || 
        !formData.value.newPassword.trim() || 
        !formData.value.confirmNewPassword.trim()) {
        return true;
    }
    
    // 检查新密码是否符合格式要求
    if (!REGEXP_PWD.test(formData.value.newPassword)) {
        return true;
    }
    
    // 检查两次密码输入是否一致
    if (formData.value.newPassword !== formData.value.confirmNewPassword) {
        return true;
    }
            
    return false;
});

const handleSubmit = async () => {
    // 如果按钮被禁用，直接返回
    if (isSubmitDisabled.value) {
        return;
    }
    
    // 表单验证
    await formRef.value?.validate();

    try {
        // 调用密码修改API
        let { error } = await changePassword({
            userID: currentUser.value.id,
            originalPassword: formData.value.originalPassword,
            newPassword: formData.value.newPassword,
            confirmNewPassword: formData.value.confirmNewPassword
        });
        if (error) {
            return
        }
        message.success('密码修改成功');
        showModal.value = false;
    } catch (error) {
        console.error('密码修改失败:', error);
        if (error instanceof Error) {
            message.error('密码修改失败: ' + error.message);
        } else {
            message.error('密码修改失败: 未知错误');
        }
    }
}

defineExpose({
    open: (userData: any) => {
        currentUser.value = {
            id: userData.id,
            username: userData.username  // 接收用户名
        }
        formData.value = { originalPassword: '', newPassword: '', confirmNewPassword: '' }
        showModal.value = true
    }
})
</script>