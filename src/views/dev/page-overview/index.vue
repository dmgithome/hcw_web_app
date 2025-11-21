<template>
  <div class="p-16px">
    <n-card title="页面总览（开发辅助）" size="small" :bordered="false">
      <n-alert type="warning" class="mb-16px" :show-icon="true">
        本页面仅用于开发阶段查看所有页面，确认要保留/删除后，可以删除本页面和对应路由配置。
      </n-alert>
      <div class="mb-8px">共 {{ pages.length }} 个页面</div>
      <n-table :bordered="false" :single-line="false" size="small">
        <thead>
          <tr>
            <th style="width: 80px">模块</th>
            <th style="width: 220px">路由名称</th>
            <th style="width: 260px">标题</th>
            <th>路径</th>
            <th style="width: 80px; text-align: center">打开</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in pages" :key="item.name">
            <td>
              <n-tag size="small" type="default">
                {{ item.module }}
              </n-tag>
            </td>
            <td>{{ item.name }}</td>
            <td>{{ item.title }}</td>
            <td>{{ item.path }}</td>
            <td style="text-align: center">
              <router-link :to="item.path">
                <n-button size="small" type="primary" quaternary>打开</n-button>
              </router-link>
            </td>
          </tr>
        </tbody>
      </n-table>
    </n-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { constantRoutes, routes as staticRoutes } from '@/router';

interface PageItem {
  name: string;
  path: string;
  title: string;
  module: string;
}

function extractModuleName(routeName: AuthRoute.AllRouteKey): string {
  const name = String(routeName);
  if (name.includes('_')) {
    return name.split('_')[0];
  }
  return name;
}

function collectPages(routes: AuthRoute.Route[]): PageItem[] {
  const result: PageItem[] = [];

  const traverse = (route: AuthRoute.Route) => {
    if (route.component === 'self') {
      const name = route.name as AuthRoute.AllRouteKey;
      result.push({
        name: String(name),
        path: route.path,
        title: route.meta.title || String(name),
        module: extractModuleName(name)
      });
    }
    if (route.children && route.children.length) {
      route.children.forEach(child => traverse(child as AuthRoute.Route));
    }
  };

  routes.forEach(route => traverse(route));

  return result;
}

const pages = computed<PageItem[]>(() => {
  const map = new Map<string, PageItem>();

  const addList = (list: AuthRoute.Route[]) => {
    collectPages(list).forEach(item => {
      if (!map.has(item.name)) {
        map.set(item.name, item);
      }
    });
  };

  addList(constantRoutes);
  addList(staticRoutes);

  return Array.from(map.values()).sort((a, b) => a.path.localeCompare(b.path));
});
</script>

<style scoped></style>
