import { defineStore } from "pinia";
import { ref } from "vue";

export interface Toast {
  id: number;
  text: string;
  eventId: number;
}

export const useNotificationsStore = defineStore("notifications", () => {
  const toasts = ref<Toast[]>([]);
  let nextId = 1;

  function push(n: { text: string; eventId: number }, ms = 6000) {
    const toast = { id: nextId++, ...n };
    toasts.value.push(toast);
    setTimeout(() => dismiss(toast.id), ms);
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter(t => t.id !== id);
  }

  return { toasts, push, dismiss };
});
