const { chromium } = require('playwright');
(async () => {
  const ts = process.argv.slice(2).map(Number);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type()==='error' && console.log('CONSOLE', m.text()));
  await p.goto('http://localhost:8766/index.html'); await p.evaluate(() => window.pronto);
  for (const t of ts) { await p.evaluate((t) => window.seek(t), t); await p.screenshot({ path: `pv-${t}.jpg`, type: 'jpeg', quality: 70 }); }
  await b.close();
})();
