import { request } from "./http";
import type { CampusEvent, EventInput } from "../types";


export const eventsApi = {
  list: () => request<CampusEvent[]>("/events"),
  get: (id: number) => request<CampusEvent>(`/events/${id}`),
  create: (input: EventInput) =>
    request<CampusEvent>("/events", { method: "POST", body: JSON.stringify(input) }),
};
