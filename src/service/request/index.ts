import { getServiceEnvConfig } from "~/.env-config";
import { createAmisRequest, createRequest } from "./request";

/**
 * 获取当前应该使用的服务器地址
 * 优先使用用户设置的地址，如果未设置则使用默认配置
 */
function getCurrentServerUrl(): string {
	// 尝试从系统设置中获取用户配置的服务器地址
	try {
		// 从localStorage或其他地方获取系统设置
		const systemSettings = localStorage.getItem('systemSettings');
		if (systemSettings) {
			const settings = JSON.parse(systemSettings);
			if (settings.serverAddress && settings.serverAddress.trim()) {
				return settings.serverAddress.trim();
			}
		}
	} catch (error) {
		console.warn('获取用户配置的服务器地址失败:', error);
	}

	// 如果没有用户配置，使用默认配置
	const { url } = getServiceEnvConfig(import.meta.env);
	return url;
}

/**
 * 检查是否有用户自定义的服务器地址
 */
function hasCustomServerUrl(): boolean {
	try {
		const systemSettings = localStorage.getItem('systemSettings');
		if (systemSettings) {
			const settings = JSON.parse(systemSettings);
			return !!(settings.serverAddress && settings.serverAddress.trim());
		}
	} catch (error) {
		console.warn('检查自定义服务器地址失败:', error);
	}
	return false;
}

/**
 * 判断是否应该使用代理
 * 如果用户配置了自定义服务器地址，则不使用代理
 */
function shouldUseProxy(): boolean {
	const isHttpProxy = import.meta.env.VITE_HTTP_PROXY === "Y";
	const hasCustomUrl = hasCustomServerUrl();

	// 如果有自定义服务器地址，则不使用代理
	if (hasCustomUrl) {
		console.log('检测到自定义服务器地址，禁用代理模式');
		return false;
	}

	return isHttpProxy;
}

const { proxyPattern } = getServiceEnvConfig(import.meta.env);

// 创建请求实例
export const request = createRequest({
	baseURL: shouldUseProxy() ? proxyPattern : getCurrentServerUrl(),
});

export const requestAmis = createAmisRequest({
	baseURL: shouldUseProxy() ? proxyPattern : getCurrentServerUrl(),
});

export const mockRequest = createRequest({ baseURL: "/mock" });

// 存储请求实例，用于动态更新baseURL
let requestInstance: any = null;
let requestAmisInstance: any = null;

/**
 * 更新请求实例的baseURL
 * 当用户修改服务器地址设置时调用此方法
 */
export function updateRequestBaseURL(newBaseURL?: string) {
	const baseURL = newBaseURL || getCurrentServerUrl();

	if (!shouldUseProxy()) {
		// 重新创建请求实例
		requestInstance = createRequest({
			baseURL: baseURL,
		});

		requestAmisInstance = createAmisRequest({
			baseURL: baseURL,
		});

		// 更新导出的请求对象
		Object.assign(request, requestInstance);
		Object.assign(requestAmis, requestAmisInstance);

		console.log('已更新请求baseURL为:', baseURL);
	} else {
		console.log('代理模式下不更新baseURL');
	}
}
