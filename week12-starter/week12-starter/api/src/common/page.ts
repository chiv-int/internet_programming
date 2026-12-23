export interface Page<T> {
  items: T[];
  total: number; // all matching rows, not only this page
  page: number;
  pageSize: number;
}
