import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import { makeRouter } from "./router";
import { useAuthStore } from "./stores/auth";
import { startRealtime } from "./realtime";
import "./style.css";

const app = createApp(App).use(createPinia());
useAuthStore()
  .restore()
  .finally(() => {
    app.use(makeRouter()).mount("#app");
    startRealtime();
  });
