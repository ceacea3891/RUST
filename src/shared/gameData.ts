export const WORLD_SIZE = 2600;
export const ISLAND_CENTER = 1300;
export const ISLAND_RADIUS = 1120;
export const WIPE_DURATION_SECONDS = 600; // 10-minute fast-paced PvP wipe cycle
export const DAY_CYCLE_SECONDS = 180; // 3-minute full day/night cycle

export type ResourceType =
  | 'wood'
  | 'stone'
  | 'metal'
  | 'sulfur'
  | 'scrap'
  | 'cloth'
  | 'meat'
  | 'cookedMeat'
  | 'berries'
  | 'ammo';

export type ItemId =
  | 'rock'
  | 'torch'
  | 'hatchet'
  | 'pickaxe'
  | 'spear'
  | 'bow'
  | 'smg'
  | 'ak'
  | 'c4'
  | 'bandage'
  | 'medkit'
  | 'antirad';

export type BuildPieceType =
  | 'wood_wall'
  | 'stone_wall'
  | 'metal_wall'
  | 'door'
  | 'campfire'
  | 'crate'
  | 'workbench';

export interface InventoryResources {
  wood: number;
  stone: number;
  metal: number;
  sulfur: number;
  scrap: number;
  cloth: number;
  meat: number;
  cookedMeat: number;
  berries: number;
  ammo: number;
}

export interface ItemDefinition {
  id: ItemId;
  name: string;
  shortName: string;
  category: 'tool' | 'weapon' | 'raid' | 'heal' | 'armor';
  damage: number;
  gatherPower: number;
  range: number;
  cooldownMs: number;
  tier: 0 | 1 | 2 | 3;
  craftCost: Partial<InventoryResources>;
  needsWorkbench?: boolean;
  description: string;
  imageUrl?: string;
}

export interface BuildDefinition {
  type: BuildPieceType;
  name: string;
  hp: number;
  radius: number;
  cost: Partial<InventoryResources>;
  description: string;
}

export const RESOURCE_LABELS: Record<ResourceType, { name: string; color: string }> = {
  wood: { name: 'Дерево', color: '#A16207' },
  stone: { name: 'Камень', color: '#94A3B8' },
  metal: { name: 'Металл', color: '#60A5FA' },
  sulfur: { name: 'Сера', color: '#FACC15' },
  scrap: { name: 'Скрап', color: '#EA580C' },
  cloth: { name: 'Ткань', color: '#84CC16' },
  meat: { name: 'Сырое мясо', color: '#EF4444' },
  cookedMeat: { name: 'Жар. мясо', color: '#F97316' },
  berries: { name: 'Ягоды', color: '#EC4899' },
  ammo: { name: 'Патроны', color: '#FBBF24' },
};

