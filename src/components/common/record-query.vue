<template>
  <!-- 单行图片布局，响应式设计，悬停时有效果 -->
  <!-- 容器高度根据页面分辨率动态调整 -->
  <div class="single-row-container">
    <n-card 
      v-for="(img, index) in images" 
      :key="index" 
      :class="[
        'compact-card',
        { 'card-active': isCardActive(index) }  /* 动态添加激活状态类 */
      ]"
      :style="{ 
        backgroundColor: 'transparent', 
        border: 'none',
        /* 为悬停效果预设CSS变量 */
        '--hover-translateZ': `${Math.abs((index - (images.length - 1) / 2) * 30) + 35}px`,
        '--hover-rotateY': `${(index - (images.length - 1) / 2) * -12}deg`,
        '--hover-translateX': `${(index - (images.length - 1) / 2) * 10}px`,
        '--hover-scale': `${1 * 1.08}`,  /* 所有卡片统一缩放比例 */
        transform: `
          translateZ(${Math.abs((index - (images.length - 1) / 2) * 30)}px)
          rotateY(${(index - (images.length - 1) / 2) * -12}deg)
          translateX(${(index - (images.length - 1) / 2) * 10}px)
          scale(${ isCardActive(index) ? 1.08 : 1 })  /* 激活状态保持放大 */
        `,
        /* 动态负边距：越靠近中心贴得越紧 */
        marginLeft: `${-5 + Math.abs((index - (images.length - 1) / 2) * 2)}px`,
        marginRight: `${-5 + Math.abs((index - (images.length - 1) / 2) * 2)}px`,
        transformOrigin: 'center center'
      }"
      @click="handleCardClick(index)"
    >
      <slot name="item" :item="img" :index="index">
        <!-- 图片完全填充卡片容器 -->
        <img :src="img" :alt="'image-' + index" class="full-image" />
        <!-- 文字覆盖层，绝对定位在底部 -->
        <div 
          class="overlay-text" 
          :data-lines="getLineCount(titles[index] || '')"
          :style="{ '--font-size': getFontSizeByLines(getLineCount(titles[index] || '')) }"
        >
          {{ titles[index] || '' }}
        </div>
      </slot>
    </n-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

// 组件属性定义
defineProps({
  // 图片数组：存储所有要显示的图片路径
  images: {
    type: Array as () => string[],
    required: true
  },
  // 标题数组：与图片一一对应的文字标题
  titles: {
    type: Array as () => string[],
    default: () => []
  },
  // 容器高度：动态计算，不再使用固定值
  height: {
    type: Number,
    default: 0  // 0表示自动计算高度
  }
});

// 事件定义：点击图片时触发
const emit = defineEmits(['item-click']);

// 响应式状态：跟踪当前激活（点击）的卡片索引
const activeCardIndex = ref<number | null>(null);

// 处理卡片点击事件
const handleCardClick = (index: number) => {
  // 更新激活的卡片索引
  activeCardIndex.value = index;
  // 触发父组件的点击事件
  emit('item-click', index);
};

// 判断卡片是否处于激活状态（点击后的放大状态）
const isCardActive = (index: number) => {
  return activeCardIndex.value === index;
};

// 计算文字换行数
const getLineCount = (text: string): number => {
  // 简单估算：根据字符数和容器宽度估算换行数
  // 这里可以根据实际需求调整换行判断逻辑
  const charCount = text.length
  if (charCount <= 4) {
    return 1  // 4字符以内通常为1行
  } else if (charCount <= 8) {
    return 2  // 5-8字符通常为2行
  } else {
    return 3  // 9字符以上通常为3行
  }
}

// 根据换行数计算字体大小（直接返回字号，不使用缩放）
const getFontSizeByLines = (lineCount: number): string => {
  switch (lineCount) {
    case 1:
      return 'clamp(10px, 1.1vw, 14px)'    // 1行保持原始大小
    case 2:
      return 'clamp(10px, 1.0vw, 13px)'   // 2行缩小至0.6倍
    case 3:
    default:
      return 'clamp(6px, 0.6vw, 8px)'   // 3行及以上缩小至0.4倍
  }
}
</script>

