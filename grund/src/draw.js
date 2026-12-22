/* Draw: the pictures, drawn in code. Simple, clear shapes; no picture files, no other program.
   Every function takes the canvas context first and works in units (Loop sets the scale).
   Draw.clear(ctx, view, color); Draw.rect(ctx, x, y, w, h, radius, fill, stroke, lineWidth); Draw.circle(ctx, x, y, r, fill, stroke, lw);
   Draw.star(ctx, x, y, r, fill, points, turn); Draw.heart(ctx, x, y, size, fill); Draw.poly(ctx, [[x, y], ...], fill, stroke, lw);
   Draw.oval(ctx, x, y, rx, ry, fill, stroke, lw, turn) is a circle with two radii, rx across and ry down, turned `turn` radians round its middle.
   Draw.line(ctx, x1, y1, x2, y2, color, lw, cap) is one straight stroke, 2 wide and with round ends unless lw and cap ('butt', 'square') say otherwise.
   Whole figures (a car, a person, an animal) are in Figure (figure.js); sums for movement are in Ease (ease.js).
   Draw.text(ctx, 'words', x, y, { size, color, align, weight, outline, max }); Draw.button(ctx, box, 'words', { fill, color, size });
   Draw.para(ctx, 'many words', x, y, maxWidth, { size, color, gap }) breaks the words into lines and gives back the height used.
   Draw.hit(box, x, y, pad) says whether a point is inside a box { x, y, w, h }. The shape first, the details after. */
var Draw = (function () {
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  function clear(ctx, view, color) { ctx.fillStyle = color || '#111'; ctx.fillRect(0, 0, view.w, view.h); }
  function paint(ctx, fill, stroke, lw) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.lineJoin = 'round'; ctx.stroke(); } }
  function rect(ctx, x, y, w, h, r, fill, stroke, lw) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); paint(ctx, fill, stroke, lw);
  }
  function circle(ctx, x, y, r, fill, stroke, lw) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); paint(ctx, fill, stroke, lw); }
  function oval(ctx, x, y, rx, ry, fill, stroke, lw, turn) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn || 0, 0, Math.PI * 2); paint(ctx, fill, stroke, lw); }
  function line(ctx, x1, y1, x2, y2, color, lw, cap) {
    var was = ctx.lineCap; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);   /* the cap is put back, so a line never changes how the next stroke ends */
    ctx.strokeStyle = color || '#fff'; ctx.lineWidth = lw || 2; ctx.lineCap = cap || 'round'; ctx.stroke(); ctx.lineCap = was;
  }
  function poly(ctx, pts, fill, stroke, lw) { ctx.beginPath(); for (var i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); } ctx.closePath(); paint(ctx, fill, stroke, lw); }
  function star(ctx, x, y, r, fill, points, turn, stroke, lw) {
    var n = points || 5, pts = [], a0 = (turn || 0) - Math.PI / 2;
    for (var i = 0; i < n * 2; i++) { var rr = i % 2 ? r * 0.46 : r, a = a0 + i * Math.PI / n; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    poly(ctx, pts, fill, stroke, lw);
  }
  function heart(ctx, x, y, s, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.42);
    ctx.bezierCurveTo(x - s * 0.9, y - s * 0.12, x - s * 0.5, y - s * 0.72, x, y - s * 0.26);
    ctx.bezierCurveTo(x + s * 0.5, y - s * 0.72, x + s * 0.9, y - s * 0.12, x, y + s * 0.42); ctx.closePath(); paint(ctx, fill, stroke, lw);
  }
  function text(ctx, str, x, y, o) {
    o = o || {}; var size = o.size || 16; str = String(str);
    ctx.font = (o.weight || 700) + ' ' + size + 'px ' + FONT; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
    if (o.max) { var wide = ctx.measureText(str).width; if (wide > o.max) { size = Math.max(6, size * o.max / wide); ctx.font = (o.weight || 700) + ' ' + size + 'px ' + FONT; } }   /* words never run out of their box */
    if (o.outline) { ctx.strokeStyle = o.outline; ctx.lineWidth = o.outlineWidth || Math.max(2, size * 0.16); ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
    ctx.fillStyle = o.color || '#fff'; ctx.fillText(str, x, y);
    return size;
  }
  function para(ctx, str, x, y, maxW, o) {
    o = o || {}; var size = o.size || 16, gap = o.gap || size * 1.3, words = String(str).split(/\s+/), lines = [], line = '';
    ctx.font = (o.weight || 600) + ' ' + size + 'px ' + FONT;
    for (var i = 0; i < words.length; i++) { var tryLine = line ? line + ' ' + words[i] : words[i]; if (line && ctx.measureText(tryLine).width > maxW) { lines.push(line); line = words[i]; } else line = tryLine; }
    if (line) lines.push(line);
    for (var j = 0; j < lines.length; j++) text(ctx, lines[j], x, y + j * gap, { size: size, color: o.color, align: o.align, weight: o.weight || 600, outline: o.outline, max: maxW });
    return lines.length * gap;
  }
  function button(ctx, box, label, o) {
    o = o || {}; rect(ctx, box.x, box.y + 3, box.w, box.h, o.radius != null ? o.radius : 14, o.shade || 'rgba(0,0,0,0.28)');
    rect(ctx, box.x, box.y, box.w, box.h, o.radius != null ? o.radius : 14, o.fill || '#ffd23f');
    text(ctx, label, box.x + box.w / 2, box.y + box.h / 2 + 1, { size: o.size || 20, color: o.color || '#1b1b2b', max: box.w - 20, weight: 800 });
  }
  function hit(box, x, y, pad) { pad = pad || 0; return x >= box.x - pad && x <= box.x + box.w + pad && y >= box.y - pad && y <= box.y + box.h + pad; }
  return { FONT: FONT, clear: clear, rect: rect, circle: circle, oval: oval, line: line, poly: poly, star: star, heart: heart, text: text, para: para, button: button, hit: hit };
})();
if (typeof module !== 'undefined') module.exports = Draw;
