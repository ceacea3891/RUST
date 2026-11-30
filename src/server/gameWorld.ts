import {
  BUILD_CATALOG,
  BuildPieceType,
  BuildingPiece,
  ChatEntry,
  DAY_CYCLE_SECONDS,
  ExplosiveCharge,
  ISLAND_CENTER,
  ISLAND_RADIUS,
  ITEM_CATALOG,
  InventoryResources,
  ItemId,
  KillFeedEntry,
  LootBag,
  Monument,
  NodeKind,
  PlayerState,
  Projectile,
  ResourceNode,
  ServerMessage,
  WIPE_DURATION_SECONDS,
  WORLD_SIZE,
  Wildlife,
  WorldSnapshot,
} from '../shared/gameData.ts';

interface ClientInputState {
  moveX: number;
  moveY: number;
  angle: number;
  attacking: boolean;
}

interface BotMemory {
  wanderAngle: number;
  nextDecisionAt: number;
  hasBuiltBase: boolean;
}

const BOT_NAMES = ['Ворон', 'Сталкер', 'Железный', 'Дикий'];
const PLAYER_COLORS = ['#E59838', '#38BDF8', '#A78BFA', '#34D399', '#F472B6', '#FB7185'];

export class GameWorld {
  private players = new Map<string, PlayerState>();
  private inputs = new Map<string, ClientInputState>();
  private botMem = new Map<string, BotMemory>();
  private nodes: ResourceNode[] = [];
  private wildlife: Wildlife[] = [];
  private buildings: BuildingPiece[] = [];
  private projectiles: Projectile[] = [];
  private explosives: ExplosiveCharge[] = [];
  private lootBags: LootBag[] = [];
  private killFeed: KillFeedEntry[] = [];
  private chat: ChatEntry[] = [];

  private monuments: Monument[] = [
    { id: 'mon_lighthouse', name: 'Маяк', x: 650, y: 1850, radius: 165, radStrength: 3.5 },
    { id: 'mon_dome', name: 'Сфера «Купол»', x: 1300, y: 580, radius: 205, radStrength: 6.5 },
    { id: 'mon_dock', name: 'Ржавый Док', x: 1940, y: 1420, radius: 180, radStrength: 4.8 },
  ];

  private worldStartTime = Date.now();
  private wipeAt = Date.now() + WIPE_DURATION_SECONDS * 1000;
  private idSeq = 1;
  private eventSink: (msg: ServerMessage) => void;

  constructor(onBroadcastEvent: (msg: ServerMessage) => void) {
    this.eventSink = onBroadcastEvent;
    this.resetWorld(false);
  }

  private nextId(prefix: string): string {
    this.idSeq += 1;
    return `${prefix}_${this.idSeq}`;
  }

  public resetWorld(announce = true): void {
    this.nodes = [];
    this.wildlife = [];
    this.buildings = [];
    this.projectiles = [];
    this.explosives = [];
    this.lootBags = [];
    this.worldStartTime = Date.now();
    this.wipeAt = Date.now() + WIPE_DURATION_SECONDS * 1000;

    // Reset all human players to starter beach gear
    for (const p of this.players.values()) {
      if (p.isBot) continue;
      this.resetPlayerOnBeach(p);
    }

    // Re-initialize bots cleanly
    for (const [id, p] of this.players.entries()) {
      if (p.isBot) {
        this.players.delete(id);
        this.botMem.delete(id);
      }
    }
    this.spawnBots();
    this.seedResources();
    this.seedWildlife();
    this.seedStarterOutpost();

    if (announce) {
      this.pushFeed('ВАЙП ОСТРОВА! Все базы сброшены, выживание начинается с нуля.', 'wipe');
      this.eventSink({
        type: 'event',
        kind: 'wipe',
        message: 'Произошёл вайп сервера! Карта и ресурсы обновлены.',
      });
    }
  }

  private spawnBots(): void {
    for (let i = 0; i < BOT_NAMES.length; i++) {
      const id = `bot_${i + 1}`;
      const p = this.createPlayer(id, BOT_NAMES[i], true, PLAYER_COLORS[(i + 2) % PLAYER_COLORS.length]);
      this.players.set(id, p);
      this.botMem.set(id, {
        wanderAngle: Math.random() * Math.PI * 2,
        nextDecisionAt: 0,
        hasBuiltBase: false,
      });
    }
  }

  private seedStarterOutpost(): void {
    // Seed 1 pre-built bot wooden outpost near central-west so players can test raiding early
    const ownerId = 'bot_1';
    const ownerName = BOT_NAMES[0];
    const bx = 940;
    const by = 1220;
    const pieces: Array<{ type: BuildPieceType; dx: number; dy: number }> = [
      { type: 'wood_wall', dx: -48, dy: -48 },
      { type: 'wood_wall', dx: 0, dy: -48 },
      { type: 'wood_wall', dx: 48, dy: -48 },
      { type: 'wood_wall', dx: -48, dy: 0 },
      { type: 'wood_wall', dx: 48, dy: 0 },
      { type: 'door', dx: 0, dy: 48 },
      { type: 'crate', dx: -16, dy: 0 },
      { type: 'campfire', dx: 18, dy: 8 },
    ];
    for (const piece of pieces) {
      const def = BUILD_CATALOG[piece.type];
      this.buildings.push({
        id: this.nextId('bld'),
        type: piece.type,
        ownerId,
        ownerName,
        x: bx + piece.dx,
        y: by + piece.dy,
        radius: def.radius,
        hp: def.hp,
        maxHp: def.hp,
        isOpen: false,
        hitFlashUntil: 0,
      });
    }
    const mem = this.botMem.get(ownerId);
    if (mem) mem.hasBuiltBase = true;
  }

