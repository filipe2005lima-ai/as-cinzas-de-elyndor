# As Cinzas de Elyndor — versão 0.9

## Novidades

### Retratos das lideranças
- Sete retratos originais foram adicionados em `assets/portraits/`.
- Os retratos aparecem no cabeçalho do diálogo quando o jogador conversa com a liderança presente na capital de cada potência.
- Líderes foram inseridos como NPCs fixos nas capitais.
- Onde não existe nome pessoal definido no cânone, a identificação permanece institucional: Alto Chefe de Ghor e Porta-voz do Conselho de Merídia.

### Nível e experiência
- O personagem começa no nível 1.
- Limite atual: nível 30.
- A experiência necessária aumenta a cada nível: 100 XP no primeiro avanço, depois +55 XP por nível.
- Concluir uma missão concede 35 XP.
- Descobrir uma nova localidade concede 15 XP.
- Participar de uma batalha concede 18 XP em derrota ou 30 XP em vitória.
- Cada nível concede 1 ponto de habilidade.
- Nível, XP, pontos e habilidades são salvos e migrados de campanhas anteriores.

### Árvores de habilidades
Cada potência possui uma árvore própria de três habilidades:
- Valdória: Disciplina Legionária.
- Nordheim: Tradições do Norte.
- Sylvaris: Sabedoria das Florestas.
- Kar'Dum: Ofícios de Kar'Dum.
- Qadresh: Conhecimento das Caravanas.
- Ghor: Tradições dos Clãs.
- Merídia: Artes Mercantis.

Para aprender uma habilidade, o personagem precisa:
1. Estar no local de treinamento apropriado.
2. Ter o nível mínimo exigido.
3. Ter 1 ponto de habilidade disponível.
4. Pagar o custo em moedas.

A árvore de origem pode ser treinada em qualquer localidade do reino de origem. Para aprender conhecimentos de outro povo, o jogador deve viajar até a capital correspondente.

### Efeitos ativos
- Habilidades militares aumentam o bônus pessoal em batalhas.
- Conhecimentos mercantis reduzem preços de compras.
- Técnicas de sobrevivência reduzem o risco de emboscadas.
- A Rede Portuária reduz o custo das viagens.
- Presença dos Clãs aumenta a reputação recebida ao concluir missões.
- Negociador de Contratos melhora as variações de afinidade nas conversas.

## Compatibilidade
- Mantida a estrutura HTML/CSS/JavaScript.
- Campos de progressão são migrados ao carregar salvamentos anteriores.
- Retratos são arquivos locais, sem dependência de conexão externa.
- Android e navegador permanecem como plataformas-alvo.

## Testes
- `npm test` valida a sintaxe JavaScript inline.
- O ZIP é validado após a criação.
- O teste visual completo em navegador não foi concluído neste ambiente.
