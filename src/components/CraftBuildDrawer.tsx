import React, { useState } from 'react';
import { Hammer, ShieldAlert, Utensils, Wrench, X } from 'lucide-react';
import {
  BUILD_CATALOG,
  BuildPieceType,
  ITEM_CATALOG,
  InventoryResources,
  ItemId,
  PlayerState,
  RESOURCE_LABELS,
  ResourceType,
} from '../shared/gameData.ts';
import { BuildSvg, ItemSvg, ResourceIcon } from './SurvivalIcons.tsx';

interface CraftBuildDrawerProps {
  me: PlayerState;
  initialTab?: 'craft' | 'build' | 'food';
  activeBuildPiece: BuildPieceType | null;
  onSelectBuildPiece: (piece: BuildPieceType | null) => void;
  onCraft: (itemId: ItemId) => void;
  onCraftAmmo: () => void;
  onConsume: (kind: 'berries' | 'cookedMeat' | 'meat' | 'water' | 'bandage' | 'medkit') => void;
  onUpgradeNearby: () => void;
  hasUpgradeableWall: boolean;
  onClose: () => void;
}

const CRAFT_ORDER: ItemId[] = [
  'hatchet',
  'pickaxe',
  'spear',
  'bow',
  'torch',
  'bandage',
  'medkit',
  'smg',
  'ak',
  'antirad',
  'c4',
];

const BUILD_ORDER: BuildPieceType[] = [
  'wood_wall',
  'stone_wall',
  'metal_wall',
  'door',
  'campfire',
  'workbench',
  'crate',
];