  private isInsideMonument(x: number, y: number, pad = 35): Monument | null {
    for (const m of this.monuments) {
      if (Math.hypot(x - m.x, y - m.y) < m.radius + pad) return m;
    }
    return null;
  }

  private randomIslandPoint(minRadius = 80, maxRadius = ISLAND_RADIUS - 140, avoidMonuments = true): { x: number; y: number } {
    for (let tries = 0; tries < 40; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = minRadius + Math.sqrt(Math.random()) * (maxRadius - minRadius);
      const x = ISLAND_CENTER + Math.cos(a) * r;
      const y = ISLAND_CENTER + Math.sin(a) * r;
      if (!avoidMonuments || !this.isInsideMonument(x, y, 45)) {
        return { x, y };
      }
    }
    return { x: ISLAND_CENTER, y: ISLAND_CENTER };
  }

  private spawnResourceNode(kind: NodeKind): void {
    let x = ISLAND_CENTER;
    let y = ISLAND_CENTER;

    if (kind === 'barrel' || kind === 'crate_rad') {
      const mon = this.monuments[Math.floor(Math.random() * this.monuments.length)];
      const a = Math.random() * Math.PI * 2;
      const r = 28 + Math.random() * (mon.radius - 45);
      x = mon.x + Math.cos(a) * r;
      y = mon.y + Math.sin(a) * r;
    } else {
      const pt = this.randomIslandPoint(60, ISLAND_RADIUS - 120, true);
      x = pt.x;
      y = pt.y;
    }

    const specs: Record<NodeKind, { radius: number; hp: number }> = {
      tree: { radius: 28, hp: 100 },
      stone: { radius: 24, hp: 110 },
      metal: { radius: 23, hp: 130 },
      sulfur: { radius: 22, hp: 120 },
      bush: { radius: 18, hp: 35 },
      barrel: { radius: 16, hp: 45 },
      crate_rad: { radius: 20, hp: 60 },
    };

    this.nodes.push({
      id: this.nextId('node'),
      kind,
      x,
      y,
      radius: specs[kind].radius,
      hp: specs[kind].hp,
      maxHp: specs[kind].hp,
      hitFlashUntil: 0,
    });
  }

  private seedResources(): void {
    const counts: Record<NodeKind, number> = {
      tree: 54,
      stone: 26,
      metal: 16,
      sulfur: 13,
      bush: 22,
      barrel: 18,
      crate_rad: 7,
    };
    (Object.keys(counts) as NodeKind[]).forEach((kind) => {
      for (let i = 0; i < counts[kind]; i++) {
        this.spawnResourceNode(kind);
      }
    });
  }

  private spawnAnimal(kind: 'boar' | 'wolf'): void {
    const pt = this.randomIslandPoint(140, ISLAND_RADIUS - 200, true);
    this.wildlife.push({
      id: this.nextId('ani'),
      kind,
      x: pt.x,
      y: pt.y,
      vx: 0,
      vy: 0,
      angle: Math.random() * Math.PI * 2,
      hp: kind === 'boar' ? 75 : 95,
      maxHp: kind === 'boar' ? 75 : 95,
      state: 'wander',
      windupUntil: 0,
      hitFlashUntil: 0,
    });
  }

  private seedWildlife(): void {
    for (let i = 0; i < 6; i++) this.spawnAnimal('boar');
    for (let i = 0; i < 4; i++) this.spawnAnimal('wolf');
  }

  private beachSpawnPoint(): { x: number; y: number } {
    const angle = Math.random() * Math.PI * 2;
    const dist = ISLAND_RADIUS - 75;
    return {
      x: ISLAND_CENTER + Math.cos(angle) * dist,
      y: ISLAND_CENTER + Math.sin(angle) * dist,
    };
  }

  private createPlayer(id: string, name: string, isBot: boolean, color: string): PlayerState {
    const spawn = this.beachSpawnPoint();
    return {
      id,
      name: name.slice(0, 18) || 'Выживший',
      isBot,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      angle: 0,
      hp: 100,
      maxHp: 100,
      hunger: 100,
      thirst: 100,
      temperature: 68,
      radiation: 0,
      armor: 0,
      hasAntiRad: false,
      alive: true,
      respawnAt: 0,
      activeItem: 'rock',
      ownedItems: ['rock', 'torch'],
      c4Count: 0,
      bandageCount: 1,
      medkitCount: 0,
      resources: {
        wood: 25,
        stone: 10,
        metal: 0,
        sulfur: 0,
        scrap: 0,
        cloth: 10,
        meat: 0,
        cookedMeat: 0,
        berries: 3,
        ammo: 0,
      },
      kills: 0,
      deaths: 0,
      lastSwingAt: 0,
      hitFlashUntil: 0,
      nearWorkbench: false,
      nearCampfire: false,
      nearWater: false,
      inMonument: null,
      color,
    };
  }

  private resetPlayerOnBeach(p: PlayerState): void {
    const spawn = this.beachSpawnPoint();
    p.x = spawn.x;
    p.y = spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.hp = 100;
    p.hunger = 100;
    p.thirst = 100;
    p.temperature = 68;
    p.radiation = 0;
    p.armor = 0;
    p.hasAntiRad = false;
    p.alive = true;
    p.activeItem = 'rock';
    p.ownedItems = ['rock', 'torch'];
    p.c4Count = 0;
    p.bandageCount = 1;
    p.medkitCount = 0;
    p.resources = {
      wood: 25,
      stone: 10,
      metal: 0,
      sulfur: 0,
      scrap: 0,
      cloth: 10,
      meat: 0,
      cookedMeat: 0,
      berries: 3,
      ammo: 0,
    };
  }

