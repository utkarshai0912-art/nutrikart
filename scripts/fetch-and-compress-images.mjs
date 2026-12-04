import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), 'public/images/real');
const tmpDir = '/tmp/nk_raw_imgs';
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const ASSETS = [
  // Products
  { name: 'prod-whey-mb', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/71VnwikGbSL._SL1500.jpg?v=1764255238' },
  { name: 'prod-whey-on', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/61CjvZy74_L._SL1500.jpg?v=1764255260' },
  { name: 'prod-whey-atom', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/71dgycc8LHL._SL1500.jpg?v=1763714875' },
  { name: 'prod-whey-osn', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/2Lb_-_Nitra_Whey_-_Chocolate_Milk_-_Front_1.webp?v=1764485741' },
  { name: 'prod-whey-dymatize', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/71mpF2JRJBL._SL1500.jpg?v=1763909717' },
  { name: 'prod-whey-iso100', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/61Dq5srrQyL._SL1080.jpg?v=1764234279' },
  { name: 'prod-creatine-wellcore', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/51Q7205BN7L._SL1200.jpg?v=1763734805' },
  { name: 'prod-creatine-mb', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/711l1FkCLaL._SL1500.jpg?v=1763714151' },
  { name: 'prod-creatine-mt', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/514OQCvZ0sL._SL1000.jpg?v=1764336354' },
  { name: 'prod-pre-karnage', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/61LEmY41UjL._SL1200.jpg?v=1765725313' },
  { name: 'prod-gainer-labrada', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/7114mdH-Q4L._SL1500.jpg?v=1764255658' },
  { name: 'prod-gainer-mb', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/71c5-Z2wdZL._SL1500.jpg?v=1765033433' },
  { name: 'prod-omega-mb', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/613fd-M1gWL._SL1500.jpg?v=1765034203' },
  { name: 'prod-multi-mb', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/61CVm4xU1SL._SL1500.jpg?v=1765035364' },
  { name: 'prod-oats-pintola', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/Picsart_26-03-27_20-11-51-186.jpg?v=1774622990' },
  { name: 'prod-muesli-pintola', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/81H-3C8bKkL._SL1500.jpg?v=1764235857' },
  { name: 'prod-bcaa-pure', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/71rzMa-N3ZL._SL1500.jpg?v=1764332622' },
  // Real Category Collection Images from nutrikart.co.in
  { name: 'cat-whey', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/71Pu815R2QL._SL1500.jpg?v=1766909373' },
  { name: 'cat-gainer', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/6_84457b69-99bb-4595-bae7-05435546bc2c.jpg?v=1766909641' },
  { name: 'cat-preworkout', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/5_20251222_003531_0001.jpg?v=1766909690' },
  { name: 'cat-amino', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/8.jpg?v=1766909572' },
  { name: 'cat-creatine', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/7_5b531a8c-084c-4e06-b7aa-a114490e87a1.jpg?v=1766909605' },
  { name: 'cat-vitamins', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/9.jpg?v=1766909664' },
  { name: 'cat-oats', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/collections/17.jpg?v=1766909725' },
  { name: 'cat-recovery', url: 'https://cdn.shopify.com/s/files/1/0992/8117/4609/files/71W8OZRu89L._SL1500.jpg?v=1764337215' },
];

let totalRaw = 0;
let totalCompressed = 0;

for (const asset of ASSETS) {
  const res = await fetch(asset.url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${asset.name}: ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  totalRaw += buf.length;

  const isWebpInput = asset.url.includes('.webp');
  const rawPath = path.join(tmpDir, `${asset.name}.${isWebpInput ? 'webp' : 'jpg'}`);
  const outPath = path.join(outDir, `${asset.name}.webp`);
  fs.writeFileSync(rawPath, buf);

  // Resize to max 720px & compress to WebP quality 78 using ffmpeg
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawPath,
      '-vf',
      "scale='min(720,iw)':'min(720,ih)':force_original_aspect_ratio=decrease",
      '-c:v',
      'libwebp',
      '-quality',
      '78',
      '-compression_level',
      '6',
      outPath,
    ],
    { stdio: 'ignore' }
  );

  const outSize = fs.statSync(outPath).size;
  totalCompressed += outSize;
  const pct = (((buf.length - outSize) / buf.length) * 100).toFixed(1);
  console.log(`${asset.name}.webp: ${(buf.length / 1024).toFixed(1)}KB -> ${(outSize / 1024).toFixed(1)}KB (-${pct}%)`);
}

console.log(
  `TOTAL: ${(totalRaw / 1024).toFixed(1)}KB -> ${(totalCompressed / 1024).toFixed(1)}KB (-${(
    ((totalRaw - totalCompressed) / totalRaw) *
    100
  ).toFixed(1)}%)`
);
