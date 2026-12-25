import { defineStore } from "pinia";
import { computed, ref } from "vue";
import * as api from "../api";
import type { NewJob, PrintJob } from "../types";

export const useJobsStore = defineStore("jobs", () => {
  const byId = ref(new Map<number, PrintJob>());
  const error = ref<string | null>(null);

  const jobs = computed(() => [...byId.value.values()].sort((a, b) => b.id - a.id));
  const waiting = computed(() => jobs.value.filter(j => j.status === "queued").length);

  function upsert(job: PrintJob): boolean {
    const known = byId.value.get(job.id);
    if (known && known.version >= job.version) return false;
    byId.value.set(job.id, job);
    return true;
  }

  function remove(id: number): void {
    byId.value.delete(id);
  }

  async function load(): Promise<void> {
    try {
      const fresh = new Map<number, PrintJob>();
      for (const job of await api.listJobs()) {
        const known = byId.value.get(job.id);
        fresh.set(job.id, known && known.version > job.version ? known : job);
      }
      byId.value = fresh;
      error.value = null;
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  }

  async function submit(input: NewJob): Promise<PrintJob> {
    const job = await api.submitJob(input);
    upsert(job);
    return job;
  }

  async function cancel(id: number): Promise<void> {
    await api.cancelJob(id);
    remove(id);
  }

  return { byId, jobs, waiting, error, upsert, remove, load, submit, cancel };
});
