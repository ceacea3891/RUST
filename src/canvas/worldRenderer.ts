import {
  BUILD_CATALOG,
  BuildPieceType,
  ISLAND_CENTER,
  ISLAND_RADIUS,
  ITEM_CATALOG,
  PlayerState,
  WORLD_SIZE,
  WorldSnapshot,
} from '../shared/gameData.ts';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface RenderOptions {
  snapshot: WorldSnapshot | null;
  myId: string | null;
  cameraX: number;
  cameraY: number;
  shakeAmount: number;
  buildPreview: BuildPieceType | null;
  localAimAngle: number;
  particles: Particle[];
  now: number;
}

export function spawnBurst(particles: Particle[], x: number, y: number, color: string, count = 8, speed = 130): void {
  for (let i = 0; i < count; i++) {
    if (particles.length > 220) particles.shift();
    const a = Math.random() * Math.PI * 2;
    const s = (0.4 + Math.random() * 0.8) * speed;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.38 + Math.random() * 0.25,
      maxLife: 0.6,
      color,
      size: 2.5 + Math.random() * 3,
    });
  }
}

export function renderWorld(ctx: CanvasRenderingContext2D, width: number, height: number, opts: RenderOptions): void {
  const { snapshot, myId, cameraX, cameraY, shakeAmount, buildPreview, localAimAngle, particles, now } = opts;

  ctx.save();
  // Ocean background
  ctx.fillStyle = '#0F293D';
  ctx.fillRect(0, 0, width, height);

  if (!snapshot) {
    ctx.restore();
    return;
  }

  const shakeX = shakeAmount > 0.2 ? (Math.random() - 0.5) * shakeAmount * 14 : 0;
  const shakeY = shakeAmount > 0.2 ? (Math.random() - 0.5) * shakeAmount * 14 : 0;

  const offsetX = width / 2 - cameraX + shakeX;
  const offsetY = height / 2 - cameraY + shakeY;

  ctx.translate(offsetX, offsetY);

  // Visible bounds for culling
  const minX = cameraX - width / 2 - 180;
  const maxX = cameraX + width / 2 + 180;
  const minY = cameraY - height / 2 - 180;
  const maxY = cameraY + height / 2 + 180;

  // 1. Island geography (shallow water -> sandy beach -> lush inland grass)
  const wavePulse = Math.sin(now * 0.002) * 8;
  ctx.beginPath();
  ctx.arc(ISLAND_CENTER, ISLAND_CENTER, ISLAND_RADIUS + 46 + wavePulse, 0, Math.PI * 2);
  ctx.fillStyle = '#184463';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ISLAND_CENTER, ISLAND_CENTER, ISLAND_RADIUS + 14, 0, Math.PI * 2);
  ctx.fillStyle = '#C9A86A'; // Sandy coastal beach
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ISLAND_CENTER, ISLAND_CENTER, ISLAND_RADIUS - 55, 0, Math.PI * 2);
  ctx.fillStyle = '#334E2E'; // Rugged pine-moss island ground
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ISLAND_CENTER, ISLAND_CENTER, ISLAND_RADIUS - 260, 0, Math.PI * 2);
  ctx.fillStyle = '#3B5934'; // Inner highland grass
  ctx.fill();

  // Subtle world grid lines for tactical spatial sense
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  const startGridX = Math.max(0, Math.floor(minX / 160) * 160);
  const startGridY = Math.max(0, Math.floor(minY / 160) * 160);
  for (let gx = startGridX; gx <= Math.min(WORLD_SIZE, maxX); gx += 160) {
    ctx.beginPath();
    ctx.moveTo(gx, Math.max(0, minY));
    ctx.lineTo(gx, Math.min(WORLD_SIZE, maxY));
    ctx.stroke();
  }
  for (let gy = startGridY; gy <= Math.min(WORLD_SIZE, maxY); gy += 160) {
    ctx.beginPath();
    ctx.moveTo(Math.max(0, minX), gy);
    ctx.lineTo(Math.min(WORLD_SIZE, maxX), gy);
    ctx.stroke();
  }

  // 2. Monuments (Radtowns)
  for (const mon of snapshot.monuments) {
    if (mon.x + mon.radius < minX || mon.x - mon.radius > maxX || mon.y + mon.radius < minY || mon.y - mon.radius > maxY) {
      continue;
    }
    // Concrete pad
    ctx.beginPath();
    ctx.arc(mon.x, mon.y, mon.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#3B424D';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.stroke();
    ctx.setLineDash([]);

    // Radiation warning aura
    ctx.beginPath();
    ctx.arc(mon.x, mon.y, mon.radius * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
    ctx.fill();

    // Industrial ruin structures inside monument
    ctx.fillStyle = '#252B33';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    ctx.fillRect(mon.x - 42, mon.y - 42, 84, 24);
    ctx.strokeRect(mon.x - 42, mon.y - 42, 84, 24);
    ctx.fillRect(mon.x - 42, mon.y + 20, 32, 30);
    ctx.strokeRect(mon.x - 42, mon.y + 20, 32, 30);

    // Monument Nameplate
    ctx.font = '700 13px "Oswald", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBBF24';
    ctx.fillText(`☢ ${mon.name.toUpperCase()}`, mon.x, mon.y - mon.radius + 22);
  }

  // 3. Loot Bags
  for (const bag of snapshot.lootBags) {
    if (bag.x < minX || bag.x > maxX || bag.y < minY || bag.y > maxY) continue;
    ctx.save();
    ctx.translate(bag.x, bag.y);
    ctx.fillStyle = '#854D0E';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ЛУТ', 0, -14);
    ctx.restore();
  }

  // 4. Buildings
  for (const b of snapshot.buildings) {
    if (b.x + 40 < minX || b.x - 40 > maxX || b.y + 40 < minY || b.y - 40 > maxY) continue;
    const isHit = now < b.hitFlashUntil;
    ctx.save();
    ctx.translate(b.x, b.y);

    if (b.type === 'campfire') {
      // Stone ring
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Flickering flame
      const fSize = 10 + Math.sin(now * 0.018 + b.x) * 2.5;
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(0, 0, fSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, 0, fSize * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.type === 'crate') {
      ctx.fillStyle = isHit ? '#FFFFFF' : '#78350F';
      ctx.strokeStyle = b.ownerId === myId ? '#FBBF24' : '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-17, -15, 34, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(-17, 0);
      ctx.lineTo(17, 0);
      ctx.stroke();
    } else if (b.type === 'workbench') {
      ctx.fillStyle = isHit ? '#FFFFFF' : '#92400E';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-22, -14, 44, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ВЕРСТАК', 0, 4);
    } else if (b.type === 'door') {
      ctx.fillStyle = isHit ? '#FFFFFF' : b.isOpen ? 'rgba(120, 53, 15, 0.35)' : '#78350F';
      ctx.strokeStyle = b.ownerId === myId ? '#34D399' : '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (b.isOpen) {
        ctx.roundRect(-22, -22, 10, 44, 3);
      } else {
        ctx.roundRect(-22, -8, 44, 16, 3);
      }
      ctx.fill();
      ctx.stroke();
    } else {
      // Wall (wood / stone / metal)
      const colors: Record<string, string> = {
        wood_wall: '#854D0E',
        stone_wall: '#64748B',
        metal_wall: '#334155',
      };
      const borders: Record<string, string> = {
        wood_wall: '#451A03',
        stone_wall: '#1E293B',
        metal_wall: '#93C5FD',
      };
      ctx.fillStyle = isHit ? '#FFFFFF' : colors[b.type] || '#64748B';
      ctx.strokeStyle = borders[b.type] || '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-24, -24, 48, 48, 5);
      ctx.fill();
      ctx.stroke();
    }

    // Health bar when damaged
    if (b.hp < b.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(-18, -32, 36, 5);
      ctx.fillStyle = b.hp / b.maxHp > 0.4 ? '#22C55E' : '#EF4444';
      ctx.fillRect(-18, -32, 36 * (b.hp / b.maxHp), 5);
    }
    ctx.restore();
  }

  // 5. Resource Nodes
  for (const n of snapshot.nodes) {
    if (n.x + 40 < minX || n.x - 40 > maxX || n.y + 40 < minY || n.y - 40 > maxY) continue;
    const isHit = now < n.hitFlashUntil;
    ctx.save();
    ctx.translate(n.x, n.y);
    if (isHit) ctx.scale(1.08, 0.92);

    if (n.kind === 'tree') {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(5, 8, 28, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Outer pine layer
      ctx.fillStyle = isHit ? '#BBF7D0' : '#1E4620';
      ctx.strokeStyle = '#0F2912';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner crown
      ctx.fillStyle = isHit ? '#DCFCE7' : '#2D6A30';
      ctx.beginPath();
      ctx.arc(-3, -3, 17, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'stone' || n.kind === 'metal' || n.kind === 'sulfur') {
      const base = n.kind === 'stone' ? '#64748B' : n.kind === 'metal' ? '#475569' : '#854D0E';
      const vein = n.kind === 'stone' ? '#CBD5E1' : n.kind === 'metal' ? '#60A5FA' : '#FACC15';
      ctx.fillStyle = isHit ? '#FFFFFF' : base;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-20, 8);
      ctx.lineTo(-14, -16);
      ctx.lineTo(6, -20);
      ctx.lineTo(22, -6);
      ctx.lineTo(16, 16);
      ctx.lineTo(-6, 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ore vein sparkle
      ctx.fillStyle = vein;
      ctx.beginPath();
      ctx.arc(-4, -4, 5, 0, Math.PI * 2);
      ctx.arc(8, 5, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'bush') {
      ctx.fillStyle = isHit ? '#ECFCCB' : '#3F6212';
      ctx.strokeStyle = '#1A2E05';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Berries
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(-5, -4, 3, 0, Math.PI * 2);
      ctx.arc(6, -2, 3, 0, Math.PI * 2);
      ctx.arc(0, 6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'barrel') {
      ctx.fillStyle = isHit ? '#FFFFFF' : '#DC2626';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-10, -2, 20, 4);
    } else if (n.kind === 'crate_rad') {
      ctx.fillStyle = isHit ? '#FFFFFF' : '#3F6212';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ЛУТ', 0, 4);
    }

    if (n.hp < n.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-16, -n.radius - 10, 32, 4);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-16, -n.radius - 10, 32 * (n.hp / n.maxHp), 4);
    }
    ctx.restore();
  }

  // 6. Wildlife
  for (const ani of snapshot.wildlife) {
    if (ani.x < minX || ani.x > maxX || ani.y < minY || ani.y > maxY) continue;
    const isHit = now < ani.hitFlashUntil;
    ctx.save();
    ctx.translate(ani.x, ani.y);
    ctx.rotate(ani.angle);

    // Wolf lunge windup telegraph
    if (ani.state === 'windup') {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isHit ? '#FFFFFF' : ani.kind === 'boar' ? '#78350F' : '#64748B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ears / Snout
    ctx.fillStyle = ani.kind === 'boar' ? '#FDE68A' : '#EF4444';
    ctx.beginPath();
    ctx.arc(15, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(15, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Label
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = ani.kind === 'wolf' ? '#FCA5A5' : '#FDE68A';
    ctx.fillText(ani.kind === 'boar' ? 'Кабан' : 'Волк', ani.x, ani.y - 20);
  }

  // 7. Explosives (C4 ticking)
  for (const exp of snapshot.explosives) {
    const pulse = Math.sin(now * 0.025) > 0;
    ctx.save();
    ctx.translate(exp.x, exp.y);
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -8, 20, 16);
    ctx.strokeRect(-10, -8, 20, 16);
    ctx.fillStyle = pulse ? '#EF4444' : '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Blast radius hint
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Projectiles
  for (const prj of snapshot.projectiles) {
    ctx.save();
    ctx.translate(prj.x, prj.y);
    ctx.rotate(Math.atan2(prj.vy, prj.vx));
    if (prj.kind === 'arrow') {
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-7, -2, 14, 4);
    }
    ctx.restore();
  }

  // 9. Players (Human & Bots)
  for (const p of snapshot.players) {
    if (!p.alive) continue;
    if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
    drawPlayer(ctx, p, p.id === myId, p.id === myId ? localAimAngle : p.angle, now);
  }

  // 10. Build Mode Preview Ghost
  const me = snapshot.players.find((p) => p.id === myId);
  if (me && me.alive && buildPreview) {
    const def = BUILD_CATALOG[buildPreview];
    const bx = me.x + Math.cos(localAimAngle) * 68;
    const by = me.y + Math.sin(localAimAngle) * 68;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 11. Particles
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 12. Day/Night Lighting Overlay (with warm light cutouts for torches & campfires)
  const nightOpacity = getNightDarkness(snapshot.dayTime);
  if (nightOpacity > 0.02) {
    ctx.restore(); // Switch to screen coordinates for full viewport darkness + cutouts
    ctx.save();
    ctx.fillStyle = `rgba(6, 11, 24, ${nightOpacity.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    // Warm light pools using 'destination-out' or additive glow? Additive warm radial glow looks great without offscreen canvas!
    ctx.globalCompositeOperation = 'lighter';
    for (const p of snapshot.players) {
      if (!p.alive) continue;
      if (p.activeItem === 'torch') {
        const sx = p.x + offsetX;
        const sy = p.y + offsetY;
        const grad = ctx.createRadialGradient(sx, sy, 12, sx, sy, 190);
        grad.addColorStop(0, 'rgba(255, 165, 70, 0.42)');
        grad.addColorStop(1, 'rgba(255, 165, 70, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, 190, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const b of snapshot.buildings) {
      if (b.type === 'campfire') {
        const sx = b.x + offsetX;
        const sy = b.y + offsetY;
        const grad = ctx.createRadialGradient(sx, sy, 15, sx, sy, 210);
        grad.addColorStop(0, 'rgba(255, 140, 50, 0.48)');
        grad.addColorStop(1, 'rgba(255, 140, 50, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, 210, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  ctx.restore();
}

function getNightDarkness(dayTime: number): number {
  if (dayTime < 0.55) return 0;
  if (dayTime < 0.7) return ((dayTime - 0.55) / 0.15) * 0.52;
  if (dayTime < 0.9) return 0.52;
  return (1 - (dayTime - 0.9) / 0.1) * 0.52;
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  isMe: boolean,
  angle: number,
  now: number
): void {
  const isHit = now < p.hitFlashUntil;
  const swingAge = now - p.lastSwingAt;
  const swingOffset = swingAge < 220 ? Math.sin((swingAge / 220) * Math.PI) * 0.55 : 0;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Subtle shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 6, 17, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle + swingOffset);

  // Equipped weapon/tool in right hand
  const item = ITEM_CATALOG[p.activeItem];
  if (p.activeItem === 'ak' || p.activeItem === 'smg') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillRect(10, 3, p.activeItem === 'ak' ? 24 : 18, 6);
    ctx.strokeRect(10, 3, p.activeItem === 'ak' ? 24 : 18, 6);
  } else if (p.activeItem === 'bow') {
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(12, 0, 13, -1.1, 1.1);
    ctx.stroke();
  } else if (p.activeItem === 'spear') {
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, 9);
    ctx.lineTo(34, 9);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(34, 5);
    ctx.lineTo(42, 9);
    ctx.lineTo(34, 13);
    ctx.fill();
  } else if (p.activeItem === 'torch') {
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(24, 10);
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(26, 10, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rock / Hatchet / Pickaxe / C4
    ctx.fillStyle = item?.id === 'c4' ? '#DC2626' : '#94A3B8';
    ctx.beginPath();
    ctx.arc(17, 9, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hands
  ctx.fillStyle = isHit ? '#FFFFFF' : '#E7B98A';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(13, 10, 5, 0, Math.PI * 2);
  ctx.arc(13, -10, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Body / Head
  ctx.fillStyle = isHit ? '#FFFFFF' : p.hasAntiRad ? '#CA8A04' : p.color;
  ctx.strokeStyle = isMe ? '#FFFFFF' : '#0F172A';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head hood/cap accent
  ctx.fillStyle = p.hasAntiRad ? '#0F172A' : '#E7B98A';
  ctx.beginPath();
  ctx.arc(3, 0, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Name & HP bar
  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isMe ? '#FEF08A' : p.isBot ? '#FCA5A5' : '#38BDF8';
  ctx.fillText(p.name, p.x, p.y - 26);

  if (!isMe || p.hp < p.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(p.x - 18, p.y - 22, 36, 4);
    ctx.fillStyle = isMe ? '#22C55E' : '#EF4444';
    ctx.fillRect(p.x - 18, p.y - 22, 36 * Math.max(0, p.hp / p.maxHp), 4);
  }
}
