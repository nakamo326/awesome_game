// ---------- key bindings ----------
const DEFAULT_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', dash: 'Space', skill: 'KeyQ', shaker: 'KeyE', auto: 'KeyF' };
const KEY_LABELS = { up: '上', down: '下', left: '左', right: '右', dash: 'ダッシュ', skill: '必殺技', shaker: 'シェイカー', auto: 'オート射撃' };
const keyName = c => !c ? '―' : c.startsWith('Key') ? c.slice(3) : c.startsWith('Digit') ? c.slice(5) : ({ Space: 'Space', ShiftLeft: '左Shift', ShiftRight: '右Shift', ControlLeft: '左Ctrl', ControlRight: '右Ctrl', AltLeft: '左Alt', AltRight: '右Alt', Tab: 'Tab', Enter: 'Enter', Backspace: 'BS' }[c] || c);

// ---------- persistent records ----------
const Save = (() => {
  const KEY = 'neonShaker.v1';
  let data = { found: [], reacts: [], best: 0, clears: 0, runs: 0, kills: 0, clearsBy: {}, settings: {}, tips: 0, tipsTotal: 0, perks: {}, chars: { mina: true }, ach: {}, stats: {} };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) data = Object.assign(data, s); } catch (e) { /* storage unavailable */ }
  data.settings = Object.assign({ bgm: 0.6, sfx: 0.8, shake: 1, nums: true, auto: false, glyph: true, flash: true, vib: true }, data.settings);
  data.settings.keys = Object.assign({ ...DEFAULT_KEYS }, data.settings.keys);
  const fresh = () => ({ found: [], reacts: [], best: 0, clears: 0, runs: 0, kills: 0, clearsBy: {}, settings: { bgm: 0.6, sfx: 0.8, shake: 1, nums: true, auto: false, glyph: true, flash: true, vib: true, keys: { ...DEFAULT_KEYS } }, tips: 0, tipsTotal: 0, perks: {}, chars: { mina: true }, ach: {}, stats: {} });
  let ok = false;
  try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); ok = true; } catch (e) { ok = false; }
  return { data, ok, write() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } },
    reset() { for (const k of Object.keys(data)) delete data[k]; Object.assign(data, fresh()); this.write(); },
    exportCode() { return 'NS1:' + btoa(unescape(encodeURIComponent(JSON.stringify(data)))); },
    parseCode(v) {
      v = (v || '').replace(/\s+/g, '');
      if (!v.startsWith('NS1:')) return null;
      try { const o = JSON.parse(decodeURIComponent(escape(atob(v.slice(4))))); return o && typeof o === 'object' && Array.isArray(o.found) && typeof o.tips === 'number' ? o : null; } catch (e) { return null; }
    },
    load(o) {
      const f = fresh();
      for (const k of Object.keys(data)) delete data[k];
      Object.assign(data, f, o);
      data.settings = Object.assign(f.settings, o.settings || {}); data.settings.keys = Object.assign({ ...DEFAULT_KEYS }, (o.settings || {}).keys);
      this.write();
    } };
})();

// ---------- achievements ----------
const Ach = {
  has: id => !!Save.data.ach[id],
  give(id) {
    if (Save.data.ach[id]) return;
    const a = ACHS.find(x => x.id === id); if (!a) return;
    Save.data.ach[id] = Date.now(); Save.data.tips += a.tips; Save.data.tipsTotal += a.tips; Save.write();
    UI.toast(`実績「${a.name}」`, `${a.desc}　チップ +${a.tips}`);
    Audio.S.recipe();
  },
};

