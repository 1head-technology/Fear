import { createApp } from "vue";
import App from "./App.vue";
import "./style.css";
import { useTheme } from "./theme/useTheme";

useTheme();

createApp(App).mount("#app");
