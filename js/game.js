// ---------- core game ----------
const W = 960, H = 600, WALL = 40;
const ROOMS_PER_FLOOR = 6; // rooms before the boss

const Game = (() => {
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  const api = {};

  let p = null;              // player
  let mode = 'title';        // title | play | modal | bar | dead
  let floor = 0, loop = 0, roomIdx = 0, room = null;
  let enemies = [], pb = [], eb = [], pickups = [], parts = [], texts = [], areas = [], holes = [], bolts = [], spawns = [], warns = [];
  let bg = null, time = 0, shake = 0, hitstop = 0, slow = 0, nightMod = null, shopVisited = false, runTime = 0;
  let boss = null, eid = 1, transition = null, diff = DIFFS.rock, charId = 'mina', floorBoss = 'grog';
  const input = { keys: {}, mx: W / 2, my: H / 2, down: false, right: false, auto: false };

  // ---------- player ----------
  function newPlayer() {
    return {
      x: W / 2, y: H - 110, r: 5, hp: diff.startHp, aim: -Math.PI / 2, moving: false,
      s: { dmg: 10, dmgMul: 1, rate: 3.4, rateMul: 1, shotSpeed: 520, range: 0.72, size: 5, count: 1, spread: 0.17, pierce: 0, bounce: 0, homing: 0,
        crit: 0.05, critMul: 2, speed: 235, maxHp: diff.startHp, magnet: 70, dashCd: 0.9, dashInv: 0.26, coinMul: 1, coinBonus: 0, backShot: 0, split: 0, explode: 0,
        orbitals: 0, ringEvery: 0, lifeKills: 0, inacc: 0, elemPow: 1, invMul: 1, clearOnHit: 0, fractal: 0, greed: 0, reactMul: 1, reactCd: 1, syrup: 0,
        skMul: 1, skKeep: 0, skTip: 0, block: 0, rush: 0, blood: 0, mixHeal: 0, chainPlus: 0, tipMul: 1, philo: 0, dashErase: 0, revive: 0, curse: 1, skInv: 0, boomMul: 1, lastStand: 0 },
      el: { fire: 0, ice: 0, volt: 0, venom: 0, void: 0 },
      ess: { fire: 0, ice: 0, volt: 0, venom: 0, void: 0 },
      rec: {}, mixes: [], relics: [], sets: [], coins: 0, reacts: {},
      fireT: 0, shotN: 0, dashT: 0, dashCdT: 0, dashDir: [0, 0], dashHit: new Set(), inv: 0,
      kills: 0, bosses: 0, elites: 0, hits: 0, route: [], sk: 0, buffT: 0, skBossT: 0, rerolls: 0, look: CHARS[0].look, lifeCount: 0, saves: 0, trailT: 0, stormT: 0, novaT: 0, afterimg: [],
    };
  }
  const R = id => (p.rec[id] || 0);
  const st = {
    dmg: () => (R('sunrise') && room && room.t < 4 && room.state !== 'clear' ? 1 + 0.7 * R('sunrise') : 1) * p.s.dmg * p.s.dmgMul * (1 + 0.08 * p.el.fire) * Math.pow(1.35, R('eclipse')) * (1 + 0.12 * p.s.blood * Math.max(0, p.s.maxHp - p.hp)) * (p.s.greed ? 1 + 0.01 * Math.floor(p.coins / 10) : 1) * (p.s.lastStand && p.hp <= 1 ? 1 + p.s.lastStand : 1),
    rate: () => Math.pow(1.25, R('blaze')) * (p.s.bell && p.hp <= 1 ? 2 : 1) * (p.buffT > 0 ? 1.8 : 1) * p.s.rate * p.s.rateMul * (1 + 0.08 * p.el.volt) * (p.s.rush && room && room.t < 8 && (room.state === 'fight' || room.state === 'bossfight') ? 1 + 0.6 * p.s.rush : 1),
    count: () => p.s.count + Math.floor(p.el.void / 2) + R('cosmic'),
    homing: () => p.s.homing + p.el.void * 0.9 + 1.2 * R('cosmic'),
    pierce: () => p.s.pierce + 2 * R('plasma'),
    speed: () => p.s.shotSpeed * Math.pow(1.3, R('plasma')),
    size: () => p.s.size * (R('eclipse') ? 1.45 : 1),
    crit: () => Math.min(0.9, p.s.crit + 0.15 * R('prism')),
    dashCd: () => p.s.dashCd * (R('warp') ? 0.5 : 1),
    pow: () => p.s.elemPow,
  };
  api.st = st;

  // ---------- spawning helpers ----------
  function particle(x, y, vx, vy, color, life = 0.5, size = 3) {
    if (parts.length > 800) parts.shift();
    parts.push({ x, y, vx, vy, color, t: life, max: life, size });
  }
  function burst(x, y, color, n = 14, sp = 220, life = 0.5, size = 3) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = rand(0.3, 1) * sp; particle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, rand(0.5, 1) * life, size * rand(0.6, 1.3)); }
  }
  function ring(x, y, r, color, life = 0.35) { parts.push({ ring: true, x, y, r0: 4, r, color, t: life, max: life }); }
  function num(x, y, v, color = '#fff', size = 16) {
    if (!Save.data.settings.nums && typeof v === 'number') return;
    if (texts.length > 90) texts.shift();
    texts.push({ x: x + rand(-6, 6), y, vy: -60, t: 0.75, str: typeof v === 'number' ? String(Math.round(v)) : v, color, size });
  }
  api.particle = particle;

  function addShake(v) { shake = Math.min(18, shake + v); }

  function makeEnemy(type, x, y, elite = false) {
    const d = ENEMIES[type];
    const hpMul = (1 + 0.4 * floor + 0.06 * roomIdx) * (1 + loop * 1.3) * (elite ? 3.4 : 1) * diff.hp * (p.s.curse || 1);
    const e = {
      id: eid++, type, x, y, vx: 0, vy: 0, r: d.r * (elite ? 1.45 : 1), hp: d.hp * hpMul, maxHp: d.hp * hpMul,
      speed: d.speed * (1 + 0.05 * floor + loop * 0.1) * (elite ? 1.1 : 1) * diff.spd * (nightMod === 'haste' ? 1.18 : 1), color: d.color, ai: d.ai, elite, seed: Math.random() * 10,
      t: rand(0.5, 2), state: 'walk', flash: 0, burn: 0, burnDps: 0, poison: 0, pstacks: 0, slow: 0, slowAmt: 0, frozen: 0,
      dotAcc: 0, dotT: 0, orbCd: 0, wind: 0, dashA: 0, spin: 0, split: d.split,
      elem: pick(ESS_IDS), rcd: 0, shock: 0, vmark: 0, stun: 0, brittle: 0, bt: rand(1, 2),
    };
    if (elite) {
      e.affix = pick(Object.keys(AFFIXES).filter(k => (AFFIXES[k].from || 0) <= floor + loop));
      if (e.affix === 'hasty') e.speed *= 1.55;
      if (e.affix === 'barrier') { e.shieldMax = e.maxHp * 0.3; e.shield = e.shieldMax; e.shT = 0; }
    }
    enemies.push(e); return e;
  }
  function queueSpawn(type, elite = false, pos = null) {
    let x, y, tries = 0;
    do {
      x = pos ? pos[0] : rand(WALL + 40, W - WALL - 40); y = pos ? pos[1] : rand(WALL + 40, H - WALL - 60);
      tries++;
    } while (!pos && tries < 40 && (Math.hypot(x - p.x, y - p.y) < 200 || hitsPillar(x, y, 24)));
    spawns.push({ type, x, y, t: 0.75, elite });
    const g = ENEMIES[type].group; if (g && !pos) for (let i = 1; i < g; i++) spawns.push({ type, x: clamp(x + rand(-40, 40), WALL + 20, W - WALL - 20), y: clamp(y + rand(-40, 40), WALL + 20, H - WALL - 20), t: 0.75, elite: false });
  }

  // ---------- rooms ----------
  function hitsPillar(x, y, r) { return room && room.pillars.some(o => Math.hypot(x - o.x, y - o.y) < o.r + r); }

  function genWaves(type) {
    const f = FLOORS[floor];
    const budget = Math.round((5 + floor * 3 + roomIdx + loop * 4 + (type === 'elite' ? 3 : type === 'curse' ? 7 : 0)) * diff.dens);
    const nW = type === 'elite' ? 2 : (roomIdx === 0 ? 2 : 3);
    const waves = [];
    for (let w = 0; w < nW; w++) {
      let b = Math.round(budget * (0.75 + w * 0.2)); const list = [];
      while (b > 0) {
        const t = pick(f.pool), c = ENEMIES[t].cost;
        if (c > b && b < 2) { list.push(['slime', false]); break; }
        if (c > b) continue;
        list.push([t, false]); b -= c;
      }
      waves.push(list);
    }
    if (type === 'curse') { for (let w = 0; w < waves.length; w++) waves[w].push([pick(f.pool.filter(t => t !== 'turret')), true]); }
    else if (type === 'elite') { waves[1].push([pick(f.pool.filter(t => t !== 'turret')), true]); waves[0].push([pick(f.pool.filter(t => t !== 'turret')), true]); }
    else if (floor + loop + roomIdx >= 2 && Math.random() < diff.elite + (nightMod === 'vip' ? 0.45 : 0)) waves[waves.length - 1].push([pick(f.pool.filter(t => t !== 'turret')), true]);
    return waves;
  }

  // floor gimmicks: barrels (F1), ice patches (F2), tesla coils (F3), all of them on F4
  function freeSpot(r, tries = 30) {
    for (let k = 0; k < tries; k++) {
      const x = rand(120, W - 120), y = rand(110, H - 170);
      if (Math.hypot(x - W / 2, y - (H - 100)) < 150) continue;
      if (room.pillars.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 30)) continue;
      return { x, y };
    }
    return null;
  }
  function makeHazards(type) {
    const hz = [];
    if (type !== 'combat' && type !== 'elite' && type !== 'curse') return hz;
    const f = floor === 3 ? pick([0, 1, 2]) : floor;
    if (f === 0) { const n = 1 + Math.floor(rand(0, 3)); for (let i = 0; i < n; i++) { const s = freeSpot(18); if (s) room.pillars.push({ ...s, r: 16, barrel: true, hp: 30 + 12 * floor }); } }
    if (f === 1) { const n = 2 + Math.floor(rand(0, 2)); for (let i = 0; i < n; i++) { const s = freeSpot(70); if (s) hz.push({ k: 'ice', ...s, r: rand(60, 85) }); } }
    if (f === 2) {
      for (let i = 0; i < 12; i++) {
        const a = freeSpot(20), b = freeSpot(20); if (!a || !b) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 220 || d > 520) continue;
        hz.push({ k: 'coil', a, b, t: rand(0, 2), cyc: 3.4 }); room.pillars.push({ x: a.x, y: a.y, r: 13, coil: true }, { x: b.x, y: b.y, r: 13, coil: true }); break;
      }
    }
    return hz;
  }
  function segDist(px, py, a, b) { const vx = b.x - a.x, vy = b.y - a.y, u = clamp(((px - a.x) * vx + (py - a.y) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - a.x - vx * u, py - a.y - vy * u); }
  function barrelBoom(o) {
    room.pillars = room.pillars.filter(q => q !== o);
    explode(o.x, o.y, 115, 40 + st.dmg() * 4, '#ff8a3d', null);
    burst(o.x, o.y, '#ffb347', 30, 320, 0.6, 4); addShake(8);
    if (Math.hypot(p.x - o.x, p.y - o.y) < 105) hurtPlayer(1, false, '樽の爆発');
  }
  function updateHazards(dt) {
    if (!room.haz) return;
    for (const h of room.haz) {
      if (h.k === 'ice') {
        if (Math.hypot(p.x - h.x, p.y - h.y) < h.r) p.onIce = true;
        for (const e of enemies) if (!e.dead && !e.boss && !e.air && Math.hypot(e.x - h.x, e.y - h.y) < h.r) { e.slow = Math.max(e.slow || 0, 0.25); e.slowAmt = Math.max(e.slowAmt || 0, 0.45); }
      } else if (h.k === 'coil') {
        h.t += dt; const ph = h.t % h.cyc;
        if (ph > h.cyc - 1.1 && ph < h.cyc - 0.35) warns.push({ line: true, x: h.a.x, y: h.a.y, a: Math.atan2(h.b.y - h.a.y, h.b.x - h.a.x), len: Math.hypot(h.b.x - h.a.x, h.b.y - h.a.y), t: dt * 1.5, color: '#ffe14a' });
        if (ph >= h.cyc - 0.35) {
          if (!h.zapped) { h.zapped = true; Audio.S.zap(); for (let i = 0; i < 3; i++) bolt(h.a.x, h.a.y, h.b.x, h.b.y, '#ffe14a'); }
          else if (Math.random() < 0.5) bolt(h.a.x, h.a.y, h.b.x, h.b.y, '#fff7a0');
          if (segDist(p.x, p.y, h.a, h.b) < 14) hurtPlayer(1, false, 'テスラコイルの放電');
          for (const e of enemies) if (!e.dead && !e.boss && segDist(e.x, e.y, h.a, h.b) < e.r + 6 && !(e.coilHit > h.t - 0.4)) { e.coilHit = h.t; damage(e, 30 + st.dmg() * 2.5, false, '#ffe14a'); }
        } else h.zapped = false;
      }
    }
  }
  function makePillars(type) {
    const out = [];
    if (type !== 'combat' && type !== 'elite' && type !== 'curse' && type !== 'happy') return out;
    const n = Math.floor(rand(0, 5));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 20; k++) {
        const o = { x: rand(150, W - 150), y: rand(130, H - 150), r: rand(18, 30) };
        if (Math.hypot(o.x - W / 2, o.y - (H - 110)) < 120) continue;
        if (out.some(q => Math.hypot(q.x - o.x, q.y - o.y) < q.r + o.r + 60)) continue;
        out.push(o); break;
      }
    }
    return out;
  }

  function enterRoom(type) {
    if (p.route.length > ROOMS_PER_FLOOR) p.route = [];
    p.decoys = (p.decoys || []).filter(q => q.ren);
    p.route.push(type);
    enemies = []; pb = []; eb = []; pickups = []; areas = []; holes = []; bolts = []; spawns = []; warns = []; boss = null;
    room = { type, state: 'fight', waves: [], wave: 0, doors: [], pillars: makePillars(type), t: 0 };
    room.haz = makeHazards(type);
    p.x = W / 2; p.y = H - 100; p.inv = Math.max(p.inv, 0.6);
    UI.bossBar(null);
    if (type === 'combat' || type === 'elite' || type === 'curse') {
      room.waves = genWaves(type);
      startWave();
      if (type === 'elite') UI.banner('エリート', '強敵の気配…');
      if (type === 'curse') { p.hp = Math.max(1, p.hp - 1); UI.flashHurt(); Audio.S.hurt(); UI.banner('呪いの間', 'ハートを1つ捧げた…'); }
    } else if (type === 'happy') {
      room.happy = HAPPY_T; room.hk = 0; room.spT = 1.2; room.waves = [[]];
      UI.banner('ハッピーアワー', `${HAPPY_T}秒間、客が押し寄せる。さばくほどコインがはずむ`); Audio.S.coin(); Audio.music(6);
    } else if (type === 'boss') {
      room.state = 'boss'; room.bossDelay = 1.4; Audio.music(5);
      UI.banner(BOSSES[floorBoss].name, `${FLOORS[floor].name} の主`);
      Audio.S.boss();
    } else {
      room.state = 'special'; room.specialT = 0.45;
    }
    UI.hud(true);
  }

  function startWave() {
    for (const [t, el] of room.waves[room.wave]) queueSpawn(t, el);
  }

  const HAPPY_T = 20;
  function happyTick(dt) {
    room.happy -= dt; room.spT -= dt;
    const alive = enemies.filter(e => !e.dead).length;
    if (room.spT <= 0 && alive + spawns.length < 6 + floor + loop) {
      room.spT = Math.max(0.42, (1.05 - floor * 0.12) / diff.dens);
      const pool = FLOORS[floor].pool.filter(t => t !== 'turret' && t !== 'healer');
      queueSpawn(pick(pool), floor + loop >= 2 && Math.random() < 0.08);
    }
    if (room.happy <= 0) { room.happy = 0; UI.banner('閉店！', '残った客を片づけろ'); Audio.S.door(); Audio.music(floor); }
  }

  function roomCleared() {
    room.state = 'clear';
    if (curMut() === 'party') for (let i = 0; i < 2; i++) dropEss(W / 2 + rand(-60, 60), H / 2 + rand(-40, 40));
    Audio.S.clear();
    // vacuum pickups
    for (const k of pickups) k.vac = true;
    const t = room.type;
    if ((t === 'combat' || t === 'elite' || t === 'curse' || t === 'happy') && p.s.bucket) for (let i = 0; i < p.s.bucket; i++) dropEss(W / 2 + rand(-60, 60), H / 2 + rand(-40, 40));
    if (t === 'happy') {
      const n = room.hk || 0, c = 3 + Math.round(n * 0.6);
      for (let i = 0; i < 2; i++) dropEss(W / 2 + rand(-40, 40), H / 2 + rand(-30, 30));
      dropCoins(W / 2, H / 2, c);
      later(300, () => UI.banner(`${n}人さばいた！`, `ご祝儀 コイン${c}枚`));
      if (n >= 30) Ach.give('happyHr');
      makeDoors();
    } else if (t === 'combat') {
      for (let i = 0; i < 2; i++) dropEss(W / 2 + rand(-40, 40), H / 2 + rand(-30, 30));
      dropCoins(W / 2, H / 2, 3 + floor);
      makeDoors();
    } else if (t === 'curse') {
      p.stamps = (p.stamps || 0) + 1; later(300, () => UI.banner(`VIPの印 ${Math.min(2, p.stamps)} / 2`, p.stamps >= 2 ? 'ラスト・オーダーの先に、何かがある…' : '呪いを破った証'));
      for (let i = 0; i < 3; i++) dropEss(W / 2 + rand(-50, 50), H / 2 + rand(-30, 30));
      dropCoins(W / 2, H / 2, 10 + floor * 3);
      later(500, () => offerRelics(['epic', 'legendary'], '呪いを破った！ 伝説級のレリックを1つ選ぶ', makeDoors));
    } else if (t === 'elite') {
      for (let i = 0; i < 2; i++) dropEss(W / 2 + rand(-40, 40), H / 2 + rand(-30, 30));
      dropCoins(W / 2, H / 2, 6 + floor * 2);
      later(500, () => offerRelics(['rare', 'epic', 'legendary'], 'エリート撃破！ レリックを1つ選ぶ', makeDoors));
    } else if (t === 'boss') {
      // handled by bossDefeated
    } else makeDoors();
  }

  function makeDoors() {
    room.state = 'clear';
    let types;
    if (roomIdx >= ROOMS_PER_FLOOR - 1) types = shopVisited ? ['boss'] : ['shop', 'boss'];
    else {
      const pool = [['combat', 30], ['treasure', 13], ['elite', roomIdx >= 1 ? 15 : 0], ['shop', shopVisited || roomIdx < 1 ? 0 : 12], ['rest', roomIdx >= 2 ? 10 : 0], ['event', 14], ['curse', roomIdx >= 2 && p.hp >= 3 ? 6 : 0], ['happy', roomIdx >= 1 ? 8 : 0]];
      const n = Math.random() < 0.55 ? 3 : 2; types = [];
      while (types.length < n) {
        const tot = pool.reduce((a, q) => a + q[1], 0); let r = Math.random() * tot, chosen = 'combat';
        for (const q of pool) { r -= q[1]; if (r <= 0) { chosen = q[0]; break; } }
        if (!types.includes(chosen)) types.push(chosen);
      }
    }
    const n = types.length;
    room.doors = types.map((t, i) => ({ type: t, x: W / 2 + (i - (n - 1) / 2) * 220, y: WALL - 4 }));
    Audio.S.door();
  }

  function goDoor(d) {
    if (transition) return;
    transition = { t: 0, door: d };
    UI.fade(true);
    setTimeout(() => {
      if (d.type === 'bar') { transition = null; toBar(); return; }
      if (d.type === 'vip') { transition = null; UI.fade(false); UI.openBar('vip', startVip); return; }
      if (d.type !== 'boss') roomIdx++;
      if (d.type === 'shop') shopVisited = true;
      enterRoom(d.type);
      UI.fade(false);
      setTimeout(() => (transition = null), 250);
    }, 260);
  }

  function specialRoom() {
    const t = room.type;
    if (t === 'treasure') offerRelics(null, '宝物庫：レリックを1つ選ぶ', makeDoors);
    else if (t === 'shop') openShop();
    else if (t === 'rest') {
      const heal = Math.max(0, Math.min(diff.rest || 2, p.s.maxHp - p.hp)); p.hp += heal; Audio.S.heal();
      mode = 'modal';
      UI.modal({ title: '休憩所', note: heal > 0 ? `ハートが${heal}つ回復した。` : 'ハートは満タンだ。かわりにコインを5枚拾った。', body: `<p class="evt">${esc(pick(STORY.rest))}</p>`,
        buttons: [{ label: '先へ進む', cls: 'go', fn: () => { if (heal <= 0) p.coins += 5; UI.close(); mode = 'play'; makeDoors(); } }] });
    } else if (t === 'event') {
      const ev = pick(EVENTS); mode = 'modal';
      const render = (resultHTML) => {
        if (resultHTML) {
          UI.modal({ title: ev.title, body: `<p class="evt">${resultHTML}</p>`, buttons: [{ label: '先へ進む', cls: 'go', fn: () => { UI.close(); mode = p.hp > 0 ? 'play' : mode; if (p.hp > 0) makeDoors(); } }] });
          return;
        }
        UI.modal({ title: ev.title, body: `<p class="evt">${esc(ev.text)}</p>`,
          buttons: ev.choices.map(c => ({ label: c.label, disabled: c.cond && !c.cond(api), fn: () => { Audio.S.click(); render(c.run(api)); } })) });
      };
      render(null);
    }
  }

  // ---------- relics ----------
  function rollRelic(rarities, exclude = []) {
    const f = floor + loop;
    const w = { common: Math.max(15, 60 - f * 12), rare: 28 + f * 2, epic: 10 + f * 5, legendary: 3 + f * 2.5 };
    const pool = RELICS.filter(r => (!rarities || rarities.includes(r.r)) && !exclude.includes(r.id) && (!r.lock || perk(r.lock)));
    const tot = pool.reduce((a, r) => a + w[r.r], 0);
    let x = Math.random() * tot;
    for (const r of pool) { x -= w[r.r]; if (x <= 0) return r; }
    return pool[0];
  }
  function giveRelic(rel) {
    const rs = Save.data.stats.rel = Save.data.stats.rel || {}; rs[rel.id] = (rs[rel.id] || 0) + 1;
    p.relics.push(rel.id); rel.apply(p); p.hp = Math.min(p.hp, p.s.maxHp);
    Audio.S.relic(); UI.relics(p);
    num(p.x, p.y - 30, rel.name, RARITY[rel.r].color, 18);
    checkSets(true);
  }
  function checkSets(show) {
    p.sets = p.sets || [];
    for (const s of SETS) {
      if (p.sets.includes(s.id) || !s.need.every(id => p.relics.includes(id))) continue;
      p.sets.push(s.id); s.apply(p); p.hp = Math.min(p.hp, p.s.maxHp);
      const ss = Save.data.stats.sets = Save.data.stats.sets || {}; ss[s.id] = (ss[s.id] || 0) + 1; Save.write();
      if (show) { UI.toast(`セット完成！「${s.name}」`, s.desc); later(500, () => { Audio.S.relic(); ring(p.x, p.y, 90, '#ffc83d', 0.5); burst(p.x, p.y, '#ffc83d', 30, 260, 0.6, 3); }); }
    }
  }
  function offerRelics(rarities, title, after) {
    const list = [];
    for (let i = 0; i < 3; i++) list.push(rollRelic(rarities, list.map(r => r.id)));
    mode = 'modal';
    UI.relicChoice(list, title, rel => {
      if (rel) giveRelic(rel); else { p.coins += 10; Audio.S.coin(); }
      UI.close(); mode = 'play'; after && after();
    }, p.rerolls > 0 ? () => { p.rerolls--; Audio.S.shake(); offerRelics(rarities, title, after); } : null, p.rerolls);
  }
  api.rollRelic = rollRelic; api.giveRelic = giveRelic;

  function openShop() {
    mode = 'modal';
    const pm = (1 + loop * 0.5) * Math.max(0.4, 1 - 0.1 * (p.s.shopDisc || 0));
    const price = { common: 12, rare: 22, epic: 38, legendary: 60 };
    const items = [];
    const rels = [];
    for (let i = 0; i < 3; i++) { const r = rollRelic(null, rels.map(x => x.id)); rels.push(r); items.push({ kind: 'relic', rel: r, price: Math.round(price[r.r] * pm) }); }
    items.push({ kind: 'heart', price: Math.round(8 * pm) });
    const e1 = pick(ESS_IDS), e2 = pick(ESS_IDS.filter(k => k !== e1));
    items.push({ kind: 'ess', ess: e1, price: Math.round(7 * pm) }, { kind: 'ess', ess: e2, price: Math.round(7 * pm) });
    items.push({ kind: 'maxhp', price: Math.round(30 * pm) });
    items.push({ kind: 'skill', price: Math.round(10 * pm) });
    items.push({ kind: 'reroll', price: Math.round(6 * pm), n: 0 });
    const buy = it => {
      if (it.sold || p.coins < it.price) { Audio.S.deny(); return; }
      if (it.kind === 'heart' && p.hp >= p.s.maxHp) { Audio.S.deny(); return; }
      if (it.kind === 'skill' && p.sk >= skNeed()) { Audio.S.deny(); return; }
      p.coins -= it.price;
      if (it.kind === 'relic') { giveRelic(it.rel); it.sold = true; }
      else if (it.kind === 'heart') { p.hp = Math.min(p.s.maxHp, p.hp + 1); Audio.S.heal(); }
      else if (it.kind === 'ess') { p.ess[it.ess] += 2; Audio.S.buy(); it.sold = true; }
      else if (it.kind === 'maxhp') { p.s.maxHp += 1; p.hp += 1; Audio.S.heal(); it.sold = true; }
      else if (it.kind === 'skill') { p.sk = skNeed(); Audio.S.buy(); it.sold = true; }
      else if (it.kind === 'reroll') {
        const keep = items.filter(x => x.kind === 'relic' && !x.sold).map(x => x.rel.id);
        for (const x of items) if (x.kind === 'relic' && !x.sold) { x.rel = rollRelic(null, keep.concat(items.filter(y => y.kind === 'relic').map(y => y.rel.id))); x.price = Math.round(price[x.rel.r] * pm); }
        it.n++; it.price = Math.round((6 + 4 * it.n) * pm); Audio.S.shake();
      }
      render();
    };
    const render = () => UI.shop(items, p, buy, () => { UI.close(); mode = 'play'; makeDoors(); });
    render();
  }

  // ---------- drops ----------
  function dropEss(x, y, k = curMut() === 'mono' && runCfg.chal && p.monoEl ? p.monoEl : pick(ESS_IDS)) { pickups.push({ kind: 'ess', ess: k, x, y, vx: rand(-80, 80), vy: rand(-80, 80), t: 0 }); }
  function dropCoins(x, y, n) {
    if (runCfg.chal === 'nocoin') return; n = Math.round(n * p.s.coinMul * (nightMod === 'tips' ? 2 : 1)); for (let i = 0; i < n; i++) pickups.push({ kind: 'coin', x, y, vx: rand(-160, 160), vy: rand(-160, 160), t: 0 }); }
  function dropHeart(x, y) { pickups.push({ kind: 'heart', x, y, vx: rand(-60, 60), vy: rand(-60, 60), t: 0 }); }

  // ---------- combat ----------
  function fire() {
    const n = st.count(), a0 = p.aim, sp = Math.min(p.s.spread, 1.1 / Math.max(1, n - 1));
    const dmg = st.dmg(), spd = st.speed(), size = st.size();
    p.shotN++;
    const mk = (a, opts = {}) => {
      a += rand(-p.s.inacc, p.s.inacc);
      pb.push({ x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: size, dmg, life: p.s.range, pierce: st.pierce(), bounce: p.s.bounce,
        homing: st.homing(), hit: [], gen: 0, frac: p.s.fractal ? 0.22 : 0, kind: 'n', ...opts });
    };
    for (let i = 0; i < n; i++) mk(a0 + (i - (n - 1) / 2) * sp);
    for (let i = 0; i < p.s.backShot; i++) mk(a0 + Math.PI + (i - (p.s.backShot - 1) / 2) * 0.2);
    if (R('hellfire') && p.shotN % Math.max(2, 7 - R('hellfire')) === 0) mk(a0, { kind: 'fireball', r: 13, dmg: dmg * 3, pierce: 0, vx: Math.cos(a0) * spd * 0.7, vy: Math.sin(a0) * spd * 0.7, life: p.s.range * 1.4 });
    if (p.s.ringEvery && p.shotN % p.s.ringEvery === 0) for (let i = 0; i < 16; i++) mk(a0 + i * Math.PI / 8, { gen: 1 });
    { let top = null, lv = 0; for (const k of ESS_IDS) if (p.el[k] > lv) { lv = p.el[k]; top = k; } Audio.S.shoot(top); }
  }

  function damage(e, amount, crit = false, color = null, show = true) {
    if (e.dead || e.inv > 0) return;
    if (e.frozen > 0) amount *= 1.5 * (p.s.frozenMul || 1);
    if (e.brittle > 0) amount *= 1.4;
    if (R('nightshade') && e.poison > 0) amount *= 1 + 0.2 * R('nightshade');
    if (e.shield > 0) {
      const a = Math.min(e.shield, amount); e.shield -= a; amount -= a; e.shT = 3.5;
      if (e.shield <= 0) { ring(e.x, e.y, e.r + 24, '#9ecbff'); burst(e.x, e.y, '#9ecbff', 16, 220, 0.4); Audio.S.block(); }
      if (amount <= 0) { e.flash = 0.06; if (show) num(e.x, e.y - e.r, Math.round(a), '#9ecbff', 13); return; }
    }
    e.hp -= amount; e.flash = 0.06;
    if (show) num(e.x, e.y - e.r, amount, color || (crit ? '#ffe14a' : '#ffffff'), crit ? 22 : 15);
    if (e.hp <= 0) kill(e);
  }

  function onHit(e, b) {
    let dmg = b.dmg;
    const crit = Math.random() < st.crit();
    if (crit) { dmg *= p.s.critMul; Audio.S.crit(); } else Audio.S.hit();
    const kb = e.boss ? 0 : (e.elite ? 40 : 110);
    const bl = Math.hypot(b.vx, b.vy) || 1;
    e.vx += b.vx / bl * kb; e.vy += b.vy / bl * kb;
    burst(b.x, b.y, crit ? '#ffe14a' : '#ffffff', crit ? 8 : 4, 160, 0.25, 2);
    procs(e, dmg, b, crit);
    damage(e, dmg, crit);
  }

  function marks(e, dt) {
    if (e.shock > 0) e.shock -= dt; if (e.vmark > 0) e.vmark -= dt; if (e.rcd > 0) e.rcd -= dt; if (e.brittle > 0) e.brittle -= dt;
  }
  function procs(e, dmg, b, crit) {
    const pow = st.pow(), L = { ...p.el };
    if (p.s.syrup && Math.random() < 0.5) { const k = pick(ESS_IDS); L[k] = Math.max(L[k], p.s.syrup); }
    if (p.s.philo) for (const k of ESS_IDS) L[k] = Math.max(L[k], 1);
    // which elements were already on the enemy before this hit
    const had = { fire: e.burn > 0, ice: e.slow > 0 || e.frozen > 0, volt: e.shock > 0, venom: e.poison > 0, void: e.vmark > 0 };
    if (L.fire) { e.burn = 3; e.burnDps = Math.max(e.burnDps, (3 * L.fire + dmg * 0.12) * pow); }
    if (L.ice) {
      e.slow = 1.5; e.slowAmt = Math.min(0.6, 0.15 * L.ice);
      if (L.ice >= 3 && Math.random() < Math.min(0.5, 0.05 * L.ice * pow) * (e.boss ? 0.3 : 1)) { e.frozen = (e.boss ? 0.45 : 1.3) * (R('glacier') ? 1.5 : 1); Audio.S.freeze(); burst(e.x, e.y, '#bdf3ff', 8, 120, 0.4); }
    }
    if (L.volt) { e.shock = 2.5; if (Math.random() < Math.min(0.8, 0.12 * L.volt * pow)) chain(e, dmg * 0.55 * pow * (1 + 0.5 * R('spark')), 1 + Math.floor(L.volt / 2) + p.s.chainPlus + 2 * R('spark')); }
    if (L.venom) { e.poison = 4; e.pstacks = Math.min((5 * L.venom + 3) * (R('nightshade') ? 2 : 1), e.pstacks + 1 + R('aurora')); }
    if (L.void) e.vmark = 2.5;
    if (L.void >= 3 && Math.random() < 0.05 && holes.length < 6) hole(e.x, e.y);
    if (p.s.explode && b) explode(b.x, b.y, 38 + 10 * p.s.explode, dmg * 0.45 * p.s.explode, '#ffae2b', e);
    if (R('hazard') && b && Math.random() < Math.min(0.5, 0.12 * R('hazard'))) { explode(b.x, b.y, 50, dmg * 1.2 + 8, '#b6ff3d', e); e.poison = Math.max(e.poison, 2); e.pstacks = Math.min(5 * Math.max(1, p.el.venom) + 3, (e.pstacks || 0) + 1); }
    if (p.s.split && b && b.gen === 0 && b.kind === 'n') {
      for (let i = 0; i < 3 * p.s.split; i++) { const a = Math.random() * 6.283; pb.push({ x: b.x, y: b.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: Math.max(3, b.r * 0.65), dmg: b.dmg * 0.4, life: 0.35, pierce: 0, bounce: 0, homing: 1.5, hit: [e.id], gen: 1, frac: 0, kind: 'split' }); }
    }
    if (crit && R('prism')) explode(e.x, e.y, 60, dmg * 0.7 * R('prism'), pick(['#ff6a3d', '#6fd8ff', '#ffe14a', '#7dff6a', '#c070ff']), null);
    if (b && b.kind === 'fireball') explode(b.x, b.y, 95, dmg * 1.2, '#ff6a3d', null);
    // elemental reaction: a newly applied element meets a different one already on the enemy
    if (e.rcd <= 0 && !e.dead) {
      for (const a of ESS_IDS) {
        if (!L[a]) continue;
        const c = ESS_IDS.find(k => k !== a && had[k]);
        if (c) { react(e, a, c, dmg, L); break; }
      }
    }
  }

  function react(e, a, c, dmg, L) {
    const r = reactionFor(a, c);
    if (!r) return;
    e.rcd = 0.9 * p.s.reactCd;
    const rd = dmg * (1 + 0.25 * (L[a] + (L[c] || p.el[c] || 1))) * p.s.reactMul * st.pow();
    p.reacts[r.id] = (p.reacts[r.id] || 0) + 1;
    if (!Save.data.reacts.includes(r.id)) { Save.data.reacts.push(r.id); Save.write(); UI.banner(`化学反応「${r.name}」`, r.desc, 1.6); }
    num(e.x, e.y - e.r - 16, r.name + '!', r.color, 19);
    const near = (rad, skipSelf) => enemies.filter(o => !o.dead && (!skipSelf || o !== e) && Math.hypot(o.x - e.x, o.y - e.y) < rad + o.r);
    switch (r.id) {
      case 'steam':
        e.burn = 0; e.frozen = 0; e.slow = 0;
        burst(e.x, e.y, '#ffffff', 26, 320, 0.7, 5); explode(e.x, e.y, 80, rd * 2.0, '#f4f4ff', null); break;
      case 'overload':
        for (const o of near(95, false)) { const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1; if (!o.boss) { o.vx += dx / d * 420; o.vy += dy / d * 420; } o.stun = o.boss ? 0.25 : 0.7; }
        explode(e.x, e.y, 95, rd * 1.5, '#ff9a3d', null); break;
      case 'ignite': {
        const st2 = e.pstacks; e.poison = 0; e.pstacks = 0;
        damage(e, rd + st2 * 6 * st.pow(), false, '#c6ff3d');
        for (const o of near(100, true)) { o.burn = 3; o.burnDps = Math.max(o.burnDps, e.burnDps || 6); burst(o.x, o.y, '#ff6a3d', 6, 120, 0.4); }
        ring(e.x, e.y, 100, '#c6ff3d'); Audio.S.boom(); break;
      }
      case 'supercon': {
        let n = 0;
        for (const o of near(220, true).sort((x, y) => Math.hypot(x.x - e.x, x.y - e.y) - Math.hypot(y.x - e.x, y.y - e.y))) {
          if (n++ >= 4) break;
          bolt(e.x, e.y, o.x, o.y, '#9ef6ff'); o.frozen = o.boss ? 0.35 : 0.9; damage(o, rd * 0.8, false, '#9ef6ff');
        }
        e.frozen = e.boss ? 0.35 : 0.9; damage(e, rd * 0.8, false, '#9ef6ff'); Audio.S.zap(); break;
      }
      case 'brittle':
        e.brittle = 4; damage(e, rd * 0.6, false, '#7dffd0'); burst(e.x, e.y, '#7dffd0', 14, 160, 0.5); Audio.S.freeze(); break;
      case 'corrode': {
        const stacks = Math.max(1, e.pstacks);
        damage(e, rd + stacks * 3 * st.pow(), false, '#d8ff4a');
        for (const o of near(180, true).slice(0, 3)) { bolt(e.x, e.y, o.x, o.y, '#d8ff4a'); o.poison = 4; o.pstacks = Math.min(5 * Math.max(1, p.el.venom) + 3, o.pstacks + Math.ceil(stacks / 2)); damage(o, rd * 0.5, false, '#d8ff4a'); }
        Audio.S.zap(); break;
      }
      case 'singular':
        if (holes.length < 8) hole(e.x, e.y); damage(e, rd * 0.8, false, '#c070ff'); break;
    }
  }

  function chain(from, dmg, n) {
    const seen = new Set([from.id]); let cur = from;
    for (let i = 0; i < n; i++) {
      let best = null, bd = 190;
      for (const e of enemies) { if (e.dead || seen.has(e.id)) continue; const d = Math.hypot(e.x - cur.x, e.y - cur.y); if (d < bd) { bd = d; best = e; } }
      if (!best) break;
      seen.add(best.id); bolt(cur.x, cur.y, best.x, best.y, '#ffe14a');
      if (R('aurora')) { best.frozen = best.boss ? 0.3 : 0.9; best.poison = 4; best.pstacks = Math.min(5 * p.el.venom + 3, best.pstacks + 2); }
      damage(best, dmg, false, '#ffe14a');
      cur = best;
    }
    Audio.S.zap();
  }
  function bolt(x1, y1, x2, y2, color) {
    const pts = [[x1, y1]], n = 6;
    for (let i = 1; i < n; i++) { const u = i / n; pts.push([x1 + (x2 - x1) * u + rand(-12, 12), y1 + (y2 - y1) * u + rand(-12, 12)]); }
    pts.push([x2, y2]); bolts.push({ pts, t: 0.16, color });
  }
  function explode(x, y, r, dmg, color, skip) {
    ring(x, y, r, color, 0.3); burst(x, y, color, 16, r * 3, 0.4, 3.5);
    dmg *= p.s.boomMul || 1;
    for (const e of enemies) if (!e.dead && e !== skip && Math.hypot(e.x - x, e.y - y) < r + e.r) damage(e, dmg, false, color);
    addShake(3); Audio.S.boom();
  }
  function hole(x, y) { const t = R('abyss') ? 1.4 * (1 + 0.8 * R('abyss')) : 1.4; holes.push({ x, y, t, max: t, r: 105, tick: 0, abyss: !!R('abyss') }); }

  function kill(e) {
    if (e.dead) return;
    e.dead = true;
    if (e.boss) { bossDefeated(e); return; }
    p.kills++; if (e.elite) p.elites++;
    if (room.happy > 0) room.hk++;
    p.sk = Math.min(skNeed(), p.sk + (e.elite ? 3 : 1));
    const ek = Save.data.stats.ek = Save.data.stats.ek || {}; ek[e.type] = (ek[e.type] || 0) + 1;
    burst(e.x, e.y, e.color, e.elite ? 40 : 18, 260, 0.6, 3.5);
    Audio.S.kill();
    if (e.elite) { hitstop = 0.06; addShake(6); }
    // drops
    if (Math.random() < (e.elite ? 1 : 0.17)) dropEss(e.x, e.y, e.elem);
    if (e.elite) dropEss(e.x, e.y, e.elem);
    if (e.affix === 'volatile') { ringShot(e.x, e.y, 14, 170 * bspd(), Math.random(), { color: '#ff3d55' }); ring(e.x, e.y, 60, '#ff3d55'); }
    if (Math.random() < 0.45) dropCoins(e.x, e.y, (e.elite ? 5 : 1) + Math.floor(Math.random() * 2) + p.s.coinBonus);
    if (Math.random() < diff.heart + (e.elite ? 0.2 : 0)) dropHeart(e.x, e.y);
    if (p.s.lifeKills) { p.lifeCount++; if (p.lifeCount >= p.s.lifeKills) { p.lifeCount = 0; if (p.hp < p.s.maxHp) { p.hp++; num(p.x, p.y - 24, '+♥', '#ff4f7a', 18); Audio.S.heal(); } } }
    // on-death procs
    const el = p.el;
    if (el.fire >= 3 && e.burn > 0) explode(e.x, e.y, 55 + el.fire * 5, 10 * el.fire * st.pow(), '#ff6a3d', e);
    if (el.ice >= 3 && e.frozen > 0) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; pb.push({ x: e.x, y: e.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 4, dmg: st.dmg() * 0.6, life: 0.4, pierce: 1, bounce: 0, homing: 0, hit: [e.id], gen: 1, frac: 0, kind: 'shard' }); } burst(e.x, e.y, '#bdf3ff', 14, 200, 0.5); }
    if (el.venom >= 3 && e.poison > 0) areas.push({ x: e.x, y: e.y, r: 50 + el.venom * 4, t: 3, max: 3, kind: 'poison', tick: 0 });
    if (p.s.neon && Math.random() < 0.25 * p.s.neon) { const near = enemies.filter(o => !o.dead && o !== e).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, 2); for (const o of near) { bolt(e.x, e.y, o.x, o.y, '#ff4fa6'); damage(o, st.dmg() * 1.4, false, '#ff4fa6'); } if (near.length) Audio.S.zap(); }
    if (R('glacier') && e.frozen > 0) { p.sk = Math.min(skNeed(), p.sk + 2 * R('glacier')); p.coins += R('glacier'); }
    if (R('thunder') && e.poison > 0) { const near = enemies.filter(o => !o.dead && o !== e).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, 3 * R('thunder')); for (const o of near) { bolt(e.x, e.y, o.x, o.y, '#ffe14a'); damage(o, st.dmg() * 1.6 * st.pow(), false, '#ffe14a'); o.shock = Math.max(o.shock || 0, 1); } if (near.length) Audio.S.zap(); }
    if (R('lotus')) for (let i = 0; i < 3 * R('lotus'); i++) { const a = Math.random() * 6.283; pb.push({ x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 5, dmg: st.dmg() * 0.8, life: 1.4, pierce: 0, bounce: 0, homing: 6, hit: [e.id], gen: 1, frac: 0, kind: 'wisp' }); }
    if (e.split) for (let i = 0; i < 2; i++) { const m = makeEnemy('mini', e.x + rand(-10, 10), e.y + rand(-10, 10)); m.vx = rand(-200, 200); m.vy = rand(-200, 200); }
    if (e.type === 'bomber') explode(e.x, e.y, 80, 30 + floor * 10, '#ffd23f', e);
  }

  function rumble(ms, s = 0.6) {
    if (Save.data.settings.vib === false) return;
    try {
      if (pad.on) { const gps = navigator.getGamepads ? navigator.getGamepads() : []; for (const gp of gps) if (gp && gp.connected && gp.vibrationActuator && gp.vibrationActuator.playEffect) { gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * 0.6 }).catch(() => {}); break; } }
      else if (touch.on && navigator.vibrate) navigator.vibrate(ms);
    } catch (e) { /* not supported */ }
  }
  const who = e => e.boss ? e.name : (e.elite ? 'エリートの' : '') + ((ENEMIES[e.type] || {}).name || '敵');
  let shooter = '';
  function hurtPlayer(n = 1, force = false, cause = '') {
    if (!force && (p.inv > 0 || p.dashT > 0)) return;
    if (!force && (p.s.block || R('snow')) && Math.random() < Math.min(0.6, p.s.block + 0.2 * R('snow'))) { p.inv = 0.5; num(p.x, p.y - 26, 'ブロック', '#ffc83d', 16); ring(p.x, p.y, 30, '#ffc83d'); Audio.S.crit(); return; }
    p.hp -= n; p.hits++; if (room) room.hit = true; p.cause = cause || 'アクシデント';
    if (p.hp <= 0 && R('dragon') && p.saves < R('dragon')) { p.saves++; p.hp = 1; UI.banner('竜の息吹', '致命傷を耐えた！'); }
    if (p.hp <= 0 && p.s.revive > 0) { p.s.revive--; p.hp = p.s.maxHp; p.inv = 2.5; UI.banner('不死鳥の羽', 'ハート全回復で立ち上がった！'); burst(p.x, p.y, '#ffae2b', 60, 400, 1); eb = []; }
    p.inv = diff.inv * p.s.invMul * (1 + 0.5 * R('snow'));
    addShake(10); hitstop = 0.08; Audio.S.hurt(); rumble(140, 0.9);
    burst(p.x, p.y, '#ff4f7a', 20, 240, 0.5);
    if (p.s.clearOnHit) { for (const b of eb) burst(b.x, b.y, '#bdf3ff', 2, 80, 0.3); eb = []; }
    if (R('dragon')) explode(p.x, p.y, 170, (60 + st.dmg() * 3) * R('dragon'), '#ff6a3d', null);
    UI.flashHurt();
    if (p.hp <= 0) gameOver();
  }
  api.hurtPlayer = hurtPlayer;

  // ---------- enemy bullets ----------
  function shoot(x, y, a, speed, opts = {}) {
    eb.push({ src: shooter || (boss && !boss.dead ? boss.name : ''), x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: opts.r || 6, color: opts.color || '#ff4fa6', life: opts.life || 6, delay: opts.delay || 0, dA: opts.dA, dS: opts.dS, acc: opts.acc || 0, turn: opts.turn || 0, splitT: opts.splitT });
  }
  function ringShot(x, y, n, speed, off = 0, opts) { for (let i = 0; i < n; i++) shoot(x, y, off + i * 6.283 / n, speed, opts); Audio.S.ebullet(); }
  function fan(x, y, a, n, spread, speed, opts) { for (let i = 0; i < n; i++) shoot(x, y, a + (i - (n - 1) / 2) * spread, speed, opts); Audio.S.ebullet(); }
  const bspd = () => (1 + floor * 0.05 + loop * 0.08) * diff.bspd;
  const ef = () => 1 / diff.fire; // enemy attack interval multiplier

  // ---------- enemy AI ----------
  function updEnemy(e, dt) {
    if (e.flash > 0) e.flash -= dt;
    if (e.inv > 0) e.inv -= dt;
    // statuses
    if (e.burn > 0) { e.burn -= dt; e.dotAcc += e.burnDps * dt; }
    if (e.poison > 0) { e.poison -= dt; e.dotAcc += e.pstacks * 1.6 * st.pow() * dt; if (e.poison <= 0) e.pstacks = 0; }
    e.dotT -= dt;
    if (e.dotT <= 0 && e.dotAcc > 0) { e.dotT = 0.4; const d = e.dotAcc; e.dotAcc = 0; damage(e, d, false, e.poison > 0 ? '#7dff6a' : '#ff8a5a'); if (e.dead) return; }
    if (e.slow > 0) e.slow -= dt;
    if (e.orbCd > 0) e.orbCd -= dt;
    marks(e, dt);
    if (e.frozen > 0 || e.stun > 0) { e.frozen -= dt; e.stun -= dt; e.vx *= 0.8; e.vy *= 0.8; e.x += e.vx * dt; e.y += e.vy * dt; return; }
    if (e.affix === 'regen' && !(e.burn > 0) && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.035 * dt);
    if (e.affix === 'barrier' && e.shield < e.shieldMax) { e.shT -= dt; if (e.shT <= 0) e.shield = Math.min(e.shieldMax, e.shield + e.shieldMax * 0.3 * dt); }
    if (e.affix === 'summon') { e.smT = (e.smT === undefined ? 3 : e.smT) - dt; if (e.smT <= 0) { e.smT = 5.5 * ef(); if (enemies.filter(o => !o.dead).length + spawns.length < 12) for (let i = 0; i < 2; i++) queueSpawn('mini', false, [clamp(e.x + rand(-50, 50), WALL + 30, W - WALL - 30), clamp(e.y + rand(-50, 50), WALL + 30, H - WALL - 30)]); } }
    if (e.affix === 'blink') {
      e.blT = (e.blT === undefined ? 3.5 : e.blT) - dt;
      if (e.blT < 0.7 && !e.blTo) { let s = null; for (let k = 0; k < 20 && !s; k++) { const a = Math.random() * 6.283, d = rand(140, 210), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (x > WALL + 30 && x < W - WALL - 30 && y > WALL + 30 && y < H - WALL - 30 && !hitsPillar(x, y, e.r)) s = { x, y }; } e.blTo = s || { x: e.x, y: e.y }; }
      if (e.blTo) warns.push({ circle: true, x: e.blTo.x, y: e.blTo.y, r: e.r + 8, t: dt * 1.5, color: '#c070ff' });
      if (e.blT <= 0) { burst(e.x, e.y, '#c070ff', 14, 200, 0.4); e.x = e.blTo.x; e.y = e.blTo.y; e.blTo = null; e.blT = 4.5 * ef(); burst(e.x, e.y, '#c070ff', 14, 200, 0.4); Audio.S.zap(); }
    }
    if (e.affix === 'barrage') { e.bt -= dt; if (e.bt <= 0) { e.bt = 2.2 * ef(); fan(e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x), 5, 0.2, 200 * bspd(), { color: '#ff9f4a' }); } }
    const sm = e.slow > 0 ? 1 - e.slowAmt : 1;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    let mx = 0, my = 0; e.t -= dt;
    const spd = e.speed * sm;
    switch (e.ai) {
      case 'chase': mx = ux; my = uy; break;
      case 'bat': { const w = Math.sin(time * 6 + e.seed) * 0.9; mx = ux - uy * w; my = uy + ux * w; break; }
      case 'spitter': {
        if (d < 190) { mx = -ux; my = -uy; } else if (d > 290) { mx = ux; my = uy; } else { mx = -uy * Math.sin(e.seed); my = ux * Math.sin(e.seed); }
        if (e.wind > 0) { e.wind -= dt; mx *= 0.2; my *= 0.2; if (e.wind <= 0) { const a = Math.atan2(dy, dx); (e.elite || (diff.id !== 'soft' && floor >= 1)) ? fan(e.x, e.y, a, 3, 0.25, 220 * bspd()) : (shoot(e.x, e.y, a, 220 * bspd()), Audio.S.ebullet()); } }
        else if (e.t <= 0) { e.t = rand(1.5, 2.3) * (e.elite ? 0.7 : 1) * ef(); e.wind = 0.4; }
        break;
      }
      case 'charger': {
        if (e.state === 'walk') { mx = ux * 0.6; my = uy * 0.6; if (e.t <= 0) { e.state = 'wind'; e.t = 0.6; e.dashA = Math.atan2(dy, dx); } }
        else if (e.state === 'wind') { warns.push({ line: true, x: e.x, y: e.y, a: e.dashA, len: 260, t: dt * 1.5, color: '#ff5470' }); if (e.t <= 0) { e.state = 'dash'; e.t = 0.5; } }
        else if (e.state === 'dash') { e.vx = Math.cos(e.dashA) * 520; e.vy = Math.sin(e.dashA) * 520; if (Math.random() < 0.5) particle(e.x, e.y, 0, 0, e.color, 0.3, 4); if (e.t <= 0) { e.state = 'rest'; e.t = 0.6; if (e.elite) ringShot(e.x, e.y, 10, 170 * bspd()); } }
        else { e.vx *= 0.85; e.vy *= 0.85; if (e.t <= 0) { e.state = 'walk'; e.t = rand(1.2, 2.2) * ef(); } }
        break;
      }
      case 'turret': {
        e.spin += dt * 0.6;
        if (e.t <= 0) { e.t = (e.elite ? 1.4 : 2.2) * ef(); ringShot(e.x, e.y, e.elite ? 12 : 8, 150 * bspd(), e.spin, { color: '#ffae2b' }); }
        break;
      }
      case 'wizard': {
        mx = -uy * 0.4; my = ux * 0.4;
        if (e.state === 'fade') { e.alpha = Math.max(0, (e.alpha || 1) - dt * 4); if (e.t <= 0) { const a = Math.random() * 6.283, r = rand(170, 260); e.x = clamp(p.x + Math.cos(a) * r, WALL + 30, W - WALL - 30); e.y = clamp(p.y + Math.sin(a) * r, WALL + 30, H - WALL - 30); e.state = 'appear'; e.t = 0.45; } }
        else if (e.state === 'appear') { e.alpha = Math.min(1, (e.alpha || 0) + dt * 4); if (e.t <= 0) { e.state = 'walk'; e.t = rand(1.6, 2.4) * ef(); fan(e.x, e.y, Math.atan2(dy, dx), e.elite ? 7 : 5, 0.22, 190 * bspd(), { color: '#ff6bd6' }); } }
        else if (e.t <= 0) { e.state = 'fade'; e.t = 0.3; }
        break;
      }
      case 'bomber': {
        if (e.state === 'arm') { if (e.t <= 0) { e.dead = true; const r = 78; ring(e.x, e.y, r, '#ffd23f'); burst(e.x, e.y, '#ffd23f', 30, 300); addShake(6); Audio.S.boom(); if (Math.hypot(p.x - e.x, p.y - e.y) < r) hurtPlayer(1, false, who(e) + 'の自爆'); for (const o of enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < r) damage(o, 40, false, '#ffd23f'); return; } }
        else { mx = ux; my = uy; if (d < 62) { e.state = 'arm'; e.t = 0.65; } }
        break;
      }
      case 'icicle': {
        if (d < 200) { mx = -ux; my = -uy; } else if (d > 320) { mx = ux; my = uy; } else { mx = -uy; my = ux; }
        mx *= 0.7; my *= 0.7;
        if (e.t <= 0) { e.t = rand(2, 2.8) * ef(); shoot(e.x, e.y, Math.atan2(dy, dx), 170 * bspd(), { color: '#bdf3ff', r: 8, splitT: 0.7 }); Audio.S.ebullet(); }
        break;
      }
      case 'drone': {
        const ang = Math.atan2(e.y - p.y, e.x - p.x) + (e.seed > 5 ? 0.45 : -0.45);
        const tx = p.x + Math.cos(ang) * 190, ty = p.y + Math.sin(ang) * 190;
        const ddx = tx - e.x, ddy = ty - e.y, dd = Math.hypot(ddx, ddy) || 1; mx = ddx / dd; my = ddy / dd;
        if (e.t <= 0) { e.t = rand(1.8, 2.4) * ef(); e.burstN = 3; e.bT = 0; }
        if (e.burstN > 0) { e.bT -= dt; if (e.bT <= 0) { e.bT = 0.12; e.burstN--; shoot(e.x, e.y, Math.atan2(dy, dx), 260 * bspd(), { color: '#ffd84a', r: 5 }); Audio.S.ebullet(); } }
        break;
      }
      case 'shade': {
        if (e.state === 'fade') { e.alpha = Math.max(0, (e.alpha ?? 1) - dt * 5); if (e.t <= 0) { const a = p.aim + Math.PI + rand(-0.5, 0.5); e.x = clamp(p.x + Math.cos(a) * 95, WALL + 20, W - WALL - 20); e.y = clamp(p.y + Math.sin(a) * 95, WALL + 20, H - WALL - 20); e.state = 'wind'; e.t = 0.55; } }
        else if (e.state === 'wind') { e.alpha = Math.min(1, (e.alpha ?? 0) + dt * 5); warns.push({ circle: true, x: e.x, y: e.y, r: 60, t: dt * 1.5, color: '#9a5cff' }); if (e.t <= 0) { ringShot(e.x, e.y, e.elite ? 16 : 10, 230 * bspd(), Math.random(), { color: '#9a5cff' }); e.state = 'walk'; e.t = rand(2.4, 3.2) * ef(); } }
        else { mx = ux * 0.6; my = uy * 0.6; if (e.t <= 0) { e.state = 'fade'; e.t = 0.35; } }
        break;
      }
      case 'mole': {
        if (e.state === 'walk') { e.state = 'under'; e.t = rand(1.4, 2.2); }
        if (e.state === 'under') {
          e.air = true; e.inv = 0.2; mx = ux; my = uy;
          if (Math.random() < 0.25) particle(e.x + rand(-8, 8), e.y + 6, rand(-30, 30), rand(-50, -20), '#8a5a2a', 0.4, 2.5);
          if (e.t <= 0 || d < 115) { e.state = 'pop'; e.t = 0.6; e.air = false; e.inv = 0; }
        } else if (e.state === 'pop') {
          mx = 0; my = 0; e.vx *= 0.7; e.vy *= 0.7;
          warns.push({ circle: true, x: e.x, y: e.y, r: 34, t: dt * 1.5, color: '#c98a52' });
          if (e.t <= 0) { e.state = 'up'; e.air = false; e.inv = 0; e.t = 1.7; burst(e.x, e.y, '#8a5a2a', 14, 160, 0.4); ringShot(e.x, e.y, e.elite ? 12 : diff.id === 'soft' ? 5 : floor === 0 ? 6 : 7, (floor === 0 || diff.id === 'soft' ? 115 : 140) * bspd(), Math.random(), { color: '#e0a060' }); }
        } else { mx = 0; my = 0; if (e.t <= 0) { e.state = 'under'; e.t = rand(1.6, 2.4) * ef(); burst(e.x, e.y, '#8a5a2a', 10, 120, 0.3); } }
        break;
      }
      case 'shield': {
        const want = Math.atan2(dy, dx); if (e.face === undefined) e.face = want;
        let da = want - e.face; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
        e.face += clamp(da, -1.5 * dt, 1.5 * dt);
        mx = Math.cos(e.face) * 0.75; my = Math.sin(e.face) * 0.75;
        if (e.t <= 0) { e.t = rand(2.6, 3.4) * ef(); if (d < 320) fan(e.x, e.y, e.face, e.elite ? 5 : 3, 0.18, 190 * bspd(), { color: '#8fb4ff' }); }
        break;
      }
      case 'healer': {
        let cx = 0, cy = 0, n = 0; for (const o of enemies) if (o !== e && !o.dead && !o.boss) { cx += o.x; cy += o.y; n++; }
        const tx = n ? cx / n - ux * 90 : e.x - ux * 100, ty = n ? cy / n - uy * 90 : e.y - uy * 100;
        const hx = tx - e.x, hy = ty - e.y, hd = Math.hypot(hx, hy) || 1; mx = hx / hd; my = hy / hd; if (hd < 20) { mx *= 0.2; my *= 0.2; }
        if (d < 160) { mx = -ux; my = -uy; }
        if (e.state === 'cast') { mx *= 0.1; my *= 0.1; if (Math.random() < 0.5) particle(e.x + rand(-14, 14), e.y + 8, 0, -60, '#7dffb0', 0.5, 2.5); if (e.t <= 0) {
          e.state = 'walk'; e.t = rand(3.2, 4) * ef(); ring(e.x, e.y, 170, '#7dffb0', 0.5); Audio.S.heal();
          for (const o of enemies) if (!o.dead && !o.boss && Math.hypot(o.x - e.x, o.y - e.y) < 170 + o.r && o.hp < o.maxHp) { const h = o.maxHp * (o === e ? 0.1 : 0.25) * (e.elite ? 1.5 : 1); o.hp = Math.min(o.maxHp, o.hp + h); num(o.x, o.y - o.r, '+' + Math.round(h), '#7dffb0', 14); }
        } }
        else if (e.t <= 0) { e.state = 'cast'; e.t = 0.8; }
        break;
      }
      case 'sniper': {
        if (e.state === 'aim') {
          mx = 0; my = 0; e.vx *= 0.8; e.vy *= 0.8;
          if (e.t > 0.35) e.aimA = Math.atan2(dy, dx);
          warns.push({ line: true, x: e.x, y: e.y, a: e.aimA, len: 900, t: dt * 1.5, color: e.t > 0.35 ? '#ff6a6a' : '#ffffff' });
          if (e.t <= 0) { e.state = 'walk'; e.t = rand(2.4, 3.2) * ef(); shoot(e.x, e.y, e.aimA, 560 * bspd(), { color: '#ff3355', r: 6 }); if (e.elite) { shoot(e.x, e.y, e.aimA + 0.12, 560 * bspd(), { color: '#ff3355', r: 6 }); shoot(e.x, e.y, e.aimA - 0.12, 560 * bspd(), { color: '#ff3355', r: 6 }); } Audio.S.ebullet(); }
        } else {
          if (d < 260) { mx = -ux; my = -uy; } else if (d > 380) { mx = ux; my = uy; } else { mx = -uy * 0.6; my = ux * 0.6; }
          if (e.t <= 0) { e.state = 'aim'; e.t = 1.1; }
        }
        break;
      }
      case 'ghost': {
        mx = ux; my = uy;
        if (e.t <= 0) { e.t = rand(2.5, 3.5) * ef(); ringShot(e.x, e.y, e.elite ? 10 : 6, 120 * bspd(), Math.random(), { color: '#a8f4ff' }); }
        break;
      }
    }
    if (e.state !== 'dash') {
      e.vx += (mx * spd - e.vx) * Math.min(1, dt * 6);
      e.vy += (my * spd - e.vy) * Math.min(1, dt * 6);
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    // contact
    if (e.state !== 'fade' && !e.air && e.state !== 'pop' && d < e.r * 0.8 + p.r + 4) hurtPlayer(1, false, who(e) + 'の体当たり');
  }

  // ---------- bosses ----------
  function spawnBoss() {
    const k = floorBoss, d = BOSSES[k];
    const hp = d.hp * (1 + loop * 1.5) * diff.boss;
    boss = { id: eid++, boss: true, kind: k, x: W / 2, y: 170, vx: 0, vy: 0, r: d.r, hp, maxHp: hp, color: d.color, phase: 1, pat: 'idle', pt: 1.2, step: 0, spin: 0,
      flash: 0, burn: 0, burnDps: 0, poison: 0, pstacks: 0, slow: 0, slowAmt: 0, frozen: 0, dotAcc: 0, dotT: 0, orbCd: 0, seed: 0, hop: 0, inv: 0, name: d.name,
      rcd: 0, shock: 0, vmark: 0, stun: 0, brittle: 0 };
    enemies.push(boss);
    UI.bossBar(boss);
    burst(boss.x, boss.y, d.color, 50, 400, 0.9, 4); addShake(10);
  }

  function nextPat(b, list) { b.pat = pick(list.filter(x => x !== b.last)); b.last = b.pat; b.pt = 0; b.step = 0; b.t2 = 0; b.beams = null; b.fired = false; b.bombs = null; b.lockA = null; b.tgt = null; }
  function bossMoveTo(b, tx, ty, sp, dt) { const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d > 2) { b.x += dx / d * Math.min(d, sp * dt); b.y += dy / d * Math.min(d, sp * dt); } }

  function updBoss(b, dt) {
    if (b.flash > 0) b.flash -= dt;
    if (b.inv > 0) b.inv -= dt;
    if (b.burn > 0) { b.burn -= dt; b.dotAcc += b.burnDps * dt; }
    if (b.poison > 0) { b.poison -= dt; b.dotAcc += b.pstacks * 1.6 * st.pow() * dt; if (b.poison <= 0) b.pstacks = 0; }
    b.dotT -= dt; if (b.dotT <= 0 && b.dotAcc > 0) { b.dotT = 0.4; const dd = b.dotAcc; b.dotAcc = 0; damage(b, dd, false, b.poison > 0 ? '#7dff6a' : '#ff8a5a'); if (b.dead) return; }
    if (b.slow > 0) b.slow -= dt;
    if (b.orbCd > 0) b.orbCd -= dt;
    marks(b, dt); if (b.stun > 0) b.stun -= dt;
    let tf = 0.85 + 0.15 * diff.fire; if (b.frozen > 0 || b.stun > 0) { b.frozen -= dt; tf *= 0.25; } else if (b.slow > 0) tf *= 1 - b.slowAmt * 0.4;
    dt *= tf;
    b.pt += dt; b.spin += dt;
    const hpf = b.hp / b.maxHp, a2p = Math.atan2(p.y - b.y, p.x - b.x), S = bspd();
    const col = b.color;
    // phase changes
    const phases = b.kind === 'lastorder' || b.kind === 'owner' ? [0.66, 0.33] : [0.5];
    const np = 1 + phases.filter(v => hpf < v).length;
    if (np > b.phase) {
      b.phase = np; b.inv = 1.4; b.pat = 'idle'; b.pt = 0;
      for (const x of eb) burst(x.x, x.y, col, 1, 60, 0.3); eb = [];
      UI.banner(b.kind === 'lastorder' ? (np === 2 ? '第二杯' : '最後の一滴') : b.kind === 'owner' ? (np === 2 ? 'チェイサーをどうぞ' : '閉店の時間だ') : '怒り状態！', b.name);
      addShake(14); Audio.S.boss(); ring(b.x, b.y, 300, col, 0.6);
    }
    const P = b.phase;
    if (b.pat === 'idle') { bossMoveTo(b, W / 2 + Math.sin(time * 0.7) * 200, 170 + Math.cos(time * 0.9) * 40, 60, dt); if (b.pt > (P > 1 ? 0.55 : 0.9)) choosePat(b); }
    else if (b.kind === 'grog') grog(b, dt, P, a2p, S, col);
    else if (b.kind === 'verglas') verglas(b, dt, P, a2p, S, col);
    else if (b.kind === 'alembic') alembic(b, dt, P, a2p, S, col);
    else if (b.kind === 'cork') cork(b, dt, P, a2p, S, col);
    else if (b.kind === 'mistral') mistral(b, dt, P, a2p, S, col);
    else if (b.kind === 'voltec') voltec(b, dt, P, a2p, S, col);
    else if (b.kind === 'owner') owner(b, dt, P, a2p, S, col);
    else if (b.kind === 'ratking') ratking(b, dt, P, a2p, S, col);
    else if (b.kind === 'rose') rose(b, dt, P, a2p, S, col);
    else if (b.kind === 'jukebox') jukebox(b, dt, P, a2p, S, col);
    else lastorder(b, dt, P, a2p, S, col);
    b.x = clamp(b.x, WALL + b.r, W - WALL - b.r); b.y = clamp(b.y, WALL + b.r, H - WALL - b.r);
    if (!b.air && Math.hypot(p.x - b.x, p.y - b.y) < b.r * 0.85 + p.r) hurtPlayer(1, false, b.name + 'の体当たり');
  }
  function choosePat(b) {
    const L = { ratking: ['ratPack', 'tail', 'cheese'], rose: ['pour', 'swirl', 'glide'], jukebox: ['beat', 'notes', 'speaker'], cork: ['corkVolley', 'charge', 'popRing'], mistral: ['snow', 'iceWall', 'freezeAim'], voltec: ['strike', 'orbs', 'baton'], grog: ['hop', 'spit', 'summon'], verglas: ['spiral', 'lance', 'glide'], alembic: ['arms', 'rain', 'burst', 'turrets'], owner: [['beam', 'rain', 'tips'], ['beam', 'sign', 'mirror', 'rain'], ['sign', 'beam', 'tips', 'mirror', 'rain']][b.phase - 1], lastorder: [['flower', 'lance', 'dashTrail'], ['arms', 'flower', 'summon', 'gapRing'], ['frenzy', 'dashTrail', 'gapRing', 'flower']][b.phase - 1] };
    nextPat(b, L[b.kind]);
  }
  const done = b => { b.pat = 'idle'; b.pt = 0; b.air = false; b.hop = 0; };

  function grog(b, dt, P, a2p, S, col) {
    if (b.pat === 'hop') {
      if (!b.hopFrom) { b.hopFrom = [b.x, b.y]; b.hopTo = [clamp(p.x, 100, W - 100), clamp(p.y, 100, H - 100)]; b.air = true; }
      const dur = P > 1 ? 0.6 : 0.8, u = Math.min(1, b.pt / dur);
      warns.push({ circle: true, x: b.hopTo[0], y: b.hopTo[1], r: b.r, t: dt * 1.5, color: col });
      b.x = b.hopFrom[0] + (b.hopTo[0] - b.hopFrom[0]) * u; b.y = b.hopFrom[1] + (b.hopTo[1] - b.hopFrom[1]) * u; b.hop = Math.sin(Math.PI * u) * 110;
      if (u >= 1) {
        b.air = false; b.hop = 0; b.squash = 0.35; addShake(8); Audio.S.boom();
        ringShot(b.x, b.y, P > 1 ? 22 : 14, 170 * S, Math.random(), { color: col, r: 7 });
        if (P > 1) ringShot(b.x, b.y, 11, 110 * S, Math.random(), { color: '#d4ff6a', r: 9 });
        burst(b.x, b.y + b.r * 0.5, col, 20, 260);
        b.step++; b.pt = -0.25; b.hopFrom = null;
        if (b.step >= 3) { done(b); }
      }
    } else if (b.pat === 'spit') {
      if (b.pt > 0.45) { b.pt = 0; b.step++; fan(b.x, b.y, a2p + rand(-0.15, 0.15), P > 1 ? 9 : 7, 0.17, 210 * S, { color: col, r: 7 }); if (b.step >= (P > 1 ? 5 : 3)) done(b); }
    } else if (b.pat === 'summon') {
      if (b.step === 0) { b.step = 1; for (let i = 0; i < Math.round((P > 1 ? 5 : 3) * diff.dens); i++) queueSpawn(diff.id === 'soft' ? 'slime' : pick(['slime', 'slime', 'spitter']), false, [b.x + rand(-120, 120), b.y + rand(40, 120)]); }
      if (b.pt > 1.2) done(b);
    }
    if (b.squash) b.squash = Math.max(0, b.squash - dt * 1.5);
  }

  function verglas(b, dt, P, a2p, S, col) {
    if (b.pat === 'spiral') {
      bossMoveTo(b, W / 2, H / 2 - 40, 120, dt);
      b.t2 = (b.t2 || 0) + dt;
      const arms = P > 1 ? 5 : 4;
      if (b.t2 > 0.1) { b.t2 = 0; b.ang = (b.ang || 0) + 0.21; for (let i = 0; i < arms; i++) shoot(b.x, b.y, b.ang + i * 6.283 / arms, 150 * S, { color: col }); if (P > 1) for (let i = 0; i < arms; i++) shoot(b.x, b.y, -b.ang * 1.3 + i * 6.283 / arms, 110 * S, { color: '#e7f6ff', r: 5 }); Audio.S.ebullet(); }
      if (b.pt > 3.6) done(b);
    } else if (b.pat === 'lance') {
      if (b.step % 2 === 0) { if (!b.lockA) b.lockA = a2p; warns.push({ line: true, x: b.x, y: b.y, a: b.lockA, len: 700, t: dt * 1.5, color: col }); if (b.pt > 0.5) { b.step++; b.pt = 0; } }
      else { fan(b.x, b.y, b.lockA, P > 1 ? 9 : 7, 0.1, 380 * S, { color: '#e7f6ff', r: 6 }); b.lockA = null; b.step++; b.pt = 0; if (b.step >= 6) done(b); }
    } else if (b.pat === 'glide') {
      if (!b.gTo) b.gTo = [rand(120, W - 120), rand(100, H - 160)];
      bossMoveTo(b, b.gTo[0], b.gTo[1], 520, dt);
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > 0.05) { b.t2 = 0; const a = Math.random() * 6.283; shoot(b.x, b.y, a, 0, { color: '#e7f6ff', r: 6, delay: 0.9, dA: a, dS: 150 * S }); }
      if (Math.hypot(b.gTo[0] - b.x, b.gTo[1] - b.y) < 5) { b.gTo = null; b.step++; if (b.step >= (P > 1 ? 4 : 3)) done(b); }
    }
  }

  function alembic(b, dt, P, a2p, S, col) {
    if (b.pat === 'arms') {
      bossMoveTo(b, W / 2, 160, 80, dt);
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > 0.075) { b.t2 = 0; const n = P > 1 ? 3 : 2, base = b.spin * (P > 1 ? 1.1 : 0.9); for (let i = 0; i < n; i++) { shoot(b.x, b.y, base + i * 6.283 / n, 200 * S, { color: col, r: 6 }); shoot(b.x, b.y, -base * 0.7 + i * 6.283 / n + 0.5, 140 * S, { color: '#ff8a3d', r: 5 }); } }
      if (b.pt > 4.2) done(b);
    } else if (b.pat === 'rain') {
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > (P > 1 ? 0.05 : 0.08)) { b.t2 = 0; shoot(rand(WALL, W - WALL), WALL + 2, Math.PI / 2 + rand(-0.15, 0.15), rand(160, 250) * S, { color: '#ffe14a', r: 5 }); }
      if (b.pt > 3.4) done(b);
    } else if (b.pat === 'burst') {
      if (b.pt > 0.55) { b.pt = 0; b.step++; const n = 30, gap = 5, off = Math.random() * 6.283; for (let i = gap; i < n; i++) shoot(b.x, b.y, off + i * 6.283 / n, 190 * S, { color: col, r: 6 }); Audio.S.ebullet(); if (b.step >= (P > 1 ? 5 : 3)) done(b); }
    } else if (b.pat === 'turrets') {
      if (b.step === 0) { b.step = 1; const alive = enemies.filter(e => !e.dead && e.type === 'turret').length; for (let i = 0; i < Math.min(2, 3 - alive); i++) queueSpawn('turret', false, [i ? W - 160 : 160, rand(200, 420)]); }
      if (b.pt > 1.0) done(b);
    }
  }

  function cork(b, dt, P, a2p, S, col) {
    if (b.pat === 'corkVolley') {
      if (b.pt > 0.5) { b.pt = 0; b.step++; for (let i = 0; i < (P > 1 ? 7 : 5); i++) { const a = a2p + (i - (P > 1 ? 3 : 2)) * 0.22; eb.push({ x: b.x, y: b.y, vx: Math.cos(a) * 230 * S, vy: Math.sin(a) * 230 * S, r: 8, color: col, life: 4, bounce: 2 }); } Audio.S.ebullet(); if (b.step >= 3) done(b); }
    } else if (b.pat === 'charge') {
      if (b.step % 2 === 0) { if (b.lockA == null) b.lockA = a2p; warns.push({ line: true, x: b.x, y: b.y, a: b.lockA, len: 900, t: dt * 1.5, color: col }); if (b.pt > (P > 1 ? 0.45 : 0.6)) { b.step++; b.pt = 0; } }
      else {
        b.x += Math.cos(b.lockA) * 640 * dt; b.y += Math.sin(b.lockA) * 640 * dt;
        if (b.x <= WALL + b.r + 1 || b.x >= W - WALL - b.r - 1 || b.y <= WALL + b.r + 1 || b.y >= H - WALL - b.r - 1 || b.pt > 1.2) {
          addShake(8); Audio.S.boom(); ringShot(b.x, b.y, P > 1 ? 18 : 12, 160 * S, Math.random(), { color: '#ffd9a0', r: 7 });
          b.lockA = null; b.step++; b.pt = 0; if (b.step >= 6) done(b);
        }
      }
    } else if (b.pat === 'popRing') {
      bossMoveTo(b, W / 2, H / 2 - 40, 120, dt);
      if (b.pt > 0.7) { b.pt = 0; b.step++; const n = 28, g = Math.floor(rand(0, n)); for (let i = 0; i < n; i++) if (Math.abs(i - g) > 2) shoot(b.x, b.y, i * 6.283 / n, 120 * S, { color: col, r: 7, acc: 0.5 }); Audio.S.ebullet(); if (b.step >= (P > 1 ? 5 : 4)) done(b); }
    }
  }
  function ratking(b, dt, P, a2p, S, col) {
    if (b.pat === 'ratPack') {
      bossMoveTo(b, W / 2, 150, 80, dt);
      if (!b.fired) { b.fired = true; const live = enemies.filter(e => !e.dead && !e.boss).length; if (live < 9) for (let i = 0; i < (P > 1 ? 2 : 1); i++) queueSpawn('rat', false); Audio.S.boss(); ringShot(b.x, b.y, 10, 130 * S, Math.random(), { color: col }); }
      if (b.pt > 1.4) done(b);
    } else if (b.pat === 'tail') {
      bossMoveTo(b, W / 2, H / 2 - 30, 100, dt);
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > (P > 1 ? 0.075 : 0.1)) { b.t2 = 0; const arms = P > 1 ? 3 : 2; for (let i = 0; i < arms; i++) shoot(b.x, b.y, b.spin * 1.7 + i * 6.283 / arms, 150 * S, { color: '#ffe0a0', r: 6 }); }
      if (b.pt > 3.2) done(b);
    } else if (b.pat === 'cheese') {
      if (!b.bombs) { b.bombs = []; b.step = 0; }
      const n = P > 1 ? 5 : 3;
      if (b.step < n && b.pt > b.step * 0.35) { b.step++; b.bombs.push({ x: clamp(p.x + rand(-60, 60), WALL + 40, W - WALL - 40), y: clamp(p.y + rand(-60, 60), WALL + 40, H - WALL - 40), t: 0.95 }); }
      for (const m of b.bombs) {
        m.t -= dt; warns.push({ circle: true, x: m.x, y: m.y, r: 52, t: dt * 1.5, color: '#ffd23f' });
        if (m.t <= 0 && !m.done) { m.done = true; burst(m.x, m.y, '#ffd23f', 24, 260, 0.5); addShake(5); Audio.S.boom(); if (Math.hypot(p.x - m.x, p.y - m.y) < 52) hurtPlayer(1, false, b.name + 'の爆弾'); ringShot(m.x, m.y, P > 1 ? 10 : 8, 140 * S, Math.random(), { color: '#ffd23f', r: 6 }); }
      }
      if (b.bombs.length >= n && b.bombs.every(m => m.done)) { b.bombs = null; done(b); }
    }
  }
  function rose(b, dt, P, a2p, S, col) {
    if (b.pat === 'pour') {
      if (b.lockA == null) b.lockA = a2p;
      b.t2 = (b.t2 || 0) + dt;
      const sweep = b.lockA - 1.1 + 2.2 * Math.min(1, b.pt / 2.2);
      if (b.t2 > 0.045) { b.t2 = 0; shoot(b.x, b.y, sweep, (200 + Math.sin(b.pt * 12) * 50) * S, { color: '#ff4f7a', r: 6 }); if (P > 1) shoot(b.x, b.y, sweep + Math.PI, 180 * S, { color: '#ffb0c8', r: 5 }); }
      if (b.pt > 2.3) { b.lockA = null; done(b); }
    } else if (b.pat === 'swirl') {
      bossMoveTo(b, W / 2, H / 2 - 60, 120, dt);
      if (b.pt > 0.25 && b.step < (P > 1 ? 3 : 2)) {
        b.pt = 0; b.step++;
        const n = 16, off = Math.random();
        for (let i = 0; i < n; i++) { const a = off + i * 6.283 / n, x = b.x + Math.cos(a) * 70, y = b.y + Math.sin(a) * 70; eb.push({ x, y, vx: Math.cos(a + 1.57) * 40, vy: Math.sin(a + 1.57) * 40, r: 6, color: '#ffb0c8', life: 6, delay: 0.9 + b.step * 0.25, dA: Math.atan2(p.y - y, p.x - x), dS: 230 * S }); }
        Audio.S.ebullet();
      }
      if (b.step >= (P > 1 ? 3 : 2) && b.pt > 1.6) done(b);
    } else if (b.pat === 'glide') {
      if (!b.tgt || Math.hypot(b.tgt[0] - b.x, b.tgt[1] - b.y) < 10) b.tgt = [rand(WALL + 80, W - WALL - 80), rand(WALL + 70, H / 2)];
      bossMoveTo(b, b.tgt[0], b.tgt[1], 230, dt);
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > (P > 1 ? 0.12 : 0.18)) { b.t2 = 0; shoot(b.x, b.y, rand(0, 6.283), 50 * S, { color: '#ff9ac0', r: 7, acc: 0.9 }); }
      if (b.pt > 3.5) { b.tgt = null; done(b); }
    }
  }
  function jukebox(b, dt, P, a2p, S, col) {
    const beat = P > 1 ? 0.38 : 0.46;
    if (b.pat === 'beat') {
      bossMoveTo(b, W / 2, 160, 90, dt);
      if (b.pt > beat) { b.pt = 0; b.step++; const n = 22, g = (b.step * 5) % n; for (let i = 0; i < n; i++) if (Math.abs(i - g) > 1) shoot(b.x, b.y, i * 6.283 / n + (b.step % 2) * 0.14, 150 * S, { color: ['#ff6a3d', '#ffe14a', '#38f0ff', '#ff4fa6'][b.step % 4], r: 6 }); Audio.S.ebullet(); if (b.step >= (P > 1 ? 8 : 6)) done(b); }
    } else if (b.pat === 'notes') {
      if (b.pt > 0.3 && b.step < (P > 1 ? 8 : 6)) { b.pt = 0; b.step++; shoot(b.x, b.y, a2p + rand(-1.2, 1.2), 150 * S, { color: '#ffe14a', r: 8, turn: 1.3, life: 4 }); Audio.S.ebullet(); }
      if (b.step >= (P > 1 ? 8 : 6) && b.pt > 1.2) done(b);
    } else if (b.pat === 'speaker') {
      if (!b.beams) { const n = P > 1 ? 5 : 3; b.beams = []; for (let i = 0; i < n; i++) b.beams.push(a2p + (i - (n - 1) / 2) * 0.42); }
      if (b.pt < 0.8) for (const a of b.beams) warns.push({ line: true, x: b.x, y: b.y, a, len: 900, t: dt * 1.5, color: col });
      else if (!b.fired) { b.fired = true; for (const a of b.beams) for (let k = 0; k < 10; k++) eb.push({ x: b.x, y: b.y, vx: 0, vy: 0, r: 6, color: col, life: 6, delay: k * 0.05, dA: a, dS: 330 * S }); addShake(6); Audio.S.zap(); }
      if (b.pt > 1.8) done(b);
    }
  }
  function mistral(b, dt, P, a2p, S, col) {
    if (b.pat === 'snow') {
      bossMoveTo(b, W / 2, 150, 90, dt);
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > (P > 1 ? 0.06 : 0.09)) { b.t2 = 0; const x = rand(WALL + 10, W - WALL - 10); shoot(x, WALL + 4, Math.PI / 2 + Math.sin(time * 2 + x) * 0.35, rand(90, 140) * S, { color: '#e7f6ff', r: 5 }); }
      if (b.pt > 4) done(b);
    } else if (b.pat === 'iceWall') {
      if (b.pt > 0.9) {
        b.pt = 0; b.step++;
        const vertical = b.step % 2 === 0, n = vertical ? 15 : 22, gap = Math.floor(rand(2, n - 4));
        for (let i = 0; i < n; i++) { if (i >= gap && i < gap + 3) continue; if (vertical) shoot(WALL + 4, WALL + (i + 0.5) * (H - 2 * WALL) / n, 0, 150 * S, { color: col, r: 7 }); else shoot(WALL + (i + 0.5) * (W - 2 * WALL) / n, WALL + 4, Math.PI / 2, 150 * S, { color: col, r: 7 }); }
        Audio.S.ebullet(); if (b.step >= (P > 1 ? 6 : 4)) done(b);
      }
    } else if (b.pat === 'freezeAim') {
      if (b.pt > 0.35) { b.pt = 0; b.step++; fan(b.x, b.y, a2p, 3, 0.12, 300 * S, { color: '#bdf3ff', r: 6 }); if (P > 1) shoot(b.x, b.y, a2p, 140 * S, { color: '#ffffff', r: 9, splitT: 0.8 }); if (b.step >= 8) done(b); }
    }
  }
  function voltec(b, dt, P, a2p, S, col) {
    if (b.pat === 'strike') {
      if (!b.lines) { b.lines = []; const n = P > 1 ? 4 : 3; for (let i = 0; i < n; i++) b.lines.push(Math.random() < 0.5 ? { v: true, c: i === 0 ? p.x : rand(WALL + 30, W - WALL - 30) } : { v: false, c: i === 0 ? p.y : rand(WALL + 30, H - WALL - 30) }); }
      for (const l of b.lines) warns.push(l.v ? { line: true, x: l.c, y: WALL, a: Math.PI / 2, len: H - 2 * WALL, t: dt * 1.5, color: col } : { line: true, x: WALL, y: l.c, a: 0, len: W - 2 * WALL, t: dt * 1.5, color: col });
      if (b.pt > 0.8) {
        for (const l of b.lines) { const len = l.v ? H - 2 * WALL : W - 2 * WALL; for (let s = 0; s < len; s += 14) shoot(l.v ? l.c : WALL + s, l.v ? WALL + s : l.c, 0, 0, { color: '#fff7b0', r: 7, life: 0.35 }); bolt(l.v ? l.c : WALL, l.v ? WALL : l.c, l.v ? l.c : W - WALL, l.v ? H - WALL : l.c, '#fff36a'); }
        Audio.S.zap(); addShake(5); b.lines = null; b.pt = 0; b.step++; if (b.step >= (P > 1 ? 4 : 3)) done(b);
      }
    } else if (b.pat === 'orbs') {
      bossMoveTo(b, W / 2 + Math.sin(time) * 200, 160, 140, dt);
      if (b.pt > 0.6) { b.pt = 0; b.step++; for (let i = 0; i < (P > 1 ? 3 : 2); i++) shoot(b.x, b.y, a2p + rand(-1, 1), 110 * S, { color: col, r: 10, turn: 1.3, life: 5 }); Audio.S.ebullet(); if (b.step >= 5) done(b); }
    } else if (b.pat === 'baton') {
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > 0.05) { b.t2 = 0; const a = Math.sin(b.pt * 2.4) * 1.3 + a2p * 0 + Math.PI / 2; shoot(b.x, b.y, a, 230 * S, { color: col, r: 6 }); shoot(b.x, b.y, Math.PI - a, 230 * S, { color: col, r: 6 }); if (P > 1) shoot(b.x, b.y, a - Math.PI, 180 * S, { color: '#fff7b0', r: 5 }); }
      if (b.pt > 3.6) done(b);
    }
  }

  function owner(b, dt, P, a2p, S, col) {
    const ECOL = ESS_IDS.map(k => ESS[k].color);
    if (b.pat === 'beam') {
      // telegraphed neon beams: 1-3 lines, then a dense stream along each line
      if (!b.beams) { const n = P; b.beams = []; for (let i = 0; i < n; i++) b.beams.push(a2p + (i - (n - 1) / 2) * 0.55); }
      if (b.pt < 0.8) for (const a of b.beams) warns.push({ line: true, x: b.x, y: b.y, a, len: 1000, t: dt * 1.5, color: col });
      else if (!b.fired) { b.fired = true; Audio.S.zap(); addShake(6); for (const a of b.beams) for (let i = 0; i < 26; i++) shoot(b.x, b.y, a, (380 + i * 14) * S, { color: '#fff3a0', r: 6 }); }
      if (b.pt > 1.6) { b.beams = null; b.fired = false; b.step++; b.pt = 0; if (b.step >= (P > 2 ? 3 : 2)) done(b); }
    } else if (b.pat === 'rain') {
      bossMoveTo(b, W / 2, 140, 100, dt);
      if (b.pt > (P > 1 ? 0.5 : 0.7)) {
        b.pt = 0; b.step++;
        const n = 18, gap = Math.floor(rand(2, n - 5)), c = ECOL[b.step % 5];
        for (let i = 0; i < n; i++) { if (i >= gap && i < gap + 3) continue; shoot(WALL + (i + 0.5) * (W - 2 * WALL) / n, WALL + 4, Math.PI / 2, (130 + P * 15) * S, { color: c, r: 7 }); }
        Audio.S.ebullet(); if (b.step >= 5) done(b);
      }
    } else if (b.pat === 'tips') {
      if (b.pt > 0.45) { b.pt = 0; b.step++; for (let i = 0; i < 5 + P; i++) { const a = a2p + (i - (4 + P) / 2) * 0.2; shoot(b.x, b.y, a, 250 * S, { color: '#ffc83d', r: 7 }); } eb.slice(-(5 + P)).forEach(x => (x.bounce = 1)); Audio.S.coin(); if (b.step >= 4 + P) done(b); }
    } else if (b.pat === 'sign') {
      bossMoveTo(b, W / 2, H / 2 - 40, 140, dt);
      b.t2 = (b.t2 || 0) + dt; const dir = b.step % 2 ? -1 : 1;
      if (b.t2 > 0.09) { b.t2 = 0; b.spin = (b.spin || 0) + 0.21 * dir; for (let k = 0; k < (P > 2 ? 5 : 4); k++) shoot(b.x, b.y, b.spin + k * 6.283 / (P > 2 ? 5 : 4), 170 * S, { color: ECOL[k % 5], r: 6 }); }
      if (b.pt > 3.2) { b.step++; b.pt = 0; if (b.step >= 2) done(b); }
    } else if (b.pat === 'mirror') {
      if (b.step === 0) { b.step = 1; for (let i = 0; i < 1 + P; i++) queueSpawn('shade', false, [rand(140, W - 140), rand(140, H - 200)]); ring(b.x, b.y, 160, col, 0.5); Audio.S.boss(); }
      if (b.pt > 0.8 && b.step < 4) { b.pt = 0; b.step++; ringShot(b.x, b.y, 16 + P * 2, 150 * S, Math.random(), { color: col, r: 6 }); }
      if (b.step >= 4) done(b);
    }
  }
  function lastorder(b, dt, P, a2p, S, col) {
    if (b.pat === 'flower') {
      bossMoveTo(b, W / 2, H / 2 - 50, 100, dt);
      b.t2 = (b.t2 || 0) + dt;
      if (b.t2 > (P === 3 ? 0.2 : 0.28)) { b.t2 = 0; b.ang = (b.ang || 0) + 0.17; ringShot(b.x, b.y, P === 1 ? 10 : 14, 140 * S, b.ang, { color: P === 3 ? '#ff2a55' : col, r: 6 }); }
      if (b.pt > 3.4) done(b);
    } else if (b.pat === 'lance') verglas(b, dt, 2, a2p, S, '#38f0ff');
    else if (b.pat === 'arms') alembic(b, dt, 2, a2p, S, '#c070ff');
    else if (b.pat === 'gapRing') {
      if (b.pt > (P === 3 ? 0.5 : 0.7)) { b.pt = 0; b.step++; const n = 36, gapC = Math.floor(rand(0, n)); for (let i = 0; i < n; i++) { if (Math.abs(i - gapC) < 3) continue; shoot(b.x, b.y, i * 6.283 / n, 170 * S, { color: '#38f0ff', r: 6 }); } Audio.S.ebullet(); if (b.step >= 5) done(b); }
    } else if (b.pat === 'summon') {
      if (b.step === 0) { b.step = 1; queueSpawn('ghost', false); queueSpawn('wizard', false); if (loop) queueSpawn('ghost', true); }
      if (b.pt > 1.0) done(b);
    } else if (b.pat === 'dashTrail') {
      if (b.step % 2 === 0) { if (!b.lockA) { b.lockA = a2p; } warns.push({ line: true, x: b.x, y: b.y, a: b.lockA, len: 600, t: dt * 1.5, color: col }); if (b.pt > 0.55) { b.step++; b.pt = 0; } }
      else {
        b.x += Math.cos(b.lockA) * 600 * dt; b.y += Math.sin(b.lockA) * 600 * dt;
        b.t2 = (b.t2 || 0) + dt; if (b.t2 > 0.04) { b.t2 = 0; shoot(b.x, b.y, b.lockA + Math.PI / 2, 60 * S, { color: col, r: 5, acc: 1.6 }); shoot(b.x, b.y, b.lockA - Math.PI / 2, 60 * S, { color: col, r: 5, acc: 1.6 }); }
        if (b.pt > 0.55 || b.x <= WALL + b.r + 1 || b.x >= W - WALL - b.r - 1 || b.y <= WALL + b.r + 1 || b.y >= H - WALL - b.r - 1) { b.lockA = null; b.step++; b.pt = 0; if (b.step >= 6) done(b); }
      }
    } else if (b.pat === 'frenzy') {
      bossMoveTo(b, W / 2 + Math.sin(time * 1.4) * 260, H / 2 - 60 + Math.sin(time * 2.8) * 90, 260, dt);
      b.t2 = (b.t2 || 0) + dt; b.t3 = (b.t3 || 0) + dt;
      if (b.t2 > 0.11) { b.t2 = 0; b.ang = (b.ang || 0) + 0.29; for (let i = 0; i < 3; i++) shoot(b.x, b.y, b.ang + i * 2.094, 160 * S, { color: '#ff2a55', r: 6 }); }
      if (b.t3 > 0.9) { b.t3 = 0; fan(b.x, b.y, a2p, 5, 0.2, 260 * S, { color: '#ffcf3d', r: 6 }); }
      if (b.pt > 4.5) done(b);
    }
  }

  function bossDefeated(b) {
    p.kills++; p.bosses++;
    const bk = Save.data.stats.bossKilled = Save.data.stats.bossKilled || [];
    if (!bk.includes(b.kind)) { bk.push(b.kind); Save.write(); }
    Ach.give('boss1'); if (Object.keys(BOSSES).every(k => k === 'owner' || bk.includes(k))) Ach.give('bossAll'); if (b.kind === 'owner') Ach.give('vip');
    if (!room.hit) Ach.give('nohit');
    for (const x of eb) burst(x.x, x.y, b.color, 1, 60, 0.3);
    eb = []; boss = null; UI.bossBar(null);
    for (const e of enemies) if (!e.dead && e !== b) { e.dead = true; burst(e.x, e.y, e.color, 12, 200); }
    hitstop = 0.25; slow = 1.4; addShake(18); Audio.S.boom(); Audio.music(floor); rumble(350, 1);
    for (let i = 0; i < 6; i++) later(i * 120, () => explode(b.x + rand(-60, 60), b.y + rand(-60, 60), 70, 0, b.color, null));
    burst(b.x, b.y, b.color, 90, 520, 1.2, 5);
    dropCoins(b.x, b.y, 15 + floor * 5);
    if (p.s.chaser) { p.hp = p.s.maxHp; later(800, () => { num(p.x, p.y - 30, 'チェイサー：全回復', '#6fd8ff', 16); Audio.S.heal(); }); }
    for (let i = 0; i < 3; i++) dropEss(b.x + rand(-50, 50), b.y + rand(-30, 30));
    p.hp = Math.min(p.s.maxHp, p.hp + diff.bossHeal);
    UI.banner('撃破！', b.name);
    room.state = 'won';
    later(1000, () => {
      for (const k of pickups) k.vac = true;
      offerRelics(['rare', 'epic', 'legendary'], 'ボスの宝：レリックを1つ選ぶ', () => {
        room.state = 'clear';
        room.doors = [{ type: 'bar', x: W / 2, y: WALL - 4 }];
        if (b.kind === 'lastorder' && (p.stamps || 0) >= 2) { room.doors = [{ type: 'bar', x: W / 2 - 130, y: WALL - 4 }, { type: 'vip', x: W / 2 + 130, y: WALL - 4 }]; UI.banner('VIPルームの扉が開いた', 'VIPの印が2つそろっている'); }
        Audio.S.door();
      });
    });
  }

  // ---------- run flow ----------
  const perk = id => Save.data.perks[id] || 0;
  let runCfg = { d: 'rock', heat: 0, daily: null };
  const curMut = () => runCfg.daily ? runCfg.daily.mut : runCfg.chal && CHAL_BY_ID[runCfg.chal] ? CHAL_BY_ID[runCfg.chal].mut || null : null;
  function makeDiff(base, heat, mut) {
    const d = Object.assign({}, base); d.rest = 2;
    for (let i = 0; i < heat; i++) HEAT[i].fx(d);
    if (mut === 'turbo') { d.spd *= 1.25; d.bspd *= 1.12; }
    if (mut === 'vip') d.elite = 1;
    if (mut === 'party') d.hp *= 1.2;
    return d;
  }
  function newRun(d, c, opts) {
    if (d) runCfg = { d, heat: (opts && opts.heat) || 0, daily: (opts && opts.daily) || null, rush: !!(opts && opts.rush), chal: (opts && opts.chal) || null };
    if (c) charId = c;
    const dl = runCfg.daily;
    if (dl) charId = dl.char;
    diff = makeDiff(DIFFS[runCfg.d], runCfg.heat, curMut());
    timers = []; nightMod = null;
    p = newPlayer(); floor = 0; loop = 0; roomIdx = 0; shopVisited = false; runTime = 0; time = 0;
    const ch = CHAR_BY_ID[charId];
    p.s.maxHp += perk('spare'); p.hp = p.s.maxHp;
    ch.apply(p); p.charId = ch.id;
    { const o = OUTFIT_BY_ID[Save.data.outfit]; p.look = o && (Save.data.outfits || {})[o.id] ? { ...ch.look, ...o.look, cat: ch.look.cat } : ch.look; }
    for (const k in ch.ess) p.ess[k] += ch.ess[k];
    for (let i = 0; i < perk('regular'); i++) p.ess[pick(ESS_IDS)]++;
    p.coins += 10 * perk('jar'); p.rerolls = perk('reroll'); p.s.shopDisc = perk('discount');
    for (const id of p.startRelics || []) { const r = RELIC_BY_ID[id]; p.relics.push(id); r.apply(p); }
    checkSets(false);
    if (dl) { for (const id of dl.relics) { const r = RELIC_BY_ID[id]; p.relics.push(id); r.apply(p); } checkSets(false); }
    const CH = runCfg.chal && CHAL_BY_ID[runCfg.chal];
    if (CH) { p.monoEl = pick(ESS_IDS); if (CH.id === 'nodash') { p.s.maxHp += 2; p.hp = p.s.maxHp; } if (CH.id === 'nocoin') p.coins = 0; }
    else if (dl) p.monoEl = dl.monoEl;
    if (curMut()) {
      const m = curMut();
      if (m === 'glass') { p.s.maxHp = 3; p.hp = 3; p.s.dmgMul *= 1.6; }
      if (m === 'rich') { p.coins += 80; p.s.shopDisc -= 5; }
      if (m === 'turbo') { p.s.speed *= 1.2; p.s.rateMul *= 1.2; }
      if (m === 'vip') p.s.coinBonus += 1;
      if (m === 'mono') { for (const k of ESS_IDS) p.ess[k] = 0; p.ess[p.monoEl] = 6; }
    }
    p.hp = Math.min(p.hp, p.s.maxHp);
    input.auto = !!Save.data.settings.auto;
    Save.data.runs++; Save.write();
    UI.relics(p);
    if (dl) setTimeout(() => UI.banner(`本日のスペシャル：${MUTS[dl.mut].name}`, MUTS[dl.mut].desc, 2.2), 300);
    if (CH) setTimeout(() => UI.banner(`チャレンジ：${CH.name}`, CH.desc, 2.2), 300);
    if (runCfg.rush) {
      for (let i = 0; i < 9; i++) p.ess[pick(ESS_IDS)]++;
      rushStage = 0;
      rushList = [0, 1, 2, 3].map(f => pick(FLOORS[f].bosses));
      if ((Save.data.stats.bossKilled || []).includes('owner')) rushList.push('owner');
      UI.openBar('rush', () => { mode = 'play'; offerRelics(['rare', 'epic'], 'ボスラッシュ：最初のレリック（1/2）', () => offerRelics(['rare', 'epic', 'legendary'], 'ボスラッシュ：最初のレリック（2/2）', rushFight)); });
      return;
    }
    UI.openBar('intro', startFloor);
  }
  // ---------- boss rush ----------
  let rushStage = 0, rushList = [];
  function rushFight() {
    const k = rushList[rushStage];
    floor = k === 'owner' ? 4 : rushStage; floorBoss = k; roomIdx = ROOMS_PER_FLOOR; p.route = [];
    bg = Draw.makeBg(W, H, FLOORS[floor], WALL);
    mode = 'play';
    enterRoom('boss');
    UI.banner(`ボスラッシュ ${rushStage + 1} / ${rushList.length}`, BOSSES[k].name, 1.6);
  }
  function rushNext() {
    rushStage++;
    if (rushStage < rushList.length) { p.hp = Math.min(p.s.maxHp, p.hp + 1); UI.openBar('rushmid', rushFight); return; }
    // cleared
    const D = Save.data; D.rush = D.rush || { best: 0, clears: 0 };
    const t = Math.round(runTime), first = !D.rush.best || t < D.rush.best;
    D.rush.clears++; if (first) D.rush.best = t;
    Ach.give('rush'); if (t < 360) Ach.give('rushFast');
    if (!D.chars.ren) { D.chars.ren = true; setTimeout(() => UI.banner('レンが解放された！', 'バーテンダー選びで選べる'), 600); }
    recordRun(true); Save.write(); Audio.S.win();
    mode = 'modal';
    const tips = payTips(true);
    const fmt = s => `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`;
    UI.modal({ title: 'ボスラッシュ制覇！', noteHTML: `<b style="color:#ffc83d">タイム ${fmt(t)}</b>${first ? '　<span style="color:#ff4fa6">最速記録！</span>' : `　（最速 ${fmt(D.rush.best)}）`}　被弾 ${p.hits}回　チップ +${tips}（所持 ${D.tips}）`, body: UI.runSummary(p, runTime, floor, 0),
      buttons: [{ label: 'もう一度', cls: 'big', fn: () => { UI.close(); newRun(); } }, { label: 'タイトルへ', fn: () => { UI.close(); toTitle(); } }, { label: '結果をコピー', fn: () => UI.copyText(shareText('ボスラッシュ制覇', `タイム ${fmt(t)}`), '結果をコピーした') }] });
  }
  function saveCkpt() {
    const sp = JSON.parse(JSON.stringify(p, (k, v) => (k === 'dashHit' || k === 'afterimg') ? undefined : v));
    Save.data.ckpt = { cfg: runCfg, charId, floor, loop, p: sp, runTime, t: Date.now() }; Save.write();
  }
  function clearCkpt() { if (Save.data.ckpt) { delete Save.data.ckpt; Save.write(); } }
  function resume() {
    const c = Save.data.ckpt; if (!c) return;
    runCfg = c.cfg; charId = c.charId; floor = c.floor; loop = c.loop; runTime = c.runTime || 0; time = 0;
    diff = makeDiff(DIFFS[runCfg.d], runCfg.heat, curMut());
    p = Object.assign(newPlayer(), c.p, { dashHit: new Set(), afterimg: [] });
    input.auto = !!Save.data.settings.auto;
    UI.relics(p);
    UI.openBar('resume', startFloor);
  }
  api.resume = resume;
  function startFloor() {
    saveCkpt();
    roomIdx = 0; shopVisited = false; floorBoss = pick(FLOORS[floor].bosses); p.route = [];
    nightMod = loop > 0 ? pick(Object.keys(NIGHT_MODS)) : null;
    bg = Draw.makeBg(W, H, FLOORS[floor], WALL);
    mode = 'play';
    Audio.music(floor);
    enterRoom('combat');
    UI.banner(`B${floor + 1}F ${FLOORS[floor].name}`, loop ? `おかわり ${loop}杯目 ― 今夜の余興：${NIGHT_MODS[nightMod].name}（${NIGHT_MODS[nightMod].desc}）` : runCfg.chal ? `チャレンジ「${CHAL_BY_ID[runCfg.chal].name}」― ${CHAL_BY_ID[runCfg.chal].desc}` : runCfg.daily ? `本日のスペシャル「${MUTS[runCfg.daily.mut].name}」― ${MUTS[runCfg.daily.mut].desc}` : 'ネオン・シェイカー地下');
  }
  function startVip() {
    floor = 4; roomIdx = ROOMS_PER_FLOOR; floorBoss = 'owner'; p.route = [];
    bg = Draw.makeBg(W, H, FLOORS[floor], WALL);
    mode = 'play';
    enterRoom('boss');
  }
  function toBar() {
    UI.fade(false);
    if (runCfg.rush) { rushNext(); return; }
    const best = Save.data.best;
    if (Math.min(floor, 3) + loop * 4 + 1 > best) { Save.data.best = Math.min(floor, 3) + loop * 4 + 1; Save.write(); }
    if (floor >= 3) {
      const trueEnd = floor === 4;
      Save.data.clears++; Save.data.clearsBy[diff.id] = (Save.data.clearsBy[diff.id] || 0) + 1;
      Ach.give({ soft: 'clearSoft', rock: 'clearRock', straight: 'clearStraight' }[diff.id]);
      if (runCfg.chal && !loop) { const C = Save.data.chal = Save.data.chal || {}; C[runCfg.chal] = (C[runCfg.chal] || 0) + 1; Ach.give('chal1'); if (CHALLENGES.every(x => C[x.id])) Ach.give('chalAll'); if (CHALLENGES.filter(x => C[x.id]).length >= 3 && !Save.data.chars.yuzu) { Save.data.chars.yuzu = true; setTimeout(() => UI.banner('ユズが解放された！', 'バーテンダー選びで選べる'), 600); } }
      if (!loop && !runCfg.daily && !runCfg.chal) {
        const hm = Save.data.heatMax || 0;
        if (runCfg.heat >= hm && hm < HEAT_MAX) { Save.data.heatMax = Math.min(HEAT_MAX, runCfg.heat + 1); setTimeout(() => UI.banner(`ラストコール Lv${Save.data.heatMax} 解放`, '強さを選ぶ画面で縛りを足せる'), 1200); }
        if (runCfg.heat >= 4) Ach.give('heat4');
        if (runCfg.heat >= 8) Ach.give('heat8');
      }
      if (runCfg.daily) Ach.give('daily');
      recordRun(true);
      if (loop >= 1) Ach.give('loop1');
      if (runTime < 1200 && !loop) Ach.give('fast');
      if (['jin', 'soda', 'luna', 'noir', 'ren', 'yuzu'].includes(charId)) Ach.give(charId);
      if (diff.id !== 'soft' && !Save.data.chars.noir) { Save.data.chars.noir = true; setTimeout(() => UI.banner('ノワールが解放された！', '常連カードから選べる'), 400); }
      Save.write();
      Audio.S.win();
      UI.openBar(trueEnd ? 'trueend' : loop ? 'loopclear' : 'ending', () => {
        mode = 'modal';
        const tips = payTips(true);
        const rank = p.hits <= 3 && runTime < 1500 ? 'S' : p.hits <= 8 ? 'A' : p.hits <= 16 ? 'B' : 'C';
        if (rank === 'S') Ach.give('rankS');
        const rc = { S: '#ffc83d', A: '#ff4fa6', B: '#38f0ff', C: '#a79fc4' }[rank];
        UI.modal({ title: trueEnd ? '真のエンディング' : loop ? `おかわり ${loop}杯目 クリア！` : '閉店まで守りきった！', noteHTML: `<span class="rank" style="color:${rc}">${rank}</span> 被弾 ${p.hits}回　${trueEnd ? 'オーナーを倒した。' : 'ラスト・オーダーを倒した。'}チップ +${tips}（所持 ${Save.data.tips}）`, body: UI.runSummary(p, runTime, floor, loop),
          buttons: [
            { label: 'おかわり（敵を強くして続ける）', cls: 'big', fn: () => { UI.close(); loop++; floor = 0; UI.openBar('loop', startFloor); } },
            { label: '閉店する（タイトルへ）', fn: () => { UI.close(); clearCkpt(); toTitle(); } },
            { label: '結果をコピー', fn: () => UI.copyText(shareText(trueEnd ? '真のエンディング' : loop ? `おかわり${loop}杯目クリア` : 'クリア', `評価${rank}`), '結果をコピーした') },
          ] });
      }, true);
      return;
    }
    const key = ['after1', 'after2', 'after3'][floor];
    floor++;
    UI.openBar(key, startFloor);
  }
  function payTips(won) {
    const prog = floor * 7 + roomIdx + loop * 28;
    const reacts = Object.values(p.reacts).reduce((a, b) => a + b, 0);
    const mult = { soft: 0.7, rock: 1, straight: 1.5 }[diff.id] * (1 + 0.15 * runCfg.heat) * (runCfg.daily ? 1.2 : 1) * (runCfg.chal ? 1.3 : 1);
    const t = runCfg.rush ? Math.round((p.bosses * 18 + (won ? 50 : 0)) * p.s.tipMul) : Math.round((prog * 3 + p.kills * 0.15 + p.bosses * 15 + reacts * 0.05 + (won ? 40 : 0)) * mult * p.s.tipMul);
    Save.data.tips += t; Save.data.tipsTotal += t; Save.write();
    return t;
  }
  api.payTips = payTips;
  function recordRun(won) {
    const D = Save.data;
    const prog = floor * 7 + roomIdx + loop * 28 + (won ? 7 : 0);
    const h = { t: Date.now(), d: runCfg.d, rush: runCfg.rush ? rushStage + (won ? 0 : 1) : 0, rn: runCfg.rush ? rushList.length : 0, heat: runCfg.heat, daily: runCfg.daily ? runCfg.daily.key : null, chal: runCfg.chal || null, c: charId, fl: floor, lp: loop, won, kills: p.kills, time: Math.round(runTime), relics: p.relics.slice(-8), el: { ...p.el }, rec: Object.keys(p.rec) };
    D.hist = [h, ...(D.hist || [])].slice(0, 10);
    D.stats.time = (D.stats.time || 0) + runTime - (p.recT || 0); p.recT = runTime; D.stats.byChar = D.stats.byChar || {}; if (!p.recC) { p.recC = 1; D.stats.byChar[charId] = (D.stats.byChar[charId] || 0) + 1; } D.stats.mixes = (D.stats.mixes || 0) + p.mixes.length - (p.recM || 0); p.recM = p.mixes.length;
    if (runCfg.daily) { D.daily = D.daily || {}; const k = runCfg.daily.key; if (!D.daily[k] || D.daily[k].prog < prog) D.daily[k] = { prog, fl: floor, lp: loop, won }; }
    Save.write();
  }
  api.runCfg = () => runCfg;
  function gameOver() {
    if (mode === 'dead') return;
    mode = 'dead'; slow = 1.6; timers = [];
    Audio.S.die();
    const reached = Math.min(floor, 3) + loop * 4 + 1;
    if (!runCfg.rush && reached > Save.data.best) Save.data.best = reached;
    Save.data.kills += p.kills;
    if (p.cause) { const dc = Save.data.stats.dc = Save.data.stats.dc || {}; dc[p.cause] = (dc[p.cause] || 0) + 1; }
    Save.write();
    recordRun(false); if (!runCfg.rush) clearCkpt();
    const tips = payTips(false);
    setTimeout(() => {
      UI.hud(false);
      UI.modal({ title: '酔いつぶれた…', note: `${runCfg.rush ? `ボスラッシュ ${rushStage + 1} / ${rushList.length} 戦目で倒れた。` : `B${floor + 1}F ${FLOORS[floor].name}${loop ? `（おかわり${loop}杯目）` : ''} の ${roomIdx + 1} 部屋目で倒れた。`}${p.cause ? `とどめ：${p.cause}。` : ''}チップ +${tips}（所持 ${Save.data.tips}）`, body: UI.runSummary(p, runTime, floor, loop),
        buttons: [{ label: 'もう一杯（再挑戦）', cls: 'big', fn: () => { UI.close(); newRun(); } }, { label: 'タイトルへ', fn: () => { UI.close(); toTitle(); } }, { label: '結果をコピー', fn: () => UI.copyText(shareText(runCfg.rush ? `ボスラッシュ ${rushStage + 1}/${rushList.length}戦目で酔いつぶれた` : `B${floor + 1}F${loop ? ` +${loop}` : ''}で酔いつぶれた`), '結果をコピーした') }] });
    }, 900);
  }
  function shareText(head, extra = '') {
    const c = CHAR_BY_ID[charId], m = Math.floor(runTime / 60), s = Math.floor(runTime % 60);
    const mode = runCfg.rush ? 'ボスラッシュ' : runCfg.chal ? `チャレンジ「${CHAL_BY_ID[runCfg.chal].name}」` : runCfg.daily ? `本日のスペシャル ${runCfg.daily.key}` : DIFFS[runCfg.d].name + (runCfg.heat ? ` ラストコールLv${runCfg.heat}` : '');
    const rec = Object.keys(p.rec).map(id => RECIPES.find(r => r.id === id)).filter(Boolean).map(r => '★' + r.name).join(' ');
    const els = ESS_IDS.filter(k => p.el[k]).map(k => GLYPH[k] + p.el[k]).join(' ');
    return [`🍸 NEON SHAKER ― ${head}${extra ? ' ' + extra : ''}`, `${c ? c.name : ''} / ${mode} / ${m}分${String(s).padStart(2, '0')}秒 / 撃破${p.kills} / 被弾${p.hits}`, els, rec, p.sets && p.sets.length ? '◆' + p.sets.map(id => SET_BY_ID[id].name).join(' ◆') : '', '#ネオンシェイカー'].filter(Boolean).join('\n');
  }
  function toTitle() { timers = []; mode = 'title'; UI.hud(false); UI.bossBar(null); UI.showTitle(); Audio.music(4); }

  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !UI.blocking()) pause(); });
  function pause() {
    if (mode !== 'play') return;
    mode = 'modal';
    UI.modal({ title: '一時停止', note: runCfg.rush ? `ボスラッシュ ${rushStage + 1} / ${rushList.length} 戦目。ボスラッシュは中断できない（タイトルに戻ると終わる）。` : `中断すると、次はこのフロア（B${floor + 1}F）の最初から再開できる。`, body: UI.buildView(p), wide: true,
      buttons: [{ label: '再開', cls: 'go', fn: () => { UI.close(); mode = 'play'; } }, { label: '設定', fn: () => UI.settings(() => { mode = 'play'; pause(); }) }, { label: '中断してタイトルへ', fn: () => { UI.close(); toTitle(); } }, { label: 'あきらめる', fn: () => UI.ask('あきらめる', 'この挑戦をあきらめて、タイトルに戻りますか？（中断データも消える）', () => { UI.close(); recordRun(false); if (!runCfg.rush) clearCkpt(); toTitle(); }, () => { mode = 'play'; pause(); }, 'あきらめる') }] });
  }

  // ---------- tutorial (first runs) ----------
  const TUT = [
    { id: 'move', text: '{up}{left}{down}{right} で移動、マウスで狙って 左クリック で射撃（{auto} でオート射撃）', pad: '左スティックで移動、右スティックで狙って射撃', tc: '画面の左側をなぞって移動、右側をなぞって狙って射撃', when: () => floor === 0 && roomIdx === 0 && room.t > 0.6 },
    { id: 'dash', text: '{dash} か 右クリック でダッシュ。ダッシュ中は無敵！', pad: 'A / LB でダッシュ。ダッシュ中は無敵！', tc: '右下の「ダッシュ」で回避。ダッシュ中は無敵！', when: () => floor === 0 && roomIdx === 0 && room.t > 7 },
    { id: 'drop', text: '色つきのしずく＝エッセンス。バーで3つ混ぜてカクテルにする', pad: null, when: () => pickups.some(k => k.kind === 'ess') },
    { id: 'field', text: '部屋をクリアしたら {shaker} でその場でシェイク（フィールドシェイカー）', pad: '部屋をクリアしたら X でその場でシェイク', tc: '部屋をクリアしたら「シェイク」ボタンでその場で調合', when: () => room.state === 'clear' && ESS_IDS.reduce((a, k) => a + p.ess[k], 0) >= 3 },
    { id: 'door', text: '扉のアイコンで次の部屋の種類がわかる。上のルート表示で残り部屋を確認', pad: null, when: () => room.state === 'clear' && room.doors.length > 1 },
    { id: 'skill', text: '技ゲージが満タン！ {skill} で必殺技（バーテンダーごとに違う）', pad: '技ゲージが満タン！ B ボタンで必殺技', tc: '技ゲージが満タン！「必殺技」ボタンで発動', when: () => p.sk >= skNeed() },
    { id: 'barrel', text: '赤い樽は撃つと爆発する。敵を巻き込もう（近くにいると自分も痛い）', pad: null, when: () => room.pillars.some(o => o.barrel) && room.t > 1.5 },
    { id: 'ice', text: '氷の床では自分は滑って速くなり、敵は凍えて遅くなる（氷の反応も起きる）', pad: null, when: () => (room.haz || []).some(h => h.k === 'ice') && room.t > 1.5 },
    { id: 'coil', text: '黄色い線が光ったら、テスラコイルの放電が来る。敵もしびれる', pad: null, when: () => (room.haz || []).some(h => h.k === 'coil') && room.t > 1.2 },
    { id: 'happy', text: 'ハッピーアワー！ 時間いっぱい客（敵）が湧きつづける。倒した数だけ最後のご祝儀が増える', pad: null, when: () => room.happy > 0 && room.t > 1 },
    { id: 'react', text: '違う属性を重ねると「化学反応」！ 敵のまわりの色つきリングが目印', pad: null, when: () => ESS_IDS.filter(k => p.el[k] > 0).length >= 2 && room.state === 'fight' },
  ];
  let tutT = 0;
  function tutorial(dt) {
    tutT -= dt; if (tutT > 0 || !room) return;
    const done = Save.data.stats.tut = Save.data.stats.tut || {};
    for (const s of TUT) if (!done[s.id] && s.when()) { done[s.id] = 1; Save.write(); UI.hint((touch.on && s.tc) || (pad.on && s.pad) || s.text.replace(/\{(\w+)\}/g, (_, a) => keyName(Save.data.settings.keys[a])), 6); tutT = 6.5; return; }
  }

  // game-time timers: advance only while playing, dropped on death / title / new run
  let timers = [];
  function later(ms, fn) { timers.push({ t: ms / 1000, fn }); }
  function tickTimers(dt) {
    if (!timers.length) return;
    for (const tm of timers) tm.t -= dt;
    const due = timers.filter(tm => tm.t <= 0); timers = timers.filter(tm => tm.t > 0);
    for (const tm of due) if (mode === 'play') tm.fn();
  }
  let achT = 0;
  function achCheck() {
    const D = Save.data;
    if (D.found.length >= 1 || Object.keys(p.rec).length || p.mixes.length) Ach.give('mix1');
    if (D.found.length >= 5) Ach.give('rec5');
    if (p.sets && p.sets.length) Ach.give('set1');
    if (Object.keys(D.stats.sets || {}).length >= 6) Ach.give('set6');
    if (D.found.length >= RECIPES.length) Ach.give('recAll');
    if (D.reacts.length >= 1) Ach.give('react1');
    if (D.reacts.length >= REACTIONS.length) Ach.give('reactAll');
    if (Object.values(p.reacts).reduce((a, b) => a + b, 0) >= 200) Ach.give('react200');
    if (p.coins >= 150) Ach.give('rich');
    if (p.relics.length >= 12) Ach.give('relic12');
    if (p.relics.some(id => RELIC_BY_ID[id].r === 'legendary')) Ach.give('legend');
    if (p.elites >= 8) Ach.give('elite8');
    if (D.kills + p.kills >= 2000) Ach.give('kills2000');
    if (ESS_IDS.some(k => p.el[k] >= 8)) Ach.give('lv8');
    if (CHARS.every(c => D.chars[c.id])) Ach.give('allChars');
  }
  api.achCheck = () => p && achCheck();

  // ---------- update ----------
  function update(dt) {
    time += dt; runTime += dt;
    tickTimers(dt);
    if (p.decoys && p.decoys.length) {
      for (const q of p.decoys) {
        q.t -= dt; q.ft -= dt;
        if (q.ren) { const a = time * 2.4 + q.off; q.x = clamp(p.x + Math.cos(a) * 70, WALL + 10, W - WALL - 10); q.y = clamp(p.y + Math.sin(a) * 70, WALL + 10, H - WALL - 10); }
        if (q.ft <= 0) {
          let tgt = null, nd = 420; for (const e of enemies) { if (e.dead || e.air) continue; const d = Math.hypot(e.x - q.x, e.y - q.y); if (d < nd) { nd = d; tgt = e; } }
          if (tgt) { q.ft = 1 / (st.rate() * (q.ren ? 0.9 : 0.7)); const a = Math.atan2(tgt.y - q.y, tgt.x - q.x); pb.push({ x: q.x, y: q.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 5, dmg: st.dmg() * 0.7 * (q.m || R('mirage')), life: 0.8, pierce: 0, bounce: 0, homing: 0, hit: [], gen: 1, frac: 0, kind: 'wisp' }); } else q.ft = 0.1;
        }
      }
      p.decoys = p.decoys.filter(q => q.t > 0);
    }
    achT -= dt; if (achT <= 0) { achT = 1; achCheck(); }
    if (p.buffT > 0) { p.buffT -= dt; p.dashCdT = Math.min(p.dashCdT, 0.12); if (Math.random() < 0.4) particle(p.x, p.y + 6, rand(-30, 30), rand(-60, -20), '#7dff6a', 0.4, 2.5); }
    if (boss && room.state !== 'won') { p.skBossT += dt; if (p.skBossT > 1.3) { p.skBossT = 0; p.sk = Math.min(skNeed(), p.sk + 1); } }
    tutorial(dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    // player movement
    let mx = 0, my = 0; const k = input.keys;
    const KB = Save.data.settings.keys;
    if (k[KB.up] || k.ArrowUp) my -= 1; if (k[KB.down] || k.ArrowDown) my += 1; if (k[KB.left] || k.ArrowLeft) mx -= 1; if (k[KB.right] || k.ArrowRight) mx += 1;
    if (pad.on) { mx += pad.lx; my += pad.ly; }
    if (touch.on) { mx += touch.lx; my += touch.ly; }
    const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    p.moving = ml > 0.1;
    if (pad.on && pad.aimOn) { input.mx = p.x + Math.cos(pad.aim) * 120; input.my = p.y + Math.sin(pad.aim) * 120; }
    if (touch.on) {
      if (touch.aimOn) { input.mx = p.x + Math.cos(touch.aim) * 120; input.my = p.y + Math.sin(touch.aim) * 120; }
      else { let best = null, bd = 1e9; for (const e of enemies) { if (e.dead || e.air) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } } if (best) { input.mx = best.x; input.my = best.y; } }
    }
    p.aim = Math.atan2(input.my - p.y, input.mx - p.x);
    if (p.hp <= Math.max(1, Math.floor(p.s.maxHp / 4))) { p.beatT = (p.beatT || 0) - dt; if (p.beatT <= 0) { p.beatT = 0.95; Audio.S.beat(); } }
    if (p.inv > 0) p.inv -= dt;
    if (p.dashCdT > 0) p.dashCdT -= dt;
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.x += p.dashDir[0] * 720 * dt; p.y += p.dashDir[1] * 720 * dt;
      p.afterimg.push({ x: p.x, y: p.y, t: 0.25 });
      if (R('warp')) for (const e of enemies) if (!e.dead && !p.dashHit.has(e.id) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 16) { p.dashHit.add(e.id); bolt(p.x, p.y - 30, e.x, e.y, '#c070ff'); damage(e, (20 + 5 * p.el.volt) * R('warp') * st.pow(), false, '#c070ff'); }
      if (p.dashT <= 0 && R('mint')) { for (let i = 0; i < 12 * R('mint'); i++) { const a = i * 6.283 / (12 * R('mint')); pb.push({ x: p.x, y: p.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 5, dmg: st.dmg() * 0.8, life: 0.5, pierce: 1, bounce: 0, homing: 0, hit: [], gen: 1, frac: 0, kind: 'mint' }); } Audio.S.freeze(); }
    } else {
      const ice = (p.onIce ? 1.3 : 1) * (p.buffT > 0 ? 1.3 : 1); p.onIce = false;
      const bell = p.s.bell && p.hp <= 1 ? 1.3 : 1;
      p.x += mx * p.s.speed * ice * bell * dt; p.y += my * p.s.speed * ice * bell * dt;
      if (ice > 1 && p.moving && Math.random() < 0.3) particle(p.x, p.y + 8, -mx * 60, -my * 60, '#bdf3ff', 0.3, 2);
      if ((input.right || k[KB.dash] || pad.dash || touch.dash) && p.dashCdT <= 0 && runCfg.chal !== 'nodash') {
        touch.dash = false;
        const d = ml > 0.2 ? [mx / ml, my / ml] : [Math.cos(p.aim), Math.sin(p.aim)];
        p.dashDir = d; p.dashT = 0.16; p.dashCdT = st.dashCd(); p.inv = Math.max(p.inv, p.s.dashInv); p.dashHit.clear(); Audio.S.dash();
        if (R('mirage')) { p.decoys = (p.decoys || []).filter(q => q.t > 0).slice(-2); p.decoys.push({ x: p.x, y: p.y, t: 2.5, ft: 0 }); }
      }
    }
    p.x = clamp(p.x, WALL + 10, W - WALL - 10); p.y = clamp(p.y, WALL + 10, H - WALL - 12);
    for (const o of room.pillars) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d < o.r + 10) { p.x = o.x + dx / d * (o.r + 10); p.y = o.y + dy / d * (o.r + 10); } }
    for (const a of p.afterimg) a.t -= dt; p.afterimg = p.afterimg.filter(a => a.t > 0);
    // shooting
    p.fireT -= dt;
    const firing = (input.down || input.auto || pad.fire || touch.fire) && room.state !== 'special';
    if (firing && p.fireT <= 0) { fire(); p.fireT = 1 / st.rate(); }
    // recipe timers
    if (R('storm')) { p.stormT -= dt; if (p.stormT <= 0) { p.stormT = 0.7 / R('storm'); const live = enemies.filter(e => !e.dead); if (live.length) { const e = pick(live); bolt(e.x + rand(-30, 30), WALL, e.x, e.y, '#ffe14a'); bolt(e.x + rand(-30, 30), WALL, e.x, e.y, '#fff7b0'); damage(e, (25 + 4 * p.el.volt) * st.pow(), false, '#ffe14a'); burst(e.x, e.y, '#ffe14a', 10, 200, 0.3); Audio.S.zap(); } } }
    if (R('diamond')) { p.novaT -= dt; if (p.novaT <= 0) { p.novaT = 3.5 / R('diamond'); ring(p.x, p.y, 160, '#bdf3ff', 0.45); burst(p.x, p.y, '#bdf3ff', 24, 400, 0.5); Audio.S.freeze(); for (const e of enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 160 + e.r) { e.frozen = e.boss ? 0.5 : 1.2; damage(e, (15 + 3 * p.el.ice) * st.pow(), false, '#bdf3ff'); } } }
    if (R('nova')) { p.novaT2 = (p.novaT2 === undefined ? 7 : p.novaT2) - dt; if (p.novaT2 <= 0) { p.novaT2 = 7 / R('nova'); ring(p.x, p.y, 210, '#ffd6ea', 0.6); burst(p.x, p.y, '#ffffff', 50, 500, 0.8, 5); addShake(6); Audio.S.boom(); for (const e of enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 210 + e.r) damage(e, (40 + st.dmg() * 3) * st.pow(), false, '#ffd6ea'); } }
    if (p.s.dashErase && p.dashT > 0) { let n = 0; eb = eb.filter(b => { if (Math.hypot(b.x - p.x, b.y - p.y) < 30 + b.r) { n++; burst(b.x, b.y, '#ffe9a8', 3, 90, 0.3); return false; } return true; }); if (n) { ring(p.x, p.y, 90, '#ffe9a8'); for (const e of enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 90 + e.r) damage(e, n * (6 + st.dmg() * 0.4), false, '#ffe9a8'); } }
    if (R('plague') && p.moving) { p.trailT -= dt; if (p.trailT <= 0) { p.trailT = 0.22; areas.push({ x: p.x, y: p.y + 6, r: 24 + 4 * R('plague'), t: 3, max: 3, kind: 'poison', tick: 0 }); } }

    // spawns
    for (const s of spawns) { s.t -= dt; if (s.t <= 0) { makeEnemy(s.type, s.x, s.y, s.elite); burst(s.x, s.y, '#c070ff', 12, 160, 0.4); } }
    spawns = spawns.filter(s => s.t > 0);

    // room flow
    room.t += dt;
    updateHazards(dt);
    if (room.state === 'fight' && room.happy > 0) happyTick(dt);
    else if (room.state === 'fight') {
      const alive = enemies.filter(e => !e.dead).length;
      if (alive + spawns.length === 0 || (alive <= 1 && spawns.length === 0 && room.wave < room.waves.length - 1 && room.t > 2)) {
        if (room.wave < room.waves.length - 1) { room.wave++; startWave(); room.t = 0; }
        else if (alive + spawns.length === 0) roomCleared();
      }
    } else if (room.state === 'boss') {
      room.bossDelay -= dt; if (room.bossDelay <= 0 && !boss) { spawnBoss(); room.state = 'bossfight'; }
    } else if (room.state === 'special') {
      room.specialT -= dt; if (room.specialT <= 0) { room.state = 'wait'; specialRoom(); }
    } else if (room.state === 'clear') {
      for (const d of room.doors) if (Math.abs(p.x - d.x) < 40 && p.y < WALL + 36) { goDoor(d); break; }
    }

    // enemies
    for (const e of enemies) { if (e.dead) continue; shooter = who(e); if (e.boss) updBoss(e, dt); else updEnemy(e, dt); } shooter = '';
    // separation + walls + pillars
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i]; if (a.dead) continue;
      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
        if (d < m && d > 0.01) { const push = (m - d) / 2, ux = dx / d, uy = dy / d; if (!a.boss) { a.x -= ux * push; a.y -= uy * push; } if (!b.boss) { b.x += ux * push; b.y += uy * push; } }
      }
      if (!a.boss) {
        a.x = clamp(a.x, WALL + a.r, W - WALL - a.r); a.y = clamp(a.y, WALL + a.r, H - WALL - a.r);
        if (a.type !== 'ghost') for (const o of room.pillars) { const dx = a.x - o.x, dy = a.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < o.r + a.r) { a.x = o.x + dx / d * (o.r + a.r); a.y = o.y + dy / d * (o.r + a.r); if (a.state === 'dash') { a.state = 'rest'; a.t = 0.6; } } }
      }
    }

    // orbitals
    const orbs = orbitals();
    for (const o of orbs) for (const e of enemies) if (!e.dead && e.orbCd <= 0 && Math.hypot(e.x - o.x, e.y - o.y) < e.r + o.r) { e.orbCd = 0.25; damage(e, o.dmg, false, o.color); procs(e, o.dmg, null, false); burst(o.x, o.y, o.color, 3, 100, 0.2); }

    // player bullets
    for (const b of pb) {
      b.life -= dt;
      if (b.homing > 0) {
        let best = null, bd = 320;
        for (const e of enemies) { if (e.dead || b.hit.includes(e.id)) continue; const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < bd) { bd = d; best = e; } }
        if (best) {
          const cur = Math.atan2(b.vy, b.vx), want = Math.atan2(best.y - b.y, best.x - b.x);
          let da = want - cur; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
          const na = cur + clamp(da, -b.homing * dt, b.homing * dt), sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.frac > 0 && b.gen < 2) { b.frac -= dt; if (b.frac <= 0) { const a = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); for (const s of [-0.28, 0.28]) pb.push({ ...b, vx: Math.cos(a + s) * sp, vy: Math.sin(a + s) * sp, dmg: b.dmg * 0.6, gen: b.gen + 1, frac: 0.22 * p.s.fractal, hit: b.hit.slice(), r: b.r * 0.85 }); } }
      // walls
      let wall = false;
      if (b.x < WALL || b.x > W - WALL) { wall = true; if (b.bounce > 0) { b.vx *= -1; b.x = clamp(b.x, WALL, W - WALL); } }
      if (b.y < WALL || b.y > H - WALL) { wall = true; if (b.bounce > 0) { b.vy *= -1; b.y = clamp(b.y, WALL, H - WALL); } }
      for (const o of room.pillars) { const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy); if (d < o.r + b.r) { wall = true; if (o.barrel) { o.hp -= b.dmg; o.flash = 0.08; if (o.hp <= 0 && !o.gone) { o.gone = true; barrelBoom(o); } b.bounce = 0; } if (b.bounce > 0) { const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny; b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; b.x = o.x + nx * (o.r + b.r + 1); b.y = o.y + ny * (o.r + b.r + 1); } } }
      if (wall) { if (b.bounce > 0) { b.bounce--; burst(b.x, b.y, '#ffffff', 3, 90, 0.2, 2); } else { b.life = 0; burst(b.x, b.y, '#ffffff', 4, 90, 0.2, 2); if (b.kind === 'fireball') explode(b.x, b.y, 95, b.dmg * 1.2, '#ff6a3d', null); } }
      if (b.life <= 0) { if (!wall && R('horizon') && b.gen === 0 && holes.length < 4 + R('horizon') * 2 && Math.random() < 0.3) hole(b.x, b.y); continue; }
      for (const e of enemies) {
        if (e.dead || b.hit.includes(e.id) || e.air) continue;
        if (Math.hypot(e.x - b.x, e.y - (b.y)) < e.r + b.r) {
          if (e.ai === 'shield' && e.face !== undefined && !(e.frozen > 0) && !(e.stun > 0) && b.kind !== 'fireball') {
            let da = Math.atan2(b.y - e.y, b.x - e.x) - e.face; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
            if (Math.abs(da) < 1.05) { b.life = 0; burst(b.x, b.y, '#cfe0ff', 4, 120, 0.2, 2); Audio.S.block(); break; }
          }
          b.hit.push(e.id); onHit(e, b);
          if (b.pierce > 0) b.pierce--; else { b.life = 0; break; }
        }
      }
    }
    pb = pb.filter(b => b.life > 0);

    // enemy bullets
    const pr = p.r;
    for (const b of eb) {
      b.life -= dt;
      if (b.delay > 0) { b.delay -= dt; if (b.delay <= 0) { b.vx = Math.cos(b.dA) * b.dS; b.vy = Math.sin(b.dA) * b.dS; } }
      if (b.acc) { const f = 1 + b.acc * dt; b.vx *= f; b.vy *= f; }
      if (b.turn) { const a = Math.atan2(b.vy, b.vx), want = Math.atan2(p.y - b.y, p.x - b.x); let da = want - a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; const na = a + clamp(da, -b.turn * dt, b.turn * dt), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
      if (b.splitT !== undefined) { b.splitT -= dt; if (b.splitT <= 0) { b.life = 0; const a = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy) * 1.4; for (const o of [-0.45, 0, 0.45]) shoot(b.x, b.y, a + o, sp, { color: b.color, r: 5 }); continue; } }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.bounce > 0 && (b.x < WALL || b.x > W - WALL)) { b.vx *= -1; b.bounce--; b.x = clamp(b.x, WALL, W - WALL); }
      if (b.bounce > 0 && (b.y < WALL || b.y > H - WALL)) { b.vy *= -1; b.bounce--; b.y = clamp(b.y, WALL, H - WALL); }
      if (b.x < WALL - 10 || b.x > W - WALL + 10 || b.y < WALL - 10 || b.y > H - WALL + 10) b.life = 0;
      for (const o of room.pillars) if (Math.hypot(b.x - o.x, b.y - o.y) < o.r + b.r) { b.life = 0; burst(b.x, b.y, b.color, 3, 80, 0.2, 2); }
      if (b.life > 0 && Math.hypot(b.x - p.x, b.y - p.y) < b.r * 0.8 + pr) { if (p.inv <= 0 && p.dashT <= 0) { b.life = 0; hurtPlayer(1, false, (b.src || (boss && !boss.dead ? boss.name : '敵')) + 'の弾'); } }
    }
    eb = eb.filter(b => b.life > 0);

    // areas & holes
    for (const a of areas) {
      a.t -= dt; a.tick -= dt;
      if (a.tick <= 0) { a.tick = 0.3; for (const e of enemies) if (!e.dead && Math.hypot(e.x - a.x, e.y - a.y) < a.r + e.r * 0.5) { e.poison = 4; e.pstacks = Math.min(5 * Math.max(1, p.el.venom) + 3, e.pstacks + 1); damage(e, 3 * st.pow(), false, '#7dff6a', false); } }
    }
    areas = areas.filter(a => a.t > 0);
    for (const h of holes) {
      h.t -= dt; h.tick -= dt;
      for (const e of enemies) { if (e.dead || e.boss) continue; const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy); if (d < h.r && d > 4) { e.x += dx / d * 160 * dt; e.y += dy / d * 160 * dt; } }
      if (h.tick <= 0) { h.tick = 0.25; for (const e of enemies) if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) < h.r * 0.6 + e.r) damage(e, (h.big ? st.dmg() * 0.8 : (4 + p.el.void * 2)) * st.pow(), false, '#c070ff', false); }
      if (Math.random() < 0.6) { const a = Math.random() * 6.283; particle(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r, -Math.cos(a) * h.r * 2, -Math.sin(a) * h.r * 2, '#c070ff', 0.45, 2.5); }
    }
    for (const h of holes) if (h.t <= 0 && h.abyss) areas.push({ x: h.x, y: h.y, r: 80, t: 3, max: 3, kind: 'poison', tick: 0 });
    holes = holes.filter(h => h.t > 0);
    enemies = enemies.filter(e => !e.dead);

    // pickups
    for (const k of pickups) {
      k.t += dt;
      const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
      if ((k.vac && k.t > 0.4) || (d < p.s.magnet && k.t > 0.3 && !(k.kind === 'heart' && p.hp >= p.s.maxHp))) { const sp = k.vac ? 700 : 420; k.vx = dx / d * sp; k.vy = dy / d * sp; }
      else { k.vx *= 0.9; k.vy *= 0.9; }
      k.x = clamp(k.x + k.vx * dt, WALL + 6, W - WALL - 6); k.y = clamp(k.y + k.vy * dt, WALL + 6, H - WALL - 6);
      if (d < 18 && k.t > 0.25) {
        if (k.kind === 'heart' && p.hp >= p.s.maxHp) { if (!k.vac) continue; p.coins += 3; k.got = true; continue; }
        k.got = true;
        if (k.kind === 'coin') { p.coins++; Audio.S.coin(); }
        else if (k.kind === 'ess') { p.ess[k.ess]++; Audio.S.ess(); num(p.x, p.y - 26, `${ESS[k.ess].name}+1`, ESS[k.ess].color, 15); }
        else if (k.kind === 'heart') { p.hp = Math.min(p.s.maxHp, p.hp + 1); Audio.S.heal(); num(p.x, p.y - 26, '+♥', '#ff4f7a', 18); }
      }
    }
    pickups = pickups.filter(k => !k.got);

    // fx
    for (const q of parts) { q.t -= dt; if (!q.ring) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; } }
    parts = parts.filter(q => q.t > 0);
    for (const t of texts) { t.t -= dt; t.y += t.vy * dt; t.vy *= 0.92; }
    texts = texts.filter(t => t.t > 0);
    for (const b of bolts) b.t -= dt; bolts = bolts.filter(b => b.t > 0);
    for (const w of warns) w.t -= dt; warns = warns.filter(w => w.t > 0);
    UI.hudTick(p, floor, roomIdx, loop, boss);
  }

  function orbitals() {
    const out = [], n = p.s.orbitals, m = 2 * R('moon');
    for (let i = 0; i < n; i++) { const a = time * 3 + i * 6.283 / n; out.push({ x: p.x + Math.cos(a) * 46, y: p.y + Math.sin(a) * 46, r: 7, dmg: 7 + st.dmg() * 0.35, color: '#b6ff6a' }); }
    for (let i = 0; i < m; i++) { const a = -time * 2.2 + i * 6.283 / m; out.push({ x: p.x + Math.cos(a) * 78, y: p.y + Math.sin(a) * 78, r: 12, dmg: (14 + p.el.ice * 3 + st.dmg() * 0.6), color: '#bdf3ff' }); }
    return out;
  }

  // ---------- render ----------
  function render() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!bg || mode === 'title' || !p || !room) { drawTitleBg(); ctx.restore(); return; }
    const sk = shake * Save.data.settings.shake; if (sk > 0) ctx.translate(rand(-sk, sk) * 0.6, rand(-sk, sk) * 0.6);
    ctx.drawImage(bg, 0, 0);

    // doors
    if (room.state === 'clear') for (const d of room.doors) drawDoor(d);
    // ice patches
    for (const h of room.haz || []) if (h.k === 'ice') {
      const g = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.r); g.addColorStop(0, '#bdf3ff55'); g.addColorStop(0.8, '#6fd8ff33'); g.addColorStop(1, '#6fd8ff00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(h.x - h.r * 0.5, h.y - 6); ctx.lineTo(h.x + h.r * 0.3, h.y + 10); ctx.moveTo(h.x - 10, h.y - h.r * 0.4); ctx.lineTo(h.x + 14, h.y + h.r * 0.3); ctx.stroke();
    }
    // pillars
    for (const o of room.pillars) {
      if (o.coil) {
        ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 10, 14, 6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#3a3550'; ctx.fillRect(o.x - 8, o.y - 18, 16, 28);
        ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(o.x - 9, o.y - 12 + i * 6); ctx.lineTo(o.x + 9, o.y - 9 + i * 6); ctx.stroke(); }
        Draw.glowAt(ctx, '#ffe14a', o.x, o.y - 22, 12); ctx.fillStyle = '#fff7a0'; ctx.beginPath(); ctx.arc(o.x, o.y - 22, 5, 0, 7); ctx.fill();
        continue;
      }
      if (o.barrel) {
        ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(o.x, o.y + o.r * 0.8, o.r, o.r * 0.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = o.flash > 0 ? '#fff' : '#b8321f'; ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * 0.85, o.r, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', o.x, o.y + 5);
        ctx.strokeStyle = '#5a140a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(o.x, o.y - o.r * 0.55, o.r * 0.8, o.r * 0.2, 0, 0, 7); ctx.stroke();
        if (o.flash > 0) o.flash -= 1 / 60;
        continue;
      }
      ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(o.x, o.y + o.r * 0.7, o.r, o.r * 0.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#4a2f1a'; ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 1.05, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2a170a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(o.x, o.y - o.r * 0.45, o.r * 0.95, o.r * 0.22, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(o.x, o.y + o.r * 0.45, o.r * 0.95, o.r * 0.22, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffffff18'; ctx.beginPath(); ctx.ellipse(o.x - o.r * 0.35, o.y - o.r * 0.1, o.r * 0.18, o.r * 0.6, 0, 0, 7); ctx.fill();
    }
    // areas
    for (const a of areas) { ctx.globalAlpha = 0.28 * Math.min(1, a.t / 0.5); ctx.fillStyle = '#5cff4a'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    // holes
    for (const h of holes) {
      const k = Math.min(1, h.t / 0.3, (h.max - h.t) / 0.2 + 0.2);
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.35 * k, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c070ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.38 * k, time * 6, time * 6 + 4.5); ctx.stroke();
      ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * k, -time * 3, -time * 3 + 3); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // warnings
    for (const w of warns) {
      ctx.strokeStyle = w.color; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      if (w.line) { ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + Math.cos(w.a) * w.len, w.y + Math.sin(w.a) * w.len); ctx.stroke(); }
      if (w.circle) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 7); ctx.stroke(); }
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // spawn portals
    for (const s of spawns) { const k = 1 - s.t / 0.75; ctx.strokeStyle = '#c070ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(s.x, s.y + 8, 22 * k + 4, 8 * k + 2, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    // pickups
    ctx.globalCompositeOperation = 'lighter';
    for (const k of pickups) {
      const bob = Math.sin(time * 6 + k.x) * 2;
      if (k.kind === 'coin') Draw.glowAt(ctx, '#ffc83d', k.x, k.y + bob, 9);
      else if (k.kind === 'ess') Draw.glowAt(ctx, ESS[k.ess].color, k.x, k.y + bob, 18);
      else Draw.glowAt(ctx, '#ff4f7a', k.x, k.y + bob, 16);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const k of pickups) {
      const bob = Math.sin(time * 6 + k.x) * 2;
      if (k.kind === 'coin') { ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.ellipse(k.x, k.y + bob, 4 * Math.abs(Math.cos(time * 5 + k.x)) + 1, 4.5, 0, 0, 7); ctx.fill(); }
      else if (k.kind === 'ess') { ctx.fillStyle = ESS[k.ess].color; ctx.beginPath(); ctx.moveTo(k.x, k.y + bob - 9); ctx.quadraticCurveTo(k.x + 7, k.y + bob, k.x, k.y + bob + 6); ctx.quadraticCurveTo(k.x - 7, k.y + bob, k.x, k.y + bob - 9); ctx.fill(); ctx.fillStyle = '#fff9'; ctx.beginPath(); ctx.arc(k.x - 1.5, k.y + bob, 1.5, 0, 7); ctx.fill(); if (Save.data.settings.glyph) { ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(GLYPH[k.ess], k.x, k.y + bob - 12); } }
      else { drawHeart(k.x, k.y + bob, 7, '#ff4f7a'); }
    }
    // enemies
    const sorted = enemies.slice().sort((a, b) => a.y - b.y);
    for (const e of sorted) {
      if (!e.boss && e.elem) { ctx.strokeStyle = ESS[e.elem].color; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 0.95 + 2, e.r * 0.38 + 2, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; if (Save.data.settings.glyph) { ctx.fillStyle = ESS[e.elem].color; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(GLYPH[e.elem], e.x + e.r + 6, e.y + e.r * 0.85 + 4); } }
      if (e.boss) Draw.boss(ctx, e, time, p.x, p.y);
      else { ctx.globalAlpha = e.alpha === undefined ? 1 : Math.max(0.1, e.alpha); Draw.enemy(ctx, e, time, p.x, p.y); ctx.globalAlpha = 1; }
      if (e.shield > 0) { ctx.strokeStyle = '#9ecbff'; ctx.globalAlpha = 0.35 + 0.55 * e.shield / e.shieldMax; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 7, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      if (e.affix) { const a = AFFIXES[e.affix]; ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(a.name, e.x, e.y - e.r - 16); ctx.fillStyle = a.color; ctx.fillText(a.name, e.x, e.y - e.r - 16); }
      if (e.brittle > 0) { ctx.strokeStyle = '#7dffd0'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (e.frozen > 0) { ctx.strokeStyle = '#bdf3ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 3, 0, 7); ctx.stroke(); }
    }
    // player
    for (const a of p.afterimg) { ctx.globalAlpha = a.t * 2; ctx.fillStyle = '#38f0ff'; ctx.beginPath(); ctx.arc(a.x, a.y - 4, 10, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const q of p.decoys || []) { ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 12); Draw.player(ctx, { ...p, x: q.x, y: q.y }, time); ctx.globalAlpha = 1; }
    if (mode !== 'dead' && !(p.inv > 0 && Math.floor(time * 20) % 2 && p.dashT <= 0)) Draw.player(ctx, p, time);
    // orbitals + bullets (additive)
    ctx.globalCompositeOperation = 'lighter';
    for (const o of orbitals()) Draw.glowAt(ctx, o.color, o.x, o.y, o.r * 2.6);
    for (const b of pb) {
      const c = b.kind === 'fireball' ? '#ff6a3d' : b.kind === 'wisp' ? '#c070ff' : b.kind === 'mint' || b.kind === 'shard' ? '#bdf3ff' : bulletColor();
      Draw.glowAt(ctx, c, b.x, b.y, b.r * 3.2);
    }
    for (const b of eb) Draw.glowAt(ctx, b.color, b.x, b.y, b.r * 3);
    for (const q of parts) {
      const a = q.t / q.max;
      if (q.ring) { ctx.strokeStyle = q.color; ctx.globalAlpha = a; ctx.lineWidth = 4 * a + 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r0 + (q.r - q.r0) * (1 - a), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      else Draw.glowAt(ctx, q.color, q.x, q.y, q.size * (1 + a) * 1.6);
    }
    for (const b of bolts) {
      ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.globalAlpha = b.t / 0.16; ctx.beginPath(); b.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const b of eb) { ctx.fillStyle = b.delay > 0 ? '#ffffffaa' : '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.55, 0, 7); ctx.fill(); }
    for (const o of orbitals()) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.5, 0, 7); ctx.fill(); }
    for (const b of pb) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.55, 0, 7); ctx.fill(); }
    // texts
    ctx.textAlign = 'center';
    for (const t of texts) {
      ctx.globalAlpha = Math.min(1, t.t * 3);
      ctx.font = `bold ${t.size}px "M PLUS Rounded 1c", sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(t.str, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    if (room.happy > 0 && room.state === 'fight') {
      ctx.textAlign = 'center'; ctx.font = 'bold 20px "M PLUS Rounded 1c", sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#000';
      const msg = `ハッピーアワー 残り ${Math.ceil(room.happy)} 秒 ・ ${room.hk} 人`;
      ctx.strokeText(msg, W / 2, WALL + 26); ctx.fillStyle = room.happy < 5 ? '#ff6a6a' : '#ffc83d'; ctx.fillText(msg, W / 2, WALL + 26);
    }
    if (room.state === 'clear' && mode === 'play') {
      const tot = ESS_IDS.reduce((a, k) => a + p.ess[k], 0);
      ctx.textAlign = 'center'; ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#000';
      const msg = tot >= 3 ? `${touch.on ? 'シェイクボタン' : pad.on ? 'X ボタン' : keyName(Save.data.settings.keys.shaker) + ' キー'}：シェイカーで調合（雫 ${tot}）` : `雫 ${tot}／3 ― 調合には3つ必要`;
      ctx.globalAlpha = tot >= 3 ? 0.75 + Math.sin(time * 5) * 0.25 : 0.6;
      ctx.strokeText(msg, W / 2, H - WALL - 14); ctx.fillStyle = tot >= 3 ? '#ffc83d' : '#d8cff3'; ctx.fillText(msg, W / 2, H - WALL - 14); ctx.globalAlpha = 1;
    }
    // dash cooldown ring
    if (p.dashCdT > 0) { ctx.strokeStyle = '#38f0ff88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - p.dashCdT / st.dashCd())); ctx.stroke(); }
    if (nightMod === 'blackout' && room && room.type !== 'boss' && room.state !== 'clear') {
      const lg = ctx.createRadialGradient(p.x, p.y, 90, p.x, p.y, 260); lg.addColorStop(0, '#00000000'); lg.addColorStop(1, '#000000e6');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      for (const b of eb) { ctx.fillStyle = '#ff4fa6aa'; ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, 7); ctx.fill(); }  // bullets stay faintly visible
    }
    if (p.hp > 0 && p.hp <= Math.max(1, Math.floor(p.s.maxHp / 4)) && mode === 'play') {
      const a = 0.35 + Math.sin(time * 6.6) * 0.15;
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
      vg.addColorStop(0, '#ff000000'); vg.addColorStop(1, `rgba(255,20,60,${a})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    // crosshair
    const cx = input.mx, cy = input.my;
    ctx.strokeStyle = input.auto ? '#ffc83d' : '#38f0ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.moveTo(cx - 15, cy); ctx.lineTo(cx - 5, cy); ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 15, cy); ctx.moveTo(cx, cy - 15); ctx.lineTo(cx, cy - 5); ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + 15); ctx.stroke();
    ctx.restore();
  }
  function bulletColor() {
    const el = p.el; let best = null, v = 0;
    for (const k of ESS_IDS) if (el[k] > v) { v = el[k]; best = k; }
    return best ? ESS[best].color : '#38f0ff';
  }
  function drawHeart(x, y, s, c) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.2, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); ctx.fill();
  }
  function drawDoor(d) {
    const info = d.type === 'bar' ? { name: 'バーへ戻る', ic: '▼', color: '#ff3d9a', desc: 'カクテルを作る' } : d.type === 'vip' ? { name: 'VIPルーム', ic: '♚', color: '#ffd23f', desc: '隠しボス' } : ROOM_TYPES[d.type];
    const pulse = 0.6 + Math.sin(time * 4) * 0.25;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = pulse;
    Draw.glowAt(ctx, info.color, d.x, d.y + 20, 60); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#05030a'; ctx.beginPath(); ctx.moveTo(d.x - 34, d.y + 40); ctx.lineTo(d.x - 34, d.y + 8); ctx.arc(d.x, d.y + 8, 34, Math.PI, 0); ctx.lineTo(d.x + 34, d.y + 40); ctx.fill();
    ctx.strokeStyle = info.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "M PLUS Rounded 1c", sans-serif'; ctx.fillStyle = info.color;
    ctx.fillText(info.ic, d.x, d.y + 30);
    ctx.font = 'bold 15px "M PLUS Rounded 1c", sans-serif'; ctx.fillStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
    ctx.strokeText(info.name, d.x, d.y + 62); ctx.fillText(info.name, d.x, d.y + 62);
    ctx.font = '12px "M PLUS Rounded 1c", sans-serif'; ctx.fillStyle = '#d8cff3';
    ctx.strokeText(info.desc, d.x, d.y + 78); ctx.fillText(info.desc, d.x, d.y + 78);
  }

  // animated title backdrop
  const tb = { drops: Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: rand(20, 70), c: pick(ESS_IDS) })) };
  function drawTitleBg() {
    ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const d of tb.drops) { d.y -= d.v / 60; if (d.y < -20) { d.y = H + 20; d.x = Math.random() * W; } Draw.glowAt(ctx, ESS[d.c].color, d.x, d.y, 14 + Math.sin(time + d.x) * 4); }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- loop ----------
  let lastT = performance.now();
  function frame(now) {
    let dt = Math.min(1 / 30, (now - lastT) / 1000); lastT = now;
    pollPad();
    if (touch.on) { const show = mode === 'play' && !UI.blocking(); if (show !== tEl.classList.contains('on')) { tEl.classList.toggle('on', show); if (!show) { touch.fire = false; touch.lx = touch.ly = 0; touch.aimOn = false; tEl.querySelectorAll('.tBase').forEach(b => b.classList.remove('on')); } } if (show) { const rdy = p && p.sk >= skNeed(); tSk.classList.toggle('rdy', !!rdy); tSh.classList.toggle('rdy', !!(room && room.state === 'clear')); } }
    if (slow > 0) { slow -= dt; dt *= 0.3; }
    if (mode === 'title') time += dt;
    if (mode === 'play' && !transition && !UI.blocking()) {
      if (hitstop > 0) hitstop -= dt; else update(dt);
    } else if (mode === 'dead' || (mode === 'play' && transition)) {
      for (const q of parts) { q.t -= dt; if (!q.ring) { q.x += q.vx * dt; q.y += q.vy * dt; } } parts = parts.filter(q => q.t > 0);
    }
    render();
    requestAnimationFrame(frame);
  }

  // ---------- gamepad ----------
  const pad = { on: false, lx: 0, ly: 0, aim: 0, aimOn: false, fire: false, dash: false, prev: [] };
  function pollPad() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null; for (const g of gps) if (g && g.connected) { gp = g; break; }
    if (!gp) { pad.on = false; pad.fire = pad.dash = false; return; }
    pad.on = true;
    const dz = v => Math.abs(v) < 0.22 ? 0 : v;
    const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
    const edge = i => B(i) && !pad.prev[i];
    pad.lx = dz(gp.axes[0] || 0); pad.ly = dz(gp.axes[1] || 0);
    const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0, rm = Math.hypot(rx, ry);
    pad.aimOn = rm > 0.35; if (pad.aimOn) pad.aim = Math.atan2(ry, rx);
    pad.fire = rm > 0.5 || B(7) || B(5);
    pad.dash = B(0) || B(4) || B(6);
    const blocking = UI.blocking();
    if (blocking) {
      pad.fire = pad.dash = false;
      const dir = (edge(12) || edge(14)) ? -1 : (edge(13) || edge(15)) ? 1 : 0;
      const sy = gp.axes[1] || 0; if (!pad.stickHeld && Math.abs(sy) > 0.6) { pad.stickHeld = true; UI.padFocus(sy > 0 ? 1 : -1); } else if (Math.abs(sy) < 0.3) pad.stickHeld = false;
      if (dir) UI.padFocus(dir);
      if (edge(0)) UI.padPress();
      if (edge(1)) UI.padBack();
    } else if (mode === 'play') {
      if (edge(9)) pause();
      if (edge(2)) openField();
      if (edge(1)) useSkill();
      if (edge(3)) { input.auto = !input.auto; UI.banner(input.auto ? 'オート射撃 ON' : 'オート射撃 OFF', '', 0.8); }
    }
    pad.prev = gp.buttons.map(b => b.pressed || b.value > 0.5);
  }
  const skNeed = () => Math.max(4, Math.round(SKILLS[charId].need * p.s.skMul));
  api.skNeed = () => p ? skNeed() : 1;
  function useSkill() {
    if (mode !== 'play' || transition || UI.blocking() || !room) return;
    const S = SKILLS[charId]; if (p.sk < skNeed()) { Audio.S.deny(); return; }
    p.sk = skNeed() * p.s.skKeep; if (p.s.skInv) p.inv = Math.max(p.inv, p.s.skInv);
    if (p.s.skTip) { p.coins += 6 * p.s.skTip; if (p.hp < p.s.maxHp) { p.hp++; Audio.S.heal(); } } addShake(8); rumble(90, 0.5); UI.banner(S.name, '', 0.9);
    const a = p.aim;
    if (charId === 'mina') {
      for (let i = 0; i < 24; i++) { const b = i * 6.283 / 24; pb.push({ x: p.x, y: p.y, vx: Math.cos(b) * 520, vy: Math.sin(b) * 520, r: 7, dmg: st.dmg() * 1.5, life: 0.9, pierce: 1, bounce: 0, homing: 0, hit: [], gen: 1, frac: 0 }); }
      ring(p.x, p.y, 120, '#38f0ff', 0.4); Audio.S.shake();
    } else if (charId === 'jin') {
      pb.push({ x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, r: 22, dmg: st.dmg() * 10, life: 1.6, pierce: 99, bounce: 0, homing: 0, hit: [], gen: 1, frac: 0, kind: 'fireball' });
      burst(p.x, p.y, '#ff6a3d', 30, 300, 0.5, 4); Audio.S.boom();
    } else if (charId === 'soda') {
      p.buffT = 5; burst(p.x, p.y, '#7dff6a', 30, 260, 0.5); Audio.S.dash();
    } else if (charId === 'luna') {
      const x = clamp(input.mx, WALL + 40, W - WALL - 40), y = clamp(input.my, WALL + 40, H - WALL - 40);
      holes.push({ x, y, t: 3.2, max: 3.2, r: 170, tick: 0, big: true }); Audio.S.zap();
    } else if (charId === 'yuzu') {
      for (let i = 0; i < 28; i++) { const b = a + rand(-0.55, 0.55), sp = rand(480, 820); pb.push({ x: p.x, y: p.y, vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, r: 6, dmg: st.dmg() * 2.2, life: 0.5, pierce: 2, bounce: 0, homing: 0, hit: [], gen: 1, frac: 0 }); }
      p.x = clamp(p.x - Math.cos(a) * 70, WALL + 16, W - WALL - 16); p.y = clamp(p.y - Math.sin(a) * 70, WALL + 16, H - WALL - 16);
      p.inv = Math.max(p.inv, 0.7); burst(p.x, p.y, '#d4ff3d', 30, 300, 0.5); addShake(10); Audio.S.boom();
    } else if (charId === 'ren') {
      p.decoys = (p.decoys || []).filter(q => !q.ren);
      for (let i = 0; i < 2; i++) p.decoys.push({ x: p.x, y: p.y, t: 8, ft: i * 0.1, ren: true, off: i * Math.PI, m: 0.9 });
      burst(p.x, p.y, '#ffd23f', 30, 260, 0.5); Audio.S.shake();
    } else if (charId === 'noir') {
      for (const b of eb) burst(b.x, b.y, '#ffc83d', 2, 80, 0.3); eb = [];
      for (const e of enemies) if (!e.dead && !e.boss) e.frozen = 3;
      p.inv = Math.max(p.inv, 2); ring(p.x, p.y, 400, '#ffc83d', 0.6); Audio.S.freeze();
    }
  }
  api.useSkill = useSkill;
  function openField() { if (mode === 'play' && !transition && room && room.state === 'clear' && !UI.blocking()) { input.down = false; UI.openBar(null, () => { mode = 'play'; }, false, true); } }

  // ---------- input ----------
  function toCanvas(e) { const r = cv.getBoundingClientRect(); input.mx = (e.clientX - r.left) / r.width * W; input.my = (e.clientY - r.top) / r.height * H; }
  window.addEventListener('mousemove', toCanvas);
  // ---------- touch (virtual twin sticks) ----------
  const touch = { on: false, lx: 0, ly: 0, aim: 0, aimOn: false, fire: false, dash: false };
  const tEl = document.getElementById('touch'), tSk = document.getElementById('tSkill'), tSh = document.getElementById('tShake');
  function stick(zoneId, onMove, onEnd) {
    const z = document.getElementById(zoneId), base = z.querySelector('.tBase'), knob = z.querySelector('.tKnob');
    let id = null, ox = 0, oy = 0;
    const R = () => z.getBoundingClientRect().height * 0.16;
    z.addEventListener('touchstart', e => {
      e.preventDefault(); Audio.init(); if (id !== null) return;
      const t = e.changedTouches[0]; id = t.identifier; const r = z.getBoundingClientRect();
      ox = t.clientX; oy = t.clientY;
      base.style.left = (t.clientX - r.left) + 'px'; base.style.top = (t.clientY - r.top) + 'px'; base.classList.add('on'); knob.style.transform = '';
      onMove(0, 0, 0);
    }, { passive: false });
    z.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === id) {
        let dx = t.clientX - ox, dy = t.clientY - oy; const m = Math.hypot(dx, dy), rr = R();
        if (m > rr) { dx *= rr / m; dy *= rr / m; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        onMove(dx / rr, dy / rr, Math.min(1, m / rr));
      }
    }, { passive: false });
    const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; base.classList.remove('on'); onEnd(); } };
    z.addEventListener('touchend', end); z.addEventListener('touchcancel', end);
  }
  stick('tL', (x, y, m) => { const dz = m < 0.18 ? 0 : 1; touch.lx = x * dz; touch.ly = y * dz; }, () => { touch.lx = touch.ly = 0; });
  stick('tR', (x, y, m) => { touch.fire = true; if (m > 0.2) { touch.aimOn = true; touch.aim = Math.atan2(y, x); } }, () => { touch.fire = false; touch.aimOn = false; });
  const tBtn = (id, fn) => document.getElementById(id).addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); fn(); }, { passive: false });
  tBtn('tDash', () => { touch.dash = true; });
  tBtn('tSkill', () => useSkill());
  tBtn('tShake', () => openField());
  tBtn('tPause', () => pause());
  tBtn('tAuto', () => { if (mode !== 'play') return; input.auto = !input.auto; UI.banner(input.auto ? 'オート射撃 ON（自動で狙う）' : 'オート射撃 OFF', '', 0.8); });
  window.addEventListener('touchstart', () => { if (!touch.on) { touch.on = true; document.body.classList.add('touchUI'); } }, { passive: true, capture: true });
  window.addEventListener('pointermove', e => { if (touch.on && e.pointerType === 'mouse' && (e.movementX || e.movementY)) { touch.on = false; touch.lx = touch.ly = 0; touch.fire = false; document.body.classList.remove('touchUI'); } });
  api.touch = touch; api.pad = pad;
  cv.addEventListener('mousedown', e => { Audio.init(); toCanvas(e); if (e.button === 0) input.down = true; if (e.button === 2) input.right = true; });
  window.addEventListener('mouseup', e => { if (e.button === 0) input.down = false; if (e.button === 2) input.right = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    input.keys[e.code] = true;
    if (UI.capturing()) return;
    const KB = Save.data.settings.keys;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', KB.dash].includes(e.code) && mode === 'play') e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); }
    if (e.code === KB.auto && mode === 'play') { input.auto = !input.auto; UI.banner(input.auto ? 'オート射撃 ON' : 'オート射撃 OFF', '', 0.8); }
    if (e.code === KB.shaker) openField();
    if (e.code === KB.skill) useSkill();
    if (e.code === 'KeyM') { const m = Audio.toggle(); if (mode === 'play') UI.banner(m ? '消音' : '音あり', '', 0.7); }
  });
  window.addEventListener('keyup', e => { input.keys[e.code] = false; });
  window.addEventListener('blur', () => { input.keys = {}; input.down = false; input.right = false; if (mode === 'play') pause(); });

  requestAnimationFrame(frame);

  Object.defineProperties(api, {
    p: { get: () => p },
    floorBoss: { get: () => floorBoss },
    diff: { get: () => diff },
    floor: { get: () => floor },
    charId: { get: () => charId },
    mode: { get: () => mode, set: v => { mode = v; } },
  });
  Object.assign(api, { newRun, toTitle, startFloor, R, particle });
  // test hook (used by automated checks only)
  api._dbg = {
    state: () => ({ mode, floor, loop, roomIdx, room: room && room.type, rs: room && room.state, enemies: enemies.length, eb: eb.length, pb: pb.length, hp: p && p.hp, doors: room && room.doors.map(d => d.type), boss: boss && Math.round(boss.hp) }),
    killAll: () => { for (const e of enemies.slice()) damage(e, 1e9, false, null, false); spawns = []; },
    hurtBoss: f => { if (boss) damage(boss, boss.maxHp * f, false); },
    god: () => { p.s.maxHp = 99; p.hp = 99; },
    door: i => { if (room.doors[i]) goDoor(room.doors[i]); },
    give: id => giveRelic(RELIC_BY_ID[id]),
    hz: () => ({ barrels: room.pillars.filter(o => o.barrel).length, ice: (room.haz || []).filter(h => h.k === 'ice').length, coil: (room.haz || []).filter(h => h.k === 'coil').length, pillars: room.pillars.length }),
    barrel: () => { const o = room.pillars.find(q => q.barrel); if (!o) return null; const n0 = room.pillars.length; pb.push({ x: o.x, y: o.y + o.r + 8, vx: 0, vy: -400, r: 5, dmg: 999, life: 1, pierce: 0, bounce: 0, homing: 0, hit: [], gen: 0, frac: 0 }); return { n0 }; },
    night: m => { nightMod = m; },
    room: (fl, type) => { floor = fl; bg = Draw.makeBg(W, H, FLOORS[floor], WALL); enterRoom(type || 'combat'); },
    forceBoss: (fl, k) => { floor = fl; floorBoss = k; bg = Draw.makeBg(W, H, FLOORS[floor], WALL); mode = 'play'; enterRoom('boss'); },
    elite: (type, affix) => { spawns = []; const e = makeEnemy(type, W / 2, 200, true); if (affix) { e.affix = affix; e.shield = 0; e.shieldMax = 0; if (affix === 'barrier') { e.shieldMax = e.maxHp * 0.3; e.shield = e.shieldMax; e.shT = 0; } } room.state = 'fight'; room.waves = [[]]; room.wave = 0; return { hp: e.hp, sh: e.shield || 0 }; },
    eliteInfo: () => enemies.filter(e => !e.dead && e.elite).map(e => ({ a: e.affix, hp: Math.round(e.hp), max: Math.round(e.maxHp), sh: Math.round(e.shield || 0), x: Math.round(e.x), y: Math.round(e.y) })),
    hit: n => { for (const e of enemies) if (!e.dead) damage(e, n); },
    spawnMix: list => { for (const t of list) queueSpawn(t); room.state = 'fight'; room.waves = [[]]; room.wave = 0; },
    ents: () => ({ p: [p.x, p.y], e: enemies.map(e => [e.x, e.y]), b: eb.map(b => [b.x, b.y]) }),
    bossPat: () => (enemies.find(e => e.boss && !e.dead) || {}).pat || '',
    en: () => enemies.filter(e => !e.dead).map(e => ({ type: e.type, state: e.state, hp: e.hp, maxHp: e.maxHp, air: e.air, x: e.x, y: e.y })),
  };
  return api;
})();
