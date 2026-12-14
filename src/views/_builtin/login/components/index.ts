import { defineAsyncComponent } from 'vue';
import LoginBg from './login-bg/index.vue';
import PwdLogin from './pwd-login/index.vue';
// 非默认登录子模块按需异步加载，降低低配 Android 登录首屏解析开销
const ResetPwd = defineAsyncComponent(() => import('./reset-pwd/index.vue'));
const FaceLogin = defineAsyncComponent(() => import('./FaceLogin/index.vue')); // 人脸识别登录
const FingerprintLogin = defineAsyncComponent(() => import('./FingerprintLogin/index.vue')); // 指静脉登录
const FingermarkLogin = defineAsyncComponent(() => import('./FingermarkLogin/index.vue')); // 指纹登录
const NFCLogin = defineAsyncComponent(() => import('./NFC-Login/index.vue')); // NFC登录
export { LoginBg, PwdLogin, ResetPwd, FingerprintLogin, FaceLogin, FingermarkLogin, NFCLogin };
