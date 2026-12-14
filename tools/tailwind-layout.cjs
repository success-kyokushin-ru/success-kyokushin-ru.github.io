// Express the inherited layout vocabulary as compiled Tailwind utilities.
// Custom illustration, palette and editorial typography remain authored CSS.
const fs = require('fs');
let css = fs.readFileSync('assets/css/input.css', 'utf8');
const utilities = {
  'display:flex;':'@apply flex;', 'display:grid;':'@apply grid;',
  'display:block;':'@apply block;', 'display:inline-flex;':'@apply inline-flex;',
  'flex-direction:column;':'@apply flex-col;', 'flex-direction:row;':'@apply flex-row;',
  'align-items:center;':'@apply items-center;', 'align-items:stretch;':'@apply items-stretch;',
  'align-items:flex-start;':'@apply items-start;', 'align-items:flex-end;':'@apply items-end;',
  'justify-content:center;':'@apply justify-center;', 'justify-content:space-between;':'@apply justify-between;',
  'justify-content:flex-end;':'@apply justify-end;',
  'position:relative;':'@apply relative;', 'position:absolute;':'@apply absolute;',
  'overflow:hidden;':'@apply overflow-hidden;', 'overflow:visible;':'@apply overflow-visible;',
  'text-align:center;':'@apply text-center;', 'text-align:left;':'@apply text-left;',
  'flex-wrap:wrap;':'@apply flex-wrap;', 'flex-wrap:nowrap;':'@apply flex-nowrap;',
  'width:100%;':'@apply w-full;', 'height:100%;':'@apply h-full;',
};
for (const [declaration, utility] of Object.entries(utilities)) {
  css = css.replace(new RegExp('(^|[;{])' + declaration, 'g'), (_, prefix) => prefix + utility);
}
// Repair partial property names from the initial mechanical pass.
css = css.replace(/(max|min)-@apply w-full;/g, '$1-width:100%;').replace(/(max|min)-@apply h-full;/g, '$1-height:100%;');
fs.writeFileSync('assets/css/input.css', css);
