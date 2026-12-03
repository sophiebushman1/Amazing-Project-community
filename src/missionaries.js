// Missionaries are saved in this browser for now.
const STORAGE_KEY = 'missionaries';

export function loadMissionaries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveMissionaries(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// "2027-03-04" -> a Date at local midnight (new Date("2027-03-04") would use UTC and can land on the day before)
export function parseDate(text) {
  if (!text) return null;
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function getReturnDate(missionary) {
  const mtc = parseDate(missionary.mtcDate);
  if (!mtc) return null;
  return new Date(mtc.getFullYear(), mtc.getMonth() + Number(missionary.months), mtc.getDate());
}

export function shortName(missionary) {
  return `${missionary.title} ${missionary.lastName}`;
}

export function formatDate(date) {
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// The next thing they're counting down to: the MTC until they report, then home.
export function getNextMilestone(missionary, now = new Date()) {
  const mtc = parseDate(missionary.mtcDate);
  if (mtc && mtc > now) return { label: 'the MTC', date: mtc };
  const home = getReturnDate(missionary);
  if (home && home > now) return { label: 'home', date: home };
  return null;
}

// Whole days left, counting from midnight today so it ticks over at midnight
export function daysUntil(date, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((date - today) / (1000 * 60 * 60 * 24));
}
