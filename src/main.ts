import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import { router } from "./router";
import "./style.css";
import { useTheme } from "./composables/useTheme";
import { useAuthStore } from "./stores/auth";

useTheme();

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
void useAuthStore(pinia).restoreSession();
app.use(router).mount("#app");
