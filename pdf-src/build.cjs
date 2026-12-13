// pdf-src/*.html을 assets/*.pdf로 뽑는다. 사용: node pdf-src/build.cjs [미리보기 PNG 폴더]
// 쪽(.page)마다 내용이 넘치면 쪽 번호를 알려 주고 실패로 끝낸다.
// ponytail: playwright-core는 npx 캐시에서 찾는다. 캐시가 없으면 `npx playwright-core --version`으로 한 번 받는다.
const fs = require("fs"), path = require("path");
const cacheRoot = path.join(process.env.LOCALAPPDATA, "npm-cache/_npx");
const pw = fs.readdirSync(cacheRoot).map((d) => path.join(cacheRoot, d, "node_modules/playwright-core")).find((p) => fs.existsSync(p));
const { chromium } = require(pw);
// 최신 Chromium이 이 PC에서 안 뜨면 PW_CHROME=chromium-1228처럼 폴더를 지정한다.
const chrome = process.env.PW_CHROME || fs.readdirSync(path.join(process.env.LOCALAPPDATA, "ms-playwright")).filter((d) => d.startsWith("chromium-")).sort().pop();
const preview = process.argv[2];

(async () => {
  // 파일에서 연 쪽의 그림을 캔버스로 다시 그리려면 같은 출처로 봐야 한다.
  const browser = await chromium.launch({ executablePath: path.join(process.env.LOCALAPPDATA, "ms-playwright", chrome, "chrome-win64/chrome.exe"), args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  let failed = false;
  for (const name of ["resume", "portfolio"].filter((n) => fs.existsSync(path.resolve(__dirname, `${n}.html`)))) {
    await page.goto("file:///" + path.resolve(__dirname, `${name}.html`).replace(/\\/g, "/"), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // WebP는 PDF에 무손실로 들어가 수십 MB가 된다. 놓인 크기의 약 300dpi JPEG로 바꿔 넣는다.
    await page.evaluate(() => Promise.all([...document.images].map(async (img) => {
      await img.decode();
      const r = img.getBoundingClientRect();
      const k = Math.min(1, 3.2 * Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      img.src = c.toDataURL("image/jpeg", 0.86);
      await img.decode();
    })));
    const over = await page.evaluate(() => [...document.querySelectorAll(".page")].flatMap((p, i) => (p.scrollHeight > p.clientHeight + 1 ? [`${i + 1}쪽 ${p.scrollHeight - p.clientHeight}px`] : [])));
    if (over.length) { failed = true; console.log(`${name}: 넘침 ${over.join(", ")}`); }
    await page.pdf({ path: path.resolve(__dirname, `../assets/${name}.pdf`), preferCSSPageSize: true, printBackground: true });
    if (preview) {
      fs.mkdirSync(preview, { recursive: true });
      const pages = await page.$$(".page");
      for (const [i, p] of pages.entries()) await p.screenshot({ path: path.join(preview, `${name}-${i + 1}.png`) });
    }
    console.log(`${name}.pdf ${(fs.statSync(path.resolve(__dirname, `../assets/${name}.pdf`)).size / 1024).toFixed(0)}KB`);
  }
  // 링크 미리보기(og:image) 이미지. 1200×630 그대로 찍는다.
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await og.goto("file:///" + path.resolve(__dirname, "og.html").replace(/\\/g, "/"), { waitUntil: "networkidle" });
  await og.evaluate(() => document.fonts.ready);
  await og.screenshot({ path: path.resolve(__dirname, "../assets/og-image.png") });
  console.log("og-image.png 1200x630");
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
