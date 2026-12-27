import type { Attribute, Building, Character, Difficulty, EventKey, FactorKey, OrderError, Post, Season, Talent, Terrain, Trait, Unit, Way } from '../engine'

const men = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

interface EventText { title: string; text: string; options: [string, string]; effects: [string, string] }
const net_pt = {
    loading: 'Abrindo o mundo…', closed: 'Este servidor guarda mundos para amigos.', closedHelp: 'Abra o link do convite que você recebeu. Quem cuida do servidor cria os convites.', lost: 'Este link não vale mais.', lostHelp: 'Peça um link novo a quem cuida do servidor.',
    key: 'Convite ou senha do anfitrião', enter: 'Entrar', alone: 'Jogar sem amigos', retry: 'Tentar de novo', room: 'Escolha seu clã', save: 'Entrar no mundo', change: 'Salvar mudanças', waiting: 'Você está no mundo. O jogo começa quando o anfitrião abrir a era.', nextEra: 'Uma era está em andamento. Você entra na próxima.', people: 'Quem já chegou', you: 'você',
    next: 'Próxima lua', newEra: 'Nova era', paused: 'Em pausa', offline: 'Sem conexão. Tentando de novo…', since: 'Desde a sua última visita', steward: 'Você ficou longe, e o intendente cuidou da casa. Ele construiu, treinou e defendeu, mas não começou guerras.', eras: 'Eras passadas', eraLine: (n: number, w: string) => `Era ${n}: ${w}`, leave: 'Sair deste navegador', leaveHelp: 'Para voltar, abra o link do convite.',
    host: 'Mundos deste servidor', hostHelp: 'Guarde o endereço desta página. Aqui você cria mundos e convites, mas não vê os segredos dos clãs.', newWorld: 'Criar mundo', worldName: 'Nome do mundo', seats: 'Convites', moonLength: 'Duração da lua, em minutos', awayMoons: 'Luas sem visita até o intendente assumir', catchUp: 'Máximo de luas a recuperar se o servidor parar',
    links: 'Mande um link para cada pessoa. Eles aparecem só agora.', copy: 'Copiar', copied: 'Link copiado.', free: 'Convite ainda não usado', newLink: 'Trocar o link', newLinkAsk: 'O link antigo e os navegadores que o usaram param de funcionar. Trocar?', addSeat: 'Mais um convite', start: 'Abrir a era', startHelp: 'Quem ainda não escolheu um clã fica para a próxima era. O computador joga com os clãs que sobrarem.', pause: 'Pausar', resume: 'Continuar', remove: 'Apagar o mundo', removeAsk: 'O mundo e a sua história somem para sempre. Apagar?', yes: 'Sim', no: 'Não',
    status: (era: number, moon: number) => `Era ${era}, lua ${moon}`, notStarted: 'Ainda não começou', over: 'Era terminada', lastVisit: (d: number): string => d === 0 ? 'visitou hoje' : d === 1 ? 'visitou há 1 dia' : `visitou há ${d} dias`,
    errors: { badLink: 'Este link não vale mais.', badName: 'Use só letras, números, espaços e hifens.', nameTaken: 'Este nome de clã já existe.', badRequest: 'O servidor não entendeu o pedido.', notStarted: 'O jogo ainda não começou.', started: 'Esta era já começou.', paused: 'O mundo está em pausa.', nobody: 'Ninguém escolheu um clã ainda.', full: 'Não cabe mais.', noWorld: 'Este mundo não existe mais.', tooMany: 'Pedidos demais. Espere um pouco.', notAllowed: 'Não permitido.', offline: 'Sem conexão com o servidor.' },
}

export interface Texts {
  net: typeof net_pt
  units: Record<Unit, string>; unitHelp: Record<Unit, string>
  buildings: Record<Building, string>; buildingHelp: Record<Building, string>
  posts: Record<Post, string>; postHelp: Record<Post, string>
  seasons: Record<Season, string>; seasonHelp: Record<Season, string>
  terrain: Record<Terrain, string>; attributes: Record<Attribute, string>; attributeHelp: Record<Attribute, string>
  ways: Record<Way, string>; wayHelp: Record<Way, string>
  talents: Record<Talent, string>; talentHelp: Record<Talent, string>
  traits: Record<Trait, string>; characters: Record<Character, string>
  difficulty: Record<Difficulty, string>; difficultyHelp: Record<Difficulty, string>
  errors: Record<OrderError, string>
  /** Why a factor helped the attacker, and why it helped the defender. */
  factors: Record<FactorKey, [string, string]>
  /** Advice for the side that lost because of this factor: attacker, defender. */
  advice: Record<FactorKey, [string, string]>
  events: Record<EventKey, EventText>
  ui: typeof ui_pt
  guide: { title: string; text: string }[]
  help: { title: string; text: string }[]
}

