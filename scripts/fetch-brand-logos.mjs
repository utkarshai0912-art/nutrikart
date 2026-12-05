import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), 'public/images/brands');
const tmpDir = '/tmp/nk_brand_logos';
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const RASTER_LOGOS = [
  {
    slug: 'optimum-nutrition',
    file: 'brand-on.webp',
    url: 'https://www.optimumnutrition.co.in/cdn/shop/files/brand_logo.jpg?v=1744639153',
  },
  {
    slug: 'muscletech',
    file: 'brand-muscletech.webp',
    url: 'https://www.muscletech.com/cdn/shop/files/muscletech-logo-blk-checkout.png?v=1695820629&width=300',
  },
  {
    slug: 'pintola',
    file: 'brand-pintola.webp',
    url: 'https://pintola.in/cdn/shop/files/Pintola_Logo_PNG_e0a75445-bd35-450f-895e-ece13c165b78_1200x.png?v=1668503333',
  },
  {
    slug: 'labrada',
    file: 'brand-labrada.webp',
    url: 'https://labradanutrition.in/cdn/shop/files/labrada-transparent-lightbkgrd_410x.png',
  },
  {
    slug: 'as-it-is',
    file: 'brand-asitis.webp',
    url: 'https://asitisnutrition.com/cdn/shop/files/AS-IT-IS_ATOM_Black_Text_Logo_Without_BG_1.png?v=1772435344&width=500',
  },
  {
    slug: 'one-science',
    file: 'brand-osn.webp',
    url: 'https://onesciencenutrition.in/cdn/shop/files/logo_2.png?v=1787253115&width=400',
  },
  {
    slug: 'bigmuscles',
    file: 'brand-bigmuscles.webp',
    url: 'https://www.bigmusclesnutrition.com/cdn/shop/files/LOGO-1200x628.png?v=1681728786&width=400',
  },
  {
    slug: 'pure-nutrition',
    file: 'brand-pure.webp',
    url: 'https://purenutrition.in/cdn/shop/files/PN_Natural_treasures_logo.webp?v=1754976988&width=400',
  },
  {
    slug: 'alpino',
    file: 'brand-alpino.webp',
    url: 'https://alpino.store/cdn/shop/files/Alpino_Logo_Og_White.png?v=1661767608',
  },
  {
    slug: 'myfitness',
    file: 'brand-myfitness.webp',
    url: 'https://myfitness.in/cdn/shop/files/MF-X-PF-New-Logo_1.png?format=webp&v=1790144172&width=600',
  },
  {
    slug: 'avvatar',
    file: 'brand-avvatar.webp',
    url: 'https://www.avvatarindia.com/assets/images/new/logo.png',
  },
  {
    slug: 'gnc',
    file: 'brand-gnc.webp',
    url: 'https://www.guardian.in/cdn/shop/files/GNC-red-logo.png?v=1738825812&width=296',
  },
  {
    slug: 'doctors-choice',
    file: 'brand-doctorschoice.webp',
    url: 'https://thedrchoice.com/cdn/shop/files/New_Project_1.png?v=1776104139&width=480',
  },
  {
    slug: 'dexter-jackson',
    file: 'brand-dexterjackson.webp',
    url: 'https://cdn.shopify.com/s/files/1/0579/9460/8813/files/DJSS_NewLogo.png?height=628&pad_color=ffffff&v=1625561640&width=1200',
  },
];

for (const item of RASTER_LOGOS) {
  const res = await fetch(item.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Failed ${item.slug}: ${res.status} ${item.url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const raw = path.join(tmpDir, `${item.slug}.img`);
  const out = path.join(outDir, item.file);
  fs.writeFileSync(raw, buf);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      raw,
      '-vf',
      "scale='min(360,iw)':'min(180,ih)':force_original_aspect_ratio=decrease",
      '-c:v',
      'libwebp',
      '-lossless',
      '0',
      '-quality',
      '88',
      out,
    ],
    { stdio: 'ignore' }
  );
  console.log(`${item.file}: ${(fs.statSync(out).size / 1024).toFixed(1)}KB`);
}

// MuscleBlaze official SVG logo
{
  const res = await fetch('https://static1.hkrtcdn.com/mbnext/static/media/logos/mb-logo.svg', {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`Failed muscleblaze SVG: ${res.status}`);
  const svg = (await res.text()).replace(/#fff/gi, '#111315');
  fs.writeFileSync(path.join(outDir, 'brand-muscleblaze.svg'), svg);
  console.log(`brand-muscleblaze.svg: ${(svg.length / 1024).toFixed(1)}KB`);
}

// Dymatize official inline SVG extracted from dymatize.com header (dark fill for light cards)
{
  const res = await fetch('https://www.dymatize.com/', { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Failed dymatize HTML: ${res.status}`);
  const html = await res.text();
  const match = html.match(/<a[^>]*class="page-header__logo"[^>]*><h1>(<svg[\s\S]*?<\/svg>)/i);
  if (!match) throw new Error('Could not find Dymatize header SVG');
  const svg = match[1]
    .replace(/fill="#fff"/gi, 'fill="#111315"')
    .replace(/<svg /, '<svg width="211" height="38" ');
  fs.writeFileSync(path.join(outDir, 'brand-dymatize.svg'), svg);
  console.log(`brand-dymatize.svg: ${(svg.length / 1024).toFixed(1)}KB`);
}

// Wellcore: official parent Wellversed wordmark SVG from wellversed.in + check if Wellcore product badge exists
{
  const res = await fetch(
    'https://wellversed.in/cdn/shop/files/logo_8c9a5eb8-66bc-4f74-94cb-5555379d90e1.svg',
    { headers: { 'User-Agent': 'Mozilla/5.0' } }
  );
  if (!res.ok) throw new Error(`Failed wellversed/wellcore SVG: ${res.status}`);
  const svg = await res.text();
  fs.writeFileSync(path.join(outDir, 'brand-wellcore.svg'), svg);
  console.log(`brand-wellcore.svg: ${(svg.length / 1024).toFixed(1)}KB`);
}

console.log('ALL_BRAND_LOGOS_DOWNLOADED');
