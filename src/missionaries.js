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

  // Smaller milestones while they're out, in date order
  const extras = getFunMilestones(missionary).map((milestone) => ({
    ...milestone,
    detail: formatDate(milestone.date),
    state: now >= milestone.date ? 'done' : 'upcoming',
    small: true,
  }));

  // The first one that hasn't happened yet gets highlighted
  const nextExtra = extras.find((milestone) => milestone.state === 'upcoming');
  if (nextExtra && reportedToMtc) {
    nextExtra.state = 'next';
    nextExtra.detail += ` · ${daysUntil(nextExtra.date, now)} days`;
  }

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
    ...extras,
    {
      title: 'Home',
      detail: `${isHome ? 'Came' : 'Comes'} home ${formatDate(home)}`,
      state: isHome ? 'done' : 'upcoming',
    },
  ];
}

// Halfway, one year, 100 days left, plus the Christmas and Mother's Day calls home
export function getFunMilestones(missionary) {
  const mtc = parseDate(missionary.mtcDate);
  const home = getReturnDate(missionary);
  if (!mtc || !home) return [];

  const dayMs = 1000 * 60 * 60 * 24;
  const milestones = [
    { title: 'Halfway there', date: new Date(mtc.getTime() + (home - mtc) / 2) },
    { title: '100 days left', date: new Date(home.getTime() - 100 * dayMs) },
  ];

  // On a 24-month mission one year out is the halfway point, so only show it for other lengths
  if (missionary.months > 12 && missionary.months !== 24) {
    milestones.push({
      title: 'One year out',
      date: new Date(mtc.getFullYear() + 1, mtc.getMonth(), mtc.getDate()),
    });
  }

  for (let year = mtc.getFullYear(); year <= home.getFullYear(); year++) {
    milestones.push({ title: 'Christmas call home', date: new Date(year, 11, 25) });
    milestones.push({ title: "Mother's Day call home", date: mothersDay(year) });
  }

  return milestones
    .map((milestone) => ({ ...milestone, date: startOfDay(milestone.date) }))
    .filter((milestone) => milestone.date > mtc && milestone.date < home)
    .sort((a, b) => a.date - b.date);
}

// Second Sunday in May
function mothersDay(year) {
  const mayFirst = new Date(year, 4, 1);
  const firstSunday = 1 + ((7 - mayFirst.getDay()) % 7);
  return new Date(year, 4, firstSunday + 7);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
