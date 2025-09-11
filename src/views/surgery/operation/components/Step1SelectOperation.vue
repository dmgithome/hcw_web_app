<template>
  <n-card class="operation-step" style="width: 100%;">
    <div class="search-bar">
      <n-input
        v-model:value="surgeryName"
        placeholder="手术名称"
        style="width: 240px; margin-right: 12px;"
      />
      <n-input
        v-model:value="patientName"
        placeholder="患者名称"
        style="width: 240px; margin-right: 12px;"
        ref="patientNameInput"  
      />
      <n-button type="primary" @click="handleQuery">查询</n-button>
      <n-button
        style="margin-left: 8px;"
        @click="handleReset"
      >重置</n-button>
    </div>

    <n-data-table
      :columns="operationColumns"
      :data="tableData"
      :bordered="true"
      style="margin-top: 24px;"
    />

    <div class="pagination-bar">

      <TablePaginate
        :total="total"
        :pageSize="pageSize"
        :currentPage="page"
        @page-change="handlePageChange"
        style="width: 100%;"  
      />

    </div>

  </n-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { h } from 'vue'
import { NButton, useMessage } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
// 导入TablePaginate组件
import TablePaginate from '@/components/common/table-paginate.vue';
// 导入API接口
import { getSurgeryAndPatientList } from '@/service/api/surgery';
// 导入开门相关依赖
import { useDeviceStore } from '@/store';
import { openDoor } from '@/service/api/door';

const message = useMessage()
const deviceStore = useDeviceStore()
// 定义API返回数据类型
interface SurgeryRow {
   surgeryId: number;
  surgeryName: string;
  surgeryTime: string;
  surgeryCode: string;
  comment: string;
  patientId: number;
  patientName: string;
  patientGender: string;
}


// interface OperationRow {
//   no: number
//   surgeryCode: string
//   surgeryName: string
//   patientName: string
//   patientGender: string
//   surgeryTime: string
//   comment: string
// }

const surgeryName = ref('')
const patientName = ref('')

const page = ref(1)
const pageSize = ref(10)
// 清空模拟数据
const tableData = ref<SurgeryRow[]>([])
// 添加总条数状态
const total = ref(0)

const operationColumns: DataTableColumns<SurgeryRow> = [
  {
    title: 'No.',
    key: 'no',
    width: 60,
    align: 'center'
  },
  {
    title: '手术编号',
    key: 'surgeryCode',
    align: 'center'
  },
  {
    title: '手术名称',
    key: 'surgeryName',
    align: 'center'
  },
  {
    title: '患者名称',
    key: 'patientName',
    align: 'center'
  },
  {
    title: '患者性别',
    key: 'patientGender',
    align: 'center'
  },
  {
    title: '手术开始时间',
    key: 'surgeryTime',
    align: 'center'
  },
  {
    title: '手术说明',
    key: 'comment',
    align: 'center'
  },
  {
  title: '操作',
  key: 'actions',
  align: 'center',
  render(row: SurgeryRow) {
    return h(
      NButton,
      {
        type: 'primary',
        size: 'small',
        onClick: () => handleNextStep(row)
      },
      { default: () => '下一步' }
    )
  }
}
]

// 删除模拟数据
// const total = computed(() => tableData.value.length)
// const totalPage = computed(() => Math.ceil(total.value / pageSize.value))

// 在组件挂载时调用API
onMounted(() => {
  fetchSurgeryData();
});


// 添加原始数据存储状态
const originalData = ref<SurgeryRow[]>([]);
// 调用API获取手术数据
const fetchSurgeryData = async () => {
  try {
    const response = await getSurgeryAndPatientList();
    if (response.status === 200 && response.data) {
      // 转换API数据为表格所需格式
      const formattedData = response.data.map((item, index) => ({
        no: index + 1,
        surgeryCode: item.surgeryCode,
        surgeryName: item.surgeryName,
        patientName: item.patientName,
        patientId: item.patientId,
        patientGender: item.patientGender,
        surgeryTime: item.surgeryTime,
        comment: item.comment || '无'
      }));
      tableData.value = formattedData;
      originalData.value = formattedData; // 存储原始数据
      total.value = formattedData.length;
    } else {
      console.error('获取手术数据失败:', response.message);
    }
  } catch (error) {
    console.error('请求手术数据时发生错误:', error);
  }
};

// 添加患者名称输入框的ref
const patientNameInput = ref<HTMLInputElement | null>(null)

// 更新查询方法
const handleQuery = () => {
  console.log('查询条件：', surgeryName.value, patientName.value)
  // 筛选本地数据
  const filteredData = originalData.value.filter(item => {
    const matchesSurgeryName = surgeryName.value 
      ? item.surgeryName.toLowerCase().includes(surgeryName.value.toLowerCase()) 
      : true;
    const matchesPatientName = patientName.value 
      ? item.patientName.toLowerCase().includes(patientName.value.toLowerCase()) 
      : true;
    return matchesSurgeryName && matchesPatientName;
  });

  // 更新表格数据和分页
  tableData.value = filteredData;
  total.value = filteredData.length;
  page.value = 1; // 重置到第一页

  // 保持患者名称输入框的焦点
  if (patientNameInput.value) {
    // 使用setTimeout确保DOM更新完成后再聚焦
    setTimeout(() => {
      patientNameInput.value?.focus();
    }, 0);
  }
}

// 更新重置方法
const handleReset = () => {
  surgeryName.value = ''
  patientName.value = ''
  // 恢复原始数据
  tableData.value = [...originalData.value];
  total.value = originalData.value.length;
  page.value = 1; // 重置到第一页
}

// 保持handlePageChange方法不变
const handlePageChange = (newPage: number) => {
  page.value = newPage
}

const emit = defineEmits<{
  (e: 'next', data: SurgeryRow): void
}>()

const handleNextStep = async (row: SurgeryRow) => {
  // 先发出next事件，跳转到step2
  emit('next', row);
  
  // 然后执行开门操作
  await openDoors();
}

// 开门操作函数
const openDoors = async () => {
  const onlineDevices = deviceStore.devices.filter(device => 
  true
    // device.status === "online"
  );

  // if (onlineDevices.length === 0) {
  //   message.warning('货柜组中暂无货柜设备在线或货柜组中未添加设备...');
  //   return;
  // }

  const results = await Promise.all(onlineDevices.map(device =>
    openDoor(device.ipAddress)
      .then(() => ({ success: true, device }))
      .catch(() => ({ success: false, device }))
  ));

  const successCount = results.filter(r => r.success).length;
  const errorCount = results.length - successCount;

  if (errorCount === 0) {
    message.success(`成功发送${successCount}个设备开门指令`);
  } else {
    message.error(`成功${successCount}个，失败${errorCount}个设备开门指令`);
  }
}
</script>

<style scoped>
.operation-step {
  width: 900px;
  margin: 0 auto;
  padding: 16px;
}
.search-bar {
  display: flex;
  align-items: center;
}
.pagination-bar {
  display: flex;
  justify-content: flex-start; /* 将justify-between改为flex-start，使分页组件整体左对齐 */
  align-items: center;
  margin-top: 12px;
}

.n-data-table {
  min-height: 300px;
}
</style>