<style scoped>
/* 3D透视容器 - 实现弯曲排列和景深效果 */
.single-row-container {
  display: flex;
  /* 强制单行，不换行 */
  flex-wrap: nowrap;
  justify-content: center;
  align-items: center;
  /* 调整间距：取消上边距，增加下边距 */
  gap: 0;
  padding: 0!important;
  margin: 0 0 20px 0;  /* 下边距20px，与搜索区域保持距离 */
  width: 100%;
  /* 动态高度：基于视口高度的响应式设计 */
  min-height: clamp(130px, 16vh, 230px);
  box-sizing: border-box;
  /* 如果内容超出，允许水平滚动 */
  overflow-x: hidden;
  overflow-y: hidden;
  
  /* 3D透视设置 */
  perspective: 1000px;  /* 透视距离，数值越小3D效果越强烈 */
  perspective-origin: center center;  /* 透视原点在中心 */
  
  /* 整体容器倾斜效果 */
  transform: rotateX(5deg) ;  /* 轻微的X轴和Y轴旋转 */
  transform-style: preserve-3d;  /* 保持3D变换 */
}

/* 3D卡片 - 支持弧形排列和景深效果 */
/* 响应式尺寸设计原理：
 * - 基于视口宽度(vw)和视口高度(vh)的真正响应式设计
 * - 使用clamp()确保在各种分辨率下的最佳显示效果
 * - 保持3:4的宽高比，适合大多数内容显示
 * - 防止卡片过小或过大影响用户体验
 */
.compact-card {
  /* 使用flex-shrink: 0 防止压缩，保持固定宽度 */
  flex-shrink: 0;
  /* 真正的响应式尺寸：基于视口尺寸动态调整 */
  /* 宽度：基于视口宽度，确保在不同分辨率下合适 */
  width: clamp(80px, 8vw, 160px);
  /* 高度：基于视口高度，保持与页面比例协调 */
  height: clamp(100px, 12vh, 220px);
  cursor: pointer;
  /* 基础边距：将通过内联样式动态调整 */
  /* margin: 0 -8px; 已改为动态计算 */
  padding: 0!important;
  /* 3D变换过渡效果 */
  transition: transform 0.4s ease, box-shadow 0.3s ease, z-index 0.3s ease;
  border-radius: 4px;  /* 默认圆角 */
  overflow: hidden;
  position: relative;
  /* 确保悬停时的阴影不被遮挡 */
  z-index: 1;
  
  /* 3D变换支持 - 保持圆角渲染稳定性 */
  transform-style: preserve-3d;
  backface-visibility: hidden;  /* 隐藏背面，防止圆角闪烁 */
}

/* 卡片边缘增强效果 - 提升区分度 */
.compact-card::before {
  content: '';
  position: absolute;
  top: -1px;
  left: -1px;
  right: -1px;
  bottom: -1px;
  background: linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.3) 0%,     /* 左上角白色高光 */
    rgba(255, 255, 255, 0.1) 25%,    /* 渐变过渡 */
    rgba(0, 0, 0, 0.1) 50%,          /* 中间微暗 */
    rgba(255, 255, 255, 0.1) 75%,    /* 渐变过渡 */
    rgba(255, 255, 255, 0.3) 100%    /* 右下角白色高光 */
  );
  border-radius: 5px;  /* 稍大于卡片圆角 */
  z-index: -1;
  opacity: 0.6;  /* 默认透明度 */
  transition: opacity 0.3s ease;
}

/* 卡片内阴影效果 - 增强立体感 */
.compact-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;

  border-radius: 4px;
  pointer-events: none;  /* 不影响点击事件 */
  z-index: 1;
}

/* 强制覆盖n-card的默认样式 */
/* 解决第三方UI组件默认样式问题 */
.compact-card :deep(.n-card__content) {
  padding: 0 !important;  /* 移除内容区域的内边距 */
  margin: 0 !important;   /* 移除内容区域的外边距 */
}

