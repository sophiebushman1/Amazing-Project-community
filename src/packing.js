// A starting packing list every missionary gets. They can add, remove and check things off.
export const standardPackingList = [
  'Scriptures',
  'Preach My Gospel',
  'Journal',
  'Suits or skirts',
  'White shirts or blouses',
  'Ties',
  'Dress shoes',
  'Walking shoes',
  'Socks',
  'Sweaters',
  'Coat or rain jacket',
  'Umbrella',
  'Pajamas',
  'Exercise clothes',
  'Toiletries',
  'Medications',
  'Passport or ID',
  'Sewing kit',
  'Family photos',
  'Luggage tags',
];

export function getPackingList(missionary) {
  if (!missionary.packing) {
    missionary.packing = standardPackingList.map((text) => ({ id: crypto.randomUUID(), text, packed: false }));
  }
  return missionary.packing;
}

export function isAllPacked(list) {
  return list.length > 0 && list.every((item) => item.packed);
}
