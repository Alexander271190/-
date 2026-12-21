const sharp = require('sharp');

const MAGIC = {
  'image/jpeg': [0xFF,0xD8,0xFF],
  'image/png':  [0x89,0x50,0x4E,0x47],
  'image/webp': [0x52,0x49,0x46,0x46],
  'image/gif':  [0x47,0x49,0x46]
};

function detectMime(buf) {
  for (const [mime, sig] of Object.entries(MAGIC)) {
    if (sig.every((b, i) => buf[i] === b)) {
      if (mime === 'image/webp') {
        if (!(buf[8]===0x57 && buf[9]===0x45 && buf[10]===0x42 && buf[11]===0x50)) continue;
      }
      return mime;
    }
  }
  return null;
}

async function process(buffer) {
  const mime = detectMime(buffer);
  if (!mime) throw Object.assign(new Error('Неподдерживаемый формат'), { status: 400 });
  const img = sharp(buffer, { failOn: 'error' });
  const meta = await img.metadata();
  const resized = img.resize({ width: Math.min(meta.width || 1600, 1600), withoutEnlargement: true });
  const isPng = mime === 'image/png';
  const out = isPng
    ? await resized.png({ quality: 85 }).toBuffer()
    : await resized.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const outMeta = await sharp(out).metadata();
  return { buffer: out, ext: isPng ? '.png' : '.jpg', width: outMeta.width, height: outMeta.height, mime: isPng ? 'image/png' : 'image/jpeg' };
}

module.exports = { process, detectMime };