const ui_pt = {
  subtitle: 'Uma ilha, seis clãs, um castelo para guardar.',
  newGame: 'Novo jogo', continue: 'Continuar', load: 'Abrir arquivo salvo', save: 'Salvar em arquivo', saved: 'Jogo salvo neste navegador',
  badFile: 'Este arquivo não é um jogo do Kuni.', lordName: 'Nome do senhor ou da senhora', clanName: 'Nome do clã', way: 'Caminho da casa',
  difficulty: 'Dificuldade', guideOn: 'Primeiro jogo: quero um conselheiro', begin: 'Começar', back: 'Voltar', close: 'Fechar', language: 'Idioma',
  overwrite: 'Um novo jogo substitui o jogo salvo neste navegador.',
  map: 'Mapa', fief: 'Feudo', defence: 'Defesa', clan: 'Clã', reports: 'Batalhas', menu: 'Menu', help: 'Como jogar',
  rice: 'Arroz', wood: 'Madeira', iron: 'Ferro', people: 'Pessoas', army: 'Soldados', renown: 'Renome', fiefs: 'Feudos',
  endMoon: 'Passar a lua', moonOf: (m: number, y: number) => `Lua ${m} de 60, ano ${y}`, perMoon: 'por lua', eats: 'soldados comem',
  hungry: 'Falta arroz. Soldados estão indo embora.',
  works: 'Obras', defences: 'Defesas', train: 'Treinar soldados', build: 'Construir', improve: 'Melhorar', building: (n: number) => `Em obra: ${men(n, 'lua', 'luas')}`,
  level: (n: number) => (n ? `Nível ${n}` : 'Não existe'), moons: (n: number) => men(n, 'lua', 'luas'), max: 'Nível máximo',
  labour: 'Trabalho', labourLow: (p: number) => `Faltam braços: os campos rendem ${p}%.`, drill: 'Treino da tropa', unrest: (n: number) => `Revolta: ${men(n, 'lua', 'luas')} rendendo metade, sem recrutar.`,
  steward: 'Administrador constrói sozinho', training: 'Em treino', room: (n: number) => `Vagas: ${n}`, recruit: (n: number) => `Treinar ${n}`,
  arrange: 'Arrumar por mim', reserve: 'Reserva', officersHere: 'Oficiais aqui', noOfficers: 'Nenhum oficial neste feudo.', noMen: 'Nenhum soldado neste feudo.',
  dragHint: 'Use − e + para mover 5 soldados. Quem sobra fica na reserva do castelo.', step: 'Mover de',
  crowded: (n: number) => `Mais de ${n} aqui se atrapalham.`, keepRun: (n: number) => `Até ${n} homens da reserva socorrem o portão ou a muralha.`,
  free: 'Terra livre', yours: 'Seu feudo', owner: 'Dono', unknown: 'Você não sabe quem defende este feudo. Mande batedores.', capital: 'Antiga capital: +1 de renome por lua.',
  scout: 'Mandar batedores', scouting: 'Batedores a caminho', marchHere: 'Marchar para cá', moveHere: 'Mover tropas para cá', truce: 'Pedir trégua', truceUntil: (n: number) => `Trégua por mais ${men(n, 'lua', 'luas')}`, truceChance: (p: number) => `Chance de aceitar: ${p}%. O arroz fica com eles.`,
  noNeighbour: 'Nenhum feudo seu faz fronteira com este.', selectFief: 'Toque em um feudo no mapa.',
  report: (n: number) => (n === 0 ? 'Relato de agora' : `Relato de ${men(n, 'lua', 'luas')} atrás`), tier: ['', 'Contagem por alto', 'Tipos de tropa', 'Relato completo com postos'], about: (n: number) => `Cerca de ${n} soldados`,
  marches: 'Marchas', arrives: (n: number) => `chega em ${men(n, 'lua', 'luas')}`, recall: 'Chamar de volta', noMarches: 'Nenhuma tropa na estrada.', incoming: 'Inimigo a caminho', bandits: 'Bandidos',
  missions: { conquer: 'Conquistar', raid: 'Saquear', move: 'Mover', return: 'Voltando' },
  missionHelp: { conquer: 'Ataca o portão, a muralha e os campos. Quem vence fica com o feudo.', raid: 'Luta só nos campos. Rouba dos estoques e volta.', move: 'Leva soldados e oficiais para outro feudo seu.' },
  from: 'Sai de', stays: 'Fica em casa', goes: 'Marcha', plan: 'Plano do conselho', none: 'Tirar todos', send: 'Dar a ordem de marcha', wing: 'Ala', leader: 'Oficiais que marcham', takes: (n: number) => `A viagem leva ${men(n, 'lua', 'luas')}.`, capacity: (a: number, b: number) => `${a} de ${b} homens que os oficiais podem levar`,
  leftBehind: (n: number) => `${n} soldados ficam para defender.`, leftWeak: (n: number) => `Só ${n} soldados ficam para defender.`,
  council: 'O conselho', chance: (p: number): string => (p >= 90 ? 'Vitória quase certa' : p >= 65 ? 'Boa chance' : p >= 35 ? 'Luta incerta' : p >= 10 ? 'Chance ruim' : 'Derrota quase certa'),
  chanceText: (p: number, l: number) => `Vitória em ${p}% das previsões, com perda de ${l}% dos homens.`, oldReport: 'O relato é antigo. Mande batedores de novo antes de confiar nele.', roughReport: 'O relato é por alto. O conselho está adivinhando os postos.', noReport: 'Sem relato, o conselho não opina. Mande batedores.',
  lord: 'Senhor do clã', levelN: (n: number) => `Nível ${n}`, xp: 'Experiência', points: (n: number) => `${men(n, 'ponto', 'pontos')} para gastar`, chooseTalent: 'Escolha um talento para sempre', talentsOwned: 'Talentos', nextTalent: (n: number) => `Próximo talento no nível ${n}`,
  officers: 'Oficiais', skill: 'Habilidade', leads: (n: number) => `leva ${n} homens`, wounded: (n: number) => `ferido por ${men(n, 'lua', 'luas')}`, onRoad: 'na estrada', hire: 'Contratar oficial', limit: (a: number, b: number) => `${a} de ${b}`, you: 'você',
  ranking: 'Clãs da ilha', score: 'Pontos', fallen: 'caiu', goal: (n: number) => `Una a ilha: conquiste ${n} de 14 feudos. Se ninguém conseguir até a lua 60, vence quem tiver mais pontos (renome + 15 por feudo).`,
  noReports: 'Nenhuma batalha ainda.', victory: 'Vitória', defeat: 'Derrota', attacker: 'Ataque', defender: 'Defesa', why: 'Por que terminou assim', lost: 'perdeu', whatNow: 'Conselho', loot: 'Saque', broke: 'A estrutura foi quebrada.', nobodyFought: 'Ninguém defendia esta frente.',
  battleAt: (p: string) => `Batalha de ${p}`, raidAt: (p: string) => `Saque em ${p}`, wonBy: (n: string) => `${n} venceu.`, helped: (n: string) => `ajudou ${n}`, strong: 'peso',
  oath: 'Propor aliança', oathHelp: (p: number) => `Um aliado manda homens ou ataca com você. Só um por vez. Chance: ${p}%.`, ally: 'Aliado', allyHelp: 'Este clã jurou lutar ao seu lado. O juramento acaba quando um dos dois chega a 7 feudos.', noAllyYet: 'Você não tem aliado. Primeiro consiga uma trégua. Depois proponha a aliança.',
  callHelp: 'Pedir reforços ao aliado', callStrike: 'Pedir que o aliado ataque aqui', helpComes: (n: number, m: number) => `${n} homens ficam com você. Chegam em ${men(m, 'lua', 'luas')}.`, strikeComes: (n: number, m: number) => `${n} homens saqueiam os campos em ${men(m, 'lua', 'luas')}. O saque fica com eles.`, callRest: (n: number) => `O aliado atende de novo em ${men(n, 'lua', 'luas')}.`,
  caravans: 'Caravanas', caravanHelp: (n: number) => `Troque o que sobra. A viagem leva ${men(n, 'lua', 'luas')} e ninguém rouba a carga.`, caravanSend: 'Enviar', caravanGet: 'Receber', caravanGo: 'Mandar caravana', caravanRoad: (n: number, g: string, m: number) => `${n} de ${g} em ${men(m, 'lua', 'luas')}`,
  danger: (w: string, f: string, n: number) => ({ title: `Perigo em ${f}`, text: `${w}: ataque chega em ${men(n, 'lua', 'luas')}. Abra Defesa e toque em Arrumar por mim. Treine lanceiros e arqueiros já. Homens em marcha não defendem.` }),
  person: 'Uma pessoa joga com este clã.', offers: 'Propostas', accept: 'Aceitar', refuse: 'Recusar', offerTruce: 'Propor trégua', offerOath: 'Propor aliança', offerHelp: 'A outra pessoa tem 4 luas para responder.', sendMen: 'Mandar homens', sendMenHelp: 'Os homens passam a servir o seu aliado. Oficiais ficam.',
  news: 'Notícias da lua', quiet: 'Uma lua calma.', seeReport: 'Ver a batalha', decide: 'Uma decisão', openGuide: 'Conselheiro', skipGuide: 'Dispensar conselheiro', nextTip: 'Entendi',
  won: 'A ilha é sua', wonText: (n: string) => `${n} uniu Akitsu. As crônicas vão lembrar deste nome.`, wonRenown: (n: string) => `Sessenta luas se passaram. Nenhum clã tem mais honra que ${n}.`, lostTitle: 'As crônicas falam de outro', lostText: (n: string) => `${n} governa a ilha agora.`, fellText: (n: string) => `O último feudo de ${n} caiu. Outro clã vai unir Akitsu.`, again: 'Jogar outra vez', look: 'Olhar a ilha',
  log: {
    built: (b: string, l: number, f: string) => `${f}: ${b} chegou ao nível ${l}.`, trained: (n: number, u: string, f: string) => `${f}: ${n} ${u} prontos.`, incoming: (w: string, f: string, n: number) => `${w}: ataque a caminho de ${f}! Chega em ${men(n, 'lua', 'luas')}.`,
    scouted: (f: string, t: number) => (t ? `Os batedores voltaram de ${f}.` : `Os batedores foram vistos em ${f} e nada trouxeram.`), spyCaught: (w: string, f: string) => `Batedores de ${w} foram pegos em ${f}.`, arrived: (n: number, f: string) => (n ? `${n} soldados chegaram a ${f}.` : `Oficiais chegaram a ${f}.`),
    hunger: (n: number) => `Sem arroz, ${n} soldados foram embora.`, level: (n: number) => `Você chegou ao nível ${n}.`, officer: (n: string) => `${n} entrou para o clã.`, wounded: (n: string) => `${n} foi ferido.`, truceYes: (w: string) => `${w} aceitou a trégua.`, truceNo: (w: string) => `${w} ficou com o presente e recusou a trégua.`,
    oathYes: (w: string) => `${w} jurou aliança com você.`, oathNo: (w: string) => `${w} ficou com o presente e recusou a aliança.`, oathOver: (w: string) => `A aliança com ${w} acabou.`, allyMarch: (w: string, n: number, f: string, m: number) => `${w} mandou ${n} homens a ${f}. Chegam em ${men(m, 'lua', 'luas')}.`, caravan: (n: number, g: string) => `Uma caravana trouxe ${n} de ${g}.`, offerTruce: (w: string) => `${w} propõe uma trégua.`, offerOath: (w: string) => `${w} propõe um juramento de aliança.`, gift: (w: string, n: number, f: string) => `${w} deu ${n} homens a ${f}.`,
    fallen: (w: string) => `O clã ${w} caiu.`, attackWon: (f: string) => `Vencemos em ${f}.`, attackLost: (f: string) => `Perdemos em ${f}.`, held: (f: string) => `Defendemos ${f}.`, lostFief: (f: string) => `Perdemos ${f}.`, raided: (f: string) => `Saquearam os campos de ${f}.`, took: (w: string, f: string) => `${w} tomou ${f}.`,
  },
}