.compact-card :deep(.n-card) {
  padding: 0 !important;      /* 移除卡片的内边距 */
  margin: 0 !important;       /* 移除卡片的外边距 */
  border: none !important;    /* 移除边框 */
  background: transparent !important;  /* 设置透明背景 */
}

/* 确保卡片本身没有内边距 */
.compact-card :deep(*) {
  box-sizing: border-box;  /* 边框盒模型，确保尺寸计算准确 */
}

/* 卡片激活状态 - 点击后保持的放大效果 */
.compact-card.card-active {
  /* 激活状态的层级提升 */
  z-index: 15;
  /* 激活状态的阴影效果 */
  box-shadow: 
    0 5px 10px rgba(0, 0, 0, 0.303),  /* 浅色模式阴影 */
    0 5px 10px rgba(255, 255, 255, 0.1);  /* 深色模式下的白色阴影增强 */
}

/* 激活状态的边缘增强 */
.compact-card.card-active::before {
  opacity: 1;  /* 激活时边缘效果更明显 */
  background: linear-gradient(
    45deg,
    rgba(64, 158, 255, 0.4) 0%,      /* 激活状态蓝色高光 */
    rgba(255, 255, 255, 0.3) 25%,    /* 白色过渡 */
    rgba(64, 158, 255, 0.2) 50%,     /* 中间蓝色 */
    rgba(255, 255, 255, 0.3) 75%,    /* 白色过渡 */
    rgba(64, 158, 255, 0.4) 100%     /* 激活状态蓝色高光 */
  );
}

/* 激活状态的内阴影增强 */
.compact-card.card-active::after {
  box-shadow: 
    inset 0 1px 3px rgba(255, 255, 255, 0.6),    /* 更强的顶部内高光 */
    inset 0 -1px 3px rgba(0, 0, 0, 0.3),         /* 更强的底部内阴影 */
    inset 1px 0 3px rgba(255, 255, 255, 0.4),    /* 更强的左侧内高光 */
    inset -1px 0 3px rgba(0, 0, 0, 0.2),         /* 更强的右侧内阴影 */
    inset 0 0 0 1px rgba(64, 158, 255, 0.3);     /* 激活状态内边框 */
}

/* 3D悬停效果 - 保持弧形排列的同时增强交互 */
.compact-card:hover:not(.card-active) {
  /* 只有非激活状态的卡片才应用悬停效果 */
  /* 重写完整的transform，包含原有的3D效果和悬停放大 */
  transform: 
    translateZ(var(--hover-translateZ, 35px)) 
    rotateY(var(--hover-rotateY, 0deg)) 
    translateX(var(--hover-translateX, 0px)) 
    scale(var(--hover-scale, 1.08)) !important;
  /* 添加阴影效果 - 深色模式适配 */
  box-shadow: 
    0 5px 10px rgba(0, 0, 0, 0.303),  /* 浅色模式阴影 */
    0 5px 10px rgba(255, 255, 255, 0.1);  /* 深色模式下的白色阴影增强 */
  /* 提升层级，确保阴影显示在其他卡片之上 */
  z-index: 10;
  /* 强制保持圆角，防止transform时圆角消失 */
  border-radius: 4px !important;
  /* 保持圆角渲染稳定 */
  transform-origin: center center;
  backface-visibility: hidden;
}

/* 悬停状态的边缘增强 */
.compact-card:hover:not(.card-active)::before {
  opacity: 0.9;  /* 悬停时边缘效果增强 */
  background: linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.5) 0%,     /* 悬停时更亮的白色高光 */
    rgba(255, 255, 255, 0.2) 25%,    /* 渐变过渡 */
    rgba(0, 0, 0, 0.05) 50%,         /* 中间微暗 */
    rgba(255, 255, 255, 0.2) 75%,    /* 渐变过渡 */
    rgba(255, 255, 255, 0.5) 100%    /* 悬停时更亮的白色高光 */
  );
}

