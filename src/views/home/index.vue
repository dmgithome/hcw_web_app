<template>
  <!-- 首页屏幕方向响应式设计说明：
       本页面现已支持横屏/竖屏自动适配，采用以下技术实现：
       1. JavaScript动态检测：使用window.innerWidth和window.innerHeight判断屏幕方向
       2. 响应式样式计算：通过computed属性为不同方向提供不同的卡片尺寸
       3. CSS媒体查询：使用@media (orientation: portrait/landscape)优化布局
       4. 视窗单位适配：横屏和竖屏模式下使用不同的vw/vh比例

       横屏模式（如1920x1080）：
       - 低值柜：入库出库卡片 w-[18vw] h-[23vh]，预警卡片 w-[16vw] h-[23vh]
       - 高值柜：小卡片 w-[13vw] h-[33vh]，中卡片 w-[15vw] h-[39vh]，预警 w-[42vw] h-[11vh]

       竖屏模式（如1080x1920）：
       - 低值柜：入库出库卡片 w-[35vw] h-[18vh]，预警卡片 w-[30vw] h-[18vh]
       - 高值柜：小卡片 w-[25vw] h-[20vh]，中卡片 w-[30vw] h-[25vh]，预警 w-[80vw] h-[8vh]

       这样确保了在屏幕旋转时，界面能够自动重新布局并保持最佳的用户体验。 -->
  <!-- 背景色从主题中获取theme -->
  <n-layout
    class="h-screen"
    style="
      opacity: 1;
      background: linear-gradient(135deg, #02122a 0%, #031939 100%);
      display: flex;
      flex-direction: column;
    "
  >
    <!-- Header -->
    <Header ref="headerRef" class="header" />
    <!-- <Header @toggleLayout="(val) => showLowValueLayout = val" :showToggleButton="false"/> -->

    <!-- Content Area -->
    <div
      class="flex-1 p-4 min-h-[calc(100vh-4rem)]"
      style="background: linear-gradient(135deg, #02122a 0%, #031939 100%)"
    >
      <div v-if="currentScene === 'lowValueCabinet'">
        <!-- 低值柜首页布局 -->
        <div style="margin-top: 7vh; height: 60vh">
          <!-- 第一行卡片 -->
          <div class="card-row flex-wrap gap-12 justify-center items-center">
            <!-- 卡片1 -->
            <n-card
              v-for="(item, index) in functions.slice(0, 1)"
              :key="index"
              class="w-[16vw] h-[25vh]"
              style="background: rgba(0, 150, 0, 0.5); border: none; box-shadow: none"
            >
              <div class="text-center text-white flex flex-col justify-center items-center h-full">
                <p style="font-size: 24px; text-align: left; width: 100%">
                  今日入库：{{ homeData?.todayInbound?.consumableTypeCount || 0 }}种耗材
                </p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  耗材:{{ homeData?.todayInbound?.consumableTypeCount || 0 }}种
                </p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  总计:{{ homeData?.todayInbound?.totalNum || 0 }}个
                </p>
                <!-- <p style="font-size: 20px; text-align: left; width: 100%">
                  金额:{{ homeData?.todayInbound?.price || 0 }}
                </p> -->
              </div>
            </n-card>

            <!-- 卡片2 -->
            <n-card
              v-for="(item, index) in functions.slice(1, 2)"
              :key="index + 1"
              class="w-[16vw] h-[25vh]"
              style="background: rgba(0, 150, 0, 0.5); border: none; box-shadow: none"
            >
              <div class="text-center text-white flex flex-col justify-center items-center h-full">
                <p style="font-size: 24px; text-align: left; width: 100%">
                  今日取用：{{ homeData?.todayOutbound?.consumableTypeCount || 0 }}种耗材
                </p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  耗材:{{ homeData?.todayOutbound?.consumableTypeCount || 0 }}种
                </p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  总计:{{ homeData?.todayOutbound?.totalNum || 0 }}个
                </p>
                <!-- <p style="font-size: 20px; text-align: left; width: 100%">
                  金额:{{ homeData?.todayOutbound?.price || 0 }}
                </p> -->
              </div>
            </n-card>

            <!-- 卡片3 -->
            <n-card
              v-for="(item, index) in functions.slice(2, 3)"
              :key="index + 3"
              class="w-[16vw] h-[25vh]"
              style="background: GoldenRod; border: none; box-shadow: none"
            >
              <div class="text-center text-white flex flex-col justify-center items-center h-full">
                <p style="font-size: 24px; text-align: left; width: 100%">库存预警</p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  耗材:{{ homeData?.inventoryAlert?.consumableTypeCount || 0 }}种
                </p>
              </div>
            </n-card>

            <!-- 卡片4 -->
            <n-card
              v-for="(item, index) in functions.slice(3, 4)"
              :key="index + 4"
              class="w-[16vw] h-[25vh]"
              style="background: GoldenRod; border: none; box-shadow: none"
            >
              <div class="text-center text-white flex flex-col justify-center items-center h-full">
                <p style="font-size: 24px; text-align: left; width: 100%">近效期提醒：</p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  耗材:{{ homeData?.nearExpiryAlert?.consumableTypeCount || 0 }}种
                </p>
                <p style="font-size: 20px; text-align: left; width: 100%">
                  总计:{{ homeData?.nearExpiryAlert?.totalNum || 0 }}个
                </p>
              </div>
            </n-card>
          </div>

          <!-- 第二行卡片 -->
          <!-- 第二行卡片 - 耗材展示 -->
          <div class="overflow-x-auto pb-4 scrollbar-custom" style="width: 74vw; margin: 0 auto">
            <div class="flex gap-16 min-w-max">
              <n-card
                v-for="(item, index) in homeData?.items"
                :key="index"
                class="w-[16vw] h-[25vh] flex-shrink-0"
                style="background: white; border: none; box-shadow: none; position: relative; overflow: hidden"
              >
                <div>
                  <img
                    :src="item.picture"
                    alt="耗材图片"
                    style="width: 100%; height: 17vh; object-fit: cover; object-position: center 30%"
                  />
                </div>
                <div
                  style="
                    width: 100%;
                    height: 6.3vh;
                    background-color: DodgerBlue;
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                  "
                >
                  <span style="color: white; font-weight: bold; font-size: 20px; text-align: center">
                    {{ item.name }} {{ item.number }}{{ item.unit }}
                  </span>
                </div>
              </n-card>
            </div>
          </div>

          <!-- 底部菜单栏 -->
          <div v-if="headerRef?.isLoggedIn" class="bottom-menu">
            <template v-for="(func, index) in functions" :key="index">
              <button
                v-if="
                  func.meta.permissions.includes(currentUserRole) &&
                  !(
                    currentScene === 'lowValueCabinet' &&
                    ['operation_mode', 'take_return_page', 'inventory_count'].includes(func.name)
                  ) &&
                  !(func.name === 'open' && !systemStore.systemSettings?.homepageOpenButton)
                "
                class="menu-btn"
                @click="handleFunctionClick(func)"
              >
                {{ func.meta.title }}
              </button>
            </template>
          </div>
        </div>
      </div>

      <template v-else-if="currentScene === 'highValueCabinet'" id="high-value-cabinet">
        <div :class="{ 'doctor-nurse': isDoctorNurse }">
          <!-- 第一行：三个功能卡片 -->
          <div
            id="high-value-cabinet-content1"
            class="flex flex-wrap justify-center"
            :style="{ marginTop: isDoctorNurse ? '4rem' : '-6rem', marginBottom: '1vh' }"
          >
            <n-card
              v-if="isCardVisible(0)"
              hoverable
              class="small justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[0])"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <!-- 背景图片，填充整个卡片区域 -->
                  <img
                    src="/highvalue/inventory(x1).png"
                    alt="库存查询"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />

                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[0].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
            <!-- 记录查询卡片 -->
            <!-- w-[15vw]: 宽度为视窗宽度的15%，比库存查询卡片稍宽 -->
            <!-- h-[39vh]: 高度为视窗高度的39%，比库存查询卡片稍高 -->
            <n-card
              v-if="isCardVisible(1)"
              hoverable
              class="medium justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[1])"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/record(x1).png"
                    alt="记录查询"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 文字定位方式与库存查询卡片相同 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[1].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
            <!-- 科室申领卡片 -->
            <!-- w-[13vw] h-[33vh]: 尺寸与库存查询卡片相同 -->
            <n-card
              v-if="isCardVisible(2)"
              hoverable
              class="small justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[2])"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/apply(x1).png"
                    alt="科室申领"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 使用相对定位来固定文字位置，相对于卡片容器 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[2].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
          </div>

          <!-- 第二行：预警卡片（横跨整行） -->
          <!-- 行间距说明：现在使用显式的margin-bottom控制与下一行的间距 -->
          <!-- margin-bottom: 1vh: 与第三行之间的间距为视窗高度的1% -->
          <!-- 这样可以确保在不同屏幕尺寸下保持一致的视觉比例 -->
          <!-- gap-4: 固定间距4个单位（1rem） -->
          <div
            id="high-value-cabinet-content2"
            class="flex flex-wrap justify-center"
            :style="{ marginTop: isDoctorNurse ? '2rem' : '0' }"
          >
            <!-- 预警卡片 -->
            <!-- w-[42vw]: 宽度为视窗宽度的42%，横跨较大区域 -->
            <!-- h-[11vh]: 高度为视窗高度的11%，相对较矮的横条形状 -->
            <n-card
              v-if="isCardVisible(3)"
              hoverable
              class="alert justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[3])"
            >
              <template #cover>
                <!-- height: 9vh: 强制设置高度为视窗高度的9% -->
                <div class="p-4 text-center" style="position: relative; height: 9vh">
                  <!-- 背景图片使用绝对定位填充整个容器 -->
                  <img
                    src="/highvalue/alert(x1).png"
                    alt="预警"
                    style="width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0"
                  />
                  <!-- 图标元素，绝对定位在卡片中央偏上位置 -->
                  <!-- top: 30%: 距离顶部30%的位置 -->
                  <!-- transform: translate(-50%, -50%): 完全居中对齐 -->
                  <!-- clamp(1.5rem, 3vw, 2.5rem): 响应式字体大小，最小1.5rem，理想3vw，最大2.5rem -->
                  <n-icon
                    :component="functions[3].meta.icon"
                    class="text-3xl text-white"
                    style="
                      position: absolute;
                      top: 30%;
                      left: 50%;
                      transform: translate(-50%, -50%);
                      z-index: 1;
                      font-size: clamp(1.5rem, 3vw, 2.5rem);
                    "
                  />
                  <!-- 新增预警数量显示 -->
                  <!-- v-if="alertData?.totalAlerts > 0"  -->
                  <div
                    v-show="totalAlerts > 0"
                    style="
                      position: absolute;
                      top: 12%;
                      left: 54%;
                      color: #d00000;
                      border: 3px solid #d00000;
                      padding: 0.4rem 0.4rem;
                      border-radius: 50%;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      font-size: 1vw;
                      font-weight: bold;
                      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                      z-index: 2;
                    "
                  >
                    {{ totalAlerts }}
                  </div>
                  <!-- 标题文字位于图标下方 -->
                  <!-- top: 50%: 距离顶部50%的位置，在图标下方 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 50%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 1;
                    "
                  >
                    {{ functions[3].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
          </div>

          <!-- 第三行：三个功能卡片的水平布局 -->
          <!-- 行间距说明：此div与第二行div之间的垂直间距控制方式相同 -->
          <!-- 依靠浏览器默认的块级元素间距，没有额外的margin或padding设置 -->
          <!-- 布局方式与第一行相同 -->
          <div id="high-value-cabinet-content3" class="">
            <!-- 入库退库卡片 -->
            <!-- 尺寸与第一行的库存查询、科室申领卡片相同 -->
            <n-card
              v-if="isCardVisible(4)"
              hoverable
              class="small justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[4])"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/management(x1).png"
                    alt="入库退库"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 使用相对定位来固定文字位置，相对于卡片容器 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[4].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
            <!-- 系统管理 -->
            <n-card
              v-if="isCardVisible(5)"
              hoverable
              class="medium justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[5])"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/system(x1).png"
                    alt="系统管理"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 使用相对定位来固定文字位置，相对于卡片容器 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[5].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
            <!-- 货柜设置 -->
            <n-card
              v-if="isCardVisible(6)"
              hoverable
              class="small justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[6])"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/cabinet(x1).png"
                    alt="货柜设置"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 使用相对定位来固定文字位置，相对于卡片容器 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[6].meta.title }}
                  </h3>
                </div>
              </template>
            </n-card>
          </div>

          <!-- 医生护士可见的：手术耗材取用和手术耗材归还 -->
          <div
            v-if="authStore.userInfo?.userRole === '医生/护士'"
            id="high-value-cabinet-content4"
            class=""
            style="margin-top: -3vh"
          >
            <!-- 手术耗材取用 -->
            <n-card
              v-if="isCardVisible(9)"
              hoverable
              class="medium justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[8]?.children?.[0] ?? {})"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/management(x1).png"
                    alt="手术耗材取用"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 使用相对定位来固定文字位置，相对于卡片容器 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[8]?.children?.[0]?.meta?.title }}
                  </h3>
                </div>
              </template>
            </n-card>
            <!-- 手术耗材归还 -->
            <n-card
              v-if="isCardVisible(9)"
              hoverable
              class="medium justify-center"
              style="background: transparent; border: none; box-shadow: none; position: relative"
              @click="handleFunctionClick(functions[8]?.children?.[1] ?? {})"
            >
              <template #cover>
                <div class="p-4 text-center" style="position: relative; height: 100%">
                  <img
                    src="/highvalue/system(x1).png"
                    alt="手术耗材归还"
                    style="width: 100%; height: 100%; object-fit: cover"
                  />
                  <!-- 使用相对定位来固定文字位置，相对于卡片容器 -->
                  <h3
                    class="text-center text-lg font-medium text-white font-bold"
                    style="
                      position: absolute;
                      top: 20%;
                      left: 50%;
                      transform: translateX(-50%);
                      margin: 0;
                      width: 100%;
                      z-index: 10;
                    "
                  >
                    {{ functions[8]?.children?.[1]?.meta?.title }}
                  </h3>
                </div>
              </template>
            </n-card>
          </div>

          <!-- 开门模块：固定定位在页面右下角 -->
          <!-- fixed: 固定定位，相对于浏览器视窗定位 -->
          <!-- bottom-8: 距离底部8个单位（2rem） -->
          <!-- right-8: 距离右侧8个单位（2rem） -->
          <!-- z-10: 层级为10，确保在其他元素上方 -->
          <div
            v-if="systemStore.systemSettings?.homepageOpenButton"
            id="high-value-cabinet-door"
            class="fixed bottom-8 right-8 z-10"
            style="bottom: 3vh"
          >
            <!-- 开门按钮容器 -->
            <div class="flex flex-col gap-2">
              <!-- 开关门状态模拟按钮 - 移到上方，变小 -->
              <n-card
                v-if="isCardVisible(8) && isSimulateDoorButtonVisible"
                hoverable
                class="simulate-door-small"
                style="background: rgba(255, 165, 0, 0.8); border: none; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2)"
                @click="handleSimulateDoorStatus"
              >
                <template #cover>
                  <div class="p-1 text-center flex flex-col justify-center items-center h-full">
                    <div class="text-white font-bold text-xs">模拟开关门</div>
                  </div>
                </template>
              </n-card>

              <!-- 原开门按钮 -->
              <!-- w-[12vw] h-[12vw]: 正方形卡片，宽高都为视窗宽度的12% -->
              <n-card
                v-if="isCardVisible(7)"
                hoverable
                class="door"
                style="background: transparent; border: none; box-shadow: none"
                @click="handleFunctionClick(functions[7])"
              >
                <template #cover>
                  <div class="p-4 text-center">
                    <!-- 开门按钮图片，填充整个卡片 -->
                    <img src="/highvalue/door.png" alt="开门" style="width: 100%; height: 100%; object-fit: cover" decoding="async" />
                  </div>
                </template>
              </n-card>
            </div>
          </div>
        </div>
      </template>

      <!-- 耗材屋首页 -->
      <template v-else-if="currentScene === 'consumableHouse'">
        <div class="flex-1 p-4">
          <!-- 顶部功能模块卡片 -->
          <div
            id="contentDiv"
            style="
              margin-top: 4vh;
              height: 100%;
              width: 80%;
              display: flex;
              flex-wrap: wrap;
              justify-content: center;
              row-gap: 40px;
              column-gap: 30px;
              margin-left: auto;
              margin-right: auto;
            "
          >
            <template v-for="(func, index) in functions" :key="index">
              <div
                v-if="
                  isCardVisible(index) &&
                  !(currentScene === 'consumableHouse' && func.name === 'open') &&
                  !(
                    func.name === 'operation_mode' && systemStore.systemSettings?.takeReturnPage !== 'surgerytakeReturn'
                  ) &&
                  !(func.name === 'inventory_count' && systemStore.systemSettings?.fullInventoryMode !== 'Reader') &&
                  !(
                    func.name === 'take_return_page' &&
                    systemStore.systemSettings?.takeReturnPage !== 'ReadertakeReturn'
                  )
                "
                class="menu-btn"
                :class="{ 'cursor-not-allowed': !headerRef?.isLoggedIn }"
                style="flex: 0 0 calc(25% - 15px); box-sizing: border-box; height: 130px"
                @click="handleFunctionClick(func)"
              >
                {{ func.meta.title }}
              </div>
            </template>
          </div>

          <!-- 开门按钮-->
          <div
            v-if="systemStore.systemSettings?.homepageOpenButton"
            id="high-value-cabinet-door"
            class="fixed bottom-8 right-8 z-10"
            style="bottom: 3vh"
          >
            <!-- 开门按钮容器 -->
            <div class="flex flex-col gap-2">
              <!-- 开关门状态模拟按钮 - 移到上方，变小 -->
              <n-card
                v-if="isCardVisible(8) && isSimulateDoorButtonVisible"
                hoverable
                class="simulate-door-small"
                style="background: rgba(255, 165, 0, 0.8); border: none; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2)"
                @click="handleSimulateDoorStatus"
              >
                <template #cover>
                  <div class="p-1 text-center flex flex-col justify-center items-center h-full">
                    <div class="text-white font-bold text-xs">模拟</div>
                    <div class="text-white font-bold text-xs">开关门</div>
                  </div>
                </template>
              </n-card>

              <!-- 原开门按钮 -->
              <!-- w-[12vw] h-[12vw]: 正方形卡片，宽高都为视窗宽度的12% -->
              <n-card
                v-if="isCardVisible(7)"
                hoverable
                class="door"
                style="background: transparent; border: none; box-shadow: none"
                @click="handleFunctionClick(functions[7])"
              >
                <template #cover>
                  <div class="p-4 text-center">
                    <!-- 开门按钮图片，填充整个卡片 -->
                    <img src="/highvalue/door.png" alt="开门" style="width: 100%; height: 100%; object-fit: cover" decoding="async" />
                  </div>
                </template>
              </n-card>
            </div>
          </div>
        </div>
      </template>

      <!-- Function Drawer -->
      <n-drawer
        v-model:show="showDrawer"
        style="width: 100%"
        placement="right"
        class="rounded-l-lg"
        :auto-focus="false"
        :style="{
          backgroundImage: 'white', //'url(/highvalue/login-background.png)'
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          justifyContent: 'center' // 新增此行实现垂直居中
        }"
      >
        <n-drawer-content :title="activeFunction?.meta.title">
          <template #header>
            <div style="display: flex; height: 45px">
              <img
                src="/highvalue/returnhome.png"
                style="width: 58px; height: 58px; margin-right: 24px; margin-top: 1px; cursor: pointer"
                decoding="async"
                @click="backHome"
              />
              <!-- 子菜单 -->
              <n-tabs
                v-if="subMenus.length && activeFunction?.name !== 'record'"
                v-model:value="activeTab"
                type="line"
                :default-focused="false"
                @update:value="handleUpdateValue"
              >
                <n-tab v-for="menu in subMenus" :key="menu.name" :name="menu.name">
                  {{ menu.meta.title }}
                </n-tab>
              </n-tabs>
            </div>
          </template>

          <!-- 显示对应组件的内容 -->
          <div v-if="hasSubComponents">
            <template v-if="activeFunction?.name !== 'record'">
              <keep-alive>
                <component
                  :is="activeComponent"
                  :selected-material="selectedMaterial"
                  @apply-stock="handleMaterialSelect"
                  @clear-stock="clearSelectedMaterial"
                />
              </keep-alive>
            </template>

            <!-- 记录查询页面 -->
            <div v-else>
              <!-- 移除slot覆盖，使用RecordQuery组件的默认样式 -->
              <RecordQuery
                ref="recordQueryRef"
                :images="recordImages"
                :titles="subMenus.map(m => m?.meta.title || '')"
                @item-click="handleRecordClick"
              />
              <keep-alive>
                <component
                  :is="activeComponent"
                  :selected-material="selectedMaterial"
                  @clear-stock="clearSelectedMaterial"
                  @apply-stock="handleMaterialSelect"
                />
              </keep-alive>
            </div>
          </div>

          <div v-else>
            <keep-alive>
              <component
                :is="activeTab"
                :selected-material="selectedMaterial"
                @apply-stock="handleMaterialSelect"
                @clear-stock="clearSelectedMaterial"
              />
            </keep-alive>
          </div>
        </n-drawer-content>
      </n-drawer>
    </div>
    <InventoryDialog :visible="showInventory" @update:visible="val => (showInventory = val)" />
    <LoadingDialog
      :visible="loadingVisible"
      :rfid-count="currentRFIDCount"
      @update:visible="val => (loadingVisible = val)"
    />
    <ScanDialog v-model:visible="inventoryStore.showScanDialog" />
    <TakeConfirm />
    <HightRfidReturnTipDialog />
  </n-layout>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick, onUnmounted } from 'vue';
