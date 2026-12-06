export const coverColors = {
  petrol: "Petrolio", terracotta: "Terracotta", navy: "Blu notte",
  olive: "Oliva", lavender: "Lavanda", earth: "Terra"
};
const colors = Object.keys(coverColors);
const photoPrefix = "data:image/jpeg;base64,";
export const PHOTO_MAX_BYTES = 60 * 1024;
export const PHOTO_MAX_LENGTH = photoPrefix.length + Math.ceil(PHOTO_MAX_BYTES / 3) * 4;

export function defaultCoverColor(id) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(31, hash) + char.codePointAt(0)) >>> 0;
  return colors[hash % colors.length];
}

export function validCoverPhoto(photo) {
  return typeof photo === "string" && photo.length <= PHOTO_MAX_LENGTH &&
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo) && (photo.length - photoPrefix.length) % 4 === 0;
}

export function tripCover(trip) {
  const { color, photo } = trip.cover || {};
  return {
    color: Object.hasOwn(coverColors, color) ? color : defaultCoverColor(trip.id),
    photo: validCoverPhoto(photo) ? photo : ""
  };
}

export async function compressTripPhoto(file) {
  const rejected = () => new Error("Scegli una foto JPEG, PNG o WebP valida.");
  if (!file || !file.size) throw rejected();
  if (file.size > 30 * 1024 * 1024) throw new Error("La foto è troppo grande. Scegline una sotto i 30 MB.");
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = (offset, tag) => [...tag].every((char, index) => header[offset + index] === char.charCodeAt(0));
  const isImage = header[0] === 255 && header[1] === 216 && header[2] === 255 ||
    header[0] === 137 && matches(1, "PNG") || matches(0, "RIFF") && matches(8, "WEBP");
  if (!isImage) throw rejected();

  const objectURL = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = objectURL;
    try { await image.decode(); } catch { throw rejected(); }
    const { naturalWidth, naturalHeight } = image;
    if (!naturalWidth || !naturalHeight || naturalWidth * naturalHeight > 50_000_000) {
      throw new Error("Le dimensioni della foto sono troppo grandi.");
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Questo browser non riesce a preparare la foto.");
    for (const side of [800, 640, 480, 320, 240]) {
      const scale = Math.min(1, side / Math.max(naturalWidth, naturalHeight));
      canvas.width = Math.max(1, Math.round(naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(naturalHeight * scale));
      context.fillStyle = "#f8f5ee";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [.84, .72, .6, .48]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
        if (!blob || blob.type !== "image/jpeg" || blob.size > PHOTO_MAX_BYTES) continue;
        const photo = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (validCoverPhoto(photo)) return { photo, bytes: blob.size, width: canvas.width, height: canvas.height };
      }
    }
    throw new Error("Non è stato possibile ridurre la foto abbastanza. Prova con un’altra.");
  } finally {
    URL.revokeObjectURL(objectURL);
  }
}
