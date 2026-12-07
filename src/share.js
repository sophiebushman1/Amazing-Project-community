// A share link holds the missionary's info right in the URL, so there's no server.
// Example: https://.../Amazing-Project-community/#follow=eyJ0aXRsZSI6...

const FIELDS = ['id', 'title', 'firstName', 'lastName', 'mission', 'mtcDate', 'months', 'language', 'mtc', 'address'];

export function makeShareLink(missionary) {
  const data = {};
  FIELDS.forEach((field) => {
    if (missionary[field]) data[field] = missionary[field];
  });
  const base = window.location.href.split('#')[0];
  return `${base}#follow=${encode(JSON.stringify(data))}`;
}

// Returns the missionary from a #follow= link, or null if there isn't one (or it's broken)
export function readShareLink() {
  const match = window.location.hash.match(/^#follow=(.+)$/);
  if (!match) return null;
  try {
    const missionary = JSON.parse(decode(match[1]));
    const required = ['id', 'title', 'firstName', 'lastName', 'mission', 'mtcDate', 'months'];
    if (required.some((field) => !missionary[field])) return null;
    return { ...missionary, months: Number(missionary.months) };
  } catch {
    return null;
  }
}

export function clearShareLink() {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}

// base64 that's safe in a URL and handles letters like ã and é
function encode(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(text) {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
