<template>
    <n-modal 
        :show="visible" 
        @update:show="handleCancel" 
        preset="card" 
        closable 
        style="width: 500px; height: 400px;"  
    >
        <template #header>
            <div class="flex justify-between items-center w-full">
                <h2 class="text-xl font-bold">SPD仓库列表</h2>
            </div>
        </template>
        <n-card style="height: calc(100% - 40px);">
            <n-tree-select
                v-model:value="selectedId"
                :options="treeData"
                key-field="id"
                label-field="name"
                children-field="children"
                :multiple="false"
                :default-expand-all="true"
                style="height: calc(100% - 60px);" 
                placeholder="请选择仓库"
            />
            <div class="flex justify-end gap-4 mt-4">
                <n-button @click="handleCancel">返回</n-button>
                <n-button type="primary" @click="handleConfirm">确定</n-button>
            </div>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
// 由于 'vue' 模块没有 'useMessage' 导出成员，从 'naive-ui' 导入
import { ref, h } from "vue";
import { useMessage } from 'naive-ui';
import { watch } from 'vue';
import { getAllRepositoryTree} from '@/service/api/deptcabinetgroup';

// 定义仓库数据类型
interface RepositoryItem {
  id: number;
  name: string;
  children?: RepositoryItem[]; // 改为可选属性，使用undefined而不是null

}

// 添加selectedId响应式变量
const selectedId = ref<number | null>(null);
const treeData = ref<RepositoryItem[]>([]);

const fetchRepositoryData = async () => {
  try {
    const response = await getAllRepositoryTree();
    console.log('完整响应:', response);
    if (response?.data && Array.isArray(response.data)) {
      // 递归处理树形数据
      const processTreeData = (items: RepositoryItem[]): RepositoryItem[] => {
        return items.map(item => ({
          id: item.id,
          name: item.name,
          ...(item.children ? { children: processTreeData(item.children) } : {})
        }));
      };
      
      treeData.value = processTreeData(response.data);
      console.log('处理后数据:', treeData.value);
    } else {
      console.warn('响应数据为空或格式不正确', response);
      message.warning('未获取到有效的仓库数据');
      treeData.value = [];
    }
  } catch (error) {
    console.error('获取仓库列表失败:', error);
    message.error('获取仓库列表失败');
    treeData.value = [];
  }
};


const props = defineProps<{
    visible: boolean;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "cancel"): void;
    (e: "bind-success", payload: { rpName: string, rpId: number|null }): void;
}>();

const message = useMessage();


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

// 修改确定方法
const handleConfirm = () => {
    if (!selectedId.value) {
        message.warning('请选择仓库');
        return;
    }
    
    const selectedNode = findNodeById(treeData.value, selectedId.value);
    if (selectedNode) {
        emit("bind-success", {
            rpName: selectedNode.name,
            rpId: selectedId.value.toString()
        });
        emit("update:visible", false);
    }
};

// 添加辅助方法查找节点
const findNodeById = (nodes: RepositoryItem[], id: number): RepositoryItem | null => {
    for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
            const found = findNodeById(node.children, id);
            if (found) return found;
        }
    }
    return null;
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
