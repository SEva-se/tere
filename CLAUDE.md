# Love Game — Pixel RPG

Pixel art top-down RPG браузерная игра. Любовное письмо в виде игры.

## Stack
- Phaser 3 (CDN, no build tools)
- Vanilla JS
- Press Start 2P (Google Fonts)
- GitHub Pages ready

## Structure
```
/game
  index.html
  /js
    main.js
    scenes/
      PreloadScene.js
      GameScene.js
      UIScene.js
  README.md
```

## Core Rules
- **Все файлы assets генерируются процедурно** — никаких внешних изображений
- Весь UI и диалоги на **русском языке**
- Mobile: touch to move, Desktop: WASD / стрелки
- Interact with NPCs: клавиша **E**

## Game Flow
Деревня → NPC приколы → Препятствие (вопрос) → Чекпоинт (диалог + память + видео) × 4

## Checkpoints
| # | Дата | Видео |
|---|------|-------|
| 1 | 5 июля 2024 | https://youtube.com/shorts/JlQ4-1dKXQA |
| 2 | 20 июля 2024 | https://youtube.com/shorts/lC3cA_piF-4 |
| 3 | 29 сентября 2024 | https://youtube.com/shorts/_VoVlaVj5A4 |
| 4 | 26 декабря 2024 | https://youtube.com/shorts/48X1tsSlZM0 |

## Obstacles (keyword matching, case-insensitive)
1. "Кто мы с тобой?" → keywords: `лучшая`, `светлая`, `пара`
2. "Когда я тебя полюбил?" → keywords: `первого`, `взгляда`
3. "Сколько детишек хотим?" → keywords: `3`, `три`, `минимум`

## Visual Style
- Процедурная деревня: коричневые пути, тёмно-зелёная трава, дома, деревья
- Palette: warm yellows, earthy browns, deep greens
- Dialogue box: `#1a0a00` bg, `#c8a04a` border, typewriter effect
- Memory card: `#4a0010` overlay, fade-in, pixel hearts
- Checkpoints: пульсирующий золотой круг на земле + частицы сердечек
- Player: розово-фиолетовый пиксельный персонаж, имя "Дианка бусинка"
- Boyfriend NPC: синий персонаж, анимированное сердечко над головой
