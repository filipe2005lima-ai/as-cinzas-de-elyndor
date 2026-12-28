const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const tiles = Array.from({ length: 20 }, () => Array(20).fill(0));
tiles[10][10] = 2;
tiles[11][11] = 6;
const map = {
  name: "Mapa de teste",
  tiles,
  spawn: { x: 2, y: 2 },
  buildings: [
    { id: "house", name: "Casa", x: 5, y: 5, collision: { type: "diamond", halfW: 1, halfH: 1 } },
    { id: "polygon", name: "Torre", x: 13, y: 5, collision: { points: [{x:-1,y:-1},{x:1,y:-1},{x:1,y:1},{x:-1,y:1}] } }
  ],
  trees: [{ x: 8, y: 8, collisionRadius: 0.5 }]
};
const sandbox = {
  console: { warn() {}, info() {} },
  MAP_SIZE: 20,
  PLAYER_RADIUS: 0.28,
  LOCAL_MAPS: { test: map },
  state: { currentLocationId: "test" },
  getCurrentMap: () => sandbox.LOCAL_MAPS[sandbox.state.currentLocationId]
};
sandbox.window = sandbox;
vm.runInNewContext(fs.readFileSync("collision-system.js", "utf8"), sandbox, { filename: "collision-system.js" });

const canWalk = sandbox.ElyndorCollision.isWalkable;
assert.equal(canWalk(2, 2), true, "terreno livre deve permitir passagem");
assert.equal(canWalk(10.5, 10.5), false, "água deve bloquear passagem");
assert.equal(canWalk(11.5, 11.5), false, "muro deve bloquear passagem");
assert.equal(canWalk(5, 5), false, "centro da construção deve bloquear passagem");
assert.equal(canWalk(8, 8), false, "árvore deve bloquear passagem");
assert.equal(canWalk(12.1, 5), false, "margem do polígono deve bloquear passagem");
assert.equal(canWalk(18, 18), true, "área livre distante deve permitir passagem");
assert.equal(sandbox.isWalkable, sandbox.ElyndorCollision.isWalkable, "movimento global deve usar a nova colisão");

const cleanTiles = Array.from({ length: 20 }, () => Array(20).fill(0));
const cleanMap = { name: "Mapa limpo", tiles: cleanTiles, spawn: {x:2,y:2},
  buildings: [{id:"safe",x:5,y:5,style:"house"}], trees: [] };
sandbox.LOCAL_MAPS = { test: cleanMap };
sandbox.state.currentLocationId = "test";
assert.equal(sandbox.ElyndorCollision.auditAllMaps().length, 0, "auditoria deve aceitar construção em terreno livre");

const badMap = { name: "Mapa irregular", tiles: cleanTiles, spawn: {x:2,y:2},
  buildings: [{id:"bad",x:5,y:5}], trees: [] };
badMap.tiles[5][5] = 1;
sandbox.LOCAL_MAPS = { bad: badMap };
sandbox.state.currentLocationId = "bad";
assert.ok(sandbox.ElyndorCollision.auditAllMaps().some(x => x.issues.some(i => i.type === "building-on-road-water-bridge-or-wall")),
  "auditoria deve detectar construção sobre estrada");

const html = fs.readFileSync("index.html", "utf8");
function extractExpression(source, marker, open, close) {
  const markerAt = source.indexOf(marker);
  assert.notEqual(markerAt, -1, "marcador do mapa encontrado: " + marker);
  const start = source.indexOf(open, markerAt);
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === open) depth++;
    else if (ch === close && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error("Expressão não terminou: " + marker);
}
const gridExpr = extractExpression(html, "const BASE_ROAD_GRID =", "[", "]");
const mapsExpr = extractExpression(html, "const LOCAL_MAPS =", "{", "}");
const grid = new Function("return (" + gridExpr + ")")();
const maps = new Function("BASE_ROAD_GRID", "return (" + mapsExpr + ")")(grid);
const blockedForPlacement = new Set([1, 2, 4, 6]);
let buildingCount = 0;
for (const [mapId, localMap] of Object.entries(maps)) {
  assert.equal(localMap.tiles.length, 20, mapId + " deve ter 20 linhas");
  for (const building of (localMap.buildings || [])) {
    buildingCount++;
    const c = building.collision || {};
    const halfW = c.halfW ?? (building.style === "house" ? 0.58 : 0.92);
    const halfH = c.halfH ?? (building.style === "house" ? 0.52 : 0.82);
    for (let y = Math.floor(building.y - halfH); y <= Math.floor(building.y + halfH); y++) {
      for (let x = Math.floor(building.x - halfW); x <= Math.floor(building.x + halfW); x++) {
        assert.ok(!blockedForPlacement.has(localMap.tiles[y]?.[x]),
          mapId + "/" + building.id + " está sobre estrada, rio, ponte ou muro em " + x + "," + y);
      }
    }
    assert.ok(!(localMap.spawn &&
      Math.abs(building.x - localMap.spawn.x) < halfW + 0.35 &&
      Math.abs(building.y - localMap.spawn.y) < halfH + 0.35),
      mapId + "/" + building.id + " bloqueia o ponto de entrada");
  }
  const bs = localMap.buildings || [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j];
    const aw = a.collision?.halfW ?? (a.style === "house" ? 0.58 : 0.92);
    const ah = a.collision?.halfH ?? (a.style === "house" ? 0.52 : 0.82);
    const bw = b.collision?.halfW ?? (b.style === "house" ? 0.58 : 0.92);
    const bh = b.collision?.halfH ?? (b.style === "house" ? 0.52 : 0.82);
    assert.ok(!(Math.abs(a.x - b.x) < aw + bw && Math.abs(a.y - b.y) < ah + bh),
      mapId + "/" + a.id + " e " + b.id + " estão sobrepostos");
  }
}
assert.equal(Object.keys(maps).length, 9, "os nove mapas devem ser auditados");
assert.ok(buildingCount >= 20, "todas as construções devem entrar na auditoria");
console.log("Testes aprovados: colisão do jogador, polígonos e posicionamento de " + buildingCount + " construções nos nove mapas.");
