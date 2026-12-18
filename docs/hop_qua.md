# Hộp quà may mắn

A real-time "lucky gift box" game for a class. Each child gets one box; parents
play at the same time from their phones through one link. A few boxes hold a
participation ticket, the rest hold messages the teacher writes. The game runs
for free on Google Apps Script + Google Sheets under the teacher's own account.

Unlike the other tools, the game is a separate web app: the toolbox only
packages it. Its source and developer notes are in
[`tools/hop_qua/web/`](../tools/hop_qua/web/README.md).

## Web UI

Page `/hop-qua`:

1. Enter the class name (shown in the header and on the golden ticket; leave
   empty to hide it) and the initial admin password (default `hopqua`, at
   least 4 characters).
2. Download the zip: `Code.gs`, `Index.html`, `appsscript.json` and the
   teacher guide `HUONG-DAN.md`.
3. Follow the guide (also shown on the page): paste the files into an Apps
   Script project bound to a Google Sheet, run `setup`, deploy as a web app,
   send the link to parents.

## CLI

```bash
python3 -m tools.hop_qua --lop "Mầm 1" --password abcd -o hop_qua.zip
```

| Option | Default | Meaning |
|--------|---------|---------|
| `-l`, `--lop` | empty | Class name; empty hides it |
| `-p`, `--password` | `hopqua` | Initial admin password (min 4 characters) |
| `-o`, `--output` | `hop_qua_apps_script.zip` | Output zip |

## How packaging works

`tools/hop_qua/apps_script/` is the committed output of `npm run build` in
`web/`. `generator.py` rewrites two lines of `GAME_CONFIG` in `Code.gs`
(`className`, `defaultPassword`) and zips the files. After changing the game,
rebuild and commit `apps_script/`, otherwise the toolbox keeps serving the old
build.

The admin password set in the game's admin page is stored in Script
Properties (`ADMIN_PASSWORD`) and overrides the initial one.
