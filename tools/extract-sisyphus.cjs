// Author-time extraction only. The published site needs no decoder or Node.js.
const fs = require('fs');
const sharp = require('sharp');
(async () => {
  const file = 'assets/gifs/' + fs.readdirSync('assets/gifs').find(f => f.endsWith('.gif'));
  const { data, info } = await sharp(file, { animated: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const height = info.pageHeight || info.height;
  const count = info.height / height;
  const size = info.width * height * info.channels;
  fs.mkdirSync('assets/gifs/sisyphus-frames', { recursive: true });
  for (let i = 0; i < count; i++) {
    await sharp(data.subarray(i * size, (i + 1) * size), { raw: { width: info.width, height, channels: info.channels } }).webp({ lossless:true }).toFile(`assets/gifs/sisyphus-frames/${String(i).padStart(3, '0')}.webp`);
  }
  fs.writeFileSync('data/sisyphus.js', `// Frames extracted losslessly from the user-supplied GIF.\nwindow.USPEH_SISYPHUS = { count: ${count}, width: ${info.width}, height: ${height}, path: 'assets/gifs/sisyphus-frames/' };\n`);
  console.log({ count, width:info.width, height });
})();
