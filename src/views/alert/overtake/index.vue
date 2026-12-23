<template>
  <div class="h-full flex flex-col">
    <n-tabs v-model:value="activeTab" type="line" animated>
      <n-tab-pane name="cabinet" tab="货柜越权预警">
        <!-- 顶部统计与操作区，收敛到统一卡片布局 -->
        <div class="transparent-card p-4 mb-4 rounded-xl flex items-center justify-between">
          <div class="text-base text-[var(--hcw-text-secondary)] leading-relaxed">
            越权取用数量：
            <span class="text-lg font-semibold text-red-400 mx-1">{{ pagination.totalItems }}</span>
            条
          </div>
          <n-button type="primary" secondary size="medium" @click="onExport">导出</n-button>
        </div>

        <!-- 表格区域，使用统一透明表格样式 -->
        <div class="flex-1 transparent-table">
          <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
        </div>

        <!-- 分页组件 -->
        <TablePaginate
          :total="pagination.totalItems"
          :page-size="pagination.pageSize"
          :current-page="pagination.currentPage"
          @page-change="handlePageChange"
        />

        <HandleDialog
          v-model:visible="dialogVisible"
          :row-data="currentRow"
          @submit="handleDialogSubmit"
          @cancel="handleCancel"
        />
      </n-tab-pane>

      <n-tab-pane name="gate" display-directive="show" :tab="`通道门未取用${gatePendingTotal > 0 ? ` (${gatePendingTotal})` : ''}`">
        <GateUnclaimedPanel mode="alert" @total-change="n => (gatePendingTotal = n)" />
      </n-tab-pane>
    </n-tabs>
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NButton } from 'naive-ui';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchOvertakeList, fetchOvertakeListHandle } from '@/service/api/warning';
import { createTableHeader } from '@/composables/table-header';
import GateUnclaimedPanel from '@/views/record/overtakeHandle/component/gate-unclaimed-panel.vue';
import HandleDialog from './component/dialog.vue';

const activeTab = ref<'cabinet' | 'gate'>('cabinet');
const gatePendingTotal = ref(0);

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

// 在现有分页配置下方添加初始化搜索参数
const searchParams = ref({});

// 添加生命周期钩子
onMounted(() => {
  search(); // 组件挂载时自动执行搜索
});

const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
  search();
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' },
  { title: () => createTableHeader('耗材名称'), key: 'name' },
  { title: () => createTableHeader('规格型号'), key: 'spec' },
  { title: () => createTableHeader('品牌'), key: 'brand' },
  { title: () => createTableHeader('单位'), key: 'unit' },
  { title: () => createTableHeader('唯一码'), key: 'rfid' },
  { title: () => createTableHeader('批号'), key: 'batch' },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer' },
  { title: () => createTableHeader('操作人'), key: 'user.name' },
  {
    title: () => createTableHeader('处理方式'),
    key: 'handlingMethod',
    render: (row: { handlingMethod: 'negotiateReturn' | 'thisTimeAllowed' }) => {
      const statusMap = {
        negotiateReturn: '协商退回',
        thisTimeAllowed: '本次允许'
      } as const; // 添加类型断言
      return h('span', statusMap[row.handlingMethod]);
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render(row: any) {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: () => handleOpenDialog(row)
        },
        '处理'
      );
    }
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义搜索方法
// 修改接口调用方法
const search = async () => {
  try {
    // 修正为库存预警接口方法
    const response = await fetchOvertakeList({
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      ...searchParams.value
    });

    if (response.data) {
      tableData.value = response.data.items;
      pagination.value.totalItems = response.data.total;
    }
  } catch (error) {
    console.error('获取预警列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 定义处理页的接口类型
interface handleDialogItem {
  rfid: string;
  name: string;
  code: string;
  spec: string;
  id: number;
}

// 定义处理页数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 添加对话框控制逻辑
const dialogVisible = ref(false);
const currentRow = ref<handleDialogItem & Partial<DetailData>>({} as handleDialogItem & Partial<DetailData>);

const handleOpenDialog = (row: handleDialogItem) => {
  currentRow.value = row;
  dialogVisible.value = true;
};

// 修改处理提交方法
// 这个方法接收来自子组件dialog.vue的submit事件数据
// 参数formData包含: { id: number, handlingMethod: string }
const handleDialogSubmit = async (formData: { id: number; handlingMethod: string }) => {
  try {
    // 调用后端API接口，将处理方式更新到数据库
    // fetchOvertakeListHandle是处理越权取用记录的API方法
    const response = await fetchOvertakeListHandle({
      id: formData.id, // 记录的唯一标识
      handlingMethod: formData.handlingMethod // 处理方式(negotiateReturn/thisTimeAllowed)
    });

    // 检查API调用是否成功
    // 注意：这里应该检查response.error而不是response.status
    // 因为adapter函数返回的是 { error: null|Error, data: any } 格式
    if (!response.error) {
      window.$message?.success('处理成功');
      search(); // 重新加载表格数据，显示最新的处理状态
    }
  } catch (error) {
    // 捕获异常错误（网络错误等）
    const err = error as { status?: number; message?: string };
    window.$message?.error(err.message || `请求失败 (${err.status || '无状态码'})`);
  }
};

// 取消
const handleCancel = () => {
  dialogVisible.value = false;
};

// 导出全量越权预警明细（重新调用API获取所有数据）
const onExport = async () => {
  try {
    // 重新调用API获取全量数据
    const response = await fetchOvertakeList({
      page: 1,
      pagesize: 50000,
      ...searchParams.value
    });

    const exportData = response.data?.items ?? [];
    if (!exportData.length) {
      window.$message?.warning('当前筛选条件下没有可导出的数据');
      return;
    }

    const headers = [
      '序号',
      '耗材子编码',
      '耗材名称',
      '规格型号',
      '品牌',
      '单位',
      '唯一码',
      '批号',
      '生产厂家',
      '操作人',
      '处理方式'
    ];

    const handlingMap: Record<string, string> = {
      negotiateReturn: '协商退回',
      thisTimeAllowed: '本次允许'
    };

    const escapeCell = (val: unknown, forceText = false) => {
      const s = val == null ? '' : String(val);
      // forceText: 强制作为文本处理（用于长数字如RFID），避免Excel精度丢失
      if (forceText && s) {
        return `"\t${s.replace(/"/g, '""')}"`;
      }
      if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    // rfid字段索引（从0开始，对应"唯一码"列）
    const rfidColIndex = 6;

    const rows = exportData.map((item: any, index: number) => [
      index + 1,
      item.code ?? '',
      item.name ?? '',
      item.spec ?? '',
      item.brand ?? '',
      item.unit ?? '',
      item.rfid ?? '',
      item.batch ?? '',
      item.manufacturer ?? '',
      item.user?.name ?? '',
      handlingMap[String(item.handlingMethod)] ?? item.handlingMethod ?? ''
    ]);

    const csvLines = [headers, ...rows].map(cols =>
      cols.map((cell: unknown, idx: number) => escapeCell(cell, idx === rfidColIndex)).join(',')
    );
    const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const now = new Date();
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const yyyy = now.getFullYear();
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const HH = pad(now.getHours());
    const MM = pad(now.getMinutes());
    const SS = pad(now.getSeconds());
    const filename = `越权预警_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

    const url = window.URL || (window as any).webkitURL;
    const downloadUrl = url.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      url.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    }, 100);
  } catch (error) {
    console.error('导出越权预警失败:', error);
    window.$message?.error('导出失败，请重试');
  }
};
</script>

<style scoped></style>