/* 悬停状态的内阴影增强 */
.compact-card:hover:not(.card-active)::after {
  box-shadow: 
    inset 0 1px 4px rgba(255, 255, 255, 0.7),    /* 悬停时更强的顶部内高光 */
    inset 0 -1px 4px rgba(0, 0, 0, 0.25),        /* 悬停时更强的底部内阴影 */
    inset 1px 0 4px rgba(255, 255, 255, 0.3),    /* 悬停时更强的左侧内高光 */
    inset -1px 0 4px rgba(0, 0, 0, 0.15);        /* 悬停时更强的右侧内阴影 */
}

/* 激活状态的卡片悬停时稍微增强效果 */
.compact-card.card-active:hover {
  /* 激活状态悬停时的额外效果 */
  box-shadow: 
    0 5px 10px rgba(0, 0, 0, 0.442),  /* 更强的阴影 */
    0 5px 10px rgba(255, 255, 255, 0.15);  /* 更强的白色阴影 */
  z-index: 20;
}

/* 图片填满整个卡片 */
.full-image {
  width: 100%;
  height: 100%;
  object-fit: cover;  /* 保持图片比例，裁剪多余部分 */
  /* 图片圆角与卡片保持一致 */
  border-radius: 4px;
  display: block;
}

/* 文字覆盖层 - 位置和换行优化 */
.overlay-text {
  position: absolute;
  bottom: 5%;  /* 距离底部5%，位置稍高 */
  left: 50%;
  transform: translateX(-50%);  /* 水平居中 */
  text-align: center;
  color: white;
  font-weight: bold;
  
  /* 多级响应式字体大小 - 基础挡位，根据换行数动态调整 */
  font-size: var(--font-size, clamp(10px, 1.2vw, 14px));
  
  /* 文字渲染优化 - 解决3D变换导致的模糊问题 */
  -webkit-font-smoothing: antialiased;      /* WebKit抗锯齿 */
  -moz-osx-font-smoothing: grayscale;       /* Firefox抗锯齿 */
  text-rendering: optimizeLegibility;       /* 优化文字渲染 */
  font-feature-settings: "liga" 1;          /* 启用连字 */
  backface-visibility: hidden;              /* 隐藏背面，减少渲染问题 */
  transform-style: preserve-3d;             /* 保持3D变换质量 */
  will-change: transform;                   /* 提示浏览器优化变换 */
  
  /* 简化的文字描边效果 - 仅保留描边，去除阴影和光晕 */
  text-shadow: 
    1px 1px 0 rgba(0, 0, 0, 0.625),        /* 右下描边 */
    -1px -1px 0 rgba(0, 0, 0, 0.625),      /* 左上描边 */
    1px -1px 0 rgba(0, 0, 0, 0.625),       /* 右上描边 */
    -1px 1px 0 rgba(0, 0, 0, 0.625);       /* 左下描边 - 四方向完整描边 */
  
  /* 移除背景模糊效果以提高字体清晰度 */
  /* backdrop-filter: blur(1px); */       /* 暂时禁用背景模糊，避免字体模糊 */
  
  /* 支持自动换行 */
  white-space: normal;  /* 允许换行 */
  word-wrap: break-word;  /* 长单词自动换行 */
  overflow-wrap: break-word;  /* 确保换行兼容性 */
  line-height: 1.1;  /* 行高设置 */
  max-width: 85%;       /* 最大宽度85%，留出更多空间 */
  /* 确保文字在悬停时也可见 */
  z-index: 2;
}

