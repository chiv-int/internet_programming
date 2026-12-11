import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import { makeRouter } from "../src/router";
import App from "../src/App.vue";
import { setAuthToken } from "../src/api/http";
import { useAuthStore } from "../src/stores/auth";
import { apiError, dara, mockFetch, sampleEvents } from "./helpers";



const gitWorkshop = sampleEvents[1]!;

beforeEach(() => {
  localStorage.clear();
  setAuthToken(null);
});

async function openEvent(routes: Record<string, unknown>, { loggedIn = false } = {}) {
  const calls = mockFetch({ "POST /auth/login": { accessToken: "t0k3n", user: dara }, ...routes });
  const pinia = createPinia();
  setActivePinia(pinia);
  if (loggedIn) await useAuthStore().login({ email: dara.email, password: "student-pass" });
  const router = makeRouter(createMemoryHistory());
  router.push(`/events/${gitWorkshop.id}`);
  await router.isReady();
  const w = mount(App, { global: { plugins: [pinia, router] } });
  await flushPromises();
  return { w, router, calls };
}

describe("EventDetailPage", () => {
  it("logged out: shows the seats left and a login link that comes back here", async () => {
    const { w } = await openEvent({ "GET /events/2": gitWorkshop });
    expect(w.find("h1").text()).toBe("Git Workshop");
    expect(w.text()).toContain("3 seats left.");
    const link = w.find("article a");
    expect(link.text()).toBe("Log in to book");
    expect(link.attributes("href")).toBe("/login?redirect=/events/2");
    expect(w.find("form").exists()).toBe(false);
  });

  it("a full event shows no form, even when logged in", async () => {
    const fullEvent = { ...gitWorkshop, booked: gitWorkshop.capacity };
    const { w } = await openEvent(
      { "GET /events/2": fullEvent },
      { loggedIn: true },
    );

    expect(w.text()).toContain("This event is full.");
    expect(w.find("form").exists()).toBe(false);
  });

  it("booking sends only the seats, then shows My bookings", async () => {
    const booking = {
      id: 22,
      seats: 2,
      createdAt: "2026-11-01T10:00:00.000Z",
      eventId: gitWorkshop.id,
      userId: dara.id,
    };
    const { w, router, calls } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": booking,
        "GET /bookings": [booking],
        "GET /events": sampleEvents,
      },
      { loggedIn: true },
    );

    await w.get('input[name="seats"]').setValue(2);
    await w.get("form").trigger("submit");
    await flushPromises();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe("/my-bookings"),
    );

    expect(
      calls.find(
        call => call.method === "POST" && call.path === "/events/2/bookings",
      )?.body,
    ).toEqual({ seats: 2 });
    expect(w.text()).toContain("My bookings");
    expect(w.text()).toContain("2 seats in 1 booking.");
    expect(w.text()).toContain("Git Workshop");
  });

  it("shows the API's message when the booking is refused (409), and stays on the page", async () => {
    const { w, router } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": apiError(
          409,
          "You already booked this event",
        ),
      },
      { loggedIn: true },
    );

    await w.get("form").trigger("submit");
    await flushPromises();

    expect(w.get('[role="alert"]').text()).toContain(
      "You already booked this event",
    );
    expect(router.currentRoute.value.path).toBe("/events/2");
  });

  it("a missing event shows the error with a retry button", async () => {
    const { w, calls } = await openEvent({
      "GET /events/2": apiError(404, "Event 2 not found"),
    });

    expect(w.get('[role="alert"]').text()).toContain("Event 2 not found");
    const getCount = calls.filter(
      call => call.method === "GET" && call.path === "/events/2",
    ).length;
    await w.get("button").trigger("click");
    await flushPromises();

    expect(
      calls.filter(
        call => call.method === "GET" && call.path === "/events/2",
      ),
    ).toHaveLength(getCount + 1);
    expect(w.get('[role="alert"]').text()).toContain("Event 2 not found");
  });
});
