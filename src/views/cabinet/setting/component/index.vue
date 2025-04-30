<template>
    <n-drawer :show="visible" @update:show="$emit('update:visible', $event)" style="width: 100%;" placement="right"
        :title="drawerTitle">
        <n-drawer-content>
            <template #header>
                <div class="flex justify-between items-center">
                    <n-button type="primary" class="mr-6 mt-5" @click="handleClose">
                        <n-icon>
                            <ArrowUndoSharp />
                        </n-icon>
                        返回
                    </n-button>
                </div>
            </template>
            <!-- 动态内容区域 -->
            <component :is="currentComponent" v-if="hasComponent" />

        </n-drawer-content>
    </n-drawer>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, defineExpose } from 'vue';
import { ArrowUndoSharp } from '@vicons/ionicons5';

const activeComponent = ref<string>('inventorySetting');

const emit = defineEmits(['close', 'update:visible']);

defineExpose({
    openDrawer, // 暴露打开抽屉的方法
    handleClose, // 暴露关闭抽屉的方法
});


const visible = ref<boolean>(false);

// 动态组件映射
const componentMap = {
    inventorySetting: defineAsyncComponent(() => import('./inventory-setting/index.vue')),
    expirySetting: defineAsyncComponent(() => import('./expiry-setting/index.vue')),
    autoApplySetting: defineAsyncComponent(() => import('./auto-apply-setting/index.vue'))
};

// 当前显示组件
// 定义 componentMap 中键的类型
type ComponentMapKey = keyof typeof componentMap;
const currentComponent = computed(() => {
    const key = activeComponent.value as ComponentMapKey;
    return componentMap[key];
});

// 标题动态显示
const drawerTitle = computed(() => {
    const titles = {
        inventoryAlert: '库存预警设置',
        expiryAlert: '效期预警设置',
        autoApply: '自动申领设置'
    };
    // 定义 titles 对象键的类型
    type TitlesKey = keyof typeof titles;
    const activeKey = activeComponent.value as TitlesKey;
    return titles[activeKey] || '系统设置';
});

const hasComponent = computed(() => !!activeComponent.value);

function handleClose() {
    visible.value = false;
};

function openDrawer(key: string) {
    console.log("组件", key);

    visible.value = true;
    activeComponent.value = key;
}
</script>

<style scoped>
:deep(.n-drawer-header__title) {
    @apply text-lg font-semibold text-gray-800;
}
</style>