/* 8K超大屏幕优化 (3840px+) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 3840px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(1.2rem, 3.5vw, 1.8rem);
    letter-spacing: 0.04em;
    line-height: 1.3;
  }
}

/* 4K屏幕优化 (2560px-3839px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 2560px) and (max-width: 3839px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(1.1rem, 3.2vw, 1.6rem);
    letter-spacing: 0.035em;
    line-height: 1.25;
  }
}

/* 2K屏幕优化 (1920px-2559px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 1920px) and (max-width: 2559px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(1rem, 3vw, 1.4rem);
    letter-spacing: 0.03em;
    line-height: 1.2;
  }
}

/* 超大屏幕优化 (1680px-1919px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 1680px) and (max-width: 1919px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.95rem, 2.8vw, 1.35rem);
    letter-spacing: 0.025em;
  }
}

/* 大屏幕优化 (1440px-1679px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 1440px) and (max-width: 1679px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.9rem, 2.6vw, 1.3rem);
    letter-spacing: 0.02em;
  }
}

/* 标准桌面优化 (1366px-1439px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 1366px) and (max-width: 1439px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.85rem, 2.5vw, 1.25rem);
    letter-spacing: 0.018em;
  }
}

/* 中等桌面优化 (1200px-1365px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 1200px) and (max-width: 1365px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.8rem, 2.4vw, 1.2rem);
    letter-spacing: 0.015em;
  }
}

/* 小桌面优化 (1024px-1199px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 1024px) and (max-width: 1199px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.75rem, 2.2vw, 1.15rem);
    letter-spacing: 0.01em;
  }
}

/* 平板横屏优化 (992px-1023px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 992px) and (max-width: 1023px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.7rem, 2.1vw, 1.1rem);
    letter-spacing: 0.008em;
  }
}

/* 平板竖屏优化 (769px-991px) - 行数优先级低于根据行数的字体设置 */
@media (min-width: 769px) and (max-width: 991px) {
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(0.65rem, 2vw, 1.05rem);
    letter-spacing: 0.005em;
  }
}

/* 平板字体优化 (768px-1023px) */
@media (min-width: 768px) and (max-width: 1023px) {
  .overlay-text {
    font-size: clamp(10px, 1.4vw, 13px);  /* 平板字体挡位 */
    letter-spacing: 0.2px;                /* 紧凑字符间距 */
    line-height: 1.05;                    /* 稍微紧凑的行高 */
  }
}

/* 基于换行数的动态字号调整 - 最高优先级 */

/* 1行文字：保持原始大小 */
.overlay-text[data-lines="1"] {
  font-size: var(--font-size, clamp(10px, 1.2vw, 14px)) !important;
}

/* 2行文字：缩小至0.6 */
.overlay-text[data-lines="2"] {
  font-size: var(--font-size, clamp(6px, 0.72vw, 8.4px)) !important;
  line-height: 1.1;
  max-width: 95%;
}

/* 3行及以上文字：缩小至0.4 */
.overlay-text[data-lines="3"] {
  font-size: var(--font-size, clamp(4px, 0.48vw, 5.6px)) !important;
  line-height: 1.0;
  max-width: 98%;
  word-break: break-word;
  hyphens: auto;
}

