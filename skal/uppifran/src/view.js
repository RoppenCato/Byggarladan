/* View: how the game looks. Everything is drawn in code from the game's state; it changes nothing in it.
   View.draw(ctx, view, field, state, screen, info): view is the whole window in units, field the box the room is seen through,
   screen is 'start' | 'play' | 'paused' | 'over', info = { best, newBest, time, overT, cam, bump, sparks }.
   View.camera(state, field) is the room's point at the field's top left corner: it follows the hero and stops at the room's edges.
   View.buttons(view) gives the boxes a press can land on (the same boxes the drawing uses, so they never drift apart).
   The room is drawn in its own units (a tile is RULES.tile across), moved by the camera; info.sparks(ctx) is drawn in the room too. */
var View = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Draw = need('Draw', '../grund/draw.js');
  var C = RULES.color, T = RULES.text, TILE = RULES.tile;
  function buttons(view) {
    return {
      pause: { x: view.w / 2 - 30, y: 0, w: 60, h: 60 },
      again: { x: view.w / 2 - 105, y: (view.h + RULES.hud.h) / 2 + 62, w: 210, h: 60 }   /* in the result's panel, which sits in the middle of what is under the bar */
    };
  }
  function camera(s, f) {
    var w = s.room.cols * TILE, h = s.room.rows * TILE;                           /* a room smaller than the field sits in its middle */
    return { x: w <= f.w ? (w - f.w) / 2 : Math.max(0, Math.min(w - f.w, s.hero.x - f.w / 2)), y: h <= f.h ? (h - f.h) / 2 : Math.max(0, Math.min(h - f.h, s.hero.y - f.h / 2)) };
  }
  function solid(room, c, r) { return c < 0 || r < 0 || c >= room.cols || r >= room.rows || room.tiles[r * room.cols + c] === 1; }
  function oval(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }

  function ground(ctx, room, c0, c1, r0, r1) {
    var c, r;
    ctx.fillStyle = C.floor[0]; ctx.fillRect(c0 * TILE, r0 * TILE, (c1 - c0 + 1) * TILE, (r1 - r0 + 1) * TILE);
    ctx.fillStyle = C.floor[1];
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) if ((c + r) % 2) ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
    ctx.strokeStyle = C.tuft; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {                       /* a tuft of grass on some tiles, the same every frame */
      if ((c * 7 + r * 13) % 5 || solid(room, c, r)) continue;
      var x = c * TILE + 9 + (c * 31 + r * 17) % 20, y = r * TILE + 14 + (c * 13 + r * 29) % 18;
      line(ctx, x, y, x - 3, y - 6); line(ctx, x + 4, y, x + 4, y - 7); line(ctx, x + 8, y, x + 11, y - 6);
    }
  }
  function tracks(ctx, s) {                                                       /* the line a patroller keeps to, so the player can see where it will go */
    ctx.strokeStyle = C.track; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([2, 12]);
    for (var i = 0; i < s.foes.length; i++) { var f = s.foes[i]; if (f.kind === 'patrol') line(ctx, f.ax, f.ay, f.bx, f.by); }
    ctx.setLineDash([]);
  }
  function walls(ctx, s, c0, c1, r0, r1) {
    var room = s.room, c, r, x, y, isDoor;
    ctx.fillStyle = C.wall;
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) if (solid(room, c, r)) ctx.fillRect(c * TILE - 0.4, r * TILE - 0.4, TILE + 0.8, TILE + 0.8);
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
      if (!solid(room, c, r)) continue;
      x = c * TILE; y = r * TILE; isDoor = c === s.door.c && r === s.door.r;
      var below = !solid(room, c, r + 1) && r + 1 < room.rows;
      if (!isDoor) Draw.rect(ctx, x + 4, y + 4, TILE - 8, TILE - (below ? 17 : 8), 6, C.wallTop);
      if (below) { ctx.fillStyle = C.wallFace; ctx.fillRect(x - 0.4, y + TILE - 9, TILE + 0.8, 9); }
    }
    ctx.strokeStyle = C.edge; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {                       /* a dark line where a wall meets the floor */
      if (!solid(room, c, r)) continue;
      x = c * TILE; y = r * TILE;
      if (c > 0 && !solid(room, c - 1, r)) line(ctx, x, y, x, y + TILE);
      if (c < room.cols - 1 && !solid(room, c + 1, r)) line(ctx, x + TILE, y, x + TILE, y + TILE);
      if (r > 0 && !solid(room, c, r - 1)) line(ctx, x, y, x + TILE, y);
      if (r < room.rows - 1 && !solid(room, c, r + 1)) line(ctx, x, y + TILE, x + TILE, y + TILE);
    }
  }
  function glow(ctx, x, y, r, strength) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + C.glow + ',' + strength + ')'); g.addColorStop(1, 'rgba(' + C.glow + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function arch(ctx, x, y, fill, stroke) {                                        /* a door seen from the front: straight sides and a round top */
    ctx.beginPath(); ctx.moveTo(x + 7, y + TILE - 4); ctx.lineTo(x + 7, y + 17); ctx.arc(x + TILE / 2, y + 17, 13, Math.PI, 0); ctx.lineTo(x + TILE - 7, y + TILE - 4); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function door(ctx, s, time) {
    var d = s.door, x = d.c * TILE, y = d.r * TILE, i;
    if (!d.open) {
      arch(ctx, x, y, C.door, C.doorEdge);
      ctx.strokeStyle = C.doorEdge; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; line(ctx, x + 15.5, y + 9, x + 15.5, y + TILE - 6); line(ctx, x + 24.5, y + 9, x + 24.5, y + TILE - 6);
      ctx.beginPath(); ctx.arc(d.x, d.y + 2, 4.2, Math.PI, 0); ctx.strokeStyle = C.doorEdge; ctx.lineWidth = 2.4; ctx.stroke();
      Draw.rect(ctx, d.x - 6.5, d.y + 2, 13, 10, 3, C.thing, C.doorEdge, 2);       /* a padlock: the door is shut until everything is picked up */
      return;
    }
    arch(ctx, x, y, C.doorOpen, C.thingEdge);
    Draw.star(ctx, d.x, d.y + 2, 8 + 2 * Math.sin(time * 6), C.thing, 4, time * 1.6, C.thingEdge, 1.6);
    for (i = 0; i < 2; i++) {                                                     /* rings that spread from it: an open door must be seen at once */
      var k = (time * 0.9 + i * 0.5) % 1;
      ctx.globalAlpha = (1 - k) * 0.9; Draw.circle(ctx, d.x, d.y, 20 + k * 48, null, C.thing, 4.5 - k * 2.5);
    }
    ctx.globalAlpha = 1;
  }
  function coin(ctx, it, time) {
    var bob = Math.sin(time * 3 + it.id * 1.3), wide = 0.5 + 0.5 * Math.abs(Math.cos(time * 2.2 + it.id));   /* it bobs and turns round */
    oval(ctx, it.x, it.y + it.r + 1, it.r * 0.75, 3, 'rgba(0,0,0,0.16)');
    ctx.save(); ctx.translate(it.x, it.y - 3 - bob * 1.5); ctx.scale(wide, 1);
    Draw.circle(ctx, 0, 0, it.r, C.thing, C.thingEdge, 2.4);
    Draw.circle(ctx, 0, 0, it.r * 0.52, C.thingShine);
    ctx.restore();
  }
  function figure(ctx, x, y, k, face, walk, moving, bump) {                       /* the hero: feet, a body with two hands, a round head; the face and the eyes sit on the side it walks towards */
    var cs = Math.cos(face), sn = Math.sin(face), sw = moving ? Math.sin(walk * 0.17) : 0, hy = -8, grow = k * (1 + bump * 0.2), i;
    ctx.save(); ctx.translate(x, y); ctx.scale(grow, grow);
    oval(ctx, 0, 12, 12, 4.5, 'rgba(0,0,0,0.2)');
    oval(ctx, -4.8, 12 - Math.max(0, sw) * 3.5, 4.8, 3.6, C.shoe); oval(ctx, 4.8, 12 - Math.max(0, -sw) * 3.5, 4.8, 3.6, C.shoe);
    ctx.translate(0, -Math.abs(sw) * 1.3);                                         /* a small bounce in the step */
    Draw.rect(ctx, -9, -3, 18, 15, 6.5, C.shirt, C.edge, 2.2);
    Draw.circle(ctx, -10.6, 5 + sw * 3, 3.7, C.skin, C.edge, 1.8); Draw.circle(ctx, 10.6, 5 - sw * 3, 3.7, C.skin, C.edge, 1.8);
    Draw.circle(ctx, 0, hy, 10.5, C.hair, C.edge, 2.2);
    ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 9.4, 0, Math.PI * 2); ctx.clip();  /* the head is a ball of hair; the face is a patch on it that goes round to the back when it walks away */
    oval(ctx, cs * 7 * (1 - 0.25 * Math.max(0, sn)), hy + 2.5 + Math.max(0, sn) * 1.5, 9.5 * Math.max(0, Math.min(1, (sn + 0.9) / 1.3)), 8.5, C.skin);
    for (i = -1; i <= 1; i += 2) { var a = face + i * 0.5; if (Math.sin(a) > -0.1) Draw.circle(ctx, Math.cos(a) * 7.4, hy + 1.5 + Math.sin(a) * 2, 1.8, C.edge); }
    ctx.restore();
    ctx.restore();
  }
  function eyes(ctx, gap, y, r, lx, ly) {                                         /* two white eyes whose dark middles look the way (lx, ly) */
    for (var i = -1; i <= 1; i += 2) { Draw.circle(ctx, i * gap, y, r, '#ffffff', C.badEdge, 1.2); Draw.circle(ctx, i * gap + lx * r * 0.45, y + ly * r * 0.45, r * 0.5, C.badEdge); }
  }
  function patroller(ctx, f) {
    oval(ctx, f.x, f.y + f.r - 1, f.r * 0.9, 4, 'rgba(0,0,0,0.18)');
    Draw.star(ctx, f.x, f.y, f.r + 3, C.bad, 9, f.roll * 0.045 * (f.dx + f.dy >= 0 ? 1 : -1), C.badEdge, 2.4);
    ctx.save(); ctx.translate(f.x, f.y);
    Draw.circle(ctx, 0, 0, f.r * 0.66, C.bad, C.badEdge, 1.6);
    eyes(ctx, 4, -1 + f.dy * 1.5, 3.3, f.dx, f.dy);
    ctx.strokeStyle = C.badEdge; ctx.lineWidth = 2; ctx.lineCap = 'round'; line(ctx, -7.5, -6.5, -2, -4.2); line(ctx, 7.5, -6.5, 2, -4.2);
    ctx.restore();
  }
  function chaser(ctx, f, he, time) {
    var a = Math.atan2(he.y - f.y, he.x - f.x), going = f.awake && f.rest <= 0, sq = going ? Math.sin(time * 10 + f.id) * 0.07 : 0, fill = f.awake ? C.bad : C.asleep;
    oval(ctx, f.x, f.y + f.r - 1, f.r * 0.95, 4.5, 'rgba(0,0,0,0.18)');
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1 + sq, 1 - sq);
    Draw.poly(ctx, [[-12, -5], [-13, -19], [-3, -12]], fill, C.badEdge, 2.2); Draw.poly(ctx, [[12, -5], [13, -19], [3, -12]], fill, C.badEdge, 2.2);
    Draw.circle(ctx, 0, 0, f.r, fill, C.badEdge, 2.4);
    ctx.strokeStyle = C.badEdge; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    if (f.awake) {
      eyes(ctx, 5.2, -2, 4.2, Math.cos(a), Math.sin(a));
      ctx.strokeStyle = C.badEdge; ctx.lineWidth = 2.2; line(ctx, -10, -9, -2.5, -6); line(ctx, 10, -9, 2.5, -6); line(ctx, -4, 7.5, 4, 7.5);
    } else {
      line(ctx, -8, -2, -2.5, -2); line(ctx, 2.5, -2, 8, -2); line(ctx, -2.5, 6.5, 2.5, 6.5);
    }
    ctx.restore();
    if (!f.awake) {                                                                /* asleep: a z drifts up */
      var k = (time * 0.6 + f.id * 0.37) % 1;
      ctx.globalAlpha = 1 - k; Draw.text(ctx, 'z', f.x + 13 + k * 6, f.y - 16 - k * 14, { size: 13 + k * 5, weight: 800, color: '#ffffff', outline: C.badEdge }); ctx.globalAlpha = 1;
    }
  }
  function world(ctx, f, s, cam, screen, info) {
    var room = s.room, i, he = s.hero;
    var c0 = Math.max(0, Math.floor(cam.x / TILE)), c1 = Math.min(room.cols - 1, Math.floor((cam.x + f.w) / TILE)), r0 = Math.max(0, Math.floor(cam.y / TILE)), r1 = Math.min(room.rows - 1, Math.floor((cam.y + f.h) / TILE));
    ctx.save(); ctx.beginPath(); ctx.rect(f.x, f.y, f.w, f.h); ctx.clip(); ctx.translate(f.x - cam.x, f.y - cam.y);
    ground(ctx, room, c0, c1, r0, r1);
    tracks(ctx, s);
    if (s.door.open) glow(ctx, s.door.x, s.door.y, 105 + 12 * Math.sin(info.time * 6), 0.9);
    walls(ctx, s, c0, c1, r0, r1);
    door(ctx, s, info.time);
    for (i = 0; i < s.things.length; i++) coin(ctx, s.things[i], info.time);
    for (i = 0; i < s.foes.length; i++) { if (s.foes[i].kind === 'patrol') patroller(ctx, s.foes[i]); else chaser(ctx, s.foes[i], he, info.time); }
    if (screen !== 'start' && !(screen === 'play' && s.safe > 0 && Math.floor(s.safe * 9) % 2)) figure(ctx, he.x, he.y, 1.08, he.face, he.walk, he.moving && screen === 'play', info.bump || 0);   /* it blinks while it is safe; on the start screen the big one stands for it */
    if (info.sparks) info.sparks(ctx);
    ctx.restore();
  }
  function pointer(ctx, f, cam, wx, wy, size, see, time, fill) {                        /* an arrow at the field's edge towards something in the room that is not in sight (`see` units inside the edge is in sight) */
    var m = size + 12, top = 44, sx = f.x + wx - cam.x, sy = f.y + wy - cam.y;      /* the arrows keep out of the strip at the top, where the banner's words are */
    if (Math.abs(sx - f.x - f.w / 2) <= f.w / 2 - see && Math.abs(sy - f.y - f.h / 2) <= f.h / 2 - see) return;
    var cx = f.x + f.w / 2, cy = f.y + (f.h + top) / 2, dx = sx - cx, dy = sy - cy, k = Math.min((f.w / 2 - m) / Math.max(1e-6, Math.abs(dx)), ((f.h - top) / 2 - m) / Math.max(1e-6, Math.abs(dy)));
    var a = Math.atan2(dy, dx), bob = Math.sin(time * 8) * size * 0.22;
    ctx.save(); ctx.translate(cx + dx * k + Math.cos(a) * bob, cy + dy * k + Math.sin(a) * bob); ctx.rotate(a);
    Draw.poly(ctx, [[size, 0], [-size * 0.75, -size * 0.85], [-size * 0.3, 0], [-size * 0.75, size * 0.85]], fill, C.edge, Math.max(1.8, size * 0.16));
    ctx.restore();
  }
  function pointers(ctx, f, s, cam, time) {                                       /* red: a chaser on its way that is not in sight yet; gold: the open door, or the last few things */
    var i;
    for (i = 0; i < s.foes.length; i++) if (s.foes[i].kind === 'chase' && s.foes[i].awake) pointer(ctx, f, cam, s.foes[i].x, s.foes[i].y, 10, -8, time, C.bad);
    if (s.door.open) pointer(ctx, f, cam, s.door.x, s.door.y, 17, 12, time, C.thing);
    else if (s.things.length <= RULES.hint.things) for (i = 0; i < s.things.length; i++) pointer(ctx, f, cam, s.things[i].x, s.things[i].y, 9, 0, time, C.thing);
  }
  function banner(ctx, f, s) {                                                    /* a few words at the top of the field: the level when it begins, the door when it opens */
    var str = '', t = 0, life = 1.8, color = C.text;
    if (s.door.open && s.door.openT < 2.6) { str = T.open; t = s.door.openT; life = 2.6; color = C.thing; }
    else if (s.levelT < life) { str = T.level + ' ' + s.level; t = s.levelT; }
    if (!str) return;
    ctx.globalAlpha = Math.max(0, Math.min(1, t * 8, (life - t) * 2.5));
    Draw.text(ctx, str, f.x + f.w / 2, f.y + 36, { size: 24 + Math.max(0, 0.22 - t) * 40, weight: 800, color: color, outline: 'rgba(0,0,0,0.6)', max: f.w - 30 });
    ctx.globalAlpha = 1;
  }
  function hud(ctx, view, s, screen) {
    var h = RULES.hud.h, i;
    ctx.fillStyle = C.hud; ctx.fillRect(-20, -20, view.w + 40, h + 20); ctx.fillStyle = C.edge; ctx.fillRect(-20, h - 2, view.w + 40, 2);
    Draw.circle(ctx, 21, 19, 9, C.thing, C.thingEdge, 2); Draw.circle(ctx, 21, 19, 4.6, C.thingShine);
    Draw.text(ctx, s.score, 37, 20, { size: 23, align: 'left', weight: 800, color: C.text });
    Draw.text(ctx, T.level + ' ' + s.level, 11, 42, { size: 13, align: 'left', weight: 700, color: C.soft });
    for (i = 0; i < RULES.lives; i++) Draw.heart(ctx, view.w - 22 - i * 25, 20, 12, i < s.lives ? C.heart : C.heartOff);
    Draw.text(ctx, s.door.open ? T.open : s.things.length + ' ' + T.left, view.w - 11, 42, { size: 13, align: 'right', weight: 700, color: s.door.open ? C.thing : C.soft, max: view.w / 2 - 46 });
    if (screen === 'play') { var cx = view.w / 2, cy = h / 2; Draw.circle(ctx, cx, cy, 19, 'rgba(255,255,255,0.14)'); Draw.rect(ctx, cx - 7, cy - 8, 5, 16, 1.5, C.text); Draw.rect(ctx, cx + 2, cy - 8, 5, 16, 1.5, C.text); }
  }
  function draw(ctx, view, f, s, screen, info) {
    var cx = view.w / 2, cy = f.y + f.h / 2, cam = info.cam || camera(s, f), i;   /* the field is the whole window on the start screen, and what is under the bar on the others */
    ctx.fillStyle = C.outside; ctx.fillRect(-20, -20, view.w + 40, view.h + 40);
    world(ctx, f, s, cam, screen, info);
    if (screen === 'play') { pointers(ctx, f, s, cam, info.time); banner(ctx, f, s); }
    if (screen !== 'start') hud(ctx, view, s, screen);
    if (screen === 'start') {
      var low = view.h < 520, wide = Math.min(view.w, 420), parts = T.how.match(/[^.!?]+[.!?]*/g) || [T.how], y = cy - 18;   /* a low, wide window: a smaller figure, so nothing is cut */
      ctx.fillStyle = C.dim; ctx.fillRect(-20, -20, view.w + 40, view.h + 40);
      figure(ctx, cx, cy - (low ? 122 : 142), low ? 1.7 : 2.6, Math.PI / 2 + Math.sin(info.time * 1.4) * 0.7, info.time * 34, true, 0);
      Draw.text(ctx, T.title, cx, cy - 70, { size: 40, weight: 800, color: C.text, max: wide - 36, outline: 'rgba(0,0,0,0.35)' });
      for (i = 0; i < parts.length; i++) y += Draw.para(ctx, parts[i].trim(), cx, y, wide - 40, { size: 17, color: C.soft });   /* one sentence, one line, when it fits */
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(info.time * 4); Draw.text(ctx, T.start, cx, cy + 96, { size: 22, weight: 800, color: C.thing, max: wide - 40 }); ctx.globalAlpha = 1;
      if (info.best > 0) Draw.text(ctx, T.best + ' ' + info.best, cx, cy + 140, { size: 16, color: C.soft, weight: 600 });
    }
    if (screen === 'paused') {
      ctx.fillStyle = C.dim; ctx.fillRect(f.x - 20, f.y, f.w + 40, f.h + 20);
      Draw.text(ctx, T.paused, cx, cy - 20, { size: 38, weight: 800, color: C.text });
      Draw.text(ctx, T.resume, cx, cy + 24, { size: 18, color: C.soft, weight: 600, max: view.w - 40 });
    }
    if (screen === 'over') {
      ctx.fillStyle = 'rgba(16,28,20,0.5)'; ctx.fillRect(f.x - 20, f.y, f.w + 40, f.h + 20);
      Draw.rect(ctx, cx - 140, cy - 128, 280, 268, 22, C.panel, 'rgba(255,255,255,0.14)', 1.5);
      Draw.text(ctx, T.over, cx, cy - 90, { size: 34, weight: 800, color: C.text });
      Draw.text(ctx, T.score, cx, cy - 52, { size: 15, color: C.soft, weight: 600 });
      Draw.text(ctx, s.score, cx, cy - 12, { size: 52, weight: 800, color: C.thing });
      Draw.text(ctx, T.level + ' ' + s.level + T.sep + (info.newBest ? T.newBest : T.best + ' ' + info.best), cx, cy + 34, { size: 16, color: info.newBest ? C.heart : C.soft, weight: 700, max: 250 });
      ctx.globalAlpha = info.overT >= RULES.over.wait ? 1 : 0.35; Draw.button(ctx, buttons(view).again, T.again, { fill: C.button, color: C.buttonText, size: 21 }); ctx.globalAlpha = 1;
    }
  }
  return { draw: draw, buttons: buttons, camera: camera };
})();
if (typeof module !== 'undefined') module.exports = View;
