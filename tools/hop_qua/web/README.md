# Hộp quà may mắn – game source

Real-time "lucky gift box" game for a class. React front end, Google Apps Script back end.
The toolbox page (`tools/hop_qua/page.py`) only packages the built output in `../apps_script/`;
this folder is where the game is developed. Teacher-facing guide (Vietnamese): [../HUONG-DAN.md](../HUONG-DAN.md).

## Architecture

- `server/core.js` — all game rules (prize shuffle, name claims, box locking, admin actions).
  Plain script with injected storage/lock/clock, so the same source runs in Apps Script, the Node server and tests.
  `GAME_CONFIG.className` and `GAME_CONFIG.defaultPassword` are rewritten per class by `../generator.py`.
- `server/gas.js` — Apps Script adapter: state in Script Properties, writes serialized by `LockService`,
  results mirrored to a "Kết quả" sheet, `doGet` serves `Index.html`, `api(action, payload)` is the only RPC.
- `server/node-server.mjs` — self-hosted alternative: serves `dist/index.html` and `POST /api`,
  state in `data/*.json` (atomic writes), results appended to `data/ket-qua.csv`. Class name from `CLASS_NAME`.
- `src/` — React app built into one self-contained HTML file (`vite-plugin-singlefile`).
  Calls `google.script.run` inside Apps Script, otherwise `POST /api` on the Node server.
- Clients poll every 2.5 s while visible. Prizes of unopened boxes never leave the server.

Concurrency: every mutation (`claim`, `open`, admin) re-reads state inside the script lock, so two parents
tapping the same box or the same name resolve to exactly one winner; the loser gets an error plus fresh state.

## Commands

```bash
npm install
npm run server  # Node backend on :3006 (needed by dev)
npm run dev     # Vite dev server, proxies /api to :3006 (#admin for admin, password hopqua)
npm test        # core rule tests
npm run build   # writes ../apps_script/{Code.gs,Index.html,appsscript.json}; commit them
```

Always run `npm run build` and commit `../apps_script/` after changing the game: the toolbox serves that output.

## Self-hosting with pm2 + ngrok

```bash
CLASS_NAME="Mầm 1" npm run up  # build, start game server (:3006) + ngrok tunnel under pm2
npm run url     # print the public ngrok URL
npm run logs    # follow logs
npm run down    # stop both processes
```

- Data lives in `data/` and survives restarts. Delete `data/` to start completely fresh.
- Free ngrok URLs change whenever the tunnel restarts. To keep one link, claim the free static domain
  in the ngrok dashboard and run `NGROK_DOMAIN=your-name.ngrok-free.app npm run up`.
- Free ngrok shows a one-time "You are about to visit" page to browsers; visitors tap **Visit Site**.
- Auto-start after reboot: `npx pm2 startup` and run the `sudo …` line it prints.
