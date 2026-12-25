import { ref } from "vue";
import { API_URL } from "./api";
import { useJobsStore } from "./stores/jobs";
import type { PrintJob } from "./types";

export type LiveStatus = "connecting" | "live" | "reconnecting";

export type LiveSource = Pick<EventSource, "addEventListener" | "close">;
export type SourceFactory = (url: string) => LiveSource;

const defaultFactory: SourceFactory = url => new EventSource(url);

export function startLive(createSource: SourceFactory = defaultFactory) {
  const jobs = useJobsStore();
  const status = ref<LiveStatus>("connecting");
  const source = createSource(`${API_URL}/jobs/stream`);

  source.addEventListener("job", e => {
    const job = JSON.parse((e as MessageEvent<string>).data) as PrintJob;
    jobs.upsert(job);
  });

  source.addEventListener("removed", e => {
    const { id } = JSON.parse((e as MessageEvent<string>).data) as { id: number };
    jobs.remove(id);
  });

  source.addEventListener("open", () => {
    status.value = "live";
    void jobs.load();
  });

  source.addEventListener("error", () => {
    status.value = "reconnecting";
  });

  return { status, stop: () => source.close() };
}
