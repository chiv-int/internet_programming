import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { eventsApi } from "../api/events";
import type { CampusEvent, EventInput } from "../types";

export type Status = "idle" | "loading" | "error" | "success";

export const useEventsStore = defineStore("events", () => {

  const events = ref<CampusEvent[]>([]);
  const status = ref<Status>("idle");
  const error = ref<string | null>(null);


  const byId = computed(() => (id: number) => events.value.find(e => e.id === id));


  async function fetchAll() {
    status.value = "loading";
    error.value = null;
    try {
      events.value = await eventsApi.list();
      status.value = "success";
    } catch (e) {
      error.value = e instanceof Error ? e.message : "Something went wrong.";
      status.value = "error";
    }
  }


  async function fetchOne(id: number): Promise<CampusEvent> {
    const cached = byId.value(id);
    if (cached) return cached;
    const e = await eventsApi.get(id);
    events.value.push(e);
    return e;
  }

  async function create(input: EventInput): Promise<CampusEvent> {
    const created = await eventsApi.create(input);
    events.value.push(created);
    return created;
  }

  function replace(updated: CampusEvent) {
    const i = events.value.findIndex(e => e.id === updated.id);
    if (i === -1) events.value.push(updated);
    else events.value[i] = updated;
  }


  async function refresh(id: number): Promise<CampusEvent> {
    const e = await eventsApi.get(id);
    replace(e);
    return e;
  }

  return { events, status, error, byId, fetchAll, fetchOne, create, replace, refresh };
});
