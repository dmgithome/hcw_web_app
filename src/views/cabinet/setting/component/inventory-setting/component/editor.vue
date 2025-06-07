<template>
    <n-modal v-model:show="visible" :title="dialogTitle" preset="card" style="width: 650px;">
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
                            <n-input-number v-model:value="formParams.safetyStock" clearable />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="定量补货数">
                            <n-input-number v-model:value="formParams.replenishQty" clearable />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="最大库存量">
                            <n-input-number v-model:value="formParams.maxStock" clearable />
                        </n-form-item>
                    </n-gi>
                    <n-gi :span="1">
                        <n-form-item label="再订货点">
                            <n-input-number v-model:value="formParams.reorderPoint" clearable />
                        </n-form-item>
                    </n-gi>
                </n-grid>
                <n-form-item label="是否参与申领">
                    <n-radio-group v-model:value="formParams.enableApply">
                        <n-space>
                            <n-radio :value="true" label="是" />
                            <n-radio :value="false" label="否" />
                        </n-space>
                    </n-radio-group>
                </n-form-item>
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
const formParams = ref<{ safetyStock: number; replenishQty: number; maxStock: number; reorderPoint: number; enableApply: boolean; idList: Array<number> | number }>({
    // 耗材列表
    idList: 0,
    safetyStock: 0,
    replenishQty: 0,
    maxStock: 0,
    reorderPoint: 0,
    enableApply: true
})

const currentItem = ref<any>({})
const dialogTitle = ref('')


const open = (type: string, data?: any) => {
    dialogTitle.value = type === 'batch' ? ' 耗材库存批量编辑' : '耗材库存设置'
    dialogType.value = type
    console.log("dialog", data);

    if (data && type === 'edit') {

        formParams.value = { ...data }
        currentItem.value = { ...data }
    } else if (data && type === 'batch') {
        currentItem.value.sellPkgUnitNum = data[0].sellPkgUnitNum;
        formParams.value.idList = data.map((item: any) => item.id)
        formParams.value.safetyStock = data[0].safetyStock || 0; // 假设所有耗材的安全库存相同
        formParams.value.replenishQty = data[0].replenishQty || 0; // 假设所有耗材的定量补货数相同
        formParams.value.maxStock = data[0].maxStock || 0; // 假设所有耗材的最大库存量相同
        formParams.value.reorderPoint = data[0].reorderPoint || 0; // 假设所有耗材的再订货点相同
        formParams.value.enableApply = data[0].enableApply || true; // 假设所有耗材的是否参与申领相同
    }
    visible.value = true
}

const handleConfirm = async () => {
    // 验证逻辑
    const sellPkgUnitNum = currentItem.value.sellPkgUnitNum;
    const invalidFields = [];

    // 检查需要验证的字段
    const fieldsToValidate = [
        // { key: 'safetyStock', label: '安全库存' },
        { key: 'replenishQty', label: '定量补货数' },
        { key: 'maxStock', label: '最大库存量' },
        { key: 'reorderPoint', label: '再订货点' }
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
        const requestData = {
            list: [{
                id: currentItem.value.id,
                code: currentItem.value.code,
                maxStockQuantity: formParams.value.maxStock,
                participateInApplication: formParams.value.enableApply,
                quantityReplenishment: formParams.value.replenishQty,
                reorderPointQuantity: formParams.value.reorderPoint,
                safeStockQuantity: formParams.value.safetyStock
            }]
        };
        
        const response = await setStockWarningValues(requestData);
        if (response.data) {
            window.$message?.success('设置成功');
            // 传递完整的更新数据给父组件
            emit('confirm', {
                id: currentItem.value.id,
                ...formParams.value,
                // 确保字段名与父组件一致
                code: currentItem.value.code,
                maxStockQuantity: formParams.value.maxStock,
                quantityReplenishment: formParams.value.replenishQty,
                reorderPointQuantity: formParams.value.reorderPoint,
                safeStockQuantity: formParams.value.safetyStock,
                participateInApplication: formParams.value.enableApply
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