export const CraftBuildDrawer: React.FC<CraftBuildDrawerProps> = ({
  me,
  initialTab = 'craft',
  activeBuildPiece,
  onSelectBuildPiece,
  onCraft,
  onCraftAmmo,
  onConsume,
  onUpgradeNearby,
  hasUpgradeableWall,
  onClose,
}) => {
  const [tab, setTab] = useState<'craft' | 'build' | 'food'>(initialTab);

  const canAfford = (cost: Partial<InventoryResources>) => {
    for (const [k, v] of Object.entries(cost)) {
      if ((me.resources[k as keyof InventoryResources] || 0) < (v || 0)) return false;
    }
    return true;
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4">
      <div className="flex max-h-[86dvh] w-full max-w-3xl flex-col rounded-t-2xl sm:rounded-xl border border-white/15 bg-[#13181F] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('craft')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === 'craft' ? 'bg-[#D9532F] text-white' : 'bg-[#1B222C] text-slate-300 hover:text-white'
              }`}
            >
              <Wrench className="h-4 w-4" />
              Крафт
            </button>
            <button
              type="button"
              onClick={() => setTab('build')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === 'build' ? 'bg-sky-600 text-white' : 'bg-[#1B222C] text-slate-300 hover:text-white'
              }`}
            >
              <Hammer className="h-4 w-4" />
              База
            </button>
            <button
              type="button"
              onClick={() => setTab('food')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === 'food' ? 'bg-emerald-600 text-white' : 'bg-[#1B222C] text-slate-300 hover:text-white'
              }`}
            >
              <Utensils className="h-4 w-4" />
              Рюкзак
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1B222C] text-slate-300 hover:text-white"
            aria-label="Закрыть меню"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Resource Strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-white/10 bg-[#0D1117] px-4 py-2.5 text-xs">
          {(['wood', 'stone', 'metal', 'sulfur', 'scrap', 'cloth', 'ammo'] as ResourceType[]).map((res) => (
            <div key={res} className="flex items-center gap-1.5">
              <ResourceIcon kind={res} className="h-4 w-4" />
              <span className="text-slate-400">{RESOURCE_LABELS[res].name}:</span>
              <span className="font-mono-nums font-bold text-slate-100">{me.resources[res]}</span>
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'craft' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {me.nearWorkbench
                    ? 'Верстак рядом: доступны все чертежи (Автомат, ПП, Броня, C4).'
                    : 'Совет: поставь Верстак или зайди в монумент для крафта оружия и C4.'}
                </span>
                <button
                  type="button"
                  onClick={onCraftAmmo}
                  disabled={!canAfford({ metal: 10, sulfur: 10 })}
                  className={`rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap transition-colors ${
                    canAfford({ metal: 10, sulfur: 10 })
                      ? 'bg-amber-600 text-white hover:bg-amber-500'
                      : 'bg-[#1B222C] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  +20 Патронов (10 Металл · 10 Сера)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CRAFT_ORDER.map((id) => {
                  const item = ITEM_CATALOG[id];
                  const affordable = canAfford(item.craftCost);
                  const workbenchOk = !item.needsWorkbench || me.nearWorkbench;
                  const alreadyOwned =
                    item.category !== 'heal' && item.id !== 'c4' && item.id !== 'antirad' && me.ownedItems.includes(id);
                  const canCraft = affordable && workbenchOk && !alreadyOwned;

                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#1B222C] p-3"
                    >
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#0D1117]">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover opacity-85"
                          />
                        ) : (
                          <ItemSvg id={id} className="h-9 w-9" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-sm text-white">{item.name}</span>
                          {item.needsWorkbench && (
                            <span className="text-[11px] font-medium text-amber-400 whitespace-nowrap">Верстак</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{item.description}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            {Object.entries(item.craftCost).map(([rk, rv]) => {
                              const rKey = rk as ResourceType;
                              const ok = (me.resources[rKey] || 0) >= (rv || 0);
                              return (
                                <span
                                  key={rk}
                                  className={`flex items-center gap-1 font-mono-nums ${
                                    ok ? 'text-slate-200' : 'text-rose-400'
                                  }`}
                                >
                                  <ResourceIcon kind={rKey} className="h-3.5 w-3.5" />
                                  {rv}
                                </span>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => onCraft(id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                              alreadyOwned
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/40'
                                : canCraft
                                ? 'bg-[#D9532F] text-white hover:bg-[#E86440]'
                                : 'bg-[#0D1117] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {alreadyOwned ? 'Есть' : !workbenchOk ? 'Нужен верстак' : 'Создать'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'build' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>Выбери постройку, закрой окно и нажми «Построить» (ЛКМ / кнопка атаки).</span>
                {hasUpgradeableWall && (
                  <button
                    type="button"
                    onClick={onUpgradeNearby}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-500"
                  >
                    Улучшить стену рядом (45 Камень/Металл)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BUILD_ORDER.map((type) => {
                  const def = BUILD_CATALOG[type];
                  const affordable = canAfford(def.cost);
                  const selected = activeBuildPiece === type;
                  return (
                    <div
                      key={type}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition-colors ${
                        selected
                          ? 'border-sky-400 bg-sky-950/40'
                          : 'border-white/10 bg-[#1B222C]'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0D1117]">
                        <BuildSvg type={type} className="h-8 w-8" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-white">{def.name}</span>
                          <span className="font-mono-nums text-[11px] text-slate-400">{def.hp} HP</span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{def.description}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            {Object.entries(def.cost).map(([rk, rv]) => {
                              const rKey = rk as ResourceType;
                              const ok = (me.resources[rKey] || 0) >= (rv || 0);
                              return (
                                <span
                                  key={rk}
                                  className={`flex items-center gap-1 font-mono-nums ${
                                    ok ? 'text-slate-200' : 'text-rose-400'
                                  }`}
                                >
                                  <ResourceIcon kind={rKey} className="h-3.5 w-3.5" />
                                  {rv}
                                </span>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            disabled={!affordable}
                            onClick={() => {
                              onSelectBuildPiece(selected ? null : type);
                              if (!selected) onClose();
                            }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                              selected
                                ? 'bg-sky-500 text-white'
                                : affordable
                                ? 'bg-sky-600 text-white hover:bg-sky-500'
                                : 'bg-[#0D1117] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {selected ? 'Отмена' : 'Выбрать'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'food' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  key: 'berries' as const,
                  title: 'Лесные ягоды',
                  count: me.resources.berries,
                  effect: '+16 Голод · +14 Вода · +5 HP',
                  res: 'berries' as ResourceType,
                },
                {
                  key: 'cookedMeat' as const,
                  title: 'Жареное мясо',
                  count: me.resources.cookedMeat,
                  effect: '+42 Голод · +15 HP',
                  res: 'cookedMeat' as ResourceType,
                },
                {
                  key: 'meat' as const,
                  title: 'Сырое мясо (жарится у костра)',
                  count: me.resources.meat,
                  effect: '+15 Голод · -4 HP (сырое)',
                  res: 'meat' as ResourceType,
                },
                {
                  key: 'bandage' as const,
                  title: 'Тканевый бинт',
                  count: me.bandageCount,
                  effect: '+25 HP',
                  item: 'bandage' as ItemId,
                },
                {
                  key: 'medkit' as const,
                  title: 'Военная аптечка',
                  count: me.medkitCount,
                  effect: '+65 HP · -35 Радиация',
                  item: 'medkit' as ItemId,
                },
              ].map((entry) => (
                <div
                  key={entry.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1B222C] p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#0D1117] border border-white/10">
                      {entry.res ? (
                        <ResourceIcon kind={entry.res} className="h-7 w-7" />
                      ) : (
                        <ItemSvg id={entry.item!} className="h-8 w-8" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {entry.title}{' '}
                        <span className="font-mono-nums text-amber-300">×{entry.count}</span>
                      </div>
                      <div className="text-xs text-slate-400">{entry.effect}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={entry.count <= 0}
                    onClick={() => onConsume(entry.key)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap ${
                      entry.count > 0
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'bg-[#0D1117] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Использовать
                  </button>
                </div>
              ))}

              {me.c4Count > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 sm:col-span-2">
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="h-8 w-8 text-rose-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Взрывчатка C4 <span className="font-mono-nums text-rose-300">×{me.c4Count}</span>
                      </div>
                      <div className="text-xs text-slate-300">
                        Выбери в панели снизу и атакуй чужую стену или ящик!
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
