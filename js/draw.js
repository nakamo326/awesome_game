// ---------- drawing helpers: glow sprites, backgrounds, characters ----------
const Draw = (() => {
  const glowCache = {};
  function glow(color, size = 64) {
    const key = color + size;
    if (glowCache[key]) return glowCache[key];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, color); gr.addColorStop(0.45, color + '66'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return (glowCache[key] = c);
  }
  function glowAt(ctx, color, x, y, r) {
    const s = glow(color);
    ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  }

  // floor background prerendered once per floor
  function makeBg(W, H, floor, wall) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const [base, tile, accent] = floor.tint;
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    // tiles
    const ts = 48;
    for (let y = wall; y < H - wall; y += ts) for (let x = wall; x < W - wall; x += ts) {
      const v = ((x / ts + y / ts) & 1) ? 1 : 0.75;
      g.globalAlpha = 0.35 * v + Math.random() * 0.08;
      g.fillStyle = tile; g.fillRect(x + 1, y + 1, ts - 2, ts - 2);
    }
    g.globalAlpha = 1;
    // scattered stains / cracks
    for (let i = 0; i < 40; i++) {
      g.globalAlpha = 0.06 + Math.random() * 0.06;
      g.fillStyle = Math.random() < 0.5 ? accent : '#000';
      g.beginPath(); g.ellipse(rand(wall, W - wall), rand(wall, H - wall), rand(8, 40), rand(5, 22), rand(0, 3), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // walls
    g.fillStyle = '#05030a'; g.fillRect(0, 0, W, wall); g.fillRect(0, H - wall, W, wall); g.fillRect(0, 0, wall, H); g.fillRect(W - wall, 0, wall, H);
    // bricks on wall
    g.strokeStyle = tile; g.lineWidth = 2; g.globalAlpha = 0.6;
    for (let y = 0; y < H; y += 16) for (let x = ((y / 16) & 1) * 16; x < W; x += 32) {
      if (x > wall && x < W - wall - 32 && y > wall && y < H - wall - 16) continue;
      g.strokeRect(x + 1, y + 1, 30, 14);
    }
    g.globalAlpha = 1;
    // neon trim
    g.strokeStyle = accent; g.lineWidth = 3; g.shadowColor = accent; g.shadowBlur = 18;
    g.strokeRect(wall - 2, wall - 2, W - wall * 2 + 4, H - wall * 2 + 4);
    g.shadowBlur = 0;
    // vignette
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
    vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000a');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    return c;
  }

  function eyes(ctx, x, y, dx, dy, sp, er = 3, angry = false) {
    for (const s of [-1, 1]) {
      const ex = x + s * sp, ey = y;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
      ctx.fillStyle = '#120818'; ctx.beginPath(); ctx.arc(ex + dx * er * 0.45, ey + dy * er * 0.45, er * 0.55, 0, 7); ctx.fill();
      if (angry) { ctx.strokeStyle = '#120818'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - er * s * -1.2, ey - er * 1.5); ctx.lineTo(ex + er * s * -0.2 * -1, ey - er * 0.8); ctx.stroke(); }
    }
  }

  function player(ctx, p, t) {
    const a = p.aim, bob = Math.sin(t * 10) * (p.moving ? 1.5 : 0.5);
    const x = p.x, y = p.y + bob;
    // shadow
    ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 12, 5, 0, 0, 7); ctx.fill();
    // cape
    const L = p.look || {};
    ctx.fillStyle = L.cape || '#3b1d6e';
    ctx.beginPath(); ctx.moveTo(x - 11, y + 12); ctx.quadraticCurveTo(x, y - 6, x + 11, y + 12); ctx.closePath(); ctx.fill();
    // body
    ctx.fillStyle = '#18122c'; ctx.beginPath(); ctx.ellipse(x, y + 5, 9, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = L.tie || '#ff3d9a'; ctx.fillRect(x - 2, y + 1, 4, 3); // bow tie
    if (L.shine && Math.sin(t * 3) > 0.92) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 6 + Math.sin(t * 7) * 4, y + 6, 2, 2); }
    // face
    ctx.fillStyle = L.cat ? '#15131c' : '#ffe3d1'; ctx.beginPath(); ctx.arc(x, y - 4, 7.5, 0, 7); ctx.fill();
    if (L.cat) { ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x - 5, y - 15); ctx.lineTo(x - 1, y - 10); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x + 5, y - 15); ctx.lineTo(x + 1, y - 10); ctx.fill(); }
    const dx = Math.cos(a), dy = Math.sin(a);
    ctx.fillStyle = L.cat ? '#ffe14a' : '#1b0f2a';
    ctx.beginPath(); ctx.arc(x - 2.8 + dx * 1.6, y - 4 + dy * 1.4, 1.5, 0, 7); ctx.arc(x + 2.8 + dx * 1.6, y - 4 + dy * 1.4, 1.5, 0, 7); ctx.fill();
    // hat
    if (!L.cat) {
    ctx.fillStyle = L.hat || '#241446';
    ctx.beginPath(); ctx.ellipse(x, y - 9, 12, 3.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 7, y - 10); ctx.lineTo(x + 3 - dx * 3, y - 27); ctx.lineTo(x + 7, y - 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = L.prism ? `hsl(${(t * 140) % 360},100%,65%)` : (L.band || '#38f0ff'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6.5, y - 12); ctx.lineTo(x + 6.5, y - 12); ctx.stroke();
    }
    // shaker in hand
    const hx = x + dx * 15, hy = y + 4 + dy * 12;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#cfd8ea'; ctx.fillRect(-3.5, -7, 7, 12); ctx.fillStyle = '#8f9bb5'; ctx.fillRect(-2.5, -11, 5, 4);
    ctx.restore();
    // hitbox core
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }

  function enemy(ctx, e, t, px, py) {
    const k = e.type, c = e.flash > 0 ? '#ffffff' : (e.frozen > 0 ? '#bdf3ff' : e.color);
    const dx = Math.cos(Math.atan2(py - e.y, px - e.x)), dy = Math.sin(Math.atan2(py - e.y, px - e.x));
    const r = e.r;
    ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.85, r * 0.9, r * 0.35, 0, 0, 7); ctx.fill();
    if (e.elite) { glowAt(ctx, '#ffcf3d', e.x, e.y, r * 2.4); }
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.fillStyle = c;
    const ph = e.seed + t;
    if (k === 'slime' || k === 'mini' || k === 'splitter') {
      const sq = 1 + Math.sin(ph * 8) * 0.08;
      ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * sq, r / sq, 0, Math.PI, 0); ctx.lineTo(r * sq, r * 0.5); ctx.quadraticCurveTo(0, r * 0.8, -r * sq, r * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff55'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.35, r * 0.25, r * 0.15, -0.5, 0, 7); ctx.fill();
      if (k === 'splitter') { ctx.fillStyle = '#0003'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(Math.cos(ph + i * 2) * r * 0.4, r * 0.2 + Math.sin(ph + i * 2) * r * 0.2, r * 0.18, 0, 7); ctx.fill(); } }
      eyes(ctx, 0, -r * 0.05, dx, dy, r * 0.32, Math.max(2.2, r * 0.2));
    } else if (k === 'bat') {
      const f = Math.sin(ph * 22) * 0.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 2.1, -r * (0.6 + f)); ctx.lineTo(-r * 1.3, r * 0.2); ctx.lineTo(-r * 0.6, -r * 0.1); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 2.1, -r * (0.6 + f)); ctx.lineTo(r * 1.3, r * 0.2); ctx.lineTo(r * 0.6, -r * 0.1); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.1, 2, 0, 7); ctx.arc(r * 0.35, -r * 0.1, 2, 0, 7); ctx.fill();
    } else if (k === 'spitter') {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a0d12'; ctx.beginPath(); ctx.ellipse(dx * r * 0.55, dy * r * 0.55 + 2, r * 0.35, r * (0.2 + (e.wind > 0 ? 0.25 : 0)), Math.atan2(dy, dx), 0, 7); ctx.fill();
      eyes(ctx, -dx * 2, -r * 0.35, dx, dy, r * 0.35, 3, true);
    } else if (k === 'charger') {
      const ang = e.state === 'dash' || e.state === 'wind' ? e.dashA : Math.atan2(dy, dx);
      ctx.rotate(ang + Math.PI / 2);
      if (e.state === 'wind') ctx.translate(Math.sin(t * 60) * 2, 0);
      ctx.beginPath(); ctx.roundRect(-r * 0.7, -r * 0.4, r * 1.4, r * 1.5, 5); ctx.fill();
      ctx.fillRect(-r * 0.3, -r * 1.1, r * 0.6, r * 0.8);
      ctx.fillStyle = '#2a0d12'; ctx.fillRect(-r * 0.35, -r * 1.25, r * 0.7, r * 0.25);
      ctx.fillStyle = '#fff6'; ctx.fillRect(-r * 0.5, 0, r * 1.0, r * 0.4);
      ctx.rotate(-(ang + Math.PI / 2)); eyes(ctx, 0, 0, dx, dy, r * 0.3, 2.6, true);
    } else if (k === 'turret') {
      const a = e.spin || 0;
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.05, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5a3a14'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -r * 0.45, r * 0.95, r * 0.2, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, r * 0.45, r * 0.95, r * 0.2, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#3a2410';
      for (let i = 0; i < 4; i++) { const aa = a + i * Math.PI / 2; ctx.beginPath(); ctx.arc(Math.cos(aa) * r * 0.7, Math.sin(aa) * r * 0.7, 3.5, 0, 7); ctx.fill(); }
    } else if (k === 'wizard') {
      ctx.beginPath(); ctx.moveTo(-r, r); ctx.lineTo(0, -r * 0.6); ctx.lineTo(r, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe3d1'; ctx.beginPath(); ctx.arc(0, -r * 0.35, r * 0.45, 0, 7); ctx.fill();
      ctx.fillStyle = '#5a1d6e'; ctx.beginPath(); ctx.moveTo(-r * 0.8, -r * 0.55); ctx.lineTo(dx * 4, -r * 2); ctx.lineTo(r * 0.8, -r * 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(dx * 4, -r * 2, 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#e03b6f'; ctx.beginPath(); ctx.arc(0, -r * 0.2, 2.2, 0, 7); ctx.fill(); // drunk nose
    } else if (k === 'bomber') {
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.1, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5a3a14'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.25, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#aaa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(5, -r - 8, 2, -r - 12); ctx.stroke();
      if (Math.floor(t * (e.state === 'arm' ? 20 : 6)) % 2) glowAt(ctx, '#ffae2b', 2, -r - 12, 10);
      eyes(ctx, 0, -2, dx, dy, r * 0.35, 2.6, true);
    } else if (k === 'rat') {
      const ang = Math.atan2(e.vy, e.vx); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 1.1, 0, r * 0.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8a0a0'; ctx.beginPath(); ctx.arc(r * 0.9, -r * 0.6, r * 0.35, 0, 7); ctx.arc(r * 0.9, r * 0.6, r * 0.35, 0, 7); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 1.2, 0); ctx.quadraticCurveTo(-r * 2, Math.sin(ph * 15) * r, -r * 2.6, 0); ctx.stroke();
      ctx.fillStyle = '#1a0808'; ctx.beginPath(); ctx.arc(r * 1.4, -r * 0.2, 1.6, 0, 7); ctx.arc(r * 1.4, r * 0.2, 1.6, 0, 7); ctx.fill();
    } else if (k === 'icicle') {
      ctx.translate(0, Math.sin(ph * 3) * 3);
      ctx.beginPath(); ctx.moveTo(0, r * 1.4); ctx.lineTo(-r * 0.8, -r * 0.4); ctx.lineTo(0, -r * 1.1); ctx.lineTo(r * 0.8, -r * 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff88'; ctx.beginPath(); ctx.moveTo(-r * 1.6, -r * 0.6 + Math.sin(ph * 18) * 3); ctx.lineTo(-r * 0.6, -r * 0.2); ctx.lineTo(-r * 0.8, r * 0.3); ctx.closePath(); ctx.moveTo(r * 1.6, -r * 0.6 + Math.sin(ph * 18) * 3); ctx.lineTo(r * 0.6, -r * 0.2); ctx.lineTo(r * 0.8, r * 0.3); ctx.closePath(); ctx.fill();
      eyes(ctx, 0, -r * 0.3, dx, dy, r * 0.28, 2.4);
    } else if (k === 'drone') {
      ctx.fillStyle = '#5a4a20'; ctx.fillRect(-r * 1.5, -r * 0.15, r * 3, r * 0.3);
      ctx.fillStyle = '#ffffff99'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 1.5, -r * 0.2, r * 0.7 * Math.abs(Math.sin(ph * 40)) + 1, r * 0.15, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(dx * r * 0.35, dy * r * 0.35, r * 0.3, 0, 7); ctx.fill();
    } else if (k === 'shade') {
      ctx.globalAlpha *= 0.9;
      ctx.beginPath(); ctx.moveTo(-r, r); ctx.quadraticCurveTo(-r * 1.1, -r * 0.6, 0, -r * 1.1); ctx.quadraticCurveTo(r * 1.1, -r * 0.6, r, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff3d9a'; ctx.fillRect(-3, -r * 0.2, 6, 3);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.3 + dx * 2, -r * 0.55, 2, 0, 7); ctx.arc(r * 0.3 + dx * 2, -r * 0.55, 2, 0, 7); ctx.fill();
    } else if (k === 'mole') {
      if (e.state === 'under') {
        ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.ellipse(0, r * 0.5, r * 1.1, r * 0.45, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#7a5228'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(Math.cos(ph * 5 + i * 2) * r * 0.6, r * 0.3, 2.5, 0, 7); ctx.fill(); }
      } else {
        const up = e.state === 'pop' ? 0.4 : 1;
        ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.ellipse(0, r * 0.6, r * 1.2, r * 0.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, r * 0.6 - r * up, r * 0.85, r * up + 1, 0, Math.PI, 0); ctx.fill();
        if (up > 0.5) {
          ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.ellipse(0, -r * 0.05, r * 0.35, r * 0.22, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#ff7aa0'; ctx.beginPath(); ctx.arc(0, -r * 0.12, 2.6, 0, 7); ctx.fill();
          ctx.fillStyle = '#d8c3a0'; ctx.fillRect(-r * 0.5, -r * 0.9, r, r * 0.25); // cork hat
          eyes(ctx, 0, -r * 0.45, dx, dy, r * 0.3, 2.2, true);
        }
      }
    } else if (k === 'shield') {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      eyes(ctx, 0, -r * 0.2, dx, dy, r * 0.3, 2.5, true);
      const f = e.face === undefined ? Math.atan2(dy, dx) : e.face;
      ctx.rotate(f);
      ctx.strokeStyle = e.frozen > 0 || e.stun > 0 ? '#ffffff55' : '#e8f0ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r + 7, -1.0, 1.0); ctx.stroke();
      ctx.strokeStyle = '#8fb4ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 7, -0.8, 0.8); ctx.stroke();
      ctx.lineCap = 'butt';
    } else if (k === 'healer') {
      ctx.translate(0, Math.sin(ph * 2.5) * 2);
      ctx.beginPath(); ctx.roundRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.6, 5); ctx.fill();
      ctx.fillRect(-r * 0.25, -r * 1.2, r * 0.5, r * 0.7);
      ctx.fillStyle = '#ffffffcc'; ctx.fillRect(-2, -r * 0.1, 4, r * 0.8); ctx.fillRect(-r * 0.35, r * 0.2, r * 0.7, 4);
      if (e.state === 'cast') glowAt(ctx, '#7dffb0', 0, 0, r * 2.2);
      eyes(ctx, 0, -r * 0.35, dx, dy, r * 0.28, 2.2);
    } else if (k === 'sniper') {
      const a = e.state === 'aim' && e.aimA !== undefined ? e.aimA : Math.atan2(dy, dx);
      ctx.beginPath(); ctx.roundRect(-r * 0.55, -r * 0.7, r * 1.1, r * 1.6, 4); ctx.fill();
      ctx.save(); ctx.rotate(a); ctx.fillStyle = '#3a1a1a'; ctx.fillRect(r * 0.2, -2.5, r * 1.6, 5); ctx.fillStyle = '#ff3355'; ctx.fillRect(r * 0.5, -5, 5, 3); ctx.restore();
      ctx.fillStyle = '#1a0808'; ctx.fillRect(-r * 0.55, -r * 0.35, r * 1.1, 4);
      ctx.fillStyle = e.state === 'aim' ? '#ffffff' : '#ff3355'; ctx.beginPath(); ctx.arc(dx * 3, -r * 0.33, 2.2, 0, 7); ctx.fill();
    } else if (k === 'ghost') {
      ctx.globalAlpha = 0.45 + Math.sin(ph * 3) * 0.25;
      ctx.beginPath(); ctx.moveTo(-r, -r * 0.8); ctx.quadraticCurveTo(0, r * 0.9, r, -r * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillRect(-1.5, -r * 0.1, 3, r * 0.9); ctx.fillRect(-r * 0.5, r * 0.75, r, 2.5);
      ctx.globalAlpha = 1; eyes(ctx, 0, -r * 0.4, dx, dy, r * 0.3, 2.4);
    } else {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    }
    ctx.restore();
    // status indicators
    if (e.burn > 0 && Math.random() < 0.3) Game.particle(e.x + rand(-r, r) * 0.6, e.y - r * 0.5, rand(-10, 10), rand(-60, -30), '#ff6a3d', 0.4, 3);
    if (e.poison > 0 && Math.random() < 0.15) Game.particle(e.x + rand(-r, r) * 0.6, e.y, rand(-8, 8), rand(-30, -10), '#7dff6a', 0.5, 2.5);
    if (e.hp < e.maxHp && !e.boss) {
      const w = Math.max(20, r * 2);
      ctx.fillStyle = '#000a'; ctx.fillRect(e.x - w / 2, e.y - r - 10, w, 4);
      ctx.fillStyle = e.elite ? '#ffcf3d' : '#ff4f7a'; ctx.fillRect(e.x - w / 2, e.y - r - 10, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  function boss(ctx, b, t, px, py) {
    const c = b.flash > 0 ? '#ffffff' : (b.frozen > 0 ? '#c9f5ff' : b.color);
    const ang = Math.atan2(py - b.y, px - b.x), dx = Math.cos(ang), dy = Math.sin(ang);
    const r = b.r;
    glowAt(ctx, b.color, b.x, b.y, r * 3);
    ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(b.x, b.y + r * 0.9, r, r * 0.35, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(b.x, b.y - (b.hop || 0));
    ctx.fillStyle = c;
    if (b.kind === 'grog') {
      const sq = 1 + Math.sin(t * 5) * 0.07 + (b.squash || 0);
      ctx.beginPath(); ctx.ellipse(0, 0, r * sq, r / sq, 0, Math.PI, 0); ctx.lineTo(r * sq, r * 0.55); ctx.quadraticCurveTo(0, r * 0.95, -r * sq, r * 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff44'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.4, r * 0.25, r * 0.13, -0.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffcf3d'; ctx.beginPath(); // crown
      ctx.moveTo(-r * 0.45, -r * 0.85); ctx.lineTo(-r * 0.45, -r * 1.3); ctx.lineTo(-r * 0.22, -r * 1.05); ctx.lineTo(0, -r * 1.4); ctx.lineTo(r * 0.22, -r * 1.05); ctx.lineTo(r * 0.45, -r * 1.3); ctx.lineTo(r * 0.45, -r * 0.85); ctx.closePath(); ctx.fill();
      eyes(ctx, 0, -r * 0.1, dx, dy, r * 0.32, r * 0.17, true);
      ctx.fillStyle = '#e03b6f'; ctx.beginPath(); ctx.ellipse(-r * 0.6, r * 0.15, r * 0.12, r * 0.07, 0, 0, 7); ctx.ellipse(r * 0.6, r * 0.15, r * 0.12, r * 0.07, 0, 0, 7); ctx.fill();
    } else if (b.kind === 'verglas') {
      ctx.beginPath(); ctx.moveTo(-r * 0.9, r); ctx.lineTo(-r * 0.4, -r * 0.4); ctx.lineTo(r * 0.4, -r * 0.4); ctx.lineTo(r * 0.9, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1b2a44'; ctx.fillRect(-r * 0.15, -r * 0.4, r * 0.3, r * 1.2);
      ctx.fillStyle = '#e7f6ff'; ctx.beginPath(); ctx.arc(0, -r * 0.75, r * 0.42, 0, 7); ctx.fill();
      ctx.fillStyle = c; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.35, -r * 0.75 + Math.sin(a) * r * 0.35); ctx.lineTo(Math.cos(a) * r * 0.95, -r * 0.75 + Math.sin(a) * r * 0.95); ctx.lineTo(Math.cos(a + 0.15) * r * 0.4, -r * 0.75 + Math.sin(a + 0.15) * r * 0.4); ctx.fill(); }
      eyes(ctx, 0, -r * 0.75, dx, dy, r * 0.17, r * 0.1);
      // wine glass
      ctx.save(); ctx.translate(r * 0.9, -r * 0.1); ctx.strokeStyle = '#e7f6ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(0, 4, 6, -10); ctx.moveTo(0, -2); ctx.lineTo(0, 10); ctx.moveTo(-5, 10); ctx.lineTo(5, 10); ctx.stroke(); ctx.restore();
    } else if (b.kind === 'alembic') {
      ctx.fillStyle = '#6b4a1e'; ctx.fillRect(-r, r * 0.2, r * 2, r * 0.8);
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.8, 0, 7); ctx.fill();
      ctx.fillStyle = '#a2671f'; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.55, 0, 7); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.quadraticCurveTo(r * 0.6, -r * 1.6, r * 1.3, -r * 0.6); ctx.stroke();
      const s = b.spin || 0; ctx.strokeStyle = '#fff8'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const a = s + i * 2.09; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, -r * 0.1 + Math.sin(a) * r * 0.2); ctx.lineTo(Math.cos(a) * r * 0.5, -r * 0.1 + Math.sin(a) * r * 0.5); ctx.stroke(); }
      ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(dx * r * 0.25, -r * 0.1 + dy * r * 0.25, r * 0.16, 0, 7); ctx.fill();
      if (Math.floor(t * 8) % 2) glowAt(ctx, '#ffe14a', r * 1.3, -r * 0.6, 16);
    } else if (b.kind === 'cork') {
      ctx.rotate(Math.sin(t * 3) * 0.08);
      ctx.beginPath(); ctx.moveTo(-r * 0.75, -r); ctx.lineTo(r * 0.75, -r); ctx.lineTo(r * 0.95, r); ctx.lineTo(-r * 0.95, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#00000022'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(Math.sin(i * 7.1) * r * 0.6, Math.cos(i * 3.3) * r * 0.8, 3, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7a1d2e'; ctx.fillRect(-r * 0.95, -r * 1.25, r * 1.9, r * 0.3); ctx.fillStyle = '#ffcf3d'; ctx.fillRect(-r * 0.2, -r * 1.55, r * 0.4, r * 0.35);
      eyes(ctx, 0, -r * 0.3, dx, dy, r * 0.32, r * 0.17, true);
      ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.25); ctx.quadraticCurveTo(0, r * 0.05, r * 0.4, r * 0.25); ctx.stroke();
    } else if (b.kind === 'mistral') {
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.05, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#4a7a99'; ctx.lineWidth = 4; for (const yy of [-0.5, 0.5]) { ctx.beginPath(); ctx.ellipse(0, r * yy, r * 0.97, r * 0.22, 0, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#e7f6ff'; for (let i = 0; i < 7; i++) { const x0 = -r * 0.9 + i * r * 0.3; ctx.beginPath(); ctx.moveTo(x0, r * 0.95); ctx.lineTo(x0 + r * 0.15, r * (1.3 + (i % 2) * 0.25)); ctx.lineTo(x0 + r * 0.3, r * 0.95); ctx.fill(); }
      ctx.fillStyle = '#0d2233'; ctx.beginPath(); ctx.ellipse(0, -r * 0.05, r * 0.55, r * 0.35, 0, 0, 7); ctx.fill();
      eyes(ctx, 0, -r * 0.1, dx, dy, r * 0.25, r * 0.13, true);
      if (Math.random() < 0.3) Game.particle(b.x + rand(-r, r), b.y - r, rand(-10, 10), rand(-40, -15), '#e7f6ff', 0.8, 3);
    } else if (b.kind === 'voltec') {
      ctx.fillStyle = '#1a1626'; ctx.beginPath(); ctx.moveTo(-r * 0.9, r); ctx.lineTo(-r * 0.5, -r * 0.3); ctx.lineTo(r * 0.5, -r * 0.3); ctx.lineTo(r * 0.9, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.3); ctx.lineTo(0, r * 0.3); ctx.lineTo(r * 0.2, -r * 0.3); ctx.fill();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -r * 0.7, r * 0.45, 0, 7); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(t * 9 + i) * 0.1; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.45, -r * 0.7 + Math.sin(a) * r * 0.45); ctx.lineTo(Math.cos(a) * r * 0.85, -r * 0.7 + Math.sin(a) * r * 0.85); ctx.stroke(); }
      eyes(ctx, 0, -r * 0.7, dx, dy, r * 0.17, r * 0.1, true);
      const ba = Math.sin(t * 4) * 0.9 - 0.6; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 0.6 + Math.cos(ba) * r * 1.1, Math.sin(ba) * r * 1.1); ctx.stroke();
      if (Math.floor(t * 10) % 2) glowAt(ctx, '#fff36a', r * 0.6 + Math.cos(ba) * r * 1.1, Math.sin(ba) * r * 1.1, 14);
    } else if (b.kind === 'ratking') {
      ctx.beginPath(); ctx.ellipse(0, r * 0.15, r * 1.05, r * 0.85, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-r * 0.75, -r * 0.6, r * 0.38, 0, 7); ctx.arc(r * 0.75, -r * 0.6, r * 0.38, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8a0a0'; ctx.beginPath(); ctx.arc(-r * 0.75, -r * 0.6, r * 0.22, 0, 7); ctx.arc(r * 0.75, -r * 0.6, r * 0.22, 0, 7); ctx.fill();
      ctx.fillStyle = '#f0d8b8'; ctx.beginPath(); ctx.ellipse(0, r * 0.25, r * 0.45, r * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff7aa0'; ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.1, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5; for (const s of [-1, 1]) for (const k of [-0.1, 0.05]) { ctx.beginPath(); ctx.moveTo(s * r * 0.15, r * (0.2 + k)); ctx.lineTo(s * r * 0.7, r * (0.1 + k * 2)); ctx.stroke(); }
      eyes(ctx, 0, -r * 0.2, dx, dy, r * 0.3, r * 0.14, true);
      ctx.fillStyle = '#ffcf3d'; ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.7); ctx.lineTo(-r * 0.4, -r * 1.05); ctx.lineTo(-r * 0.2, -r * 0.85); ctx.lineTo(0, -r * 1.15); ctx.lineTo(r * 0.2, -r * 0.85); ctx.lineTo(r * 0.4, -r * 1.05); ctx.lineTo(r * 0.4, -r * 0.7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(r * 0.9, r * 0.5); ctx.quadraticCurveTo(r * 1.6, r * 0.6 + Math.sin(t * 6) * 10, r * 1.5, -r * 0.2); ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-r * 1.4, r * 0.7); ctx.lineTo(-r * 0.9, r * 0.45); ctx.lineTo(-r * 0.9, r * 0.85); ctx.closePath(); ctx.fill();
    } else if (b.kind === 'rose') {
      ctx.beginPath(); ctx.moveTo(-r * 0.25, -r * 1.2); ctx.lineTo(r * 0.25, -r * 1.2); ctx.lineTo(r * 0.25, -r * 0.5); ctx.quadraticCurveTo(r * 1.1, -r * 0.1, r * 0.9, r * 0.7); ctx.quadraticCurveTo(0, r * 1.15, -r * 0.9, r * 0.7); ctx.quadraticCurveTo(-r * 1.1, -r * 0.1, -r * 0.25, -r * 0.5); ctx.closePath();
      ctx.globalAlpha *= 0.55; ctx.fillStyle = '#ffe0ec'; ctx.fill(); ctx.globalAlpha /= 0.55;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-r * 0.95, r * 0.35 + Math.sin(t * 3) * 3); ctx.quadraticCurveTo(0, r * 0.2 - Math.sin(t * 3) * 3, r * 0.95, r * 0.35 + Math.sin(t * 3) * 3); ctx.quadraticCurveTo(r * 0.9, r * 0.75, 0, r * 1.05); ctx.quadraticCurveTo(-r * 0.9, r * 0.75, -r * 0.95, r * 0.35); ctx.fill();
      ctx.fillStyle = '#7a1d3e'; ctx.beginPath(); ctx.arc(0, -r * 1.3, r * 0.3, 0, 7); ctx.fill();
      eyes(ctx, 0, r * 0.15, dx, dy, r * 0.25, r * 0.12);
      ctx.fillStyle = '#ff4f7a'; for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.5 - r * 0.2, 5, 3, a, 0, 7); ctx.fill(); }
    } else if (b.kind === 'jukebox') {
      ctx.beginPath(); ctx.moveTo(-r, r); ctx.lineTo(-r, -r * 0.3); ctx.arc(0, -r * 0.3, r, Math.PI, 0); ctx.lineTo(r, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1a1226'; ctx.beginPath(); ctx.moveTo(-r * 0.75, r * 0.2); ctx.lineTo(-r * 0.75, -r * 0.3); ctx.arc(0, -r * 0.3, r * 0.75, Math.PI, 0); ctx.lineTo(r * 0.75, r * 0.2); ctx.closePath(); ctx.fill();
      const cols = ['#ff6a3d', '#ffe14a', '#38f0ff', '#ff4fa6', '#7dff6a'];
      for (let i = 0; i < 5; i++) { ctx.fillStyle = cols[(i + Math.floor(t * 6)) % 5]; ctx.fillRect(-r * 0.6 + i * r * 0.26, -r * 0.55 - Math.abs(Math.sin(t * 8 + i)) * r * 0.35, r * 0.18, r * 0.12 + Math.abs(Math.sin(t * 8 + i)) * r * 0.35); }
      ctx.fillStyle = '#2a1a3a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.5, r * 0.6, r * 0.28, 0, 7); ctx.fill(); }
      ctx.strokeStyle = c; ctx.lineWidth = 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.5, r * 0.6, r * (0.12 + Math.abs(Math.sin(t * 10)) * 0.1), 0, 7); ctx.stroke(); }
      eyes(ctx, 0, r * 0.05, dx, dy, r * 0.22, r * 0.1, true);
    } else if (b.kind === 'owner') {
      // the owner: tall top hat with a colour-cycling neon band, tuxedo, cane
      const hue = ['#ff6a3d', '#6fd8ff', '#ffe14a', '#7dff6a', '#c070ff'][Math.floor(t * 3) % 5];
      ctx.fillStyle = '#0c0a12'; ctx.beginPath(); ctx.moveTo(-r * 0.95, r); ctx.lineTo(-r * 0.55, -r * 0.2); ctx.lineTo(r * 0.55, -r * 0.2); ctx.lineTo(r * 0.95, r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.moveTo(-r * 0.22, -r * 0.2); ctx.lineTo(0, r * 0.55); ctx.lineTo(r * 0.22, -r * 0.2); ctx.fill();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.12); ctx.lineTo(0, -r * 0.02); ctx.lineTo(r * 0.2, -r * 0.12); ctx.lineTo(r * 0.2, r * 0.08); ctx.lineTo(0, -r * 0.02); ctx.lineTo(-r * 0.2, r * 0.08); ctx.fill();
      ctx.fillStyle = '#1b1626'; ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.42, 0, 7); ctx.fill();
      eyes(ctx, 0, -r * 0.55, dx, dy, r * 0.16, r * 0.09, true);
      ctx.fillStyle = '#0c0a12'; ctx.fillRect(-r * 0.75, -r * 0.95, r * 1.5, r * 0.14); ctx.fillRect(-r * 0.45, -r * 1.75, r * 0.9, r * 0.82);
      ctx.fillStyle = hue; ctx.fillRect(-r * 0.45, -r * 1.12, r * 0.9, r * 0.13); glowAt(ctx, hue, 0, -r * 1.05, r * 0.9);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 0.75, -r * 0.1); ctx.lineTo(r * 1.05, r * 1.0); ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(r * 0.75, -r * 0.12, r * 0.12, 0, 7); ctx.fill();
    } else {
      // last order: a living neon bottle with halo rings
      const s = b.spin || 0;
      ctx.strokeStyle = b.phase === 3 ? '#ff2a55' : '#38f0ff'; ctx.lineWidth = 3;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(0, 0, r * (1.5 + i * 0.4), r * (0.5 + i * 0.15), s * (i ? -1 : 1), 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#1a0b26'; ctx.beginPath(); ctx.roundRect(-r * 0.55, -r * 0.4, r * 1.1, r * 1.4, 10); ctx.fill();
      ctx.fillRect(-r * 0.22, -r * 1.05, r * 0.44, r * 0.7);
      ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.roundRect(-r * 0.45, -r * 0.1 + Math.sin(t * 3) * 3, r * 0.9, r * 1.0, 8); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffcf3d'; ctx.fillRect(-r * 0.45, r * 0.1, r * 0.9, r * 0.3);
      ctx.fillStyle = '#1a0b26'; ctx.font = `bold ${Math.round(r * 0.22)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('L.O.', 0, r * 0.33);
      eyes(ctx, 0, -r * 0.6, dx, dy, r * 0.13, r * 0.09, true);
    }
    ctx.restore();
  }

  // bartender portrait for the bar scene
  function bartender(cv, t, mood) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.fillStyle = '#12081e'; g.fillRect(0, 0, W, H);
    // shelves with bottles
    const cols = ['#ff6a3d', '#6fd8ff', '#ffe14a', '#7dff6a', '#c070ff', '#ff3d9a'];
    for (let row = 0; row < 2; row++) {
      g.fillStyle = '#2c1a12'; g.fillRect(0, 70 + row * 70, W, 6);
      for (let i = 0; i < 9; i++) {
        const x = 18 + i * 38 + (row ? 14 : 0), y = 70 + row * 70, c = cols[(i + row * 3) % cols.length];
        g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 2 + i + row); g.drawImage(glow(c), x - 18, y - 44, 36, 36); g.globalAlpha = 1;
        g.fillStyle = c + 'cc'; g.fillRect(x - 6, y - 30, 12, 30); g.fillRect(x - 2.5, y - 40, 5, 10);
      }
    }
    // neon sign
    g.save(); g.font = '20px DotGothic16, monospace'; g.textAlign = 'center';
    g.shadowColor = '#ff3d9a'; g.shadowBlur = 14; g.fillStyle = (Math.sin(t * 7) > -0.95) ? '#ffd6ea' : '#55223a';
    g.fillText('NEON SHAKER', W / 2, 30); g.restore();
    // cat bartender
    const cx = W / 2, cy = 215 + Math.sin(t * 2) * 2;
    g.fillStyle = '#0a0a10';
    g.beginPath(); g.ellipse(cx, cy + 40, 62, 50, 0, Math.PI, 0); g.fill(); // shoulders
    g.fillStyle = '#f5f0ff'; g.beginPath(); g.moveTo(cx - 16, cy + 1); g.lineTo(cx, cy + 34); g.lineTo(cx + 16, cy + 1); g.fill(); // shirt
    g.fillStyle = '#ff3d9a'; g.beginPath(); g.moveTo(cx, cy + 8); g.lineTo(cx - 13, cy + 1); g.lineTo(cx - 13, cy + 15); g.closePath(); g.moveTo(cx, cy + 8); g.lineTo(cx + 13, cy + 1); g.lineTo(cx + 13, cy + 15); g.closePath(); g.fill();
    g.fillStyle = '#0a0a10'; g.beginPath(); g.arc(cx, cy - 30, 36, 0, 7); g.fill(); // head
    g.beginPath(); g.moveTo(cx - 32, cy - 44); g.lineTo(cx - 28, cy - 84); g.lineTo(cx - 6, cy - 62); g.fill();
    g.beginPath(); g.moveTo(cx + 32, cy - 44); g.lineTo(cx + 28, cy - 84); g.lineTo(cx + 6, cy - 62); g.fill();
    const blink = (t % 4) < 0.12;
    g.fillStyle = '#ffe14a';
    if (blink || mood === 'smile') { g.strokeStyle = '#ffe14a'; g.lineWidth = 3; g.beginPath(); g.arc(cx - 13, cy - 30, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(cx + 13, cy - 30, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else { g.beginPath(); g.ellipse(cx - 13, cy - 31, 7, 8, 0, 0, 7); g.ellipse(cx + 13, cy - 31, 7, 8, 0, 0, 7); g.fill(); g.fillStyle = '#0a0a10'; g.fillRect(cx - 14.5, cy - 38, 3, 14); g.fillRect(cx + 11.5, cy - 38, 3, 14); }
    g.fillStyle = '#ff9acb'; g.beginPath(); g.moveTo(cx - 3, cy - 18); g.lineTo(cx + 3, cy - 18); g.lineTo(cx, cy - 15); g.fill();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1.2; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx + s * 18, cy - 16 + i * 4); g.lineTo(cx + s * 40, cy - 20 + i * 6); g.stroke(); }
    // counter
    g.fillStyle = '#3a1f12'; g.fillRect(0, H - 40, W, 40); g.fillStyle = '#ff3d9a'; g.globalAlpha = 0.6; g.fillRect(0, H - 41, W, 2); g.globalAlpha = 1;
    // glass on counter
    g.strokeStyle = '#e7f6ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 70, H - 68); g.lineTo(W - 50, H - 50); g.lineTo(W - 30, H - 68); g.moveTo(W - 50, H - 50); g.lineTo(W - 50, H - 42); g.stroke();
    g.fillStyle = '#ff3d9aaa'; g.beginPath(); g.moveTo(W - 66, H - 65); g.lineTo(W - 50, H - 52); g.lineTo(W - 34, H - 65); g.fill();
  }

  return { glow, glowAt, makeBg, player, enemy, boss, bartender };
})();
