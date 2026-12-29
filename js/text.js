// Textos PT/EN.
var LANG = "pt";
var L = (pt, en) => (LANG === "pt" ? pt : en);
var TXT = {
  ups: { dmg: () => [L("PESO DA BOLA", "BALL POWER"), L("dano", "damage")], speed: () => [L("RITMO", "TEMPO"), L("velocidade", "speed")], crit: () => [L("MIRA DE JAH", "JAH EYE"), L("chance crítica", "crit chance")], vibes: () => [L("BOAS VIBES", "GOOD VIBES"), L("vibes por bloco", "vibes per block")] },
  weapons: {
    impact: () => [L("GRAVE", "BASS HIT"), L("Cada batida treme os blocos em volta", "Every bounce shakes blocks around")],
    jah: () => [L("RAIO DE JAH", "JAH LIGHTNING"), L("Raio que salta de bloco em bloco", "Lightning that jumps between blocks")],
    vinyl: () => [L("VINIL ORBITAL", "ORBIT VINYL"), L("Discos giram e serram em volta da bola", "Records spin and saw around the ball")],
    laser: () => ["LASER", L("Atravessa a linha ou coluna inteira", "Pierces a whole row or column")],
    nova: () => ["SOUND SYSTEM", L("Onda de som tricolor em toda a volta", "Three-colour sound wave all around")],
    drone: () => ["INVADER", L("Um invader aliado solta bombas", "A friendly invader drops bombs")],
    smoke: () => [L("NUVEM", "SMOKE"), L("Nuvem que corrói os blocos aos poucos", "Cloud that slowly eats the blocks")],
    hole: () => [L("BURACO DUB", "DUB HOLE"), L("Eco gravitacional que tritura a área", "Gravity echo that grinds the area")],
    leaf: () => [L("FOLHAS", "LEAVES"), L("Folhas teleguiadas caçam blocos", "Homing leaves hunt for blocks")],
    tetro: () => ["RASTETRIS", L("Uma peça cai do céu furando tudo", "A piece falls from the sky, piercing all")],
  },
  perm: {
    auto: () => [L("PILOTO AUTO", "AUTO BUY"), L("Compra melhorias e escolhe armas por você", "Buys upgrades and picks weapons for you")],
    pdmg: () => [L("FORÇA RAIZ", "ROOTS POWER"), L("+15% de dano, acumula", "+15% damage, compounds")],
    pvibes: () => [L("COLHEITA RAIZ", "ROOTS HARVEST"), L("+15% de vibes, acumula", "+15% vibes, compounds")],
    balls: () => [L("MAIS UM RASTA", "ONE MORE RASTA"), L("+1 bola em campo e +1 bônus de Rasta", "+1 ball in play and +1 Rasta bonus")],
    slots: () => [L("MAIS UMA ARMA", "WEAPON SLOT"), L("+1 arma por jornada", "+1 weapon per run")],
    pcrit: () => [L("OLHO DE LEÃO", "LION EYE"), L("+1% de chance crítica", "+1% crit chance")],
    penergy: () => [L("GERADOR", "GENERATOR"), L("+12% de energia para os riddims", "+12% riddim energy")],
    offt: () => [L("NOITE LONGA", "LONG NIGHT"), L("+1 h de ganho com o jogo fechado", "+1 h of offline earnings")],
    offe: () => [L("SOM LIGADO", "SOUND STAYS ON"), L("+5% de eficiência com o jogo fechado", "+5% offline efficiency")],
  },
  riddims: { fyah: () => ["FYAH BURN", L("+50% de dano da bola", "+50% ball damage")], quake: () => ["BASS QUAKE", L("blocos em volta sofrem +40%", "nearby blocks take +40%")], dub: () => ["BOMB DUB", L("blocos viram bombas", "blocks become bombs")], harvest: () => ["HARVEST", L("vibes em triplo", "triple vibes")] },
  fx: { dmg: () => L("dano", "damage"), crit: () => L("crítico", "crit"), boss: () => L("dano em chefe", "boss damage"), speed: () => L("velocidade", "speed"), bomb: () => L("dano de bomba", "bomb damage"), weapon: () => L("ritmo das armas", "weapon rate"), vibes: () => "vibes" },
  missions: { blocks: (n) => L(`Quebre ${n} blocos`, `Break ${n} blocks`), bombs: (n) => L(`Exploda ${n} bombas`, `Blow up ${n} bombs`), colonies: (n) => L(`Limpe ${n} fases`, `Clear ${n} stages`), ups: (n) => L(`Compre ${n} melhorias`, `Buy ${n} upgrades`), dash: (n) => L(`Toque na tela para lançar a bola ${n} vezes`, `Tap the screen to launch the ball ${n} times`), riddims: (n) => L(`Solte ${n} riddims`, `Drop ${n} riddims`), bosses: (n) => L(`Liberte ${n} ${n > 1 ? "Rastas gigantes" : "Rasta gigante"}`, `Free ${n} giant Rasta${n > 1 ? "s" : ""}`), combo: (n) => L(`Faça um combo de ${n}`, `Reach a ${n} combo`) },
};
