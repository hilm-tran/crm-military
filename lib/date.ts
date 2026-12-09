// App-wide date display format: dd/mm/yyyy (and dd/mm/yyyy HH:mm[:ss] for timestamps).

const pad = (n: number) => String(n).padStart(2, "0");

// "YYYY-MM-DD" is a calendar date, not an instant: parse it as local so it
// never shifts a day when the browser's timezone is behind UTC.
function toDate(value: string): Date | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const d = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3]),
      )
    : new Date(value);

  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = toDate(value);

  if (!d) return value;

  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatDateTime(
  value?: string | null,
  withSeconds = false,
): string {
  if (!value) return "—";
  const d = toDate(value);

  if (!d) return value;

  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}${withSeconds ? `:${pad(d.getSeconds())}` : ""}`;

  return `${formatDate(value)} ${time}`;
}