  public addPlayer(id: string, name: string): PlayerState {
    const color = PLAYER_COLORS[this.players.size % PLAYER_COLORS.length];
    const p = this.createPlayer(id, name, false, color);
    this.players.set(id, p);
    this.inputs.set(id, { moveX: 0, moveY: 0, angle: 0, attacking: false });
    this.pushFeed(`${p.name} высадился на остров.`, 'loot');
    return p;
  }

  public removePlayer(id: string): void {
    const p = this.players.get(id);
    if (p && !p.isBot) {
      this.pushFeed(`${p.name} покинул остров.`, 'loot');
    }
    this.players.delete(id);
    this.inputs.delete(id);
  }

  public setInput(id: string, moveX: number, moveY: number, angle: number, attacking: boolean): void {
    const len = Math.hypot(moveX, moveY);
    const nx = len > 1 ? moveX / len : moveX;
    const ny = len > 1 ? moveY / len : moveY;
    this.inputs.set(id, { moveX: nx, moveY: ny, angle, attacking });
  }

  public equipItem(id: string, itemId: ItemId): void {
    const p = this.players.get(id);
    if (!p || !p.alive) return;
    if (p.ownedItems.includes(itemId)) {
      p.activeItem = itemId;
    } else if (itemId === 'c4' && p.c4Count > 0) {
      p.activeItem = 'c4';
    }
  }

  private hasCost(p: PlayerState, cost: Partial<InventoryResources>): boolean {
    for (const [k, v] of Object.entries(cost)) {
      const key = k as keyof InventoryResources;
      if ((p.resources[key] || 0) < (v || 0)) return false;
    }
    return true;
  }

  private deductCost(p: PlayerState, cost: Partial<InventoryResources>): void {
    for (const [k, v] of Object.entries(cost)) {
      const key = k as keyof InventoryResources;
      p.resources[key] = Math.max(0, (p.resources[key] || 0) - (v || 0));
    }
  }

  public craftItem(id: string, itemId: ItemId): boolean {
    const p = this.players.get(id);
    const def = ITEM_CATALOG[itemId];
    if (!p || !p.alive || !def) return false;
    if (def.needsWorkbench && !p.nearWorkbench) return false;
    if (!this.hasCost(p, def.craftCost)) return false;

    this.deductCost(p, def.craftCost);

    if (itemId === 'c4') {
      p.c4Count += 1;
      if (!p.ownedItems.includes('c4')) p.ownedItems.push('c4');
      p.activeItem = 'c4';
    } else if (itemId === 'bandage') {
      p.bandageCount += 1;
    } else if (itemId === 'medkit') {
      p.medkitCount += 1;
    } else if (itemId === 'antirad') {
      p.hasAntiRad = true;
      p.armor = Math.max(p.armor, 35);
    } else {
      if (!p.ownedItems.includes(itemId)) {
        p.ownedItems.push(itemId);
      }
      p.activeItem = itemId;
      if (itemId === 'smg' || itemId === 'ak') {
        p.resources.ammo += 32;
      }
    }
    return true;
  }

  public craftAmmo(id: string): boolean {
    const p = this.players.get(id);
    if (!p || !p.alive) return false;
    const cost: Partial<InventoryResources> = { metal: 10, sulfur: 10 };
    if (!this.hasCost(p, cost)) return false;
    this.deductCost(p, cost);
    p.resources.ammo += 20;
    return true;
  }

  public buildPiece(id: string, pieceType: BuildPieceType, targetX: number, targetY: number): boolean {
    const p = this.players.get(id);
    const def = BUILD_CATALOG[pieceType];
    if (!p || !p.alive || !def) return false;
    if (!this.hasCost(p, def.cost)) return false;

    // Clamp placement near player
    const dx = targetX - p.x;
    const dy = targetY - p.y;
    const dist = Math.hypot(dx, dy);
    const maxDist = 110;
    let x = targetX;
    let y = targetY;
    if (dist > maxDist) {
      x = p.x + (dx / dist) * maxDist;
      y = p.y + (dy / dist) * maxDist;
    } else if (dist < 38) {
      x = p.x + Math.cos(p.angle) * 58;
      y = p.y + Math.sin(p.angle) * 58;
    }

    // Prevent building inside monument core
    if (this.isInsideMonument(x, y, -10)) return false;

    // Prevent overlap on exact existing piece
    for (const b of this.buildings) {
      if (Math.hypot(b.x - x, b.y - y) < b.radius + def.radius - 6) return false;
    }

    this.deductCost(p, def.cost);
    this.buildings.push({
      id: this.nextId('bld'),
      type: pieceType,
      ownerId: p.id,
      ownerName: p.name,
      x,
      y,
      radius: def.radius,
      hp: def.hp,
      maxHp: def.hp,
      isOpen: false,
      hitFlashUntil: 0,
    });
    return true;
  }

  public upgradeBuilding(id: string, buildingId: string): boolean {
    const p = this.players.get(id);
    const b = this.buildings.find((item) => item.id === buildingId);
    if (!p || !p.alive || !b || b.ownerId !== p.id) return false;
    if (Math.hypot(p.x - b.x, p.y - b.y) > 130) return false;

    if (b.type === 'wood_wall') {
      if (!this.hasCost(p, { stone: 45 })) return false;
      this.deductCost(p, { stone: 45 });
      b.type = 'stone_wall';
      b.maxHp = BUILD_CATALOG.stone_wall.hp;
      b.hp = b.maxHp;
      return true;
    }
    if (b.type === 'stone_wall') {
      if (!this.hasCost(p, { metal: 45 })) return false;
      this.deductCost(p, { metal: 45 });
      b.type = 'metal_wall';
      b.maxHp = BUILD_CATALOG.metal_wall.hp;
      b.hp = b.maxHp;
      return true;
    }
    return false;
  }

