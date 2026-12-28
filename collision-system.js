/* Elyndor collision layer — v1
 * Loaded after the main game script. Keeps map data/save format compatible.
 */
(() => {
  "use strict";
  if (window.__elyndorCollisionV1) return;
  window.__elyndorCollisionV1 = true;

  const blockedTile = (tile) => tile === 2 || tile === 6;
  const finite = (n, fallback) => Number.isFinite(Number(n)) ? Number(n) : fallback;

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

  function buildingContains(b, x, y, padding) {
    const c = b.collision || {};
    if (Array.isArray(c.points) && c.points.length >= 3) {
      const pts = c.points.map(p => ({ x: b.x + finite(p.x, 0), y: b.y + finite(p.y, 0) }));
      if (pointInPolygon(x, y, pts)) return true;
      // Expand the polygon along its edges, not only around its vertices.
      const distanceToSegment = (p, a, b) => {
        const dx = b.x - a.x, dy = b.y - a.y;
        const length2 = dx * dx + dy * dy;
        const t = length2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2)) : 0;
        return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
      };
      for (let i = 0; i < pts.length; i++) {
        if (distanceToSegment({ x, y }, pts[i], pts[(i + 1) % pts.length]) <= padding) return true;
      }
      return false;
    }
    const halfW = Math.max(0.18, finite(c.halfW, b.style === "house" ? 0.58 : 0.92));
    const halfH = Math.max(0.18, finite(c.halfH, b.style === "house" ? 0.52 : 0.82));
    const dx = Math.abs(x - b.x), dy = Math.abs(y - b.y);
    const type = c.type || "diamond";
    if (type === "circle") return Math.hypot(dx, dy) < Math.max(halfW, halfH) + padding;
    if (type === "rect") return dx < halfW + padding && dy < halfH + padding;
    // A diamond footprint fits isometric ground planes better than a large rectangle.
    return (dx / (halfW + padding) + dy / (halfH + padding)) < 1;
  }

  function walkable(x, y, radius) {
    const mapSize = typeof MAP_SIZE === "number" ? MAP_SIZE : 20;
    const r = Math.max(0.12, finite(radius, 0.22));
    if (x < 0.5 + r * 0.25 || y < 0.5 + r * 0.25 ||
        x >= mapSize - 0.5 - r * 0.25 || y >= mapSize - 0.5 - r * 0.25) return false;

    const map = getCurrentMap();
    if (!map || !Array.isArray(map.tiles)) return false;

    // Nine-point footprint sampling prevents diagonal corner clipping.
    const d = r * 0.78;
    const samples = [
      [x, y], [x-d, y], [x+d, y], [x, y-d], [x, y+d],
      [x-d*0.7, y-d*0.7], [x+d*0.7, y-d*0.7],
      [x-d*0.7, y+d*0.7], [x+d*0.7, y+d*0.7]
    ];
    for (const [sx, sy] of samples) {
      const tx = Math.floor(sx), ty = Math.floor(sy);
      if (tx < 0 || ty < 0 || tx >= mapSize || ty >= mapSize) return false;
      if (blockedTile(map.tiles[ty]?.[tx])) return false;
    }

    for (const b of (map.buildings || [])) {
      if (buildingContains(b, x, y, r * 0.55)) return false;
    }
    for (const t of (map.trees || [])) {
      const tr = Math.max(0.32, finite(t.collisionRadius, 0.43));
      if (Math.hypot(x - t.x, y - t.y) < tr + r * 0.55) return false;
    }
    return true;
  }

  // Replace the old rectangular test while keeping the same API used by player and NPCs.
  window.isWalkable = walkable;

  function auditCurrentMap() {
    const map = getCurrentMap();
    if (!map) return [];
    const issues = [];
    const buildings = map.buildings || [];
    for (let i = 0; i < buildings.length; i++) {
      const a = buildings[i];
      const tx = Math.floor(a.x), ty = Math.floor(a.y);
      const tile = map.tiles?.[ty]?.[tx];
      if (blockedTile(tile)) issues.push({ type: "building-on-blocked-tile", id: a.id, name: a.name, tile });
      for (let j = i + 1; j < buildings.length; j++) {
        const b = buildings[j];
        const aw = finite(a.collision?.halfW, 0.85), ah = finite(a.collision?.halfH, 0.75);
        const bw = finite(b.collision?.halfW, 0.85), bh = finite(b.collision?.halfH, 0.75);
        if (Math.abs(a.x - b.x) < (aw + bw) * 0.58 &&
            Math.abs(a.y - b.y) < (ah + bh) * 0.58) {
          issues.push({ type: "building-overlap", a: a.id, b: b.id });
        }
      }
    }
    return issues;
  }

  window.ElyndorCollision = {
    version: 1,
    isWalkable: walkable,
    auditCurrentMap,
    auditAllMaps() {
      const results = [];
      for (const [id, map] of Object.entries(LOCAL_MAPS || {})) {
        const original = state.currentLocationId;
        state.currentLocationId = id;
        const issues = auditCurrentMap();
        if (issues.length) results.push({ map: id, name: map.name, issues });
        state.currentLocationId = original;
      }
      return results;
    }
  };

  // Keep a compact diagnostic available without interrupting normal gameplay.
  try {
    const issues = auditCurrentMap();
    if (issues.length) console.warn("[Elyndor] Possíveis problemas de posicionamento no mapa:", issues);
  } catch (error) {
    console.warn("[Elyndor] Diagnóstico de colisão adiado:", error);
  }
})();