export const ITEM_CATALOG: Record<ItemId, ItemDefinition> = {
  rock: {
    id: 'rock',
    name: 'Камень',
    shortName: 'Камень',
    category: 'tool',
    damage: 14,
    gatherPower: 12,
    range: 52,
    cooldownMs: 460,
    tier: 0,
    craftCost: {},
    description: 'Базовый инструмент для добычи дерева и камня.',
    imageUrl: '/src/assets/images/item_rock_torch_1796066772377.jpg',
  },
  torch: {
    id: 'torch',
    name: 'Факел',
    shortName: 'Факел',
    category: 'tool',
    damage: 16,
    gatherPower: 5,
    range: 50,
    cooldownMs: 450,
    tier: 0,
    craftCost: { wood: 15, cloth: 5 },
    description: 'Согревает ночью и освещает путь во тьме.',
    imageUrl: '/src/assets/images/item_rock_torch_1796066772377.jpg',
  },
  hatchet: {
    id: 'hatchet',
    name: 'Каменный топор',
    shortName: 'Топор',
    category: 'tool',
    damage: 24,
    gatherPower: 28,
    range: 56,
    cooldownMs: 380,
    tier: 1,
    craftCost: { wood: 35, stone: 25 },
    description: 'Быстро рубит деревья и разделывает добычу.',
    imageUrl: '/src/assets/images/item_spear_axe_1796066773290.jpg',
  },
  pickaxe: {
    id: 'pickaxe',
    name: 'Кирка',
    shortName: 'Кирка',
    category: 'tool',
    damage: 22,
    gatherPower: 32,
    range: 56,
    cooldownMs: 400,
    tier: 1,
    craftCost: { wood: 30, stone: 35, metal: 10 },
    description: 'Эффективно добывает камень, металл и серу.',
    imageUrl: '/src/assets/images/item_spear_axe_1796066773290.jpg',
  },
  spear: {
    id: 'spear',
    name: 'Деревянное копьё',
    shortName: 'Копьё',
    category: 'weapon',
    damage: 34,
    gatherPower: 8,
    range: 78,
    cooldownMs: 480,
    tier: 1,
    craftCost: { wood: 50, stone: 15 },
    description: 'Длинное копьё для ближнего боя и охоты.',
    imageUrl: '/src/assets/images/item_spear_axe_1796066773290.jpg',
  },
  bow: {
    id: 'bow',
    name: 'Охотничий лук',
    shortName: 'Лук',
    category: 'weapon',
    damage: 38,
    gatherPower: 0,
    range: 420,
    cooldownMs: 650,
    tier: 1,
    craftCost: { wood: 60, cloth: 20 },
    description: 'Тихое дальнобойное оружие для охоты и PvP.',
  },
  smg: {
    id: 'smg',
    name: 'Самопал ПП',
    shortName: 'Самопал',
    category: 'weapon',
    damage: 22,
    gatherPower: 0,
    range: 460,
    cooldownMs: 170,
    tier: 2,
    needsWorkbench: true,
    craftCost: { metal: 45, scrap: 25, wood: 30 },
    description: 'Скорострельный пистолет-пулемёт (нужен верстак).',
    imageUrl: '/src/assets/images/item_rifle_c4_1796066773339.jpg',
  },
  ak: {
    id: 'ak',
    name: 'Штурмовая винтовка',
    shortName: 'Автомат',
    category: 'weapon',
    damage: 36,
    gatherPower: 0,
    range: 560,
    cooldownMs: 210,
    tier: 3,
    needsWorkbench: true,
    craftCost: { metal: 90, scrap: 55, wood: 40 },
    description: 'Мощнейшее оружие острова (нужен верстак).',
    imageUrl: '/src/assets/images/item_rifle_c4_1796066773339.jpg',
  },
  c4: {
    id: 'c4',
    name: 'Взрывчатка C4',
    shortName: 'C4 Заряд',
    category: 'raid',
    damage: 260,
    gatherPower: 0,
    range: 85,
    cooldownMs: 1200,
    tier: 3,
    needsWorkbench: true,
    craftCost: { sulfur: 60, metal: 30, cloth: 15, scrap: 20 },
    description: 'Разрушает чужие стены и двери при рейде!',
    imageUrl: '/src/assets/images/item_rifle_c4_1796066773339.jpg',
  },
  bandage: {
    id: 'bandage',
    name: 'Тканевый бинт',
    shortName: 'Бинт',
    category: 'heal',
    damage: 0,
    gatherPower: 0,
    range: 0,
    cooldownMs: 700,
    tier: 1,
    craftCost: { cloth: 15 },
    description: 'Восстанавливает +25 здоровья.',
  },
  medkit: {
    id: 'medkit',
    name: 'Аптечка',
    shortName: 'Аптечка',
    category: 'heal',
    damage: 0,
    gatherPower: 0,
    range: 0,
    cooldownMs: 900,
    tier: 2,
    craftCost: { cloth: 25, scrap: 10, berries: 10 },
    description: 'Восстанавливает +65 здоровья и выводит радиацию.',
  },
  antirad: {
    id: 'antirad',
    name: 'Антирад броня',
    shortName: 'Костюм',
    category: 'armor',
    damage: 0,
    gatherPower: 0,
    range: 0,
    cooldownMs: 500,
    tier: 2,
    needsWorkbench: true,
    craftCost: { cloth: 35, metal: 25, scrap: 20 },
    description: 'Броня + защита от холода и радиации монументов.',
  },
};

