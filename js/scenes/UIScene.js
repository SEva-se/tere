class UIScene extends Phaser.Scene {
  constructor() { super('UIScene'); }

  create() {
    const w = this.scale.width, h = this.scale.height;
    this.W = w; this.H = h;


    // Hint bar
    this.hint = this.add.text(w / 2, 20, 'WASD — идти    E — говорить', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ffeecc',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0.5).setDepth(5);

    // Heart counter (top-left)
    this.heartIcon = this.add.image(30, 50, 'heart').setScale(2.5).setDepth(5);
    this.heartText = this.add.text(50, 50, '0/0', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffa0c0',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0, 0.5).setDepth(5);

    // Letter counter (top-left, below hearts)
    this.letterCountText = this.add.text(30, 78, '💌 0/8', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0, 0.5).setDepth(5);

    // Zone banner (big text that fades in/out on zone change)
    this.zoneBanner = this.add.text(w / 2, h / 2, '', {
      fontFamily: '"Press Start 2P"', fontSize: '22px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 5
    }).setOrigin(0.5).setDepth(150).setAlpha(0);

    this.game.events.on('hearts-update', this.updateHearts, this);
    this.game.events.on('zone-enter', this.showZoneBanner, this);
    this.game.events.on('letter-collected', (d) => {
      this.letterCountText.setText(`💌 ${d.count}/${d.total}`);
      this.tweens.add({ targets: this.letterCountText, scale: 1.4, duration: 150, yoyo: true });
    });

    // Containers for dialogue, question, memory
    this.dialogueContainer = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.questionContainer = this.add.container(0, 0).setDepth(100).setVisible(false);
    this.memoryContainer = this.add.container(0, 0).setDepth(200).setVisible(false);

    this.buildDialogue();
    this.buildQuestion();
    this.buildMemory();

    // Mini-games container (built lazily)
    this.miniContainer = this.add.container(0, 0).setDepth(180).setVisible(false);

    this.game.events.on('ui-dialogue', this.showDialogue, this);
    this.game.events.on('ui-question', this.showQuestion, this);
    this.game.events.on('ui-checkpoint', this.showCheckpoint, this);

    this.input.keyboard.on('keydown-SPACE', (e) => this.onSpace(e));
    this.input.keyboard.on('keydown-ENTER', () => this.handleAdvance());
    this.input.keyboard.on('keydown-ESC', () => this.handleEscape());
  }

  handleEscape() {
    if (this.currentMode === 'dialogue' && this.dialogueContainer.visible) {
      if (this.typeEvent) this.typeEvent.remove();
      this.typing = false;
      this.dialogueContainer.setVisible(false);
      this.afterDialogue = null;
      this.pendingMinigame = null;
      this.currentMode = null;
      this.game.events.emit('ui-close');
    } else if (this.currentMode === 'question' && this.questionContainer.visible) {
      this.closeQuestion();
    }
  }

  closeQuestion() {
    this.questionContainer.setVisible(false);
    this.currentMode = null;
    this.input.keyboard.enabled = true;
    const gs = this.scene.get('GameScene');
    if (gs && gs.input && gs.input.keyboard) gs.input.keyboard.enabled = true;
    this.qInputEl.blur();
    this.lastQuestionData = null;
    this.afterDialogue = null;
    this.game.events.emit('ui-close');
  }

  onSpace(e) {
    if (this.currentMode === 'minigame-fishing') {
      this.fishingHookAttempt();
    } else {
      this.handleAdvance();
    }
  }

  updateHearts(data) {
    this.heartText.setText(`${data.collected}/${data.total}`);
    this.tweens.add({ targets: this.heartIcon, scale: 3.2, duration: 150, yoyo: true });
  }

  showZoneBanner(name) {
    this.zoneBanner.setText(name);
    this.tweens.killTweensOf(this.zoneBanner);
    this.zoneBanner.setAlpha(0).setY(this.H / 2 - 20);
    this.tweens.add({
      targets: this.zoneBanner,
      alpha: 1,
      y: this.H / 2,
      duration: 500,
      ease: 'Sine.out',
      yoyo: true,
      hold: 1200
    });
  }

  // ---- Dialogue Box ----
  buildDialogue() {
    const w = this.W;
    const boxH = 140, boxY = this.H - boxH - 16;
    const bg = this.add.graphics();
    bg.fillStyle(0x1a0a00, 0.95).fillRect(20, boxY, w - 40, boxH);
    bg.lineStyle(4, 0xc8a04a, 1).strokeRect(20, boxY, w - 40, boxH);
    // Inner border
    bg.lineStyle(1, 0x5a3810, 1).strokeRect(26, boxY + 6, w - 52, boxH - 12);

    // Portrait
    this.dlgPortrait = this.add.graphics();
    this.dlgPortrait.fillStyle(0xc8a04a, 1).fillRect(40, boxY + 20, 72, 72);
    this.dlgPortraitInner = this.add.graphics();

    this.dlgSpeaker = this.add.text(130, boxY + 18, '', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffd24a'
    });
    this.dlgText = this.add.text(130, boxY + 44, '', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffffff',
      wordWrap: { width: w - 170 },
      lineSpacing: 6
    });
    this.dlgHint = this.add.text(w - 40, this.H - 26, '[Enter]', {
      fontFamily: '"Press Start 2P"', fontSize: '9px', color: '#c8a04a'
    }).setOrigin(1, 0.5);

    this.dialogueContainer.add([bg, this.dlgPortrait, this.dlgPortraitInner, this.dlgSpeaker, this.dlgText, this.dlgHint]);
  }

  showDialogue(data) {
    this.currentMode = 'dialogue';
    this.afterDialogue = data.afterClose || null;
    this.pendingMinigame = data.minigame || null;
    this.dialogueContainer.setVisible(true);

    // Portrait inner color
    this.dlgPortraitInner.clear();
    this.dlgPortraitInner.fillStyle(data.speakerColor || 0xc8a04a, 1).fillRect(46, this.H - 140 - 16 + 26, 60, 60);

    this.dlgSpeaker.setText(data.speaker || '');
    this.dlgText.setText('');
    const hint = this.pendingMinigame ? ' [★ Enter — играть!]' : '';
    this.dlgHint.setText(this.pendingMinigame ? '[Enter ★ играть]' : '[Enter]');
    this.typeText(this.dlgText, data.text || '', 24);
  }

  typeText(target, full, speed) {
    if (this.typeEvent) this.typeEvent.remove();
    this.fullText = full;
    this.typing = true;
    let i = 0;
    this.typeEvent = this.time.addEvent({
      delay: speed,
      repeat: full.length - 1,
      callback: () => {
        i++;
        target.setText(full.substring(0, i));
        if (i >= full.length) this.typing = false;
      }
    });
  }

  handleAdvance() {
    if (this.currentMode === 'dialogue' && this.dialogueContainer.visible) {
      if (this.typing) {
        if (this.typeEvent) this.typeEvent.remove();
        this.dlgText.setText(this.fullText);
        this.typing = false;
      } else {
        this.dialogueContainer.setVisible(false);
        this.currentMode = null;
        this.dlgHint.setText('[Enter]');
        if (this.afterDialogue === 'reask' && this.lastQuestionData) {
          this.time.delayedCall(100, () => this.showQuestion(this.lastQuestionData));
        } else if (this.pendingMinigame) {
          const mg = this.pendingMinigame;
          this.pendingMinigame = null;
          this.time.delayedCall(150, () => this.launchMinigame(mg));
        } else {
          this.game.events.emit('ui-close');
        }
      }
      return;
    }
    if (this.currentMode === 'checkpoint-dialogue' && this.dialogueContainer.visible) {
      if (this.typing) {
        if (this.typeEvent) this.typeEvent.remove();
        this.dlgText.setText(this.fullText);
        this.typing = false;
      } else {
        this.dialogueContainer.setVisible(false);
        this.showMemory(this.pendingCheckpoint);
      }
      return;
    }
  }

  // ---- Question Box ----
  buildQuestion() {
    const w = this.W;
    const boxH = 160, boxY = this.H - boxH - 16;
    const bg = this.add.graphics();
    bg.fillStyle(0x1a0a00, 0.95).fillRect(20, boxY, w - 40, boxH);
    bg.lineStyle(4, 0xc8a04a, 1).strokeRect(20, boxY, w - 40, boxH);

    this.qSpeaker = this.add.text(40, boxY + 16, 'Сева', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#a0d0ff'
    });
    this.qPortrait = this.add.graphics();
    this.qPortrait.fillStyle(0x4a9eb8, 1).fillRect(w - 110, boxY + 16, 60, 60);
    this.qPortrait.lineStyle(3, 0xc8a04a, 1).strokeRect(w - 110, boxY + 16, 60, 60);
    this.qText = this.add.text(40, boxY + 40, '', {
      fontFamily: '"Press Start 2P"', fontSize: '13px', color: '#ffffff',
      wordWrap: { width: w - 80 }
    });
    this.qPrompt = this.add.text(40, boxY + 82, 'Ответ:', {
      fontFamily: '"Press Start 2P"', fontSize: '11px', color: '#c8a04a'
    });

    // HTML input via DOM element
    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'answer-input';
    inputEl.placeholder = 'Напиши ответ...';
    inputEl.autocomplete = 'off';
    this.qInputEl = inputEl;
    this.qInput = this.add.dom(w / 2, boxY + 120, inputEl);

    this.qHint = this.add.text(w - 40, this.H - 26, '[Enter — отправить]    [Esc — выйти]', {
      fontFamily: '"Press Start 2P"', fontSize: '9px', color: '#c8a04a'
    }).setOrigin(1, 0.5);

    // Stop key events from bubbling to window, so Phaser's keyboard manager
    // doesn't preventDefault W/A/S/D/E and block Russian letters у/ф/ы/в/ц etc.
    const swallow = (e) => { e.stopPropagation(); };
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.closeQuestion(); return; }
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); this.submitAnswer(); }
    });
    inputEl.addEventListener('keyup', swallow);
    inputEl.addEventListener('keypress', swallow);

    this.questionContainer.add([bg, this.qPortrait, this.qSpeaker, this.qText, this.qPrompt, this.qInput, this.qHint]);
  }

  showQuestion(data) {
    this.currentMode = 'question';
    this.lastQuestionData = data;
    this.questionContainer.setVisible(true);
    this.qText.setText('');
    this.typeText(this.qText, data.question, 24);
    this.qInputEl.value = '';
    // Disable Phaser keyboard globally so letters/space reach the DOM input
    this.input.keyboard.enabled = false;
    const gameScene = this.scene.get('GameScene');
    if (gameScene && gameScene.input && gameScene.input.keyboard) {
      gameScene.input.keyboard.enabled = false;
    }
    this.time.delayedCall(200, () => this.qInputEl.focus());
  }

  submitAnswer() {
    const value = this.qInputEl.value;
    this.questionContainer.setVisible(false);
    this.currentMode = null;
    // Re-enable Phaser keyboard
    this.input.keyboard.enabled = true;
    const gameScene = this.scene.get('GameScene');
    if (gameScene && gameScene.input && gameScene.input.keyboard) {
      gameScene.input.keyboard.enabled = true;
    }
    this.qInputEl.blur();
    this.game.events.emit('answer-submitted', value);
  }

  // ---- Checkpoint: first dialogue, then memory ----
  showCheckpoint(cp) {
    this.pendingCheckpoint = cp;
    this.currentMode = 'checkpoint-dialogue';
    this.dialogueContainer.setVisible(true);
    this.dlgPortraitInner.clear();
    this.dlgPortraitInner.fillStyle(0x4a9eb8, 1).fillRect(46, this.H - 140 - 16 + 26, 60, 60);
    this.dlgSpeaker.setText('Сева ❤️');
    this.dlgText.setText('');
    this.typeText(this.dlgText, cp.boyfriend_message, 28);
  }

  // ---- Memory Card ----
  buildMemory() {
    const w = this.W, h = this.H;
    const overlay = this.add.graphics();
    overlay.fillStyle(0x4a0010, 0.96).fillRect(0, 0, w, h);
    overlay.lineStyle(4, 0xc8a04a, 1).strokeRect(30, 30, w - 60, h - 60);

    const h1 = this.add.image(60, 60, 'heart_big').setOrigin(0, 0);
    const h2 = this.add.image(w - 60, 60, 'heart_big').setOrigin(1, 0);
    const h3 = this.add.image(60, h - 60, 'heart_big').setOrigin(0, 1);
    const h4 = this.add.image(w - 60, h - 60, 'heart_big').setOrigin(1, 1);
    [h1, h2, h3, h4].forEach(img => {
      this.tweens.add({ targets: img, scale: 1.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    this.memTitle = this.add.text(w / 2, 100, 'Воспоминание', {
      fontFamily: '"Press Start 2P"', fontSize: '16px', color: '#ffd24a'
    }).setOrigin(0.5);

    this.memDate = this.add.text(w / 2, 180, '', {
      fontFamily: '"Press Start 2P"', fontSize: '24px', color: '#fff3d0'
    }).setOrigin(0.5);

    this.memText = this.add.text(w / 2, 260, '', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffffff',
      align: 'center',
      wordWrap: { width: w - 140 },
      lineSpacing: 8
    }).setOrigin(0.5, 0);

    // Buttons (DOM)
    const videoBtn = document.createElement('button');
    videoBtn.className = 'ui-btn';
    videoBtn.textContent = '▶  Смотреть видео';
    this.memVideoBtn = this.add.dom(w / 2, h - 150, videoBtn);
    videoBtn.addEventListener('click', () => {
      if (this.currentVideoUrl) window.open(this.currentVideoUrl, '_blank');
    });

    const closeBtn = document.createElement('button');
    closeBtn.className = 'ui-btn secondary';
    closeBtn.textContent = 'Продолжить';
    this.memCloseBtn = this.add.dom(w / 2, h - 90, closeBtn);
    closeBtn.addEventListener('click', () => this.closeMemory());

    this.memoryContainer.add([overlay, h1, h2, h3, h4, this.memTitle, this.memDate, this.memText, this.memVideoBtn, this.memCloseBtn]);
  }

  showMemory(cp) {
    this.currentMode = 'memory';
    this.currentVideoUrl = cp.video_url;
    this.memDate.setText(cp.date);
    // Show/hide video button
    this.memVideoBtn.setVisible(!!(cp.video_url));
    // On final checkpoint append celebration + heart bonus text
    if (cp.isFinal) {
      let bonus = '\n\n';
      if (cp.heartsCollected === cp.heartsTotal) {
        bonus += `Ты собрала все ${cp.heartsTotal} сердечек! ❤\nКаждое — за отдельную причину любить тебя.`;
      } else {
        bonus += `Сердечек собрано: ${cp.heartsCollected}/${cp.heartsTotal}.\nНо настоящих — бесконечно.`;
      }
      bonus += '\n\n— Конец игры. Начало нашей жизни. —';
      this.memText.setText(cp.memory + bonus);
    } else {
      this.memText.setText(cp.memory);
    }
    this.memoryContainer.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.memoryContainer, alpha: 1, duration: 450, ease: 'Sine.out' });
  }

  closeMemory() {
    const isFinal = this.pendingCheckpoint && this.pendingCheckpoint.isFinal;
    this.tweens.add({
      targets: this.memoryContainer,
      alpha: 0,
      duration: 300,
      onComplete: () => {
        this.memoryContainer.setVisible(false);
        this.currentMode = null;
        this.pendingCheckpoint = null;
        if (isFinal) {
          this.time.delayedCall(400, () => this.showFinalCutscene());
        } else {
          this.game.events.emit('ui-close');
        }
      }
    });
  }

  showFinalCutscene() {
    this.currentMode = 'cutscene';
    const w = this.W, h = this.H;
    const ctn = this.add.container(0, 0).setDepth(300);

    const bg = this.add.rectangle(0, 0, w, h, 0x000000, 1).setOrigin(0, 0);
    bg.setInteractive();
    ctn.add(bg);

    // Confetti burst
    for (let i = 0; i < 6; i++) {
      const emitter = this.add.particles(w / 2, h / 2, 'confetti_' + i, {
        speed: { min: 150, max: 350 },
        angle: { min: 0, max: 360 },
        lifespan: 2500,
        gravityY: 300,
        quantity: 20,
        emitting: false
      });
      ctn.add(emitter);
      this.time.delayedCall(200, () => emitter.explode(20, Phaser.Math.Between(100, w - 100), Phaser.Math.Between(100, h - 300)));
    }

    const lines = [
      "Дианка бусинка...",
      "",
      "Ты дошла до конца.",
      "",
      "Через деревню и поля,",
      "тёмный лес, реку, замок...",
      "",
      "Как и в нашей жизни —",
      "ты всё преодолеваешь.",
      "",
      "Это игра для тебя.",
      "Маленькое любовное письмо.",
      "",
      "Я люблю тебя безмерно.",
      "",
      "— Сева ❤"
    ];

    const textObjs = [];
    lines.forEach((line, i) => {
      const t = this.add.text(w / 2, h / 2 - 160 + i * 26, line, {
        fontFamily: '"Press Start 2P"', fontSize: line === '— Сева ❤' ? '18px' : '13px',
        color: line === '— Сева ❤' ? '#ff80c0' : (line === '' ? '#ffffff' : '#fff3d0'),
        stroke: '#000000', strokeThickness: 3,
        align: 'center'
      }).setOrigin(0.5).setAlpha(0);
      ctn.add(t);
      textObjs.push(t);
      this.time.delayedCall(600 + i * 320, () => {
        this.tweens.add({ targets: t, alpha: 1, duration: 400 });
      });
    });

    // Continue button after all text
    const totalDelay = 600 + lines.length * 320 + 600;
    this.time.delayedCall(totalDelay, () => {
      const btn = document.createElement('button');
      btn.className = 'ui-btn';
      btn.textContent = '❤  Конец  ❤';
      const domBtn = this.add.dom(w / 2, h - 60, btn);
      ctn.add(domBtn);
      btn.addEventListener('click', () => {
        ctn.destroy();
        this.currentMode = null;
        this.game.events.emit('ui-close');
      });
    });
  }

  // =================== MINI-GAMES ===================

  launchMinigame(type) {
    if (type === 'flowers') this.showFlowerMinigame();
    else if (type === 'fishing') this.showFishingMinigame();
    else this.game.events.emit('ui-close');
  }

  // Clear the mini-game container (reset between plays)
  clearMinigame() {
    this.miniContainer.removeAll(true);
    this.miniContainer.setVisible(false);
  }

  finishMinigame(success, reward) {
    this.clearMinigame();
    this.currentMode = null;
    this.game.events.emit('minigame-result', { success, reward });
    // Show a result dialogue
    const msg = success
      ? `Отлично! Ты получила +${reward} ❤ за усердие!`
      : 'Не беда! В любви главное — пытаться. 💕';
    this.game.events.emit('ui-dialogue', {
      speaker: 'Рассказчик',
      speakerColor: success ? 0xffd24a : 0xc8a04a,
      text: msg
    });
  }

  // ---- Flower Picking Mini-Game ----
  showFlowerMinigame() {
    this.currentMode = 'minigame-flowers';
    this.miniContainer.setVisible(true);

    const w = this.W, h = this.H;
    const bg = this.add.rectangle(0, 0, w, h, 0x103820, 0.85).setOrigin(0, 0);
    bg.setInteractive(); // block clicks
    this.miniContainer.add(bg);

    const title = this.add.text(w / 2, 30, 'Собери 10 цветов за 20 секунд!', {
      fontFamily: '"Press Start 2P"', fontSize: '14px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0.5);
    this.miniContainer.add(title);

    const subtitle = this.add.text(w / 2, 56, 'Кликай по цветочку!', {
      fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#fff3d0'
    }).setOrigin(0.5);
    this.miniContainer.add(subtitle);

    // Playfield
    const fieldX = 40, fieldY = 90, fieldW = w - 80, fieldH = h - 140;
    const field = this.add.rectangle(fieldX, fieldY, fieldW, fieldH, 0x3a6b1f, 1).setOrigin(0, 0);
    field.setStrokeStyle(3, 0xc8a04a);
    this.miniContainer.add(field);

    // Counter + timer
    const scoreText = this.add.text(fieldX + 10, fieldY + 10, '❤ 0 / 10', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffa0c0',
      stroke: '#1a0a00', strokeThickness: 3
    });
    this.miniContainer.add(scoreText);
    const timerText = this.add.text(fieldX + fieldW - 10, fieldY + 10, '20', {
      fontFamily: '"Press Start 2P"', fontSize: '14px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(1, 0);
    this.miniContainer.add(timerText);

    let score = 0;
    const goal = 10;
    let timeLeft = 20;
    const flowers = [];
    const flowerKeys = ['flower_big_pink', 'flower_big_yellow', 'flower_big_blue', 'flower_big_red'];

    const spawnFlower = () => {
      const key = Phaser.Utils.Array.GetRandom(flowerKeys);
      const x = Phaser.Math.Between(fieldX + 30, fieldX + fieldW - 30);
      const y = Phaser.Math.Between(fieldY + 40, fieldY + fieldH - 30);
      const f = this.add.image(x, y, key).setScale(1.5).setInteractive({ useHandCursor: true });
      f.on('pointerdown', () => {
        if (!f.active) return;
        score++;
        scoreText.setText(`❤ ${score} / ${goal}`);
        window.SFX && SFX.pickup();
        this.tweens.add({ targets: f, scale: 2.5, alpha: 0, duration: 200, onComplete: () => f.destroy() });
        Phaser.Utils.Array.Remove(flowers, f);
        if (score >= goal) finish(true);
      });
      this.tweens.add({ targets: f, scale: 1.7, duration: 500, yoyo: true, repeat: -1 });
      flowers.push(f);
      this.miniContainer.add(f);
    };

    for (let i = 0; i < 8; i++) spawnFlower();

    const spawnTimer = this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        if (flowers.length < 12) spawnFlower();
      }
    });

    const tickTimer = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        timeLeft--;
        timerText.setText(String(timeLeft));
        if (timeLeft <= 5) timerText.setColor('#ff6060');
        if (timeLeft <= 0) finish(score >= goal);
      }
    });

    const finish = (won) => {
      spawnTimer.remove();
      tickTimer.remove();
      flowers.forEach(f => f.destroy());
      const reward = won ? 3 : Math.floor(score / 4);
      this.time.delayedCall(300, () => this.finishMinigame(won, reward));
    };
  }

  // ---- Fishing Mini-Game ----
  showFishingMinigame() {
    this.currentMode = 'minigame-fishing';
    this.miniContainer.setVisible(true);

    const w = this.W, h = this.H;
    const bg = this.add.rectangle(0, 0, w, h, 0x0a1830, 0.9).setOrigin(0, 0);
    bg.setInteractive();
    this.miniContainer.add(bg);

    const title = this.add.text(w / 2, 30, 'Рыбалка!', {
      fontFamily: '"Press Start 2P"', fontSize: '18px', color: '#ffd24a',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0.5);
    this.miniContainer.add(title);

    const subtitle = this.add.text(w / 2, 60, 'Когда появится "!" — жми ПРОБЕЛ!', {
      fontFamily: '"Press Start 2P"', fontSize: '11px', color: '#fff3d0'
    }).setOrigin(0.5);
    this.miniContainer.add(subtitle);

    // Water area
    const water = this.add.tileSprite(60, h - 260, w - 120, 220, 'tile_water').setOrigin(0, 0);
    this.miniContainer.add(water);

    // Fisherman (repurpose npc_0 texture)
    const angler = this.add.image(120, h - 280, 'npc_0', 0).setScale(1.5);
    this.miniContainer.add(angler);
    // Rod + line
    const rod = this.add.rectangle(150, h - 310, 60, 3, 0x8b6231).setOrigin(0, 0.5).setRotation(-0.3);
    this.miniContainer.add(rod);

    // Bobber
    const bobber = this.add.rectangle(w / 2, h - 240, 6, 10, 0xff4040);
    this.miniContainer.add(bobber);
    const bobberLine = this.add.line(0, 0, 205, h - 330, w / 2, h - 240, 0xffffff, 0.6).setOrigin(0, 0);
    this.miniContainer.add(bobberLine);

    // Bobber idle bob
    this.tweens.add({ targets: bobber, y: h - 236, duration: 600, yoyo: true, repeat: -1 });

    // Status
    const status = this.add.text(w / 2, h - 100, 'Жди...', {
      fontFamily: '"Press Start 2P"', fontSize: '16px', color: '#a0d0ff',
      stroke: '#1a0a00', strokeThickness: 3
    }).setOrigin(0.5);
    this.miniContainer.add(status);

    // Score
    const scoreText = this.add.text(w / 2, h - 60, 'Поймано: 0 / 3 рыб', {
      fontFamily: '"Press Start 2P"', fontSize: '12px', color: '#ffd24a'
    }).setOrigin(0.5);
    this.miniContainer.add(scoreText);

    this.fishingState = {
      round: 0,
      caught: 0,
      totalRounds: 4,
      goal: 3,
      phase: 'idle', // 'waiting' | 'hook' | 'resolving' | 'done'
      status, scoreText, bobber, water,
      pendingTimer: null,
      missTimer: null,
      nextTimer: null
    };

    this.startFishingRound();
  }

  scheduleNextFishingRound(delay) {
    const s = this.fishingState;
    if (!s) return;
    s.phase = 'resolving';
    if (s.nextTimer) s.nextTimer.remove();
    s.nextTimer = this.time.delayedCall(delay, () => {
      s.nextTimer = null;
      this.startFishingRound();
    });
  }

  startFishingRound() {
    const s = this.fishingState;
    if (!s) return;
    if (s.round >= s.totalRounds) {
      this.endFishing();
      return;
    }
    s.round++;
    s.phase = 'waiting';
    if (s.pendingTimer) s.pendingTimer.remove();
    if (s.missTimer) s.missTimer.remove();
    s.status.setText('Жди...');
    s.status.setColor('#a0d0ff');
    const wait = Phaser.Math.Between(1200, 3500);
    s.pendingTimer = this.time.delayedCall(wait, () => {
      if (!this.fishingState || s !== this.fishingState) return;
      if (s.phase !== 'waiting') return;
      s.phase = 'hook';
      s.status.setText('!!! ЖМИ ПРОБЕЛ !!!');
      s.status.setColor('#ff6060');
      this.tweens.add({ targets: s.status, scale: 1.2, duration: 100, yoyo: true, repeat: 3 });
      this.tweens.add({ targets: s.bobber, y: s.bobber.y + 20, duration: 120, yoyo: true, repeat: 3 });
      // Miss window
      s.missTimer = this.time.delayedCall(1200, () => {
        if (!this.fishingState || s !== this.fishingState) return;
        if (s.phase !== 'hook') return;
        s.status.setText('Ускользнула... 😔');
        s.status.setColor('#a0a0a0');
        window.SFX && SFX.wrong();
        this.scheduleNextFishingRound(900);
      });
    });
  }

  fishingHookAttempt() {
    const s = this.fishingState;
    if (!s) return;
    // Ignore SPACE during the resolving gap between rounds.
    if (s.phase === 'resolving' || s.phase === 'done') return;

    if (s.phase === 'hook') {
      s.phase = 'resolving';
      if (s.missTimer) s.missTimer.remove();
      s.caught++;
      s.scoreText.setText(`Поймано: ${s.caught} / ${s.goal} рыб`);
      window.SFX && SFX.catch();
      const fish = this.add.image(s.bobber.x, s.bobber.y, 'fish').setScale(1.8);
      this.miniContainer.add(fish);
      this.tweens.add({
        targets: fish,
        y: 200,
        angle: 360,
        duration: 600,
        onComplete: () => fish.destroy()
      });
      s.status.setText('Поймал! 🐟');
      s.status.setColor('#80ff80');
      this.scheduleNextFishingRound(900);
    } else if (s.phase === 'waiting') {
      s.phase = 'resolving';
      if (s.pendingTimer) s.pendingTimer.remove();
      s.status.setText('Рано! Рыба испугалась...');
      s.status.setColor('#ff8080');
      window.SFX && SFX.wrong();
      this.scheduleNextFishingRound(900);
    }
  }

  endFishing() {
    const s = this.fishingState;
    if (!s) return;
    s.phase = 'done';
    if (s.pendingTimer) s.pendingTimer.remove();
    if (s.missTimer) s.missTimer.remove();
    if (s.nextTimer) s.nextTimer.remove();
    const won = s.caught >= s.goal;
    this.fishingState = null;
    this.time.delayedCall(300, () => this.finishMinigame(won, won ? 3 : 1));
  }
}
