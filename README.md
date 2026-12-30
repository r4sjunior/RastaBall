# RASTABALL

Idle game CryptoRastas, com a estética do Rastetris. HTML/CSS/JS puro, sem build e sem dependências.

- **Jogar:** https://rastaball.vercel.app (ou abra `index.html`). Cada push na `main` publica sozinho.
- **Balanceamento:** constantes no topo de `js/core.js`. Confira com `node tests/sim.js 2` (horas simuladas).
- **Resistência e bola:** `DMG`, `HITS` e `BALL` em `js/core.js`; `node tests/hits.js` confere as 6 batidas.
- **Ritmo:** `node tests/voltas.js <semente> <horas>` mostra o tempo de cada fase por volta (alvo: 5 min ou mais, cerca de 10 voltas); `node tests/armas.js <nível>` compara as armas. `MIN_HITS` é o piso de batidas por bloco.
- **Formas das fases:** `SHAPES` em `js/core.js`. Veja com `node tests/sim.js --formas`.
- **Teste no navegador:** `node tests/shots.js <saida> <caminho do playwright> <inicio|chefe|telas|responsivo|parado>`; as partes podem rodar juntas. `responsivo` confere 9 tamanhos de tela, com o painel aberto e fechado.
- **Desempenho:** `node tests/perf.js <caminho do playwright>` (rode sozinho).
- **Avatares dos blocos:** a pasta `avatares/` guarda 10.183 CryptoRastas originais em 24x24 px, com o número do token no nome. Para pôr ou tirar algum, mexa na pasta e rode `python tools/avatares.py` (precisa de Pillow e numpy), que refaz `assets/colecao.png`.
- **Rastas do time e chefes:** `js/avatars.js` (gerado por `tools/avatars.js`); ícones em `tools/icons.js`.
- **Teclado:** 1 a 4 soltam os riddims, Z troca a câmera. Depois de 1 minuto sem toque a câmera mostra a fase inteira (`PARADO` em `js/main.js`).
- **Visual da interface:** molduras e botões são pintados em `js/skin.js`; ícones em `js/icons.js`.
- Ao publicar mudanças, suba o número em `const C` no `sw.js`.

Fontes: Press Start 2P e VT323 (SIL OFL). Música: playlist CryptoRastas Family no Audius.
Avatares: coleção CryptoRastas (contrato `0x07cd221b2fe54094277a2f4e1c1bc6df14e63678`, Ethereum).