export const BUILD_CATALOG: Record<BuildPieceType, BuildDefinition> = {
  wood_wall: {
    type: 'wood_wall',
    name: 'Деревянная стена',
    hp: 160,
    radius: 26,
    cost: { wood: 40 },
    description: 'Базовое укрепление базы.',
  },
  stone_wall: {
    type: 'stone_wall',
    name: 'Каменная стена',
    hp: 360,
    radius: 26,
    cost: { stone: 60 },
    description: 'Надёжная защита от топоров и копий.',
  },
  metal_wall: {
    type: 'metal_wall',
    name: 'Железная стена',
    hp: 700,
    radius: 26,
    cost: { metal: 55 },
    description: 'Усиленная броня — пробивается только взрывчаткой.',
  },
  door: {
    type: 'door',
    name: 'Дверь базы',
    hp: 220,
    radius: 24,
    cost: { wood: 35, metal: 10 },
    description: 'Пропускает владельца, блокирует врагов.',
  },
  campfire: {
    type: 'campfire',
    name: 'Костёр',
    hp: 100,
    radius: 20,
    cost: { wood: 30, stone: 15 },
    description: 'Согревает в ночи и жарит сырое мясо рядом.',
  },
  crate: {
    type: 'crate',
    name: 'Ящик с лутом',
    hp: 140,
    radius: 20,
    cost: { wood: 40, metal: 5 },
    description: 'Хранилище базы. Враги могут взорвать и забрать лут.',
  },
  workbench: {
    type: 'workbench',
    name: 'Верстак',
    hp: 220,
    radius: 24,
    cost: { wood: 60, stone: 30, metal: 20 },
    description: 'Открывает крафт огнестрельного оружия, брони и C4.',
  },
};

export interface PlayerState {
  id: string;
  name: string;
  isBot: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  hunger: number;
  thirst: number;
  temperature: number; // 0..100 (optimal 40..85, <25 freezing)
  radiation: number; // 0..100
  armor: number; // 0..45
  hasAntiRad: boolean;
  alive: boolean;
  respawnAt: number;
  activeItem: ItemId;
  ownedItems: ItemId[];
  c4Count: number;
  bandageCount: number;
  medkitCount: number;
  resources: InventoryResources;
  kills: number;
  deaths: number;
  lastSwingAt: number;
  hitFlashUntil: number;
  nearWorkbench: boolean;
  nearCampfire: boolean;
  nearWater: boolean;
  inMonument: string | null;
  color: string;
}

export type NodeKind = 'tree' | 'stone' | 'metal' | 'sulfur' | 'bush' | 'barrel' | 'crate_rad';

export interface ResourceNode {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlashUntil: number;
}

export interface Wildlife {
  id: string;
  kind: 'boar' | 'wolf';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  state: 'wander' | 'chase' | 'windup' | 'flee';
  windupUntil: number;
  hitFlashUntil: number;
}

export interface BuildingPiece {
  id: string;
  type: BuildPieceType;
  ownerId: string;
  ownerName: string;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  isOpen?: boolean;
  hitFlashUntil: number;
}

export interface Projectile {
  id: string;
  ownerId: string;
  kind: 'arrow' | 'bullet';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  expiresAt: number;
}

export interface ExplosiveCharge {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  detonateAt: number;
}

export interface LootBag {
  id: string;
  label: string;
  x: number;
  y: number;
  resources: Partial<InventoryResources>;
  expiresAt: number;
}

export interface Monument {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  radStrength: number;
}

export interface KillFeedEntry {
  id: string;
  text: string;
  kind: 'pvp' | 'raid' | 'loot' | 'wipe';
  timestamp: number;
}

export interface ChatEntry {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}

export interface WorldSnapshot {
  serverTime: number;
  dayTime: number; // 0..1 (0.0-0.55 day, 0.55-0.70 dusk, 0.70-0.95 night, 0.95-1.0 dawn)
  dayCount: number;
  wipeSecondsLeft: number;
  onlineHumans: number;
  monuments: Monument[];
  players: PlayerState[];
  nodes: ResourceNode[];
  wildlife: Wildlife[];
  buildings: BuildingPiece[];
  projectiles: Projectile[];
  explosives: ExplosiveCharge[];
  lootBags: LootBag[];
  killFeed: KillFeedEntry[];
  chat: ChatEntry[];
}

export type ClientMessage =
  | { type: 'join'; name: string }
  | { type: 'input'; moveX: number; moveY: number; angle: number; attacking: boolean }
  | { type: 'equip'; itemId: ItemId }
  | { type: 'craft'; itemId: ItemId }
  | { type: 'craft_ammo' }
  | { type: 'build'; pieceType: BuildPieceType; x: number; y: number }
  | { type: 'upgrade'; buildingId: string }
  | { type: 'interact' }
  | { type: 'consume'; kind: 'berries' | 'cookedMeat' | 'meat' | 'water' | 'bandage' | 'medkit' }
  | { type: 'chat'; text: string }
  | { type: 'respawn' }
  | { type: 'wipe_now' };

export type ServerMessage =
  | { type: 'welcome'; playerId: string }
  | { type: 'snapshot'; data: WorldSnapshot }
  | { type: 'event'; kind: 'hit' | 'explosion' | 'craft' | 'raid' | 'hurt' | 'loot' | 'wipe'; x?: number; y?: number; message?: string };
