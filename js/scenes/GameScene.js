class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  create() {
    this.WORLD_W = GAME_DATA.WORLD_W;
    this.WORLD_H = GAME_DATA.WORLD_H;
    this.pathY = GAME_DATA.PATH_Y;

    this.physics.world.setBounds(0, 0, this.WORLD_W, this.WORLD_H);
    this.cameras.main.setBounds(0, 0, this.WORLD_W, this.WORLD_H);

    this.uiBusy = false;
    this.solvedObstacles = new Set();
    this.triggeredCheckpoints = new Set();
    this.heartsCollected = 0;
    this.heartsTotal = GAME_DATA.HEARTS.length;
    this.stepTimer = 0;
    this.lettersCollected = 0;
    this.questState = 'idle';   // idle → active → hasItem → done
    this.pendingQuestBonus = false;

    this.createAnimations();
    this.createWorld();
    this.createHearts();
    this.createLetters();
    this.createPlayer();
    this.createNPCs();
    this.createObstacles();
    this.createCheckpoints();
    this.createQuestItem();
    this.createInput();

    this.eHint = this.add.text(0, 0, '[E]', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0.5).setDepth(50).setVisible(false);

    this.game.events.on('answer-submitted', this.handleAnswer, this);
    this.game.events.on('ui-close', this.onUIClose, this);
    this.game.events.on('minigame-result', this.handleMinigameResult, this);

    this.physics.add.overlap(this.player, this.questItemSpr, () => {
      if (!this.uiBusy && this.questItemSpr.active) this.pickupQuestItem();
    });

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.game.events.emit('hearts-update', { collected: 0, total: this.heartsTotal });
    this.currentZoneIdx = -1;
  }

  createAnimations() {
    const dirs = [
      { key: 'down', start: 0 },
      { key: 'left', start: 4 },
      { key: 'right', start: 8 },
      { key: 'up', start: 12 }
    ];
    const textures = ['player', 'boyfriend', 'npc_0', 'npc_1', 'npc_2', 'npc_3', 'npc_4', 'npc_5', 'npc_dragon', 'npc_fairy'];
    textures.forEach(tex => {
      dirs.forEach(d => {
        const k = `${tex}_walk_${d.key}`;
        if (!this.anims.exists(k)) {
          this.anims.create({
            key: k,
            frames: this.anims.generateFrameNumbers(tex, { start: d.start, end: d.start + 3 }),
            frameRate: 8,
            repeat: -1
          });
        }
        const ik = `${tex}_idle_${d.key}`;
        if (!this.anims.exists(ik)) {
          this.anims.create({
            key: ik,
            frames: [{ key: tex, frame: d.start }],
            frameRate: 1
          });
        }
      });
    });
  }

  // ---- World ----
  createWorld() {
    // Per-zone ground tiles
    GAME_DATA.ZONES.forEach((zone, i) => {
      const w = zone.xEnd - zone.xStart;
      let tileKey = 'tile_grass';
      if (i === 1) tileKey = 'tile_flower_grass';
      else if (i === 2) tileKey = 'tile_dark_grass';
      else if (i === 3) tileKey = 'tile_sand';
      else if (i === 4) tileKey = 'tile_stone_ground';
      this.add.tileSprite(zone.xStart, 0, w, this.WORLD_H, tileKey).setOrigin(0, 0);

      if (zone.tint) {
        this.add.rectangle(zone.xStart, 0, w, this.WORLD_H, zone.tint, 0.12).setOrigin(0, 0);
      }
    });

    // Per-zone main path
    GAME_DATA.ZONES.forEach((zone) => {
      const w = zone.xEnd - zone.xStart;
      this.add.tileSprite(zone.xStart, this.pathY - 48, w, 96, zone.pathTile).setOrigin(0, 0);
    });

    // River banks in zone 4
    const riverZone = GAME_DATA.ZONES[3];
    this.add.tileSprite(riverZone.xStart, this.pathY - 200, riverZone.xEnd - riverZone.xStart, 80, 'tile_water').setOrigin(0, 0);
    this.add.tileSprite(riverZone.xStart, this.pathY + 80, riverZone.xEnd - riverZone.xStart, 80, 'tile_water').setOrigin(0, 0);
    // Lilies floating
    for (let x = riverZone.xStart + 80; x < riverZone.xEnd; x += 140) {
      this.add.image(x, this.pathY - 170, 'lily').setOrigin(0.5);
      this.add.image(x + 60, this.pathY + 110, 'lily').setOrigin(0.5);
    }

    this.staticCol = this.physics.add.staticGroup();

    // === Zone 1: Village (dense) ===
    const z1 = GAME_DATA.ZONES[0];
    // Houses at nice spots
    [[250, 380], [600, 400], [950, 380], [1350, 400], [1750, 380], [2150, 400], [2500, 380]].forEach(([x, y]) => this.placeHouse(x, y));
    [[350, 860], [800, 880], [1250, 860], [1700, 880], [2200, 860]].forEach(([x, y]) => this.placeHouse(x, y));
    // Wells
    this.placeWell(450, 520);
    this.placeWell(2300, 770);
    // Market stalls cluster around x=1200
    ['stall_red', 'stall_yellow', 'stall_blue', 'stall_red'].forEach((k, i) => {
      this.add.image(1150 + i * 60, 780, k).setOrigin(0.5, 1);
    });
    // Cat + dog/chicken vibe
    this.add.image(200, 760, 'cat').setOrigin(0.5, 1);
    this.add.image(1900, 540, 'cat').setOrigin(0.5, 1);
    this.scatterTrees(z1.xStart + 20, 100, z1.xEnd - 20, 'tree', 28);
    this.scatterFlowers(z1.xStart + 20, 100, z1.xEnd - 20, 25);
    this.scatterBush(z1.xStart + 20, 100, z1.xEnd - 20, 10);

    // Arch at zone 1→2 transition
    this.add.image(2700, this.pathY - 50, 'arch').setOrigin(0.5, 0.9);

    // === Zone 2: Flower Meadow ===
    const z2 = GAME_DATA.ZONES[1];
    this.scatterTrees(z2.xStart + 40, 100, z2.xEnd - 40, 'tree', 16);
    this.scatterFlowers(z2.xStart, 80, z2.xEnd, 140); // lots of flowers
    this.scatterBush(z2.xStart, 100, z2.xEnd, 14);
    // 2 ponds
    this.makePond(3200, 840, 160, 70);
    this.makePond(4200, 480, 140, 60);
    // Decorative arches mid-zone
    this.add.image(3600, this.pathY - 50, 'arch').setOrigin(0.5, 0.9).setAlpha(0.85);
    // Floating butterflies (particles)
    this.add.particles(3900, 600, 'sparkle', {
      x: { min: z2.xStart, max: z2.xEnd },
      y: { min: 150, max: 1100 },
      speedX: { min: -15, max: 15 },
      speedY: { min: -15, max: 15 },
      lifespan: 4000,
      scale: { start: 1.2, end: 0.5 },
      alpha: { start: 0.9, end: 0 },
      quantity: 1,
      frequency: 200,
      tint: [0xff80c0, 0xffb0e0, 0xffd24a]
    });

    // === Zone 3: Dark Forest ===
    const z3 = GAME_DATA.ZONES[2];
    this.scatterTrees(z3.xStart + 20, 80, z3.xEnd - 20, 'dark_tree', 40);
    this.scatterTrees(z3.xStart + 20, 80, z3.xEnd - 20, 'tree', 8);
    // Mushrooms
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(z3.xStart + 10, z3.xEnd - 10);
      const y = Phaser.Math.Between(100, 1200);
      if (Math.abs(y - this.pathY) < 80) continue;
      this.add.image(x, y, 'mushroom').setOrigin(0.5, 1);
    }
    // Campfires with glow (2)
    [5600, 6500].forEach((fx) => {
      this.add.image(fx, 800, 'campfire').setOrigin(0.5, 1);
      const fireGlow = this.add.circle(fx, 790, 50, 0xff8030, 0.2);
      this.tweens.add({ targets: fireGlow, alpha: 0.38, scale: 1.2, duration: 500, yoyo: true, repeat: -1 });
    });
    this.scatterBush(z3.xStart, 100, z3.xEnd, 16);

    // === Zone 4: River Bank ===
    const z4 = GAME_DATA.ZONES[3];
    this.scatterRocks(z4.xStart, 100, z4.xEnd, 28);
    this.scatterBush(z4.xStart, 100, z4.xEnd, 10);
    // Bridges (3 across the river)
    [7100, 7650, 8200].forEach((bx) => {
      const bridgeW = 140;
      this.add.tileSprite(bx, this.pathY - 50, bridgeW, 100, 'tile_bridge').setOrigin(0, 0);
      this.add.rectangle(bx, this.pathY - 52, bridgeW, 4, 0x5a3a18).setOrigin(0, 0);
      this.add.rectangle(bx, this.pathY + 48, bridgeW, 4, 0x5a3a18).setOrigin(0, 0);
    });
    // Decorative fish jumping
    this.add.particles(7600, this.pathY - 150, 'fish', {
      x: { min: z4.xStart + 100, max: z4.xEnd - 100 },
      y: this.pathY - 180,
      speedY: { min: -120, max: -60 },
      gravityY: 250,
      lifespan: 1500,
      scale: 1,
      quantity: 1,
      frequency: 1500
    });

    // === Zone 5: Castle Path ===
    const z5 = GAME_DATA.ZONES[4];
    this.scatterRocks(z5.xStart, 100, z5.xEnd - 400, 32);
    // Castle at far end
    this.add.image(10650, this.pathY - 210, 'castle').setOrigin(0.5, 0).setScale(1.2);
    // Snow particles
    this.add.particles(0, 0, 'sparkle', {
      x: { min: z5.xStart, max: z5.xEnd },
      y: { min: 0, max: 50 },
      speedY: { min: 20, max: 50 },
      lifespan: 8000,
      scale: { start: 0.8, end: 0.5 },
      alpha: { start: 0.8, end: 0 },
      quantity: 1,
      frequency: 150
    });
    this.scatterFlowers(z5.xStart, 100, z5.xEnd, 20);
    // A few houses like "ancient ruins"
    this.placeHouse(8750, 400);
    this.placeHouse(9400, 880);

    // Zone name labels (subtle)
    GAME_DATA.ZONES.forEach((zone) => {
      const cx = (zone.xStart + zone.xEnd) / 2;
      this.add.text(cx, 80, zone.name, {
        fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ffeecc',
        stroke: '#1a0a00', strokeThickness: 3
      }).setOrigin(0.5).setAlpha(0.35);
    });

    // World edges
    const mk = (x, y, w, h) => { const r = this.staticCol.create(x + w/2, y + h/2, null).setVisible(false); r.setSize(w, h).refreshBody(); };
    mk(0, 0, this.WORLD_W, 4);
    mk(0, this.WORLD_H - 4, this.WORLD_W, 4);
    mk(0, 0, 4, this.WORLD_H);
    mk(this.WORLD_W - 4, 0, 4, this.WORLD_H);
  }

  makePond(cx, cy, w, h) {
    this.add.ellipse(cx, cy, w, h, 0x4a80b8).setOrigin(0.5);
    this.add.ellipse(cx, cy, w - 10, h - 10, 0x60a0d0).setOrigin(0.5);
    this.add.image(cx - 30, cy, 'lily').setOrigin(0.5);
    this.add.image(cx + 20, cy - 10, 'lily').setOrigin(0.5);
  }

  placeHouse(x, y) {
    this.add.image(x, y, 'house').setOrigin(0.5, 1);
    const b = this.staticCol.create(x, y - 24, null).setVisible(false);
    b.setSize(76, 40).setOffset(-38, -20).refreshBody();
  }

  placeWell(x, y) {
    this.add.image(x, y, 'well').setOrigin(0.5, 0.8);
    const b = this.staticCol.create(x, y + 4, null).setVisible(false);
    b.setSize(30, 24).refreshBody();
  }

  scatterTrees(xStart, yStart, xEnd, texKey, count) {
    const avoidPath = (y) => (y < this.pathY - 80 || y > this.pathY + 80);
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 6) {
      const x = Phaser.Math.Between(xStart + 20, xEnd - 20);
      const y = Phaser.Math.Between(yStart, this.WORLD_H - 80);
      tries++;
      if (!avoidPath(y)) continue;
      const s = Phaser.Math.FloatBetween(0.85, 1.2);
      this.add.image(x, y, texKey).setOrigin(0.5, 0.9).setScale(s);
      const b = this.staticCol.create(x, y + 4, null).setVisible(false);
      b.setSize(18 * s, 14 * s).refreshBody();
      placed++;
    }
  }

  scatterFlowers(xStart, yStart, xEnd, count) {
    const keys = ['flower_pink', 'flower_yellow', 'flower_blue'];
    for (let i = 0; i < count; i++) {
      const x = Phaser.Math.Between(xStart, xEnd);
      const y = Phaser.Math.Between(yStart, this.WORLD_H - 40);
      if (Math.abs(y - this.pathY) < 55) continue;
      const key = Phaser.Utils.Array.GetRandom(keys);
      this.add.image(x, y, key).setOrigin(0.5, 1).setScale(Phaser.Math.FloatBetween(0.8, 1.4));
    }
  }

  scatterRocks(xStart, yStart, xEnd, count) {
    const avoidPath = (y) => (y < this.pathY - 80 || y > this.pathY + 80);
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 4) {
      const x = Phaser.Math.Between(xStart, xEnd);
      const y = Phaser.Math.Between(yStart, this.WORLD_H - 40);
      tries++;
      if (!avoidPath(y)) continue;
      const k = Math.random() > 0.5 ? 'rock_small' : 'rock_big';
      this.add.image(x, y, k).setOrigin(0.5, 1);
      const b = this.staticCol.create(x, y - 6, null).setVisible(false);
      const w = k === 'rock_big' ? 22 : 12;
      b.setSize(w, 8).refreshBody();
      placed++;
    }
  }

  scatterBush(xStart, yStart, xEnd, count) {
    const avoidPath = (y) => (y < this.pathY - 70 || y > this.pathY + 70);
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 4) {
      const x = Phaser.Math.Between(xStart, xEnd);
      const y = Phaser.Math.Between(yStart, this.WORLD_H - 40);
      tries++;
      if (!avoidPath(y)) continue;
      this.add.image(x, y, 'bush').setOrigin(0.5, 1);
      placed++;
    }
  }

  createLetters() {
    this.letterSprites = [];
    GAME_DATA.LETTERS.forEach((data, i) => {
      const spr = this.physics.add.image(data.x, data.y, 'letter').setScale(2.5);
      spr.body.setSize(14, 14);
      spr.body.setAllowGravity(false);
      spr.body.moves = false;
      spr.letterData = data;
      this.tweens.add({ targets: spr, y: data.y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: spr, angle: 8, duration: 700, yoyo: true, repeat: -1 });
      this.letterSprites.push(spr);
    });
  }

  collectLetter(spr) {
    if (!spr.active) return;
    spr.disableBody(true, true);
    this.lettersCollected++;
    window.SFX && SFX.pickup();
    const txt = this.add.text(spr.x, spr.y - 10, '💌 Письмо!', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 2
    }).setOrigin(0.5);
    this.tweens.add({ targets: txt, y: spr.y - 55, alpha: 0, duration: 1000, onComplete: () => txt.destroy() });
    this.game.events.emit('letter-collected', { count: this.lettersCollected, total: GAME_DATA.LETTERS.length });
    this.uiBusy = true;
    this.player.setVelocity(0, 0);
    this.game.events.emit('ui-dialogue', {
      speaker: 'Сева 💌',
      speakerColor: 0xff80c0,
      text: spr.letterData.text
    });
  }

  createQuestItem() {
    const q = GAME_DATA.QUEST;
    this.questItemSpr = this.physics.add.image(q.itemX, q.itemY, 'quest_item').setScale(2.5);
    this.questItemSpr.body.setSize(14, 12);
    this.questItemSpr.body.setAllowGravity(false);
    this.questItemSpr.body.moves = false;
    this.tweens.add({ targets: this.questItemSpr, y: q.itemY - 8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const label = this.add.text(q.itemX, q.itemY - 24, '?', {
      fontFamily: '"Press Start 2P"', fontSize: '14px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0.5);
    this.tweens.add({ targets: label, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
    this.questItemSpr.label = label;
  }

  onUIClose() {
    if (this.pendingQuestBonus) {
      this.pendingQuestBonus = false;
      const q = GAME_DATA.QUEST;
      this.time.delayedCall(300, () => {
        this.game.events.emit('ui-checkpoint', {
          id: 99, isFinal: false,
          date: q.bonusDate,
          memory: q.bonusMemory,
          video_url: '',
          boyfriend_message: q.bonusMessage
        });
      });
    } else {
      this.uiBusy = false;
    }
  }

  createHearts() {
    this.heartSprites = [];
    GAME_DATA.HEARTS.forEach((h, i) => {
      const sprite = this.physics.add.image(h.x, h.y, 'heart').setScale(2);
      sprite.body.setSize(12, 12);
      sprite.body.setAllowGravity(false);
      sprite.body.moves = false;
      sprite.heartId = i;
      this.tweens.add({ targets: sprite, y: h.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: sprite, alpha: 0.7, duration: 400, yoyo: true, repeat: -1 });
      this.heartSprites.push(sprite);
    });
  }

  createPlayer() {
    this.player = this.physics.add.sprite(120, this.pathY, 'player', 0);
    this.player.setCollideWorldBounds(true);
    this.player.setSize(14, 10).setOffset(5, 20);
    this.player.lastDir = 'down';
    this.physics.add.collider(this.player, this.staticCol);

    this.heartSprites.forEach(h => {
      this.physics.add.overlap(this.player, h, () => this.collectHeart(h));
    });
    this.letterSprites.forEach(spr => {
      this.physics.add.overlap(this.player, spr, () => {
        if (!this.uiBusy) this.collectLetter(spr);
      });
    });
  }

  collectHeart(heart) {
    if (!heart.active) return;
    heart.disableBody(true, true);
    this.heartsCollected++;
    window.SFX && SFX.pickup();
    this.add.particles(heart.x, heart.y, 'sparkle', {
      speed: { min: 40, max: 100 },
      lifespan: 600,
      scale: { start: 1.2, end: 0 },
      alpha: { start: 1, end: 0 },
      quantity: 6,
      emitting: false
    }).explode(8, heart.x, heart.y);
    const txt = this.add.text(heart.x, heart.y - 10, '+1 ❤', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ff80a0',
      stroke: '#1a0a00', strokeThickness: 2
    }).setOrigin(0.5);
    this.tweens.add({ targets: txt, y: heart.y - 50, alpha: 0, duration: 900, onComplete: () => txt.destroy() });
    this.game.events.emit('hearts-update', { collected: this.heartsCollected, total: this.heartsTotal });
  }

  createNPCs() {
    this.npcs = [];
    GAME_DATA.NPCS.forEach((data) => {
      const tex = data.texture || 'npc_0';
      const npc = this.physics.add.sprite(data.x, data.y, tex, 0);
      npc.setImmovable(true);
      npc.body.moves = false;
      npc.setSize(16, 12).setOffset(4, 20);
      npc.npcData = data;
      this.tweens.add({ targets: npc, y: data.y - 3, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const label = this.add.text(data.x, data.y - 38, data.name, {
        fontFamily: '"Press Start 2P"', fontSize: '8px', color: '#ffeecc',
        stroke: '#1a0a00', strokeThickness: 2
      }).setOrigin(0.5);
      npc.label = label;
      // Minigame badge (star above head if they have a game)
      if (data.minigame) {
        const star = this.add.text(data.x + 22, data.y - 40, '★', {
          fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffd24a',
          stroke: '#1a0a00', strokeThickness: 2
        }).setOrigin(0.5);
        this.tweens.add({ targets: star, scale: 1.3, duration: 500, yoyo: true, repeat: -1 });
        npc.star = star;
      }
      this.physics.add.collider(this.player, npc);
      this.npcs.push(npc);
    });
  }

  createObstacles() {
    this.obstacleNpcs = [];
    GAME_DATA.OBSTACLES.forEach((data) => {
      const npc = this.physics.add.sprite(data.x, data.y, 'boyfriend', 0);
      npc.setImmovable(true);
      npc.body.moves = false;
      npc.setSize(20, 16).setOffset(2, 16);
      npc.setScale(1.3);
      npc.obstacleData = data;
      npc.solved = false;
      const q = this.add.text(data.x, data.y - 44, '?', {
        fontFamily: '"Press Start 2P"', fontSize: '16px', color: '#ffd24a',
        stroke: '#1a0a00', strokeThickness: 3
      }).setOrigin(0.5);
      this.tweens.add({ targets: q, y: data.y - 50, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      npc.qMark = q;
      const hovHeart = this.add.image(data.x, data.y - 64, 'heart').setScale(1.3);
      this.tweens.add({ targets: hovHeart, y: data.y - 72, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      npc.hovHeart = hovHeart;
      const nameLabel = this.add.text(data.x, data.y - 28, 'Сева', {
        fontFamily: '"Press Start 2P"', fontSize: '9px', color: '#a0d0ff',
        stroke: '#1a0a00', strokeThickness: 2
      }).setOrigin(0.5);
      npc.nameLabel = nameLabel;
      this.physics.add.collider(this.player, npc);
      this.obstacleNpcs.push(npc);
    });
  }

  createCheckpoints() {
    this.checkpointZones = [];
    GAME_DATA.CHECKPOINTS.forEach((cp) => {
      const glow = this.add.image(cp.x, cp.y + 20, 'checkpoint_glow').setScale(1.5);
      this.tweens.add({ targets: glow, scaleX: 1.8, scaleY: 1.8, alpha: 0.6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.add.particles(cp.x, cp.y + 10, 'heart', {
        speedY: { min: -30, max: -60 },
        speedX: { min: -10, max: 10 },
        lifespan: 1800,
        scale: { start: 1, end: 0.2 },
        alpha: { start: 1, end: 0 },
        frequency: 600,
        quantity: 1
      });

      const bx = cp.x, by = cp.y - 50;
      const bf = this.physics.add.sprite(bx, by, 'boyfriend', 0);
      bf.setImmovable(true);
      bf.body.moves = false;
      bf.setSize(14, 12).setOffset(5, 18);
      const hovHeart = this.add.image(bx, by - 28, 'heart').setScale(1.5);
      this.tweens.add({ targets: hovHeart, y: by - 36, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      bf.hovHeart = hovHeart;
      const nameLabel = this.add.text(bx, by - 44, 'Сева ❤', {
        fontFamily: '"Press Start 2P"', fontSize: '9px', color: '#a0d0ff',
        stroke: '#1a0a00', strokeThickness: 2
      }).setOrigin(0.5);
      bf.cpData = cp;
      this.physics.add.collider(this.player, bf);

      const zone = this.add.zone(cp.x, cp.y, 140, 140);
      this.physics.add.existing(zone, true);
      zone.cpData = cp;
      zone.boyfriend = bf;
      this.physics.add.overlap(this.player, zone, () => this.enterCheckpoint(zone));
      this.checkpointZones.push(zone);
    });
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E,SPACE,ENTER');
    this.keys.E.on('down', () => this.tryInteractNPC());

    this.touchTarget = null;
    // Resume audio on first keypress
    this.input.keyboard.once('keydown', () => { if (window.SFX) SFX.step(); });
  }

  enterCheckpoint(zone) {
    if (this.uiBusy) return;
    if (this.triggeredCheckpoints.has(zone.cpData.id)) return;
    this.triggeredCheckpoints.add(zone.cpData.id);
    this.uiBusy = true;
    this.player.setVelocity(0, 0);
    window.SFX && SFX.bonus();
    const payload = Object.assign({}, zone.cpData, {
      isFinal: zone.cpData.id === 4,
      heartsCollected: this.heartsCollected,
      heartsTotal: this.heartsTotal
    });
    this.game.events.emit('ui-checkpoint', payload);
  }

  tryInteractNPC() {
    if (this.uiBusy) return;
    let nearest = null, best = 70;
    this.npcs.forEach(npc => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y);
      if (d < best) { best = d; nearest = npc; }
    });
    let nearestObst = null, bestO = 90;
    this.obstacleNpcs.forEach(npc => {
      if (npc.solved) return;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y);
      if (d < bestO) { bestO = d; nearestObst = npc; }
    });
    if (nearestObst) {
      this.uiBusy = true;
      this.player.setVelocity(0, 0);
      this.currentObstacle = nearestObst;
      window.SFX && SFX.talk();
      this.game.events.emit('ui-question', nearestObst.obstacleData);
      return;
    }
    if (nearest) {
      if (nearest.npcData.isQuestGiver) {
        this.handleQuestNpc(nearest);
        return;
      }
      const data = nearest.npcData;
      const lines = data.lines || [data.line || '???'];
      if (nearest.lineIdx === undefined) nearest.lineIdx = 0;
      const text = lines[nearest.lineIdx];
      nearest.lineIdx = Math.min(nearest.lineIdx + 1, lines.length - 1);
      this.uiBusy = true;
      this.player.setVelocity(0, 0);
      window.SFX && SFX.talk();
      this.game.events.emit('ui-dialogue', {
        speaker: data.name,
        speakerColor: 0xc8a04a,
        text,
        minigame: data.minigame || null
      });
    }
  }

  handleQuestNpc(npcSprite) {
    const q = GAME_DATA.QUEST;
    this.uiBusy = true;
    this.player.setVelocity(0, 0);
    window.SFX && SFX.talk();
    if (this.questState === 'hasItem') {
      this.questState = 'done';
      if (this.questItemSpr.label) this.questItemSpr.label.destroy();
      window.SFX && SFX.bonus();
      for (let i = 0; i < 6; i++) {
        this.add.particles(npcSprite.x, npcSprite.y, 'confetti_' + i, {
          speed: { min: 100, max: 220 }, angle: { min: 200, max: 340 },
          lifespan: 900, gravityY: 400, emitting: false
        }).explode(8, npcSprite.x, npcSprite.y);
      }
      this.pendingQuestBonus = true;
      this.game.events.emit('ui-dialogue', {
        speaker: npcSprite.npcData.name,
        speakerColor: 0xffa060,
        text: q.returnLine
      });
    } else if (this.questState === 'done') {
      this.game.events.emit('ui-dialogue', {
        speaker: npcSprite.npcData.name,
        speakerColor: 0xffa060,
        text: q.completeLine
      });
    } else {
      if (this.questState === 'idle') this.questState = 'active';
      const lines = npcSprite.npcData.lines || [q.questLine1];
      if (npcSprite.lineIdx === undefined) npcSprite.lineIdx = 0;
      const text = lines[Math.min(npcSprite.lineIdx, lines.length - 1)];
      if (npcSprite.lineIdx < lines.length - 1) npcSprite.lineIdx++;
      this.game.events.emit('ui-dialogue', {
        speaker: npcSprite.npcData.name,
        speakerColor: 0xffa060,
        text
      });
    }
  }

  pickupQuestItem() {
    if (this.questState === 'done') return;
    this.questItemSpr.disableBody(true, true);
    if (this.questItemSpr.label) {
      this.tweens.add({ targets: this.questItemSpr.label, alpha: 0, duration: 300, onComplete: () => this.questItemSpr.label.destroy() });
    }
    this.questState = 'hasItem';
    window.SFX && SFX.pickup();
    const txt = this.add.text(this.questItemSpr.x, this.questItemSpr.y - 10, '📦 Шкатулка!', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 2
    }).setOrigin(0.5);
    this.tweens.add({ targets: txt, y: this.questItemSpr.y - 60, alpha: 0, duration: 1200, onComplete: () => txt.destroy() });
    this.uiBusy = true;
    this.player.setVelocity(0, 0);
    this.game.events.emit('ui-dialogue', {
      speaker: 'Рассказчик',
      speakerColor: 0xffd24a,
      text: 'Нашла старую шкатулку! Надпись: "С любовью". Надо вернуть Бабуле!'
    });
  }

  handleMinigameResult(result) {
    // result: { type, success, reward }
    // Keep uiBusy=true until the follow-up result dialogue closes (ui-close event).
    // Clearing it here would allow the player to move/click during the result dialogue.
    if (result.success) {
      const reward = result.reward || 2;
      for (let i = 0; i < reward; i++) {
        this.heartsCollected++;
      }
      this.heartsTotal += reward; // grow total so counter still valid
      this.game.events.emit('hearts-update', { collected: this.heartsCollected, total: this.heartsTotal });
      window.SFX && SFX.bonus();
    }
    this.touchTarget = null;
  }

  handleAnswer(answer) {
    if (!this.currentObstacle) return;
    const obst = this.currentObstacle;
    const data = obst.obstacleData;
    const lower = (answer || '').toLowerCase();
    const matched = data.keywords.some(k => lower.includes(k.toLowerCase()));
    if (matched) {
      window.SFX && SFX.correct();
      obst.solved = true;
      this.solvedObstacles.add(data.id);
      const cx = obst.x, cy = obst.y;
      for (let i = 0; i < 6; i++) {
        this.add.particles(cx, cy, 'confetti_' + i, {
          speed: { min: 120, max: 260 },
          angle: { min: 200, max: 340 },
          lifespan: 900,
          gravityY: 400,
          quantity: 12,
          emitting: false
        }).explode(12, cx, cy);
      }
      obst.body.enable = false;
      const tweenTargets = [obst, obst.qMark, obst.hovHeart, obst.nameLabel].filter(Boolean);
      this.tweens.add({
        targets: tweenTargets,
        y: obst.y - 120,
        alpha: 0,
        duration: 700,
        ease: 'Back.in',
        onComplete: () => {
          obst.setVisible(false);
          if (obst.qMark) obst.qMark.destroy();
          if (obst.hovHeart) obst.hovHeart.destroy();
          if (obst.nameLabel) obst.nameLabel.destroy();
        }
      });
      this.currentObstacle = null;
      this.uiBusy = false;
    } else {
      window.SFX && SFX.wrong();
      const wrongText = data.hint
        ? `${data.wrong_line}\n\n${data.hint}`
        : data.wrong_line;
      this.game.events.emit('ui-dialogue', {
        speaker: 'Сева',
        speakerColor: 0x4a9eb8,
        text: wrongText,
        afterClose: 'reask'
      });
    }
  }

  update(_, dt) {
    if (this.uiBusy) {
      this.player.setVelocity(0, 0);
      this.player.anims.play(`player_idle_${this.player.lastDir}`, true);
      this.eHint.setVisible(false);
      return;
    }

    const speed = 190;
    let vx = 0, vy = 0;

    if (this.cursors.left.isDown || this.keys.A.isDown) vx = -1;
    else if (this.cursors.right.isDown || this.keys.D.isDown) vx = 1;
    if (this.cursors.up.isDown || this.keys.W.isDown) vy = -1;
    else if (this.cursors.down.isDown || this.keys.S.isDown) vy = 1;

    const keyboardActive = vx !== 0 || vy !== 0;

    if (keyboardActive) {
      this.touchTarget = null;
    } else if (this.touchTarget) {
      const dx = this.touchTarget.x - this.player.x;
      const dy = this.touchTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        this.touchTarget = null;
      } else {
        vx = dx / dist;
        vy = dy / dist;
      }
    }

    if (keyboardActive && vx !== 0 && vy !== 0) {
      const inv = 1 / Math.sqrt(2);
      vx *= inv; vy *= inv;
    }

    this.player.setVelocity(vx * speed, vy * speed);

    let dir = this.player.lastDir;
    if (Math.abs(vx) > Math.abs(vy)) {
      dir = vx < 0 ? 'left' : 'right';
    } else if (Math.abs(vy) > 0.1) {
      dir = vy < 0 ? 'up' : 'down';
    }
    if (vx !== 0 || vy !== 0) {
      this.player.lastDir = dir;
      this.player.anims.play(`player_walk_${dir}`, true);
    } else {
      this.player.anims.play(`player_idle_${dir}`, true);
    }

    // Update NPC labels
    this.npcs.forEach(npc => {
      if (npc.label) npc.label.setPosition(npc.x, npc.y - 38);
      if (npc.star) npc.star.setPosition(npc.x + 22, npc.y - 40);
    });

    // [E] hint above nearest interactable
    let nearest = null, best = 80;
    this.npcs.forEach(npc => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y);
      if (d < best) { best = d; nearest = npc; }
    });
    this.obstacleNpcs.forEach(npc => {
      if (npc.solved) return;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y);
      if (d < best) { best = d; nearest = npc; }
    });
    if (nearest) {
      this.eHint.setPosition(nearest.x, nearest.y - 60);
      this.eHint.setVisible(true);
    } else {
      this.eHint.setVisible(false);
    }

    // Zone tracking
    const px = this.player.x;
    const zIdx = GAME_DATA.ZONES.findIndex(z => px >= z.xStart && px < z.xEnd);
    if (zIdx !== -1 && zIdx !== this.currentZoneIdx) {
      this.currentZoneIdx = zIdx;
      this.game.events.emit('zone-enter', GAME_DATA.ZONES[zIdx].name);
    }
  }
}
