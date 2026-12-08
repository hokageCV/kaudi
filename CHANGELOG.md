# Changelog

## Fix 1

### pnpm esbuild build-script warning

**Problem:** `pnpm install` showed `ERR_PNPM_IGNORED_BUILDS` warning for esbuild.

**Root cause:** pnpm 11 blocks all package build scripts by default. The `allowBuilds` map in `pnpm-workspace.yaml` had a placeholder value (`"set this to true or false"`), so pnpm kept warning.

**Fix:** Set `esbuild: false` in `pnpm-workspace.yaml` — explicitly denies esbuild from running its native build step, which it doesn't need on most platforms anyway.

**Files changed:** `pnpm-workspace.yaml`

---

### Blank page on load (`$state` rune error)

**Problem:** Page loaded blank with console error: `The $state rune is only available inside .svelte and .svelte.js/ts files`.

**Root cause:** `src/lib/stores/game.ts` used `$state` runes but had a plain `.ts` extension. Svelte 5 only allows runes in files with `.svelte` or `.svelte.ts`/`.svelte.js` extensions.

**Fix:** Renamed `src/lib/stores/game.ts` → `src/lib/stores/game.svelte.ts` and updated all 5 component imports to `"../stores/game.svelte"`.

**Files changed:**
- `src/lib/stores/game.ts` → `src/lib/stores/game.svelte.ts` (rename)
- `src/lib/components/Board.svelte`
- `src/lib/components/PlayerPanel.svelte`
- `src/lib/components/Shells.svelte`
- `src/lib/components/TurnBanner.svelte`
- `src/lib/components/WinDialog.svelte`
