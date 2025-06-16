<template>
    <n-modal :show="visible" @update:show="handleCancel" preset="card" closable
        style="width: fit-content;width: 47%;height: 30rem;">
        <template #header>
            <div class="flex justify-between items-center w-full">
                <h2 class="text-xl font-bold">批量添加货柜</h2>
            </div>
        </template>
        <n-card>
            <n-data-table :columns="columns" :data="tableData" style="margin-top: 20px;" />
            <div class="flex justify-end mt-4 gap-4">
                <n-button @click="handleCancel">取消</n-button>
                <n-button type="primary" @click="handleConfirm">确定添加</n-button>
            </div>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, h, onMounted } from "vue";
import { useMessage } from 'naive-ui';
import { watch } from 'vue';
import { NDataTable, NButton, NCheckbox } from 'naive-ui';
import { useMqttStore, useDeviceStore } from '@/store';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { batchAddCabinetInfoAPI } from '@/service/api';
// 定义table数据类型
interface CabinetParams {
    id: string | number;
    name: string;
    ipAddress: string;
    macAddress: string;
    status: string;
    selected: boolean;
    type?: string;          // 改为可选属性
    cabinetGroupInfo?: {    // 改为可选属性
        id: string | number;
        name: string;
    }
    cabinetGroupID: number;
}

const props = defineProps<{
    visible: boolean;
    existingCabinets?: any[];  // 新增props接收已有货柜数据
    cabinetGroupId: number;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "cancel"): void;
    (e: "refresh"): void
}>();

const deviceStore = useDeviceStore();
const message = useMessage();
const tableData = ref<CabinetParams[]>([]);

const columns = [
    {
        title: () => h(NCheckbox, {
            checked: tableData.value.length > 0 && tableData.value.every(item => item.selected),
            indeterminate: tableData.value.some(item => item.selected) && !tableData.value.every(item => item.selected),
            onUpdateChecked: (value) => {
                tableData.value.forEach(item => {
                    item.selected = value;
                });
            }
        }),
        key: 'selected',
        render: (row: CabinetParams) => {
            return h(NCheckbox, {
                checked: row.selected,
                onUpdateChecked: (value) => {
                    row.selected = value;
                }
            });
        }
    },
    {
        title: '货柜名称',
        key: 'name'
    },
    {
        title: 'IP地址',
        key: 'ipAddress'
    },
    {
        title: 'MAC地址',
        key: 'macAddress'
    },
    {
        title: '状态',
        key: 'status',
        render: (row: CabinetParams) => {
            return h('span', {
                style: {
                    color: row.status === 'offline' ? 'red' : 'inherit'
                }
            }, row.status === 'online' ? '在线' : '离线');
        }
    }
];


onMounted(() => {
    mqttStore.subscribe(MQTT_TOPICS. CABINET_TEMPERATURE, (payload) => handleHeartbeatMessage(payload))
})


const mqttStore = useMqttStore();
const heartbeatMessages = ref<Set<string>>(new Set());

const handleHeartbeatMessage = (payload: any) => {
    try {
        // 直接使用payload对象
        const { IpAddress: IP, MacAddress: MAC } = payload;
        const uniqueKey = `${IP}-${MAC || ''}`;

        // 检查是否已存在（包括父组件传递的和当前表格中的）
        const isExisting = props.existingCabinets?.some(c => c.ipAddress === IP) ||
            tableData.value.some(c => c.ipAddress === IP);

        if (!isExisting && !heartbeatMessages.value.has(uniqueKey)) {
            heartbeatMessages.value.add(uniqueKey);
            tableData.value.push({
                cabinetGroupID: props.cabinetGroupId,
                id: uniqueKey,
                name: `货柜-${tableData.value.length + 1}`,
                ipAddress: IP,
                macAddress: MAC || '',
                status: 'online',
                selected: false
            });
        }

    } catch (error) {
        console.error('处理心跳消息失败:', error, payload);
    }
};

watch(() => props.visible, (newVal) => {
    if (newVal) {


    } else {
        mqttStore.unsubscribe(MQTT_TOPICS.CABINET_TEMPERATURE);
        heartbeatMessages.value.clear();
    }
});

const handleCancel = () => {
    emit("update:visible", false);
    emit("cancel");
};

const handleConfirm = async () => {
    const selectedCabinets = tableData.value.filter(item => item.selected);
    if (selectedCabinets.length === 0) {
        message.warning('请至少选择一个货柜');
        return;
    }

    // 按照CabinetList接口规范转换数据
    const cabinetList = selectedCabinets.map(cabinet => ({
        cabinetGroupID: props.cabinetGroupId,
        ipAddress: cabinet.ipAddress,
        macAddress: cabinet.macAddress,
        name: cabinet.name,
        status: cabinet.status as CabinetManagement.Status
    }));

    // 批量接口调用
    let { data, error } = await batchAddCabinetInfoAPI(cabinetList);

    if (error) {
        return;
    }
    // 需要调用
    deviceStore.fetchDevices();

    message.success(`已成功添加${selectedCabinets.length}个货柜`);
    emit("update:visible", false);
    // 刷新父组件
    emit("refresh");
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
