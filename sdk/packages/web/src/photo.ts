/** The longest side a photo is sent at, in pixels: enough to recognise a product by. */
const MAX_SIDE = 1600;
/** Your server route takes about 900 KB of base64. */
const MAX_LENGTH = 800_000;

/** A picked, dropped or pasted picture as a JPEG data URL small enough to send, or null when the browser can't open it. */
export async function shrinkPhoto(file: Blob): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    for (let side = MAX_SIDE; side > 300; side *= 0.7) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, img.naturalWidth * scale);
      canvas.height = Math.max(1, img.naturalHeight * scale);
      // JPEG has no transparency: a cut-out product gets a white background, not a black one.
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.82);
      if (data.length < MAX_LENGTH) return data;
    }
  } catch {
    // Not a picture, or a kind this browser can't open.
  } finally {
    URL.revokeObjectURL(url);
  }
  return null;
}
