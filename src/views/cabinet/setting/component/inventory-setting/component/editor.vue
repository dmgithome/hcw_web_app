<template>
    <n-modal 
      v-model:show="visible" 
      preset="card" 
      style="width: 650px;"
    >
      <template #header>
        <span style="font-size: 20px !important;">{{ dialogTitle }}</span>
      </template>
        <n-card style="width: 600px" :bordered="false">
            <!-- 耗材信息展示 -->
            <n-descriptions v-if="dialogType === 'edit'" label-placement="left" :column="2" class="mb-4 pl-10">
                <n-descriptions-item label="耗材名称">{{ currentItem.name }}</n-descriptions-item>
                <n-descriptions-item label="耗材子编码">{{ currentItem.code }}</n-descriptions-item>
                <n-descriptions-item label="规格型号">{{ currentItem.spec }}</n-descriptions-item>
                <n-descriptions-item label="品牌">{{ currentItem.brand }}</n-descriptions-item>
            </n-descriptions>

            <!-- 参数编辑表单 -->
            <n-form :model="formParams" label-placement="left" label-width="120px">
                <n-grid :cols="2" :x-gap="24" :item-responsive="true">
                    <n-gi :span="1">
                        <n-form-item label="安全库存">
                            <n-input-number v-model:value="formParams.safeStockQuantity" :min="0" clearable />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="定量补货数">
                            <n-input-number v-model:value="formParams.quantityReplenishment" :min="0" clearable />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="最大库存量">
                            <n-input-number v-model:value="formParams.maxStockQuantity" :min="0" clearable />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="再订货点">
                            <n-input-number v-model:value="formParams.reorderPointQuantity" :min="0" clearable />
                        </n-form-item>
                    </n-gi>
                </n-grid>
                <n-form-item label="是否参与自动申领">
                    <n-radio-group v-model:value="formParams.participateInApplication">
                        <n-space>
                            <n-radio :value="true" label="是" />
                            <n-radio :value="false" label="否" />
                        </n-space>
                    </n-radio-group>
                </n-form-item>
                <span style="color: red">注:定量补货数、安全库存、最大库存量、再订货点均不能为负</span>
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
import { setStockWarningValues } from '@/service/api/parameter';

const emit = defineEmits(['confirm'])
const dialogType = ref<string>()

const visible = ref(false)
const formParams = ref<{
    safeStockQuantity: number;
    quantityReplenishment: number;
    maxStockQuantity: number;
    reorderPointQuantity: number;
    participateInApplication: boolean;
    idList: Array<number> | number
    [key: string]: any;
}>({
    // 耗材列表
    idList: 0,
    safeStockQuantity: 0,
    quantityReplenishment: 0,
    maxStockQuantity: 0,
    reorderPointQuantity: 0,
    participateInApplication: true
})

const currentItem = ref<any>({})
const dialogTitle = ref('')
const batchData = ref<any[]>([]) // 用于存储批量编辑的原始data


const open = (type: string, data?: any) => {
    if (!['edit', 'batch'].includes(type)) {
        console.error('Invalid dialog type:', type);
        return;
    }
    dialogTitle.value = type === 'batch' ? ' 耗材库存批量编辑' : '耗材库存设置'
    dialogType.value = type
    console.log("dialog", data);

    if (data && type === 'edit') {

        formParams.value = { ...data }
        currentItem.value = { ...data }
    } else if (data && type === 'batch') {
        if (!Array.isArray(data)) {
            console.error('Batch data must be an array');
            return;
        }
        batchData.value = data;
        currentItem.value.sellPkgUnitNum = data[0].sellPkgUnitNum;

        console.log("currentItem", currentItem.value.sellPkgUnitNum);

        formParams.value.idList = data.map((item: any) => item.id)
        formParams.value.safeStockQuantity = data[0].safeStockQuantity || 0; // 假设所有耗材的安全库存相同
        formParams.value.quantityReplenishment = data[0].quantityReplenishment || 0; // 假设所有耗材的定量补货数相同
        formParams.value.maxStockQuantity = data[0].maxStockQuantity || 0; // 假设所有耗材的最大库存量相同
        formParams.value.reorderPointQuantity = data[0].reorderPointQuantity || 0; // 假设所有耗材的再订货点相同
        formParams.value.participateInApplication = data[0].participateInApplication || true; // 假设所有耗材的是否参与自动申领相同
    }
    visible.value = true
}

const handleConfirm = async () => {
    // 验证逻辑
    const sellPkgUnitNum = currentItem.value.sellPkgUnitNum;
    console.log("sellPkgUnitNum", sellPkgUnitNum);
    const invalidFields = [];

    // 检查需要验证的字段
    const fieldsToValidate = [
        // { key: 'safeStockQuantity', label: '安全库存' },
        { key: 'quantityReplenishment', label: '定量补货数' },
        { key: 'maxStockQuantity', label: '最大库存量' },
        { key: 'reorderPointQuantity', label: '再订货点' }
    ];

    for (const field of fieldsToValidate) {
        const keyName = field.key as keyof typeof formParams.value;
        const value = formParams.value[keyName];
        const numValue = Number(value);
        const numPackageContent = Number(sellPkgUnitNum);
        if (numValue % numPackageContent !== 0) {
            invalidFields.push(field.label);
            formParams.value[keyName] = Math.ceil(numValue / numPackageContent) * numPackageContent;
        }
    }

    if (invalidFields.length > 0) {
        window.$message?.warning(
            `${invalidFields.join('、')}需要是销售包装含量(${sellPkgUnitNum})的整倍数，已自动调整`
        );
        return;
    }

    try {
        let requestData: { list: Array<{
            id: number;
            code: string;
            maxStockQuantity: number;
            participateInApplication: boolean;
            quantityReplenishment: number;
            reorderPointQuantity: number;
            safeStockQuantity: number;
        }> } = { list: [] };

        if (dialogType.value === 'batch') {
            requestData.list = batchData.value.map(item => ({
                id: item.id,
                code: item.code,
                maxStockQuantity: formParams.value.maxStockQuantity,
                participateInApplication: formParams.value.participateInApplication,
                quantityReplenishment: formParams.value.quantityReplenishment,
                reorderPointQuantity: formParams.value.reorderPointQuantity,
                safeStockQuantity: formParams.value.safeStockQuantity
            }));
        } else {
            requestData.list = [{
                id: currentItem.value.id,
                code: currentItem.value.code,
                maxStockQuantity: formParams.value.maxStockQuantity,
                participateInApplication: formParams.value.participateInApplication,
                quantityReplenishment: formParams.value.quantityReplenishment,
                reorderPointQuantity: formParams.value.reorderPointQuantity,
                safeStockQuantity: formParams.value.safeStockQuantity
            }];
        }
      

        const response = await setStockWarningValues(requestData);
        if (response.data) {
            window.$message?.success('设置成功');
            // 传递完整的更新数据给父组件
            emit('confirm', {
                id: currentItem.value.id,
                ...formParams.value,
                // 确保字段名与父组件一致
                code: currentItem.value.code,
                maxStockQuantity: formParams.value.maxStockQuantity,
                quantityReplenishment: formParams.value.quantityReplenishment,
                reorderPointQuantity: formParams.value.reorderPointQuantity,
                safeStockQuantity: formParams.value.safeStockQuantity,
                participateInApplication: formParams.value.participateInApplication
            });
            visible.value = false;
        }
    } catch (error) {
        console.error('设置库存预警值失败:', error);
        window.$message?.error('设置库存预警值失败');
    }
}

defineExpose({ open })
</script>
