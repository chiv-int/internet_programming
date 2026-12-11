export type Category = "talk" | "workshop" | "social" | "sport";

export interface CampusEvent {
  id: number;
  title: string;
  category: Category;
  startsAt: string;
  location: string;
  capacity: number;
  booked: number;
  description: string;
  organiserId: number;
}


export type EventInput = Omit<CampusEvent, "id" | "booked" | "organiserId">;


export interface Booking {
  id: number;
  eventId: number;
  userId: number;
  seats: number;
  createdAt: string;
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
