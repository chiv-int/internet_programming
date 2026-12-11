import { createRouter, createWebHistory, type RouterHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";
import EventsPage from "../pages/EventsPage.vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    organiserOnly?: boolean;
  }
}

export const routes = [
  { path: "/", name: "events", component: EventsPage },
  { path: "/login", name: "login", component: () => import("../pages/LoginPage.vue") },

  { path: "/events/new", name: "event-new", component: () => import("../pages/NewEventPage.vue"), meta: { requiresAuth: true, organiserOnly: true } },
  { path: "/events/:id(\\d+)", name: "event-detail", component: () => import("../pages/EventDetailPage.vue"), props: true },
  { path: "/my-bookings", name: "my-bookings", component: () => import("../pages/MyBookingsPage.vue"), meta: { requiresAuth: true } },
  { path: "/:pathMatch(.*)*", name: "not-found", component: () => import("../pages/NotFoundPage.vue") },
];

export function makeRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({ history, routes });



  router.beforeEach(to => {
    const auth = useAuthStore();
    if (to.meta.requiresAuth && !auth.isLoggedIn) {
      return { name: "login", query: { redirect: to.fullPath } };
    }
    if (to.meta.organiserOnly && !auth.isOrganiser) {
      return { name: "events", query: { denied: "1" } };
    }
  });

  return router;
}
