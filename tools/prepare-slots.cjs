const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/data-src="([^"]+)"/g, (match, file) => fs.existsSync(decodeURIComponent(file)) ? match : `data-photo-slot="${file}"`);
fs.writeFileSync('index.html', html);
