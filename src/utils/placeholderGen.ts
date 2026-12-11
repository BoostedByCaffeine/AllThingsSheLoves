export type PlaceholderKey = 'miata' | 'coffee' | 'daisies' | 'champy' | 'photo' | 'finale';

const dataUrlCache = new Map<PlaceholderKey, string>();

function drawSoftGrain(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(43, 37, 35, 0.025)';
  for (let i = 0; i < 420; i++) {
    const x = ((i * 73) % w) + ((i * 19) % 7);
    const y = ((i * 137) % h) + ((i * 11) % 5);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawMiataArtwork(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#F5D6C6');
  sky.addColorStop(0.55, '#F0BFA8');
  sky.addColorStop(1, '#E1A48E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm setting sun
  ctx.fillStyle = '#FFF3DF';
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.34, 62, 0, Math.PI * 2);
  ctx.fill();

  // Distant coastal hills
  ctx.fillStyle = '#C98A7A';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.quadraticCurveTo(w * 0.28, h * 0.44, w * 0.56, h * 0.58);
  ctx.quadraticCurveTo(w * 0.8, h * 0.66, w, h * 0.52);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Road plane
  ctx.fillStyle = '#534543';
  ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.strokeStyle = 'rgba(255, 240, 218, 0.45)';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.84);
  ctx.lineTo(w, h * 0.84);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ground shadow under car
  ctx.fillStyle = 'rgba(34, 24, 23, 0.36)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.74, 152, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1990 Red Miata body silhouette
  ctx.fillStyle = '#C81D25';
  ctx.beginPath();
  ctx.moveTo(w * 0.22, h * 0.7);
  ctx.quadraticCurveTo(w * 0.21, h * 0.58, w * 0.3, h * 0.56);
  ctx.lineTo(w * 0.43, h * 0.54);
  ctx.lineTo(w * 0.51, h * 0.44);
  ctx.lineTo(w * 0.56, h * 0.44);
  ctx.lineTo(w * 0.54, h * 0.54);
  ctx.lineTo(w * 0.74, h * 0.55);
  ctx.quadraticCurveTo(w * 0.81, h * 0.57, w * 0.8, h * 0.7);
  ctx.closePath();
  ctx.fill();

  // Gloss highlight along shoulder
  ctx.strokeStyle = 'rgba(255, 220, 215, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.26, h * 0.6);
  ctx.lineTo(w * 0.76, h * 0.59);
  ctx.stroke();

  // Pop-up headlight peeking up on the front
  ctx.fillStyle = '#B5171E';
  ctx.fillRect(w * 0.28, h * 0.51, 30, 18);
  ctx.fillStyle = '#FFF7DE';
  ctx.beginPath();
  ctx.ellipse(w * 0.285, h * 0.545, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft headlight cone
  const beam = ctx.createLinearGradient(w * 0.28, h * 0.54, w * 0.04, h * 0.6);
  beam.addColorStop(0, 'rgba(255, 245, 214, 0.55)');
  beam.addColorStop(1, 'rgba(255, 245, 214, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(w * 0.28, h * 0.53);
  ctx.lineTo(w * 0.04, h * 0.46);
  ctx.lineTo(w * 0.04, h * 0.66);
  ctx.lineTo(w * 0.28, h * 0.56);
  ctx.closePath();
  ctx.fill();

  // Wheels
  const wheelXs = [w * 0.34, w * 0.69];
  for (const wx of wheelXs) {
    ctx.fillStyle = '#252122';
    ctx.beginPath();
    ctx.arc(wx, h * 0.7, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D9D2CC';
    ctx.beginPath();
    ctx.arc(wx, h * 0.7, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9D938B';
    ctx.beginPath();
    ctx.arc(wx, h * 0.7, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCoffeeArtwork(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#EFE4D6');
  bg.addColorStop(1, '#DECAB4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal morning window light beams
  ctx.fillStyle = 'rgba(255, 250, 240, 0.35)';
  ctx.beginPath();
  ctx.moveTo(w * 0.08, 0);
  ctx.lineTo(w * 0.36, 0);
  ctx.lineTo(w * 0.64, h);
  ctx.lineTo(w * 0.34, h);
  ctx.closePath();
  ctx.fill();

  // Cafe table surface
  ctx.fillStyle = '#B8916C';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Cork coaster
  ctx.fillStyle = '#966F4C';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.79, 98, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Straw
  ctx.strokeStyle = '#3C312B';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.56, h * 0.14);
  ctx.lineTo(w * 0.48, h * 0.68);
  ctx.stroke();

  // Iced coffee cup body
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.3);
  ctx.lineTo(w * 0.66, h * 0.3);
  ctx.lineTo(w * 0.61, h * 0.77);
  ctx.quadraticCurveTo(w * 0.5, h * 0.81, w * 0.39, h * 0.77);
  ctx.closePath();
  ctx.clip();

  // Layered iced caramel macchiato gradient
  const drink = ctx.createLinearGradient(0, h * 0.3, 0, h * 0.8);
  drink.addColorStop(0, '#5B341E');
  drink.addColorStop(0.32, '#8F5A34');
  drink.addColorStop(0.65, '#DFC4A6');
  drink.addColorStop(1, '#F6EDE1');
  ctx.fillStyle = drink;
  ctx.fillRect(w * 0.3, h * 0.28, w * 0.4, h * 0.55);

  // Caramel drizzle ribbons
  ctx.strokeStyle = 'rgba(182, 108, 44, 0.72)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.36);
  ctx.bezierCurveTo(w * 0.46, h * 0.48, w * 0.58, h * 0.44, w * 0.62, h * 0.62);
  ctx.moveTo(w * 0.4, h * 0.55);
  ctx.bezierCurveTo(w * 0.48, h * 0.65, w * 0.55, h * 0.68, w * 0.44, h * 0.76);
  ctx.stroke();

  // Translucent ice cubes
  const cubes = [
    [w * 0.44, h * 0.39, 32, 0.18],
    [w * 0.55, h * 0.43, 30, -0.22],
    [w * 0.48, h * 0.5, 28, 0.08],
  ];
  for (const [cx, cy, s, rot] of cubes) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(255, 252, 246, 0.42)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 2;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  ctx.restore();

  // Domed cup lid & specular edge
  ctx.strokeStyle = 'rgba(255, 252, 248, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.3, w * 0.16, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 252, 248, 0.9)';
  ctx.fillRect(w * 0.325, h * 0.292, w * 0.35, 11);
}

function drawDaisiesArtwork(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#F1EFE0');
  bg.addColorStop(1, '#DFE2CE');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Stems
  const stems: Array<[number, number, number, number]> = [
    [w * 0.5, h * 0.85, w * 0.32, h * 0.36],
    [w * 0.5, h * 0.85, w * 0.5, h * 0.26],
    [w * 0.5, h * 0.85, w * 0.68, h * 0.38],
    [w * 0.5, h * 0.85, w * 0.4, h * 0.48],
    [w * 0.5, h * 0.85, w * 0.62, h * 0.52],
  ];
  ctx.strokeStyle = '#6B885A';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of stems) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 24, x2, y2);
    ctx.stroke();
  }

  // Ceramic vase
  ctx.fillStyle = '#F7F3EA';
  ctx.strokeStyle = '#D9D0C1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.63);
  ctx.lineTo(w * 0.58, h * 0.63);
  ctx.quadraticCurveTo(w * 0.65, h * 0.77, w * 0.58, h * 0.88);
  ctx.lineTo(w * 0.42, h * 0.88);
  ctx.quadraticCurveTo(w * 0.35, h * 0.77, w * 0.42, h * 0.63);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Daisy blossoms
  const flowers: Array<[number, number, number]> = [
    [w * 0.32, h * 0.36, 34],
    [w * 0.5, h * 0.26, 40],
    [w * 0.68, h * 0.38, 34],
    [w * 0.4, h * 0.48, 30],
    [w * 0.62, h * 0.52, 29],
  ];

  for (const [fx, fy, r] of flowers) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(fx + Math.cos(a) * (r * 0.65), fy + Math.sin(a) * (r * 0.65));
      ctx.rotate(a);
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.48, r * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#EBB643';
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D99B26';
    ctx.beginPath();
    ctx.arc(fx + 3, fy + 3, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawChampyArtwork(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#DCE7EC');
  bg.addColorStop(1, '#C7D8E0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft cream cushion
  ctx.fillStyle = '#F7EFE5';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.78, 175, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curled tail
  ctx.strokeStyle = '#1E1E24';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.62, h * 0.72);
  ctx.quadraticCurveTo(w * 0.78, h * 0.68, w * 0.74, h * 0.52);
  ctx.stroke();

  // Body
  ctx.fillStyle = '#1E1E24';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.64, 78, 86, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, 62, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.beginPath();
  ctx.moveTo(w * 0.41, h * 0.36);
  ctx.lineTo(w * 0.38, h * 0.22);
  ctx.lineTo(w * 0.48, h * 0.31);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.59, h * 0.36);
  ctx.lineTo(w * 0.62, h * 0.22);
  ctx.lineTo(w * 0.52, h * 0.31);
  ctx.closePath();
  ctx.fill();

  // Inner ear soft warm tone
  ctx.fillStyle = '#3B3136';
  ctx.beginPath();
  ctx.moveTo(w * 0.415, h * 0.34);
  ctx.lineTo(w * 0.398, h * 0.255);
  ctx.lineTo(w * 0.455, h * 0.31);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.585, h * 0.34);
  ctx.lineTo(w * 0.602, h * 0.255);
  ctx.lineTo(w * 0.545, h * 0.31);
  ctx.closePath();
  ctx.fill();

  // Emerald green eyes
  const eyeXs = [w * 0.455, w * 0.545];
  for (const ex of eyeXs) {
    ctx.fillStyle = '#48D158';
    ctx.beginPath();
    ctx.ellipse(ex, h * 0.415, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#121216';
    ctx.beginPath();
    ctx.ellipse(ex, h * 0.415, 4, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 4, h * 0.402, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny pink nose
  ctx.fillStyle = '#E89AA9';
  ctx.beginPath();
  ctx.moveTo(w * 0.49, h * 0.455);
  ctx.lineTo(w * 0.51, h * 0.455);
  ctx.lineTo(w * 0.5, h * 0.468);
  ctx.closePath();
  ctx.fill();

  // Jelly blue collar + silver bell
  ctx.strokeStyle = '#4BB8F0';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.47, 50, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 245, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.465, 50, 0.32 * Math.PI, 0.68 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#D9E0E6';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.578, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(w * 0.494, h * 0.572, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawUsArtwork(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#F5E7DF');
  bg.addColorStop(0.55, '#EBD3C5');
  bg.addColorStop(1, '#D8B7A6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Warm fairy-light bokeh circles
  const bokeh: Array<[number, number, number, number]> = [
    [w * 0.2, h * 0.22, 26, 0.35],
    [w * 0.78, h * 0.2, 34, 0.3],
    [w * 0.84, h * 0.46, 20, 0.28],
    [w * 0.16, h * 0.5, 18, 0.25],
    [w * 0.52, h * 0.18, 22, 0.32],
  ];
  for (const [bx, by, br, op] of bokeh) {
    ctx.fillStyle = `rgba(255, 248, 234, ${op})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm arched sun halo behind silhouettes
  ctx.fillStyle = 'rgba(255, 246, 232, 0.55)';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.54, 126, 0, Math.PI * 2);
  ctx.fill();

  // Gentle couple silhouettes leaning together
  ctx.fillStyle = '#4B3A36';
  // Left figure
  ctx.beginPath();
  ctx.arc(w * 0.43, h * 0.46, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.28, h * 0.88);
  ctx.quadraticCurveTo(w * 0.31, h * 0.58, w * 0.44, h * 0.58);
  ctx.quadraticCurveTo(w * 0.55, h * 0.58, w * 0.54, h * 0.88);
  ctx.closePath();
  ctx.fill();

  // Right figure leaning head slightly inward
  ctx.fillStyle = '#5D4742';
  ctx.beginPath();
  ctx.arc(w * 0.57, h * 0.49, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.45, h * 0.88);
  ctx.quadraticCurveTo(w * 0.47, h * 0.6, w * 0.58, h * 0.6);
  ctx.quadraticCurveTo(w * 0.71, h * 0.61, w * 0.73, h * 0.88);
  ctx.closePath();
  ctx.fill();

  // Tiny warm heart between them
  ctx.fillStyle = '#C86D5C';
  const hx = w * 0.5;
  const hy = h * 0.34;
  ctx.beginPath();
  ctx.moveTo(hx, hy + 10);
  ctx.bezierCurveTo(hx - 14, hy - 2, hx - 14, hy - 14, hx, hy - 5);
  ctx.bezierCurveTo(hx + 14, hy - 14, hx + 14, hy - 2, hx, hy + 10);
  ctx.fill();
}

function drawFinaleArtwork(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#222135');
  bg.addColorStop(1, '#312A42');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Candle radial glow
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, 8, w * 0.5, h * 0.4, 190);
  glow.addColorStop(0, 'rgba(255, 206, 128, 0.58)');
  glow.addColorStop(0.5, 'rgba(255, 179, 92, 0.16)');
  glow.addColorStop(1, 'rgba(255, 179, 92, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Soft stars / pastel confetti specks
  const specks = [
    [0.2, 0.24, '#F7DFC4'],
    [0.8, 0.22, '#EAB9B0'],
    [0.26, 0.44, '#BDD3D8'],
    [0.74, 0.42, '#DCE4C9'],
    [0.36, 0.18, '#FCECC8'],
    [0.66, 0.26, '#F4C6C0'],
  ] as const;
  for (const [sx, sy, col] of specks) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(w * sx, h * sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ceramic stand
  ctx.fillStyle = '#E8DFD4';
  ctx.fillRect(w * 0.46, h * 0.77, w * 0.08, h * 0.09);
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.77, 118, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ivory bento cake
  ctx.fillStyle = '#F9F3EA';
  ctx.beginPath();
  ctx.roundRect(w * 0.33, h * 0.54, w * 0.34, h * 0.23, 18);
  ctx.fill();

  // Piped buttercream dots along top edge
  ctx.fillStyle = '#FFFDF9';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(w * (0.365 + i * 0.045), h * 0.545, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // "22" numeral candle
  ctx.fillStyle = '#E3A47E';
  ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('22', w * 0.5, h * 0.525);

  // Dual flame
  ctx.fillStyle = '#FFAF45';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.355, 13, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF8DC';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.364, 6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createPlaceholderCanvas(key: PlaceholderKey, includePolaroidFrame = false): HTMLCanvasElement {
  const width = 560;
  const height = includePolaroidFrame ? 640 : 480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (includePolaroidFrame) {
    ctx.fillStyle = '#FCF9F5';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(28, 28);
    ctx.beginPath();
    ctx.rect(0, 0, width - 56, height - 140);
    ctx.clip();
    drawSceneForKey(ctx, key, width - 56, height - 140);
    ctx.restore();
  } else {
    drawSceneForKey(ctx, key, width, height);
  }

  return canvas;
}

function drawSceneForKey(ctx: CanvasRenderingContext2D, key: PlaceholderKey, w: number, h: number) {
  switch (key) {
    case 'miata':
      drawMiataArtwork(ctx, w, h);
      break;
    case 'coffee':
      drawCoffeeArtwork(ctx, w, h);
      break;
    case 'daisies':
      drawDaisiesArtwork(ctx, w, h);
      break;
    case 'champy':
      drawChampyArtwork(ctx, w, h);
      break;
    case 'photo':
      drawUsArtwork(ctx, w, h);
      break;
    case 'finale':
      drawFinaleArtwork(ctx, w, h);
      break;
  }
  drawSoftGrain(ctx, w, h);
}

export function getPlaceholderDataUrl(key: PlaceholderKey): string {
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  const canvas = createPlaceholderCanvas(key, false);
  const url = canvas.toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}
