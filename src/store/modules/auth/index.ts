import { unref, nextTick, ref } from 'vue';
import { defineStore } from 'pinia';
import { dateZhCN, zhCN, enUS, dateEnUS } from 'naive-ui';
import { router } from '@/router';
import {
  fetchLogin,
  fetchUserInfo,
  fetchSettings,
  fetchLoginByFace,
  nfcLogin,
  openDoor,
  fingerLogin,
  faceLogin,
  isFirstLogin,
  setLastLoginDate,
  fetchTakeOrReturnConfirmRecordList,
  addLoginLogoutLogApi
} from '@/service';
import type { XgenResLogin } from '@/store';
import {
  xgenAfterLogin,
  useAppStore,
  useThemeStore,
  useInventoryStore,
  useDeviceStore,
  useSystemStore,
  useTakeConfirmStore
} from '@/store';
import { useRouterPush } from '@/composables';
import { localStg, settings, speakText } from '@/utils';
import { $t, setLocale } from '@/locales';
import { useTabStore } from '../tab';
import { useRouteStore } from '../route';
import { getToken, getUserInfo, clearAuthStorage } from './helpers';

const dateLocale = ref(dateZhCN);
// subscribeStore();
interface AuthState {
  /** 用户信息 */
  userInfo: Auth.UserInfo;
  /** 用户token */
  token: string;
  /** 登录的加载状态 */
  loginLoading: boolean;
  // 当前正在登录的用户和上一次登录的用户是否是同一用户
  isSameUser: boolean | null;
}
interface ResetAuthStoreOptions {
  redirectToLogin?: boolean;
}

