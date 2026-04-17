class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }

  preload() {
    // Loading bar
    const w = this.scale.width, h = this.scale.height;
    const barBg = this.add.rectangle(w/2, h/2, 400, 30, 0x1a0a00).setStrokeStyle(3, 0xc8a04a);
    const bar = this.add.rectangle(w/2 - 200, h/2, 0, 24, 0xc8a04a).setOrigin(0, 0.5);
    const txt = this.add.text(w/2, h/2 - 40, 'Загрузка...', {
      fontFamily: '"Press Start 2P"', fontSize: '14px', color: '#c8a04a'
    }).setOrigin(0.5);

    // Fake progress since we have no real loads
    this.tweens.add({
      targets: bar,
      width: 396,
      duration: 400,
      onComplete: () => {
        txt.setText('Готово!');
      }
    });
  }

  create() {
    this.generateAll();
    // Wait a frame then start
    this.time.delayedCall(500, () => {
      this.scene.start('GameScene');
      this.scene.launch('UIScene');
    });
  }

  // ---- Texture generation ----
  generateAll() {
    // Ground tiles (5 zones)
    this.makeTile('tile_grass',        32, 32, 0x3a6b1f, 0x2d5016, 0x4f8029);
    this.makeTile('tile_flower_grass', 32, 32, 0x55843a, 0x3a6b1f, 0xffa0c0);
    this.makeTile('tile_dark_grass',   32, 32, 0x1d3a12, 0x0f2008, 0x2d5016);
    this.makeTile('tile_sand',         32, 32, 0xd8c080, 0xb89860, 0xf0e0a0);
    this.makeTile('tile_stone_ground', 32, 32, 0x7a7a8a, 0x5a5a6a, 0xa0a0b0);
    // Path tiles
    this.makeTile('tile_path',         32, 32, 0x9c7a52, 0x7a5a38, 0xb08d62);
    this.makeTile('tile_path_forest',  32, 32, 0x6a5238, 0x4a3820, 0x80663f);
    this.makeTile('tile_stone',        32, 32, 0x9898a5, 0x707080, 0xb0b0bd);
    this.makeBridgeTile();
    // Structures
    this.makeHouse();
    this.makeTree();
    this.makeDarkTree();
    this.makeWell();
    this.makeMushroom();
    this.makeBush();
    this.makeRock('rock_small', 16, 12);
    this.makeRock('rock_big', 28, 22);
    this.makeCat();
    this.makeCampfire();
    this.makeLily();
    this.makeArch();
    this.makeCastle();
    this.makeFlower('flower_pink', 0xff70a0, 0xffa0c0);
    this.makeFlower('flower_yellow', 0xffd24a, 0xfff080);
    this.makeFlower('flower_blue', 0x6090ff, 0xa0c0ff);
    this.makeStall('stall_red', 0xc0392b);
    this.makeStall('stall_yellow', 0xd4a017);
    this.makeStall('stall_blue', 0x3498db);
    // Characters
    this.makeCharacter('player',    0xe87fb0, 0x9b4d8a, 0xf0d0a0, 0xffd870);
    this.makeCharacter('boyfriend', 0x4a9eb8, 0x2a6b85, 0xf0d0a0, 0x3a2010);
    const npcs = [
      ['npc_0', 0x999999, 0x707070, 0xe0c890, 0xdddddd],
      ['npc_1', 0xd4a017, 0x8b6914, 0xf0d0a0, 0x4a3010],
      ['npc_2', 0xc0c0c0, 0x808080, 0xf0d0a0, 0x6b4020],
      ['npc_3', 0xfff3a0, 0xe0d070, 0xffa040, 0xfff3a0],
      ['npc_4', 0x70c070, 0x409040, 0xf0d0a0, 0x8b4513],
      ['npc_5', 0x7020a0, 0x4a1070, 0xd0b090, 0x201030],
      ['npc_dragon', 0x3a8040, 0x205020, 0xff8040, 0x602020],
      ['npc_fairy',  0xffa0e0, 0xe070c0, 0xfff0d0, 0xfff080]
    ];
    npcs.forEach(([key, c1, c2, c3, c4]) => this.makeCharacter(key, c1, c2, c3, c4));

    this.makeHeart();
    this.makeCheckpointGlow();
    this.makeConfetti();
    this.makeSparkle();
    this.makeFish();
    this.makeWaterTile();
    this.makeFlowerBig();
    this.makeLetter();
    this.makeQuestItem();
  }

  makeTile(key, w, h, base, dark, light) {
    const g = this.add.graphics();
    g.fillStyle(base, 1).fillRect(0, 0, w, h);
    // Noise dots
    for (let i = 0; i < 12; i++) {
      const x = Phaser.Math.Between(0, w-2);
      const y = Phaser.Math.Between(0, h-2);
      g.fillStyle(Math.random() > 0.5 ? dark : light, 1);
      g.fillRect(x, y, 2, 2);
    }
    g.generateTexture(key, w, h);
    g.destroy();
  }

  makeBridgeTile() {
    const g = this.add.graphics();
    g.fillStyle(0x8b6231, 1).fillRect(0, 0, 32, 32);
    g.fillStyle(0x5a3a18, 1);
    for (let y = 4; y < 32; y += 8) g.fillRect(0, y, 32, 2);
    g.generateTexture('tile_bridge', 32, 32);
    g.destroy();
  }

  makeHouse() {
    const g = this.add.graphics();
    // body
    g.fillStyle(0xb8956a, 1).fillRect(0, 16, 80, 48);
    g.fillStyle(0x8b6f47, 1).fillRect(0, 16, 80, 4);
    // windows
    g.fillStyle(0x4a2a10, 1).fillRect(10, 30, 16, 16);
    g.fillRect(54, 30, 16, 16);
    g.fillStyle(0xffeb99, 0.8).fillRect(12, 32, 12, 12);
    g.fillRect(56, 32, 12, 12);
    // door
    g.fillStyle(0x4a2a10, 1).fillRect(32, 40, 16, 24);
    g.fillStyle(0xc8a04a, 1).fillRect(44, 52, 2, 2);
    // roof
    g.fillStyle(0x8b3a1a, 1).fillTriangle(0, 16, 80, 16, 40, -8);
    g.fillStyle(0x6b2a10, 1).fillTriangle(0, 16, 80, 16, 40, 0);
    g.generateTexture('house', 80, 64);
    g.destroy();
  }

  makeTree() {
    const g = this.add.graphics();
    g.fillStyle(0x5a3a18, 1).fillRect(20, 32, 8, 16);
    g.fillStyle(0x1f4a10, 1).fillCircle(24, 24, 22);
    g.fillStyle(0x2d6b1a, 1).fillCircle(18, 20, 12);
    g.fillStyle(0x3a8020, 1).fillCircle(28, 18, 8);
    g.generateTexture('tree', 48, 48);
    g.destroy();
  }

  makeWell() {
    const g = this.add.graphics();
    g.fillStyle(0x606060, 1).fillCircle(20, 24, 18);
    g.fillStyle(0x303030, 1).fillCircle(20, 24, 12);
    g.fillStyle(0x808080, 1).fillRect(4, 24, 4, 16);
    g.fillRect(32, 24, 4, 16);
    g.fillStyle(0x5a3a18, 1).fillRect(2, 20, 36, 4);
    g.generateTexture('well', 40, 44);
    g.destroy();
  }

  makeStall(key, awningColor) {
    const g = this.add.graphics();
    g.fillStyle(0x8b6f47, 1).fillRect(0, 12, 48, 24);
    g.fillStyle(awningColor, 1).fillRect(0, 0, 48, 12);
    g.fillStyle(0xffffff, 1);
    for (let x = 2; x < 48; x += 8) g.fillRect(x, 0, 4, 12);
    g.fillStyle(0x4a2a10, 1).fillRect(0, 12, 48, 2);
    // items on top
    g.fillStyle(0xff4060, 1).fillCircle(10, 20, 3);
    g.fillStyle(0x40ff60, 1).fillCircle(24, 20, 3);
    g.fillStyle(0x4060ff, 1).fillCircle(38, 20, 3);
    g.generateTexture(key, 48, 36);
    g.destroy();
  }

  // 4 directions × 4 frames, 24×32 per frame. Layout: 16 frames in a row.
  // Animation frame indices:
  //   down:  0..3
  //   left:  4..7
  //   right: 8..11
  //   up:    12..15
  makeCharacter(key, bodyColor, legColor, skinColor, hairColor) {
    const fw = 24, fh = 32;
    const frames = 16;
    const g = this.add.graphics();

    for (let i = 0; i < frames; i++) {
      const dir = Math.floor(i / 4); // 0=down,1=left,2=right,3=up
      const f = i % 4;
      const bob = (f === 1 ? -1 : f === 3 ? 1 : 0);
      const legShift = (f === 1 ? 1 : f === 3 ? -1 : 0);
      const ox = i * fw;
      this.drawChar(g, ox, 0, dir, bob, legShift, bodyColor, legColor, skinColor, hairColor);
    }
    g.generateTexture(key, fw * frames, fh);
    g.destroy();

    // Split generated texture into frames so anims/sprites can reference frame indices
    const tex = this.textures.get(key);
    for (let i = 0; i < frames; i++) {
      tex.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  drawChar(g, ox, oy, dir, bob, legShift, body, legs, skin, hair) {
    // dir: 0 down, 1 left, 2 right, 3 up
    const cx = ox + 12;
    // legs
    g.fillStyle(legs, 1);
    g.fillRect(ox + 8, oy + 24 + bob, 3, 6 + legShift);
    g.fillRect(ox + 13, oy + 24 + bob, 3, 6 - legShift);
    // body
    g.fillStyle(body, 1);
    g.fillRect(ox + 6, oy + 14 + bob, 12, 11);
    // arms
    g.fillStyle(body, 1);
    g.fillRect(ox + 4, oy + 15 + bob, 2, 7);
    g.fillRect(ox + 18, oy + 15 + bob, 2, 7);
    // head
    g.fillStyle(skin, 1);
    g.fillRect(ox + 7, oy + 4 + bob, 10, 10);
    // hair
    g.fillStyle(hair, 1);
    if (dir === 3) {
      // back of head
      g.fillRect(ox + 6, oy + 3 + bob, 12, 8);
    } else if (dir === 0) {
      g.fillRect(ox + 6, oy + 3 + bob, 12, 4);
      g.fillRect(ox + 5, oy + 5 + bob, 2, 6);
      g.fillRect(ox + 17, oy + 5 + bob, 2, 6);
    } else if (dir === 1) {
      g.fillRect(ox + 6, oy + 3 + bob, 11, 5);
      g.fillRect(ox + 5, oy + 5 + bob, 2, 7);
    } else if (dir === 2) {
      g.fillRect(ox + 7, oy + 3 + bob, 11, 5);
      g.fillRect(ox + 17, oy + 5 + bob, 2, 7);
    }
    // eyes
    if (dir !== 3) {
      g.fillStyle(0x1a0a00, 1);
      if (dir === 0) {
        g.fillRect(ox + 9, oy + 9 + bob, 1, 2);
        g.fillRect(ox + 14, oy + 9 + bob, 1, 2);
      } else if (dir === 1) {
        g.fillRect(ox + 8, oy + 9 + bob, 1, 2);
      } else {
        g.fillRect(ox + 15, oy + 9 + bob, 1, 2);
      }
    }
  }

  makeHeart() {
    const g = this.add.graphics();
    g.fillStyle(0xff3860, 1);
    // pixel heart 8x8
    const p = [
      "01100110",
      "11111111",
      "11111111",
      "11111111",
      "01111110",
      "00111100",
      "00011000",
      "00000000"
    ];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if (p[y][x] === '1') g.fillRect(x, y, 1, 1);
      }
    }
    g.generateTexture('heart', 8, 8);
    g.destroy();

    // bigger heart for memory card
    const g2 = this.add.graphics();
    g2.fillStyle(0xff4d7a, 1);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if (p[y][x] === '1') g2.fillRect(x*4, y*4, 4, 4);
      }
    }
    g2.generateTexture('heart_big', 32, 32);
    g2.destroy();
  }

  makeCheckpointGlow() {
    const g = this.add.graphics();
    // radial gold glow
    for (let r = 32; r > 0; r -= 2) {
      const a = 0.08 + (32 - r) / 32 * 0.3;
      g.fillStyle(0xffd24a, a);
      g.fillCircle(32, 32, r);
    }
    g.fillStyle(0xfff3a0, 0.9).fillCircle(32, 32, 8);
    g.generateTexture('checkpoint_glow', 64, 64);
    g.destroy();
  }

  makeConfetti() {
    const colors = [0xff4060, 0x40ff60, 0x4060ff, 0xffd24a, 0xff80c0, 0x80ffff];
    colors.forEach((c, i) => {
      const g = this.add.graphics();
      g.fillStyle(c, 1).fillRect(0, 0, 4, 4);
      g.generateTexture('confetti_' + i, 4, 4);
      g.destroy();
    });
  }

  makeSparkle() {
    const g = this.add.graphics();
    g.fillStyle(0xffffa0, 1);
    g.fillRect(3, 0, 2, 8);
    g.fillRect(0, 3, 8, 2);
    g.fillStyle(0xffffff, 1);
    g.fillRect(3, 3, 2, 2);
    g.generateTexture('sparkle', 8, 8);
    g.destroy();
  }

  makeDarkTree() {
    const g = this.add.graphics();
    g.fillStyle(0x3a2010, 1).fillRect(18, 36, 10, 20);
    g.fillStyle(0x0a2008, 1).fillCircle(23, 22, 20);
    g.fillStyle(0x122d10, 1).fillCircle(18, 18, 10);
    g.fillStyle(0x1a401a, 1).fillCircle(28, 14, 6);
    g.generateTexture('dark_tree', 48, 56);
    g.destroy();
  }

  makeMushroom() {
    const g = this.add.graphics();
    g.fillStyle(0xf0e0c0, 1).fillRect(6, 10, 4, 8);
    g.fillStyle(0xc03030, 1).fillCircle(8, 8, 8);
    g.fillStyle(0xffffff, 1);
    g.fillRect(3, 5, 2, 2);
    g.fillRect(9, 4, 2, 2);
    g.fillRect(11, 8, 2, 2);
    g.generateTexture('mushroom', 16, 18);
    g.destroy();
  }

  makeBush() {
    const g = this.add.graphics();
    g.fillStyle(0x2d5016, 1).fillCircle(14, 14, 12);
    g.fillStyle(0x3a6b1f, 1).fillCircle(10, 12, 7);
    g.fillStyle(0x4f8029, 1).fillCircle(18, 10, 5);
    g.generateTexture('bush', 28, 28);
    g.destroy();
  }

  makeRock(key, w, h) {
    const g = this.add.graphics();
    g.fillStyle(0x707080, 1).fillEllipse(w/2, h/2, w, h);
    g.fillStyle(0x909099, 1).fillEllipse(w/2 - 2, h/2 - 2, w * 0.5, h * 0.5);
    g.fillStyle(0x50505a, 1).fillRect(w/2 - 3, h - 2, 6, 2);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  makeCat() {
    const g = this.add.graphics();
    // Body
    g.fillStyle(0x404040, 1).fillEllipse(14, 14, 22, 10);
    // Head
    g.fillStyle(0x404040, 1).fillCircle(6, 10, 5);
    // Ears
    g.fillStyle(0x404040, 1);
    g.fillTriangle(3, 7, 1, 3, 5, 5);
    g.fillTriangle(9, 7, 11, 3, 7, 5);
    // Tail
    g.fillStyle(0x404040, 1).fillEllipse(24, 10, 6, 4);
    // Face: sleepy
    g.fillStyle(0x202020, 1).fillRect(4, 10, 2, 1);
    g.fillRect(8, 10, 2, 1);
    g.fillStyle(0xffa0d0, 1).fillRect(6, 12, 2, 1);
    g.generateTexture('cat', 28, 20);
    g.destroy();
  }

  makeCampfire() {
    const g = this.add.graphics();
    // Logs
    g.fillStyle(0x5a3a18, 1).fillRect(2, 22, 24, 4);
    g.fillStyle(0x7a521f, 1).fillRect(4, 20, 20, 3);
    // Flames
    g.fillStyle(0xff4020, 1).fillTriangle(14, 18, 6, 4, 22, 4);
    g.fillStyle(0xffa020, 1).fillTriangle(14, 16, 9, 6, 19, 6);
    g.fillStyle(0xffea40, 1).fillTriangle(14, 14, 11, 8, 17, 8);
    g.generateTexture('campfire', 28, 28);
    g.destroy();
  }

  makeLily() {
    const g = this.add.graphics();
    g.fillStyle(0x2d7a3a, 1).fillCircle(12, 12, 10);
    g.fillStyle(0x1f5a2a, 1).fillRect(11, 12, 2, 6);
    g.fillStyle(0xffb0e0, 1).fillCircle(12, 8, 3);
    g.fillStyle(0xffffff, 1).fillCircle(12, 8, 1);
    g.generateTexture('lily', 24, 24);
    g.destroy();
  }

  makeArch() {
    const g = this.add.graphics();
    // Pillars
    g.fillStyle(0x5a3a18, 1);
    g.fillRect(0, 20, 6, 44);
    g.fillRect(42, 20, 6, 44);
    // Arch top
    g.fillStyle(0x7a521f, 1).fillRect(0, 16, 48, 6);
    // Flowers on arch
    const pinks = [0xff70a0, 0xffa0c0, 0xffd24a];
    for (let x = 2; x < 48; x += 4) {
      g.fillStyle(Phaser.Utils.Array.GetRandom(pinks), 1);
      g.fillCircle(x, 14, 3);
    }
    g.fillStyle(0x3a6b1f, 1);
    for (let x = 0; x < 48; x += 6) g.fillCircle(x, 18, 2);
    g.generateTexture('arch', 48, 64);
    g.destroy();
  }

  makeCastle() {
    const g = this.add.graphics();
    // Main keep
    g.fillStyle(0xb0b0c0, 1).fillRect(10, 30, 80, 70);
    g.fillStyle(0x909099, 1).fillRect(10, 30, 80, 6);
    // Towers
    g.fillStyle(0xc0c0d0, 1).fillRect(0, 14, 20, 86);
    g.fillRect(80, 14, 20, 86);
    // Battlements
    g.fillStyle(0xb0b0c0, 1);
    for (let x = 0; x < 20; x += 6) g.fillRect(x, 8, 4, 8);
    for (let x = 80; x < 100; x += 6) g.fillRect(x, 8, 4, 8);
    // Door
    g.fillStyle(0x3a2010, 1).fillRect(42, 66, 16, 34);
    g.fillStyle(0xc8a04a, 1).fillCircle(54, 84, 1);
    // Windows
    g.fillStyle(0x201030, 1);
    g.fillRect(6, 30, 6, 10);
    g.fillRect(86, 30, 6, 10);
    g.fillRect(26, 46, 6, 8);
    g.fillRect(66, 46, 6, 8);
    // Flag
    g.fillStyle(0x8b6231, 1).fillRect(9, 0, 2, 14);
    g.fillStyle(0xff3860, 1).fillTriangle(11, 0, 20, 4, 11, 8);
    g.generateTexture('castle', 100, 100);
    g.destroy();
  }

  makeFlower(key, center, petal) {
    const g = this.add.graphics();
    g.fillStyle(0x3a6b1f, 1).fillRect(5, 8, 2, 6);
    g.fillStyle(petal, 1);
    g.fillCircle(3, 6, 2);
    g.fillCircle(9, 6, 2);
    g.fillCircle(6, 3, 2);
    g.fillCircle(6, 9, 2);
    g.fillStyle(center, 1).fillCircle(6, 6, 2);
    g.generateTexture(key, 12, 14);
    g.destroy();
  }

  makeFish() {
    const g = this.add.graphics();
    g.fillStyle(0xffa040, 1).fillEllipse(12, 8, 20, 10);
    g.fillStyle(0xff7020, 1).fillTriangle(22, 8, 28, 3, 28, 13);
    g.fillStyle(0x1a0a00, 1).fillCircle(7, 7, 1);
    g.fillStyle(0xffffff, 1).fillCircle(6, 7, 1);
    g.generateTexture('fish', 28, 16);
    g.destroy();
  }

  makeWaterTile() {
    const g = this.add.graphics();
    g.fillStyle(0x3a6ba8, 1).fillRect(0, 0, 32, 32);
    g.fillStyle(0x5080c0, 1);
    g.fillRect(4, 6, 10, 2);
    g.fillRect(18, 14, 10, 2);
    g.fillRect(6, 22, 10, 2);
    g.fillStyle(0x7aa0d0, 1);
    g.fillRect(4, 4, 4, 1);
    g.fillRect(20, 14, 4, 1);
    g.generateTexture('tile_water', 32, 32);
    g.destroy();
  }

  makeLetter() {
    const g = this.add.graphics();
    // Envelope body
    g.fillStyle(0xfff3d0, 1).fillRect(1, 4, 14, 10);
    g.lineStyle(1, 0xc8a04a, 1).strokeRect(1, 4, 14, 10);
    // Envelope flap (V shape)
    g.fillStyle(0xf0d890, 1);
    g.fillTriangle(1, 4, 15, 4, 8, 10);
    // Red wax seal
    g.fillStyle(0xc03030, 1).fillCircle(8, 9, 2);
    g.generateTexture('letter', 16, 16);
    g.destroy();
  }

  makeQuestItem() {
    const g = this.add.graphics();
    // Chain
    g.fillStyle(0xc8a04a, 1).fillRect(7, 0, 2, 3);
    // Box body
    g.fillStyle(0x8b5e2a, 1).fillRect(2, 4, 12, 9);
    g.fillStyle(0xc8a04a, 1).fillRect(2, 4, 12, 3);
    // Clasp
    g.fillStyle(0xffd24a, 1).fillRect(6, 5, 4, 2);
    // Tiny heart on lid
    g.fillStyle(0xff4060, 1);
    g.fillRect(7, 5, 1, 1); g.fillRect(9, 5, 1, 1);
    g.fillRect(6, 6, 5, 1); g.fillRect(7, 7, 3, 1); g.fillRect(8, 8, 1, 1);
    g.generateTexture('quest_item', 16, 14);
    g.destroy();
  }

  // Big clickable flower for mini-game (24x24)
  makeFlowerBig() {
    const colors = [
      ['flower_big_pink', 0xff4080, 0xffa0c0],
      ['flower_big_yellow', 0xffd24a, 0xfff090],
      ['flower_big_blue', 0x5080ff, 0xa0c0ff],
      ['flower_big_red', 0xff3030, 0xff8080]
    ];
    colors.forEach(([key, center, petal]) => {
      const g = this.add.graphics();
      g.fillStyle(0x3a6b1f, 1).fillRect(11, 16, 2, 8);
      g.fillStyle(petal, 1);
      g.fillCircle(6, 12, 5);
      g.fillCircle(18, 12, 5);
      g.fillCircle(12, 6, 5);
      g.fillCircle(12, 18, 5);
      g.fillStyle(center, 1).fillCircle(12, 12, 4);
      g.fillStyle(0xffffff, 0.7).fillCircle(10, 10, 1);
      g.generateTexture(key, 24, 26);
      g.destroy();
    });
  }
}
