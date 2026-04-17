# Love Game — Пиксельная RPG для Дианки

Браузерная top-down RPG на Phaser 3. Любовное письмо в формате игры. Все ассеты процедурные — никаких внешних картинок не требуется.

## Запуск локально

Простой способ:
- Открыть `game/index.html` двойным кликом в браузере (Chrome/Firefox/Edge).

Если браузер блокирует локальные файлы (редко, но бывает):
```bash
npx live-server game/
```
или
```bash
cd game && python -m http.server 8000
```
и открыть `http://localhost:8000`.

## Управление

- **WASD** или **стрелки** — движение
- **E** — поговорить с NPC рядом
- **Enter** — подтвердить ответ на вопрос / закрыть диалог
- **Мобильный**: тап по экрану — идти к точке

## Деплой на GitHub Pages

1. Создать репозиторий на GitHub, запушить содержимое папки проекта.
2. В настройках репо: **Settings → Pages**.
3. **Source**: `Deploy from a branch`, ветка `main`, папка `/` (root) или `/docs`.
4. Если файлы лежат в `/game`, переименуй `game/` в корень или перенеси `index.html` наверх.
5. Подожди ~1 минуту, игра будет доступна по `https://<user>.github.io/<repo>/`.

## Замена спрайтов на свои

Все текстуры сейчас генерируются в `js/scenes/PreloadScene.js`. Чтобы подключить настоящие спрайты:

1. Создай папку `game/assets/sprites/` и положи туда png (например, `player.png` — spritesheet 24×32 на кадр).
2. В `PreloadScene.js`, в методе `preload()`, замени соответствующий блок `generateTexture` на:
   ```js
   this.load.spritesheet('player', 'assets/sprites/player.png', {
     frameWidth: 24, frameHeight: 32
   });
   ```
3. Для tilemap: положи `village.json` (Tiled) в `game/assets/tilemaps/`, в `PreloadScene.js` подключи:
   ```js
   this.load.tilemapTiledJSON('village', 'assets/tilemaps/village.json');
   this.load.image('tileset', 'assets/tilemaps/tileset.png');
   ```
   и замени процедурное построение мира в `GameScene.js` → `createWorld()` на стандартный `this.make.tilemap(...)`.

## Редактирование диалогов и чекпоинтов

Все тексты, даты и YouTube-ссылки находятся в `js/main.js` в объекте `GAME_DATA`. Правь прямо там.

## Структура

```
game/
  index.html
  README.md
  js/
    main.js
    scenes/
      PreloadScene.js
      GameScene.js
      UIScene.js
```
