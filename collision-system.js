/* Elyndor collision layer — v1.1
 * Collision uses the same local-map coordinates as the isometric engine.
 */
(() => {
  "use strict";
  if (window.__elyndorCollisionV1) return;
  window.__elyndorCollisionV1 = true;

  const blockedTile = tile => tile === 2 || tile === 6;
  const placementBlockedTile = tile => tile === 1 || tile === 2 || tile === 4 || tile === 6;
  const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;

  function dimensions(building) {
    const c = building.collision || {};
    return {
      halfW: Math.max(0.18, finite(c.halfW, building.style === "house" ? 0.58 : 0.92)),
      halfH: Math.max(0.18, finite(c.halfH, building.style === "house" ? 0.52 : 0.82))
    };
  }

  function pointInPolygon(x, y, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i], b = points[j];
      const crosses = ((a.y > y) !== (b.y > y)) &&
        (x < (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1e-9) + a.x);
      if (crosses) inside = !inside;
    }
    return inside;
  }

  function distanceToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const length2 = dx * dx + dy * dy;
    const t = length2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2)) : 0;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function buildingContains(building, x, y, padding) {
    const c = building.collision || {};
    if (Array.isArray(c.points) && c.points.length >= 3) {
      const points = c.points.map(p => ({
        x: building.x + finite(p.x, 0),
        y: building.y + finite(p.y, 0)
      }));
      if (pointInPolygon(x, y, points)) return true;
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if (distanceToSegment(x, y, a.x, a.y, b.x, b.y) <= padding) return true;
      }
      return false;
    }
    const { halfW, halfH } = dimensions(building);
    const dx = Math.abs(x - building.x), dy = Math.abs(y - building.y);
    const type = c.type || "diamond";
    if (type === "circle") return Math.hypot(dx, dy) < Math.max(halfW, halfH) + padding;
    if (type === "rect") return dx < halfW + padding && dy < halfH + padding;
    return dx / (halfW + padding) + dy / (halfH + padding) < 1;
  }

  function walkable(x, y, radius = PLAYER_RADIUS) {
    const mapSize = typeof MAP_SIZE === "number" ? MAP_SIZE : 20;
    const r = Math.max(0.12, finite(radius, 0.22));
    if (x < 0.5 + r * 0.25 || y < 0.5 + r * 0.25 ||
        x >= mapSize - 0.5 - r * 0.25 || y >= mapSize - 0.5 - r * 0.25) return false;

    const map = getCurrentMap();
    if (!map || !Array.isArray(map.tiles)) return false;

    const d = r * 0.78;
    const samples = [
      [x, y], [x - d, y], [x + d, y], [x, y - d], [x, y + d],
      [x - d * 0.7, y - d * 0.7], [x + d * 0.7, y - d * 0.7],
      [x - d * 0.7, y + d * 0.7], [x + d * 0.7, y + d * 0.7]
    ];
    for (const [sx, sy] of samples) {
      const tx = Math.floor(sx), ty = Math.floor(sy);
      if (tx < 0 || ty < 0 || tx >= mapSize || ty >= mapSize) return false;
      if (blockedTile(map.tiles[ty]?.[tx])) return false;
    }

    for (const building of (map.buildings || [])) {
      if (buildingContains(building, x, y, r * 0.55)) return false;
    }
    for (const tree of (map.trees || [])) {
      const treeRadius = Math.max(0.32, finite(tree.collisionRadius, 0.43));
      if (Math.hypot(x - tree.x, y - tree.y) < treeRadius + r * 0.55) return false;
    }
    return true;
  }

  // The original engine and NPC movement call this global function.
  window.isWalkable = walkable;

  function auditCurrentMap() {
    const map = getCurrentMap();
    if (!map) return [];
    const issues = [];
    const buildings = map.buildings || [];

    for (let i = 0; i < buildings.length; i++) {
      const a = buildings[i];
      const A = dimensions(a);
      const minX = Math.floor(a.x - A.halfW), maxX = Math.floor(a.x + A.halfW);
      const minY = Math.floor(a.y - A.halfH), maxY = Math.floor(a.y + A.halfH);
      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          const tile = map.tiles?.[ty]?.[tx];
          if (placementBlockedTile(tile)) {
            issues.push({ type: "building-on-road-water-bridge-or-wall", building: a.id, x: a.x, y: a.y, tileX: tx, tileY: ty, tile });
          }
        }
      }

      if (map.spawn && Math.abs(a.x - map.spawn.x) < A.halfW + 0.35 &&
          Math.abs(a.y - map.spawn.y) < A.halfH + 0.35) {
        issues.push({ type: "building-near-spawn", building: a.id });
      }

      for (let j = i + 1; j < buildings.length; j++) {
        const b = buildings[j], B = dimensions(b);
        if (Math.abs(a.x - b.x) < A.halfW + B.halfW &&
            Math.abs(a.y - b.y) < A.halfH + B.halfH) {
          issues.push({ type: "building-overlap", a: a.id, b: b.id, x: a.x, y: a.y });
        }
      }

      for (const tree of (map.trees || [])) {
        const tr = Math.max(0.32, finite(tree.collisionRadius, 0.43));
        if (Math.abs(a.x - tree.x) < A.halfW + tr &&
            Math.abs(a.y - tree.y) < A.halfH + tr) {
          issues.push({ type: "building-overlaps-tree", building: a.id, x: a.x, y: a.y, treeX: tree.x, treeY: tree.y });
        }
      }
    }
    return issues;
  }

  function auditAllMaps() {
    const results = [];
    const original = state.currentLocationId;
    try {
      for (const [id, map] of Object.entries(LOCAL_MAPS || {})) {
        state.currentLocationId = id;
        const issues = auditCurrentMap();
        if (issues.length) results.push({ map: id, name: map.name, issues });
      }
    } finally {
      state.currentLocationId = original;
    }
    return results;
  }

  window.ElyndorCollision = {
    version: "1.1",
    isWalkable: walkable,
    auditCurrentMap,
    auditAllMaps
  };

  try {
    const issues = auditAllMaps();
    if (issues.length) console.warn("[Elyndor] Auditoria de construções encontrou posições que precisam de revisão:", issues);
    else console.info("[Elyndor] Auditoria dos nove mapas: construções fora de estradas, rios, pontes, muros e outras construções.");
  } catch (error) {
    console.warn("[Elyndor] Diagnóstico de colisão adiado:", error);
  }
})();