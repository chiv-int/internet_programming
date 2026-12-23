import { watch } from "vue";
import { io, type Socket } from "socket.io-client";
import { API_URL } from "./api/http";
import { useAuthStore } from "./stores/auth";
import { useEventsStore } from "./stores/events";
import { useNotificationsStore } from "./stores/notifications";

export interface SeatsMessage {
  eventId: number;
  booked: number;
  capacity: number;
}
export interface NotificationMessage {
  text: string;
  eventId: number;
}

export type RealtimeSocket = Pick<Socket, "on" | "disconnect">;
export type SocketFactory = (token: string | null) => RealtimeSocket;

const defaultFactory: SocketFactory = token =>
  io(API_URL, { auth: token ? { token } : {} });

export function startRealtime(createSocket: SocketFactory = defaultFactory) {
  const auth = useAuthStore();
  const events = useEventsStore();
  const notifications = useNotificationsStore();
  let socket: RealtimeSocket | null = null;

  function connect(token: string | null) {
    socket?.disconnect();
    socket = createSocket(token);
    socket.on("seats", (message: SeatsMessage) => {
      events.applySeats(message);
    });
    socket.on("notification", (message: NotificationMessage) => {
      notifications.push(message);
    });
  }

  const stop = watch(() => auth.token, connect, { immediate: true });
  return () => {
    stop();
    socket?.disconnect();
  };
}
