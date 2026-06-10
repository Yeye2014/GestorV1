const fs = require('fs');

const content = fs.readFileSync('plantilla_solicitud.html', 'utf-8');

// Find all matches for class="pf ... " or id="pf..." or similar page containers
const pageDivs = [];
const pfRegex = /<div\s+[^>]*class="[^"]*\bpf\b[^"]*"[^>]*>/g;
let match;
while ((match = pfRegex.exec(content)) !== null) {
  pageDivs.push(match[0]);
}

console.log('Found page divs:', pageDivs);

// Let's also check for all divs that have id starting with "pf"
const pfIds = content.match(/id="pf\d+"/g);
console.log('Found pf IDs:', pfIds);

// Let's print all matches for page-container
const pcMatches = content.match(/id="page-container"/g);
console.log('Page container matches:', pcMatches);
