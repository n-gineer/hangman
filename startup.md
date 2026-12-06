```
### Master Prompt: Build BUSY Bar 2-Player Hangman App (`app.andre.hangman`)

Target Device: BUSY Bar at http://192.168.86.52
SDK: `@busy-app/busy-lib` v0.21.1 (`device.DisplayDraw`, `device.DisplayClear`, `listen("input", ...)`).
Screens:
- Front Screen (`display: 0`): 72x16 RGB LED matrix.
- Back Screen (`display: 1`): 160x80 monochrome OLED matrix.

---

### Game Specifications &amp; State Machine

Implement a 3-State Machine: `SETUP` -&gt; `PLAYING` -&gt; `GAMEOVER`.

#### State 1: `SETUP` (On-Device Secret Word Entry)
- **Front Screen (`display: 0`)**: Display splash title `HANGMAN` in cyan (so Player 2 watching the front display sees NO secret word details).
- **Back Screen (`display: 1`)**:
  - Show secret word builder interface for Player 1.
  - Controls: 
    - `wheel` / `wheel_up` / `wheel_down`: Scroll active letter `[A-Z]`.
    - `ok` or `start` (Short Press): Append highlighted letter to secret word.
    - `back` (Short Press): Remove last letter / backspace.
    - `start` (Hold / Long Press) or Scroll to `[DONE]` &amp; press `ok`: Lock secret word and transition to `PLAYING`.
- **Settings Fallback**: Read default word from `device.AppsSettingsGet()` or default to `"BUSY"` if setup is skipped.

#### State 2: `PLAYING` (Active Game Mode)
- **Front Screen (`display: 0`)**:
  - **Left (16x16)**: `xpmbitmap` rendering `buildGallowsXpm(strikes)` (0 to 10 strikes).
  - **Right (56x16)**:
    - Top Row: Secret word blanks (e.g. `B _ S Y` with guessed letters revealed in green `#86EFAC`, unrevealed in cyan `#38BDF8`).
    - Bottom Row: Strikes counter (e.g. `10 LIVES` in green down to `1 LIFE` in red).
- **Back Screen (`display: 1`)**:
  - Full A-Z alphabet grid showing guessed letters crossed out and current wheel selection highlighted.
- **Controls**:
  - `wheel`: Scroll through remaining UNGUESSED letters `[A-Z]`.
  - `ok` or `start`: Submit selected letter guess.
  - *(Resetting via `start` is DISABLED during `PLAYING` to prevent accidental resets).*
  - `strikes == 10`: Transition to `GAMEOVER` (Loss). Word fully revealed in Red.
  - `word completed`: Transition to `GAMEOVER` (Win). Display `YOU WIN!` splash.

#### State 3: `GAMEOVER` (Post-Game Results)
- **Front Screen (`display: 0`)**: Display final gallows (Red person on loss) and final word score.
- **Back Screen (`display: 1`)**: Prompts "Press START to Play Again".
- **Controls**:
  - `start` or `ok`: Reset state machine back to `SETUP` for a new round.
  - `back`: Unbind listeners and exit app cleanly.

---

### Step-by-Step File Creation Tasks

1. Create `src/appmeta/manifest.json`:
   - ID: `app.andre.hangman`
   - Title: "Hangman"
   - Permissions: Standard display &amp; settings access.

2. Create `src/gallows.ts`:
   - Note the file is already created in another AI tool but the copy / paste only gave a single line that needs line breaks and formatting. Edit actual code if needed.
   - Paste the 10-stage XPM generator (`buildGallowsXpm(strikes)`).

3. Create `src/game.ts`:
    - Note the file is already created in another AI tool but the copy / paste only gave a single line that needs line breaks and formatting. Edit actual code if needed.
   - Game state store managing `state` (`SETUP`, `PLAYING`, `GAMEOVER`), `secretWord`, `guessedLetters` (Set<string>), `strikes` (0-10), `cursorIndex`, `wins`, `losses`.

4. Create `src/main.ts`:
       - Note the file is already created in another AI tool but the copy / paste only gave a single line that needs line breaks and formatting. Edit actual code if needed.
   - Handle dual-display rendering (`display: 0` for Front LED, `display: 1` for Back OLED).
   - In `flushDraw()`, ALWAYS pass `nextElements` (full element stack) to `device.DisplayDraw` to avoid layer z-index clipping.
   - Listen to input events and update state according to the rules above.