export const pt: Texts = {
  units: { spear: 'Lanceiros', archer: 'Arqueiros', cavalry: 'Cavalaria', samurai: 'Samurais', sapper: 'Sapadores' },
  unitHelp: {
    spear: 'Param a cavalaria. Baratos. Perdem para samurais.', archer: 'Ótimos na muralha e contra samurais. A cavalaria os atropela.', cavalry: 'Domina os campos e caça arqueiros. Inútil na muralha.',
    samurai: 'Fortes em todo lugar. Caros. Cuidado com arqueiros.', sapper: 'Abrem portões e muralhas. Lutam mal.',
  },
  buildings: { keep: 'Castelo', paddies: 'Arrozais', lumber: 'Serraria', mine: 'Mina', village: 'Vila', dojo: 'Dojo', stables: 'Estábulo', shinobi: 'Casa das sombras', walls: 'Muralha', gate: 'Portão', towers: 'Torres', traps: 'Armadilhas' },
  buildingHelp: {
    keep: 'As outras obras podem ter um nível a mais que o castelo. Dá lugar para mais reserva.', paddies: 'Mais arroz, quase todo no outono.', lumber: 'Mais madeira. A mata também dá um pouco de comida em toda estação.', mine: 'Mais ferro.', village: 'Mais pessoas para trabalhar e lutar.',
    dojo: 'Mais vagas de treino e tropa melhor. Nível 2 libera samurais.', stables: 'Libera cavalaria. Cada nível abre 30 vagas.', shinobi: 'Relatos melhores e aviso mais cedo de ataques.', walls: 'Protege quem está na muralha.', gate: 'Protege quem está no portão.',
    towers: 'Atiram em quem ataca portão ou muralha.', traps: 'Ferem quem entra pelos campos. Perdem um nível quando usadas.',
  },
  posts: { gate: 'Portão', wall: 'Muralha', fields: 'Campos', keep: 'Castelo' },
  postHelp: { gate: 'Lanceiros e samurais seguram bem aqui.', wall: 'O lugar dos arqueiros. Eles também atiram em quem ataca o portão.', fields: 'Protege os estoques de saques. Quem vence aqui cerca o inimigo.', keep: 'A reserva corre para a frente que mais precisa.' },
  seasons: { spring: 'Primavera', summer: 'Verão', autumn: 'Outono', winter: 'Inverno' },
  seasonHelp: { spring: 'O povo cresce mais rápido.', summer: 'A chuva enfraquece os arqueiros.', autumn: 'A colheita chega. Saques rendem mais.', winter: 'Quase sem arroz. Marchas mais longas, cavalaria mais fraca.' },
  terrain: { plain: 'Planície', forest: 'Floresta', mountain: 'Montanha', coast: 'Costa', river: 'Rio' },
  attributes: { war: 'Guerra', command: 'Comando', rule: 'Governo', cunning: 'Astúcia' },
  attributeHelp: { war: 'Força das alas que você lidera no ataque.', command: 'Força da sua defesa e tamanho do seu exército.', rule: 'Mais produção em todos os feudos.', cunning: 'Batedores e armadilhas melhores.' },
  ways: { blade: 'Caminho da lâmina', stone: 'Caminho da pedra', field: 'Caminho do campo', shadow: 'Caminho da sombra', tide: 'Caminho da maré' },
  wayHelp: { blade: 'Guerra alta. Samurais custam menos.', stone: 'Comando alto. Defesas custam menos.', field: 'Governo alto. Mais arroz.', shadow: 'Astúcia alta. Batedores voltam em uma lua.', tide: 'Comando e governo altos. Duas caravanas, sem perda na troca.' },
  talents: { vanguard: 'Vanguarda', quartermaster: 'Intendente', mason: 'Mestre de obras', nightMarch: 'Marcha noturna', riceReform: 'Reforma do arroz', openEyes: 'Olhos abertos', dreadBanner: 'Estandarte do medo', lastStand: 'Última defesa', greatHouse: 'Grande casa' },
  talentHelp: {
    vanguard: 'A ala que você lidera ataca com 10% mais força.', quartermaster: 'Os soldados comem 25% menos.', mason: 'Obras custam 20% menos.', nightMarch: 'Marchas levam uma lua a menos.', riceReform: '15% mais arroz.', openEyes: 'Batedores trazem relatos bem melhores.',
    dreadBanner: 'Os defensores fogem mais cedo.', lastStand: 'Onde você está, o castelo luta com 20% mais força.', greatHouse: 'Mais dois oficiais.',
  },
  traits: { spearMaster: 'Mestre da lança', archeryMaster: 'Mestre do arco', rider: 'Cavaleiro', duelist: 'Duelista', siegewright: 'Engenheiro de cerco', warden: 'Guardião', drillmaster: 'Instrutor' },
  characters: { fierce: 'Feroz: ataca cedo e muito', patient: 'Paciente: constrói e espera', raider: 'Saqueador: ataca campos a cavalo', rich: 'Rico: enriquece e compra exércitos', sly: 'Astuto: espiona e ataca os fracos', balanced: 'Equilibrado' },
  difficulty: { calm: 'Calma', even: 'Justa', harsh: 'Dura' },
  difficultyHelp: { calm: 'Os rivais produzem 20% menos.', even: 'Todos seguem os mesmos números.', harsh: 'Os rivais produzem 20% mais.' },
  errors: {
    over: 'O jogo acabou.', notYours: 'Este feudo não é seu.', busy: 'Já existe uma obra aqui.', maxLevel: 'Nível máximo.', keepFirst: 'Melhore o castelo primeiro.', stores: 'Faltam recursos.', people: 'Falta gente.', needsDojo: 'Precisa de um dojo maior.', needsStables: 'Precisa de um estábulo.',
    queueFull: 'Sem vagas de treino.', badCount: 'Escolha pelo menos 10 soldados.', noLeader: 'Escolha um oficial para liderar.', noRoad: 'Não há estrada até lá.', tooMany: 'Homens demais para estes oficiais.', truce: 'Há uma trégua com este clã.', noPoint: 'Sem pontos.', noTalent: 'Sem talento para escolher.',
    noEvent: 'Nada para decidir.', tooManyOfficers: 'Limite de oficiais. Conquiste mais feudos.', unrest: 'O feudo está em revolta.', ownFief: 'Este feudo já é seu.', already: 'Isto já está em andamento.', refused: 'Recusado.', peace: 'Paz de abertura: até a lua 7, só terras livres.',
    needsTruce: 'Primeiro consiga uma trégua com este clã.', noAlly: 'Você não tem aliado.', noHelp: 'O aliado não tem homens para mandar.', tooSoon: 'O aliado precisa descansar.', caravanFull: 'Todas as caravanas estão na estrada.', noOffer: 'Esta proposta não vale mais.', friendCall: 'Seu aliado é uma pessoa. Combine com ela.',
  },
  factors: {
    numbers: ['O ataque tinha mais homens', 'A defesa tinha mais homens'], matchup: ['O tipo de tropa favoreceu o ataque', 'O tipo de tropa favoreceu a defesa'], cover: ['A defesa lutou sem proteção', 'Muros e terreno protegeram a defesa'], towers: ['', 'As torres feriram o ataque a cada rodada'], traps: ['', 'As armadilhas feriram o ataque'],
    flank: ['O ataque venceu os campos e cercou a defesa', 'A defesa segurou os campos e cercou o ataque'], drill: ['O ataque tinha mais treino', 'A defesa tinha mais treino'], leader: ['O ataque tinha oficiais melhores', 'A defesa tinha oficiais melhores'], season: ['A estação ajudou o ataque', 'A estação ajudou a defesa'], post: ['As tropas de ataque estavam no lugar certo', 'As tropas de defesa estavam no lugar certo'],
    hunger: ['A defesa lutou com fome', 'O ataque lutou com fome'], crowd: ['A defesa se amontoou em pouco espaço', 'O ataque se amontoou em uma frente estreita'], stand: ['', 'O senhor do castelo comandou a última defesa'], mixed: ['As tropas do ataque se cobriram melhor', 'As tropas da defesa se cobriram melhor'],
  },
  advice: {
    numbers: ['Leve mais homens, ou espere o inimigo marchar para fora.', 'Treine mais gente, ou não mande tantos soldados para longe.'], matchup: ['Mude a mistura de tropas: olhe o relato dos batedores e leve o que vence aquele tipo.', 'Mude a mistura de tropas: lanceiros contra cavalaria, arqueiros contra samurais.'],
    cover: ['Leve sapadores para abrir o portão ou a muralha.', 'Melhore a muralha e o portão.'], towers: ['Ataque portão e muralha ao mesmo tempo: as torres dividem os tiros.', 'Construa torres.'], traps: ['Armadilhas gastam um nível por batalha. Um saque pequeno pode gastá-las antes.', 'Construa armadilhas.'],
    flank: ['Ponha cavalaria ou lanceiros na ala dos campos.', 'Deixe lanceiros ou cavalaria nos campos.'], drill: ['Melhore o dojo e dê tempo para a tropa treinar.', 'Melhore o dojo e dê tempo para a tropa treinar.'], leader: ['Ponha um oficial melhor na frente principal.', 'Deixe um bom oficial no portão ou na muralha.'],
    season: ['Escolha outra estação: chuva atrapalha arqueiros e neve atrapalha cavalos.', 'Conte com a estação: chuva atrapalha arqueiros e neve atrapalha cavalos.'], post: ['Ponha cada tropa onde ela luta bem. Cavalaria só nos campos.', 'Ponha cada tropa onde ela luta bem: arqueiros na muralha, lanceiros no portão.'],
    hunger: ['Guarde arroz antes do inverno.', 'Guarde arroz antes do inverno.'], crowd: ['Divida o exército entre portão e muralha.', 'Espalhe os homens entre os postos.'], stand: ['Ataque quando o senhor estiver longe.', 'Fique em casa quando esperar um ataque.'], mixed: ['Leve tropas de vários tipos.', 'Guarde o feudo com tropas de vários tipos.'],
  },
  events: {
    ronin: { title: 'Um ronin no portão', text: 'Uma pessoa sem senhor pede lugar no clã. A espada é velha, mas o olhar é firme.', options: ['Receber', 'Mandar embora'], effects: ['40 de arroz. Ganha um oficial de habilidade 5.', '+1 de renome.'] },
    monks: { title: 'Monges pedem arroz', text: 'O templo da colina alimenta quem perdeu a casa na guerra. Os potes estão vazios.', options: ['Dar arroz', 'Recusar'], effects: ['50 de arroz. +8 de renome e 15 pessoas.', '−4 de renome.'] },
    taxes: { title: 'Os camponeses se ajoelham', text: 'Eles dizem que o imposto deste ano não deixa nada para as crianças.', options: ['Perdoar o imposto', 'Cobrar tudo'], effects: ['40 de arroz. Chegam 35 pessoas.', '+55 de arroz. 25 pessoas vão embora.'] },
    smith: { title: 'Uma ferreira de passagem', text: 'Ela conserta lanças e vende ferro bom. Vai embora amanhã.', options: ['Comprar ferro', 'Consertar armas'], effects: ['45 de arroz por 45 de ferro.', '20 de arroz. +10 de treino.'] },
    bandits: { title: 'Bandidos na estrada', text: 'Eles param as carroças e cobram passagem.', options: ['Caçar os bandidos', 'Pagar'], effects: ['Perde até 6 lanceiros. +5 de renome e experiência.', '30 de arroz e 30 de madeira.'] },
    festival: { title: 'O festival das lanternas', text: 'A vila quer celebrar. Os oficiais preferem mais um dia de treino.', options: ['Fazer a festa', 'Treinar'], effects: ['45 de arroz. +6 de renome e 20 pessoas.', '+6 de treino.'] },
    horses: { title: 'Cavalos do norte', text: 'Um mercador traz quinze cavalos com cavaleiros que buscam trabalho.', options: ['Comprar', 'Deixar passar'], effects: ['50 de arroz e 15 de madeira. +15 de cavalaria.', 'Nada muda.'] },
    deserters: { title: 'Soldados sem bandeira', text: 'Vinte lanceiros fugiram de outro clã. Eles oferecem as lanças a você.', options: ['Aceitar', 'Mandar de volta'], effects: ['+20 lanceiros. −3 de renome.', '+6 de renome.'] },
    carpenters: { title: 'Carpinteiros do templo', text: 'Eles terminaram um grande salão e procuram trabalho antes da chuva.', options: ['Contratar', 'Agradecer'], effects: ['35 de arroz. A obra acaba nesta lua, ou +70 de madeira.', 'Nada muda.'] },
    spy: { title: 'Um espião na cozinha', text: 'A guarda pegou alguém que contava os sacos de arroz para um vizinho.', options: ['Interrogar', 'Devolver com um presente'], effects: ['Relato completo de um feudo inimigo.', '20 de arroz. Trégua de 4 luas com o vizinho.'] },
  },
  net: net_pt,
  ui: ui_pt,
  guide: [
    { title: 'Bem-vindo a Kawabe', text: 'Este feudo é seu. Abra Feudo para ver a cidade e construa uma serraria maior. A madeira faz todo o resto.' },
    { title: 'Gente vira soldado', text: 'Ainda em Feudo, treine 20 lanceiros. Cada soldado é uma pessoa a menos nos campos.' },
    { title: 'Olhos na estrada', text: 'No Mapa, toque em Hamaura ou Sugimori e mande batedores. A névoa cobre o que você não conhece.' },
    { title: 'O tempo passa', text: 'Suas ordens estão dadas. Passe a lua para a obra e o treino andarem.' },
    { title: 'Bandidos estão chegando', text: 'Eles vão atacar os campos. Abra Defesa e ponha pelo menos 40 soldados nos campos.' },
    { title: 'Segure os campos', text: 'Passe as luas até os bandidos chegarem.' },
    { title: 'Leia a batalha', text: 'Abra Batalhas. O relato diz quais motivos decidiram a luta e o que fazer melhor.' },
    { title: 'Hora de marchar', text: 'Treine mais soldados. Depois, no Mapa, escolha uma terra livre com relato e toque em Marchar para cá. Use o plano do conselho, e só marche com boa chance.' },
    { title: 'O caminho está aberto', text: 'Você já tem dois feudos. Leve gente para a fronteira, deixe guarda em casa e guarde arroz para o inverno. Boa sorte.' },
  ],
  help: [
    { title: 'Objetivo', text: 'Conquiste 8 dos 14 feudos. Depois de 60 luas, vence o clã com mais pontos: renome mais 15 por feudo.' },
    { title: 'Quem fica e quem vai', text: 'Toda marcha precisa de um oficial. Homens na estrada não defendem a casa. O inimigo também manda batedores. Antes da lua 7, só terras livres podem ser atacadas.' },
    { title: 'Como a batalha anda', text: 'Primeiro, os campos. Quem vence ali cerca o inimigo. Depois, portão e muralha. Na segunda rodada a reserva do castelo socorre a frente mais fraca. Se uma frente cair, todos fazem a última defesa no castelo.' },
    { title: 'Frentes estreitas', text: 'Só 110 homens lutam bem no portão e 170 na muralha. Um exército grande deve se dividir.' },
    { title: 'Quem vence quem', text: 'Lanceiros vencem cavalaria. Cavalaria vence arqueiros. Arqueiros vencem samurais. Samurais vencem lanceiros. Sapadores abrem muros. Um exército misto luta melhor, porque uma tropa cobre a outra.' },
    { title: 'Aliados', text: 'Peça uma trégua e depois proponha uma aliança. O aliado manda reforços ou saqueia um inimigo a seu pedido. Quando um dos dois chega a 7 feudos, a aliança acaba.' },
    { title: 'Estações', text: 'O outono traz a maior parte do arroz. No inverno quase nada cresce, as marchas levam uma lua a mais e tropas longe de casa comem mais.' },
  ],
}

