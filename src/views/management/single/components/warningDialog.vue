<template>
    <n-modal v-model:show="showModal" preset="dialog" title="标签异常警告" type="error">
        <div class="max-h-96 overflow-y-auto">
            <p class="text-red-600 mb-4">以下标签不在待上架入库单中，请取出该耗材：</p>
            <ul>
                <li v-for="(tag, index) in errorTags" :key="index" class="py-1">
                    {{ tag.RFID }} (所属货柜：{{ tag.CabinetName || '未知' }})
                </li>
            </ul>
        </div>
        <template #action>
            <n-button @click="handleConfirm">确定</n-button>
        </template>
    </n-modal>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import { NModal, NButton } from 'naive-ui';

const props = defineProps<{
    errorTags: Array<{ RFID: string; CabinetName: string }>
}>();

const emit = defineEmits(['confirm']);

const showModal = ref(false);

// watch(() => props.errorTags, (newVal) => {
//   showModal.value = newVal.length > 0;
// },{ deep: true});

const handleConfirm = () => {
    emit('confirm');
    showModal.value = false;
};
</script>