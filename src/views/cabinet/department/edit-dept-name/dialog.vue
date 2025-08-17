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
                <h2 class="text-xl font-bold" style="font-size: 20px">SPD科室列表</h2>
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
                :placeholder="rpName || '请选择科室'"  
                 @update:value="handleConfirm"
            />
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
// 由于 'vue' 模块没有 'useMessage' 导出成员，从 'naive-ui' 导入
import { ref, h } from "vue";
import { useMessage } from 'naive-ui';
import { watch } from 'vue';
import { getDepartmentList } from '@/service/api/deptcabinetgroup';

// 定义科室数据类型，适配新的返回格式
interface RepositoryItem {
  id: string;  // 数据中id是必有的
  name: string;
  orgcode: string;  // 科室编号
  deptaddress: string | null;  // 科室地址可能为null
}

// 修改selectedId类型为string
const selectedId = ref<string | null>(null);
const treeData = ref<RepositoryItem[]>([]);

const fetchRepositoryData = async () => {
  try {
    // 调用新方法
    const response = await getDepartmentList();
    console.log('完整响应:', response);
    // 适配新的返回格式
    if (response?.data && Array.isArray(response.data)) {
      // 处理返回数据，转换为树形选择器需要的格式
      const processData = (items: any[]): RepositoryItem[] => {
        return items.map(item => ({
          id: item.id,
          name: item.deptname,  // 使用deptname作为显示名称
          orgcode: item.orgcode,
          deptaddress: item.deptaddress || null,  // 确保为null而不是undefined
        }));
      };
      
      treeData.value = processData(response.data);
      console.log('处理后数据:', treeData.value);
    } else {
      console.warn('响应数据为空或格式不正确', response);
      message.warning('未获取到有效的科室数据');
      treeData.value = [];
    }
  } catch (error) {
    console.error('获取科室列表失败:', error);
    message.error('获取科室列表失败');
    treeData.value = [];
  }
};


const props = defineProps<{
    visible: boolean;
    rpName: string;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "cancel"): void;
    // 修改rpId类型为string | null，与接口返回值匹配
    (e: "bind-success", payload: { rpName: string, rpId: string|null }): void;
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
        message.warning('请选择科室');
        return;
    }
    
    const selectedNode = findNodeById(treeData.value, selectedId.value);
    if (selectedNode) {
        emit("bind-success", {
            name: selectedNode.name,
            id: selectedNode.id,
            orgcode: selectedNode.orgcode,
            deptaddress: selectedNode.deptaddress || '',  // 处理null值
        });
        emit("update:visible", false);
    }
};

// 添加辅助方法查找节点
const findNodeById = (nodes: RepositoryItem[], id: string): RepositoryItem | null => {
    for (const node of nodes) {
        if (node.id === id) return node;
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