import { debounce } from 'lodash-es';

// 屏幕方向检测
const isLandscape = ref(window.innerWidth > window.innerHeight);

// 监听屏幕方向变化（加防抖，避免频繁重排）
const handleOrientationChange = debounce(() => {
  isLandscape.value = window.innerWidth > window.innerHeight;
}, 150);

// 模拟按钮显示状态（从localStorage读取）
const isSimulateDoorButtonVisible = ref(JSON.parse(localStorage.getItem('homepageSimulateDoorButton') || 'false'));

// 监听localStorage变化，实时更新显示状态
const handleStorageChange = (e: StorageEvent) => {
  if (e.key === 'homepageSimulateDoorButton') {
    isSimulateDoorButtonVisible.value = JSON.parse(e.newValue || 'false');
  }
};

// 响应式卡片样式计算
const getCardClasses = (landscapeClass: string, portraitClass: string) => {
  return isLandscape.value ? landscapeClass : portraitClass;
};

// 高值柜卡片样式
const highValueCardStyles = computed(() => ({
  // 库存查询、科室申领、货柜设置卡片
  small: isLandscape.value ? 'w-[13vw] h-[33vh]' : 'w-[25vw] h-[20vh]',
  // 记录查询、系统管理卡片
  medium: isLandscape.value ? 'w-[15vw] h-[39vh]' : 'w-[30vw] h-[25vh]',
  // 预警卡片
  alert: isLandscape.value ? 'w-[42vw] h-[11vh]' : 'w-[80vw] h-[8vh]',
  // 开门按钮
  door: isLandscape.value ? 'w-[12vw] h-[12vw]' : 'w-[20vw] h-[20vw]'
}));

