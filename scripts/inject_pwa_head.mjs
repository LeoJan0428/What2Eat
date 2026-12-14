import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const indexPath = path.join(distDir, 'index.html');
const iconSrc = path.join(rootDir, 'assets', 'icon.png');
const iconDest = path.join(distDir, 'icon.png');
const manifestPath = path.join(distDir, 'manifest.json');

if (!fs.existsSync(indexPath)) {
  throw new Error(`Missing exported web entry: ${indexPath}`);
}

if (fs.existsSync(iconSrc)) {
  fs.copyFileSync(iconSrc, iconDest);
}

const manifest = {
  name: 'What2Eat 外食決策所',
  short_name: 'What2Eat',
  description: '30 秒解決今天吃什麼：任意地點快篩、二選一淘汰賽、命運輪盤與回訪集星卡。',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#FFF8EB',
  theme_color: '#FFF8EB',
  lang: 'zh-Hant',
  icons: [
    {
      src: '/icon.png',
      sizes: '1024x1024',
      type: 'image/png',
      purpose: 'any maskable',
    },
  ],
};

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace(/<html(\s+lang="[^"]*")?/i, '<html lang="zh-Hant"');

const pwaHeadTags = [
  '  <link rel="manifest" href="/manifest.json" />',
  '  <meta name="theme-color" content="#FFF8EB" />',
  '  <meta name="mobile-web-app-capable" content="yes" />',
  '  <meta name="apple-mobile-web-app-capable" content="yes" />',
  '  <meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '  <meta name="apple-mobile-web-app-title" content="What2Eat" />',
  '  <link rel="apple-touch-icon" href="/icon.png" />',
].join('\n');

if (!html.includes('href="/manifest.json"')) {
  html = html.replace('</head>', `${pwaHeadTags}\n</head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
}

console.log('[PWA] Injected manifest.json, icon.png, and iOS/Android standalone meta tags into dist/');
