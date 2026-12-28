const fs = require("fs");
const path = require("path");
const html = fs.readFileSync("index.html", "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const inline = scripts.filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim());
if (inline.length === 0) {
  console.error("Nenhum script inline encontrado.");
  process.exit(1);
}
for (const [, , body] of inline) {
  try {
    new Function(body);
  } catch (error) {
    console.error("Erro de sintaxe no JavaScript:", error.message);
    process.exit(1);
  }
}
const expectedPortraits = ["lucius_iii", "alaric_iv", "elyndra", "thrain_iv", "rashid", "alto_chefe_ghor", "conselheiro_meridia"];
for (const name of expectedPortraits) {
  const file = path.join("assets", "portraits", `${name}.webp`);
  if (!fs.existsSync(file) || fs.statSync(file).size < 1000) {
    console.error(`Retrato ausente ou inválido: ${file}`);
    process.exit(1);
  }
}
const leaderCount = (html.match(/id:\\?"leader_/g) || []).length;
if (leaderCount < 7 || !html.includes('panel === "skills"') || !html.includes("function grantPlayerXp") || !html.includes("function ensureRealmLeaders")) {
  console.error("Verificação de líderes/progressão/árvore de habilidades falhou.");
  process.exit(1);
}
console.log(`OK: ${inline.length} bloco(s) JavaScript validados; 7 retratos, líderes e progressão encontrados.`);