// 低值柜卡片样式
const lowValueCardStyles = computed(() => ({
  // 入库出库卡片
  large: isLandscape.value ? 'w-[18vw] h-[23vh]' : 'w-[35vw] h-[18vh]',
  // 预警卡片
  small: isLandscape.value ? 'w-[16vw] h-[23vh]' : 'w-[30vw] h-[18vh]',
  // 耗材展示卡片
  item: isLandscape.value ? 'w-[16vw] h-[24vh]' : 'w-[30vw] h-[20vh]'
}));

import { useRouter } from 'vue-router';
import { NIcon, NTab, NTabs, useMessage } from 'naive-ui';
import {
  AlertFilled,
  FileSearchOutlined,
  ShoppingOutlined,
  PieChartOutlined,
  AppstoreOutlined,
  SettingFilled,
  SafetyCertificateFilled,
  UnlockFilled
} from '@vicons/antd';
import { ArrowUndoSharp } from '@vicons/ionicons5';
import dayjs from 'dayjs';
import { ManagementTakeOrReturn } from '@/typings/stock.d';
import { inventoryApiByIP, consumeOrReturnConsumablesApi, nfcLogin } from '@/service/api';
// import { useThemeStore } from '@/store';
import { openDoor } from '@/service/api/door';
import { initInventoryHandlers } from '@/mqtt';
import RecordQuery from '@/components/common/record-query.vue';
import { fetchlvCabinetHomeInfoAPI } from '@/service/api/lvcabinethome';
import { fetchAlertNumber } from '@/service/api/warning';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore, useInventoryStore } from '~/src/store';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import ScanDialog from './component/scanDialog.vue';
import TakeConfirm from './takeConfirm/index.vue';
import LoadingDialog from './component/loadingDialog.vue'; // 新增导入
import Header from './component/Header.vue';
import InventoryDialog from './component/inventoryDialog.vue';
import { functions } from './homeConfig';
import HightRfidReturnTipDialog from './component/hightRfidReturnTipDialog.vue';

