// Finds roughly where a mission is using OpenStreetMap's free place search (Nominatim).
// Mission boundaries aren't public, so this finds the city/area the mission is named after.

const DIRECTIONS = new Set([
  'north', 'south', 'east', 'west', 'central',
  'northeast', 'northwest', 'southeast', 'southwest',
  'norte', 'sur', 'este', 'oeste', 'centro', 'nord', 'sud', 'ouest', 'est',
]);

// "Brazil Recife North Mission" -> ["Brazil Recife", "Brazil"]
export function placeQueries(missionName) {
  const words = missionName
    .replace(/\bmission\b/gi, '')
    .split(/\s+/)
    .filter((word) => word && !DIRECTIONS.has(word.toLowerCase()));
  const queries = [words.join(' '), words.slice(0, 2).join(' '), words[0]];
  return [...new Set(queries.filter(Boolean))];
}

export async function findMissionPlace(missionName) {
  for (const query of placeQueries(missionName)) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) continue;
    const [place] = await response.json();
    if (place) {
      const [south, north, west, east] = place.boundingbox.map(Number);
      return { lat: Number(place.lat), lon: Number(place.lon), south, north, west, east };
    }
  }
  return null;
}

// Embedded OpenStreetMap with a pin. Zooms out a bit so you can see the area around a city.
export function mapEmbedUrl(place) {
  const pad = 1;
  const south = Math.min(place.south, place.lat - pad);
  const north = Math.max(place.north, place.lat + pad);
  const west = Math.min(place.west, place.lon - pad);
  const east = Math.max(place.east, place.lon + pad);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${west},${south},${east},${north}&layer=mapnik&marker=${place.lat},${place.lon}`;
}

export function googleMapsUrl(place) {
  return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lon}`;
}
