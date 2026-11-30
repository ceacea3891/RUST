import React, { useRef, useState } from 'react';
import { Flame, Hammer, Heart, PackageOpen, Pickaxe, ShieldAlert, Wrench } from 'lucide-react';

interface TouchControlsProps {
  onMoveStick: (nx: number, ny: number) => void;
  onAttackChange: (active: boolean) => void;
  onInteract: () => void;
  onQuickHealOrEat: () => void;
  onToggleBuild: () => void;
  onToggleCraft: () => void;
  canHealOrEat: boolean;
  isBuilding: boolean;
  actionLabel: string;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMoveStick,
  onAttackChange,
  onInteract,
  onQuickHealOrEat,
  onToggleBuild,
  onToggleCraft,
  canHealOrEat,
  isBuilding,
  actionLabel,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onMoveStick(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    activeTouchId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMoveStick(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-24 sm:pb-6">
      {/* Left Virtual Analog Joystick */}
      <div
        ref={stickRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          activeTouchId.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activeTouchId.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activeTouchId.current === e.pointerId) {
            resetStick();
          }
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/20 bg-slate-950/55 touch-none"
        aria-label="Джойстик движения"
      >
        <div className="h-12 w-12 rounded-full border border-white/10 bg-white/5" />
        <div
          className="absolute h-12 w-12 rounded-full border-2 border-amber-400/80 bg-amber-500/40 shadow-lg"
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
        />
      </div>

      {/* Right Ergonomic Android Action Cluster */}
      <div className="pointer-events-auto flex items-end gap-3">
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onToggleCraft}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-slate-900/80 text-amber-300 active:scale-95 transition-transform"
            title="Крафт"
            aria-label="Открыть крафт"
          >
            <Wrench className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onToggleBuild}
            className={`flex h-12 w-12 items-center justify-center rounded-xl border active:scale-95 transition-transform ${
              isBuilding
                ? 'border-sky-400 bg-sky-600/80 text-white'
                : 'border-white/20 bg-slate-900/80 text-slate-200'
            }`}
            title="Стройка"
            aria-label="Режим стройки"
          >
            <Hammer className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onQuickHealOrEat}
            disabled={!canHealOrEat}
            className={`flex h-12 w-12 items-center justify-center rounded-xl border active:scale-95 transition-transform ${
              canHealOrEat
                ? 'border-emerald-400/70 bg-emerald-900/80 text-emerald-300'
                : 'border-white/10 bg-slate-900/50 text-slate-500'
            }`}
            title="Еда / Лечение"
            aria-label="Поесть или вылечиться"
          >
            <Heart className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onInteract}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-slate-900/80 text-sky-300 active:scale-95 transition-transform"
            title="Дверь / Лут / Пить"
            aria-label="Взаимодействие"
          >
            <PackageOpen className="h-5 w-5" />
          </button>
        </div>

        {/* Primary Big Attack / Gather / Place Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            onAttackChange(true);
          }}
          onPointerUp={() => onAttackChange(false)}
          onPointerCancel={() => onAttackChange(false)}
          className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-full border-2 border-[#FDBA74] bg-[#D9532F]/90 text-white shadow-xl active:scale-95 transition-transform touch-none"
          aria-label="Атака или добыча"
        >
          {isBuilding ? (
            <Hammer className="h-7 w-7" />
          ) : actionLabel === 'C4' ? (
            <ShieldAlert className="h-7 w-7" />
          ) : actionLabel === 'Огонь' ? (
            <Flame className="h-7 w-7" />
          ) : (
            <Pickaxe className="h-7 w-7" />
          )}
          <span className="text-[11px] font-bold leading-none">{isBuilding ? 'Построить' : actionLabel}</span>
        </button>
      </div>
    </div>
  );
};