// 订阅mqtt 消息
const mqttStore = useMqttStore();
const systemStore = useSystemStore();
const authStore = useAuthStore();
const message = useMessage();
// 获取当前应用场景
const currentScene = computed(() => systemStore.systemSettings?.systemApplicationScene || '');
// 监听当前场景变化
watch(currentScene, newScene => {
  // 场景变化时重新启动统一定时器
  if (newScene === 'lowValueCabinet' || newScene === 'highValueCabinet') {
    if (!showDrawer.value) {
      startUnifiedTimer();
    }
  } else {
    stopUnifiedTimer();
  }
});

// 统一定时器变量
let unifiedTimer: NodeJS.Timeout | null = null;
// 当前接口请求的AbortController
let currentAbortController: AbortController | null = null;

onMounted(async () => {
  console.log('🚀 首页组件挂载开始');

  recordImages.value = [
    new URL('@/assets/record/take.png', import.meta.url).href,
    new URL('@/assets/record/return.png', import.meta.url).href,
    new URL('@/assets/record/put.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/apply.png', import.meta.url).href,
    new URL('@/assets/record/trace.png', import.meta.url).href
  ];

  await systemStore.initSystemSettings();
  document.title = systemStore.systemSettings?.systemName || '智能柜管理系统';

  // 获取货柜列表
  deviceStore.fetchDevices();

  systemStore.updateInventoryType('home');
  // 每秒仅执行业务轮询，避免在主页组件内更新时钟引起整页重渲染
  timer = setInterval(() => {
    inventoryStore.autoSubmitTakeOrResult();
  }, 1000);

  handleMqttMessage(); // 监听mqtt盘点消息

  // 启动统一定时器
  if (currentScene.value === 'lowValueCabinet' || currentScene.value === 'highValueCabinet') {
    console.log('🎯 准备启动统一定时器');
    startUnifiedTimer();
  }

  // 添加屏幕方向变化监听器
  window.addEventListener('resize', handleOrientationChange as any, { passive: true } as any);
  window.addEventListener('orientationchange', handleOrientationChange as any, { passive: true } as any);

  // 添加localStorage变化监听器
  window.addEventListener('storage', handleStorageChange);
  // 初始化屏幕方向
  handleOrientationChange();

  console.log('✅ 首页组件挂载完成');
});
const homeData = ref();
const totalAlerts = ref(0); // 预警模块数量

// 加载首页数据
const loadHomeData = async () => {
  if (!showDrawer.value) {
    try {
      const res = await fetchlvCabinetHomeInfoAPI();
      if (res.data) {
        homeData.value = res.data;
      }
    } catch (error) {
      console.error('获取低值柜首页数据失败:', error);
    }
  }
};

