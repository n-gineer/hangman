export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const SPACE_INDEX = ALPHABET.length; // 26 
export const DONE_INDEX = ALPHABET.length + 1; // 27
export const SPACE_TOKEN = "[SPC]";
export const DONE_TOKEN = "[DONE]";
export const MAX_WORD_LENGTH = 40;
export const MAX_STRIKES = 10;
export const FALLBACK_WORD = "NOT NOW I AM BUSY";

export type GameState = "SETUP" | "PLAYING" | "GAMEOVER";

/** Normalizes a candidate secret word to uppercase A-Z and single spaces within max length. */
export function sanitizeWord(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z ]/g, "")
    .replace(/ +/g, " ")
    .trim()
    .slice(0, MAX_WORD_LENGTH);
}

/**
 * 3-state Hangman game store (`SETUP` -> `PLAYING` -> `GAMEOVER`).
 */
export class HangmanGame {
  public state: GameState = "SETUP";
  public secretWord: string = "";
  public defaultWord: string;
  public guessedLetters: Set<string> = new Set();
  public strikes: number = 0;
  public readonly maxStrikes: number = MAX_STRIKES;
  public cursorIndex: number = DONE_INDEX;
  public wins: number = 0;
  public losses: number = 0;

  constructor(defaultWord: string = FALLBACK_WORD) {
    const clean = sanitizeWord(defaultWord);
    this.defaultWord = clean.length > 0 ? clean : FALLBACK_WORD;
  }

  /** Updates the settings fallback word when valid A-Z text is provided. */
  public setDefaultWord(raw: string): void {
    const clean = sanitizeWord(raw);
    if (clean.length > 0) {
      this.defaultWord = clean;
    }
  }

  /** True when the secret word is non-empty and all A-Z letters have been guessed. */
  public get isWin(): boolean {
    if (this.secretWord.length === 0) return false;
    for (let i = 0; i < this.secretWord.length; i++) {
      const ch = this.secretWord[i];
      if (ch !== " " && !this.guessedLetters.has(ch)) return false;
    }
    return true;
  }

  /** Active setup selection label (`A`..`Z`, `[SPC]`, or `[DONE]`). */
  public getActiveSetupChar(): string {
    if (this.cursorIndex === SPACE_INDEX) return SPACE_TOKEN;
    if (this.cursorIndex === DONE_INDEX) return DONE_TOKEN;
    return ALPHABET[this.cursorIndex] ?? "A";
  }

  /** True when setup cursor points at `[SPC]`. */
  public isSpaceSelected(): boolean {
    return this.state === "SETUP" && this.cursorIndex === SPACE_INDEX;
  }

  /** True when setup cursor points at `[DONE]`. */
  public isDoneSelected(): boolean {
    return this.state === "SETUP" && this.cursorIndex === DONE_INDEX;
  }

  /** Active play cursor letter (`A`..`Z`), always pointing to an unguessed letter if any remain. */
  public getActivePlayChar(): string {
    return ALPHABET[this.cursorIndex] ?? "A";
  }

  /** Remaining unguessed letters in A-Z order. */
  public getAvailableLetters(): string[] {
    const out: string[] = [];
    for (let i = 0; i < ALPHABET.length; i++) {
      const ch = ALPHABET[i];
      if (!this.guessedLetters.has(ch)) out.push(ch);
    }
    return out;
  }

  /** Masked word string formatted with spaces (e.g. `B _ S Y`). */
  public getMaskedWord(): string {
    return this.secretWord
      .split("")
      .map((ch) => (ch === " " || this.guessedLetters.has(ch) ? ch : "_"))
      .join(" ");
  }

  /** Scrolls the cursor forward (+1) or backward (-1) according to current state. */
  public scroll(delta: number): void {
    if (delta === 0) return;
    const step = delta > 0 ? 1 : -1;

    if (this.state === "SETUP") {
      const total = DONE_INDEX + 1;
      this.cursorIndex = (this.cursorIndex + step + total) % total;
      return;
    }

    if (this.state === "PLAYING") {
      const len = ALPHABET.length;
      for (let offset = 1; offset <= len; offset++) {
        const candidate = (this.cursorIndex + step * offset + len * 2) % len;
        if (!this.guessedLetters.has(ALPHABET[candidate])) {
          this.cursorIndex = candidate;
          return;
        }
      }
    }
  }

  /** Appends the active setup letter/space, or locks the word if `[DONE]` is selected. */
  public confirmSetupSelection(): void {
    if (this.state !== "SETUP") return;
    if (this.isDoneSelected()) {
      this.startRound();
      return;
    }
    if (this.secretWord.length >= MAX_WORD_LENGTH) return;
    if (this.isSpaceSelected()) {
      if (this.secretWord.length > 0 && !this.secretWord.endsWith(" ")) {
        this.secretWord += " ";
      }
      return;
    }
    this.secretWord += this.getActiveSetupChar();
  }

  /** Removes the last letter from the secret word during setup. */
  public backspaceSetup(): void {
    if (this.state !== "SETUP") return;
    if (this.secretWord.length > 0) {
      this.secretWord = this.secretWord.slice(0, -1);
    }
  }

  /** Locks in the secret word (falling back to defaultWord if empty) and starts play. */
  public startRound(): void {
    if (this.state !== "SETUP") return;
    this.secretWord = this.secretWord.trim();
    if (this.secretWord.length === 0) {
      this.secretWord = this.defaultWord;
    }
    this.guessedLetters.clear();
    this.strikes = 0;
    this.cursorIndex = 0;
    this.state = "PLAYING";
  }

  /** Submits the currently highlighted letter guess during play. */
  public submitGuess(): void {
    if (this.state !== "PLAYING") return;
    const ch = this.getActivePlayChar();
    if (this.guessedLetters.has(ch)) return;

    this.guessedLetters.add(ch);

    if (!this.secretWord.includes(ch)) {
      this.strikes = Math.min(this.maxStrikes, this.strikes + 1);
      if (this.strikes >= this.maxStrikes) {
        this.losses += 1;
        this.state = "GAMEOVER";
        return;
      }
    } else if (this.isWin) {
      this.wins += 1;
      this.state = "GAMEOVER";
      return;
    }

    // Advance cursor to the next remaining unguessed letter.
    this.scroll(1);
  }

  /** Resets the round state back to SETUP while preserving session wins and losses. */
  public resetToSetup(): void {
    this.state = "SETUP";
    this.secretWord = "";
    this.guessedLetters.clear();
    this.strikes = 0;
    this.cursorIndex = DONE_INDEX;
  }
}