/* 移动端优化 (768px以下) */
/* 设计思路：在小屏幕上适当缩小尺寸，保持可用性，减弱3D效果 */
@media (max-width: 768px) {
  .single-row-container {
    /* 移动端减弱3D效果 */
    perspective: 800px;
    transform: rotateX(10deg) ;
    padding: 0!important;
    margin: 0 0 10px 0;  /* 移动端下边距稍小 */
    min-height: clamp(100px, 12vh, 160px);  /* 移动端高度调整 */
  }
  
  .compact-card {
    /* 移动端响应式尺寸：确保多个卡片可见 */
    width: clamp(70px, 15vw, 120px);   /* 宽度范围调整 */
    height: clamp(90px, 18vh, 150px);  /* 高度基于视口高度 */
    /* margin: 0 -6px; 移动端也使用动态边距 */
  }
  
  .overlay-text:not([data-lines="2"]):not([data-lines="3"]) {
    font-size: clamp(8px, 2.5vw, 14px);  /* 字体调整 - 行数优先级低于根据行数的字体设置 */
    bottom: 12%;  /* 距离底部位置调整 */
    max-width: 90%;  /* 移动端文字宽度 */
  }
  
  /* 移动端悬停效果稍微减弱 */
  .compact-card:hover:not(.card-active) {
    /* 移动端使用较小的缩放倍数 */
    --hover-scale: calc(var(--base-scale, 1) * 1.05) !important;
    transform: 
      translateZ(var(--hover-translateZ, 20px)) 
      rotateY(var(--hover-rotateY, 0deg)) 
      translateX(var(--hover-translateX, 0px)) 
      scale(var(--hover-scale, 1.05)) !important;
    /* 移动端阴影稍弱 - 深色模式适配 */
    box-shadow: 
      0 5px 25px rgba(0, 0, 0, 0.4),  /* 浅色模式阴影 */
      0 0 15px rgba(255, 255, 255, 0.08);  /* 深色模式白色光晕 */
  }
  
  /* 移动端边缘效果调整 */
  .compact-card::before {
    opacity: 0.5;  /* 移动端稍微减弱边缘效果 */
    background: linear-gradient(
      45deg,
      rgba(255, 255, 255, 0.25) 0%,    /* 移动端适中的白色高光 */
      rgba(255, 255, 255, 0.08) 25%,   /* 渐变过渡 */
      rgba(0, 0, 0, 0.08) 50%,         /* 中间微暗 */
      rgba(255, 255, 255, 0.08) 75%,   /* 渐变过渡 */
      rgba(255, 255, 255, 0.25) 100%   /* 移动端适中的白色高光 */
    );
  }
  
  .compact-card:hover:not(.card-active)::before {
    opacity: 0.7;  /* 移动端悬停时适中的边缘效果 */
    background: linear-gradient(
      45deg,
      rgba(255, 255, 255, 0.4) 0%,     /* 移动端悬停时的白色高光 */
      rgba(255, 255, 255, 0.15) 25%,   /* 渐变过渡 */
      rgba(0, 0, 0, 0.05) 50%,         /* 中间微暗 */
      rgba(255, 255, 255, 0.15) 75%,   /* 渐变过渡 */
      rgba(255, 255, 255, 0.4) 100%    /* 移动端悬停时的白色高光 */
    );
  }
  
  .compact-card.card-active::before {
    opacity: 0.8;  /* 移动端激活状态适中的边缘效果 */
    background: linear-gradient(
      45deg,
      rgba(64, 158, 255, 0.35) 0%,     /* 移动端激活状态蓝色高光 */
      rgba(255, 255, 255, 0.25) 25%,   /* 白色过渡 */
      rgba(64, 158, 255, 0.15) 50%,    /* 中间蓝色 */
      rgba(255, 255, 255, 0.25) 75%,   /* 白色过渡 */
      rgba(64, 158, 255, 0.35) 100%    /* 移动端激活状态蓝色高光 */
    );
  }
  
  /* 移动端内阴影效果调整 */
  .compact-card::after {
    box-shadow: 
      inset 0 1px 1px rgba(255, 255, 255, 0.3),    /* 移动端较弱的顶部内高光 */
      inset 0 -1px 1px rgba(0, 0, 0, 0.15),        /* 移动端较弱的底部内阴影 */
      inset 1px 0 1px rgba(255, 255, 255, 0.15),   /* 移动端较弱的左侧内高光 */
      inset -1px 0 1px rgba(0, 0, 0, 0.08);        /* 移动端较弱的右侧内阴影 */
  }
  
  /* 移动端激活状态的卡片 */
  .compact-card.card-active {
    box-shadow: 
      0 12px 25px rgba(0, 0, 0, 0.4),  /* 移动端激活状态阴影 */
      0 0 15px rgba(255, 255, 255, 0.08);
  }
  
  /* 移动端激活状态悬停效果 */
  .compact-card.card-active:hover {
    box-shadow: 
      0 15px 30px rgba(0, 0, 0, 0.5),  /* 稍强的阴影 */
      0 0 18px rgba(255, 255, 255, 0.1);
  }
}

