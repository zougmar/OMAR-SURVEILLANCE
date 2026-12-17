const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function sniffedType(bytes) {
  if (bytes.length < 12) return '';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  const head = String.fromCharCode(...bytes.slice(0, 4));
  const brand = String.fromCharCode(...bytes.slice(8, 12));
  if (head === 'RIFF' && brand === 'WEBP') return 'image/webp';
  return '';
}

export async function readImageFile(file) {
  if (!file) return null;
  const bytes = await file.arrayBuffer();
  const type = sniffedType(new Uint8Array(bytes));
  if (!type) return { error: 'type' };
  if (bytes.byteLength > MAX_IMAGE_BYTES) return { error: 'size' };
  const extension = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const name = /\.(jpe?g|png|webp)$/i.test(file.name || '') ? file.name : `photo.${extension}`;
  return { file: new File([bytes], name, { type }) };
}
