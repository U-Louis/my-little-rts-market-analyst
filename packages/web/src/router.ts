import { createRouter, createWebHistory } from "vue-router";
import CompDetailView from "./views/CompDetailView.vue";
import HealthView from "./views/HealthView.vue";
import OverviewView from "./views/OverviewView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "overview", component: OverviewView },
    { path: "/health", name: "health", component: HealthView },
    { path: "/games/:appid", name: "comp", component: CompDetailView },
  ],
});
