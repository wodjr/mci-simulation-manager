export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const MAX_IMAGE_DIMENSION = 800;
const IMAGE_QUALITY = 0.8;

// Casualty photos are shown as small thumbnails/avatars, but uploads can arrive
// at full camera resolution (multi-MB). Every casualty list fetch pulls every
// photo over the network, so an unscaled upload here bloats that payload for
// every future page load, not just this one - downscale before storing.
export async function readImageFileAsCompressedDataUrl(file: File): Promise<string> {
  const originalDataUrl = await readFileAsDataUrl(file);

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read image.'));
    img.src = originalDataUrl;
  });

  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.width, image.height));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return originalDataUrl;

  ctx.drawImage(image, 0, 0, width, height);
  const compressed = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);

  return compressed.length < originalDataUrl.length ? compressed : originalDataUrl;
}
