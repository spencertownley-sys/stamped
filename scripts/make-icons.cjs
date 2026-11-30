// Renders PNG app icons and the Open Graph image from SVG/HTML. Run: node scripts/make-icons.cjs
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const svg = fs.readFileSync(path.join(root, "public/icon.svg"), "utf8");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, size, pad] of [["icon-192", 192, 0], ["icon-512", 512, 0], ["icon-maskable-512", 512, 60], ["apple-touch-icon", 180, 0]]) {
    await p.setViewportSize({ width: size, height: size });
    const inner = size - pad * 2;
    await p.setContent(`<body style="margin:0;background:#5b1a24;display:grid;place-items:center;width:${size}px;height:${size}px">${svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `)}</body>`);
    await p.screenshot({ path: path.join(root, `public/icons/${name}.png`) });
  }
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Courier+Prime:wght@700&family=Inter:wght@500&display=swap" rel="stylesheet"></head>
  <body style="margin:0;width:1200px;height:630px;background:#f6f1e6;font-family:Inter;color:#1a2238;position:relative;overflow:hidden;background-image:repeating-linear-gradient(0deg,transparent 0 31px,rgba(26,34,56,.05) 31px 32px)">
  <div style="position:absolute;left:0;top:0;bottom:0;width:430px;background:#5b1a24;color:#f3e3c3;padding:60px;box-sizing:border-box">
   <div style="font:800 76px 'Barlow Condensed';letter-spacing:4px">STAMPED</div>
   <div style="font:500 30px Inter;margin-top:16px;line-height:1.3">Count the countries you've been to.</div>
   <div style="font:500 22px Inter;margin-top:120px;opacity:.85">Map · List · Swipe · Globe</div></div>
  ${[["FRANCE","2015","#c4372c",-10,520,70],["JAPAN","2019","#2457a6",8,800,60],["PERU","2022","#1f5f45",-6,960,250],["ICELAND","2018","#6a3d9a",12,560,300],["MOROCCO","2016","#b98a1b",-14,760,400],["FIJI","2024","#c4372c",6,980,450]].map(([n,y,c,r,x,t],i)=>`<div style="position:absolute;left:${x}px;top:${t}px;transform:rotate(${r}deg);color:${c};border:5px double ${c};border-radius:${i%2?'50%':'16px'};width:${i%2?170:200}px;height:${i%2?170:120}px;display:grid;place-items:center;text-align:center;font:700 26px 'Courier Prime'"><div><div style="font-size:14px;letter-spacing:3px">ADMITTED</div>${n}<div style="font-size:18px">${y}</div></div></div>`).join("")}
  </body></html>`, { waitUntil: "networkidle" });
  await p.screenshot({ path: path.join(root, "public/og.png") });
  await b.close();
  console.log("icons and og.png written");
})();
