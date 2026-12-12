# Shared Egret files

Each directory is named after the upstream Egret Rebuild commit and contains the merged set of vendored files requested by the games pinned to that commit. Each game's `vendor/SOURCE.md` records the upstream source and licenses. Its `engine-files.json` lists exactly which files to restore into `vendor/`.

Run `node tools/engine-files.mjs hydrate` from the repository root before serving the games locally or exporting a game directory. See the [game standard](../../docs/GAME-STANDARD.md#4-引擎副本--the-engine-copy) for engine updates.