  public interact(id: string): void {
    const p = this.players.get(id);
    if (!p || !p.alive) return;

    // 1. Toggle nearest owned door
    for (const b of this.buildings) {
      if (b.type === 'door' && b.ownerId === p.id && Math.hypot(b.x - p.x, b.y - p.y) < 75) {
        b.isOpen = !b.isOpen;
        return;
      }
    }

    // 2. Collect nearby loot bags
    for (let i = this.lootBags.length - 1; i >= 0; i--) {
      const bag = this.lootBags[i];
      if (Math.hypot(bag.x - p.x, bag.y - p.y) < 70) {
        this.collectBag(p, bag);
        this.lootBags.splice(i, 1);
        return;
      }
    }

    // 3. Drink if near coastal water
    if (p.nearWater) {
      p.thirst = Math.min(100, p.thirst + 35);
    }
  }

  public consume(id: string, kind: 'berries' | 'cookedMeat' | 'meat' | 'water' | 'bandage' | 'medkit'): void {
    const p = this.players.get(id);
    if (!p || !p.alive) return;

    if (kind === 'berries' && p.resources.berries > 0) {
      p.resources.berries -= 1;
      p.hunger = Math.min(100, p.hunger + 16);
      p.thirst = Math.min(100, p.thirst + 14);
      p.hp = Math.min(p.maxHp, p.hp + 5);
    } else if (kind === 'cookedMeat' && p.resources.cookedMeat > 0) {
      p.resources.cookedMeat -= 1;
      p.hunger = Math.min(100, p.hunger + 42);
      p.hp = Math.min(p.maxHp, p.hp + 15);
    } else if (kind === 'meat' && p.resources.meat > 0) {
      p.resources.meat -= 1;
      p.hunger = Math.min(100, p.hunger + 15);
      p.hp = Math.max(5, p.hp - 4);
    } else if (kind === 'water' && p.nearWater) {
      p.thirst = Math.min(100, p.thirst + 38);
    } else if (kind === 'bandage' && p.bandageCount > 0) {
      p.bandageCount -= 1;
      p.hp = Math.min(p.maxHp, p.hp + 25);
    } else if (kind === 'medkit' && p.medkitCount > 0) {
      p.medkitCount -= 1;
      p.hp = Math.min(p.maxHp, p.hp + 65);
      p.radiation = Math.max(0, p.radiation - 35);
    }
  }

  public addChat(id: string, text: string): void {
    const p = this.players.get(id);
    if (!p) return;
    const clean = text.trim().slice(0, 90);
    if (!clean) return;
    this.chat.push({
      id: this.nextId('chat'),
      sender: p.name,
      text: clean,
      timestamp: Date.now(),
    });
    if (this.chat.length > 16) this.chat.shift();
  }

  public respawnPlayer(id: string): void {
    const p = this.players.get(id);
    if (!p || p.alive) return;
    this.resetPlayerOnBeach(p);
  }

  private pushFeed(text: string, kind: KillFeedEntry['kind']): void {
    this.killFeed.unshift({
      id: this.nextId('kf'),
      text,
      kind,
      timestamp: Date.now(),
    });
    if (this.killFeed.length > 8) this.killFeed.pop();
  }

  private collectBag(p: PlayerState, bag: LootBag): void {
    for (const [k, v] of Object.entries(bag.resources)) {
      const key = k as keyof InventoryResources;
      p.resources[key] = (p.resources[key] || 0) + (v || 0);
    }
  }