// ---------- UI ----------
const UI = (() => {
  const $ = id => document.getElementById(id);
  const hudEl = $('hud');
  let sig = '', relicSig = '';
  const dropHTML = k => `<i class="drop" style="background:${ESS[k].color};color:${ESS[k].color}">${Save.data.settings.glyph ? `<b class="gl">${GLYPH[k]}</b>` : ''}</i>`;
  const heartSVG = (fill, c = '#ff4f7a') => `<svg class="heart" viewBox="0 0 20 18"><path d="M10 17C2 11 0 7.5 0 5A5 5 0 0 1 10 3a5 5 0 0 1 10 2c0 2.5-2 6-10 12z" fill="${fill ? c : '#0008'}" stroke="${c}" stroke-width="1.5"/></svg>`;

  const overlays = ['modal', 'bar', 'book', 'how', 'title'];
  function blocking() { return overlays.some(id => !$(id).classList.contains('hide')); }
  let toastQ = [], toastOn = false;
  function toast(t, s) {
    toastQ.push([t, s]); if (toastOn) return;
    const next = () => {
      const it = toastQ.shift(); if (!it) { toastOn = false; return; }
      toastOn = true; const el = $('toast'); el.innerHTML = `<b>${esc(it[0])}</b><span>${esc(it[1])}</span>`; el.classList.add('on');
      setTimeout(() => { el.classList.remove('on'); setTimeout(next, 350); }, 2600);
    };
    next();
  }
  let hintT = null;
  function hint(text, dur = 5) {
    const el = $('hint'); el.textContent = text; el.classList.add('on'); clearTimeout(hintT);
    hintT = setTimeout(() => el.classList.remove('on'), dur * 1000);
  }
  function ask(title, text, yes, no, yesLabel = 'はい') {
    modal({ title, note: text, buttons: [{ label: yesLabel, cls: 'big', fn: yes }, { label: 'やめる', cls: 'go', fn: no }] });
    const b = $('mBtns').querySelector('.go'); if (b) b.focus();
  }
  let capture = null;
  window.addEventListener('keydown', e => {
    if (!capture) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const st = Save.data.settings, a = capture; capture = null;
    if (e.code !== 'Escape' && !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyP', 'KeyM'].includes(e.code)) {
      for (const k of Object.keys(st.keys)) if (st.keys[k] === e.code && k !== a) st.keys[k] = st.keys[a];  // swap on conflict
      st.keys[a] = e.code; Save.write(); Audio.S.coin();
    } else Audio.S.deny();
    $('mBody').querySelectorAll('.kb[data-a]').forEach(b => { b.classList.remove('wait'); b.querySelector('b').textContent = keyName(st.keys[b.dataset.a]); });
  }, true);
  function achList(back) {
    const got = ACHS.filter(a => Save.data.ach[a.id]).length;
    const D = Save.data, S = D.stats, pt = Math.round(S.time || 0), byC = S.byChar || {};
    const fav = Object.entries(byC).sort((a, b) => b[1] - a[1])[0];
    const foe = Object.entries(S.dc || {}).sort((a, b) => b[1] - a[1])[0];
    const stat = [['挑戦', `${D.runs}回`], ['クリア', `${D.clears}回`], ['倒した酒の精', `${D.kills}体`], ['遊んだ時間', `${Math.floor(pt / 3600)}時間${Math.floor(pt / 60) % 60}分`], ['作ったカクテル', `${S.mixes || 0}杯`], ['もらったチップ', `${D.tipsTotal}`], ['よく選ぶバーテンダー', fav && CHAR_BY_ID[fav[0]] ? `${CHAR_BY_ID[fav[0]].name}（${fav[1]}回）` : '―'], ['ボスラッシュ最速', D.rush && D.rush.best ? `${Math.floor(D.rush.best / 60)}分${String(D.rush.best % 60).padStart(2, '0')}秒` : '―'], ['いちばん多い「とどめ」', foe ? `${foe[0]}（${foe[1]}回）` : '―']];
    modal({ title: '実績', note: `${got} / ${ACHS.length} 達成　―　達成するとチップがもらえる。`, wide: true,
      body: `<div class="sec">通算記録</div><div class="statList">${stat.map(([k, v]) => `<div><span>${k}</span>　<b>${esc(v)}</b></div>`).join('')}</div><div class="sec">実績</div><div id="bookList">${ACHS.map(a => { const g = !!Save.data.ach[a.id]; return `<div class="rec${g ? '' : ' un'}"><div class="nm">${g ? '★ ' : ''}${esc(a.name)}</div><div class="ds">${esc(a.desc)}</div><div class="ds" style="color:#ffc83d">チップ ${a.tips}</div></div>`; }).join('')}</div>`,
      buttons: [{ label: 'もどる', cls: 'go', fn: back }] });
  }
  function fmtFloor(fl, lp, won) { return won ? `クリア${lp ? ` +${lp}` : ''}` : `B${fl + 1}F${lp ? ` +${lp}` : ''}`; }
  function history(back) {
    const H = Save.data.hist || [];
    const rows = H.map(h => {
      const c = CHAR_BY_ID[h.c]; const dt = new Date(h.t);
      const els = ESS_IDS.filter(k => h.el[k]).map(k => `<span style="color:${ESS[k].color}">${ESS[k].name}${h.el[k]}</span>`).join(' ');
      const rel = h.relics.map(id => RELIC_BY_ID[id]).filter(Boolean).map(r => `<span style="color:${RARITY[r.r].color}" title="${esc(r.name)}">${r.ic}</span>`).join('');
      const rec = h.rec.map(id => RECIPES.find(r => r.id === id)).filter(Boolean).map(r => esc(r.name)).join('・');
      return `<div class="hrow${h.won ? ' won' : ''}"><div class="hl"><b style="color:${c ? c.look.band : '#fff'}">${esc(c ? c.name : h.c)}</b><span>${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}</span></div>
        <div class="hm"><b>${h.rush ? (h.won ? '制覇' : `${h.rush} / ${h.rn} 戦目`) : fmtFloor(h.fl, h.lp, h.won)}</b>　${h.rush ? '' : esc(DIFFS[h.d].name)}${h.heat ? `　<span style="color:#ff6a3d">LC${h.heat}</span>` : ''}${h.daily ? '　<span style="color:#ffc83d">スペシャル</span>' : ''}${h.rush ? '　<span style="color:#ff4fa6">ボスラッシュ</span>' : ''}${h.chal && CHAL_BY_ID[h.chal] ? `　<span style="color:#7dff6a">${esc(CHAL_BY_ID[h.chal].name)}</span>` : ''}<br><small>${h.kills}体　${Math.floor(h.time / 60)}分${h.time % 60}秒</small></div>
        <div class="hb">${els || '<small>属性なし</small>'}<br><span class="hrel">${rel}</span>${rec ? `<br><small>★${rec}</small>` : ''}</div></div>`;
    }).join('');
    modal({ title: 'これまでの挑戦', note: '直近10回。勝っても負けても、どんなビルドだったかが残る。', wide: true,
      body: rows ? `<div class="hist">${rows}</div>` : '<p class="note">まだ記録がない。</p>', buttons: [{ label: 'もどる', cls: 'go', fn: back }] });
  }
  function dailyView(start, back) {
    const sp = dailySpec(); const c = CHAR_BY_ID[sp.char]; const m = MUTS[sp.mut];
    const best = (Save.data.daily || {})[sp.key];
    const rel = sp.relics.map(id => RELIC_BY_ID[id]).map(r => `<div class="dRel" style="border-color:${RARITY[r.r].color}"><b style="color:${RARITY[r.r].color}">${r.ic} ${esc(r.name)}</b><br><small>${esc(r.desc)}</small></div>`).join('');
    modal({ title: `本日のスペシャル　${sp.key}`, note: '日付で決まる一周。バーテンダーと初期レリックと特別ルールは全員共通（未解放のバーテンダーも使える）。難易度はオン・ザ・ロック。チップ1.2倍。', wide: true,
      body: `<div class="daily"><div class="dRule"><div class="nm" style="color:#ffc83d">${esc(m.name)}</div><div class="ds">${esc(m.desc)}${sp.mut === 'mono' ? `（今日は<span style="color:${ESS[sp.monoEl].color}">${ESS[sp.monoEl].name}</span>）` : ''}</div></div>
        <div class="dRule"><div class="nm" style="color:${c.look.band}">${esc(c.name)}　<span class="rr">${esc(c.role)}</span></div><div class="ds">${esc(c.desc)}</div></div>
        <div class="dRels">${rel}</div>
        <p class="note">今日の最高記録：${best ? `<b style="color:#ffc83d">${fmtFloor(best.fl, best.lp, best.won)}</b>` : 'まだ挑戦していない'}</p></div>`,
      buttons: [{ label: '挑戦する', cls: 'big', fn: () => start(sp) }, { label: 'もどる', fn: back }] });
  }
  function hud(on) { hudEl.classList.toggle('hide', !on); }
  function hudTick(p, floor, roomIdx, loop, boss) {
    const s = [p.hp, p.s.maxHp, p.coins, ...ESS_IDS.map(k => p.ess[k]), ...ESS_IDS.map(k => p.el[k]), floor, roomIdx, loop, (p.route || []).join('')].join(',');
    if (s !== sig) {
      sig = s;
      let h = '';
      if (p.s.maxHp > 12) h = heartSVG(true) + `<span class="hnum">${p.hp} / ${p.s.maxHp}</span>`;
      else for (let i = 0; i < p.s.maxHp; i++) h += heartSVG(i < p.hp);
      $('hearts').innerHTML = h;
      $('coins').textContent = `¤ ${p.coins}`;
      $('ess').innerHTML = ESS_IDS.map(k => `<span class="esc" style="color:${ESS[k].color}">${dropHTML(k)}${p.ess[k]}</span>`).join('');
      const rt = p.route || [];
      const nodes = []; for (let i = 0; i <= ROOMS_PER_FLOOR; i++) { const t = rt[i], last = i === rt.length - 1; const info = i === ROOMS_PER_FLOOR ? ROOM_TYPES.boss : t ? ROOM_TYPES[t] : null; nodes.push(`<i class="node${last ? ' cur' : ''}${t ? '' : ' fut'}" style="${info ? `color:${info.color};border-color:${info.color}` : ''}">${info ? info.ic : ''}</i>`); }
      $('floorLabel').innerHTML = `<div>B${floor + 1}F ${esc(FLOORS[floor].name)}${loop ? ` +${loop}` : ''}</div><div class="route">${nodes.join('<i class="lnk"></i>')}</div>`;
      $('elems').innerHTML = ESS_IDS.filter(k => p.el[k] > 0).map(k => `<span class="el" style="color:${ESS[k].color}">${ESS[k].name} Lv${p.el[k]}</span>`).join('') +
        (() => { const ent = Object.entries(p.rec), shown = ent.slice(-4); return shown.map(([id, n]) => { const r = RECIPES.find(x => x.id === id); return r ? `<span class="el" style="color:#ffc83d">★${esc(r.name)}${n > 1 ? '×' + n : ''}</span>` : ''; }).join('') + (ent.length > 4 ? `<span class="el" style="color:#ffc83d">★ほか${ent.length - 4}（P で確認）</span>` : ''); })();
    }
    { const S = SKILLS[Game.charId], k = Math.min(1, p.sk / Game.skNeed()), el = $('skill');
      if (el.dataset.k !== String(k)) { el.dataset.k = k; el.classList.toggle('ready', k >= 1); $('skFill').style.width = `${k * 100}%`; $('skName').textContent = k >= 1 ? (Game.touch && Game.touch.on ? `${S.name}！` : `${S.name}［${Game.pad && Game.pad.on ? 'Ⓑ' : keyName(Save.data.settings.keys.skill)}］`) : S.name; } }
    if (boss) $('bossFill').style.width = `${Math.max(0, boss.hp / boss.maxHp) * 100}%`;
  }
  function relics(p) {
    const s = p.relics.join(',');
    if (s === relicSig) return; relicSig = s;
    const counts = {}; p.relics.forEach(id => counts[id] = (counts[id] || 0) + 1);
    $('relicBar').innerHTML = Object.keys(counts).map(id => {
      const r = RELIC_BY_ID[id], c = RARITY[r.r].color;
      return `<span class="ricon" data-id="${id}" style="border-color:${c};color:${c}">${r.ic}${counts[id] > 1 ? `<sub style="font-size:.55em">${counts[id]}</sub>` : ''}</span>`;
    }).join('');
  }
  // relic tooltip
  const tip = $('tip');
  let tipT = 0;
  const showTip = t => {
    const r = RELIC_BY_ID[t.dataset.id]; if (!r) return;
    tip.innerHTML = `<b style="color:${RARITY[r.r].color}">${esc(r.name)}</b>${esc(r.desc)}`;
    tip.classList.remove('hide');
    const wr = $('wrap').getBoundingClientRect(), br = t.getBoundingClientRect();
    tip.style.left = Math.max(0, Math.min(wr.width - 310, br.left - wr.left)) + 'px';
    tip.style.top = Math.max(0, br.top - wr.top - 70) + 'px';
  };
  document.addEventListener('mouseover', e => {
    const t = e.target.closest('[data-id]');
    if (!t) { if (Date.now() > tipT) tip.classList.add('hide'); return; }
    showTip(t);
  });
  // touch: tap an icon to read it
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-id]'); if (!t) return;
    showTip(t); tipT = Date.now() + 2500; setTimeout(() => { if (Date.now() >= tipT) tip.classList.add('hide'); }, 2600);
  });

  function bossBar(b) {
    $('bossBar').classList.toggle('hide', !b);
    if (b) { $('bossName').textContent = b.name; $('bossFill').style.width = '100%'; }
  }
  let bannerT = null;
  function banner(main, sub = '', dur = 1.8) {
    const el = $('banner');
    el.innerHTML = `${esc(main)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
    el.classList.add('on'); clearTimeout(bannerT);
    bannerT = setTimeout(() => el.classList.remove('on'), dur * 1000);
  }
  function fade(on) { $('fade').classList.toggle('on', on); }
  function flashHurt() { const f = $('fade'); f.style.background = '#ff2a55'; f.style.transition = 'none'; f.style.opacity = Save.data.settings.flash ? '0.35' : '0.1'; requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = ''; setTimeout(() => (f.style.background = ''), 400); }); }

  // ---------- modal ----------
  function modal({ title, note = '', noteHTML = '', body = '', buttons = [], wide = false }) {
    $('modal').classList.remove('hide');
    $('mPanel').classList.toggle('wide', wide);
    $('mTitle').textContent = title; if (noteHTML) $('mNote').innerHTML = noteHTML; else $('mNote').textContent = note; $('mNote').classList.toggle('hide', !note && !noteHTML);
    $('mBody').innerHTML = body;
    const bb = $('mBtns'); bb.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button'); el.textContent = b.label; if (b.cls) el.className = b.cls; if (b.disabled) el.disabled = true;
      el.onclick = b.fn; bb.appendChild(el);
    }
    const first = bb.querySelector('button:not(:disabled)'); if (first) first.focus();
  }
  function close() { $('modal').classList.add('hide'); }

  function relicCard(r, extra = '') {
    const c = RARITY[r.r].color;
    return `<div class="ic" style="border-color:${c};color:${c}">${r.ic}</div><div class="nm">${esc(r.name)}</div><div class="rr" style="color:${c}">${RARITY[r.r].name}</div><div class="ds">${esc(r.desc)}</div>${setHint(r)}${extra}`;
  }
  function setHint(r) {
    const p = Game.p; if (!p) return '';
    return SETS.filter(s => s.need.includes(r.id) && !(p.sets || []).includes(s.id)).map(s => {
      const have = s.need.filter(id => id !== r.id && p.relics.includes(id)).length, left = s.need.length - 1 - have;
      const known = (Save.data.stats.sets || {})[s.id];
      if (left === 0) return `<div class="setH done">◆ セット完成！「${esc(s.name)}」${esc(s.desc)}</div>`;
      if (have > 0) return `<div class="setH">◇ 取るとセット「${esc(s.name)}」まであと${left}つ</div>`;
      return known ? `<div class="setH dim">◇ セット「${esc(s.name)}」の一部</div>` : '';
    }).join('');
  }
  function relicChoice(list, title, cb, reroll = null, left = 0) {
    modal({ title, note: 'カードをクリックして選ぶ。同じレリックは重ねがけできる。', body: `<div class="cards">${list.map((r, i) => `<button class="card" data-i="${i}" style="--c:${RARITY[r.r].color}88;border-color:${RARITY[r.r].color}66">${relicCard(r)}</button>`).join('')}</div>`,
      buttons: [{ label: '選ばない（コイン+10）', fn: () => cb(null) }, ...(reroll ? [{ label: `引き直す（あと${left}回）`, fn: reroll }] : [])] });
    $('mBody').querySelectorAll('.card').forEach(el => el.onclick = () => cb(list[+el.dataset.i]));
  }
  function shop(items, p, buy, leave) {
    const body = `<div class="cards">${items.map((it, i) => {
      let inner;
      if (it.kind === 'relic') inner = relicCard(it.rel);
      else if (it.kind === 'heart') inner = `<div class="ic" style="border-color:#ff4f7a;color:#ff4f7a">♥</div><div class="nm">ハート回復</div><div class="ds">ハートを1つ回復する（何度でも）</div>`;
      else if (it.kind === 'skill') inner = `<div class="ic" style="border-color:#ffc83d;color:#ffc83d">⚡</div><div class="nm">気付けの一杯</div><div class="ds">必殺技のゲージが満タンになる</div>`;
      else if (it.kind === 'reroll') inner = `<div class="ic" style="border-color:#38f0ff;color:#38f0ff">↻</div><div class="nm">品ぞろえを入れ替える</div><div class="ds">売れ残りのレリックを別のものにする（使うたび高くなる）</div>`;
      else if (it.kind === 'maxhp') inner = `<div class="ic" style="border-color:#ff4f7a;color:#ff4f7a">♡</div><div class="nm">特大グラス</div><div class="ds">最大ハート+1、1回復</div>`;
      else inner = `<div class="ic" style="border-color:${ESS[it.ess].color};color:${ESS[it.ess].color}">${dropHTML(it.ess)}</div><div class="nm">${ESS[it.ess].name}のエッセンス×2</div><div class="ds">${esc(ESS[it.ess].desc)}</div>`;
      const can = !it.sold && p.coins >= it.price;
      return `<button class="card${it.sold ? ' sold' : ''}" data-i="${i}" ${can ? '' : 'aria-disabled="true"'}>${inner}<div class="pr">${it.sold ? '売り切れ' : `¤ ${it.price}`}</div></button>`;
    }).join('')}</div>`;
    const again = !$('modal').classList.contains('hide') && /ショップ/.test($('mTitle').textContent), sc = $('mPanel').scrollTop, fi = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : null;
    modal({ title: 'ショップ「よろず酒屋」', note: `所持コイン ¤ ${p.coins}　/　ハート ${p.hp}/${p.s.maxHp}`, body, wide: true, buttons: [{ label: '店を出る', cls: 'go', fn: leave }] });
    $('mBody').querySelectorAll('.card').forEach(el => el.onclick = () => buy(items[+el.dataset.i]));
    if (again) { const el = fi != null && $('mBody').querySelector(`.card[data-i="${fi}"]`); if (el) el.focus({ preventScroll: true }); $('mPanel').scrollTop = sc; }
  }

  function statsHTML(p) {
    const st = Game.st, R = Game.R;
    const rows = [
      ['ダメージ', st.dmg().toFixed(1)], ['連射/秒', st.rate().toFixed(2)], ['弾数', st.count() + (p.s.backShot ? ` (+後方${p.s.backShot})` : '')],
      ['会心率', Math.round(st.crit() * 100) + '%'], ['会心倍率', '×' + p.s.critMul.toFixed(1)], ['貫通', st.pierce()], ['跳弾', p.s.bounce],
      ['追尾', st.homing().toFixed(1)], ['弾速', Math.round(st.speed())], ['射程', p.s.range.toFixed(2) + '秒'], ['移動', Math.round(p.s.speed)], ['ダッシュ間隔', st.dashCd().toFixed(2) + '秒'],
    ];
    return `<div class="statList">${rows.map(r => `<div><span>${r[0]}</span>　<b>${r[1]}</b></div>`).join('')}</div>`;
  }
  function buildView(p) {
    const counts = {}; p.relics.forEach(id => counts[id] = (counts[id] || 0) + 1);
    const rel = Object.keys(counts).map(id => { const r = RELIC_BY_ID[id], c = RARITY[r.r].color; return `<span class="ricon" data-id="${id}" style="border-color:${c};color:${c};width:36px;height:36px;font-size:18px">${r.ic}</span>`; }).join('') || '<span class="note">まだない</span>';
    const el = ESS_IDS.map(k => `<div><span style="color:${ESS[k].color}">${ESS[k].name}（${ESS[k].full}）</span>　<b>Lv${p.el[k]}</b></div>`).join('');
    const rec = Object.entries(p.rec).map(([id, n]) => { const r = RECIPES.find(x => x.id === id); return `<div class="mixRow"><b>★${esc(r.name)}${n > 1 ? ' ×' + n : ''}</b>　${esc(r.desc)}</div>`; }).join('') || '<span class="note">名作レシピはまだない</span>';
    return `<div class="sec">ステータス</div>${statsHTML(p)}<div class="sec">属性レベル</div><div class="statList">${el}</div><div class="sec">名作カクテル</div><div style="display:flex;flex-direction:column;gap:6px">${rec}</div><div class="sec">レリック（マウスを乗せる・タップで説明）</div><div class="relicList">${rel}</div>${setsHTML(p)}
      <p class="note">${document.body.classList.contains('touchUI') ? '画面の左側をなぞって移動 / 右側をなぞって狙って射撃（オートなら自動で狙う）/ ボタンでダッシュ・必殺技・シェイク' : (() => { const K = { ...DEFAULT_KEYS, ...(Save.data.settings.keys || {}) }; return `${[K.up, K.left, K.down, K.right].map(keyName).join('')} 移動 / マウス 照準 / 左クリック 射撃 / ${keyName(K.dash)}・右クリック ダッシュ / ${keyName(K.skill)} 必殺技 / ${keyName(K.shaker)} シェイカー / ${keyName(K.auto)} オート射撃 / M 音`; })()}</p>`;
  }
  function setsHTML(p) {
    const done = (p.sets || []).map(id => SET_BY_ID[id]);
    const near = SETS.filter(s => !(p.sets || []).includes(s.id) && s.need.some(id => p.relics.includes(id)) && (Save.data.stats.sets || {})[s.id]);
    if (!done.length && !near.length) return '';
    return `<div class="sec">セット効果</div><div style="display:flex;flex-direction:column;gap:6px">${done.map(s => `<div class="mixRow"><b style="color:#ffc83d">◆${esc(s.name)}</b>　${esc(s.desc)}</div>`).join('')}${near.map(s => `<div class="mixRow" style="opacity:.6">◇${esc(s.name)}　${s.need.map(id => (p.relics.includes(id) ? '' : '□') + esc(RELIC_BY_ID[id].name)).join(' ＋ ')}</div>`).join('')}</div>`;
  }
  function runSummary(p, t, floor, loop) {
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return `<div class="statList"><div><span>到達</span>　<b>B${floor + 1}F${loop ? ` +${loop}` : ''}</b></div><div><span>撃破数</span>　<b>${p.kills}</b></div><div><span>プレイ時間</span>　<b>${m}分${s}秒</b></div><div><span>作ったカクテル</span>　<b>${p.mixes.length}杯</b></div><div><span>化学反応</span>　<b>${Object.values(p.reacts).reduce((a, b) => a + b, 0)}回</b></div><div><span>難易度</span>　<b>${esc(Game.diff.name)}</b></div></div>${buildView(p)}`;
  }

  // ---------- gamepad menu navigation ----------
  function topButtons() {
    const id = ['book', 'how', 'modal', 'bar', 'title'].find(i => !$(i).classList.contains('hide'));
    if (!id) return [];
    return [...$(id).querySelectorAll('button:not([disabled]), input')].filter(b => b.offsetParent !== null);
  }
  function padFocus(d) {
    const list = topButtons(); if (!list.length) return;
    const i = list.indexOf(document.activeElement);
    const n = list[i < 0 ? 0 : (i + d + list.length) % list.length];
    document.querySelectorAll('.padf').forEach(x => x.classList.remove('padf'));
    n.focus(); n.classList.add('padf'); n.scrollIntoView({ block: 'nearest' });
  }
  function padPress() {
    const a = document.activeElement, list = topButtons();
    if (!list.includes(a)) { padFocus(1); return; }
    if (a.type === 'checkbox') { a.checked = !a.checked; a.dispatchEvent(new Event('input')); return; }
    if (a.tagName === 'BUTTON') a.click();
  }
  function padBack() {
    for (const id of ['book', 'how']) if (!$(id).classList.contains('hide')) { $(id).querySelector('.back').click(); return; }
  }

  // ---------- settings ----------
  function copyText(text, okMsg = 'コピーした') {
    const fall = () => { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); toast(ok ? okMsg : 'コピーできなかった', ok ? '' : 'この環境ではクリップボードが使えない'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast(okMsg, ''), fall); else fall();
  }
  function challenges(start, back) {
    const C = Save.data.chal || {};
    modal({ title: 'チャレンジ', note: `特別なルールで一周する。クリアすると記録が残り、チップが3割増し。強さは「オン・ザ・ロック」。（${CHALLENGES.filter(x => C[x.id]).length} / ${CHALLENGES.length} クリア${Save.data.chars.yuzu ? '' : '・3種類クリアで新しいバーテンダー'}）`, wide: true,
      body: `<div class="cards">${CHALLENGES.map(x => `<button class="card" data-ch="${x.id}" style="border-color:${C[x.id] ? '#7dff6a88' : '#ffffff22'}"><div class="nm">${C[x.id] ? '✓ ' : ''}${esc(x.name)}</div><div class="ds">${esc(x.desc)}</div><div class="pr" style="color:${C[x.id] ? '#7dff6a' : '#a79fc4'}">${C[x.id] ? `クリア ${C[x.id]}回` : '未クリア'}</div></button>`).join('')}</div>`,
      buttons: [{ label: 'もどる', fn: back }] });
    $('mBody').querySelectorAll('.card[data-ch]').forEach(el => el.onclick = () => start(el.dataset.ch));
  }
  function transfer(back) {
    const code = Save.exportCode();
    modal({ title: '記録の引っ越し', note: '別のブラウザや端末（PC とスマホなど）に記録を移せる。書き出したコードを、移したい先の「読み込み」に貼りつける。', wide: true,
      body: `<div class="sec">書き出し（この端末の記録）</div><textarea id="xOut" class="xcode" readonly rows="3">${code}</textarea><div class="sec">読み込み</div><textarea id="xIn" class="xcode" rows="3" placeholder="ここにコードを貼りつける（NS1: で始まる文字列）"></textarea>`,
      buttons: [{ label: 'もどる', cls: 'go', fn: back },
        { label: 'コードをコピー', fn: () => {
          const fall = () => { try { $('xOut').select(); document.execCommand('copy'); toast('コピーした', '移したい先で「読み込み」に貼りつける'); } catch (e) { toast('コピーできなかった', 'コードを選んで手でコピーしてください'); } };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => toast('コピーした', '移したい先で「読み込み」に貼りつける'), fall); else fall();
        } },
        { label: '読み込む', fn: () => {
          const o = Save.parseCode($('xIn').value);
          if (!o) { Audio.S.deny(); toast('読み込めない', 'コードが正しくないようです'); return; }
          ask('記録を読み込む', `今の記録は、読み込んだ記録（チップ ${o.tips}・クリア ${o.clears || 0}回）で上書きされます。よろしいですか？`, () => { Save.load(o); Audio.setVol(Save.data.settings.bgm, Save.data.settings.sfx); toast('読み込んだ', `チップ ${Save.data.tips}`); back(); }, () => transfer(back), '上書きする');
        } }] });
    $('xOut').onclick = () => $('xOut').select();
  }
  function settings(back) {
    const st = Save.data.settings;
    const row = (id, label, v) => `<label class="set"><span>${label}</span><input type="range" id="${id}" min="0" max="100" step="5" value="${Math.round(v * 100)}"><b id="${id}V">${Math.round(v * 100)}%</b></label>`;
    const chk = (id, label, v) => `<label class="set"><span>${label}</span><input type="checkbox" id="${id}" ${v ? 'checked' : ''}></label>`;
    modal({ title: '設定', note: '変更はすぐに反映され、このブラウザに保存される。',
      body: row('sBgm', 'BGM', st.bgm) + row('sSfx', '効果音', st.sfx) + row('sShake', '画面の揺れ', st.shake) + chk('sNums', 'ダメージ数字を表示', st.nums) + chk('sAuto', 'オート射撃を最初からON', st.auto) + chk('sGlyph', '属性を記号でも表示（▲◆ϟ●✦）', st.glyph) + chk('sFlash', '被弾時の画面フラッシュ（OFFで弱める）', st.flash) + chk('sVib', '振動（ゲームパッド・スマホ）', st.vib !== false) +
        `<div class="keys"><div class="sec">キー設定（クリックして新しいキーを押す。矢印キーでの移動はいつでも使える）</div>${Object.keys(DEFAULT_KEYS).map(a => `<button class="kb" data-a="${a}"><span>${KEY_LABELS[a]}</span><b>${keyName(st.keys[a])}</b></button>`).join('')}<button class="kb" id="kReset"><span>初期設定に戻す</span></button></div>` +
        `<p class="note">ゲームパッド：左スティック 移動／右スティック 照準と射撃／A・LB ダッシュ／B 必殺技／X シェイカー／Y オート射撃／Start 一時停止。メニューは十字キーで選んで A で決定。</p>`,
      buttons: [{ label: 'もどる', cls: 'go', fn: back }, { label: 'フルスクリーン', fn: () => { const el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); } }, { label: '記録を消す', fn: () => ask('記録を消す', 'すべての記録（チップ・解放・実績・レシピ帳・中断データ）を消します。元に戻せません。', () => { Save.reset(); Audio.setVol(Save.data.settings.bgm, Save.data.settings.sfx); toast('記録を消した', 'はじめからどうぞ'); settings(back); }, () => settings(back), '消す') }, { label: 'チュートリアルをもう一度', fn: () => { Save.data.stats.tut = {}; Save.write(); toast('チュートリアル', '次のプレイでヒントがもう一度出る'); } }, { label: '記録の引っ越し', fn: () => transfer(() => settings(back)) }] });
    const upd = () => {
      st.bgm = $('sBgm').value / 100; st.sfx = $('sSfx').value / 100; st.shake = $('sShake').value / 100; st.nums = $('sNums').checked; st.auto = $('sAuto').checked; st.glyph = $('sGlyph').checked; st.flash = $('sFlash').checked; st.vib = $('sVib').checked;
      ['sBgm', 'sSfx', 'sShake'].forEach(id => $(id + 'V').textContent = $(id).value + '%');
      Audio.setVol(st.bgm, st.sfx); Save.write();
    };
    ['sBgm', 'sSfx', 'sShake', 'sNums', 'sAuto', 'sGlyph', 'sFlash', 'sVib'].forEach(id => $(id).oninput = upd);
    $('mBody').querySelectorAll('.kb[data-a]').forEach(btn => btn.onclick = () => {
      Audio.S.click(); capture = btn.dataset.a; btn.querySelector('b').textContent = 'キーを押す…'; btn.classList.add('wait');
    });
    $('kReset').onclick = () => { st.keys = { ...DEFAULT_KEYS }; Save.write(); settings(back); };
    $('sGlyph').onchange = () => { upd(); sig = ''; };
    $('sSfx').onchange = () => Audio.S.coin();
  }

  // small sprite of a bartender, drawn once per look and cached as an image
  const sprCache = {};
  function sprite(look) {
    const key = JSON.stringify(look); if (sprCache[key]) return sprCache[key];
    const c = document.createElement('canvas'); c.width = 80; c.height = 96; const x = c.getContext('2d');
    x.scale(2, 2); try { Draw.player(x, { x: 20, y: 30, aim: 0.5, moving: false, look }, 0.3); } catch (e) { /* ignore */ }
    return (sprCache[key] = c.toDataURL());
  }
  const lookFor = (c, oid) => { const d = Save.data, o = OUTFIT_BY_ID[oid === undefined ? d.outfit : oid]; return o && (oid !== undefined || (d.outfits || {})[o.id]) ? { ...c.look, ...o.look, cat: c.look.cat } : c.look; };
  const sprImg = look => `<img class="spr" alt="" src="${sprite(look)}">`;

  // ---------- regulars' card (meta shop) ----------
  function card(back) {
    const d = Save.data;
    const ch = CHARS.map(c => {
      const own = !!d.chars[c.id];
      const can = c.cost > 0 && d.tips >= c.cost;
      const btn = own ? '<div class="pr" style="color:#7dff6a">解放済み</div>' : c.cost < 0 ? `<div class="pr" style="color:#a79fc4">${esc(c.cond)}</div>` : `<div class="pr">チップ ${c.cost}</div>`;
      return `<button class="card${own ? ' sold owned' : ''}" data-c="${c.id}" ${!own && can ? '' : 'aria-disabled="true"'} style="border-color:${c.look.band}66"><div class="nm" style="color:${c.look.band}">${esc(c.name)}　<span class="rr">${esc(c.role)}</span></div><div class="ds">${esc(c.desc)}</div>${btn}</button>`;
    }).join('');
    const pk = PERKS.map(k => {
      const lv = d.perks[k.id] || 0, max = k.cost.length, price = k.cost[lv];
      const can = lv < max && d.tips >= price;
      return `<button class="card${lv >= max ? ' sold owned' : ''}" data-k="${k.id}" ${can ? '' : 'aria-disabled="true"'}><div class="nm">${esc(k.name)}　<span class="rr" style="color:#ffc83d">Lv ${lv}/${max}</span></div><div class="ds">${esc(k.desc)}</div><div class="pr">${lv >= max ? '最大' : `チップ ${price}`}</div></button>`;
    }).join('');
    const ow = d.outfits || {};
    const of = OUTFITS.map(o => {
      const own = !!ow[o.id], on = own && d.outfit === o.id, can = own || d.tips >= o.cost;
      const L = o.look, sw = [L.cape, L.hat, L.band].map(c => `<i style="display:inline-block;width:.9em;height:.9em;border-radius:50%;margin-right:.2em;vertical-align:-.1em;border:1px solid #fff4;background:${o.id === 'prism' && c === L.band ? 'linear-gradient(90deg,#f44,#fd4,#4f8,#4cf,#c4f)' : c}"></i>`).join('');
      return `<button class="card${on ? ' wear' : ''}" data-o="${o.id}" ${can ? '' : 'aria-disabled="true"'} style="border-color:${L.band}66">${sprImg(lookFor(CHAR_BY_ID[d.lastChar] || CHARS[0], o.id))}<div class="nm">${sw}${esc(o.name)}</div><div class="ds">${esc(o.desc)}</div><div class="pr"${own ? ' style="color:#7dff6a"' : ''}>${on ? '着用中（押すとぬぐ）' : own ? '押すと着る' : `チップ ${o.cost}`}</div></button>`;
    }).join('');
    modal({ title: '常連カード', note: `所持チップ ${d.tips}　―　1周ごとに、進んだ距離・撃破・ボス・難易度に応じてチップがもらえる。`, wide: true,
      body: `<div class="sec">バーテンダー</div><div class="cards">${ch}</div><div class="sec">特典（ずっと続く）</div><div class="cards">${pk}</div><div class="sec">衣装（見た目だけ・どのバーテンダーでも着られる）</div><div class="cards">${of}</div>`,
      buttons: [{ label: 'もどる', cls: 'go', fn: back }] });
    $('mBody').querySelectorAll('[data-c]').forEach(el => el.onclick = () => {
      const c = CHAR_BY_ID[el.dataset.c]; if (d.chars[c.id] || c.cost < 0 || d.tips < c.cost) { Audio.S.deny(); return; }
      d.tips -= c.cost; d.chars[c.id] = true; Save.write(); Audio.S.relic(); card(back); if (CHARS.every(x => d.chars[x.id])) Ach.give('allChars');
    });
    $('mBody').querySelectorAll('[data-k]').forEach(el => el.onclick = () => {
      const k = PERKS.find(x => x.id === el.dataset.k), lv = d.perks[k.id] || 0;
      if (lv >= k.cost.length || d.tips < k.cost[lv]) { Audio.S.deny(); return; }
      d.tips -= k.cost[lv]; d.perks[k.id] = lv + 1; Save.write(); Audio.S.buy(); card(back);
    });
    $('mBody').querySelectorAll('[data-o]').forEach(el => el.onclick = () => {
      const o = OUTFIT_BY_ID[el.dataset.o]; d.outfits = d.outfits || {};
      if (d.outfits[o.id]) { d.outfit = d.outfit === o.id ? '' : o.id; Save.write(); Audio.S.coin(); }
      else if (d.tips >= o.cost) { d.tips -= o.cost; d.outfits[o.id] = true; d.outfit = o.id; Save.write(); Audio.S.relic(); }
      else { Audio.S.deny(); return; }
      card(back); const b = $('mBody').querySelector(`[data-o="${o.id}"]`); if (b) b.focus();
    });
  }
  function chooseChar(done, back) {
    const d = Save.data;
    modal({ title: 'バーテンダーを選ぶ', note: 'まだのバーテンダーは、タイトルの「常連カード」でチップを使って解放できる。', wide: true,
      body: `<div class="cards">${CHARS.map(c => { const own = !!d.chars[c.id]; return `<button class="card" data-c="${c.id}" ${own ? '' : 'aria-disabled="true"'} style="border-color:${c.look.band}66;${own ? '' : 'opacity:.45'}">${sprImg(lookFor(c))}<div class="nm" style="color:${c.look.band}">${esc(c.name)}　<span class="rr">${esc(c.role)}</span></div><div class="ds">${esc(c.desc)}</div><div class="ds" style="color:#ffc83d">技：${esc(SKILLS[c.id].name)}　${esc(SKILLS[c.id].desc)}</div>${own ? '' : `<div class="pr">${c.cost < 0 ? esc(c.cond) : `チップ ${c.cost} で解放`}</div>`}</button>`; }).join('')}</div>`,
      buttons: [{ label: 'もどる', fn: back }] });
    $('mBody').querySelectorAll('[data-c]').forEach(el => el.onclick = () => { if (!d.chars[el.dataset.c]) { Audio.S.deny(); return; } done(el.dataset.c); });
    const last = $('mBody').querySelector(`[data-c="${d.lastChar || 'mina'}"]`); if (last) last.focus();
  }

  // ---------- title / book ----------
  function showTitle() {
    ['how', 'book', 'bar', 'modal'].forEach(id => $(id).classList.add('hide'));
    $('title').classList.remove('hide');
    const d = Save.data;
    const cb = Object.entries(d.clearsBy || {}).filter(([, n]) => n).map(([k, n]) => `${DIFFS[k].name} ${n}回`).join('・');
    const ck = d.ckpt;
    $('bCont').classList.toggle('hide', !ck);
    if (ck) { const c = CHAR_BY_ID[ck.charId]; $('bCont').textContent = `続きから（${c ? c.name : ''}・B${ck.floor + 1}F${ck.loop ? ` +${ck.loop}` : ''}）`; }
    const today = (d.daily || {})[todayKey()];
    const rb = d.rush && d.rush.best;
    $('bRush').disabled = !d.clears;
    $('bRush').textContent = !d.clears ? 'ボスラッシュ（1回クリアで解放）' : rb ? `ボスラッシュ（最速 ${Math.floor(rb / 60)}:${String(rb % 60).padStart(2, '0')}）` : 'ボスラッシュ ★NEW';
    $('bDaily').textContent = today ? `本日のスペシャル（${fmtFloor(today.fl, today.lp, today.won)}）` : '本日のスペシャル ★NEW';
    $('records').innerHTML = (Save.ok ? '' : '<span style="color:#ff6a3d">※ このページでは記録が保存されない。設定の「記録の引っ越し」で書き出せる。</span><br>') + `<b style="color:#ffc83d">チップ ${d.tips}</b>${d.heatMax ? `　<b style="color:#ff6a3d">ラストコール Lv${d.heatMax} 解放</b>` : ''}<br>` + (d.runs ? `${cb ? 'クリア：' + cb + '<br>' : ''}${d.best ? `最高到達 B${((d.best - 1) % 4) + 1}F${d.best > 4 ? ` +${Math.floor((d.best - 1) / 4)}` : ''}　/　` : ''}クリア ${d.clears}回　/　発見レシピ ${d.found.length}/${RECIPES.length}　/　挑戦 ${d.runs}回` : '最初の一杯をどうぞ。');
  }
  function compendium() {
    const S = Save.data.stats, rs = S.rel || {}, ek = S.ek || {}, bk = S.bossKilled || [], ss = S.sets || {};
    const nRel = RELICS.filter(r => rs[r.id]).length, nEn = Object.keys(ENEMIES).filter(k => ek[k]).length;
    const rel = RELICS.map(r => { const got = rs[r.id]; const c = RARITY[r.r].color; return `<div class="rel${got ? '' : ' un'}" style="border-color:${got ? c : '#ffffff22'}" title="${got ? esc(r.name + '：' + r.desc) : '？？？'}"><b style="color:${got ? c : '#555'}">${got ? r.ic : '?'}</b><span>${got ? esc(r.name) : '？？？'}</span>${got ? `<small>${esc(r.desc)}</small>` : `<small>${esc(RARITY[r.r].name)}</small>`}</div>`; }).join('');
    const en = Object.entries(ENEMIES).map(([k, d]) => { const n = ek[k] || 0; return `<div class="rec${n ? '' : ' un'}"><div class="nm" style="color:${n ? d.color : ''}">${n ? esc(d.name) : '？？？'}</div><div class="ds">${n ? esc(ENEMY_DESC[k] || '') : 'まだ倒していない'}</div><div class="ds" style="color:#a79fc4">撃破 ${n}</div></div>`; }).join('');
    const bs = Object.entries(BOSSES).map(([k, d]) => { const got = bk.includes(k); return `<div class="rec${got ? '' : ' un'}"><div class="nm" style="color:${got ? d.color : ''}">${got ? esc(d.name) : '？？？'}</div><div class="ds">${got ? esc(BOSS_DESC[k] || '') : 'まだ倒していない'}</div></div>`; }).join('');
    return `<div class="sec" style="grid-column:1/-1">レリック（${nRel} / ${RELICS.length} 入手）</div><div class="relGrid" style="grid-column:1/-1">${rel}</div>` +
      `<div class="sec" style="grid-column:1/-1">酒の精（${nEn} / ${Object.keys(ENEMIES).length}）</div>${en}` +
      `<div class="sec" style="grid-column:1/-1">ボス（${bk.length} / ${Object.keys(BOSSES).length}）</div>${bs}` +
      `<div class="sec" style="grid-column:1/-1">エリートの特性</div>` + Object.values(AFFIXES).map(a => `<div class="rec"><div class="nm" style="color:${a.color}">${esc(a.name)}${a.from ? `<span class="rr">　${a.from + 1}階から</span>` : ''}</div><div class="ds">${esc(a.desc)}</div></div>`).join('') +
      `<div class="sec" style="grid-column:1/-1">レリックのセット（${SETS.filter(s => ss[s.id]).length} / ${SETS.length} 完成）</div>` +
      SETS.map(s => { const got = ss[s.id]; return `<div class="rec${got ? '' : ' un'}"><div class="nm" style="color:${got ? '#ffc83d' : ''}">${got ? '◆ ' + esc(s.name) : '？？？'}</div><div class="ds">${got ? esc(s.need.map(id => RELIC_BY_ID[id].name).join(' ＋ ')) + '<br>' + esc(s.desc) : 'ヒント：「' + esc(RELIC_BY_ID[s.need[0]].name) + '」と相性のいいレリックがある'}</div></div>`; }).join('');
  }
  let bookBack = null;
  function showBook(back) {
    bookBack = back;
    $('book').classList.remove('hide');
    const f = Save.data.found;
    $('bookCount').textContent = `名作レシピ 発見 ${f.length} / ${RECIPES.length}　　見つけていないレシピにはヒントが表示される。違う属性が同じ敵に重なると化学反応が起きる。`;
    $('bookList').innerHTML = RECIPES.map(r => {
      const got = f.includes(r.id);
      const ing = got ? r.ing.map(dropHTML).join('') : r.ing.map((k, i) => i === 0 ? dropHTML(k) : '<i class="qdrop"></i>').join('');
      return `<div class="rec${got ? '' : ' un'}"><div class="nm">${got ? '★ ' + esc(r.name) : '？？？'}</div><div class="ing">${ing}</div><div class="ds">${got ? esc(r.desc) : 'ヒント：' + esc(r.hint)}</div></div>`;
    }).join('') + `<div class="sec" style="grid-column:1/-1">化学反応（${Save.data.reacts.length} / ${REACTIONS.length} 発見）</div>` +
    REACTIONS.map(r => {
      const got = Save.data.reacts.includes(r.id);
      const ing = r.ing.map(k => k === '*' ? '<i class="qdrop"></i>' : dropHTML(k)).join('<span>＋</span>');
      return `<div class="rec${got ? '' : ' un'}"><div class="nm" style="color:${got ? r.color : ''}">${got ? esc(r.name) : '？？？'}</div><div class="ing">${ing}</div><div class="ds">${esc(r.desc)}</div></div>`;
    }).join('') + compendium();
  }

  // ---------- bar ----------
  const barCv = $('barCv');
  let barOpen = false, lines = [], li = 0, typing = null, slots = [], onLeave = null, mood = '';
  function barLoop() {
    if (!barOpen) return;
    Draw.bartender(barCv, performance.now() / 1000, mood);
    requestAnimationFrame(barLoop);
  }
  function say(text) {
    clearInterval(typing);
    const el = $('dText'); el.textContent = ''; let i = 0;
    typing = setInterval(() => { el.textContent = text.slice(0, ++i); if (i % 2 === 0) Audio.S.click && i % 6 === 0 && Audio.S.click(); if (i >= text.length) { clearInterval(typing); typing = null; } }, 22);
  }
  $('dialog').onclick = () => {
    if (typing) { clearInterval(typing); typing = null; $('dText').textContent = lines[li]; return; }
    if (li < lines.length - 1) { li++; say(lines[li]); }
    else $('dNext').style.visibility = 'hidden';
  };
  let fieldMode = false;
  function openBar(key, leave, ending = false, field = false) {
    Game.mode = 'bar';
    fieldMode = field;
    $('book').classList.add('hide');
    $('bar').classList.toggle('field', field);
    if (!field) { UI.hud(false); bossBar(null); }
    slots = []; onLeave = leave; mood = ending ? 'smile' : '';
    $('bar').classList.remove('hide'); $('dNext').style.visibility = '';
    $('mixed').innerHTML = '';
    $('bNext').textContent = field ? '戦闘に戻る' : ending ? '乾杯する' : key === 'rush' ? 'ボスラッシュ開始' : key === 'rushmid' ? '次のボスへ' : (key === 'intro' || key === 'loop' ? 'ダンジョンへ降りる' : '次のフロアへ');
    renderMix();
    if (field) { Audio.S.click(); return; }
    lines = STORY[key].slice();
    if ((key === 'after1' || key === 'after2') && BOSS_LINES[Game.floorBoss]) lines[0] = BOSS_LINES[Game.floorBoss];
    const cl = CHAR_LINES[Game.charId];
    if (cl && key === 'intro') lines.push(cl.intro);
    if (cl && /^after/.test(key)) lines.splice(1, 0, cl.after);
    if (cl && cl.ending && key === 'ending') lines.splice(lines.length - 1, 0, cl.ending);
    li = 0; say(lines[0]);
    Audio.music(4);
    if (!barOpen) { barOpen = true; barLoop(); }
  }
  function renderMix() {
    const p = Game.p;
    const avail = k => p.ess[k] - slots.filter(s => s === k).length;
    $('essPick').innerHTML = ESS_IDS.map(k => `<button data-k="${k}" ${avail(k) > 0 && slots.length < 3 ? '' : 'disabled'} style="border-color:${ESS[k].color}55">${dropHTML(k)}<span style="color:${ESS[k].color}">${ESS[k].name}</span> ×${avail(k)}</button>`).join('');
    $('essPick').querySelectorAll('button').forEach(b => {
      b.onclick = () => { slots.push(b.dataset.k); Audio.S.ess(); renderMix(); };
      b.onmouseenter = () => { $('preview').innerHTML = `<span style="color:${ESS[b.dataset.k].color}">${ESS[b.dataset.k].name}（${ESS[b.dataset.k].full}）</span>：${esc(ESS[b.dataset.k].desc)}`; };
    });
    const sl = document.querySelectorAll('#slots .slot');
    sl.forEach((el, i) => { const k = slots[i]; el.className = 'slot' + (k ? ' f' : ''); el.style.borderColor = k ? ESS[k].color : ''; el.innerHTML = k ? `<span style="color:${ESS[k].color};font-size:22px">${ESS[k].name}</span>` : ''; el.onclick = () => { if (k) { slots.splice(i, 1); renderMix(); } }; });
    const total = ESS_IDS.reduce((a, k) => a + p.ess[k], 0);
    let pv = '';
    if (slots.length === 3) {
      const r = RECIPE_BY_KEY[recipeKey(slots)];
      const inc = ESS_IDS.filter(k => slots.includes(k)).map(k => `${ESS[k].name}+${slots.filter(s => s === k).length}`).join('　');
      if (r && Save.data.found.includes(r.id)) pv = `<span class="rc">★${esc(r.name)}</span>：${esc(r.desc)}<br>属性 ${inc}`;
      else if (r) pv = `<span class="rc">✦ 何かとんでもないものができそうな予感…</span><br>属性 ${inc}`;
      else pv = `ハウス・カクテル（名作ではない）<br>属性 ${inc}`;
    } else pv = total < 3 && slots.length === 0 ? '雫が3つ以上ないとシェイクできない。ダンジョンで集めよう。' : `あと ${3 - slots.length} 滴えらぶ。`;
    $('preview').innerHTML = pv;
    $('bShake').disabled = slots.length !== 3;
    $('bClear').disabled = slots.length === 0;
  }
  $('bClear').onclick = () => { slots = []; renderMix(); };
  $('bShake').onclick = () => {
    const p = Game.p; if (slots.length !== 3) return;
    const mix = slots.slice(); slots = [];
    $('bShake').disabled = true;
    const glass = $('slots'); glass.classList.remove('shaking'); void glass.offsetWidth; glass.classList.add('shaking');
    Audio.S.shake();
    setTimeout(() => {
      mix.forEach(k => { p.ess[k]--; p.el[k]++; });
      if (p.s.mixHeal && p.hp < p.s.maxHp) { p.hp = Math.min(p.s.maxHp, p.hp + p.s.mixHeal); Audio.S.heal(); }
      const r = RECIPE_BY_KEY[recipeKey(mix)];
      let row;
      if (r) {
        p.rec[r.id] = (p.rec[r.id] || 0) + 1;
        const isNew = !Save.data.found.includes(r.id);
        if (isNew) { Save.data.found.push(r.id); Save.write(); }
        Audio.S.recipe(); mood = 'smile'; setTimeout(() => (mood = ''), 2500);
        row = `<div class="mixRow"><b>${isNew ? 'NEW! ' : ''}★${esc(r.name)}</b>${p.rec[r.id] > 1 ? `（×${p.rec[r.id]} 効果が重なる）` : ''}<br>${esc(r.desc)}</div>`;
        if (!fieldMode) $('dText').textContent = isNew ? `…ほう、「${r.name}」か。いい舌をしてるじゃないか。` : `「${r.name}」をもう一杯。効き目は重なるよ。`;
      } else {
        Audio.S.relic();
        row = `<div class="mixRow">ハウス・カクテル　${mix.map(k => `<span style="color:${ESS[k].color}">${ESS[k].name}</span>`).join('・')}　→ 属性レベルが上がった</div>`;
      }
      p.mixes.push(mix);
      $('mixed').insertAdjacentHTML('afterbegin', row);
      renderMix();
    }, 550);
  };
  $('bNext').onclick = () => {
    barOpen = false; $('bar').classList.add('hide'); $('book').classList.add('hide');
    fieldMode = false;
    UI.hud(true); UI.relics(Game.p);
    const f = onLeave; onLeave = null; f && f();
  };
  $('bBook2').onclick = () => showBook('bar');
  $('bBook').onclick = () => showBook('title');
  $('bHow').onclick = () => $('how').classList.remove('hide');
  $('bHist').onclick = () => { Audio.S.click(); $('title').classList.add('hide'); history(() => { close(); showTitle(); }); };
  $('bAch').onclick = () => { $('title').classList.add('hide'); achList(() => { close(); showTitle(); }); };
  $('bCard').onclick = () => { $('title').classList.add('hide'); card(() => { close(); showTitle(); }); };
  $('bSet').onclick = () => { $('title').classList.add('hide'); settings(() => { close(); showTitle(); }); };
  document.querySelectorAll('.back').forEach(b => b.onclick = () => { b.closest('.ov').classList.add('hide'); });

  return { challenges, copyText, capturing: () => !!capture, ask, toast, hint, achList, history, dailyView, card, chooseChar, padFocus, padPress, padBack, settings, blocking, hud, hudTick, relics, bossBar, banner, fade, flashHurt, modal, close, relicChoice, shop, buildView, runSummary, showTitle, showBook, openBar };
})();
