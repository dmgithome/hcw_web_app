<template>
    <n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
        <template #header>
            <div class="flex justify-between items-center w-full">
                <h2 class="text-xl font-bold">SPD仓库</h2>
            </div>
        </template>
        <n-card>
            <n-data-table :columns="columns" :data="tableData" style="margin-top: 20px;" />
        </n-card>
        <div class="flex justify-end mt-4">
            <n-button @click="handleCancel">返回</n-button>
            <n-button type="primary" style="margin-left: 10px" @click="handleConfirm">确定</n-button>
        </div>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, h } from "vue";
import { NDataTable, NButton } from 'naive-ui';

const props = defineProps<{
    visible: boolean;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "cancel"): void;
}>();

// 定义绑定按钮的点击事件，这里先简单打印日志，可根据需求修改
const handleBind = (row) => {
    console.log('绑定操作触发，当前行数据:', row);
};

const columns = [
    {
        title: 'SPD仓库名称',
        key: 'warehouseName'
    },
    {
        title: '仓库ID',
        key: 'warehouseId'
    },
    {
        title: '操作',
        key: 'actions',
        render: (row) => {
            return h(NButton, { type: 'primary', onClick: () => handleBind(row) }, '绑定');
        }
    }
];

const tableData = ref([
    { warehouseName: '示例仓库1', warehouseId: '1' },
    { warehouseName: '示例仓库2', warehouseId: '2' },
    { warehouseName: '示例仓库3', warehouseId: '3' }
]);

const handleCancel = () => {
    emit("update:visible", false);
    emit("cancel");
};

// 定义确定方法
const handleConfirm = () => {
  console.log('执行确定操作');
};

</script>

<style>
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>
