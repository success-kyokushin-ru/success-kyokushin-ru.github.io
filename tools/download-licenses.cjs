const fs = require('fs');
(async () => {
  for (const [family, folder] of [['golos','golostext'], ['oswald','oswald']]) {
    const r = await fetch(`https://raw.githubusercontent.com/google/fonts/main/ofl/${folder}/OFL.txt`);
    if (!r.ok) throw new Error('License unavailable');
    fs.writeFileSync(`assets/fonts/LICENSE-${family}.txt`, await r.text());
  }
  fs.writeFileSync('assets/js/vendor/LICENSE-GSAP.txt', 'GSAP / ScrollTrigger 3.15.1\nCopyright GSAP / GreenSock.\nLicense: https://gsap.com/standard-license/\nOriginal license notices retained in both distributed JavaScript files.\n');
})();