const headerRef = ref<InstanceType<typeof Header>>();
// 新增记录图片数组
const recordImages = ref<string[]>([]);

const testTimer: NodeJS.Timeout | null = null;
const inventoryStore = useInventoryStore();
const router = useRouter();
// 抽屉控制
const showDrawer = ref<boolean>(false);
const currentComponent = ref<{ name: string; meta: {} } | null>(null); // 当前激活的组件
const selectedMaterial = ref<any>(null);
const activeFunction = ref<any>(null);
const activeTab = ref<string>('');
const recordQueryRef = ref<InstanceType<typeof RecordQuery>>();
const deviceStore = useDeviceStore();

const subMenus = computed(() => {
  // activeFunction.value?.children || []
  // 如果是入库退库，需要计算显示那些菜单
  if (activeFunction.value?.name === 'management' && activeFunction.value.children.length > 0) {
    let subMenus = activeFunction.value?.children;
    // 需要根据业务设置中onShelfInboundMethod和onShelfOutboundMethod的值来决定显示哪些菜单
    // const inboundMethod = systemStore.businessSettings?.onShelfInboundMethod || 'all';
    // const outboundMethod = systemStore.businessSettings?.outboundMethod || 'all';
    const { onShelfInboundMethod, outboundMethod } = systemStore.businessSettings || {};
    const { fullInventoryMode } = systemStore.systemSettings || {};
    const { inventoryCountingMethod } = systemStore.systemSettings || {};
    const managementMap = {
      management_none: onShelfInboundMethod === 'noOrder' ? 'management_none' : '',
      management_single: onShelfInboundMethod === 'hasOrder' ? 'management_single' : '',
      management_hasOrderReturn: outboundMethod === 'hasOrder' ? 'management_hasOrderReturn' : '',
      management_return: outboundMethod === 'noOrder' ? 'management_return' : '',
      management_inventory: fullInventoryMode === 'RFID' ? 'management_inventory' : '',
      management_scanner_inventory: fullInventoryMode === 'scanner' ? 'management_scanner_inventory' : '',
      management_readerOrder: inventoryCountingMethod === 'RFIDReader' ? 'management_readerOrder' : '',
      management_readerOrderReturn: inventoryCountingMethod === 'RFIDReader' ? 'management_readerOrderReturn' : ''
    };

    subMenus =
      subMenus?.filter((menu: { name: string | number }) => {
        const flagName = managementMap[menu.name as keyof typeof managementMap];

        if (!flagName && flagName !== '') return true;

        return managementMap[
          flagName as unknown as
            | 'management_none'
            | 'management_single'
            | 'management_hasOrderReturn'
            | 'management_return'
            | 'management_inventory'
            | 'management_scanner_inventory'
            | 'management_readerOrder'
            | 'management_readerOrderReturn'
        ];
      }) || [];
    if (currentComponent.value) {
      if (
        [
          'management_none',
          'management_single',
          'management_hasOrderReturn',
          'management_return',
          'management_inventory',
          'management_scanner_inventory',
          'management_readerOrder',
          'management_readerOrderReturn'
        ].includes(currentComponent.value.name)
      ) {
        activeTab.value = currentComponent.value.name;
      } else {
        activeTab.value = subMenus[0]?.name || '';
      }
    } else {
      activeTab.value = subMenus[0]?.name || '';
    }
    return subMenus;
  } else if (activeFunction.value?.name === 'alert') {
    let subMenus = activeFunction.value?.children;
    const { isEnableExpiryWarning, isEnableOverprivilegeWarning, isEnableTakeUnreturnWarning, isEnableStockWarning } =
      systemStore.businessSettings || {};
    // 使用对象映射优化条件判断
    const alertFilterMap = {
      alert_take: 'isEnableTakeUnreturnWarning',
      alert_overtake: 'isEnableOverprivilegeWarning',
      alert_expiry: 'isEnableExpiryWarning',
      alert_inventory: 'isEnableStockWarning',
      alert_disabled:
        isEnableExpiryWarning || isEnableOverprivilegeWarning || isEnableTakeUnreturnWarning || isEnableStockWarning
          ? ''
          : 'alert_disabled'
    };

    subMenus =
      subMenus?.filter((menu: { name: string | number }) => {
        const flagName = alertFilterMap[menu.name as keyof typeof alertFilterMap];
        if (flagName === 'alert_disabled') return true;
        return systemStore.businessSettings?.[
          flagName as
            | 'isEnableTakeUnreturnWarning'
            | 'isEnableOverprivilegeWarning'
            | 'isEnableExpiryWarning'
            | 'isEnableStockWarning'
        ];
      }) || [];

    activeTab.value = subMenus[0]?.name || '';
    return subMenus;
  }
  activeTab.value =
    (activeFunction.value?.children && activeFunction.value?.children.length) > 0
      ? activeFunction.value?.children[0].name
      : activeFunction.value?.meta.component;
  return activeFunction.value?.children || [];
});

const hasSubComponents = computed(() => {
  return subMenus.value.length > 0;
});
const activeComponent = computed(() => {
  if (hasSubComponents.value) {
    const found = subMenus.value.find((m: { name: string }) => m.name === activeTab.value);
    return found ? found.meta.component : subMenus.value[0]?.meta.component;
  }
  return activeFunction.value?.meta.component;
});
// 实时时间显示
// 移除主页组件内的时钟响应式状态（时间显示在 Header 组件内独立维护）
let timer: NodeJS.Timer;
// 移除原有的lowValueTimer，使用统一定时器

// 统一的接口调用函数
const callApiByScene = async () => {
  console.log(`🔄 定时器触发，检查请求状态...`);

  // 如果上一次请求还在进行中，跳过本次调用
  if (currentAbortController) {
    console.log('⏭️ 上一次接口请求还未完成，跳过本次调用');
    return;
  }

  try {
    console.log(`🚀 开始新的接口调用，场景: ${currentScene.value}`);

    // 创建新的AbortController，设置10分钟超时
    currentAbortController = new AbortController();
    const timeoutId = setTimeout(
      () => {
        if (currentAbortController) {
          console.log('⏰ 接口请求超时，取消请求');
          currentAbortController.abort();
          currentAbortController = null;
        }
      },
      10 * 60 * 1000
    ); // 10分钟超时

    console.log(`📡 根据场景 ${currentScene.value} 调用对应接口`);

    let result;
    if (currentScene.value === 'lowValueCabinet') {
      result = await fetchlvCabinetHomeInfoAPI();
      // 更新低值柜首页数据
      if (result.data) {
        homeData.value = result.data;
      }
    } else if (currentScene.value === 'highValueCabinet') {
      // 获取业务设置参数
      const {
        isEnableExpiryWarning = false,
        isEnableOverprivilegeWarning = false,
        isEnableTakeUnreturnWarning = false,
        isEnableStockWarning = false
      } = systemStore.businessSettings || {};
      result = await fetchAlertNumber(
        isEnableExpiryWarning,
        isEnableOverprivilegeWarning,
        isEnableStockWarning,
        isEnableTakeUnreturnWarning
      );
      // 更新预警数量
      if (result.data) {
        totalAlerts.value =
          result.data?.expireNumber +
          result.data?.InventoryNumber +
          result.data?.overTakeNumber +
          result.data?.overTimeNumber;
      }
    }

    // 请求成功，清除超时定时器和AbortController
    clearTimeout(timeoutId);
    currentAbortController = null;
    console.log('✅ 接口调用成功完成，已清理请求状态');
  } catch (error: any) {
    // 清除超时定时器和AbortController
    currentAbortController = null;

    if (error.name === 'AbortError') {
      console.log('❌ 接口请求被取消（超时），已清理请求状态');
    } else {
      console.error('❌ 接口调用失败:', error, '已清理请求状态');
    }
  }
};

