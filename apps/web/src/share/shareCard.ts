/** Contenu de la carte de partage, déjà traduit. */
export interface ShareCardData {
  title: string;
  kicker: string;
  firstName: string;
  lastName: string;
  subtitle: string;
  legacy: string;
  /** Jusqu'à quatre chiffres clés : [libellé, valeur]. */
  stats: [string, string][];
  /** Jusqu’à quatre faits marquants (titres, distinctions, médailles). */
  highlights: string[];
  score: string;
  scoreLabel: string;
  footer: string;
  url: string;
}

const W = 1080;
const H = 1350;
const NIGHT = ['#07040f', '#140c2c', '#1d1440'] as const;
const GOLD = '#ffc72c';
const INK = '#f4f1ff';
const SOFT = '#b9b0d9';
const COURT = '#c98a4b';
const DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const BODY = '"Barlow", system-ui, sans-serif';

/** Texte réduit jusqu'à tenir dans la largeur donnée. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: string,
  size: number,
  max: number,
  family = DISPLAY,
) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    if (ctx.measureText(text).width <= max) break;
    s -= 2;
  } while (s > 18);
  return s;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Dessine la carte de fin de carrière et la renvoie en PNG. */
export async function renderShareCard(data: ShareCardData): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`900 64px "Barlow Condensed"`),
    document.fonts.load(`800 40px "Barlow Condensed"`),
    document.fonts.load(`600 32px "Barlow"`),
  ]).catch(() => undefined);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // La salle dans la nuit, un projecteur, et le parquet en bas.
  const night = ctx.createLinearGradient(0, 0, 0, H);
  night.addColorStop(0, NIGHT[0]);
  night.addColorStop(0.55, NIGHT[1]);
  night.addColorStop(1, NIGHT[2]);
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, W, H);
  const spot = ctx.createRadialGradient(W / 2, -120, 40, W / 2, 200, 900);
  spot.addColorStop(0, 'rgba(255, 244, 214, 0.28)');
  spot.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COURT;
  ctx.fillRect(0, H - 150, W, 150);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Titre du jeu.
  ctx.fillStyle = INK;
  ctx.font = `900 64px ${DISPLAY}`;
  ctx.fillText(data.title, W / 2, 110);
  ctx.fillStyle = SOFT;
  ctx.font = `800 34px ${DISPLAY}`;
  ctx.fillText(data.kicker.toUpperCase(), W / 2, 160);

  // Nom du joueur.
  const fullName = `${data.firstName} ${data.lastName}`.toUpperCase();
  const nameSize = fitText(ctx, fullName, '900', 112, W - 120);
  ctx.font = `900 ${nameSize}px ${DISPLAY}`;
  const firstWidth = ctx.measureText(`${data.firstName.toUpperCase()} `).width;
  const total = ctx.measureText(fullName).width;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.fillText(data.firstName.toUpperCase(), (W - total) / 2, 290);
  ctx.fillStyle = GOLD;
  ctx.fillText(data.lastName.toUpperCase(), (W - total) / 2 + firstWidth, 290);
  ctx.textAlign = 'center';
  ctx.fillStyle = SOFT;
  fitText(ctx, data.subtitle, '600', 36, W - 140, BODY);
  ctx.fillText(data.subtitle, W / 2, 350);

  // Héritage, dans une pastille dorée.
  const legacySize = fitText(ctx, data.legacy.toUpperCase(), '800', 46, W - 260);
  ctx.font = `800 ${legacySize}px ${DISPLAY}`;
  const pillW = Math.min(W - 160, ctx.measureText(data.legacy.toUpperCase()).width + 80);
  roundRect(ctx, (W - pillW) / 2, 390, pillW, 76, 38);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.fillStyle = '#1b1033';
  ctx.fillText(data.legacy.toUpperCase(), W / 2, 445);

  // Chiffres clés : quatre tuiles.
  const tileW = 440;
  const tileH = 150;
  data.stats.slice(0, 4).forEach(([label, value], i) => {
    const x = i % 2 === 0 ? W / 2 - tileW - 15 : W / 2 + 15;
    const y = 510 + Math.floor(i / 2) * (tileH + 24);
    roundRect(ctx, x, y, tileW, tileH, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    const valueSize = fitText(ctx, value, '900', 64, tileW - 40);
    ctx.font = `900 ${valueSize}px ${DISPLAY}`;
    ctx.fillText(value, x + tileW / 2, y + 78);
    ctx.fillStyle = SOFT;
    fitText(ctx, label.toUpperCase(), '800', 28, tileW - 40);
    ctx.fillText(label.toUpperCase(), x + tileW / 2, y + 122);
  });

  // Faits marquants.
  let y = 900;
  ctx.textAlign = 'left';
  for (const line of data.highlights.slice(0, 4)) {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(140, y - 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    fitText(ctx, line, '600', 34, W - 280, BODY);
    ctx.fillText(line, 168, y);
    y += 50;
  }

  // Points de carrière, puis l'invitation.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = `900 72px ${DISPLAY}`;
  ctx.fillText(`${data.score} ${data.scoreLabel}`.toUpperCase(), W / 2, y + 60);
  ctx.fillStyle = '#1b1033';
  fitText(ctx, data.footer, '800', 34, W - 120);
  ctx.fillText(data.footer.toUpperCase(), W / 2, H - 90);
  ctx.font = `600 30px ${BODY}`;
  ctx.fillText(data.url, W / 2, H - 45);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas'))), 'image/png'),
  );
}
