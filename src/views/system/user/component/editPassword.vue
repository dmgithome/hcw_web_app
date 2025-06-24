<template>
    <n-modal v-model:show="showModal">
        <n-card style="width: 500px" title="修改密码" :header-style="{ padding: '20px 24px' }"
            :content-style="{ padding: '0 24px 20px' }">
            <n-form :model="formData" label-placement="left" label-width="100">
                <n-form-item label="用户名">
                    <n-input :value="currentUser?.username" disabled />
                </n-form-item>
                <n-form-item label="旧密码" required>
                    <n-input v-model:value="formData.originalPassword" type="password" placeholder="请输入当前密码"
                        show-password-on="click" />
                </n-form-item>
                <n-form-item label="新密码" required>
                    <n-input v-model:value="formData.newPassword" type="password" placeholder="6-18位，含大小字母、数字、特殊符号!@#$&*+"
                        show-password-on="click" />
                </n-form-item>
                <n-form-item label="确认密码" required>
                    <n-input v-model:value="formData.confirmNewPassword" type="password" placeholder="请再次输入新密码"
                        show-password-on="click" />
                </n-form-item>
            </n-form>

            <template #footer>
                <n-divider class="!m-0" />
                <div class="flex justify-end gap-3 px-4 py-3">
                    <n-button @click="showModal = false">取消</n-button>
                    <n-button type="primary" @click="handleSubmit">确认修改</n-button>
                </div>
            </template>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { NModal, NCard, NForm, NFormItem, NInput, NButton, useMessage } from 'naive-ui'
import { changePassword } from '@/service/api/system';

const showModal = ref(false);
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

const handleSubmit = async () => {
    if (formData.value.newPassword !== formData.value.confirmNewPassword) {
        message.error('两次输入的新密码不一致')
        return
    }

    // 检查密码是否包含中文字符或非法特殊符号
    const chineseRegex = /[\u4e00-\u9fa5]/
    // 修改正则表达式：检测不在允许字符集[a-zA-Z0-9@#$&*\+]中的字符
    // 注意：在字符类中，反斜杠需要转义，加号放在末尾避免被解释为量词
    const specialCharRegex = /[^a-zA-Z0-9!@#$&*\\+]/
    
    if (chineseRegex.test(formData.value.newPassword) || specialCharRegex.test(formData.value.newPassword)) {
        message.error('密码不能包含非法字符，特殊符号范围是 ! @ # $ & * +')
        return
    }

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