// 启动统一定时器
const startUnifiedTimer = () => {
  // 清除现有定时器
  stopUnifiedTimer();

  console.log('启动统一定时器，每10分钟调用一次接口');

  // 立即调用一次
  callApiByScene();

  // 设置10分钟定时器
  unifiedTimer = setInterval(
    () => {
      console.log('定时器触发，调用接口');
      callApiByScene();
    },
    10 * 60 * 1000
  ); // 10分钟
};

// 停止统一定时器
const stopUnifiedTimer = () => {
  if (unifiedTimer) {
    clearInterval(unifiedTimer);
    unifiedTimer = null;
    console.log('统一定时器已停止');
  }

  // 取消当前进行中的请求
  if (currentAbortController) {
    currentAbortController.abort();
    currentAbortController = null;
    console.log('当前接口请求已取消');
  }
};

// 控制盘库弹窗显示
const showInventory = computed({
  get: () => inventoryStore.showInventory,
  set: (val: boolean) => inventoryStore.setInventoryVisibility(val)
});
// 控制loading弹窗显示
const loadingVisible = computed({
  get: () => inventoryStore.loadingVisible,
  set: (val: boolean) => inventoryStore.setLoadingVisibility(val)
});
const currentRFIDCount = computed(() => inventoryStore.currentRFIDCount);
const currentUserRole = computed(() => authStore.userInfo.userRole.toLowerCase());
const currentUserId = computed(() => authStore.userInfo.userId);
const isDoctorNurse = computed(() => {
  // 增加调试输出
  console.log('Current user role:', authStore.userInfo?.userRole);
  const role = authStore.userInfo?.userRole.toLowerCase();
  // 确保roles是数组且包含正确角色值
  return role === '医生/护士';
});

watch(showDrawer, (newVal: any) => {
  if (newVal) {
    // 打开抽屉时停止统一定时器
    console.log('打开drawer，停止统一定时器');
    stopUnifiedTimer();
  } else {
    // 关闭抽屉时重新启动统一定时器
    console.log('关闭drawer，重新启动统一定时器');
    if (currentScene.value === 'lowValueCabinet' || currentScene.value === 'highValueCabinet') {
      startUnifiedTimer();
    }

    // 添加延迟确保组件完全卸载
    setTimeout(() => {
      handleMqttMessage();
    }, 100);
  }
});

// 监听showInventory变化
watch(showInventory, (newVal: boolean) => {
  if (newVal) {
    loadingVisible.value = false;
  }
});

watch(
  () => authStore.getIsSameUser,
  newVal => {
    if (newVal === false) {
      showDrawer.value = false;
      activeFunction.value = null;
    }
  }
);

watch(currentUserId, newVal => {
  if (
    newVal === '' &&
    systemStore.systemSettings &&
    systemStore.systemSettings.systemExitLoginDisplayPage === 'homepage'
  ) {
    showDrawer.value = false;
  }
});

// 原有的定时器函数已移除，使用统一定时器管理

function handleUpdateValue() {
  console.log('切换测试', currentComponent.value, activeTab.value);
  if (currentComponent.value) {
    console.log('有值', activeTab.value);
    currentComponent.value.name = activeTab.value;
  } else {
    console.log('无值', activeTab.value);
    currentComponent.value = { name: activeTab.value, meta: {} };
  }
}
const isCardVisible = (index: number) => {
  // 检查是否是退出登录后显示首页的场景
  const isExitToHomepage =
    !authStore.userInfo.userRole && systemStore.systemSettings?.systemExitLoginDisplayPage === 'homepage';

  // 如果是退出登录后显示首页的场景
  if (isExitToHomepage) {
    // 只显示记录查询、库存查询、申领和预警模块
    return [0, 1, 2, 3].includes(index);
  }

  if (!currentUserRole.value) return false;

  // 管理员和运维人员可见全部
  if (['admin', '管理员', '运维人员'].includes(currentUserRole.value)) return true;
  const cardPermissions = {
    0: true, // 库存查询
    1: true, // 记录查询
    2: true, // 科室申领
    3: true, // 预警

    4: ['库管员'].includes(currentUserRole.value), // 入库退库
    5: false, // 系统设置（默认隐藏）
    6: ['库管员'].includes(currentUserRole.value), // 货柜设置
    7: ['库管员', '医生/护士'].includes(currentUserRole.value), // 开门
    8: ['库管员', '医生/护士'].includes(currentUserRole.value), // 开门模拟盘点
    9: ['医生/护士'].includes(currentUserRole.value) // 手术模块
  };
  return cardPermissions[index as keyof typeof cardPermissions] ?? false;
};

const handleFunctionClick = (item: any, child?: any) => {
  if (!headerRef.value?.isLoggedIn) {
    window.$message?.warning('请先登录！');
    return;
  }
  if (item.name === 'open') {
    // 获取设备store实例
    const deviceStore = useDeviceStore();
    const onlineDevices = deviceStore.devices.filter(device => true);

    if (onlineDevices.length === 0) {
      message.warning('货柜组中暂无货柜设备在线或货柜组中未添加设备...');
      return;
    }

    // 批量调用开门接口
    Promise.all(
      onlineDevices.map(device =>
        openDoor(device.ipAddress)
          .then(() => ({ success: true, device }))
          .catch(() => ({ success: false, device }))
      )
    ).then(results => {
      const successCount = results.filter(r => r.success).length;
      const errorCount = results.length - successCount;

      if (errorCount === 0) {
        message.success(`成功发送${successCount}个设备开门指令`);
      } else {
        message.error(`成功${successCount}个，失败${errorCount}个设备开门指令`);
      }
    });
    return;
  }
  activeFunction.value = item;
  if (child) {
    activeTab.value = child.name;
  } else {
    activeTab.value =
      item.redirect || (item.children && item.children.length > 0 ? item.children[0].name : item.meta.component);
  }
  showDrawer.value = true;
};

