// All booking dates are plain "YYYY-MM-DD" strings in Asia/Dhaka time.
export const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;

export const todayInDhaka = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

export const isValidDateString = (d: string): boolean => {
  if (!DATE_RX.test(d)) return false;
  const [y, m, day] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day;
};

// 0 = Sunday ... 6 = Saturday
export const weekdayOf = (d: string): number => {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).getUTCDay();
};

export const daysInMonth = (ym: string): string[] => {
  const [y, m] = ym.split("-").map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
};
