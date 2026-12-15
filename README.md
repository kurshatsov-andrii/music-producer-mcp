# Музичний продюсер — MCP

Окремий проєкт ChatGPT-плагіна «Музичний продюсер», незалежний від VibeCoder.

## Склад
- `api/mcp.ts` — stateless Streamable HTTP MCP endpoint.
- `skills/music-producer/SKILL.md` — повний творчий сценарій роботи.
- `public/index.html` — головна сторінка.
- `public/privacy.html` — політика конфіденційності.
- `public/terms.html` — умови використання.
- `public/avatar.png` — аватар.
- `plugin.json` — метадані плагіна.

## MCP tools
1. `build_song_brief`
2. `generate_song_lyrics`
3. `add_stresses_and_chords`
4. `create_suno_prompt`

Плагін створює текстові матеріали, акордові підказки та SUNO prompts. Він не генерує аудіо і не підключається до акаунта SUNO.

## Deploy
1. Імпортуй репозиторій у Vercel.
2. Деплой Node.js serverless app.
3. MCP endpoint: `https://YOUR-VERCEL-DOMAIN/api/mcp`.
4. Сторінки: `/`, `/privacy`, `/terms`.
5. Перед публічним поданням заміни URL-плейсхолдери в `plugin.json` на перевірені live URL.

## Local
- `npm install`
- `npm run build`
- `npm run dev`