  public tick(dt: number): void {
    const now = Date.now();

    // Check server wipe timer
    if (now >= this.wipeAt) {
      this.resetWorld(true);
      return;
    }

    const elapsedSec = (now - this.worldStartTime) / 1000;
    const dayTime = (elapsedSec % DAY_CYCLE_SECONDS) / DAY_CYCLE_SECONDS;
    const isNight = dayTime > 0.65 && dayTime < 0.96;

    // 1. Update Bots AI
    this.updateBots(now);

    // 2. Update Players movement, survival stats, and actions
    for (const p of this.players.values()) {
      if (!p.alive) {
        if (p.isBot && now >= p.respawnAt) {
          this.resetPlayerOnBeach(p);
        }
        continue;
      }

      const input = this.inputs.get(p.id) || { moveX: 0, moveY: 0, angle: p.angle, attacking: false };
      p.angle = input.angle;

      const speed = p.nearWater ? 145 : 210;
      p.vx = input.moveX * speed;
      p.vy = input.moveY * speed;
      p.x = Math.max(40, Math.min(WORLD_SIZE - 40, p.x + p.vx * dt));
      p.y = Math.max(40, Math.min(WORLD_SIZE - 40, p.y + p.vy * dt));

      // Keep inside ocean border
      const distCenter = Math.hypot(p.x - ISLAND_CENTER, p.y - ISLAND_CENTER);
      if (distCenter > ISLAND_RADIUS + 42) {
        const scale = (ISLAND_RADIUS + 42) / distCenter;
        p.x = ISLAND_CENTER + (p.x - ISLAND_CENTER) * scale;
        p.y = ISLAND_CENTER + (p.y - ISLAND_CENTER) * scale;
      }
      p.nearWater = distCenter > ISLAND_RADIUS - 25;

      // Collide softly with solid buildings & resource nodes
      this.resolveEntityCollisions(p, 16);

      // Auto-loot nearby bags when stepping right onto them
      for (let i = this.lootBags.length - 1; i >= 0; i--) {
        const bag = this.lootBags[i];
        if (Math.hypot(bag.x - p.x, bag.y - p.y) < 30) {
          this.collectBag(p, bag);
          this.lootBags.splice(i, 1);
        }
      }

      // Check proximity to Workbenches, Campfires, Monuments
      let nearWb = false;
      let nearFire = false;
      for (const b of this.buildings) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (b.type === 'workbench' && d < 125) nearWb = true;
        if (b.type === 'campfire' && d < 130) nearFire = true;
      }
      const mon = this.isInsideMonument(p.x, p.y, 0);
      if (mon) nearWb = true; // Monuments have public workbenches!
      p.nearWorkbench = nearWb;
      p.nearCampfire = nearFire;
      p.inMonument = mon ? mon.name : null;

      // Cook raw meat near campfire automatically
      if (nearFire && p.resources.meat > 0 && Math.random() < dt * 0.65) {
        p.resources.meat -= 1;
        p.resources.cookedMeat += 1;
      }

      // Survival Vitals Simulation
      p.hunger = Math.max(0, p.hunger - dt * 0.34);
      p.thirst = Math.max(0, p.thirst - dt * 0.45);
      if (p.nearWater) {
        p.thirst = Math.min(100, p.thirst + dt * 4.5);
      }

      // Temperature
      const ambientTemp = isNight ? 20 : 66;
      const fireBonus = nearFire ? 45 : 0;
      const torchBonus = p.activeItem === 'torch' ? 28 : 0;
      const suitBonus = p.hasAntiRad ? 18 : 0;
      const waterPenalty = p.nearWater ? -18 : 0;
      const targetTemp = Math.max(5, Math.min(95, ambientTemp + fireBonus + torchBonus + suitBonus + waterPenalty));
      p.temperature += (targetTemp - p.temperature) * Math.min(1, dt * 0.35);

      // Radiation
      if (mon) {
        const radGain = mon.radStrength * (p.hasAntiRad ? 0.2 : 1.0);
        p.radiation = Math.min(100, p.radiation + radGain * dt);
      } else {
        p.radiation = Math.max(0, p.radiation - dt * 3.5);
      }

      // Environmental HP drain or regen
      if (p.hunger <= 0 || p.thirst <= 0) {
        p.hp -= dt * 2.2;
      }
      if (p.temperature < 22) {
        p.hp -= dt * 2.5;
      }
      if (p.radiation > 30) {
        p.hp -= dt * ((p.radiation - 25) * 0.08);
      }
      if (p.hunger > 55 && p.thirst > 45 && p.temperature >= 35 && p.radiation < 20 && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + dt * 1.4);
      }

      if (p.hp <= 0) {
        this.killPlayer(p, null, 'остров не пощадил');
        continue;
      }