const ui_en: typeof ui_pt = {
  subtitle: 'One island, six clans, one castle to keep.',
  newGame: 'New game', continue: 'Continue', load: 'Open a saved file', save: 'Save to a file', saved: 'Game saved in this browser',
  badFile: 'This file is not a Kuni game.', lordName: 'Name of the lord or lady', clanName: 'Clan name', way: 'Way of the house',
  difficulty: 'Difficulty', guideOn: 'First game: I want a counsellor', begin: 'Begin', back: 'Back', close: 'Close', language: 'Language',
  overwrite: 'A new game replaces the game saved in this browser.',
  map: 'Map', fief: 'Fief', defence: 'Defence', clan: 'Clan', reports: 'Battles', menu: 'Menu', help: 'How to play',
  rice: 'Rice', wood: 'Wood', iron: 'Iron', people: 'People', army: 'Soldiers', renown: 'Renown', fiefs: 'Fiefs',
  endMoon: 'End the moon', moonOf: (m, y) => `Moon ${m} of 60, year ${y}`, perMoon: 'per moon', eats: 'soldiers eat',
  hungry: 'There is no rice. Soldiers are leaving.',
  works: 'Works', defences: 'Defences', train: 'Train soldiers', build: 'Build', improve: 'Improve', building: (n) => `In progress: ${men(n, 'moon', 'moons')}`,
  level: (n) => (n ? `Level ${n}` : 'Not built'), moons: (n) => men(n, 'moon', 'moons'), max: 'Highest level',
  labour: 'Labour', labourLow: (p) => `Too few hands: the fields give ${p}%.`, drill: 'Drill of the troops', unrest: (n) => `Unrest: half income and no recruits for ${men(n, 'moon', 'moons')}.`,
  steward: 'A steward builds alone', training: 'In training', room: (n) => `Room: ${n}`, recruit: (n) => `Train ${n}`,
  arrange: 'Arrange for me', reserve: 'Reserve', officersHere: 'Officers here', noOfficers: 'No officer in this fief.', noMen: 'No soldiers in this fief.',
  dragHint: 'Use − and + to move 5 soldiers. Everyone else waits in the keep as the reserve.', step: 'Move by',
  crowded: (n) => `More than ${n} here get in each other’s way.`, keepRun: (n) => `Up to ${n} men of the reserve run to help the gate or the wall.`,
  free: 'Free land', yours: 'Your fief', owner: 'Owner', unknown: 'You do not know who defends this fief. Send scouts.', capital: 'The old capital: +1 renown every moon.',
  scout: 'Send scouts', scouting: 'Scouts on the way', marchHere: 'March here', moveHere: 'Move troops here', truce: 'Ask for a truce', truceUntil: (n) => `Truce for ${men(n, 'more moon', 'more moons')}`, truceChance: (p) => `Chance to accept: ${p}%. They keep the rice.`,
  noNeighbour: 'None of your fiefs borders this one.', selectFief: 'Tap a fief on the map.',
  report: (n) => (n === 0 ? 'Report from now' : `Report from ${men(n, 'moon', 'moons')} ago`), tier: ['', 'Rough count', 'Troop types', 'Full report with posts'], about: (n) => `About ${n} soldiers`,
  marches: 'Marches', arrives: (n) => `arrives in ${men(n, 'moon', 'moons')}`, recall: 'Call back', noMarches: 'No troops on the road.', incoming: 'Enemy on the way', bandits: 'Bandits',
  missions: { conquer: 'Conquer', raid: 'Raid', move: 'Move', return: 'Coming home' },
  missionHelp: { conquer: 'Attacks the gate, the wall and the fields. The winner takes the fief.', raid: 'Fights only in the fields. Steals from the stores and comes home.', move: 'Takes soldiers and officers to another fief of yours.' },
  from: 'Leaves from', stays: 'Stays home', goes: 'Marches', plan: 'Plan of the council', none: 'Clear all', send: 'Give the marching order', wing: 'Wing', leader: 'Officers who march', takes: (n) => `The road takes ${men(n, 'moon', 'moons')}.`, capacity: (a, b) => `${a} of ${b} men the officers can lead`,
  leftBehind: (n) => `${n} soldiers stay to defend.`, leftWeak: (n) => `Only ${n} soldiers stay to defend.`,
  council: 'The council', chance: (p) => (p >= 90 ? 'Almost certain victory' : p >= 65 ? 'Good chance' : p >= 35 ? 'Uncertain fight' : p >= 10 ? 'Poor chance' : 'Almost certain defeat'),
  chanceText: (p, l) => `Victory in ${p}% of the forecasts, with ${l}% of the men lost.`, oldReport: 'The report is old. Scout again before you trust it.', roughReport: 'The report is rough. The council is guessing the posts.', noReport: 'Without a report the council has no opinion. Send scouts.',
  lord: 'Head of the clan', levelN: (n) => `Level ${n}`, xp: 'Experience', points: (n) => `${men(n, 'point', 'points')} to spend`, chooseTalent: 'Choose one talent, forever', talentsOwned: 'Talents', nextTalent: (n) => `Next talent at level ${n}`,
  officers: 'Officers', skill: 'Skill', leads: (n) => `leads ${n} men`, wounded: (n) => `wounded for ${men(n, 'moon', 'moons')}`, onRoad: 'on the road', hire: 'Hire an officer', limit: (a, b) => `${a} of ${b}`, you: 'you',
  ranking: 'Clans of the island', score: 'Score', fallen: 'fallen', goal: (n) => `Unite the island: hold ${n} of 14 fiefs. If nobody does by moon 60, the highest score wins (renown + 15 per fief).`,
  noReports: 'No battles yet.', victory: 'Victory', defeat: 'Defeat', attacker: 'Attack', defender: 'Defence', why: 'Why it ended this way', lost: 'lost', whatNow: 'Advice', loot: 'Loot', broke: 'The structure was broken.', nobodyFought: 'Nobody defended this front.',
  battleAt: (p) => `Battle of ${p}`, raidAt: (p) => `Raid on ${p}`, wonBy: (n) => `${n} won.`, helped: (n) => `helped ${n}`, strong: 'weight',
  oath: 'Propose an oath', oathHelp: (p) => `An ally sends men or strikes with you. Only one at a time. Chance: ${p}%.`, ally: 'Ally', allyHelp: 'This clan swore to fight at your side. The oath ends when one of you holds 7 fiefs.', noAllyYet: 'You have no ally. First get a truce. Then propose an oath.',
  callHelp: 'Ask the ally for men', callStrike: 'Ask the ally to strike here', helpComes: (n, m) => `${n} men stay with you. They arrive in ${men(m, 'moon', 'moons')}.`, strikeComes: (n, m) => `${n} men raid the fields in ${men(m, 'moon', 'moons')}. They keep the loot.`, callRest: (n) => `The ally answers again in ${men(n, 'moon', 'moons')}.`,
  caravans: 'Caravans', caravanHelp: (n) => `Trade what you can spare. The trip takes ${men(n, 'moon', 'moons')} and nobody can steal the load.`, caravanSend: 'Send', caravanGet: 'Receive', caravanGo: 'Send a caravan', caravanRoad: (n, g, m) => `${n} ${g} in ${men(m, 'moon', 'moons')}`,
  danger: (w, f, n) => ({ title: `Danger in ${f}`, text: `${w}: an attack arrives in ${men(n, 'moon', 'moons')}. Open Defence and tap Arrange for me. Train spearmen and archers now. Men on a march do not defend.` }),
  person: 'A person plays this clan.', offers: 'Offers', accept: 'Accept', refuse: 'Refuse', offerTruce: 'Offer a truce', offerOath: 'Offer an oath', offerHelp: 'The other person has 4 moons to answer.', sendMen: 'Send men', sendMenHelp: 'The men will serve your ally. Officers stay.',
  news: 'News of the moon', quiet: 'A quiet moon.', seeReport: 'See the battle', decide: 'A decision', openGuide: 'Counsellor', skipGuide: 'Dismiss the counsellor', nextTip: 'Understood',
  won: 'The island is yours', wonText: (n) => `${n} united Akitsu. The chronicles will remember the name.`, wonRenown: (n) => `Sixty moons have passed. No clan has more honour than ${n}.`, lostTitle: 'The chronicles speak of another', lostText: (n) => `${n} rules the island now.`, fellText: (n) => `The last fief of ${n} has fallen. Another clan will unite Akitsu.`, again: 'Play again', look: 'Look at the island',
  log: {
    built: (b, l, f) => `${f}: ${b} reached level ${l}.`, trained: (n, u, f) => `${f}: ${n} ${u} ready.`, incoming: (w, f, n) => `${w}: an attack is on the way to ${f}! It arrives in ${men(n, 'moon', 'moons')}.`,
    scouted: (f, t) => (t ? `The scouts are back from ${f}.` : `The scouts were seen in ${f} and brought nothing.`), spyCaught: (w, f) => `Scouts of ${w} were caught in ${f}.`, arrived: (n, f) => (n ? `${n} soldiers arrived in ${f}.` : `Officers arrived in ${f}.`),
    hunger: (n) => `Without rice, ${n} soldiers left.`, level: (n) => `You reached level ${n}.`, officer: (n) => `${n} joined the clan.`, wounded: (n) => `${n} was wounded.`, truceYes: (w) => `${w} accepted the truce.`, truceNo: (w) => `${w} kept the gift and refused the truce.`,
    oathYes: (w) => `${w} swore an oath with you.`, oathNo: (w) => `${w} kept the gift and refused the oath.`, oathOver: (w) => `The oath with ${w} is over.`, allyMarch: (w, n, f, m) => `${w} sent ${n} men to ${f}. They arrive in ${men(m, 'moon', 'moons')}.`, caravan: (n, g) => `A caravan brought ${n} ${g}.`, offerTruce: (w) => `${w} offers a truce.`, offerOath: (w) => `${w} offers an oath.`, gift: (w, n, f) => `${w} gave ${n} men to ${f}.`,
    fallen: (w) => `The ${w} clan has fallen.`, attackWon: (f) => `We won in ${f}.`, attackLost: (f) => `We lost in ${f}.`, held: (f) => `We held ${f}.`, lostFief: (f) => `We lost ${f}.`, raided: (f) => `The fields of ${f} were raided.`, took: (w, f) => `${w} took ${f}.`,
  },
}

