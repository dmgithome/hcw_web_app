<template>
    <!-- 模态对话框组件：用于编辑耗材效期预警设置 -->
    <!-- v-model:show="visible" 双向绑定控制对话框显示/隐藏状态 -->
    <!-- :title="dialogTitle" 动态绑定对话框标题，根据编辑类型（单个/批量）显示不同标题 -->
    <!-- preset="card" 使用卡片预设样式 -->
    <n-modal v-model:show="visible" :title="dialogTitle" preset="card" style="width: 650px;">
        <!-- 内部卡片容器，设置固定宽度600px，无边框 -->
        <n-card style="width: 600px" :bordered="false">
            <!-- 耗材信息展示区域 -->
            <!-- v-if="dialogType === 'edit'" 只在单个编辑模式下显示耗材详细信息 -->
            <!-- 批量编辑时不显示具体耗材信息，因为是多个耗材 -->
            <n-descriptions v-if="dialogType === 'edit'" label-placement="left" :column="2" class="mb-4 pl-10">
                <!-- 显示当前编辑耗材的基本信息，数据来源于父组件传递的currentItem -->
                <n-descriptions-item label="耗材名称">{{ currentItem.name }}</n-descriptions-item>
                <n-descriptions-item label="耗材子编码">{{ currentItem.subCode }}</n-descriptions-item>
                <n-descriptions-item label="规格型号">{{ currentItem.spec }}</n-descriptions-item>
                <n-descriptions-item label="品牌">{{ currentItem.brand }}</n-descriptions-item>
            </n-descriptions>

            <!-- 参数编辑表单区域 -->
            <!-- :model="formParams" 绑定表单数据模型，包含要编辑的效期预警参数 -->
            <n-form :model="formParams" label-placement="left" label-width="120px">
                <!-- 网格布局：2列，水平间距24px，响应式 -->
                <n-grid :cols="2" :x-gap="24" :item-responsive="true">
                    <!-- 占据1列的网格项 -->
                    <n-gi :span="1">
                        <!-- 效期预警时间输入框 -->
                        <n-form-item label="效期预警时间：">
                            <!-- 数字输入框，双向绑定formParams.expiryAlertDays -->
                            <!-- 这是核心编辑字段，用户可以修改耗材的效期预警天数 -->
                            <n-input-number v-model:value="formParams.expiryAlertDays" >
                                <!-- 输入框后缀显示"天"单位 -->
                                <template #suffix>
                                    天
                                </template>
                            </n-input-number>
                        </n-form-item>
                    </n-gi>
                </n-grid>
                
            </n-form>

            <!-- 对话框底部按钮区域 -->
            <template #footer>
                <div class="flex justify-end gap-2">
                    <!-- 取消按钮：关闭对话框，不保存修改 -->
                    <n-button @click="visible = false">取消</n-button>
                    <!-- 确定按钮：触发handleConfirm方法，保存修改并通知父组件 -->
                    <n-button type="primary" @click="handleConfirm">确定</n-button>
                </div>
            </template>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
// 导入Vue 3 Composition API的ref响应式引用
import { ref, } from 'vue'
// 导入API函数：设置耗材效期预警值
import { setExpirationWarningValue } from '@/service/api/system'
// 导入消息提示组件
import { useMessage } from 'naive-ui'

// 定义组件向父组件发射的事件
// 'confirm'事件：当用户点击确定按钮时，将编辑后的数据传递给父组件
const emit = defineEmits(['confirm'])

// 初始化消息提示
const message = useMessage()

// 对话框类型：'edit'(单个编辑) 或 'batch'(批量编辑)
// 用于控制UI显示逻辑和数据处理逻辑的差异
const dialogType = ref<string>()

// 控制对话框显示/隐藏的响应式变量
// 与模板中的v-model:show双向绑定
const visible = ref(false)

