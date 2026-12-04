import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), 'public/images');
fs.mkdirSync(outDir, { recursive: true });

function renderTubSvg(opts: {
  label: string;
  sublabel: string;
  brand: string;
  accent: string;
  shape: 'tub' | 'pouch' | 'bottle' | 'jar';
}): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const body =
    opts.shape === 'pouch'
      ? `<path d="M170 95 L430 95 L450 495 Q450 515 430 515 L170 515 Q150 515 150 495 Z" fill="#1A1D21" stroke="#2D3138" stroke-width="2"/>
         <rect x="170" y="95" width="260" height="24" rx="4" fill="#252930"/>
         <rect x="165" y="185" width="270" height="215" rx="6" fill="#111315" stroke="${opts.accent}" stroke-width="2"/>`
      : opts.shape === 'bottle'
      ? `<rect x="245" y="75" width="110" height="44" rx="8" fill="#252930"/>
         <path d="M235 120 L365 120 L395 180 L395 495 Q395 515 375 515 L225 515 Q205 515 205 495 L205 180 Z" fill="#1A1D21" stroke="#2D3138" stroke-width="2"/>
         <rect x="205" y="210" width="190" height="210" fill="#111315" stroke="${opts.accent}" stroke-width="2"/>`
      : `<rect x="185" y="76" width="230" height="44" rx="8" fill="#252930" stroke="#363B44" stroke-width="2"/>
         <rect x="155" y="118" width="290" height="395" rx="22" fill="#1A1D21" stroke="#2D3138" stroke-width="2"/>
         <rect x="155" y="175" width="290" height="245" fill="#111315"/>
         <rect x="155" y="175" width="290" height="6" fill="${opts.accent}"/>
         <rect x="155" y="414" width="290" height="6" fill="${opts.accent}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="#F6F7F5"/>
  <ellipse cx="300" cy="526" rx="165" ry="18" fill="#111315" opacity="0.12"/>
  ${body}
  <text x="300" y="240" text-anchor="middle" fill="${opts.accent}" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="700" letter-spacing="3">${esc(
    opts.brand.toUpperCase()
  )}</text>
  <text x="300" y="295" text-anchor="middle" fill="#FFFFFF" font-family="Inter, system-ui, sans-serif" font-size="28" font-weight="800">${esc(
    opts.label
  )}</text>
  <text x="300" y="335" text-anchor="middle" fill="#8B9098" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="500">${esc(
    opts.sublabel
  )}</text>
  <rect x="235" y="365" width="130" height="28" rx="14" fill="${opts.accent}" opacity="0.16"/>
  <text x="300" y="384" text-anchor="middle" fill="${opts.accent}" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700">SEALED STOCK</text>
</svg>`;
}

