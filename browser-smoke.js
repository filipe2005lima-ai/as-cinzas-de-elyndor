const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("http://127.0.0.1:8000", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.ElyndorCollision && typeof window.isWalkable === "function", null, { timeout: 15000 });
    const result = await page.evaluate(() => ({
      version: window.ElyndorCollision.version,
      sameMovementFunction: window.isWalkable === window.ElyndorCollision.isWalkable,
      mapAudit: window.ElyndorCollision.auditAllMaps(),
      spawnWalkable: window.isWalkable(7.5, 6.5)
    }));
    console.log("AUDITORIA REAL DOS MAPAS:", JSON.stringify(result.mapAudit, null, 2));
    assert.equal(result.version, "1.1", "versão nova da camada de colisão carregada");
    assert.equal(result.sameMovementFunction, true, "motor de movimento usa a colisão nova");
    assert.equal(result.mapAudit.length, 0, "auditoria real dos nove mapas sem conflitos");
    assert.equal(result.spawnWalkable, true, "ponto inicial continua acessível");
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(250);
    assert.deepEqual(pageErrors, [], "a página não deve lançar erros JavaScript");
    console.log("Smoke test Chromium aprovado em viewport móvel e horizontal: motor carregado, colisões ativas e nove mapas sem conflitos.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
