import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Skull, X } from 'lucide-react';
import { soundEngine } from './audio/soundEngine.ts';
import { Particle, renderWorld, spawnBurst } from './canvas/worldRenderer.ts';
import { CraftBuildDrawer } from './components/CraftBuildDrawer.tsx';
import { GameHud } from './components/GameHud.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import { TouchControls } from './components/TouchControls.tsx';
import {
  BUILD_CATALOG,
  BuildPieceType,
  ClientMessage,
  ITEM_CATALOG,
  ItemId,
  ServerMessage,
  WorldSnapshot,
} from './shared/gameData.ts';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED';

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [playerName, setPlayerName] = useState<string>('Выживший');
  const [myId, setMyId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(null);
  const [drawerTab, setDrawerTab] = useState<'craft' | 'build' | 'food' | null>(null);
  const [buildPreview, setBuildPreview] = useState<BuildPieceType | null>(null);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 1024;
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const snapshotRef = useRef<WorldSnapshot | null>(null);
  const myIdRef = useRef<string | null>(null);
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const buildPreviewRef = useRef<BuildPieceType | null>(null);

  const cameraRef = useRef({ x: 1300, y: 1300 });
  const shakeRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const keysRef = useRef<Set<string>>(new Set());
  const stickRef = useRef({ x: 0, y: 0 });
  const aimAngleRef = useRef(0);
  const mouseAttackRef = useRef(false);
  const touchAttackRef = useRef(false);

  phaseRef.current = phase;
  buildPreviewRef.current = buildPreview;

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => {
      setToast((prev) => (prev === text ? null : prev));
    }, 2400);
  }, []);

  const sendMsg = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  // Connect WebSocket when entering PLAYING
  const connectAndJoin = useCallback(
    (name: string) => {
      soundEngine.unlock();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'join', name } satisfies ClientMessage));
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as ServerMessage;
          if (msg.type === 'welcome') {
            myIdRef.current = msg.playerId;
            setMyId(msg.playerId);
          } else if (msg.type === 'snapshot') {
            snapshotRef.current = msg.data;
            setSnapshot(msg.data);
          } else if (msg.type === 'event') {
            if (msg.kind === 'hit' && msg.x !== undefined && msg.y !== undefined) {
              soundEngine.playHit(false);
              spawnBurst(particlesRef.current, msg.x, msg.y, '#FDE68A', 7, 110);
              shakeRef.current = Math.max(shakeRef.current, 0.22);
            } else if (msg.kind === 'explosion' && msg.x !== undefined && msg.y !== undefined) {
              soundEngine.playExplosion();
              spawnBurst(particlesRef.current, msg.x, msg.y, '#F97316', 28, 260);
              spawnBurst(particlesRef.current, msg.x, msg.y, '#FEF08A', 16, 180);
              shakeRef.current = 1.0;
              if (msg.message) showToast(msg.message);
            } else if (msg.kind === 'craft') {
              soundEngine.playCraft();
              if (msg.message) showToast(msg.message);
            } else if (msg.kind === 'hurt') {
              soundEngine.playHurt();
              shakeRef.current = Math.max(shakeRef.current, 0.45);
            } else if (msg.kind === 'wipe' && msg.message) {
              showToast(msg.message);
            }
          }
        } catch {
          // Ignore invalid messages
        }
      };

      ws.onclose = () => {
        if (phaseRef.current === 'PLAYING') {
          showToast('Соединение прервано — переподключение...');
          window.setTimeout(() => {
            if (phaseRef.current !== 'TITLE_MENU') {
              connectAndJoin(name);
            }
          }, 1500);
        }
      };
    },
    [showToast]
  );

  // Clean up WebSocket on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // Poll online count on Title Screen
  const [titleOnline, setTitleOnline] = useState(4);
  useEffect(() => {
    if (phase !== 'TITLE_MENU') return;
    const load = () => {
      fetch('/api/health')
        .then((r) => r.json())
        .then((d) => {
          if (typeof d.players === 'number') setTitleOnline(Math.max(1, d.players + 4));
        })
        .catch(() => {});
    };
    load();
    const id = window.setInterval(load, 5000);
    return () => window.clearInterval(id);
  }, [phase]);

  const handleStartGame = (chosenName: string) => {
    setPlayerName(chosenName);
    setPhase('PLAYING');
    setDrawerTab(null);
    setBuildPreview(null);
    connectAndJoin(chosenName);
  };

  const me = useMemo(() => {
    if (!snapshot || !myId) return null;
    return snapshot.players.find((p) => p.id === myId) || null;
  }, [snapshot, myId]);

  const handlePlaceBuild = useCallback(() => {
    const piece = buildPreviewRef.current;
    const snap = snapshotRef.current;
    const pid = myIdRef.current;
    if (!piece || !snap || !pid) return;
    const player = snap.players.find((p) => p.id === pid);
    if (!player || !player.alive) return;
    const bx = player.x + Math.cos(aimAngleRef.current) * 68;
    const by = player.y + Math.sin(aimAngleRef.current) * 68;
    sendMsg({ type: 'build', pieceType: piece, x: bx, y: by });
    soundEngine.playHit(true);
  }, [sendMsg]);

  // Keyboard Listeners (WASD, 1-5, E, B, C, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'TITLE_MENU') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const code = e.code;
      keysRef.current.add(code);

      if (code === 'Escape') {
        if (drawerTab) {
          setDrawerTab(null);
        } else if (buildPreviewRef.current) {
          setBuildPreview(null);
        } else {
          setPhase((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        }
        return;
      }

      if (phaseRef.current !== 'PLAYING') return;

      if (code === 'KeyC') {
        setDrawerTab((prev) => (prev === 'craft' ? null : 'craft'));
      } else if (code === 'KeyB') {
        setDrawerTab((prev) => (prev === 'build' ? null : 'build'));
      } else if (code === 'KeyE') {
        sendMsg({ type: 'interact' });
      } else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
        const snap = snapshotRef.current;
        const pid = myIdRef.current;
        const p = snap?.players.find((pl) => pl.id === pid);
        if (p) {
          const list: ItemId[] = [
            p.ownedItems.includes('pickaxe')
              ? 'pickaxe'
              : p.ownedItems.includes('hatchet')
              ? 'hatchet'
              : 'rock',
            p.ownedItems.includes('ak')
              ? 'ak'
              : p.ownedItems.includes('smg')
              ? 'smg'
              : p.ownedItems.includes('bow')
              ? 'bow'
              : 'spear',
            'torch',
            'c4',
          ].filter((id, idx, arr) => {
            if (id === 'c4') return p.c4Count > 0;
            if (id === 'spear' && !p.ownedItems.includes('spear')) return false;
            return arr.indexOf(id) === idx;
          }) as ItemId[];
          if (!list.includes('rock') && list.length < 4) list.unshift('rock');
          const index = Number(code.replace('Digit', '')) - 1;
          if (list[index]) sendMsg({ type: 'equip', itemId: list[index] });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      mouseAttackRef.current = false;
      touchAttackRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [drawerTab, sendMsg]);

  // 60fps Canvas Render Loop + 20Hz Input Sender
  useEffect(() => {
    if (phase === 'TITLE_MENU') return;

    let rafId = 0;
    let lastFrame = performance.now();
    let lastInputSent = 0;

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.05, (nowPerf - lastFrame) / 1000);
      lastFrame = nowPerf;

      // Update particles & camera shake
      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        parts[i].x += parts[i].vx * dt;
        parts[i].y += parts[i].vy * dt;
        parts[i].life -= dt;
        if (parts[i].life <= 0) parts.splice(i, 1);
      }
      shakeRef.current = Math.max(0, shakeRef.current - dt * 3.5);

      const snap = snapshotRef.current;
      const pid = myIdRef.current;
      const player = snap?.players.find((p) => p.id === pid);

      if (player) {
        cameraRef.current.x += (player.x - cameraRef.current.x) * Math.min(1, dt * 10);
        cameraRef.current.y += (player.y - cameraRef.current.y) * Math.min(1, dt * 10);
      }

      // Send movement & attack input at 20Hz
      if (nowPerf - lastInputSent >= 48 && phaseRef.current === 'PLAYING') {
        lastInputSent = nowPerf;
        let mx = stickRef.current.x;
        let my = stickRef.current.y;
        const keys = keysRef.current;
        if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

        if (Math.hypot(stickRef.current.x, stickRef.current.y) > 0.2 && !mouseAttackRef.current) {
          aimAngleRef.current = Math.atan2(stickRef.current.y, stickRef.current.x);
        }

        const isAttacking =
          !buildPreviewRef.current && (mouseAttackRef.current || touchAttackRef.current || keys.has('Space'));

        if (isAttacking && player && player.alive) {
          const item = ITEM_CATALOG[player.activeItem];
          if (item && (item.id === 'bow' || item.id === 'smg' || item.id === 'ak')) {
            if (Date.now() - player.lastSwingAt >= item.cooldownMs) {
              if (item.id === 'bow' || player.resources.ammo > 0) {
                soundEngine.playShoot(item.id === 'bow' ? 'bow' : 'gun');
              }
            }
          }
        }

        sendMsg({
          type: 'input',
          moveX: mx,
          moveY: my,
          angle: aimAngleRef.current,
          attacking: isAttacking,
        });
      }

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderWorld(ctx, w, h, {
            snapshot: snap,
            myId: pid,
            cameraX: cameraRef.current.x,
            cameraY: cameraRef.current.y,
            shakeAmount: shakeRef.current,
            buildPreview: buildPreviewRef.current,
            localAimAngle: aimAngleRef.current,
            particles: parts,
            now: Date.now(),
          });
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, sendMsg]);

  const handleQuickHealOrEat = () => {
    if (!me) return;
    if (me.hp < 75 && me.medkitCount > 0) sendMsg({ type: 'consume', kind: 'medkit' });
    else if (me.hp < 85 && me.bandageCount > 0) sendMsg({ type: 'consume', kind: 'bandage' });
    else if (me.resources.cookedMeat > 0) sendMsg({ type: 'consume', kind: 'cookedMeat' });
    else if (me.resources.berries > 0) sendMsg({ type: 'consume', kind: 'berries' });
    else if (me.nearWater) sendMsg({ type: 'consume', kind: 'water' });
  };

  const hasUpgradeableWall = useMemo(() => {
    if (!me || !snapshot) return false;
    return snapshot.buildings.some(
      (b) =>
        b.ownerId === me.id &&
        (b.type === 'wood_wall' || b.type === 'stone_wall') &&
        Math.hypot(b.x - me.x, b.y - me.y) < 125
    );
  }, [me, snapshot]);

  const handleUpgradeNearby = () => {
    if (!me || !snapshot) return;
    const wall = snapshot.buildings.find(
      (b) =>
        b.ownerId === me.id &&
        (b.type === 'wood_wall' || b.type === 'stone_wall') &&
        Math.hypot(b.x - me.x, b.y - me.y) < 125
    );
    if (wall) {
      sendMsg({ type: 'upgrade', buildingId: wall.id });
      soundEngine.playCraft();
    }
  };

  if (phase === 'TITLE_MENU') {
    return <TitleScreen defaultName={playerName} onlineCount={titleOnline} onStart={handleStartGame} />;
  }

  const activeItemLabel = !me
    ? 'Удар'
    : me.activeItem === 'c4'
    ? 'C4'
    : me.activeItem === 'bow' || me.activeItem === 'smg' || me.activeItem === 'ak'
    ? 'Огонь'
    : 'Добыча';

  const canHealOrEat = Boolean(
    me &&
      (me.medkitCount > 0 ||
        me.bandageCount > 0 ||
        me.resources.cookedMeat > 0 ||
        me.resources.berries > 0 ||
        me.nearWater)
  );

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0F293D]">
      {/* Isolated 60fps World Canvas */}
      <canvas
        ref={canvasRef}
        className="touch-none-canvas block h-full w-full cursor-crosshair"
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons > 0) {
            const cx = window.innerWidth / 2;
            const cy = window.innerHeight / 2;
            aimAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
          }
        }}
        onPointerDown={(e) => {
          soundEngine.unlock();
          const cx = window.innerWidth / 2;
          const cy = window.innerHeight / 2;
          aimAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
          if (buildPreviewRef.current) {
            handlePlaceBuild();
          } else if (e.pointerType === 'mouse' && e.button === 0) {
            mouseAttackRef.current = true;
          }
        }}
        onPointerUp={() => {
          mouseAttackRef.current = false;
        }}
      />

      {/* Active HUD */}
      {me && snapshot && (
        <GameHud
          me={me}
          snapshot={snapshot}
          muted={muted}
          onToggleMute={() => {
            const next = !muted;
            soundEngine.muted = next;
            setMuted(next);
          }}
          onPause={() => setPhase('PAUSED')}
          onEquip={(itemId) => {
            setBuildPreview(null);
            sendMsg({ type: 'equip', itemId });
          }}
          onOpenTab={(tab) => setDrawerTab(tab)}
          onSendQuickChat={(text) => sendMsg({ type: 'chat', text })}
        />
      )}

      {/* Build Mode Banner */}
      {buildPreview && (
        <div className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-sky-400/50 bg-[#0D1117]/92 px-4 py-2 text-xs text-slate-100 shadow-xl">
          <span>
            Стройка: <strong className="text-sky-300">{BUILD_CATALOG[buildPreview].name}</strong>
          </span>
          <button
            type="button"
            onClick={handlePlaceBuild}
            className="rounded-lg bg-sky-600 px-3 py-1 font-bold text-white"
          >
            Поставить
          </button>
          <button
            type="button"
            onClick={() => setBuildPreview(null)}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-slate-300"
            aria-label="Отменить стройку"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-amber-400/40 bg-[#0D1117]/92 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg">
          {toast}
        </div>
      )}

      {/* Android Dual-Thumb Controls */}
      {showTouchControls && phase === 'PLAYING' && me?.alive && !drawerTab && (
        <TouchControls
          onMoveStick={(nx, ny) => {
            stickRef.current = { x: nx, y: ny };
          }}
          onAttackChange={(active) => {
            if (active && buildPreviewRef.current) {
              handlePlaceBuild();
              return;
            }
            touchAttackRef.current = active;
          }}
          onInteract={() => sendMsg({ type: 'interact' })}
          onQuickHealOrEat={handleQuickHealOrEat}
          onToggleBuild={() => setDrawerTab((prev) => (prev === 'build' ? null : 'build'))}
          onToggleCraft={() => setDrawerTab((prev) => (prev === 'craft' ? null : 'craft'))}
          canHealOrEat={canHealOrEat}
          isBuilding={Boolean(buildPreview)}
          actionLabel={activeItemLabel}
        />
      )}

      {/* Desktop quick craft/build shortcut bar */}
      {!showTouchControls && phase === 'PLAYING' && me?.alive && !drawerTab && (
        <div className="fixed bottom-4 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerTab('craft')}
            className="rounded-xl border border-white/15 bg-[#0D1117]/90 px-3.5 py-2 text-xs font-bold text-amber-300 hover:border-amber-400/50"
          >
            Крафт (C)
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('build')}
            className="rounded-xl border border-white/15 bg-[#0D1117]/90 px-3.5 py-2 text-xs font-bold text-sky-300 hover:border-sky-400/50"
          >
            База (B)
          </button>
        </div>
      )}

      {/* Craft / Build / Backpack Drawer */}
      {drawerTab && me && (
        <CraftBuildDrawer
          me={me}
          initialTab={drawerTab}
          activeBuildPiece={buildPreview}
          onSelectBuildPiece={setBuildPreview}
          onCraft={(itemId) => sendMsg({ type: 'craft', itemId })}
          onCraftAmmo={() => sendMsg({ type: 'craft_ammo' })}
          onConsume={(kind) => sendMsg({ type: 'consume', kind })}
          onUpgradeNearby={handleUpgradeNearby}
          hasUpgradeableWall={hasUpgradeableWall}
          onClose={() => setDrawerTab(null)}
        />
      )}

      {/* Death / Respawn Modal */}
      {me && !me.alive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-rose-500/35 bg-[#13181F] p-6 text-center shadow-2xl">
            <Skull className="mx-auto h-12 w-12 text-rose-400" />
            <h2 className="mt-3 font-display text-3xl font-bold text-white">ВЫ ПОГИБЛИ</h2>
            <p className="mt-2 text-sm text-slate-300">
              Убийств: <span className="font-mono-nums font-bold text-white">{me.kills}</span> · Смертей:{' '}
              <span className="font-mono-nums font-bold text-white">{me.deaths}</span>
            </p>
            <button
              type="button"
              onClick={() => sendMsg({ type: 'respawn' })}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9532F] py-3 font-bold text-white hover:bg-[#E86440]"
            >
              <RotateCcw className="h-4 w-4" />
              Возродиться на берегу
            </button>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {phase === 'PAUSED' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#13181F] p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">ПАУЗА</h2>
            <div className="mt-3 space-y-2 text-xs text-slate-300">
              <p>Добывай дерево, камень, металл и серу. Крафти инструменты и оружие на верстаке.</p>
              <p>Собирай скрап в монументах, строй базу и взрывай чужие стены зарядами C4.</p>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="w-full rounded-xl bg-[#D9532F] py-3 text-sm font-bold text-white hover:bg-[#E86440]"
              >
                Продолжить игру
              </button>

              <button
                type="button"
                onClick={() => setShowTouchControls((prev) => !prev)}
                className="w-full rounded-xl border border-white/15 bg-[#1B222C] py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#242D3A]"
              >
                Сенсорное управление (Android): {showTouchControls ? 'Вкл' : 'Выкл'}
              </button>

              {snapshot && snapshot.onlineHumans <= 1 && (
                <button
                  type="button"
                  onClick={() => {
                    sendMsg({ type: 'wipe_now' });
                    setPhase('PLAYING');
                  }}
                  className="w-full rounded-xl border border-amber-500/30 bg-amber-950/50 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-900/50"
                >
                  Сделать вайп острова сейчас
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (wsRef.current) wsRef.current.close();
                  setPhase('TITLE_MENU');
                }}
                className="w-full rounded-xl border border-white/10 bg-[#0D1117] py-2.5 text-sm font-semibold text-slate-400 hover:text-white"
              >
                Выйти на главный экран
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
