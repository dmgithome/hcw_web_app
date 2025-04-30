<template>
    <n-modal v-model:show="visible" :title="dialogTitle" preset="card" style="width: 650px;">
        <n-card style="width: 600px" :bordered="false">
            <!-- 耗材信息展示 -->
            <n-descriptions v-if="dialogType === 'edit'" label-placement="left" :column="2" class="mb-4 pl-10">
                <n-descriptions-item label="耗材名称">{{ currentItem.name }}</n-descriptions-item>
                <n-descriptions-item label="耗材子编码">{{ currentItem.subCode }}</n-descriptions-item>
                <n-descriptions-item label="规格型号">{{ currentItem.spec }}</n-descriptions-item>
                <n-descriptions-item label="品牌">{{ currentItem.brand }}</n-descriptions-item>
            </n-descriptions>

            <!-- 参数编辑表单 -->
            <n-form :model="formParams" label-placement="left" label-width="120px">
                <n-grid :cols="2" :x-gap="24" :item-responsive="true">
                    <n-gi :span="1">
                        <n-form-item label="效期预警时间：">
                            <n-input-number v-model:value="formParams.expiryAlertDays" >
                                <template #suffix>
                                    天
                                </template>
                            </n-input-number>
                        </n-form-item>
                    </n-gi>
                </n-grid>
                
            </n-form>

            <template #footer>
                <div class="flex justify-end gap-2">
                    <n-button @click="visible = false">取消</n-button>
                    <n-button type="primary" @click="handleConfirm">确定</n-button>
                </div>
            </template>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, } from 'vue'

const emit = defineEmits(['confirm'])
const dialogType = ref<string>()

const visible = ref(false)
const formParams = ref<{ idList: Array<number> | number ;expiryAlertDays:number}>({
    // 耗材列表
    idList: 0,
    //效期预警时间
    expiryAlertDays: 0,
})

const currentItem = ref<any>({})
const dialogTitle = ref('')



const open = (type: string, data?: any) => {
    dialogTitle.value = type === 'batch' ? '批量编辑耗材效期预警' : ' 耗材效期预警设置'
    dialogType.value = type
    console.log("dialog", data);

    if (data && type === 'edit') {

        formParams.value = { ...data }
        currentItem.value = { ...data }
    } else if (data && type === 'batch') {

        formParams.value.idList = data
        formParams.value.expiryAlertDays = 30;
    }
    visible.value = true
}

const handleConfirm = () => {
    // 验证逻辑




    emit('confirm', formParams.value)
    visible.value = false
}

defineExpose({ open })
</script>