export const en: Texts = {
  units: { spear: 'Spearmen', archer: 'Archers', cavalry: 'Cavalry', samurai: 'Samurai', sapper: 'Sappers' },
  unitHelp: {
    spear: 'Stop cavalry. Cheap. Lose to samurai.', archer: 'Great on the wall and against samurai. Cavalry rides them down.', cavalry: 'Rules the fields and hunts archers. Useless on a wall.',
    samurai: 'Strong everywhere. Expensive. Beware of archers.', sapper: 'Open gates and walls. Fight badly.',
  },
  buildings: { keep: 'Keep', paddies: 'Paddies', lumber: 'Lumber camp', mine: 'Mine', village: 'Village', dojo: 'Dojo', stables: 'Stables', shinobi: 'House of shadows', walls: 'Wall', gate: 'Gate', towers: 'Towers', traps: 'Traps' },
  buildingHelp: {
    keep: 'Other works can be one level above the keep. Makes room for a bigger reserve.', paddies: 'More rice, most of it in autumn.', lumber: 'More wood. The woods also give a little food in every season.', mine: 'More iron.', village: 'More people to work and to fight.',
    dojo: 'More training room and better troops. Level 2 opens samurai.', stables: 'Opens cavalry. Each level has room for 30.', shinobi: 'Better reports and earlier warning of attacks.', walls: 'Protects the men on the wall.', gate: 'Protects the men at the gate.',
    towers: 'Shoot at everyone who attacks gate or wall.', traps: 'Hurt those who come through the fields. Lose one level when used.',
  },
  posts: { gate: 'Gate', wall: 'Wall', fields: 'Fields', keep: 'Keep' },
  postHelp: { gate: 'Spearmen and samurai hold well here.', wall: 'The place for archers. They also shoot at those who attack the gate.', fields: 'Protects the stores from raids. The winner here flanks the enemy.', keep: 'The reserve runs to the front that needs it most.' },
  seasons: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
  seasonHelp: { spring: 'The people grow faster.', summer: 'Rain weakens archers.', autumn: 'The harvest comes in. Raids steal more.', winter: 'Almost no rice. Longer marches, weaker cavalry.' },
  terrain: { plain: 'Plain', forest: 'Forest', mountain: 'Mountain', coast: 'Coast', river: 'River' },
  attributes: { war: 'War', command: 'Command', rule: 'Rule', cunning: 'Cunning' },
  attributeHelp: { war: 'Strength of the wings you lead in attack.', command: 'Strength of your defence and size of your army.', rule: 'More income in every fief.', cunning: 'Better scouts and traps.' },
  ways: { blade: 'Way of the blade', stone: 'Way of the stone', field: 'Way of the field', shadow: 'Way of the shadow', tide: 'Way of the tide' },
  wayHelp: { blade: 'High war. Samurai cost less.', stone: 'High command. Defences cost less.', field: 'High rule. More rice.', shadow: 'High cunning. Scouts return in one moon.', tide: 'High command and rule. Two caravans, no loss in trade.' },
  talents: { vanguard: 'Vanguard', quartermaster: 'Quartermaster', mason: 'Master mason', nightMarch: 'Night march', riceReform: 'Rice reform', openEyes: 'Open eyes', dreadBanner: 'Banner of dread', lastStand: 'Last stand', greatHouse: 'Great house' },
  talentHelp: {
    vanguard: 'The wing you lead attacks with 10% more strength.', quartermaster: 'Soldiers eat 25% less.', mason: 'Works cost 20% less.', nightMarch: 'Marches take one moon less.', riceReform: '15% more rice.', openEyes: 'Scouts bring much better reports.',
    dreadBanner: 'Defenders run earlier.', lastStand: 'Where you stand, the keep fights with 20% more strength.', greatHouse: 'Two more officers.',
  },
  traits: { spearMaster: 'Master of the spear', archeryMaster: 'Master of the bow', rider: 'Rider', duelist: 'Duellist', siegewright: 'Siege engineer', warden: 'Warden', drillmaster: 'Drillmaster' },
  characters: { fierce: 'Fierce: attacks early and often', patient: 'Patient: builds and waits', raider: 'Raider: rides against fields', rich: 'Rich: gets wealthy, then buys armies', sly: 'Sly: spies and strikes the weak', balanced: 'Balanced' },
  difficulty: { calm: 'Calm', even: 'Even', harsh: 'Harsh' },
  difficultyHelp: { calm: 'Rivals produce 20% less.', even: 'Everyone follows the same numbers.', harsh: 'Rivals produce 20% more.' },
  errors: {
    over: 'The game is over.', notYours: 'This fief is not yours.', busy: 'Another work is in progress here.', maxLevel: 'Highest level.', keepFirst: 'Improve the keep first.', stores: 'Not enough stores.', people: 'Not enough people.', needsDojo: 'Needs a bigger dojo.', needsStables: 'Needs stables.',
    queueFull: 'No training room.', badCount: 'Choose at least 10 soldiers.', noLeader: 'Choose an officer to lead.', noRoad: 'There is no road.', tooMany: 'Too many men for these officers.', truce: 'There is a truce with this clan.', noPoint: 'No points.', noTalent: 'No talent to choose.',
    noEvent: 'Nothing to decide.', tooManyOfficers: 'Officer limit. Take more fiefs.', unrest: 'The fief is in unrest.', ownFief: 'This fief is already yours.', already: 'This is already under way.', refused: 'Refused.', peace: 'Opening peace: until moon 7, only free land.',
    needsTruce: 'First get a truce with this clan.', noAlly: 'You have no ally.', noHelp: 'The ally has no men to send.', tooSoon: 'The ally needs rest.', caravanFull: 'All caravans are on the road.', noOffer: 'This offer is no longer open.', friendCall: 'Your ally is a person. Talk to them.',
  },
  factors: {
    numbers: ['The attack had more men', 'The defence had more men'], matchup: ['The troop types favoured the attack', 'The troop types favoured the defence'], cover: ['The defence fought without cover', 'Walls and terrain protected the defence'], towers: ['', 'The towers hurt the attack in every round'], traps: ['', 'The traps hurt the attack'],
    flank: ['The attack won the fields and flanked the defence', 'The defence held the fields and flanked the attack'], drill: ['The attack was better drilled', 'The defence was better drilled'], leader: ['The attack had better officers', 'The defence had better officers'], season: ['The season helped the attack', 'The season helped the defence'], post: ['The attacking troops stood in the right place', 'The defending troops stood in the right place'],
    hunger: ['The defence fought hungry', 'The attack fought hungry'], crowd: ['The defence was packed into too little space', 'The attack was packed into a narrow front'], stand: ['', 'The lord commanded the last stand'], mixed: ['The attacking troops covered each other better', 'The defending troops covered each other better'],
  },
  advice: {
    numbers: ['Bring more men, or wait until the enemy marches out.', 'Train more men, or do not send so many away.'], matchup: ['Change the mix of troops: read the scout report and bring what beats that type.', 'Change the mix of troops: spearmen against cavalry, archers against samurai.'],
    cover: ['Bring sappers to open the gate or the wall.', 'Improve the wall and the gate.'], towers: ['Attack gate and wall together: the towers must split their arrows.', 'Build towers.'], traps: ['Traps lose one level per battle. A small raid can use them up first.', 'Build traps.'],
    flank: ['Put cavalry or spearmen in the wing for the fields.', 'Leave spearmen or cavalry in the fields.'], drill: ['Improve the dojo and give the troops time to train.', 'Improve the dojo and give the troops time to train.'], leader: ['Put a better officer at the main front.', 'Leave a good officer at the gate or on the wall.'],
    season: ['Choose another season: rain hurts archers and snow hurts horses.', 'Use the season: rain hurts archers and snow hurts horses.'], post: ['Put each troop where it fights well. Cavalry only in the fields.', 'Put each troop where it fights well: archers on the wall, spearmen at the gate.'],
    hunger: ['Store rice before winter.', 'Store rice before winter.'], crowd: ['Split the army between gate and wall.', 'Spread the men over the posts.'], stand: ['Attack when the lord is away.', 'Stay home when you expect an attack.'], mixed: ['Bring troops of several kinds.', 'Guard the fief with troops of several kinds.'],
  },
  events: {
    ronin: { title: 'A ronin at the gate', text: 'Someone without a lord asks for a place in the clan. The sword is old, but the eyes are steady.', options: ['Welcome them', 'Send them away'], effects: ['40 rice. Gain an officer of skill 5.', '+1 renown.'] },
    monks: { title: 'Monks ask for rice', text: 'The temple on the hill feeds people who lost their homes in the war. Its jars are empty.', options: ['Give rice', 'Refuse'], effects: ['50 rice. +8 renown and 15 people.', '−4 renown.'] },
    taxes: { title: 'The farmers kneel', text: 'They say this year’s tax leaves nothing for the children.', options: ['Forgive the tax', 'Collect it all'], effects: ['40 rice. 35 people arrive.', '+55 rice. 25 people leave.'] },
    smith: { title: 'A travelling smith', text: 'She mends spears and sells good iron. She leaves tomorrow.', options: ['Buy iron', 'Mend the weapons'], effects: ['45 rice for 45 iron.', '20 rice. +10 drill.'] },
    bandits: { title: 'Bandits on the road', text: 'They stop the carts and ask for a toll.', options: ['Hunt them', 'Pay'], effects: ['Lose up to 6 spearmen. +5 renown and experience.', '30 rice and 30 wood.'] },
    festival: { title: 'The lantern festival', text: 'The village wants to celebrate. The officers prefer one more day of drill.', options: ['Hold the festival', 'Drill'], effects: ['45 rice. +6 renown and 20 people.', '+6 drill.'] },
    horses: { title: 'Horses from the north', text: 'A merchant brings fifteen horses, with riders who look for work.', options: ['Buy', 'Let them pass'], effects: ['50 rice and 15 wood. +15 cavalry.', 'Nothing changes.'] },
    deserters: { title: 'Soldiers without a banner', text: 'Twenty spearmen ran from another clan. They offer you their spears.', options: ['Accept', 'Send them back'], effects: ['+20 spearmen. −3 renown.', '+6 renown.'] },
    carpenters: { title: 'Temple carpenters', text: 'They finished a great hall and want work before the rain.', options: ['Hire them', 'Thank them'], effects: ['35 rice. Your work ends this moon, or +70 wood.', 'Nothing changes.'] },
    spy: { title: 'A spy in the kitchen', text: 'The guards caught someone who was counting rice bags for a neighbour.', options: ['Question them', 'Return them with a gift'], effects: ['A full report on one enemy fief.', '20 rice. A 4-moon truce with the neighbour.'] },
  },
  net: {
    loading: 'Opening the world…', closed: 'This server keeps worlds for friends.', closedHelp: 'Open the invite link that you received. The host of the server makes the invites.', lost: 'This link no longer works.', lostHelp: 'Ask the host for a new link.',
    key: 'Invite or password of the host', enter: 'Enter', alone: 'Play without friends', retry: 'Try again', room: 'Choose your clan', save: 'Enter the world', change: 'Save changes', waiting: 'You are in the world. The game starts when the host opens the era.', nextEra: 'An era is running. You enter in the next one.', people: 'Who is here', you: 'you',
    next: 'Next moon', newEra: 'New era', paused: 'Paused', offline: 'No connection. Trying again…', since: 'Since your last visit', steward: 'You were away, and the steward kept the house. They built, trained and defended, but started no war.', eras: 'Past eras', eraLine: (n, w) => `Era ${n}: ${w}`, leave: 'Leave this browser', leaveHelp: 'To come back, open your invite link.',
    host: 'Worlds on this server', hostHelp: 'Keep the address of this page. Here you make worlds and invites, but you do not see the secrets of the clans.', newWorld: 'Create world', worldName: 'Name of the world', seats: 'Invites', moonLength: 'Length of a moon, in minutes', awayMoons: 'Moons without a visit until the steward takes over', catchUp: 'Most moons to catch up if the server stops',
    links: 'Send one link to each person. They appear only now.', copy: 'Copy', copied: 'Link copied.', free: 'Invite not used yet', newLink: 'Replace the link', newLinkAsk: 'The old link and the browsers that used it stop working. Replace it?', addSeat: 'One more invite', start: 'Open the era', startHelp: 'People who have not chosen a clan wait for the next era. The computer plays the clans that are left.', pause: 'Pause', resume: 'Go on', remove: 'Delete the world', removeAsk: 'The world and its history are gone forever. Delete it?', yes: 'Yes', no: 'No',
    status: (era, moon) => `Era ${era}, moon ${moon}`, notStarted: 'Not started yet', over: 'Era ended', lastVisit: (d) => d === 0 ? 'visited today' : d === 1 ? 'visited 1 day ago' : `visited ${d} days ago`,
    errors: { badLink: 'This link no longer works.', badName: 'Use only letters, numbers, spaces and hyphens.', nameTaken: 'This clan name is taken.', badRequest: 'The server did not understand the request.', notStarted: 'The game has not started yet.', started: 'This era has started already.', paused: 'The world is paused.', nobody: 'Nobody has chosen a clan yet.', full: 'There is no more room.', noWorld: 'This world is gone.', tooMany: 'Too many requests. Wait a moment.', notAllowed: 'Not allowed.', offline: 'No connection to the server.' },
  },
  ui: ui_en,
  guide: [
    { title: 'Welcome to Kawabe', text: 'This fief is yours. Open Fief to see the town, and build a bigger lumber camp. Wood makes everything else.' },
    { title: 'People become soldiers', text: 'Still in Fief, train 20 spearmen. Each soldier is one person less in the fields.' },
    { title: 'Eyes on the road', text: 'On the Map, tap Hamaura or Sugimori and send scouts. Mist covers what you do not know.' },
    { title: 'Time passes', text: 'Your orders are given. End the moon to let the work and the training go on.' },
    { title: 'Bandits are coming', text: 'They will attack the fields. Open Defence and put at least 40 soldiers in the fields.' },
    { title: 'Hold the fields', text: 'End the moons until the bandits arrive.' },
    { title: 'Read the battle', text: 'Open Battles. The report says which reasons decided the fight and what to do better.' },
    { title: 'Time to march', text: 'Train more soldiers. Then, on the Map, choose a free land with a report and tap March here. Use the plan of the council, and march only with a good chance.' },
    { title: 'The road is open', text: 'You hold two fiefs now. Bring men to the border, leave a guard at home and store rice for winter. Good luck.' },
  ],
  help: [
    { title: 'Goal', text: 'Hold 8 of the 14 fiefs. After 60 moons the highest score wins: renown plus 15 per fief.' },
    { title: 'Who stays and who goes', text: 'Every march needs an officer. Men on the road do not defend their home. The enemy sends scouts too. Before moon 7, only free land can be attacked.' },
    { title: 'How a battle goes', text: 'First, the fields. The winner there flanks the enemy. Then gate and wall. In the second round the reserve runs from the keep to the weaker front. If a front falls, everyone makes the last stand in the keep.' },
    { title: 'Narrow fronts', text: 'Only 110 men fight well at a gate and 170 at a wall. A big army should split.' },
    { title: 'Who beats whom', text: 'Spearmen beat cavalry. Cavalry beats archers. Archers beat samurai. Samurai beat spearmen. Sappers open walls. A mixed army fights better, because one troop covers the other.' },
    { title: 'Allies', text: 'Ask for a truce, then propose an oath. The ally sends men or raids an enemy when you ask. When one of you holds 7 fiefs, the oath ends.' },
    { title: 'Seasons', text: 'Autumn brings most of the rice. In winter almost nothing grows, marches take one more moon, and troops away from home eat more.' },
  ],
}
