<template>
    <n-modal :show="visible"  @update:show="handleCancel"  preset="card"  closable style="width: fit-content;">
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
import { ref, h } from "vue";
import { useMessage } from 'naive-ui';
import { watch } from 'vue';
import { NDataTable, NButton, NCheckbox } from 'naive-ui';
import { fetchDevicesApi} from '@/service/api/cabinet';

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
}

const props = defineProps<{
    visible: boolean;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "cancel"): void;
}>();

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
        render: (row:CabinetParams) => {
            return h(NCheckbox, {
                checked: row.selected,
                onUpdateChecked: (value) => {
                    row.selected = value;
                }
            });
        }
    },
    {
        title: '货柜组名称',
        key: 'cabinetGroup.name'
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
    render: (row:CabinetParams) => {
      return h('span', {
        style: {
          color: row.status === 'offline' ? 'red' : 'inherit'
        }
      }, row.status === 'online' ? '在线' : '离线');
    }
  }
];



const fetchCabinetData = async () => {
    try {
        const response = await fetchDevicesApi(1);
        tableData.value = response.data ? response.data.map(item => ({
            id: item.id,
            name: item.name,
            ipAddress: item.ipAddress,
            macAddress: item.macAddress,
            status: item.status,
            selected: false,
            cabinetGroup: item.cabinetGroup,
            type: item.type,
        })) : [];
    } catch (error) {
        console.error('获取货柜数据失败:', error);
        message.error('获取货柜数据失败');
    }
};

watch(() => props.visible, (newVal) => {
    if (newVal) {
        fetchCabinetData();
    }
});

const handleCancel = () => {
    emit("update:visible", false);
    emit("cancel");
};

const handleConfirm = () => {
    const selectedCabinets = tableData.value.filter(item => item.selected);
    if (selectedCabinets.length === 0) {
        message.warning('请至少选择一个货柜');
        return;
    }
    message.success(`已成功添加${selectedCabinets.length}个货柜`);
    emit("update:visible", false);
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
