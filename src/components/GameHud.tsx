import React from 'react';
import {
  Droplets,
  Flame,
  Heart,
  Pause,
  Radiation,
  Shield,
  Thermometer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ISLAND_CENTER,
  ISLAND_RADIUS,
  ITEM_CATALOG,
  ItemId,
  PlayerState,
  WORLD_SIZE,
  WorldSnapshot,
} from '../shared/gameData.ts';
import { ItemSvg, ResourceIcon } from './SurvivalIcons.tsx';

interface GameHudProps {
  me: PlayerState;
  snapshot: WorldSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onEquip: (itemId: ItemId) => void;
  onOpenTab: (tab: 'craft' | 'build' | 'food') => void;
  onSendQuickChat: (msg: string) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  me,
  snapshot,
  muted,
  onToggleMute,
  onPause,
  onEquip,
  onOpenTab,
}) => {
  const wipeMin = Math.floor(snapshot.wipeSecondsLeft / 60);
  const wipeSec = snapshot.wipeSecondsLeft % 60;
  const wipeClock = `${String(wipeMin).padStart(2, '0')}:${String(wipeSec).padStart(2, '0')}`;

  const isNight = snapshot.dayTime > 0.65 && snapshot.dayTime < 0.96;
  const hotbarItems: ItemId[] = [
    me.ownedItems.includes('pickaxe')
      ? 'pickaxe'
      : me.ownedItems.includes('hatchet')
      ? 'hatchet'
      : 'rock',
    me.ownedItems.includes('ak')
      ? 'ak'
      : me.ownedItems.includes('smg')
      ? 'smg'
      : me.ownedItems.includes('bow')
      ? 'bow'
      : 'spear',
    'torch',
    'c4',
  ].filter((id, idx, arr) => {
    if (id === 'c4') return me.c4Count > 0;
    if (id === 'spear' && !me.ownedItems.includes('spear')) return false;
    return arr.indexOf(id) === idx;
  }) as ItemId[];

  // Ensure Rock is always selectable even when better tools exist
  if (!hotbarItems.includes('rock') && hotbarItems.length < 4) {
    hotbarItems.unshift('rock');
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Row: Vitals (Left) · Wipe & Day (Center) · Minimap & Controls (Right) */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Vitals Cluster */}
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-xl border border-white/15 bg-[#0D1117]/88 px-3 py-2 text-xs shadow-lg min-w-[168px]">
          <VitalBar
            icon={<Heart className="h-3.5 w-3.5 text-emerald-400" />}
            label="HP"
            value={Math.round(me.hp)}
            barColor={me.hp > 35 ? 'bg-emerald-500' : 'bg-rose-500'}
          />
          <VitalBar
            icon={<Flame className="h-3.5 w-3.5 text-amber-400" />}
            label="Еда"
            value={Math.round(me.hunger)}
            barColor="bg-amber-500"
          />
          <VitalBar
            icon={<Droplets className="h-3.5 w-3.5 text-sky-400" />}
            label="Вода"
            value={Math.round(me.thirst)}
            barColor="bg-sky-500"
          />
          <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-300">
            <span className="flex items-center gap-1 font-mono-nums">
              <Thermometer className={`h-3.5 w-3.5 ${me.temperature < 25 ? 'text-cyan-400' : 'text-orange-400'}`} />
              {Math.round(me.temperature - 30)}°C
            </span>
            {me.radiation > 1 ? (
              <span className="flex items-center gap-1 font-mono-nums text-amber-400 font-bold">
                <Radiation className="h-3.5 w-3.5" />
                {Math.round(me.radiation)} рад
              </span>
            ) : me.armor > 0 ? (
              <span className="flex items-center gap-1 font-mono-nums text-sky-300">
                <Shield className="h-3.5 w-3.5" />
                {me.armor}
              </span>
            ) : null}
          </div>
          {/* Quick Resource Readout */}
          <div className="mt-0.5 flex items-center gap-2.5 border-t border-white/10 pt-1.5 font-mono-nums text-[11px]">
            <span className="flex items-center gap-1">
              <ResourceIcon kind="wood" className="h-3.5 w-3.5" />
              {me.resources.wood}
            </span>
            <span className="flex items-center gap-1">
              <ResourceIcon kind="stone" className="h-3.5 w-3.5" />
              {me.resources.stone}
            </span>
            <span className="flex items-center gap-1">
              <ResourceIcon kind="metal" className="h-3.5 w-3.5" />
              {me.resources.metal}
            </span>
            <span className="flex items-center gap-1 text-amber-300">
              <ResourceIcon kind="scrap" className="h-3.5 w-3.5" />
              {me.resources.scrap}
            </span>
          </div>
        </div>

        {/* Top-Center World & Wipe Status + Kill Feed */}
        <div className="hidden md:flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0D1117]/88 px-3.5 py-1.5 text-xs text-slate-200">
            <span className="font-semibold text-white">День {snapshot.dayCount}</span>
            <span aria-hidden="true">·</span>
            <span className={isNight ? 'text-sky-300' : 'text-amber-300'}>
              {isNight ? 'Холодная ночь' : 'Светлый день'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums text-orange-300">Вайп {wipeClock}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">Игроков: {snapshot.onlineHumans}</span>
          </div>

          {me.inMonument && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/85 px-3 py-1 text-xs font-bold text-amber-300">
              ☢ Монумент: {me.inMonument} — зона радиации
            </div>
          )}
          {me.nearWater && (
            <div className="rounded-lg border border-sky-500/40 bg-sky-950/85 px-3 py-1 text-xs font-semibold text-sky-200">
              Берег океана: жажда утоляется
            </div>
          )}
        </div>

        {/* Top-Right Minimap + Audio/Pause */}
        <div className="pointer-events-auto flex items-start gap-2">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0D1117]/88 text-slate-200 hover:text-white"
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0D1117]/88 text-slate-200 hover:text-white"
              aria-label="Пауза"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Radar Minimap */}
          <div className="relative h-24 w-24 sm:h-28 sm:w-28 overflow-hidden rounded-xl border border-white/20 bg-[#0F293D] shadow-lg">
            {/* Island circle */}
            <div
              className="absolute rounded-full bg-[#334E2E] border border-[#C9A86A]"
              style={{
                left: `${((ISLAND_CENTER - ISLAND_RADIUS) / WORLD_SIZE) * 100}%`,
                top: `${((ISLAND_CENTER - ISLAND_RADIUS) / WORLD_SIZE) * 100}%`,
                width: `${((ISLAND_RADIUS * 2) / WORLD_SIZE) * 100}%`,
                height: `${((ISLAND_RADIUS * 2) / WORLD_SIZE) * 100}%`,
              }}
            />
            {/* Monuments */}
            {snapshot.monuments.map((m) => (
              <div
                key={m.id}
                title={m.name}
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300 bg-amber-500/70"
                style={{
                  left: `${(m.x / WORLD_SIZE) * 100}%`,
                  top: `${(m.y / WORLD_SIZE) * 100}%`,
                }}
              />
            ))}
            {/* Own Buildings */}
            {snapshot.buildings
              .filter((b) => b.ownerId === me.id && (b.type === 'crate' || b.type === 'workbench'))
              .map((b) => (
                <div
                  key={b.id}
                  className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 bg-sky-400"
                  style={{
                    left: `${(b.x / WORLD_SIZE) * 100}%`,
                    top: `${(b.y / WORLD_SIZE) * 100}%`,
                  }}
                />
              ))}
            {/* Other Alive Players */}
            {snapshot.players
              .filter((p) => p.alive && p.id !== me.id)
              .map((p) => (
                <div
                  key={p.id}
                  className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-400"
                  style={{
                    left: `${(p.x / WORLD_SIZE) * 100}%`,
                    top: `${(p.y / WORLD_SIZE) * 100}%`,
                  }}
                />
              ))}
            {/* Me */}
            <div
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-emerald-400"
              style={{
                left: `${(me.x / WORLD_SIZE) * 100}%`,
                top: `${(me.y / WORLD_SIZE) * 100}%`,
              }}
            />
            <div className="absolute bottom-0.5 right-1 font-mono-nums text-[9px] text-amber-200/90">
              {wipeClock}
            </div>
          </div>
        </div>
      </div>

      {/* Transient Kill Feed (Top-Right below minimap, unobstructed) */}
      {snapshot.killFeed.length > 0 && (
        <div className="pointer-events-none self-end mt-1 max-w-[260px] space-y-1 text-right hidden sm:block">
          {snapshot.killFeed.slice(0, 3).map((kf) => (
            <div
              key={kf.id}
              className="rounded-md bg-[#0D1117]/80 px-2.5 py-1 text-[11px] text-slate-200 border border-white/10"
            >
              {kf.text}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Hotbar (Interactive on Android & Desktop) */}
      <div className="pointer-events-auto mx-auto flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D1117]/90 p-1.5 shadow-xl">
        {hotbarItems.map((id, idx) => {
          const item = ITEM_CATALOG[id];
          const active = me.activeItem === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onEquip(id)}
              className={`relative flex h-12 w-12 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-lg border transition-colors ${
                active
                  ? 'border-[#D9532F] bg-[#D9532F]/25 text-white'
                  : 'border-white/10 bg-[#1B222C] text-slate-300 hover:border-white/30'
              }`}
            >
              <span className="absolute top-0.5 left-1 font-mono-nums text-[9px] text-slate-400">
                {idx + 1}
              </span>
              <ItemSvg id={id} className="h-6 w-6 sm:h-7 sm:w-7" />
              <span className="mt-0.5 max-w-full truncate px-0.5 text-[9px] font-semibold">
                {item.shortName}
              </span>
              {id === 'c4' && (
                <span className="absolute -top-1 -right-1 rounded bg-rose-600 px-1 font-mono-nums text-[9px] font-bold text-white">
                  {me.c4Count}
                </span>
              )}
              {(id === 'smg' || id === 'ak') && (
                <span className="absolute -top-1 -right-1 rounded bg-amber-600 px-1 font-mono-nums text-[9px] font-bold text-white">
                  {me.resources.ammo}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onOpenTab('food')}
          className="flex h-12 sm:h-14 flex-col items-center justify-center rounded-lg border border-white/10 bg-[#1B222C] px-2.5 text-emerald-300 hover:border-emerald-400/50"
        >
          <span className="font-mono-nums text-xs font-bold">
            {me.resources.cookedMeat + me.resources.berries + me.medkitCount + me.bandageCount}
          </span>
          <span className="text-[9px] font-semibold text-slate-300">Припасы</span>
        </button>
      </div>
    </div>
  );
};

function VitalBar({
  icon,
  label,
  value,
  barColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  barColor: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex w-12 items-center gap-1 text-slate-300">
        {icon}
        <span>{label}</span>
      </div>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full ${barColor} transition-all duration-150`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <span className="w-7 text-right font-mono-nums font-bold text-slate-100">{value}</span>
    </div>
  );
}
