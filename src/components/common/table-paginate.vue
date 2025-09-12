<template>
  <div class="pagination-container flex justify-between items-center">
    <!-- 左侧文字信息 -->
    <div class="text-info" style="font-size: 18px">
      共有 {{ total }} 条记录，{{ totalPages }} 页，当前是第 {{ currentPage }} 页
    </div>

    <!-- 右侧操作按钮 -->
    <div class="action-buttons flex gap-2">
      <n-button :disabled="currentPage === 1" style="font-size: 18px" @click="goto(1)">首页</n-button>
      <n-button :disabled="currentPage === 1" style="font-size: 18px" @click="goto(currentPage - 1)">上一页</n-button>
      <n-button
        :disabled="currentPage === totalPages || totalPages === 0"
        style="font-size: 18px"
        @click="goto(currentPage + 1)"
      >
        下一页
      </n-button>
      <n-button
        :disabled="currentPage === totalPages || totalPages === 0"
        style="font-size: 18px"
        @click="goto(totalPages)"
      >
        尾页
      </n-button>
    </div>
  </div>
</template>

<script setup lang="tsx">
import { computed } from 'vue';

const props = defineProps({
  total: {
    // 总记录数
    type: Number,
    required: true
  },
  pageSize: {
    // 每页数量
    type: Number,
    required: true
  },
  currentPage: {
    // 当前页码
    type: Number,
    required: true
  }
});

const emit = defineEmits(['page-change']);

// 计算总页数
const totalPages = computed(() => {
  return Math.ceil(props.total / props.pageSize);
});

// 页面跳转方法
const goto = (page: number) => {
  const validPage = Math.max(1, Math.min(page, totalPages.value));
  emit('page-change', validPage);
};
</script>

<style scoped>
.pagination-container {
  padding: 16px 0;
  /* 浅色模式下的分隔线颜色 */
  border-top: 1px solid #e5e7eb;
  margin-top: 20px;
}

/* 深色模式下的分隔线颜色，使用更淡的颜色 */
.dark .pagination-container {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.text-info {
  color: #666;
  font-size: 14px;
}
</style>
