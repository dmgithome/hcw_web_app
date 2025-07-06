<template>
    <div class="empty-container">
        <n-empty size="large" description="库存预警，效期预警，越权取用预警，取用未归预警功能暂未开启">
            <template #extra>
                <n-button type="primary" @click="openBusinessSettings" >
                    前往业务设置开启预警功能
                </n-button>
            </template>
        </n-empty>
    </div>
</template>

<script setup lang="ts">
const emit = defineEmits(['apply-stock'])


// 打开业务设置
const openBusinessSettings = () => {
    emit('apply-stock',{type:'cabinet_business'})
}

</script>

<style scoped>
.empty-container {
    height: 85vh;
    display: flex;
    align-items: center;
    justify-content: center;
}
</style>