from pathlib import Path

html_path = Path("index.html")
collision_path = Path("collision-system.js")
html = html_path.read_text(encoding="utf-8")
collision = collision_path.read_text(encoding="utf-8").strip()
changed = False

# These are preferred locations only; the runtime placement pass below repairs
# every static building after the map's 16x16 -> 20x20 coordinate expansion.
replacements = {
    '{ id: "barracks", name: "Quartel da Legião", x: 10.5, y: 2.5':
        '{ id: "barracks", name: "Quartel da Legião", x: 12, y: 3.5',
    '{ id: "tavern", name: "Taverna do Estandarte Quebrado", x: 3.5, y: 11.5':
        '{ id: "tavern", name: "Taverna do Estandarte Quebrado", x: 4.5, y: 15',
    '{ id: "forge", name: "Mercado & Forja", x: 12.2, y: 10.8':
        '{ id: "forge", name: "Mercado & Forja", x: 10, y: 9',
    '{ id: "house_south", name: "Casa do Padeiro", x: 5.0, y: 13.5':
        '{ id: "house_south", name: "Casa do Padeiro", x: 6.5, y: 15',
    '{ id: "house_southeast", name: "Moradia dos Jardineiros", x: 14.0, y: 13.0':
        '{ id: "house_southeast", name: "Moradia dos Jardineiros", x: 16, y: 14',
    '{ id: "vh_inn", name: "Estalagem da Ponte", x: 11.2, y: 11.0':
        '{ id: "vh_inn", name: "Estalagem da Ponte", x: 10, y: 9',
    '{ id: "dk_armory", name: "Arsenal da Fronteira", x: 11.0, y: 3.2':
        '{ id: "dk_armory", name: "Arsenal da Fronteira", x: 12, y: 3',
    '{ id: "hd_gate", name: "Guarnição do Norte", x: 11.0, y: 11.0':
        '{ id: "hd_gate", name: "Guarnição do Norte", x: 10, y: 9',
    '{ id: "dkz_hall", name: "Grande Forja Barak-Dûm", x: 10.8, y: 3.0':
        '{ id: "dkz_hall", name: "Grande Forja Barak-Dûm", x: 12, y: 3',
    '{ id: "me_port", name: "Docas Marcelli", x: 11.4, y: 11.0':
        '{ id: "me_port", name: "Docas Marcelli", x: 10, y: 9',
}
for old, new in replacements.items():
    if new in html:
        continue
    if old not in html:
        raise SystemExit("Posição preferencial não encontrada: " + old)
    html = html.replace(old, new, 1)
    changed = True

