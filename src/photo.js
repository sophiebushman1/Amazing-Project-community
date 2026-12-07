// Shrinks a photo so it fits in browser storage (phone photos can be several MB).
// Returns a JPEG data URL about 600px wide, usually under 100 KB.
export function resizePhoto(file, maxSize = 600) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(image.src);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    image.onerror = () => reject(new Error('Could not read that photo'));
    image.src = URL.createObjectURL(file);
  });
}
