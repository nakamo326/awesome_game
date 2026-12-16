// ---------- boot ----------
{
  const $ = id => document.getElementById(id);
  UI.showTitle();
  Audio.setVol(Save.data.settings.bgm, Save.data.settings.sfx);
  $('bStart').onclick = () => {
    Audio.init(); Audio.S.click();
    $('title').classList.add('hide');
    UI.modal({
      title: '強さを選ぶ', note: 'あとから変えるには、タイトルに戻って始め直す。',
      body: `<div class="diffs">${Object.values(DIFFS).map(d => `<button class="card" data-d="${d.id}"><div><div class="nm">${esc(d.name)}　<span class="rr" style="color:${d.id === 'rock' ? '#ffc83d' : '#a79fc4'}">${esc(d.sub)}</span></div><div class="ds">${esc(d.desc)}</div></div></button>`).join('')}</div>`,
      buttons: [{ label: 'もどる', fn: () => { UI.close(); UI.showTitle(); } }],
    });
    document.querySelectorAll('.diffs .card').forEach(el => el.onclick = () => {
      const dd = el.dataset.d;
      UI.chooseChar(c => { Save.data.lastChar = c; Save.data.lastDiff = dd; Save.write(); UI.close(); Game.newRun(dd, c); }, () => $('bStart').onclick());
    });
    const rock = document.querySelector('.diffs .card[data-d=rock]'); if (rock) rock.focus();
  };
  window.addEventListener('pointerdown', () => { if (Game.mode === 'title') { Audio.init(); Audio.music(4); } }, { once: true });
}
