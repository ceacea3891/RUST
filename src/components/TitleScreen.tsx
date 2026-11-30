import React, { useState } from 'react';
import { Flame, Play } from 'lucide-react';

interface TitleScreenProps {
  defaultName: string;
  onlineCount: number;
  onStart: (playerName: string) => void;
}

const GUIDE_CARDS = [
  {
    step: '01. Старт с нуля',
    title: 'Добыча и выживание',
    desc: 'Начни с камнем и факелом. Руби деревья, бей руду, охоться и следи за голодом, водой и холодом.',
    img: '/src/assets/images/item_rock_torch_1796066772377.jpg',
  },
  {
    step: '02. База и крафт',
    title: 'Стены, двери и верстаки',
    desc: 'Возводи укрепления из дерева, камня и железа. Крафти топор, лук, броню и костёр.',
    img: '/src/assets/images/item_spear_axe_1796066773290.jpg',
  },
  {
    step: '03. Монументы и рейды',
    title: 'PvP и взрывчатка C4',
    desc: 'Забирай скрап в радиационных зонах, создавай автомат и взрывай чужие базы за трофеи.',
    img: '/src/assets/images/item_rifle_c4_1796066773339.jpg',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({ defaultName, onlineCount, onStart }) => {
  const [name, setName] = useState(defaultName);
  const [heroError, setHeroError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(name.trim() || 'Выживший');
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col justify-between overflow-y-auto bg-[#0D1117] text-slate-100">
      {/* Illustrated Key Art Backdrop */}
      {!heroError && (
        <img
          src="/src/assets/images/rust_island_title_keyart_1796066772157.jpg"
          alt="Остров выживания на закате"
          referrerPolicy="no-referrer"
          onError={() => setHeroError(true)}
          className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-55"
        />
      )}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-t from-[#0D1117] via-[#0D1117]/70 to-[#0D1117]/40" />

      {/* Main Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-6 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Title Lockup + Entry Form */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-500/40 bg-[#1B222C]">
                <img
                  src="/src/assets/images/portrait_survivor_1796066772282.jpg"
                  alt="Выживший"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                  <span>Остров PvP в реальном времени</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">Игроков онлайн: {onlineCount}</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
                  РЖАВЫЙ ОСТРОВ
                </h1>
              </div>
            </div>

            <p className="max-w-xl text-sm sm:text-base text-slate-200 leading-relaxed">
              Симулятор выживания в открытом мире: начни с камнем и факелом на берегу, строй базу, добывай скрап в монументах и сражайся с другими игроками.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-lg">
              <input
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Имя выжившего..."
                className="h-12 flex-1 rounded-xl border border-white/20 bg-[#13181F]/90 px-4 text-base font-medium text-white placeholder:text-slate-400 focus:border-[#D9532F] focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#D9532F] px-6 font-bold text-white shadow-lg hover:bg-[#E86440] active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-current" />
                Высадиться на остров
              </button>
            </form>

            <div className="text-xs text-slate-300/90">
              Android: Джойстик слева · Кнопки справа · ПК: WASD движение · Мышь атака · 1–5 слоты · E дверь/лут · B стройка · C крафт
            </div>
          </div>

          {/* Right: Illustrated Radtown Monument Preview */}
          <div className="lg:col-span-5 hidden sm:block">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#13181F]/90 shadow-2xl">
              <img
                src="/src/assets/images/monument_radtown_1796066774302.jpg"
                alt="Радиационный монумент с бочками и ящиком"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-300">
                <span className="font-semibold text-amber-300">Монументы: Маяк · Купол · Док</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Flame className="h-3.5 w-3.5 text-orange-400" />
                  Вайп каждые 10 мин
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Illustrated Survival Loop Cards */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {GUIDE_CARDS.map((card) => (
            <div
              key={card.step}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#13181F]/88 p-3"
            >
              <img
                src={card.img}
                alt={card.title}
                referrerPolicy="no-referrer"
                className="h-16 w-16 shrink-0 rounded-lg border border-white/10 object-cover"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-amber-400">{card.step}</div>
                <div className="text-sm font-bold text-white truncate">{card.title}</div>
                <p className="mt-0.5 text-xs text-slate-300 line-clamp-2">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
