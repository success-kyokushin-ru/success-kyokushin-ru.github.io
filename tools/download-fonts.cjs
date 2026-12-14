const fs = require('fs');
(async () => {
  const url = 'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;450;500;550;600;650;700;750;800;850;900&family=Oswald:wght@500;600;700&display=swap';
  const response = await fetch(url, { headers:{ 'User-Agent':'Mozilla/5.0' } });
  if (!response.ok) throw new Error('Font CSS unavailable');
  let css = await response.text();
  const urls = [...new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)\s]+/g))];
  for (let i=0; i<urls.length; i++) {
    const r = await fetch(urls[i]); if (!r.ok) throw new Error('Font download failed');
    const name = `club-font-${i}.${urls[i].includes('.woff2') ? 'woff2' : 'ttf'}`;
    fs.writeFileSync('assets/fonts/' + name, Buffer.from(await r.arrayBuffer()));
    css = css.split(urls[i]).join('../fonts/' + name);
  }
  fs.writeFileSync('assets/fonts/fonts.css', css);
  fs.writeFileSync('assets/css/input.css', css + '\n' + fs.readFileSync('assets/css/input.css', 'utf8'));
  console.log(`Saved ${urls.length} local font files`);
})();
