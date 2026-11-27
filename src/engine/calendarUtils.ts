import { ScheduledEvent, ScheduledEventType } from '../types/game';

export const INITIAL_GAME_DATE = '2026-01-05'; // Senin, 5 Januari 2026

const INDO_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const INDO_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseIsoUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseIsoUtc(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function diffDays(fromStr: string, toStr: string): number {
  const from = parseIsoUtc(fromStr).getTime();
  const to = parseIsoUtc(toStr).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

export function formatIndoDate(dateStr: string): string {
  const dt = parseIsoUtc(dateStr);
  const dayName = INDO_DAYS[dt.getUTCDay()];
  const dayNum = dt.getUTCDate();
  const monthName = INDO_MONTHS[dt.getUTCMonth()];
  const year = dt.getUTCFullYear();
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

export function formatShortDate(dateStr: string): string {
  const dt = parseIsoUtc(dateStr);
  return `${dt.getUTCDate()} ${INDO_MONTHS[dt.getUTCMonth()]}`;
}

export function getDefaultEventName(type: ScheduledEventType, promoShort: string, index = 1): string {
  if (type === 'PPV') {
    const ppvNames = ['TAKHTA NUSANTARA', 'GELORA BINTANG', 'BADAI KANVAS', 'MALAM JUARA'];
    return `${promoShort} PPV: ${ppvNames[(index - 1) % ppvNames.length]}`;
  }
  if (type === 'House Show') {
    return `${promoShort} House Show Tur #${index}`;
  }
  return `${promoShort} Weekly Show #${index}`;
}

export function createDefaultSchedule(startDate: string, promoShort: string): ScheduledEvent[] {
  // Weekly Show at day +4 (Jumat/Sabtu), House Show at week 2 midweek, Weekly Shows, PPV at week 4!
  return [
    {
      id: 'ev-init-1',
      date: addDays(startDate, 4), // Jum 9 Jan
      type: 'Weekly Show',
      name: getDefaultEventName('Weekly Show', promoShort, 1),
      completed: false,
    },
    {
      id: 'ev-init-2',
      date: addDays(startDate, 8), // Sel 13 Jan
      type: 'House Show',
      name: getDefaultEventName('House Show', promoShort, 1),
      completed: false,
    },
    {
      id: 'ev-init-3',
      date: addDays(startDate, 11), // Jum 16 Jan
      type: 'Weekly Show',
      name: getDefaultEventName('Weekly Show', promoShort, 2),
      completed: false,
    },
    {
      id: 'ev-init-4',
      date: addDays(startDate, 18), // Jum 23 Jan
      type: 'Weekly Show',
      name: getDefaultEventName('Weekly Show', promoShort, 3),
      completed: false,
    },
    {
      id: 'ev-init-5',
      date: addDays(startDate, 25), // Jum 30 Jan
      type: 'PPV',
      name: getDefaultEventName('PPV', promoShort, 1),
      completed: false,
    },
  ];
}

export function getUpcomingEvents(schedule: ScheduledEvent[], currentDate: string): ScheduledEvent[] {
  return [...schedule]
    .filter((e) => !e.completed && diffDays(currentDate, e.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getNextScheduledEvent(schedule: ScheduledEvent[], currentDate: string): ScheduledEvent | undefined {
  return getUpcomingEvents(schedule, currentDate)[0];
}
