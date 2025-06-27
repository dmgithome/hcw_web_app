import { defineStore } from 'pinia';

export const useTakeConfirmStore = defineStore('takeConfirm', {
    state: () => ({
        showDrawer: false
    }),
    actions: {
        toggleDrawer(visible?: boolean) {
            this.showDrawer = visible !== undefined ? visible : !this.showDrawer;
        }
    }
});