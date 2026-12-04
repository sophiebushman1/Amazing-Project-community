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

export function fullName(missionary) {
  return `${missionary.title} ${missionary.firstName} ${missionary.lastName}`;
}

// How far through the mission they are, from the MTC date to coming home (0 to 100)
export function getProgress(missionary, now = new Date()) {
  const start = parseDate(missionary.mtcDate);
  const end = getReturnDate(missionary);
  if (!start || !end || now <= start) return 0;
  if (now >= end) return 100;
  return Math.round(((now - start) / (end - start)) * 100);
}

// The steps of a mission, each marked done, current or upcoming
export function getTimeline(missionary, now = new Date()) {
  const mtc = parseDate(missionary.mtcDate);
  const home = getReturnDate(missionary);
  const reportedToMtc = now >= mtc;
  const isHome = now >= home;

  return [
    { title: 'Called', detail: `Called to the ${missionary.mission}`, state: 'done' },
    {
      title: 'MTC',
      detail: `${reportedToMtc ? 'Reported' : 'Reports'} ${formatDate(mtc)}`,
      state: reportedToMtc ? 'done' : 'current',
    },
    {
      title: 'In the field',
      detail: `${missionary.months}-month mission`,
      state: isHome ? 'done' : reportedToMtc ? 'current' : 'upcoming',
    },
    {
      title: 'Home',
      detail: `${isHome ? 'Came' : 'Comes'} home ${formatDate(home)}`,
      state: isHome ? 'done' : 'upcoming',
    },
  ];
}