// 模拟开关门状态功能
const handleSimulateDoorStatus = async () => {
  if (!headerRef.value?.isLoggedIn) {
    window.$message?.warning('请先登录！');
    return;
  }

  // 获取设备store实例
  const deviceStore = useDeviceStore();
  const onlineDevices = deviceStore.devices.filter(device => true);

  if (onlineDevices.length === 0) {
    message.error('货柜组中暂无货柜设备在线或货柜组中未添加设备...');
    return;
  }

  // 获取第一个在线设备的信息作为readerId
  const firstDevice = onlineDevices[0];
  const readerId = firstDevice.macAddress;

  if (!readerId) {
    message.error('无法获取设备MAC地址');
    return;
  }

  try {
    // 构造开门消息payload
    const openPayload = {
      ReaderId: readerId, // 设备的CPU序列号，这里使用MAC地址
      MacAddress: readerId, // 设备的CPU序列号，这里使用MAC地址
      IpAddress: firstDevice.ipAddress || '192.168.1.100', // 设备的当前IP地址
      NetworkAdapter: 'eth0', // 网络适配器名称
      Timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'), // 消息发送时的时间戳
      Status: 'opened'
    };

    // 构造关门消息payload
    const closePayload = {
      ReaderId: readerId,
      MacAddress: readerId,
      IpAddress: firstDevice.ipAddress || '192.168.1.100',
      NetworkAdapter: 'eth0',
      Timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      Status: 'closed'
    };

    // 发送开门消息
    const openTopic = `zk_cabinet/door_status/${readerId}`;
    mqttStore.client?.publish(openTopic, openPayload);
    message.info('已发送开门模拟信号');

    // 1秒后发送关门消息
    setTimeout(() => {
      closePayload.Timestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');
      mqttStore.client?.publish(openTopic, closePayload);
      message.info('已发送关门模拟信号');
    }, 1000);
  } catch (error) {
    console.error('发送模拟开关门信号失败:', error);
    message.error('发送模拟开关门信号失败');
  }
};

// 接收预警组件传递的数据
const handleMaterialSelect = (params: { type: string; material?: any; isRecordValue?: number }) => {
  const { type, material, isRecordValue } = params;
  selectedMaterial.value = material;

  // 递归查找函数
  const findFunctionByType = (items: any[]): any => {
    for (const item of items) {
      if (item.name === type) return { item, isChild: false };
      if (item.children) {
        const child = item.children.find((c: any) => c.name === type);
        if (child) return { item: child, parent: item, isChild: true };
      }
    }
    return null;
  };

  const result = findFunctionByType(functions);
  if (result) {
    activeFunction.value = result.item;
    currentComponent.value = result.item;
    if (result.isChild) {
      // 子级需要传递父级信息
      handleFunctionClick(
        result.parent,
        result.item // 只保留当前子项
      );
    } else {
      // 一级直接调用
      handleFunctionClick(result.item);
    }
  }
  if (isRecordValue) {
    nextTick(() => {
      if (recordQueryRef.value) {
        recordQueryRef.value.handleCardClick(isRecordValue);
      } else {
        console.error('RecordQuery组件未正确挂载');
      }
    });
  }
};

const clearSelectedMaterial = () => {
  selectedMaterial.value = null; // 清空选中物料数据
  currentComponent.value = { name: activeTab.value, meta: {} }; // 清空当前组件
};

// 返回首页
function backHome() {
  showDrawer.value = false;
  // 跳转到首页功能模块
  currentComponent.value = null;
  activeFunction.value = null;
  router.push({ name: 'home' });
}

// fetchAlertNumberFunc函数已移除，逻辑已整合到统一定时器的callApiByScene函数中

// 初始化MQTT消息处理器参数
const { handleRFIDTags, handleInventoryResult } = initInventoryHandlers();

function handleMqttMessage() {
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, handleRFIDTags);
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, handleInventoryResult);
}

// 第二个onMounted已合并到第一个onMounted中

// 旧的预警定时器函数已移除，使用统一定时器管理

// 旧的场景变化监听器已移除，使用统一的监听器管理

onBeforeUnmount(() => {
  // 将 timer 显式转换为 number 类型
  clearInterval(timer as unknown as number);
  if (testTimer) {
    clearInterval(testTimer);
  }
  stopUnifiedTimer();
  const exitPage = systemStore.systemSettings?.systemExitLoginDisplayPage || 'loginpage';
  if (exitPage === 'homepage') {
    // 保持在首页
  } else {
    router.push('/login');
  }

  // alertTimer已移除，使用统一定时器管理

  // 清理屏幕方向变化监听器
  window.removeEventListener('resize', handleOrientationChange as any);
  window.removeEventListener('orientationchange', handleOrientationChange as any);

  // 清理localStorage变化监听器
  window.removeEventListener('storage', handleStorageChange);
});

const handleRecordClick = (index: number) => {
  activeTab.value = subMenus.value[index].name;
};

// 重复的卸载清理已移除，统一在onBeforeUnmount中处理
</script>

<style scoped>
/* 自定义水平滚动条样式 - 适配深蓝色渐变背景 */
.scrollbar-custom {
  scrollbar-width: thin;
  scrollbar-color: rgba(1, 14, 27, 0.5) rgba(2, 18, 43, 0.3);
}

/* WebKit浏览器兼容 */
.scrollbar-custom::-webkit-scrollbar {
  height: 6px;
}

.scrollbar-custom::-webkit-scrollbar-track {
  background: rgba(3, 25, 57, 0.3);
  /* 背景渐变深色部分半透明 */
  border-radius: 3px;
}

.scrollbar-custom::-webkit-scrollbar-thumb {
  background-color: rgba(100, 120, 140, 0.5);
  /* 蓝灰色半透明滑块 */
  border-radius: 3px;
  border: 1px solid rgba(2, 18, 42, 0.8);
  /* 边框与背景融合 */
}

.scrollbar-custom::-webkit-scrollbar-thumb:hover {
  background-color: rgba(120, 140, 160, 0.7);
  /* 悬停时略微提亮 */
}

/* 修改子菜单字体大小 */
:deep(.n-tabs-tab__label) {
  font-size: 20px;
}

.header {
  height: 4rem;
}

/* 高值柜样式 */
#high-value-cabinet {
  /* display: grid;
  grid-template-columns: 1fr; */
  /* 默认1列 */
  /* gap: 16px; */
  /* 卡片间距 */
  /* grid-auto-rows: minmax(100px, auto); */
  /* 设置行高，最小100px，根据内容扩展 */
  justify-content: center;
  align-items: center;
}

#high-value-cabinet-content1,
#high-value-cabinet-content3 {
  display: flex;
  /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
  justify-content: center;
  align-items: center;
}
#high-value-cabinet-content4 {
  display: flex;
  /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
  justify-content: center;
  align-items: center;
}

/* 0-400px 超小屏 */
@media (max-width: 449px) {
  .header {
    height: 10rem;
  }

  #high-value-cabinet-content1,
  #high-value-cabinet-content3 {
    display: flex;
    /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
    justify-content: center;
    align-items: center;
    flex-direction: column;
  }
  #high-value-cabinet-content4 {
    display: flex;
    /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
    justify-content: center;
    align-items: center;
    flex-direction: column;
  }

  #high-value-cabinet-content1 {
    margin-top: 0vh !important;
  }

  .small,
  .medium,
  .alert {
    width: 218px;
    height: 270px;
    margin: 8px 0;
  }

  .door {
    width: 9rem;
    height: 9rem;
  }
}

@media (max-width: 600px) {
  .header {
    height: 5rem;
  }
}

