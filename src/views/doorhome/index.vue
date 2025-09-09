<template>
  <div class="dashboard-container">
    <!-- 引入原有Header组件 -->
    <Header />

    <!-- 添加flex容器包裹图片和按钮 -->
    <div class="content-container" style="display: flex; align-items: center;">
      <!-- 添加首页图片 -->
      <div class="home-image-container">
        <img 
          src="/consumableshouse/doorhome.jpg" 
          alt="耗材屋管理系统首页" 
          class="home-image" 
          :style="!hasPermission ? { marginLeft: 'auto', marginRight: 'auto' } : {}" 
        />
      </div>

      <!-- 功能按钮区域 -->
      <div class="function-buttons">
        <!-- 用户管理按钮 -->
        <n-button
          v-if="hasPermission"
          type="primary"
          @click="showUserDrawer = true"
          class="operation-button"
        >
          用户管理
        </n-button>

        <!-- 操作日志按钮 -->
        <n-button
          v-if="hasPermission"
          type="primary"
          @click="showLogDrawer = true"
          class="operation-button"
        >
          操作日志
        </n-button>
      </div>
    </div>
        <!-- 用户管理抽屉 -->
    <n-drawer
      v-model:show="showUserDrawer"
      title="用户管理"
      :fullscreen="true"
      :style="{ width: '100vw', height: '100vh' }"
    >
      <DrawerHeader @closeDrawer="() => showUserDrawer = false" />
      <UserManagement class="p-4"/>
    </n-drawer>


    </div>
    <!-- 操作日志抽屉 -->
    <n-drawer
      v-model:show="showLogDrawer"
      title="操作日志"
      :fullscreen="true"
      :style="{ width: '100vw', height: '100vh' }"
    >
      <DrawerHeader @closeDrawer="() => showLogDrawer = false" />
      <LogManagement class="p-10"/>
    </n-drawer>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router'; // 添加路由导入
// 导入原有Header组件
import Header from '@/views/home/component/Header.vue';
// 导入用户管理和操作日志组件
import UserManagement from '@/views/system/user/index.vue';
import LogManagement from '@/views/system/log/index.vue';
// 导入权限控制相关依赖
import { useAuthStore } from '@/store';
// 导入抽屉头部组件
import DrawerHeader from '@/views/doorhome/components/DrawerHeader.vue';

// 状态管理
const auth = useAuthStore();
const showUserDrawer = ref(false);
const showLogDrawer = ref(false);

// 权限控制逻辑 - 仅管理员和运维可见
const hasPermission = computed(() => {
  const userRole = auth.userInfo?.userRole || '';
  return ['管理员', '运维人员'].includes(userRole);

// 1. 先检查auth.userInfo是否存在
//   if (!auth.userInfo) {
//     console.log('用户信息未加载');
//     return false;
//   }

//   const userRole = auth.userInfo.userRole || '';
//   console.log('当前用户角色:', userRole);
  
//   // 2. 确认角色值是否与后端返回一致（可能需要调整角色名称）
//   const allowedRoles = ['admin', '管理员', '运维人员']; // 增加可能的角色名称
//   return allowedRoles.includes(userRole);
});

const router = useRouter(); // 初始化路由

// 添加返回首页方法
const handleBackHome = () => {
  showUserDrawer.value = false;
  showLogDrawer.value = false;
  router.push('/doorhome');
};
</script>

<style scoped>
.dashboard-container {
  min-height: 100vh;
}

/* 图片容器样式 */
.home-image-container {
  display: flex;
  justify-content: center;
  padding: 20px 0;
  width: 100%; /* 确保容器占满屏幕宽度 */
}

/* 图片样式 - 占屏幕50%宽度并居中 */
.home-image {
  width: 55vw; /* 使用视口宽度单位确保占屏幕50% */
  height: auto; /* 保持图片原始比例 */
  object-fit: contain; /* 确保图片完整显示 */
  margin-left: 330px;
}

.content-container {
  width: 100%;
  gap: 20px;
  padding: 20px;
}

.function-buttons {
  margin-bottom: 750px;
  flex-grow: 1;
  display: flex;
  justify-content: center;
  flex-direction: row;
  gap: 20px;
  margin-right: 20px;
}

.operation-button {
  width: 160px;
}
</style>