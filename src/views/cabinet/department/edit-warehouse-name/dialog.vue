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
    </n-modal>
</template>

<script setup lang="ts">
// 由于 'vue' 模块没有 'useMessage' 导出成员，从 'naive-ui' 导入
import { ref, h } from "vue";
import { useMessage } from 'naive-ui';
// 导入 watch 函数
import { watch } from 'vue';
import { NDataTable, NButton } from 'naive-ui';
import { getAllRepositoryTree} from '@/service/api/deptcabinetgroup';

// 定义选中spd仓库参数
interface BindSpdRepositoryParams {
    rpId: number;//仓库ID
    rpName: string;//仓库名称
}


const props = defineProps<{
    visible: boolean;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "cancel"): void;
    (e: "bind-success", payload: { rpName: string, rpId: string }): void;
}>();

const message = useMessage();
const isBinding = ref(false);


const handleBind = async (row: BindSpdRepositoryParams) => {
    try {
        isBinding.value = true;
        // 直接触发选中成功事件，不再显示确认对话框
        emit('bind-success', {
            rpName: row.rpName,
            rpId: String(row.rpId),
        });
        emit("update:visible", false);
    } catch (error) {
        console.error('选中失败:', error);
        message.error('选中失败');
    } finally {
        isBinding.value = false;
    }
};

const columns = [
    {
        title: 'SPD仓库名称',
        key: 'rpName'
    },
    {
        title: '仓库ID',
        key: 'rpId'
    },
    {
        title: '操作',
        key: 'actions',
        render: (row:BindSpdRepositoryParams) => {
            return h(NButton, { type: 'primary', onClick: () => handleBind(row) }, '选中');
        }
    }
];

const tableData = ref<any[]>([]);

// 获取仓库列表数据
const fetchRepositoryData = async () => {
  try {
    const response = await getAllRepositoryTree();
    if (response.data) {
      // 将接口返回的数据格式转换为表格需要的格式
      tableData.value = response.data.map(item => ({
        rpName: item.name,
        rpId: item.id
      }));
    }
  } catch (error) {
    console.error('获取仓库列表失败:', error);
  }
};

// 在组件显示时获取数据

watch(() => props.visible, (newVal) => {
  if (newVal) {
    fetchRepositoryData();
  }
});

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