/* 401-699px 小屏 */
@media (min-width: 450px) and (max-width: 699px) {
  #high-value-cabinet [id^='high-value-cabinet-content'] {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
    height: auto;
  }

  #high-value-cabinet-content1 {
    margin-top: 6vh !important;
  }

  .small {
    width: 46rem;
  }

  .medium {
    width: 52rem;
  }

  .door {
    width: 10rem;
    height: 10rem;
  }
}

/* 700-1080px 中屏 */
@media (min-width: 700px) and (max-width: 900px) {
  #high-value-cabinet [id^='high-value-cabinet-content'] {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
    height: auto;
  }

  #high-value-cabinet-content1 {
    margin-top: 4vh !important;
  }

  .small {
    width: 24vw;
  }

  .medium {
    width: 28vw;
  }

  .alert {
    width: 78vw;
  }

  .door {
    width: 9rem;
    height: 9rem;
  }
}

/* 1081-1280px 大屏 */
@media (min-width: 901px) and (max-width: 1280px) {
  #high-value-cabinet {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
  }

  #high-value-cabinet-content1 {
    margin-top: 2vh !important;
  }

  @media (min-height: 1200px) and (max-height: 1400px) {
    #high-value-cabinet-content1 {
      margin-top: 3vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 2vh !important;
    }
  }

  @media (min-height: 1401px) {
    #high-value-cabinet-content1 {
      margin-top: 15vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 3vh !important;
    }

    .small {
      width: 16rem !important;
    }

    .medium {
      width: 18rem !important;
    }

    .alert {
      width: 56rem !important;
    }
  }

  .small {
    width: 14rem;
  }

  .medium {
    width: 16rem;
  }

  .alert {
    width: 52rem;
  }

  .door {
    width: 11rem;
    height: 11rem;
  }
}

/* 1081-1280px 大屏 */
@media (min-width: 1281px) {
  #high-value-cabinet [id^='high-value-cabinet-content'] {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
  }

  #high-value-cabinet-content1 {
    margin-top: 3vh !important;
  }

  @media (min-height: 1200px) and (max-height: 1400px) {
    #high-value-cabinet-content1 {
      margin-top: 10vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 2vh !important;
    }
  }

  @media (min-height: 1401px) {
    #high-value-cabinet-content1 {
      margin-top: 15vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 3vh !important;
    }

    .small {
      width: 16rem !important;
    }

    .medium {
      width: 18rem !important;
    }

    .alert {
      width: 56rem !important;
    }

    .door {
      width: 13rem !important;
      height: 13rem !important;
    }
  }

  #high-value-cabinet-content3,
  #high-value-cabinet-content4,
  #high-value-cabinet-content1,
  #high-value-cabinet-content2 {
    margin-bottom: 3vh !important;
  }

  .small {
    width: 14rem;
  }

  .medium {
    width: 16rem;
  }

  .alert {
    width: 52rem;
  }

  .door {
    width: 11rem;
    height: 11rem;
  }
}

/* 屏幕方向响应式样式 */
/* 竖屏模式样式 */

@media (orientation: portrait) {
  /* .card-row { 低值柜样式容器卡片
    flex-direction: column;
    align-items: center;
    gap: 1rem;
  } */

  /* 竖屏时调整底部菜单 */
  /* .bottom-menu {
    height: 80px;
    padding: 0 0.5rem;
  }

  .menu-btn {
    padding: 15px 25px;
    font-size: 18px;
  } */

  /* 竖屏时调整开门按钮位置 - 使用视窗单位实现响应式 */
  /* .fixed.bottom-8.right-8 {
    bottom: 20vh;
    right: 2vw;
  } */

  /* 竖屏时开门按钮的额外样式调整 - 基于视窗比例 */
  /* @media (orientation: portrait) and (max-height: 1000px) {
    .fixed.bottom-8.right-8 {
      bottom: 8vh;
    }
  } */

  /* @media (orientation: portrait) and (min-height: 1800px) {
    .fixed.bottom-8.right-8 {
      bottom: 10vh;
    }
  }*/
}

/* 横屏模式样式 */
/* @media (orientation: landscape) {
  .card-row {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
  }
} */

/* 原有的响应式样式保持不变 */
@media (max-width: 1024px) {
  .menu-button {
    padding: 0.5rem 0.8rem;
    font-size: 0.9rem;
  }
}

@media (max-width: 768px) {
  .menu-button {
    padding: 0.3rem 0.6rem;
    font-size: 0.8rem;
  }
}

@media (max-width: 480px) {
  .menu-button {
    padding: 0.2rem 0.4rem;
    font-size: 0.7rem;
  }
}

@media (max-width: 1024px) {
  .n-layout {
    min-width: 100%;
  }
}

/* 修改卡片容器 */
.card-row {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  justify-content: center;
}

/* 修改底部菜单 */
.bottom-menu {
  position: fixed;
  bottom: 0;
  width: 100%;
  height: 20rem;
  background-color: MidnightBlue;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0 1rem;
}

.menu-button {
  color: white;
  background: DodgerBlue;
  border: none;
  padding: 4.8rem 8rem;
  cursor: pointer;
  border-radius: 0.5rem;
  font-size: 1.5rem;
  white-space: nowrap;
}

.n-layout {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.template {
  height: calc(100vh - var(--header-height));
  overflow: hidden;
}

/* 功能卡片悬停动画 */
.n-card {
  transition: transform 0.3s;

  &:hover {
    transform: translateY(-5px);
  }
}

/* 移除原有的负边距样式，改用绝对定位 */
.n-card h3 {
  font-size: 24px;
}

/* 科技感渐变边框 */
.n-layout-header {
  border-bottom: 1px solid rgba(0, 191, 255, 0.2);
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.15);
}

/* 子菜单样式 */
.n-tabs {
  margin-top: 12px;
}

.card-row {
  @apply flex flex-wrap justify-center items-center gap-16;
  margin-bottom: 80px;
}

.bottom-menu {
  position: fixed;
  bottom: 0;
  width: 100%;
  height: 100px;
  background-color: MidnightBlue;
  display: flex;
  justify-content: space-around;
  align-items: center;
}

.menu-btn {
  color: white;
  background: DodgerBlue;
  border: none;
  padding: 20px 40px;
  font-size: 24px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }

  &:active {
    transform: scale(0.95);
  }
}

/* 模拟开关门按钮样式 */
.simulate-door {
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3) !important;
    background: rgba(255, 140, 0, 0.9) !important;
  }

  &:active {
    transform: translateY(0);
  }
}

/* 小尺寸模拟开关门按钮样式 */
.simulate-door-small {
  width: 8vw;
  height: 4vh;
  min-width: 60px;
  min-height: 30px;
  max-width: 100px;
  max-height: 40px;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3) !important;
    background: rgba(255, 140, 0, 0.9) !important;
  }

  &:active {
    transform: translateY(0);
  }
}

/* 响应式适配 */
@media (max-width: 768px) {
  .simulate-door-small {
    width: 15vw;
    height: 5vh;
    min-width: 80px;
    min-height: 35px;
  }
}

@media (orientation: portrait) {
  .simulate-door-small {
    width: 20vw;
    height: 4vh;
    min-width: 70px;
    min-height: 32px;
  }
}
</style>
