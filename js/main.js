// ---------- boot ----------
{
  const $ = id => document.getElementById(id);
  UI.showTitle();
  $('bStart').onclick = () => {
    Audio.init(); Audio.S.click();
    $('title').classList.add('hide');
    Game.newRun();
  };
  // start the bar music on the first interaction anywhere on the title
  window.addEventListener('pointerdown', () => { if (Game.mode === 'title') { Audio.init(); Audio.music(4); } }, { once: true });
}
