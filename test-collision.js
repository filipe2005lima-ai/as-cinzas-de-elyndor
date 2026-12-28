const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const tiles = Array.from({ length: 20 }, () => Array(20).fill(0));
tiles[10][10] = 2;
tiles[11][11] = 6;
const map = {
  name: "Mapa de teste",
  tiles,
  buildings: [
    { id: "house", name: "Casa", x: 5, y: 5, collision: { type: "diamond", halfW: 1, halfH: 1 } },
    { id: "polygon", name: "Torre", x: 13, y: 5, collision: { points: [{x:-1,y:-1},{x:1,y:-1},{x:1,y:1},{x:-1,y:1}] } }
  ],
  trees: [{ x: 8, y: 8, collisionRadius: 0.5 }]
};
const sandbox = {
  console: { warn() {} },
  MAP_SIZE: 20,
  LOCAL_MAPS: { test: map },
  state: { currentLocationId: "test" },
  getCurrentMap: () => map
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
console.log("Testes de colisão aprovados.");
