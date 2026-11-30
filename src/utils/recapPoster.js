// Generates a 1080x1350 shareable Date Night Recap PNG poster on HTML5 Canvas

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(' ');
  let line = '';
  let lines = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines += 1;
      if (lines >= maxLines) {
        ctx.fillText(`${line}...`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

export async function downloadRecapPoster({
  winner,
  p1Info,
  p2Info,
  positions,
  wish,
  rollsCount,
  syncStats,
  savedMemories,
}) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1B1336');
  bg.addColorStop(0.55, '#161129');
  bg.addColorStop(1, '#100B1E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient glows
  const pinkGlow = ctx.createRadialGradient(220, 220, 20, 220, 220, 420);
  pinkGlow.addColorStop(0, 'rgba(255, 107, 139, 0.28)');
  pinkGlow.addColorStop(1, 'rgba(255, 107, 139, 0)');
  ctx.fillStyle = pinkGlow;
  ctx.fillRect(0, 0, W, H);

  const goldGlow = ctx.createRadialGradient(860, 1080, 20, 860, 1080, 440);
  goldGlow.addColorStop(0, 'rgba(255, 209, 102, 0.22)');
  goldGlow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, W, H);

  // Header Badge
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('👑  DATE NIGHT BOARD • RECAP  👑', W / 2, 105);

  // Winner Avatar Circle
  const avatarId = winner?.avatar || p1Info.avatar || 'bear';
  const avatarImg = await loadImage(`./assets/avatar-${avatarId}.jpg`);
  const cx = W / 2;
  const cy = 265;
  const radius = 105;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
  ctx.fillStyle = '#FFD166';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  if (avatarImg) {
    ctx.drawImage(avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = '#241b42';
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // Winner Title & Score
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 62px "Fredoka", system-ui, sans-serif';
  ctx.fillText(`${winner?.name || p1Info.name} Wins!`, W / 2, 445);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${p1Info.name} (${positions.p1}/28)  •  ${p2Info.name} (${positions.p2}/28)`,
    W / 2,
    498
  );

  // Winner's Date Wish Card
  roundRect(ctx, 84, 550, W - 168, 220, 36);
  const wishGrad = ctx.createLinearGradient(84, 550, W - 84, 770);
  wishGrad.addColorStop(0, 'rgba(255, 209, 102, 0.18)');
  wishGrad.addColorStop(1, 'rgba(255, 107, 139, 0.14)');
  ctx.fillStyle = wishGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
  ctx.stroke();

  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("WINNER'S DATE WISH", W / 2, 608);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 36px "Fredoka", system-ui, sans-serif';
  wrapText(ctx, wish, W / 2, 672, W - 250, 46, 2);

  // 3 Stats Boxes
  const stats = [
    { label: 'DICE ROLLS', value: String(rollsCount), color: '#FF9F68' },
    { label: 'SYNC MATCH', value: `${syncStats.matched}/${syncStats.total}`, color: '#FFD166' },
    { label: 'SAVED CARDS', value: String(savedMemories.length), color: '#FF6B8B' },
  ];
  const boxW = 280;
  const gap = 36;
  const startX = (W - (boxW * 3 + gap * 2)) / 2;

  stats.forEach((s, i) => {
    const bx = startX + i * (boxW + gap);
    roundRect(ctx, bx, 815, boxW, 165, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    ctx.fillStyle = s.color;
    ctx.font = 'bold 52px "Fredoka", system-ui, sans-serif';
    ctx.fillText(s.value, bx + boxW / 2, 895);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(s.label, bx + boxW / 2, 945);
  });

  // Saved Memory Highlight (if any)
  if (savedMemories.length > 0) {
    roundRect(ctx, 84, 1025, W - 168, 175, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 107, 139, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#FF9EBB';
    ctx.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('❤️ FAVORITE MEMORY TONIGHT', W / 2, 1075);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 30px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapText(ctx, savedMemories[0].text, W / 2, 1130, W - 240, 40, 2);
  }

  // Footer
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `Date Night Board • ${new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })}`,
    W / 2,
    1285
  );

  // Trigger download
  const link = document.createElement('a');
  link.download = `date-night-recap-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