placement_code = r"""
    // Posicionamento automático e determinístico: nunca deixa edifícios sobre
    // estradas, água, pontes, muralhas, árvores, outras construções ou o spawn.
    function placementDimensions(building) {
      const c = building.collision || {};
      return {
        w: Math.max(0.18, Number(c.halfW ?? (building.style === "house" ? 0.48 : 0.88))),
        h: Math.max(0.18, Number(c.halfH ?? (building.style === "house" ? 0.45 : 0.78)))
      };
    }
    function placementIsValid(map, building, x, y, reserved) {
      const { w, h } = placementDimensions(building);
      const minX = Math.floor(x - w), maxX = Math.floor(x + w);
      const minY = Math.floor(y - h), maxY = Math.floor(y + h);
      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          const tile = map.tiles?.[ty]?.[tx];
          if (tile === undefined || [1, 2, 4, 6].includes(tile)) return false;
        }
      }
      if (map.spawn && Math.abs(x - map.spawn.x) < w + 0.35 &&
          Math.abs(y - map.spawn.y) < h + 0.35) return false;
      for (const other of reserved) {
        const d = placementDimensions(other);
        if (Math.abs(x - other.x) < w + d.w && Math.abs(y - other.y) < h + d.h) return false;
      }
      for (const tree of (map.trees || [])) {
        const tr = Math.max(0.32, Number(tree.collisionRadius || 0.43));
        if (Math.abs(x - tree.x) < w + tr && Math.abs(y - tree.y) < h + tr) return false;
      }
      if (building.door) {
        const dx = building.door.x - building.x, dy = building.door.y - building.y;
        const doorX = x + dx, doorY = y + dy;
        const doorTile = map.tiles?.[Math.floor(doorY)]?.[Math.floor(doorX)];
        if (doorTile === undefined || doorTile === 2 || doorTile === 6) return false;
      }
      return true;
    }
    function findBuildingPlacement(map, building, reserved) {
      const candidates = [];
      for (let y = 1.5; y <= 18.5; y += 0.5) {
        for (let x = 1.5; x <= 18.5; x += 0.5) {
          if (!placementIsValid(map, building, x, y, reserved)) continue;
          candidates.push({ x, y, distance: Math.hypot(x - building.x, y - building.y) });
        }
      }
      candidates.sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x);
      return candidates[0] || null;
    }
    function placeBuildingSafely(map, building) {
      const pos = findBuildingPlacement(map, building, map.buildings || []);
      if (!pos) {
        console.warn("[Elyndor] Não foi possível encontrar espaço seguro para:", building.id, map.name);
        return false;
      }
      const dx = building.door ? building.door.x - building.x : 0;
      const dy = building.door ? building.door.y - building.y : 0;
      building.x = pos.x;
      building.y = pos.y;
      if (building.door) {
        building.door.x = pos.x + dx;
        building.door.y = pos.y + dy;
      }
      return true;
    }
    function repairStaticBuildingPlacements() {
      for (const map of Object.values(LOCAL_MAPS)) {
        const original = map.buildings || [];
        const placed = [];
        const pending = [];
        for (const building of original) {
          if (placementIsValid(map, building, building.x, building.y, placed)) placed.push(building);
          else pending.push(building);
        }
        for (const building of pending) {
          const pos = findBuildingPlacement(map, building, placed);
          if (pos) {
            const dx = building.door ? building.door.x - building.x : 0;
            const dy = building.door ? building.door.y - building.y : 0;
            building.x = pos.x;
            building.y = pos.y;
            if (building.door) {
              building.door.x = pos.x + dx;
              building.door.y = pos.y + dy;
            }
          } else {
            console.warn("[Elyndor] Construção manteve posição original; sem espaço alternativo:", building.id, map.name);
          }
          placed.push(building);
        }
        map.buildings = original;
      }
    }
    repairStaticBuildingPlacements();
"""

scale_marker = '    })();\n\n    for (const [key, src] of Object.entries(REGIONAL_SPRITE_DATA))'
if "function repairStaticBuildingPlacements()" not in html:
    if scale_marker not in html:
        raise SystemExit("Ponto de inserção da correção de mapas não encontrado.")
    html = html.replace(scale_marker, '    })();\n\n' + placement_code + '\n    for (const [key, src] of Object.entries(REGIONAL_SPRITE_DATA))', 1)
    changed = True

old_dynamic = '''    const REGIONAL_BUILDING_BY_LOCATION = {haldren:"nordheim",aelthir:"sylvaris",dur_khazad:"kardum",qasr_mahira:"qadresh",ghor_marak:"ghor",meridion:"meridia"};
    for (const locId of ["varenholt","drakmor"]) {
      const map=LOCAL_MAPS[locId];
      map.buildings.push({id:`${locId}_market`,name:`Mercado de ${map.name}`,x:2.0,y:11.6,style:"regionalMarket",market:true,roof:"#9a6337",wall:"#c6ad87",door:{x:2.7,y:10.9},action:"Negociar",desc:`Mercado local de ${map.kingdom}, com provisões, armas, escudos e armaduras da Legião.`,collision:{halfW:0.72,halfH:0.62}});
    }
    for (const [locId, theme] of Object.entries(REGIONAL_BUILDING_BY_LOCATION)) {
      const map = LOCAL_MAPS[locId]; if (!map) continue;
      const market = {id:`${locId}_market`,name:`Mercado de ${map.name}`,x:(locId === "meridion" ? 4.5 : 11.8),y:(locId === "meridion" ? 13.5 : 11.6),style:"regionalMarket",market:true,roof:"#9a6337",wall:"#c6ad87",door:{x:11.2,y:10.9},action:"Negociar",desc:`Mercado local de ${map.kingdom}, com alimentos, armas, escudos e armaduras tradicionais.`,collision:{halfW:0.72,halfH:0.62}};
      map.buildings.push(market);
      map.buildings.push({id:`${locId}_home_a`,name:"Casa dos moradores",x:2.0,y:11.5,style:"regionalHouse",roof:map.palette.d0,wall:map.palette.r0,door:{x:2.7,y:10.8},action:"Inspecionar",desc:"Moradia de habitantes locais.",collision:{halfW:0.52,halfH:0.48}});
      map.buildings.push({id:`${locId}_home_b`,name:"Oficina local",x:13.5,y:3.2,style:"regionalHouse",roof:map.palette.d1,wall:map.palette.r1,door:{x:12.8,y:3.9},action:"Inspecionar",desc:"Pequena oficina de artesãos da região.",collision:{halfW:0.52,halfH:0.48}});
    }'''