/* 大屏幕优化 (1920px以上) */
/* 设计思路：在大屏幕上保持合理尺寸，避免过大 */
@media (min-width: 1920px) {
  .single-row-container {
    margin: 0 0 50px 0;  /* 大屏幕下边距增加 */
    min-height: clamp(150px, 18vh, 260px);  /* 大屏幕高度调整 */
  }
  
  .compact-card {
    /* 大屏幕响应式尺寸：基于视口的合理比例 */
    width: clamp(120px, 6vw, 180px);   /* 宽度范围调整 */
    height: clamp(150px, 10vh, 220px); /* 高度基于视口高度 */
  }
  
  .overlay-text {
    font-size: clamp(12px, 1vw, 18px);  /* 大屏幕字体调整 */
  }
}

/* 超小屏幕优化 (480px以下) */
/* 设计思路：在极小屏幕上进一步缩小，确保多个图片能显示 */
@media (max-width: 480px) {
  .single-row-container {
    margin: 0 0 20px 0;  /* 超小屏幕下边距 */
    min-height: clamp(80px, 10vh, 120px);  /* 超小屏幕高度 */
  }
  
  .compact-card {
    /* 超小屏幕响应式尺寸：确保多个卡片可见 */
    width: clamp(50px, 18vw, 90px);    /* 宽度范围调整 */
    height: clamp(70px, 15vh, 120px);  /* 高度基于视口高度 */
    /* margin: 0 -4px; 超小屏幕也使用动态边距 */
  }
  
  .overlay-text {
    font-size: clamp(7px, 3vw, 12px);  /* 字体调整 */
    bottom: 10%;  /* 位置调整 */
    max-width: 95%;  /* 超小屏幕文字宽度 */
    
    /* 超小屏幕文字描边效果 - 仅保留描边，确保极小字体的清晰度 */
    text-shadow: 
      1px 1px 0 rgba(0, 0, 0, 0.625),          /* 右下描边 */
      -1px -1px 0 rgba(0, 0, 0, 0.625),        /* 左上描边 */
      1px -1px 0 rgba(0, 0, 0, 0.625),         /* 右上描边 */
      -1px 1px 0 rgba(0, 0, 0, 0.625);         /* 左下描边 - 四方向完整描边 */
    
    /* 超小屏幕背景增强 */
    backdrop-filter: blur(3px);             /* 最强的背景模糊 */
    
    /* 超小屏幕字体渲染优化 */
    font-weight: 900;                       /* 最粗字体确保可见性 */
  }
  
  /* 超小屏幕边缘效果进一步减弱 */
  .compact-card::before {
    opacity: 0.4;  /* 超小屏幕更弱的边缘效果 */
  }
  
  .compact-card:hover:not(.card-active)::before {
    opacity: 0.6;  /* 超小屏幕悬停时适度的边缘效果 */
  }
  
  .compact-card.card-active::before {
    opacity: 0.7;  /* 超小屏幕激活状态适度的边缘效果 */
  }
}

/* 滚动条样式优化（如果需要滚动） */
.single-row-container::-webkit-scrollbar {
  height: 4px;  /* 滚动条高度 */
}

.single-row-container::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);  /* 滚动条轨道背景 */
  border-radius: 3px;
}

.single-row-container::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.3);  /* 滚动条滑块背景 */
  border-radius: 3px;
}

.single-row-container::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.5);  /* 悬停时滚动条滑块背景 */
}

/* 确保滚动条在需要时显示 */
.single-row-container {
  scrollbar-width: thin;  /* Firefox滚动条 */
  scrollbar-color: rgba(0, 0, 0, 0.3) rgba(0, 0, 0, 0.1);
}