const products: Array<[string, Parameters<typeof renderTubSvg>[0]]> = [
  ['prod-whey-mb.svg', { brand: 'MuscleBlaze', label: 'BIOZYME WHEY', sublabel: 'Performance Concentrate', accent: '#C6F36B', shape: 'tub' }],
  ['prod-whey-on.svg', { brand: 'Optimum Nutrition', label: 'GOLD STANDARD', sublabel: '100% Whey Protein', accent: '#E5B84B', shape: 'tub' }],
  ['prod-whey-atom.svg', { brand: 'AS-IT-IS', label: 'ATOM WHEY', sublabel: '1 kg Pack', accent: '#C6F36B', shape: 'pouch' }],
  ['prod-whey-osn.svg', { brand: 'One Science', label: 'NITRA WHEY', sublabel: 'European Series', accent: '#6BD4F3', shape: 'tub' }],
  ['prod-whey-dymatize.svg', { brand: 'Dymatize', label: 'ELITE 100%', sublabel: '2.27 kg / 5 lbs', accent: '#6BD4F3', shape: 'tub' }],
  ['prod-whey-iso100.svg', { brand: 'Dymatize', label: 'ISO100', sublabel: 'Hydrolyzed Isolate', accent: '#F38B6B', shape: 'tub' }],
  ['prod-creatine-wellcore.svg', { brand: 'Wellcore', label: 'PURE CREATINE', sublabel: 'Micronised Monohydrate', accent: '#C6F36B', shape: 'jar' }],
  ['prod-creatine-mb.svg', { brand: 'MuscleBlaze', label: 'CreAMP', sublabel: 'Micronised Creatine', accent: '#C6F36B', shape: 'jar' }],
  ['prod-creatine-mt.svg', { brand: 'MuscleTech', label: 'PLATINUM 100%', sublabel: '400 g Creatine', accent: '#6BD4F3', shape: 'jar' }],
  ['prod-pre-karnage.svg', { brand: 'Bigmuscles', label: 'KARNAGE', sublabel: '60 Servings Pre-Workout', accent: '#F36B6B', shape: 'jar' }],
  ['prod-gainer-labrada.svg', { brand: 'Labrada', label: 'SUPER MASS', sublabel: 'High-Calorie Gainer', accent: '#E5B84B', shape: 'pouch' }],
  ['prod-gainer-mb.svg', { brand: 'MuscleBlaze', label: 'MASS GAINER XXL', sublabel: '1 kg Chocolate', accent: '#C6F36B', shape: 'pouch' }],
  ['prod-omega-mb.svg', { brand: 'MuscleBlaze', label: 'OMEGA 3', sublabel: '60 Softgels · 1000mg', accent: '#E5B84B', shape: 'bottle' }],
  ['prod-multi-mb.svg', { brand: 'MuscleBlaze', label: 'MB-VITE', sublabel: '60 Daily Tablets', accent: '#C6F36B', shape: 'bottle' }],
  ['prod-oats-pintola.svg', { brand: 'Pintola', label: 'PROTEIN OATS', sublabel: '25g Protein · 1 kg', accent: '#E5B84B', shape: 'pouch' }],
  ['prod-muesli-pintola.svg', { brand: 'Pintola', label: 'PROTEIN MUESLI', sublabel: 'Dark Choco & Cranberry', accent: '#F38B6B', shape: 'pouch' }],
  ['prod-bcaa-pure.svg', { brand: 'Pure Nutrition', label: 'BCAA POWDER', sublabel: 'Intra-Workout Recovery', accent: '#6BD4F3', shape: 'jar' }],
  ['cat-whey.svg', { brand: 'Category', label: 'WHEY PROTEIN', sublabel: 'Concentrate & Isolate', accent: '#C6F36B', shape: 'tub' }],
  ['cat-gainer.svg', { brand: 'Category', label: 'MASS GAINER', sublabel: 'Calorie & Mass Support', accent: '#E5B84B', shape: 'pouch' }],
  ['cat-preworkout.svg', { brand: 'Category', label: 'PRE-WORKOUT', sublabel: 'Session Energy & Focus', accent: '#F36B6B', shape: 'jar' }],
  ['cat-creatine.svg', { brand: 'Category', label: 'CREATINE', sublabel: 'Micronised Monohydrate', accent: '#C6F36B', shape: 'jar' }],
  ['cat-amino.svg', { brand: 'Category', label: 'AMINO ACIDS', sublabel: 'BCAA & Recovery', accent: '#6BD4F3', shape: 'jar' }],
  ['cat-vitamins.svg', { brand: 'Category', label: 'VITAMINS', sublabel: 'Omega-3 & Multivitamins', accent: '#E5B84B', shape: 'bottle' }],
  ['cat-oats.svg', { brand: 'Category', label: 'OATS & MUESLI', sublabel: 'High-Protein Foods', accent: '#F38B6B', shape: 'pouch' }],
  ['cat-recovery.svg', { brand: 'Category', label: 'RECOVERY', sublabel: 'Performance & Joint Care', accent: '#C6F36B', shape: 'bottle' }],
];

function minifySvg(svg: string): string {
  return svg.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
}

for (const [file, opts] of products) {
  fs.writeFileSync(path.join(outDir, file), minifySvg(renderTubSvg(opts)));
}

const brandSlugs: Array<[string, string]> = [
  ['brand-muscleblaze.svg', 'MUSCLEBLAZE'],
  ['brand-on.svg', 'OPTIMUM NUTRITION'],
  ['brand-muscletech.svg', 'MUSCLETECH'],
  ['brand-dymatize.svg', 'DYMATIZE'],
  ['brand-pintola.svg', 'PINTOLA'],
  ['brand-wellcore.svg', 'WELLCORE'],
  ['brand-labrada.svg', 'LABRADA'],
  ['brand-asitis.svg', 'AS-IT-IS'],
  ['brand-osn.svg', 'ONE SCIENCE'],
  ['brand-bigmuscles.svg', 'BIGMUSCLES'],
  ['brand-pure.svg', 'PURE NUTRITION'],
];

for (const [file, name] of brandSlugs) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" width="320" height="120">
    <rect width="320" height="120" rx="12" fill="#1A1D21"/>
    <text x="160" y="66" text-anchor="middle" fill="#FFFFFF" font-family="Inter, system-ui, sans-serif" font-size="20" font-weight="800" letter-spacing="2">${name}</text>
  </svg>`;
  fs.writeFileSync(path.join(outDir, file), minifySvg(svg));
}

console.log(`Generated ${products.length + brandSlugs.length} studio product, category, and brand SVGs.`);
