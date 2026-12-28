from pathlib import Path

html_path = Path("index.html")
collision_path = Path("collision-system.js")
html = html_path.read_text(encoding="utf-8")
collision = collision_path.read_text(encoding="utf-8").strip()
changed = False

# Move only buildings whose old footprints crossed roads, the river, the bridge or walls.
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
        raise SystemExit("Posição esperada não encontrada: " + old)
    html = html.replace(old, new, 1)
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
current = html[start:end]
if current != collision:
    html = html[:start] + collision + html[end:]
    changed = True

if changed:
    html_path.write_text(html, encoding="utf-8")
print("Posicionamento dos edifícios atualizado e camada de colisão sincronizada.")
