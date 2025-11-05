import { defineConfig, loadEnv } from 'vite';
import { createViteProxy, getRootPath, getSrcPath, setupVitePlugins, viteDefine } from './build';
import { getServiceEnvConfig } from './.env-config';

export default defineConfig(configEnv => {
  const viteEnv = loadEnv(configEnv.mode, process.cwd()) as unknown as ImportMetaEnv;
  const isBuild = configEnv.command === 'build';

  const rootPath = getRootPath();
  const srcPath = getSrcPath();

  const isOpenProxy = viteEnv.VITE_HTTP_PROXY === 'Y';
  const envConfig = getServiceEnvConfig(viteEnv);

  return {
    base: configEnv.mode === 'android' ? './' : viteEnv.VITE_BASE_URL,
    resolve: {
      alias: {
        '~': rootPath,
        '@': srcPath
      }
    },
    define: viteDefine,
    // 开发与构建统一通过 esbuild 丢弃 console/debugger，降低运行期开销（不影响业务逻辑）
    esbuild: {
      drop: ['console', 'debugger']
    },
    plugins: setupVitePlugins(viteEnv, isBuild),
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "./src/styles/scss/global.scss" as *;`
        }
      }
    },
    server: {
      host: '0.0.0.0',
      port: 3200,
      open: true,
      proxy: createViteProxy(isOpenProxy, envConfig)
    },
    optimizeDeps: {
      include: [
        '@antv/data-set',
        '@antv/g2',
        '@better-scroll/core',
        'echarts',
        'swiper',
        'swiper/vue',
        'vditor',
        'wangeditor',
        'xgplayer'
      ]
    },
    build: {
      reportCompressedSize: false,
      sourcemap: false,
      commonjsOptions: {
        ignoreTryCatch: false
      },
      rollupOptions: {
        output: {
          entryFileNames: `assets/[name].js`,
          chunkFileNames: `assets/[name].js`,
          assetFileNames: `assets/[name].[ext]`,
          // 基于依赖库进行手动拆包，优化首屏与页面切换（不影响业务逻辑）
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('/naive-ui/')) return 'vendor-naive';
              if (id.includes('/echarts/')) return 'vendor-echarts';
              if (id.includes('/xgplayer')) return 'vendor-xgplayer';
              if (id.includes('/vditor')) return 'vendor-vditor';
              if (id.includes('/mqtt/')) return 'vendor-mqtt';
              if (id.includes('/vue-router/')) return 'vendor-router';
              if (id.includes('/pinia/')) return 'vendor-pinia';
              if (id.includes('/dayjs/')) return 'vendor-dayjs';
              // 其余三方依赖归入 vendor
              return 'vendor';
            }
            return undefined;
          }
        }
      }
    }
  };
});
