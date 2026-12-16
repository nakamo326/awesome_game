// ---------- boot ----------
{
  const $ = id => document.getElementById(id);
  UI.showTitle();
  Audio.setVol(Save.data.settings.bgm, Save.data.settings.sfx);
  let heat = Math.min(Save.data.lastHeat || 0, Save.data.heatMax || 0);
  const showHeat = () => {
    $('hLv').textContent = heat ? `ラストコール Lv${heat}` : 'ラストコールなし';
    $('hList').innerHTML = heat ? HEAT.slice(0, heat).map((h, i) => `<b>${i + 1}.${esc(h.name)}</b> ${esc(h.desc)}`).join('　') + `<br><span style="color:#ffc83d">チップ +${heat * 15}%</span>` : '縛りを足すほど、もらえるチップが増える。';
  };
  const ckAsk = (go) => { if (!Save.data.ckpt) return go(); $('title').classList.add('hide'); UI.ask('中断中の挑戦があります', '新しく始めると、その続きは消えます。よろしいですか？', () => { UI.close(); go(); }, () => { UI.close(); UI.showTitle(); }, '新しく始める'); };
  $('bStart').onclick = () => ckAsk(openDiff);
  function openDiff() {
    Audio.init(); Audio.S.click();
    const hm = Save.data.heatMax || 0;
    $('title').classList.add('hide');
    UI.modal({
      title: '強さを選ぶ', note: 'あとから変えるには、タイトルに戻って始め直す。',
      body: `<div class="diffs">${Object.values(DIFFS).map(d => `<button class="card" data-d="${d.id}"><div><div class="nm">${esc(d.name)}　<span class="rr" style="color:${d.id === 'rock' ? '#ffc83d' : '#a79fc4'}">${esc(d.sub)}</span></div><div class="ds">${esc(d.desc)}</div></div></button>`).join('')}</div>` +
        (hm ? `<div class="heat"><button id="hDown">－</button><span class="lv" id="hLv"></span><button id="hUp">＋</button></div><div class="heatList" id="hList"></div>` : `<p class="note" style="text-align:center">一度クリアすると「ラストコール」（自分で足す縛り）と「チャレンジ」が解放される。</p>`),
      buttons: [{ label: 'もどる', fn: () => { UI.close(); UI.showTitle(); } }, ...(Save.data.clears ? [{ label: 'チャレンジに挑む', fn: openChal }] : [])],
    });
    document.querySelectorAll('.diffs .card').forEach(el => el.onclick = () => {
      const dd = el.dataset.d;
      UI.chooseChar(c => { Save.data.lastChar = c; Save.data.lastDiff = dd; Save.data.lastHeat = heat; Save.write(); UI.close(); Game.newRun(dd, c, { heat }); }, openDiff);
    });
    if (hm) {
      showHeat();
      $('hDown').onclick = () => { heat = Math.max(0, heat - 1); Audio.S.click(); showHeat(); };
      $('hUp').onclick = () => { heat = Math.min(hm, heat + 1); Audio.S.click(); showHeat(); };
    }
    const rock = document.querySelector('.diffs .card[data-d=rock]'); if (rock) rock.focus();
  }
  function openChal() {
    Audio.S.click();
    UI.challenges(id => UI.chooseChar(c => { Save.data.lastChar = c; Save.write(); UI.close(); Game.newRun('rock', c, { chal: id }); }, openChal), openDiff);
  }
  $('bCont').onclick = () => { Audio.init(); Audio.S.click(); $('title').classList.add('hide'); Game.resume(); };
  $('bDaily').onclick = () => ckAsk(openDaily);
  function openDaily() {
    Audio.init(); Audio.S.click();
    $('title').classList.add('hide');
    UI.dailyView(sp => { UI.close(); Game.newRun('rock', sp.char, { daily: sp }); }, () => { UI.close(); UI.showTitle(); });
  }
  $('bRush').onclick = () => {
    Audio.init(); Audio.S.click();
    $('title').classList.add('hide');
    UI.chooseChar(c => { Save.data.lastChar = c; Save.write(); UI.close(); Game.newRun('rock', c, { rush: true }); }, () => { UI.close(); UI.showTitle(); });
  };
  window.addEventListener('pointerdown', () => { if (Game.mode === 'title') { Audio.init(); Audio.music(4); } }, { once: true });
}