new_dynamic = '''    const REGIONAL_BUILDING_BY_LOCATION = {haldren:"nordheim",aelthir:"sylvaris",dur_khazad:"kardum",qasr_mahira:"qadresh",ghor_marak:"ghor",meridion:"meridia"};
    for (const locId of ["varenholt","drakmor"]) {
      const map = LOCAL_MAPS[locId];
      const market = {id:`${locId}_market`,name:`Mercado de ${map.name}`,x:2.0,y:11.6,style:"regionalMarket",market:true,roof:"#9a6337",wall:"#c6ad87",door:{x:2.7,y:10.9},action:"Negociar",desc:`Mercado local de ${map.kingdom}, com provisões, armas, escudos e armaduras da Legião.`,collision:{halfW:0.72,halfH:0.62}};
      placeBuildingSafely(map, market);
      map.buildings.push(market);
    }
    for (const [locId, theme] of Object.entries(REGIONAL_BUILDING_BY_LOCATION)) {
      const map = LOCAL_MAPS[locId]; if (!map) continue;
      const market = {id:`${locId}_market`,name:`Mercado de ${map.name}`,x:(locId === "meridion" ? 4.5 : 11.8),y:(locId === "meridion" ? 13.5 : 11.6),style:"regionalMarket",market:true,roof:"#9a6337",wall:"#c6ad87",door:{x:11.2,y:10.9},action:"Negociar",desc:`Mercado local de ${map.kingdom}, com alimentos, armas, escudos e armaduras tradicionais.`,collision:{halfW:0.72,halfH:0.62}};
      placeBuildingSafely(map, market);
      map.buildings.push(market);
      const homeA = {id:`${locId}_home_a`,name:"Casa dos moradores",x:2.0,y:11.5,style:"regionalHouse",roof:map.palette.d0,wall:map.palette.r0,door:{x:2.7,y:10.8},action:"Inspecionar",desc:"Moradia de habitantes locais.",collision:{halfW:0.52,halfH:0.48}};
      placeBuildingSafely(map, homeA);
      map.buildings.push(homeA);
      const homeB = {id:`${locId}_home_b`,name:"Oficina local",x:13.5,y:3.2,style:"regionalHouse",roof:map.palette.d1,wall:map.palette.r1,door:{x:12.8,y:3.9},action:"Inspecionar",desc:"Pequena oficina de artesãos da região.",collision:{halfW:0.52,halfH:0.48}};
      placeBuildingSafely(map, homeB);
      map.buildings.push(homeB);
    }'''
if new_dynamic not in html:
    if old_dynamic not in html:
        raise SystemExit("Bloco de construções regionais não encontrado.")
    html = html.replace(old_dynamic, new_dynamic, 1)
    changed = True

marker = "/* Elyndor collision layer"
start = html.find(marker)
if start < 0:
    raise SystemExit("Camada de colisão não encontrada no index.html.")
end_marker = "\n})();"
end = html.find(end_marker, start)
if end < 0:
    raise SystemExit("Final da camada de colisão não encontrado.")
end += len(end_marker)
if html[start:end] != collision:
    html = html[:start] + collision + html[end:]
    changed = True

if changed:
    html_path.write_text(html, encoding="utf-8")
print("Posicionamento automático aplicado às construções estáticas e regionais; colisões sincronizadas.")