export const useAuthStore = defineStore("auth-store", {
	state: (): AuthState => ({
		userInfo: getUserInfo(),
		token: getToken(),
		loginLoading: false,
		isSameUser: null,
	}),
	getters: {
		/** 是否登录 */
		isLogin(state) {
			return Boolean(state.token);
		},
		// 是否处于正在登录状态
		isLoginLoading(state) {
			return state.loginLoading;
		},
		// 是否是同一用户
		getIsSameUser(state) {
			return state.isSameUser;
		},
	},
	actions: {
		/** 重置auth状态 */
		resetAuthStore(options: ResetAuthStoreOptions = { redirectToLogin: true }, type?: string) {
			const { toLogin, toHome } = useRouterPush(false);
			const { resetTabStore } = useTabStore();
			const { resetRouteStore } = useRouteStore();
			const route = unref(router.currentRoute);
				//添加登录登出日志
			addLoginLogoutLogApi({
				result: "success",
				type: "logout",
				userID: Number(this.userInfo.userId),
				way: type?type:"autologout",
			});
			

			clearAuthStorage();
			this.$reset();
			// 判断当前系统退登后页面是
			const systemStore = useSystemStore();
			const systemSettings = systemStore.systemSettings && systemStore.systemSettings.systemExitLoginDisplayPage;
			console.log('*********************系统设置systemExitLoginDisplayPage***********************', systemSettings);
			if (systemSettings === "homepage") {
				console.log('系统设置1', systemSettings);
				// 跳转到首页
				toHome();
			} else if (systemSettings === "loginpage") {
				// 直接跳转到登录页，不依赖路由守卫
				// 设置一个特殊标记避免路由守卫再次跳转
				localStorage.setItem('justLoggedOut', 'true');
				
				// 清除可能存在的redirect参数，避免重复跳转
				router.push({
					name: 'login',
					query: {}
				});
			}
			const inventoryStore = useInventoryStore();
			const takeConfirmStore = useTakeConfirmStore();

      nextTick(() => {
        resetTabStore();
        resetRouteStore();
        inventoryStore.showScanDialog = false;
        inventoryStore.showHighFrequencyInventoryDialog = false;
        inventoryStore.showInventory = false;
        takeConfirmStore.showDrawer = false;
      });
    },
    /**
     * 处理登录后成功或失败的逻辑
     * @param backendToken - 返回的token
     */
    async handleActionAfterLogin(backendToken: ApiAuth.Token, type?: string, loginMac?: string) {
      const deviceStore = useDeviceStore();
      const systemStore = useSystemStore(); // 新增：导入系统store

      if (systemStore.systemSettings === null) {
        await systemStore.initSystemSettings();
      }

      // 统一处理开门逻辑
      const handleOpenDoor = async () => {
        const currentDevice = deviceStore.getMainCabinet;
        console.log('*********************当前主货柜信息***********************', currentDevice);
        if (!currentDevice?.ipAddress) {
          console.log('*********************当前没有主货柜信息***********************');
          return;
        }
        try {
          console.log('*********************当前主货柜ipAddress***********************', currentDevice.ipAddress);
          await openDoor(currentDevice.ipAddress);
        } catch (error) {
          window.$message?.error('开门失败');
        }
      };
      // 修改：添加系统设置loginDefaultOpen的检查
      if (type && ['password', 'face', 'nfc', 'vein'].includes(type) && systemStore.systemSettings?.loginDefaultOpen) {
        console.log('*********************系统设置loginDefaultOpen***********************');
        // 所有需要开门的登录方式统一处理
        handleOpenDoor();
      }

      const route = useRouteStore();
      const { toLoginRedirect } = useRouterPush(false);
      const loginSuccess = await this.loginByToken(backendToken, type, loginMac);

      if (loginSuccess) {
        // 新增：确保用户信息已同步到库存模块
        await nextTick();
        await route.initAuthRoute();
        // 跳转登录后的地址
        toLoginRedirect();
        // 登录成功弹出欢迎提示
        if (route.isInitAuthRoute) {
          window.$notification?.success({
            title: $t('page.login.common.loginSuccess'),
            content: $t('page.login.common.welcomeBack', {
              userName: this.userInfo.userName
            }),
            duration: 3000
          });
        }
        // 判断用户是否有超时未归还耗材 /api/unreturn/getOverTimeUnreturnNumberByID

        // 判断是否是当天第一个登录的用户
        const systemStore = useSystemStore();
        const takeConfirmStore = useTakeConfirmStore();

        if (systemStore.systemSettings?.previousDayTakeConfirm) {
          try {
            // const { data } = await isFirstLogin();
            const { data, error } = await fetchTakeOrReturnConfirmRecordList({
              confirmStatus: 'unconfirmed',
              page: 1,
              pagesize: 100
            });

            if (error) {
              return;
            }
            if (data && data.items.length > 0) {
              takeConfirmStore.toggleDrawer(true);
              // setLastLoginDate() //
            }
          } catch (error) {
            console.error('检查首次登录状态失败:', error);
          }
        }

        if (type) {
          // 登录成功后添加登录登出日志
          // "password", "face", "nfc", "vein" 转换成"account","fingerprint","face","nfc","manualogout","autologout"
          switch (type) {
            case 'password':
              type = 'account';
              break;
            case 'face':
              type = 'face';
              break;
            case 'nfc':
              type = 'nfc';
              break;
            case 'vein':
              type = 'fingerprint';
              break;
          }
          addLoginLogoutLogApi({
            result: 'success',
            type: 'login',
            userID: Number(this.userInfo.userId),
            way: type
          });
        }

        return;
      }

      // 不成功则重置状态
      this.resetAuthStore();
    },
    /**
     * 根据token进行登录
     * @param backendToken - 返回的token
     * @param type - 登录类型，可选值为：face、nfc、vein、password 用于区分不同的登录方式
     * @param loginMac - 登录设备的MAC地址，仅在type为nfc.vein时有效
     */
    async loginByToken(backendToken: ApiAuth.Token, type?: string, loginMac?: string) {
      let successFlag = false;

      // 新增：调用库存模块记录用户信息
      const deviceStore = useDeviceStore();

      // 检查设备列表是否为空，如果为空则重新获取
      if (deviceStore.devices.length === 0) {
        await deviceStore.fetchDevices();
      }

      // 先把token存储到缓存中(后面接口的请求头需要token)
      const { token, refreshToken } = backendToken;
      localStg.set('token', token);

      localStg.set('refreshToken', refreshToken);

      // 获取设置
      fetchSettings().then((res: any) => {
        const locale = ref(zhCN);
        const theme = useThemeStore();
        settings.setStore(useAppStore()).setSettings(res.data);

        const info = res?.data?.system_theme_setting;
        // let info = JSON.parse(res?.data?.system_theme_setting)
        theme.mergeThemeSetting(info);

        const loc = res?.data?.locale;

        if (loc === 'en') {
          locale.value = enUS;
          dateLocale.value = dateEnUS;
          setLocale('en');
        } else {
          locale.value = zhCN;
          dateLocale.value = dateZhCN;
          setLocale('zh-CN');
        }

        // settings.dynamicAssetsHandler(res?.data?.assets);
      });

      // 获取用户信息
      const { data } = await fetchUserInfo();
      if (data) {
        // 新增用户身份比较逻辑
        const isSameUser = this.isSameUserFun(Number(data.userId));
        this.isSameUser = isSameUser;
        // 成功后把用户信息存储到缓存中
        localStg.set('userInfo', data);
        // 更新状态
        this.userInfo = data;
        this.token = token;

        // 新增：调用库存模块记录用户信息
        const inventoryStore = useInventoryStore();
        const deviceStore = useDeviceStore();

        // 如果type 存在且password 或 face
        if (type && (type === 'password' || type === 'face')) {
          // 调用库存模块记录用户信息
          const currentDevice = deviceStore.getMainCabinet;
          if (currentDevice?.macAddress) {
            inventoryStore.addUserInfo(data.userId.toString(), data.userName, currentDevice.macAddress);
          }
        } else if (type && (type === 'nfc' || type === 'vein')) {
          if (loginMac) {
            inventoryStore.addUserInfo(data.userId.toString(), data.userName, loginMac!);
          }
        }

        // 新增关闭抽屉逻辑（当用户不同时）
        if (!isSameUser) {
          const homeRouter = router.getRoutes().find(r => r.name === 'home');
          if (homeRouter) {
            await router.push(homeRouter.path);
          }
          // this.isSameUser = false;
        }
        // 强制更新用户信息
        this.userInfo = { ...data };
        successFlag = true;
      }

      return successFlag;
    },

    /**
     * update user info
     */
    async updateUserInfo() {
      if (!localStg.get('userInfo') && getToken()) {
        // 获取用户信息
        const { data } = await fetchUserInfo();
        if (data) {
          // 成功后把用户信息存储到缓存中
          localStg.set('userInfo', data);
          // 更新状态
          this.userInfo = data;
        }
      }
    },
    /**
     * 登录
     * @param userName - 用户名
     * @param password - 密码
     */
    async login(userName: string, password: string) {
      this.loginLoading = true;
      this.isSameUser = null;
      // 新增：调用库存模块记录用户信息
      const deviceStore = useDeviceStore();

      // 检查设备列表是否为空，如果为空则重新获取
      if (deviceStore.devices.length === 0) {
        await deviceStore.fetchDevices();
      }

      const { data } = await fetchLogin(userName, password);

      // if (data && data.status != 0) {
      // 	this.loginLoading = false;

      //   if (data?.msg) {
      //     window.$message?.error(data.msg);
      //   }

      // 	return true
      // }

      if (data) {
        xgenAfterLogin(data as unknown as XgenResLogin);
        await this.handleActionAfterLogin(data, 'password');
      }

      this.loginLoading = false;
    },
    /**
     * 人脸登录
     * @param faceServiceUrl - 用户名
     * @param img - 密码
     */
    async loginByface(faceImg: string) {
      this.loginLoading = true;
      this.isSameUser = null;
      // 新增：调用库存模块记录用户信息
      const deviceStore = useDeviceStore();

      // 检查设备列表是否为空，如果为空则重新获取
      if (deviceStore.devices.length === 0) {
        await deviceStore.fetchDevices();
      }

      const { data, error } = await faceLogin({ image: faceImg });
      if (error) {
        speakText('用户不存在');
        this.loginLoading = false;
        return false;
      }

      if (data) {
        // console.log(data);
        xgenAfterLogin(data as unknown as XgenResLogin);
        await this.handleActionAfterLogin(data, 'face');
        this.loginLoading = false;
        return true;
      }
      this.loginLoading = false;
      return true;
    },
    /**
     * 更换用户权限(切换账号)
     * @param userRole
     */
    async updateUserRole(userRole: Auth.RoleType) {
      const { resetRouteStore, initAuthRoute } = useRouteStore();

      const accounts: Record<Auth.RoleType, { userName: string; password: string }> = {
        super: {
          userName: 'xiang@iqka.com',
          password: 'A123456p+'
        },
        admin: {
          userName: 'xiang@iqka.com',
          password: 'A123456p+'
        },
        user: {
          userName: 'xiang@iqka.com',
          password: 'A123456p+'
        }
      };
      const { userName, password } = accounts[userRole];
      const { data } = await fetchLogin(userName, password);
      if (data) {
        xgenAfterLogin(data as unknown as XgenResLogin);
        await this.loginByToken(data);
        resetRouteStore();
        initAuthRoute();
      }
    },
    //
    /**
     * NFC登录
     * @param IP - 货柜IP地址
     * @param nfcNumber - NFC卡号
     */
    async loginByNFC(IP: string, cardNumber: string, MAC: string) {
      this.loginLoading = true;
      this.isSameUser = null;

      const deviceStore = useDeviceStore();

      // 检查设备列表是否为空，如果为空则重新获取
      if (deviceStore.devices.length === 0) {
        await deviceStore.fetchDevices();
      }

      if (IP === '') {
        window.$message?.error('未获取到IP地址');
        return false;
      }
      try {
        const { data, error } = await nfcLogin({ IP, cardNumber });
        if (error) {
          console.log('nfc登录失败', error);
          speakText('nfc:用户不存在');
          return;
        }
        if (data) {
          console.log('登录成功', MAC);

          xgenAfterLogin(data as unknown as XgenResLogin);
          await this.handleActionAfterLogin(data, 'nfc', MAC);
          this.loginLoading = false;
          return true;
        }
      } catch (e) {
        console.error('NFC登录失败:', e);
        window.$message?.error('NFC登录失败，请检查设备连接');
      } finally {
        this.loginLoading = false;
      }
      return false;
    },
    /**
     * 指静脉登录
     * @param IP - 货柜IP地址
     * @param cardNumber - 指静脉ID
     */
    async loginByVein(userFID: number, MAC: string) {
      this.loginLoading = true;
      this.isSameUser = null;

      const deviceStore = useDeviceStore();

      // 检查设备列表是否为空，如果为空则重新获取
      if (deviceStore.devices.length === 0) {
        await deviceStore.fetchDevices();
      }

      if (!MAC) {
        window.$message?.error('未获取到IP地址');
        return false;
      }
      try {
        const { data, error } = await fingerLogin({ userFID });
        if (error) {
          console.log('指静脉登录失败:', error);
          // speakText('vein:用户不存在');
          this.loginLoading = false;
          return false;
        }
        if (data) {
          xgenAfterLogin(data as unknown as XgenResLogin);
          await this.handleActionAfterLogin(data, 'vein', MAC);
          this.loginLoading = false;
          return true;
        }
        this.loginLoading = false;
        return false;
      } catch (e) {
        console.error('指静脉登录失败:', e);
        window.$message?.error('指静脉登录失败，请重试');
        this.loginLoading = false;
        return false;
      }
    },
    // 是否是同一用户
    isSameUserFun(newUserId: number) {
      return Number(this.userInfo.userId) === newUserId;
    }
  }
});
