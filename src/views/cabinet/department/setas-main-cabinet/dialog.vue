<template>
    <n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
        <template #header>
            <div class="flex justify-between items-center w-full">
                <h2 class="text-xl font-bold">确认</h2>
            </div>
        </template>
        <n-card v-if="rowData && rowData.cabinetType !== '主柜'">
            <div>
                当前货柜组的主柜为 {{ rowData.currentMainCabinet || '货柜A' }}，是否解绑 {{ rowData.currentMainCabinet || '货柜A' }} 并设置 {{ rowData.newMainCabinet || '货柜B' }} 为主柜？
            </div>
        </n-card>
        <div class="flex justify-end mt-4" v-if="rowData && rowData.cabinetType !== '主柜'">
            <n-button @click="handleCancel">取消</n-button>
            <n-button type="primary" style="margin-left: 10px" @click="handleConfirm">确定</n-button>
        </div>
    </n-modal>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useMessage } from 'naive-ui';

const props = defineProps<{
    visible: boolean;
    rowData: { // 新增 rowData 属性
        cabinetType: string;
        currentMainCabinet?: string;
        newMainCabinet?: string;
    };
}>();

const emit = defineEmits<{ 
    (e: "update:visible", value: boolean): void;
    (e: "confirm"): void;
    (e: "cancel"): void;
}>();

const handleCancel = () => {
    emit("update:visible", false);
    emit("cancel");
};

const handleConfirm = () => {
    emit("confirm");
    emit("update:visible", false);
};
</script>

<style>
/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>