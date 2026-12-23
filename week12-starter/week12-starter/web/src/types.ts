export type Category = "talk" | "workshop" | "social" | "sport";

export interface CampusEvent {
  id: number;
  title: string;
  category: Category;
  startsAt: string; // ISO date, e.g. "2026-11-02T09:00:00Z"
  location: string;
  capacity: number;
  booked: number;   // seats already taken
  description: string;
  organiserId: number;
  imageUrl: string | null; // e.g. "/uploads/3f9c...e1.png", served by the API
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type SortField = "startsAt" | "title" | "createdAt";

export interface EventQuery {
  search?: string;
  category?: Category;
  sort?: SortField;
  order?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export type EventInput = Omit<CampusEvent, "id" | "booked" | "organiserId" | "imageUrl">;

export interface Booking {
  id: number;
  eventId: number;
  userId: number;
  seats: number;
  createdAt: string;
  event?: Pick<CampusEvent, "id" | "title" | "startsAt">;
}

export type BookingInput = Pick<Booking, "seats">;

export type Role = "STUDENT" | "ORGANISER";

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface RegisterInput extends Credentials {
  name: string;
}

export type FormErrors<T> = Partial<Record<keyof T, string>>;