// 表单参数对象：存储用户编辑的数据
const formParams = ref<{ idList: Array<number> | number ;expiryAlertDays:number}>({
    // 耗材ID列表：单个编辑时为number，批量编辑时为Array<number>
    idList: 0,
    // 效期预警时间：用户设置的预警天数
    expiryAlertDays: 0,
})

// 当前编辑的耗材项详细信息
// 仅在单个编辑模式下使用，用于在对话框中显示耗材基本信息
const currentItem = ref<any>({})

// 对话框标题：根据编辑类型动态设置
const dialogTitle = ref('')



// 打开对话框的核心方法
// 这是父组件调用的主要接口，用于启动编辑流程
// @param type: 编辑类型 'edit'(单个) 或 'batch'(批量)
// @param data: 父组件传递的数据，单个编辑时为耗材对象，批量编辑时为ID数组
const open = (type: string, data?: any) => {
    // 根据编辑类型设置对话框标题
    dialogTitle.value = type === 'batch' ? '批量编辑耗材效期预警' : ' 耗材效期预警设置'
    // 保存编辑类型，用于后续逻辑判断
    dialogType.value = type
    console.log("dialog", data);

    // 单个编辑模式：处理单个耗材的编辑
    if (data && type === 'edit') {
        // 将父组件传递的耗材数据复制到表单参数中
        // 使用展开运算符进行浅拷贝，避免直接修改父组件数据
        formParams.value = { ...data }
        // 保存当前耗材信息，用于在对话框中显示耗材详情
        currentItem.value = { ...data }
    } 
    // 批量编辑模式：处理多个耗材的批量编辑
    else if (data && type === 'batch') {
        // data是选中的耗材ID数组
        formParams.value.idList = data
        // 批量编辑时设置默认预警时间为30天
        formParams.value.expiryAlertDays = 30;
    }
    // 显示对话框
    visible.value = true
}

// 确认提交处理方法
// 当用户点击"确定"按钮时执行
const handleConfirm = async () => {
    // 表单验证：检查效期预警天数是否为有效数值
    if (!formParams.value.expiryAlertDays || formParams.value.expiryAlertDays <= 0) {
        message.error('请输入有效的效期预警时间');
        return;
    }

    try {
        console.log('提交编辑数据:', formParams.value);
        
        // 根据formParams.value.idList的类型判断是单个编辑还是批量编辑
        if (Array.isArray(formParams.value.idList)) {
            // 批量编辑：调用批量更新API//当前还不支持批量编辑
            // await updateBatchExpiryWarningSettings({
            //     idList: formParams.value.idList,
            //     expiryAlertDays: formParams.value.expiryAlertDays
            // });
            console.log(`批量更新 ${formParams.value.idList.length} 个耗材的效期预警设置`);
        } else {
            // 单个编辑：调用API更新单个耗材的效期预警设置
            // 构造API请求参数，使用currentItem中的完整信息
            const requestData = {
                id: String(currentItem.value.id), // 使用currentItem中的id，确保数据准确性
                code: currentItem.value.code || currentItem.value.subCode || '', // 使用currentItem中的code信息
                expiryWarningTime: String(formParams.value.expiryAlertDays) // 用户输入的效期预警天数
            };
            
            console.log('单个编辑API请求参数:', requestData);
            await setExpirationWarningValue(requestData);
            message.success('更新耗材效期预警设置成功');
        }
        
        // API调用成功后，通知父组件刷新数据
        // 不再传递具体数据，只是通知父组件操作完成
        emit('confirm')
        
        // 关闭对话框
        visible.value = false
        
    } catch (error) {
        console.error('保存效期预警设置失败:', error);
        // 显示错误提示给用户
        message.error('保存失败，请重试');
    }
}

// 向父组件暴露open方法
// 这是Vue 3 Composition API的特性，允许父组件通过ref调用子组件的方法
// 父组件可以通过 editorDialog.value?.open(type, data) 来打开此对话框
defineExpose({ open })
</script>