// Зменшити фото перед відправкою: з телефона воно важить кілька мегабайтів.
// Перемальовування заодно прибирає з файла приховані дані, зокрема місце зйомки.

/** side — більший бік у пікселях, limit — скільки байтів щонайбільше приймає база. */
export async function shrink(file, { side = 1400, limit = 1.4e6, start = .82 } = {}) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  const pack = (type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  let blob;
  for (const [scale, quality] of [[1, start], [1, .6], [1, .4], [.7, .4], [.5, .4]]) {
    const k = Math.min(1, side / Math.max(bitmap.width, bitmap.height)) * scale;
    canvas.width = Math.round(bitmap.width * k);
    canvas.height = Math.round(bitmap.height * k);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await pack('image/webp', quality);
    if (blob?.type !== 'image/webp') blob = await pack('image/jpeg', quality);     // Safari не вміє записувати webp
    if (blob.size < limit) break;
  }
  return blob;
}
