import { createApp } from "vue";
import App from "./App.vue";
import AppLoading from "./components/common/app-loading.vue";
import { setupDirectives } from "./directives";
import { setupRouter } from "./router";
import { setupAssets } from "./plugins";
import { setupStore, useAppStore, useAuthStore } from "./store";
import { setupI18n } from "./locales";
import { useMqttStore } from '@/store/mqtt';


async function setupApp() {


	// import assets: js、css
	setupAssets();

	// app loading
	const appLoading = createApp(AppLoading);

	appLoading.mount("#appLoading");

	const app = createApp(App);

	// store plugin: pinia
	setupStore(app);

	await useAppStore().getAppInfo();
	// update the user info when use sso
	await useAuthStore().updateUserInfo();
	// vue custom directives
	setupDirectives(app);

	// vue router
	await setupRouter(app);

	setupI18n(app);

	appLoading.unmount();

	// mount app
	app.mount("#app");

	// 初始化MQTT
	const mqttStore = useMqttStore();
	const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/';
	const mqttConfig = await fetch(baseUrl + 'mqtt.json').then(res => res.json());
	mqttStore.initialize(mqttConfig);
}

setupApp();