/* 深色模式下的悬停阴影优化 */
@media (prefers-color-scheme: dark) {
  .compact-card:hover:not(.card-active) {
    /* 深色模式下使用更亮的阴影和边缘光效 */
    box-shadow: 
      0 20px 40px rgba(0, 0, 0, 0.8),  /* 更深的黑色阴影 */
      0 0 20px rgba(255, 255, 255, 0.15),  /* 白色光晕效果 */
      inset 0 1px 0 rgba(255, 255, 255, 0.1);  /* 内部高光 */
  }
  
  /* 深色模式下激活状态的阴影 */
  .compact-card.card-active {
    box-shadow: 
      0 20px 40px rgba(0, 0, 0, 0.8),  /* 更深的黑色阴影 */
      0 0 20px rgba(255, 255, 255, 0.15),  /* 白色光晕效果 */
      inset 0 1px 0 rgba(255, 255, 255, 0.1);  /* 内部高光 */
  }
  
  /* 深色模式下激活状态悬停效果 */
  .compact-card.card-active:hover {
    box-shadow: 
      0 25px 50px rgba(0, 0, 0, 0.9),  /* 更强的黑色阴影 */
      0 0 25px rgba(255, 255, 255, 0.2),  /* 更强的白色光晕 */
      inset 0 1px 0 rgba(255, 255, 255, 0.15);  /* 更强的内部高光 */
  }
  
  /* 深色模式下的文字渲染优化 */
  .overlay-text {
    /* 深色模式下的文字描边效果 - 仅保留描边 */
    text-shadow: 
      1px 1px 0 rgba(0, 0, 0, 0.625),          /* 右下黑色描边 */
      -1px -1px 0 rgba(0, 0, 0, 0.625),        /* 左上黑色描边 */
      1px -1px 0 rgba(0, 0, 0, 0.625),         /* 右上黑色描边 */
      -1px 1px 0 rgba(0, 0, 0, 0.625);         /* 左下黑色描边 - 四方向完整描边 */
    
    /* 深色模式下的背景增强 */
    /* 深色模式下的背景增强 backdrop-filter: blur(2px) brightness(0.8);  /* 背景模糊并稍微变暗 */
    
    /* 深色模式下的字体增强 */
    font-weight: 800;                      /* 稍微加粗字体 */
    letter-spacing: 0.5px;                 /* 增加字符间距提高可读性 */
  }
  
  /* 深色模式下的边缘效果调整 */
  .compact-card::before {
    background: linear-gradient(
      45deg,
      rgba(255, 255, 255, 0.2) 0%,     /* 深色模式下较弱的白色高光 */
      rgba(255, 255, 255, 0.05) 25%,   /* 渐变过渡 */
      rgba(0, 0, 0, 0.2) 50%,          /* 中间较暗 */
      rgba(255, 255, 255, 0.05) 75%,   /* 渐变过渡 */
      rgba(255, 255, 255, 0.2) 100%    /* 深色模式下较弱的白色高光 */
    );
    opacity: 0.8;  /* 深色模式下增强边缘效果 */
  }
  
  .compact-card:hover:not(.card-active)::before {
    background: linear-gradient(
      45deg,
      rgba(255, 255, 255, 0.3) 0%,     /* 深色模式悬停时的白色高光 */
      rgba(255, 255, 255, 0.1) 25%,    /* 渐变过渡 */
      rgba(0, 0, 0, 0.1) 50%,          /* 中间微暗 */
      rgba(255, 255, 255, 0.1) 75%,    /* 渐变过渡 */
      rgba(255, 255, 255, 0.3) 100%    /* 深色模式悬停时的白色高光 */
    );
    opacity: 1;  /* 深色模式悬停时最强边缘效果 */
  }
  
  .compact-card.card-active::before {
    background: linear-gradient(
      45deg,
      rgba(64, 158, 255, 0.5) 0%,      /* 深色模式激活状态更强的蓝色高光 */
      rgba(255, 255, 255, 0.2) 25%,    /* 白色过渡 */
      rgba(64, 158, 255, 0.3) 50%,     /* 中间蓝色 */
      rgba(255, 255, 255, 0.2) 75%,    /* 白色过渡 */
      rgba(64, 158, 255, 0.5) 100%     /* 深色模式激活状态更强的蓝色高光 */
    );
    opacity: 1;  /* 深色模式激活时最强边缘效果 */
  }
}
</style>