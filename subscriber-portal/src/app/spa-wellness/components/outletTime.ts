// datetime-local memakai jam dinding outlet, walaupun perangkat kasir berada di zona lain.
export function localTime(value: Date | string, timeZone: string) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(date);
  return parts.replace(' ', 'T');
}

export function instant(local: string, timeZone: string) {
  const target = Date.parse(local + 'Z');
  let result = target;
  for (let i = 0; i < 3; i++) {
    const wall = localTime(new Date(result), timeZone);
    const difference = target - Date.parse(wall + 'Z');
    if (!difference) return new Date(result).toISOString();
    result += difference;
  }
  throw new Error('Jam ini tidak tersedia di zona waktu outlet.');
}

export function shiftDate(day: string, step: number) {
  const date = new Date(day + 'T12:00Z');
  date.setUTCDate(date.getUTCDate() + step);
  return date.toISOString().slice(0, 10);
}