      // Attack / Gather / Fire
      if (input.attacking) {
        this.performPlayerAttack(p, now);
      }
    }

    // 3. Update Wildlife
    this.updateWildlife(now, dt);

    // 4. Update Projectiles
    this.updateProjectiles(now, dt);

    // 5. Update Explosives (C4)
    this.updateExplosives(now);

    // 6. Clean expired loot bags & respawn depleted nodes/animals
    for (let i = this.lootBags.length - 1; i >= 0; i--) {
      if (now >= this.lootBags[i].expiresAt) this.lootBags.splice(i, 1);
    }

    if (this.nodes.length < 130 && Math.random() < dt * 0.8) {
      const pool: NodeKind[] = ['tree', 'tree', 'stone', 'metal', 'sulfur', 'bush', 'barrel', 'crate_rad'];
      this.spawnResourceNode(pool[Math.floor(Math.random() * pool.length)]);
    }
    if (this.wildlife.length < 9 && Math.random() < dt * 0.15) {
      this.spawnAnimal(Math.random() < 0.6 ? 'boar' : 'wolf');
    }
  }

  private resolveEntityCollisions(ent: { x: number; y: number; id?: string }, radius: number): void {
    for (const node of this.nodes) {
      if (node.kind === 'bush') continue;
      const dx = ent.x - node.x;
      const dy = ent.y - node.y;
      const minD = radius + node.radius * 0.72;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < minD) {
        const push = minD - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      }
    }
    for (const b of this.buildings) {
      if (b.type === 'campfire') continue;
      if (b.type === 'door' && (b.isOpen || b.ownerId === ent.id)) continue;
      const dx = ent.x - b.x;
      const dy = ent.y - b.y;
      const minD = radius + b.radius * 0.88;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < minD) {
        const push = minD - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      }
    }
  }

  private performPlayerAttack(p: PlayerState, now: number): void {
    const def = ITEM_CATALOG[p.activeItem];
    if (!def) return;
    if (now - p.lastSwingAt < def.cooldownMs) return;
    p.lastSwingAt = now;

    // Explosive C4 placement
    if (p.activeItem === 'c4') {
      if (p.c4Count <= 0) {
        p.activeItem = 'rock';
        return;
      }
      p.c4Count -= 1;
      const cx = p.x + Math.cos(p.angle) * 52;
      const cy = p.y + Math.sin(p.angle) * 52;
      this.explosives.push({
        id: this.nextId('c4'),
        ownerId: p.id,
        x: cx,
        y: cy,
        detonateAt: now + 2600,
      });
      if (p.c4Count === 0) {
        p.ownedItems = p.ownedItems.filter((item) => item !== 'c4');
        p.activeItem = 'rock';
      }
      return;
    }

    // Ranged weapons
    if (p.activeItem === 'bow' || p.activeItem === 'smg' || p.activeItem === 'ak') {
      if ((p.activeItem === 'smg' || p.activeItem === 'ak') && p.resources.ammo <= 0) {
        // Fallback to rock if out of ammo? No, just click dry unless bow
        return;
      }
      if (p.activeItem === 'smg' || p.activeItem === 'ak') {
        p.resources.ammo -= 1;
      }
      const speed = p.activeItem === 'bow' ? 620 : 880;
      const spread = (Math.random() - 0.5) * (p.activeItem === 'smg' ? 0.14 : 0.05);
      const a = p.angle + spread;
      this.projectiles.push({
        id: this.nextId('prj'),
        ownerId: p.id,
        kind: p.activeItem === 'bow' ? 'arrow' : 'bullet',
        x: p.x + Math.cos(a) * 22,
        y: p.y + Math.sin(a) * 22,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        damage: def.damage,
        expiresAt: now + (def.range / speed) * 1000,
      });
      return;
    }

    // Melee & Gathering Swing
    const reach = def.range;
    const hitX = p.x + Math.cos(p.angle) * (reach * 0.6);
    const hitY = p.y + Math.sin(p.angle) * (reach * 0.6);

    // 1. Hit Resource Nodes
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      if (Math.hypot(node.x - hitX, node.y - hitY) <= node.radius + reach * 0.65) {
        const power = Math.max(8, def.gatherPower);
        node.hp -= power;
        node.hitFlashUntil = now + 110;
        this.grantGatherYield(p, node.kind, power, node.hp <= 0);
        if (!p.isBot) {
          this.eventSink({ type: 'event', kind: 'hit', x: node.x, y: node.y });
        }
        if (node.hp <= 0) {
          this.nodes.splice(i, 1);
        }
        return;
      }
    }

    // 2. Hit Wildlife
    for (let i = this.wildlife.length - 1; i >= 0; i--) {
      const ani = this.wildlife[i];
      if (Math.hypot(ani.x - hitX, ani.y - hitY) <= 26 + reach * 0.55) {
        ani.hp -= def.damage;
        ani.hitFlashUntil = now + 130;
        if (ani.kind === 'boar') ani.state = 'flee';
        else ani.state = 'chase';
        if (ani.hp <= 0) {
          p.resources.meat += ani.kind === 'boar' ? 3 : 2;
          p.resources.cloth += ani.kind === 'boar' ? 8 : 12;
          this.wildlife.splice(i, 1);
        }
        return;
      }
    }

    // 3. Hit Rival Players
    for (const target of this.players.values()) {
      if (target.id === p.id || !target.alive) continue;
      if (Math.hypot(target.x - hitX, target.y - hitY) <= 22 + reach * 0.55) {
        this.damagePlayer(target, def.damage, p);
        return;
      }
    }

    // 4. Hit Enemy Buildings (weak melee damage unless wooden)
    for (let i = this.buildings.length - 1; i >= 0; i--) {
      const b = this.buildings[i];
      if (b.ownerId === p.id) continue;
      if (Math.hypot(b.x - hitX, b.y - hitY) <= b.radius + reach * 0.5) {
        const dmg = b.type === 'wood_wall' || b.type === 'crate' || b.type === 'campfire' ? def.damage * 0.75 : 4;
        b.hp -= dmg;
        b.hitFlashUntil = now + 110;
        if (b.hp <= 0) {
          this.destroyBuilding(i, p);
        }
        return;
      }
    }
  }

  private grantGatherYield(p: PlayerState, kind: NodeKind, power: number, destroyed: boolean): void {
    const mult = power >= 25 ? 1.5 : 1;
    if (kind === 'tree') {
      p.resources.wood += Math.round(7 * mult) + (destroyed ? 12 : 0);
    } else if (kind === 'stone') {
      p.resources.stone += Math.round(6 * mult) + (destroyed ? 10 : 0);
    } else if (kind === 'metal') {
      p.resources.metal += Math.round(5 * mult) + (destroyed ? 9 : 0);
    } else if (kind === 'sulfur') {
      p.resources.sulfur += Math.round(5 * mult) + (destroyed ? 9 : 0);
    } else if (kind === 'bush') {
      p.resources.berries += destroyed ? 3 : 1;
      p.resources.cloth += destroyed ? 7 : 3;
    } else if (kind === 'barrel' && destroyed) {
      p.resources.scrap += 12 + Math.floor(Math.random() * 10);
      p.resources.metal += 6;
      p.resources.ammo += 8;
    } else if (kind === 'crate_rad' && destroyed) {
      p.resources.scrap += 22 + Math.floor(Math.random() * 16);
      p.resources.metal += 16;
      p.resources.sulfur += 14;
      p.resources.ammo += 18;
      p.medkitCount += 1;
      this.pushFeed(`${p.name} вскрыл военный ящик в монументе!`, 'loot');
    }
  }

  private damagePlayer(target: PlayerState, rawDamage: number, attacker: PlayerState | null): void {
    const mitigation = 1 - Math.min(0.45, target.armor / 100);
    const dmg = Math.max(2, Math.round(rawDamage * mitigation));
    target.hp -= dmg;
    target.hitFlashUntil = Date.now() + 140;
    if (!target.isBot) {
      this.eventSink({ type: 'event', kind: 'hurt', x: target.x, y: target.y });
    }
    if (target.hp <= 0) {
      this.killPlayer(target, attacker, attacker ? `убит игроком ${attacker.name}` : 'погиб');
    }
  }

  private killPlayer(victim: PlayerState, attacker: PlayerState | null, reason: string): void {
    victim.alive = false;
    victim.hp = 0;
    victim.deaths += 1;
    victim.respawnAt = Date.now() + 14000;

    if (attacker && attacker.id !== victim.id) {
      attacker.kills += 1;
      this.pushFeed(`${attacker.name} убил ${victim.name}`, 'pvp');
    } else {
      this.pushFeed(`${victim.name}: ${reason}`, 'pvp');
    }

    // Drop half of resources in a loot bag
    const drop: Partial<InventoryResources> = {
      wood: Math.floor(victim.resources.wood * 0.5),
      stone: Math.floor(victim.resources.stone * 0.5),
      metal: Math.floor(victim.resources.metal * 0.6),
      sulfur: Math.floor(victim.resources.sulfur * 0.6),
      scrap: Math.floor(victim.resources.scrap * 0.65),
      cloth: Math.floor(victim.resources.cloth * 0.5),
      cookedMeat: victim.resources.cookedMeat,
      ammo: Math.floor(victim.resources.ammo * 0.6),
    };
    this.lootBags.push({
      id: this.nextId('bag'),
      label: `Рюкзак: ${victim.name}`,
      x: victim.x,
      y: victim.y,
      resources: drop,
      expiresAt: Date.now() + 120000,
    });
  }

  private destroyBuilding(index: number, attacker: PlayerState | null): void {
    const b = this.buildings[index];
    this.buildings.splice(index, 1);

    if (b.type === 'crate') {
      this.lootBags.push({
        id: this.nextId('bag'),
        label: `Трофеи базы (${b.ownerName})`,
        x: b.x,
        y: b.y,
        resources: {
          scrap: 24,
          metal: 28,
          sulfur: 22,
          ammo: 16,
          wood: 45,
        },
        expiresAt: Date.now() + 120000,
      });
    }
    if (attacker && b.ownerId !== attacker.id) {
      this.pushFeed(`${attacker.name} пробил ${BUILD_CATALOG[b.type].name} (${b.ownerName})!`, 'raid');
    }
  }

  private updateProjectiles(now: number, dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const prj = this.projectiles[i];
      prj.x += prj.vx * dt;
      prj.y += prj.vy * dt;

      if (now >= prj.expiresAt || prj.x < 0 || prj.x > WORLD_SIZE || prj.y < 0 || prj.y > WORLD_SIZE) {
        this.projectiles.splice(i, 1);
        continue;
      }

      let hit = false;
      // Hit Players
      for (const p of this.players.values()) {
        if (!p.alive || p.id === prj.ownerId) continue;
        if (Math.hypot(p.x - prj.x, p.y - prj.y) < 18) {
          const attacker = this.players.get(prj.ownerId) || null;
          this.damagePlayer(p, prj.damage, attacker);
          hit = true;
          break;
        }
      }
      if (hit) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Hit Wildlife
      for (let j = this.wildlife.length - 1; j >= 0; j--) {
        const ani = this.wildlife[j];
        if (Math.hypot(ani.x - prj.x, ani.y - prj.y) < 20) {
          ani.hp -= prj.damage;
          ani.hitFlashUntil = now + 120;
          ani.state = ani.kind === 'boar' ? 'flee' : 'chase';
          if (ani.hp <= 0) {
            const owner = this.players.get(prj.ownerId);
            if (owner) {
              owner.resources.meat += 3;
              owner.resources.cloth += 10;
            }
            this.wildlife.splice(j, 1);
          }
          hit = true;
          break;
        }
      }
      if (hit) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Hit Buildings
      for (const b of this.buildings) {
        if (b.type === 'campfire') continue;
        if (b.type === 'door' && b.isOpen) continue;
        if (Math.hypot(b.x - prj.x, b.y - prj.y) < b.radius) {
          b.hp -= 3;
          b.hitFlashUntil = now + 80;
          hit = true;
          break;
        }
      }
      if (hit) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateExplosives(now: number): void {
    for (let i = this.explosives.length - 1; i >= 0; i--) {
      const exp = this.explosives[i];
      if (now < exp.detonateAt) continue;
      this.explosives.splice(i, 1);

      const owner = this.players.get(exp.ownerId) || null;
      const blastRadius = 128;

      this.eventSink({
        type: 'event',
        kind: 'explosion',
        x: exp.x,
        y: exp.y,
        message: 'Прогремел взрыв C4!',
      });

      for (let j = this.buildings.length - 1; j >= 0; j--) {
        const b = this.buildings[j];
        const d = Math.hypot(b.x - exp.x, b.y - exp.y);
        if (d <= blastRadius) {
          const falloff = Math.max(0.45, 1 - d / (blastRadius * 1.3));
          b.hp -= Math.round(280 * falloff);
          b.hitFlashUntil = now + 180;
          if (b.hp <= 0) {
            this.destroyBuilding(j, owner);
          }
        }
      }

      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const d = Math.hypot(p.x - exp.x, p.y - exp.y);
        if (d <= blastRadius) {
          this.damagePlayer(p, Math.round(75 * (1 - d / (blastRadius * 1.2))), owner);
        }
      }
    }
  }

  private updateWildlife(now: number, dt: number): void {
    for (const ani of this.wildlife) {
      let nearestPlayer: PlayerState | null = null;
      let nearestDist = 260;
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const d = Math.hypot(p.x - ani.x, p.y - ani.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestPlayer = p;
        }
      }

      if (ani.kind === 'wolf' && nearestPlayer) {
        const dx = nearestPlayer.x - ani.x;
        const dy = nearestPlayer.y - ani.y;
        ani.angle = Math.atan2(dy, dx);
        if (nearestDist < 34) {
          if (ani.state !== 'windup') {
            ani.state = 'windup';
            ani.windupUntil = now + 420;
          } else if (now >= ani.windupUntil) {
            this.damagePlayer(nearestPlayer, 14, null);
            ani.windupUntil = now + 950;
          }
          ani.vx = 0;
          ani.vy = 0;
        } else {
          ani.state = 'chase';
          const spd = 148;
          ani.vx = Math.cos(ani.angle) * spd;
          ani.vy = Math.sin(ani.angle) * spd;
        }
      } else if (ani.kind === 'boar' && ani.state === 'flee' && nearestPlayer) {
        ani.angle = Math.atan2(ani.y - nearestPlayer.y, ani.x - nearestPlayer.x);
        ani.vx = Math.cos(ani.angle) * 155;
        ani.vy = Math.sin(ani.angle) * 155;
        if (nearestDist > 230) ani.state = 'wander';
      } else {
        if (Math.random() < dt * 0.7) {
          ani.angle += (Math.random() - 0.5) * 2.2;
        }
        ani.vx = Math.cos(ani.angle) * 55;
        ani.vy = Math.sin(ani.angle) * 55;
      }

      ani.x += ani.vx * dt;
      ani.y += ani.vy * dt;
      const dC = Math.hypot(ani.x - ISLAND_CENTER, ani.y - ISLAND_CENTER);
      if (dC > ISLAND_RADIUS - 70) {
        ani.angle = Math.atan2(ISLAND_CENTER - ani.y, ISLAND_CENTER - ani.x);
        ani.x += Math.cos(ani.angle) * 4;
        ani.y += Math.sin(ani.angle) * 4;
      }
    }
  }

  private updateBots(now: number): void {
    for (const p of this.players.values()) {
      if (!p.isBot || !p.alive) continue;
      const mem = this.botMem.get(p.id);
      if (!mem) continue;

      // Heal if low
      if (p.hp < 55 && p.bandageCount > 0) this.consume(p.id, 'bandage');
      if (p.hunger < 50 && p.resources.berries > 0) this.consume(p.id, 'berries');

      // Upgrade gear when rich enough
      if (!p.ownedItems.includes('hatchet') && p.resources.wood >= 35 && p.resources.stone >= 25) {
        this.craftItem(p.id, 'hatchet');
      } else if (!p.ownedItems.includes('spear') && p.resources.wood >= 50 && p.resources.stone >= 15) {
        this.craftItem(p.id, 'spear');
      } else if (!p.ownedItems.includes('bow') && p.resources.wood >= 60 && p.resources.cloth >= 20) {
        this.craftItem(p.id, 'bow');
      }

      // Build small base once
      if (!mem.hasBuiltBase && p.resources.wood >= 90 && !this.isInsideMonument(p.x, p.y, 40)) {
        mem.hasBuiltBase = true;
        this.buildPiece(p.id, 'wood_wall', p.x - 44, p.y - 44);
        this.buildPiece(p.id, 'crate', p.x, p.y - 44);
        this.buildPiece(p.id, 'campfire', p.x + 36, p.y);
      }

      // Find nearest hostile target (human or another bot)
      let enemy: PlayerState | null = null;
      let enemyDist = 310;
      for (const other of this.players.values()) {
        if (other.id === p.id || !other.alive) continue;
        const d = Math.hypot(other.x - p.x, other.y - p.y);
        if (d < enemyDist) {
          enemyDist = d;
          enemy = other;
        }
      }

      if (enemy) {
        const angle = Math.atan2(enemy.y - p.y, enemy.x - p.x);
        if (p.ownedItems.includes('bow') && enemyDist > 110) {
          p.activeItem = 'bow';
          const strafe = enemyDist < 180 ? -0.5 : 0.7;
          this.setInput(p.id, Math.cos(angle) * strafe, Math.sin(angle) * strafe, angle + (Math.random() - 0.5) * 0.14, true);
        } else {
          p.activeItem = p.ownedItems.includes('spear') ? 'spear' : 'rock';
          this.setInput(p.id, Math.cos(angle) * 0.85, Math.sin(angle) * 0.85, angle, enemyDist < 75);
        }
        continue;
      }

      // Otherwise gather nearest node
      let nearestNode: ResourceNode | null = null;
      let nodeDist = 260;
      for (const n of this.nodes) {
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d < nodeDist) {
          nodeDist = d;
          nearestNode = n;
        }
      }

      if (nearestNode) {
        const a = Math.atan2(nearestNode.y - p.y, nearestNode.x - p.x);
        this.setInput(p.id, Math.cos(a) * 0.72, Math.sin(a) * 0.72, a, nodeDist < nearestNode.radius + 45);
      } else {
        if (now >= mem.nextDecisionAt) {
          mem.wanderAngle += (Math.random() - 0.5) * 2.1;
          mem.nextDecisionAt = now + 2200 + Math.random() * 1800;
        }
        const dC = Math.hypot(p.x - ISLAND_CENTER, p.y - ISLAND_CENTER);
        if (dC > ISLAND_RADIUS - 180) {
          mem.wanderAngle = Math.atan2(ISLAND_CENTER - p.y, ISLAND_CENTER - p.x);
        }
        this.setInput(p.id, Math.cos(mem.wanderAngle) * 0.65, Math.sin(mem.wanderAngle) * 0.65, mem.wanderAngle, false);
      }
    }
  }

  public getSnapshot(): WorldSnapshot {
    const now = Date.now();
    const elapsedSec = (now - this.worldStartTime) / 1000;
    const dayTime = (elapsedSec % DAY_CYCLE_SECONDS) / DAY_CYCLE_SECONDS;
    const dayCount = Math.floor(elapsedSec / DAY_CYCLE_SECONDS) + 1;
    const wipeSecondsLeft = Math.max(0, Math.ceil((this.wipeAt - now) / 1000));
    const onlineHumans = Array.from(this.players.values()).filter((p) => !p.isBot).length;

    return {
      serverTime: now,
      dayTime,
      dayCount,
      wipeSecondsLeft,
      onlineHumans,
      monuments: this.monuments,
      players: Array.from(this.players.values()),
      nodes: this.nodes,
      wildlife: this.wildlife,
      buildings: this.buildings,
      projectiles: this.projectiles,
      explosives: this.explosives,
      lootBags: this.lootBags,
      killFeed: this.killFeed,
      chat: this.chat,
    };
  }
}
