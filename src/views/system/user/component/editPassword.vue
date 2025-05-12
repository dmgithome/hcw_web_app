<template>
    <n-modal v-model:show="showModal">
        <n-card style="width: 500px" title="修改密码" :header-style="{ padding: '20px 24px' }"
            :content-style="{ padding: '0 24px 20px' }">
            <n-form :model="formData" label-placement="left" label-width="100">
                <n-form-item label="用户名">
                    <n-input :value="currentUser?.username" disabled />
                </n-form-item>
                <n-form-item label="旧密码" required>
                    <n-input v-model:value="formData.oldPassword" type="password" placeholder="请输入当前密码" />
                </n-form-item>
                <n-form-item label="新密码" required>
                    <n-input v-model:value="formData.newPassword" type="password" placeholder="6-20位字母数字组合" />
                </n-form-item>
                <n-form-item label="确认密码" required>
                    <n-input v-model:value="formData.confirmPassword" type="password" placeholder="请再次输入新密码" />
                </n-form-item>
            </n-form>

            <template #footer>
                <div class="flex justify-end gap-3 px-4 py-3 border-t">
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

const showModal = ref(false)
const currentUser = ref<any>(null)
const message = useMessage()

const formData = ref({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
})

const emit = defineEmits(['submit'])

const handleSubmit = () => {
    if (formData.value.newPassword !== formData.value.confirmPassword) {
        message.error('两次输入的新密码不一致')
        return
    }
    emit('submit', {
        userId: currentUser.value.id,
        ...formData.value
    })
    showModal.value = false
}

defineExpose({
    open: (userData: any) => {
        currentUser.value = userData
        formData.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
        showModal.value = true
    }
})
</script>