import { defineStore } from 'pinia'
import { cancelLastRegisterApi, detectFinger, fingerRegisterApi, verifyFingerprintApi } from '@/service/api/system'
import { useDeviceStore } from '../cabinet'
import { useAuthStore } from '../auth'
import { useSystemStore } from '../system'
import dayjs from 'dayjs'
import { speakText } from '~/src/utils'

interface DetectionState {
    ip: string
    status: 'idle' | 'pending'
    lastResponseTime?: number
}

interface VeinState {
    devices: Array<{ ip: string; mac: string }>;
    detectionQueue: DetectionState[];
    currentMode: 'login' | 'register';
    registerAttempts: number;
    currentFingerId: number | null;
    errorMessages: string[];
    timers: Record<string, NodeJS.Timeout>; // 新增定时器存储
    registrationStatus: 'idle' | 'verifying' | 'registering';
    lastDetectionTime: number;
    detectionInterval: number; // 检测间隔（毫秒）
    isDetectionActive: boolean; // 是否正在进行检测
}

export const useVeinStore = defineStore('vein', {
    state: (): VeinState => ({
        devices: [],
        detectionQueue: [],
        currentMode: 'login',
        registerAttempts: 0,
        currentFingerId: null,
        errorMessages: [],
        timers: {}, // 初始化定时器存储
        registrationStatus: 'idle', // 新增注册状态
        lastDetectionTime: 0, // 新增上次检测时间
        detectionInterval: 1000, // 默认1秒间隔
        isDetectionActive: false, // 默认不激活检测

    }),

    actions: {
        // 初始化设备列表
        async initDevices() {
            const deviceStore = useDeviceStore()
            const systemStore = useSystemStore()

            this.devices = deviceStore.devices
                .filter((d: { status: string }) => d.status === 'online')
                .map((d: { ipAddress: any; macAddress: any }) => ({ ip: d.ipAddress, mac: d.macAddress }))

            // 从系统设置加载配置
            if (systemStore.systemSettings) {
                this.detectionInterval = systemStore.systemSettings.veinDetectionInterval ?? 1000
            }

            console.log("设备列表初始化完成，等待按需启动检测");
        },

        // 启动检测循环
        startDetection() {
            const systemStore = useSystemStore()
            const isVeinLoginEnabled = systemStore.systemSettings?.systemLoginMethods?.includes('vein') ?? false

            console.log("启动检测循环", this.devices, "指静脉登录启用状态:", isVeinLoginEnabled, "检测激活状态:", this.isDetectionActive);

            // 检查是否启用指静脉登录
            if (!isVeinLoginEnabled) {
                console.log("指静脉登录未启用，跳过启动检测");
                return;
            }

            // 检查是否已激活检测
            if (!this.isDetectionActive) {
                console.log("检测未激活，跳过启动检测");
                return;
            }

            this.devices.forEach(device => {
                console.log("启动检测任务",device);
                this.scheduleDetection(device.ip)
            })
        },

        // 安排检测任务
        scheduleDetection(ip: string) {
            console.log("开始定时任务");

            // 清理现有定时器
            if (this.timers[ip]) {
                clearTimeout(this.timers[ip]);
                delete this.timers[ip];
            }
            const existing = this.detectionQueue.find(d => d.ip === ip)
            if (!existing) {
                this.detectionQueue.push({ ip, status: 'idle' })
            }

            // 存储定时器引用
            const interval = setInterval(async () => {
                const target = this.detectionQueue.find(d => d.ip === ip)
                if (!target || target.status === 'pending') return

                try {
                    target.status = 'pending'
                    const { data, error } = await detectFinger(ip)

                    if (error) {
                        console.error(`检测失败: ${ip}`, error)
                        return
                    }
                    //    {"Success":false,"Message":"响应数据不完整","ConfirmCode":null}
                    if (data?.Success === false) {
                        return
                    }

                    target.lastResponseTime = dayjs().valueOf()

                    if (this.currentMode === 'login' && data?.Success === true) {
                        console.log("指静脉登录");
                        // 调用认证接口
                        const authStore = useAuthStore()
                        const { data: verifyResult } = await verifyFingerprintApi({ ip })
                        if (verifyResult?.Success === true && verifyResult.MatchedId) {
                            console.log("指静脉登录成功，停止检测");
                            // 立即停止检测，避免登录成功后继续轮询
                            this.deactivateDetection();

                            // 执行登录
                            const loginResult = await authStore.loginByVein(verifyResult.MatchedId, this.devices.find(d => d.ip === ip)?.mac || '')

                            // 如果登录失败，重新激活检测
                            if (!loginResult) {
                                console.log("指静脉登录失败，重新激活检测");
                                this.activateDetection();
                            }
                        }

                    } else if (this.currentMode === 'register') {
                        console.log("指静脉注册");


                        // 立即清除当前设备的定时器
                        // clearInterval(interval);
                        // delete this.timers[ip];
                        this.stopDetection()
                        return;
                    }
                } finally {
                    target.status = 'idle'
                }
            }, this.detectionInterval)

            this.timers[ip] = interval; // 保存定时器引用

            // 返回清理方法（可选）
            return () => {
                clearInterval(interval);
                delete this.timers[ip];
            };
        },
        // 重置注册状态
        resetRegistration() {
            this.registerAttempts = 0;
            this.currentFingerId = null;
        },
        // 新增停止检测方法
        stopDetection() {
            console.log("清理定时器");
            
            // 清理所有定时器
            Object.entries(this.timers).forEach(([ip, intervalId]) => {
                clearInterval(intervalId);
                delete this.timers[ip];
            });

            // 重置检测队列和设备列表
            this.detectionQueue = [];
        },
        stopDetectionByIP(ip: string) {
            if (this.timers[ip]) {
                clearInterval(this.timers[ip]); // 清除常规检测的interval
                clearTimeout(this.timers[ip]);  // 新增：清除注册流程的timeout
                delete this.timers[ip];
            }
            // 重置注册状态
            this.registerAttempts = 0;
            this.errorMessages = [];
        },

        // 设置当前模式
        setDetectionMode(mode: 'login' | 'register') {
            this.currentMode = mode
        },

        // 新增注册方法
        startRegistration(userFID: number) {
            this.registerAttempts = 0;
            this.errorMessages = [];
            this.currentFingerId = userFID;
        },
        // 取消注册
        cancelRegistration(ip: string) {
            this.registerAttempts = 0;
            return cancelLastRegisterApi({ ip });
        },

        // 更新检测配置
        updateDetectionConfig(interval: number) {
            console.log("更新指静脉检测配置:", { interval });

            this.detectionInterval = interval;

            // 重新启动检测以应用新的间隔配置
            this.stopDetection(); // 先停止现有检测
            this.startDetection(); // 重新启动检测
        },

        // 更新登录方式配置
        updateLoginMethodsConfig(loginMethods: string[]) {
            console.log("更新登录方式配置:", loginMethods);

            const isVeinEnabled = loginMethods.includes('vein');

            if (!isVeinEnabled) {
                // 禁用指静脉登录，停止检测并重置激活状态
                this.stopDetection();
                this.isDetectionActive = false;
            }
            // 注意：这里不自动启动检测，需要等待用户打开指静脉窗口
        },

        // 激活检测（当用户打开指静脉窗口时调用）
        activateDetection() {
            console.log("激活指静脉检测");
            this.isDetectionActive = true;
            this.startDetection();
        },

        // 停用检测（当用户关闭指静脉窗口时调用）
        deactivateDetection() {
            console.log("停用指静脉检测");
            this.isDetectionActive = false;
            this.stopDetection();
        },

    },

    getters: {
        activeDetections: (state) => {
            return state.detectionQueue.filter(d => d.status === 'pending')
        }
    }
})


