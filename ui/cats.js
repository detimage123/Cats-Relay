const ink = '#403044',
  cream = '#fff7df',
  pink = '#ff9291'
function paint(c, b) {
  const ctx = c.getContext('2d')
  function r(x, y, w, h, col) {
    ctx.fillStyle = col
    ctx.fillRect(x, y, w, h)
  }
  function shape(x, y, w, h, col, rad = 2) {
    for (let j = 0; j < h; j++) {
      const i = Math.max(rad - Math.min(j, h - j - 1), 0)
      r(x + i, y + j, w - i * 2, 1, col)
    }
  }
  function box(x, y, w, h, col, d = 2) {
    shape(x, y, w, h, ink, d)
    shape(x + 1, y + 1, w - 2, h - 2, col, Math.max(0, d - 1))
  }
  function star(x, y, col) {
    r(x, y - 2, 1, 5, col)
    r(x - 2, y, 5, 1, col)
  }
  let wall = b ? '#d5d2fc' : '#ffe0b8',
    shade = b ? '#b6b1e3' : '#f4c192',
    light = b ? '#eeedff' : '#fff0ca'
  r(0, 0, 182, 74, wall)
  for (let x = 0; x < 182; x += 9) {
    r(x, 0, 1, 64, light)
    r(x + 1, 0, 1, 64, wall)
  }
  r(0, 45, 182, 18, shade)
  r(0, 45, 182, 1, ink)
  r(0, 46, 182, 1, light)
  for (let i = 0; i < 182; i += 14) r(i, 47, 1, 15, wall)
  // Window, sky and skyline
  box(132, 5, 43, 35, cream, 1)
  r(135, 8, 37, 29, ink)
  r(136, 9, 35, 27, b ? '#6967ac' : '#92d8ec')
  if (b) {
    shape(157, 12, 9, 9, '#ffedac', 3)
    shape(155, 11, 8, 8, '#6967ac', 3)
    star(144, 15, cream)
    star(166, 25, cream)
  } else {
    shape(155, 12, 8, 8, '#fff39b', 2)
    shape(139, 22, 14, 3, cream)
    shape(142, 19, 7, 5, cream)
    shape(159, 25, 10, 3, cream)
  }
  for (let j = 0; j < 6; j++) {
    let h = [5, 7, 4, 8, 5, 6][j]
    r(136 + 6 * j, 36 - h, 5, h, b ? '#504e89' : '#79bfa9')
    r(137 + 6 * j, 37 - h, 1, 1, cream)
  }
  r(152, 8, 3, 29, ink)
  r(153, 8, 1, 29, cream)
  r(135, 24, 37, 2, ink)
  r(135, 24, 37, 1, cream)
  box(130, 39, 47, 3, b ? '#a28fb8' : '#c78b71', 1)
  // A deep wooden desk, with the whole cat on its surface.
  r(0, 52, 182, 22, b ? '#d5a797' : '#f1bb81')
  r(0, 52, 182, 1, ink)
  r(0, 53, 182, 1, '#ffdeaa')
  r(0, 69, 182, 1, ink)
  r(0, 70, 182, 4, b ? '#a77d8c' : '#bf7c56')
  r(0, 70, 182, 1, light)
  for (let i = 0; i < 15; i++)
    r(i * 13 - 3, 56 + ((i * 5) % 11), 5 + (i % 5), 1, b ? '#c19288' : '#de9a64')
  // Small plant and reference books.
  for (let j = 0; j < 3; j++) {
    let x = 7 + (j % 2) * 2
    box(x, 55 - j * 5, 25 - j, 5, ['#80b6ad', '#e88d7d', '#efc570'][j], 1)
    r(x + 4, 57 - j * 5, 16 - j, 1, cream)
  }
  box(13, 36, 12, 10, '#df815e', 2)
  box(12, 36, 14, 3, cream, 1)
  for (let [x, y] of [
    [8, 30],
    [20, 28],
    [14, 25],
    [14, 31],
  ]) {
    box(x, y, 7, 7, '#71b383', 2)
    r(x + 2, y + 1, 2, 2, '#c3e890')
  }
  // The room stays fixed. All coordinates below are on a 182 x 74 pixel grid.
  const line = '#302a43'
  ctx.save()
  if (b) {
    ctx.translate(186, 0)
    ctx.scale(-1, 1)
  }
  shape(43, 61, 73, 6, b ? '#b88382' : '#d99160', 3)
  shape(61, 62, 45, 4, b ? '#96646f' : '#b76f50', 2)
  if (b) {
    star(66, 25, cream)
    star(116, 20, cream)
    ctx.save()
    ctx.translate(158, -5)
    ctx.scale(-1, 1)
    r(73, 21, 4, 1, line)
    r(76, 22, 1, 1, line)
    r(75, 23, 1, 1, line)
    r(74, 24, 1, 1, line)
    r(73, 25, 4, 1, line)
    r(79, 12, 6, 2, line)
    r(82, 14, 2, 1, line)
    r(81, 15, 2, 1, line)
    r(80, 16, 2, 1, line)
    r(79, 17, 6, 2, line)
    ctx.restore()
  } else {
    star(65, 25, '#fffdf0')
    star(122, 17, '#fffdf0')
    ;[2, 1, 0, 0, 0, 0, 1, 2, 3, 4, 5].forEach((inset, row) => {
      if (row < 2) {
        r(54 + inset, 15 + row, 6 - 2 * inset, 1, '#f98882')
        r(60 + inset, 15 + row, 6 - 2 * inset, 1, '#f98882')
      } else r(54 + inset, 15 + row, 12 - 2 * inset, 1, '#f98882')
    })
    r(56, 17, 2, 2, cream)
  }
  ctx.restore()
}
// Two still profiles, drawn in a 360 by 112 view box.
const coats = {
  ginger: '#ad6040',
  tux: '#262d30',
  snow: '#fffefa',
  mist: '#667b89',
  mocha: '#856650',
}
function portrait(canvas, resting) {
  const ctx = canvas.getContext('2d')
  const fallback = resting ? 'tux' : 'ginger'
  const key = localStorage.getItem(resting ? 'coatB' : 'coatA')
  const fur = Object.hasOwn(coats, key) ? coats[key] : coats[fallback]
  const ground = resting ? '#e8eeed' : '#f2eee8'
  const eye = key === 'snow' ? '#404346' : '#fff9e9'
  // Keep the pixel room at its original resolution and draw only the cat at 6x.
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.scale(6, 6)
  ctx.translate(resting ? 52 : 43, resting ? 63 : 61)
  const scale = resting ? 0.62 : 0.73
  ctx.scale(scale, scale)
  ctx.translate(resting ? -187 : -175, -87)
  function draw(d, color = fur) {
    ctx.fillStyle = color
    ctx.fill(new Path2D(d))
  }
  function stroke(d, width, color = fur) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(d))
  }
  if (resting) {
    stroke('M282 84 C304 84 308 97 326 88', 5)
    draw(
      'M187 87 Q188 83 193 83 L207 82 Q202 80 201 75 L197 72 L201 67 L204 59 L203 44 L215 55 L223 55 L233 43 L232 64 C242 71 258 53 277 55 C294 56 303 66 303 77 Q303 87 292 87 Z',
    )
    stroke('M270 87 C261 77 275 67 286 71', 1.2, ground)
    stroke('M205 68 Q208 70 211 68', 1.4, eye)
    draw('M209 87 Q210 83 219 83 L235 83 L235 87', ground)
    draw('M211 87 Q212 84 218 84 L236 84 L236 87')
  } else {
    stroke('M234 83 C220 89 212 88 198 83 C181 77 169 91 180 94', 5)
    draw(
      'M233 87 C219 87 218 70 226 60 C234 50 244 51 249 35 L248 17 L259 27 L266 27 L274 19 L274 32 Q276 34 276 39 L280 41 Q279 47 270 49 Q265 57 266 82 Q273 82 273 87 Z',
    )
    stroke('M252 87 Q254 69 237 68', 1.2, ground)
    stroke('M261 87 L260 69', 1.2, ground)
    draw('M266 37 L273 36 Q271 41 266 37', eye)
    stroke('M270 37 L270 38', 0.8)
  }
}

for (const key of ['A', 'B']) {
  const room = document.querySelector('#' + key + ' canvas')
  paint(room, key === 'B')
  const cat = document.createElement('canvas')
  cat.className = 'portrait'
  cat.width = room.width * 6
  cat.height = room.height * 6
  cat.setAttribute('aria-hidden', 'true')
  cat.style.cssText = 'position:absolute;inset:0;image-rendering:auto;pointer-events:none'
  room.after(cat)
}
window.redrawCats = () => {
  for (const key of ['A', 'B']) portrait(document.querySelector('#' + key + ' .portrait'), key === 'B')
}
window.redrawCats()
