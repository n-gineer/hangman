import { device } from "@shared/device";
import { loadValues } from "@shared/settings";
import {
  column,
  registerFontMaps,
  render,
  row,
  textWidth,
  type DisplayDrawParams,
  type Node,
} from "@busy-app/busy-lib";
import { bold, normal, small } from "@busy-app/busy-lib/fonts";
import { buildGallowsXpm } from "./gallows";
import { ALPHABET, FALLBACK_WORD, HangmanGame } from "./game";
import manifest from "./appmeta/manifest.json";

registerFontMaps(bold);
registerFontMaps(normal);
registerFontMaps(small);

const APP = manifest.id;

const FONT_BOLD = "bold" as const;
const FONT_NORMAL = "normal" as const;
const FONT_SMALL = "small" as const;

type DrawElement = NonNullable<DisplayDrawParams["elements"]>[number];

// Front RGB LED colors (#RRGGBBAA)
const CYAN = "#38BDF8FF";
const GREEN = "#86EFACFF";
const AMBER = "#F59E0BFF";
const RED = "#EF4444FF";
const WHITE = "#FFFFFFFF";
const GRAY = "#94A3B8FF";

// Back monochrome OLED shades (#RRGGBBAA)
const OLED_WHITE = "#FFFFFFFF";
const OLED_LIGHT = "#CCCCCCFF";
const OLED_DIM = "#555555FF";
const OLED_MUTED = "#94A3B8FF";
const OLED_BLACK = "#000000FF";

const FRONT_WIDTH = 72;
const FRONT_HEIGHT = 16;
const BACK_WIDTH = 160;
const BACK_SAFE_WIDTH = 128; // Leave right 32px clear for system status icons (BT, WiFi, battery)
const BACK_HEIGHT = 80;

const FRONT_GALLOWS_W = 16;
const FRONT_RIGHT_X = FRONT_GALLOWS_W + 2;
const FRONT_RIGHT_W = FRONT_WIDTH - FRONT_RIGHT_X; // 54px

const FONT_SMALL_CAP_TOP = 2;
const FONT_SMALL_CAP_H = 5;
const FONT_NORMAL_CAP_TOP = 2;
const FONT_NORMAL_CAP_H = 7;

/**
 * Builds elements for the Front RGB LED Display (72x16).
 */
function buildFrontElements(game: HangmanGame): DrawElement[] {
  if (game.state === "SETUP") {
    // Player 2 sees no word length or letters during setup.
    const splash = column(
      {
        width: FRONT_WIDTH,
        height: FRONT_HEIGHT,
        justify: "center",
        align: "center",
        gap: 1,
      },
      [
        {
          type: "text",
          id: "f-title",
          text: "HANGMAN",
          font: FONT_BOLD,
          color: CYAN,
        },
        {
          type: "text",
          id: "f-sub",
          text: "SET ON BACK",
          font: FONT_SMALL,
          color: GRAY,
        },
      ],
    );
    return render(splash, {
      display: "front",
      width: FRONT_WIDTH,
      height: FRONT_HEIGHT,
    });
  }

  const gallows: DrawElement = {
    type: "xpmbitmap",
    id: "f-gallows",
    display: "front",
    x: 0,
    y: 0,
    data: buildGallowsXpm(game.strikes),
    z_index: 1,
  };

  if (game.state === "PLAYING") {
    const wordElements = buildFrontWordRow(game);
    const activeChar = game.getActivePlayChar();
    const lives = game.maxStrikes - game.strikes;
    const livesText = `${lives} ${lives === 1 ? "LIFE" : "LIVES"}`;
    const livesColor =
      game.strikes >= 8 ? RED : game.strikes >= 5 ? AMBER : GREEN;
    const guessText = `<${activeChar}>`;
    const guessW = textWidth(guessText, FONT_SMALL);
    const bottomY = FRONT_HEIGHT - FONT_SMALL_CAP_H - FONT_SMALL_CAP_TOP;

    const guessElement: DrawElement = {
      type: "text",
      id: "f-guess",
      display: "front",
      x: FRONT_RIGHT_X,
      y: bottomY,
      text: guessText,
      font: FONT_SMALL,
      color: WHITE,
      z_index: 1,
    };

    const statusElement: DrawElement = {
      type: "text",
      id: "f-status",
      display: "front",
      x: FRONT_RIGHT_X + guessW + 2,
      y: bottomY,
      text: livesText,
      font: FONT_SMALL,
      color: livesColor,
      z_index: 1,
    };

    return [gallows, ...wordElements, guessElement, statusElement];
  }

  // GAMEOVER state
  const topText = game.isWin ? "YOU WIN!" : "GAME OVER";
  const topColor = game.isWin ? GREEN : RED;
  const topElement: DrawElement = {
    type: "text",
    id: "f-over-top",
    display: "front",
    x: FRONT_RIGHT_X,
    y: -FONT_SMALL_CAP_TOP,
    text: topText,
    font: FONT_SMALL,
    color: topColor,
    z_index: 1,
  };

  const botText = `${game.secretWord} ${game.wins}-${game.losses}`;
  const botWidth = textWidth(botText, FONT_SMALL);
  const scoreElement: DrawElement = {
    type: "text",
    id: "f-over-bot",
    display: "front",
    x: FRONT_RIGHT_X,
    y: FRONT_HEIGHT - FONT_SMALL_CAP_H - FONT_SMALL_CAP_TOP,
    text: botText,
    font: FONT_SMALL,
    color: game.isWin ? WHITE : RED,
    z_index: 1,
    ...(botWidth > FRONT_RIGHT_W
      ? {
          width: FRONT_RIGHT_W,
          scroll_rate: 800,
          scroll_start_delay: 800,
          scroll_repeat_delay: 1500,
        }
      : {}),
  };

  return [gallows, topElement, scoreElement];
}

/**
 * Builds the color-coded secret word row on the front right panel (54px wide),
 * falling back to a single scrolling text element for very long words.
 */
function buildFrontWordRow(game: HangmanGame): DrawElement[] {
  const chars = game.secretWord.split("");
  const gap = 1;
  let totalWidth = chars.length > 1 ? gap * (chars.length - 1) : 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const glyph = ch === " " ? " " : game.guessedLetters.has(ch) ? ch : "_";
    totalWidth += textWidth(glyph, FONT_SMALL);
  }

  if (totalWidth > FRONT_RIGHT_W) {
    return [
      {
        type: "text",
        id: "f-word-scroll",
        display: "front",
        x: FRONT_RIGHT_X,
        y: -FONT_SMALL_CAP_TOP,
        width: FRONT_RIGHT_W,
        scroll_rate: 800,
        scroll_start_delay: 800,
        scroll_repeat_delay: 1500,
        text: game.getMaskedWord(),
        font: FONT_SMALL,
        color: CYAN,
        z_index: 1,
      },
    ];
  }

  const out: DrawElement[] = [];
  let cursorX = FRONT_RIGHT_X;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === " ") {
      cursorX += textWidth(" ", FONT_SMALL) + gap;
      continue;
    }
    const revealed = game.guessedLetters.has(ch);
    const glyph = revealed ? ch : "_";
    out.push({
      type: "text",
      id: `f-wc-${i}`,
      display: "front",
      x: cursorX,
      y: -FONT_SMALL_CAP_TOP,
      text: glyph,
      font: FONT_SMALL,
      color: revealed ? GREEN : CYAN,
      z_index: 1,
    });
    cursorX += textWidth(glyph, FONT_SMALL) + gap;
  }
  return out;
}

/**
 * Builds elements for the Back Monochrome OLED Display (160x80).
 */
function buildBackElements(game: HangmanGame): DrawElement[] {
  if (game.state === "SETUP") {
    return buildBackSetup(game);
  }
  if (game.state === "PLAYING") {
    return buildBackPlaying(game);
  }
  return buildBackGameOver(game);
}

function buildBackSetup(game: HangmanGame): DrawElement[] {
  const elements: DrawElement[] = [
    {
      type: "text",
      id: "b-s-title",
      display: "back",
      x: 2,
      y: 0,
      text: "P1: ENTER SECRET WORD",
      font: FONT_BOLD,
      color: OLED_WHITE,
      z_index: 1,
    },
    {
      type: "text",
      id: "b-s-word",
      display: "back",
      x: 2,
      y: 13,
      text:
        game.secretWord.length > 0
          ? `WORD: ${game.secretWord}`
          : `WORD: _ (DEF: ${game.defaultWord})`,
      font: FONT_SMALL,
      color: game.secretWord.length > 0 ? OLED_WHITE : OLED_LIGHT,
      z_index: 1,
    },
    {
      type: "text",
      id: "b-s-help",
      display: "back",
      x: 2,
      y: 69,
      text: "OK:ADD  BACK:DEL  HOLD START",
      font: FONT_SMALL,
      color: OLED_MUTED,
      z_index: 1,
    },
  ];

  // 28-slot setup grid inside x=2..128: A-J (10), K-T (10), U-Z (6) + SPC + DONE
  const cellW = 12;
  const cellH = 12;
  const rowYs = [26, 39, 52];

  for (let i = 0; i < ALPHABET.length; i++) {
    const ch = ALPHABET[i];
    const rowIdx = i < 10 ? 0 : i < 20 ? 1 : 2;
    const colIdx = rowIdx === 0 ? i : rowIdx === 1 ? i - 10 : i - 20;
    const cx = 2 + colIdx * cellW;
    const cy = rowYs[rowIdx];
    const selected = game.cursorIndex === i;

    if (selected) {
      elements.push({
        type: "rectangle",
        id: "b-s-sel",
        display: "back",
        x: cx,
        y: cy,
        width: cellW,
        height: cellH,
        radius: 1,
        fill: "solid",
        fill_colors: [OLED_WHITE],
        border_width: 0,
        z_index: 1,
      });
    }

    const glyphW = textWidth(ch, FONT_NORMAL);
    elements.push({
      type: "text",
      id: `b-s-ch-${i}`,
      display: "back",
      x: cx + Math.floor((cellW - glyphW) / 2),
      y:
        cy +
        Math.floor((cellH - FONT_NORMAL_CAP_H) / 2) -
        FONT_NORMAL_CAP_TOP,
      text: ch,
      font: FONT_NORMAL,
      color: selected ? OLED_BLACK : OLED_WHITE,
      z_index: 2,
    });
  }

  // [SPC] slot at index 26
  const spcSelected = game.isSpaceSelected();
  const spcX = 76;
  const spcY = rowYs[2];
  const spcW = 24;
  if (spcSelected) {
    elements.push({
      type: "rectangle",
      id: "b-s-sel",
      display: "back",
      x: spcX,
      y: spcY,
      width: spcW,
      height: cellH,
      radius: 1,
      fill: "solid",
      fill_colors: [OLED_WHITE],
      border_width: 0,
      z_index: 1,
    });
  } else {
    elements.push({
      type: "rectangle",
      id: "b-s-spc-box",
      display: "back",
      x: spcX,
      y: spcY,
      width: spcW,
      height: cellH,
      radius: 1,
      fill: "none",
      border_width: 1,
      border_color: OLED_MUTED,
      z_index: 1,
    });
  }
  const spcTextW = textWidth("SPC", FONT_SMALL);
  elements.push({
    type: "text",
    id: "b-s-spc-txt",
    display: "back",
    x: spcX + Math.floor((spcW - spcTextW) / 2),
    y: spcY + Math.floor((cellH - FONT_SMALL_CAP_H) / 2) - FONT_SMALL_CAP_TOP,
    text: "SPC",
    font: FONT_SMALL,
    color: spcSelected ? OLED_BLACK : OLED_WHITE,
    z_index: 2,
  });

  // [DONE] slot at index 27
  const doneSelected = game.isDoneSelected();
  const doneX = 102;
  const doneY = rowYs[2];
  const doneW = 26;
  if (doneSelected) {
    elements.push({
      type: "rectangle",
      id: "b-s-sel",
      display: "back",
      x: doneX,
      y: doneY,
      width: doneW,
      height: cellH,
      radius: 1,
      fill: "solid",
      fill_colors: [OLED_WHITE],
      border_width: 0,
      z_index: 1,
    });
  } else {
    elements.push({
      type: "rectangle",
      id: "b-s-done-box",
      display: "back",
      x: doneX,
      y: doneY,
      width: doneW,
      height: cellH,
      radius: 1,
      fill: "none",
      border_width: 1,
      border_color: OLED_MUTED,
      z_index: 1,
    });
  }

  const doneTextW = textWidth("DONE", FONT_SMALL);
  elements.push({
    type: "text",
    id: "b-s-done-txt",
    display: "back",
    x: doneX + Math.floor((doneW - doneTextW) / 2),
    y:
      doneY +
      Math.floor((cellH - FONT_SMALL_CAP_H) / 2) -
      FONT_SMALL_CAP_TOP,
    text: "DONE",
    font: FONT_SMALL,
    color: doneSelected ? OLED_BLACK : OLED_WHITE,
    z_index: 2,
  });

  return elements;
}

function buildBackPlaying(game: HangmanGame): DrawElement[] {
  const activeChar = game.getActivePlayChar();
  const lives = game.maxStrikes - game.strikes;
  const livesText = `LIVES: ${lives}`;
  const livesW = textWidth(livesText, FONT_SMALL);

  const elements: DrawElement[] = [
    {
      type: "text",
      id: "b-p-head",
      display: "back",
      x: 2,
      y: 0,
      text: `GUESS: < ${activeChar} >`,
      font: FONT_BOLD,
      color: OLED_WHITE,
      z_index: 1,
    },
    {
      type: "text",
      id: "b-p-lives",
      display: "back",
      x: BACK_SAFE_WIDTH - livesW,
      y: 2,
      text: livesText,
      font: FONT_SMALL,
      color: OLED_LIGHT,
      z_index: 1,
    },
    {
      type: "text",
      id: "b-p-stats",
      display: "back",
      x: 2,
      y: 13,
      text: `STRIKES: ${game.strikes}/10  W:${game.wins} L:${game.losses}`,
      font: FONT_SMALL,
      color: OLED_LIGHT,
      z_index: 1,
    },
    {
      type: "text",
      id: "b-p-help",
      display: "back",
      x: 2,
      y: 69,
      text: "WHEEL:PICK  OK/START:GUESS",
      font: FONT_SMALL,
      color: OLED_MUTED,
      z_index: 1,
    },
  ];

  // Full A-Z grid (3 rows x 9 cols) inside x=2..128
  const cellW = 14;
  const cellH = 12;
  const startX = 2;
  const rowYs = [25, 38, 51];

  for (let i = 0; i < ALPHABET.length; i++) {
    const ch = ALPHABET[i];
    const rowIdx = Math.floor(i / 9);
    const colIdx = i % 9;
    const cx = startX + colIdx * cellW;
    const cy = rowYs[rowIdx];

    const isSelected = ch === activeChar;
    const isGuessed = game.guessedLetters.has(ch);

    if (isSelected) {
      elements.push({
        type: "rectangle",
        id: "b-p-sel",
        display: "back",
        x: cx,
        y: cy,
        width: cellW,
        height: cellH,
        radius: 1,
        fill: "solid",
        fill_colors: [OLED_WHITE],
        border_width: 0,
        z_index: 1,
      });
    }

    const glyphW = textWidth(ch, FONT_NORMAL);
    elements.push({
      type: "text",
      id: `b-p-az-${ch}`,
      display: "back",
      x: cx + Math.floor((cellW - glyphW) / 2),
      y:
        cy +
        Math.floor((cellH - FONT_NORMAL_CAP_H) / 2) -
        FONT_NORMAL_CAP_TOP,
      text: ch,
      font: FONT_NORMAL,
      color: isSelected ? OLED_BLACK : isGuessed ? OLED_DIM : OLED_WHITE,
      z_index: 2,
    });

    if (isGuessed) {
      elements.push({
        type: "rectangle",
        id: `b-p-x-${ch}`,
        display: "back",
        x: cx + 1,
        y: cy + Math.floor(cellH / 2),
        width: cellW - 2,
        height: 1,
        fill: "solid",
        fill_colors: [OLED_WHITE],
        border_width: 0,
        z_index: 3,
      });
    }
  }

  return elements;
}

function buildBackGameOver(game: HangmanGame): DrawElement[] {
  const secretLine = `SECRET: ${game.secretWord}`;
  const secretWidth = textWidth(secretLine, FONT_NORMAL);
  const secretNode: Node = {
    type: "text",
    id: "b-g-word",
    text: secretLine,
    font: FONT_NORMAL,
    color: OLED_WHITE,
    ...(secretWidth > BACK_WIDTH - 8
      ? {
          width: BACK_WIDTH - 8,
          scroll_rate: 800,
          scroll_start_delay: 800,
          scroll_repeat_delay: 1500,
        }
      : {}),
  };

  const root = column(
    {
      width: BACK_WIDTH,
      height: BACK_HEIGHT,
      justify: "between",
      align: "center",
      padding: { top: 4, bottom: 4, left: 4, right: 4 },
    },
    [
      {
        type: "text",
        id: "b-g-head",
        text: game.isWin ? "VICTORY!" : "DEFEAT!",
        font: FONT_BOLD,
        color: OLED_WHITE,
      },
      secretNode,
      {
        type: "text",
        id: "b-g-score",
        text: `WINS: ${game.wins}  LOSSES: ${game.losses}`,
        font: FONT_SMALL,
        color: OLED_LIGHT,
      },
      row({ justify: "center", align: "center" }, [
        {
          type: "text",
          id: "b-g-restart",
          text: "PRESS START TO PLAY AGAIN",
          font: FONT_SMALL,
          color: OLED_WHITE,
        },
      ]),
      {
        type: "text",
        id: "b-g-exit",
        text: "PRESS BACK TO EXIT",
        font: FONT_SMALL,
        color: OLED_MUTED,
      },
    ],
  );

  return render(root, {
    display: "back",
    width: BACK_WIDTH,
    height: BACK_HEIGHT,
  });
}

function parseWheelDelta(event: BusyInputEvent): number {
  if (event.key === "encoder") {
    return event.delta;
  }
  const raw = event as { key: string; action?: string; delta?: number };
  if (raw.action === "release") return 0;
  if (raw.key === "wheel") {
    if (typeof raw.delta === "number") return raw.delta;
    return raw.action === "wheel_down" ||
      raw.action === "down" ||
      raw.action === "counterclockwise"
      ? -1
      : 1;
  }
  if (raw.key === "wheel_up" || raw.key === "up") return 1;
  if (raw.key === "wheel_down" || raw.key === "down") return -1;
  return 0;
}

function main(): void {
  let stopped = false;
  let drawing = false;
  let needsRedraw = false;
  let activeElementIds = new Set<string>();
  let prevState: string | null = null;

  const game = new HangmanGame(FALLBACK_WORD);

  const report = (error: unknown): void => {
    console.error(
      `${APP}: ${error instanceof Error ? error.message : String(error)}`,
    );
  };

  const flushDraw = async (): Promise<void> => {
    if (drawing || stopped) {
      needsRedraw = true;
      return;
    }

    drawing = true;
    try {
      do {
        needsRedraw = false;
        if (stopped) break;

        const nextElements: DrawElement[] = [
          ...buildFrontElements(game),
          ...buildBackElements(game),
        ];

        const nextIds = new Set<string>();
        for (let i = 0; i < nextElements.length; i++) {
          nextIds.add(nextElements[i].id);
        }

        if (prevState !== null && prevState !== game.state) {
          await device.DisplayClear({ application_name: APP });
          activeElementIds.clear();
        } else {
          const removedIds: string[] = [];
          activeElementIds.forEach((id) => {
            if (!nextIds.has(id)) removedIds.push(id);
          });

          if (removedIds.length > 0) {
            await device.DisplayClear({
              application_name: APP,
              element_ids: removedIds,
            });
            for (let i = 0; i < removedIds.length; i++) {
              activeElementIds.delete(removedIds[i]);
            }
          }
        }

        if (stopped) break;

        await device.DisplayDraw({
          application_name: APP,
          priority: 50,
          elements: nextElements,
        });
        activeElementIds = nextIds;
        prevState = game.state;
      } while (needsRedraw && !stopped);
    } finally {
      drawing = false;
    }
  };

  const scheduleDraw = (): void => {
    if (stopped) return;
    void flushDraw().catch(report);
  };

  const loadDefaultWord = async (): Promise<void> => {
    let loaded = false;
    try {
      const doc = await device.AppsSettingsGet({ app_id: APP });
      const raw = doc?.values?.default_word;
      if (typeof raw === "string") {
        game.setDefaultWord(raw);
        loaded = true;
      }
    } catch (error) {
      report(error);
    }

    if (!loaded) {
      const values = await loadValues();
      const raw = values?.default_word;
      if (typeof raw === "string") {
        game.setDefaultWord(raw);
      }
    }

    if (!stopped && game.state === "SETUP") {
      scheduleDraw();
    }
  };

  let unbind: BusyUnbind = () => {};

  const exitApp = (): void => {
    if (stopped) return;
    stopped = true;
    needsRedraw = false;
    void device.DisplayClear({ application_name: APP }).catch(report);
    // Schedule unbind outside the input callback so the callback finishes cleanly.
    setTimeout(unbind, 0);
  };

  unbind = listen("input", (event) => {
    if (stopped) return;

    const wheelDelta = parseWheelDelta(event);
    if (wheelDelta !== 0) {
      game.scroll(wheelDelta);
      scheduleDraw();
      return;
    }

    if (game.state === "SETUP") {
      if (
        (event.key === "ok" || event.key === "start") &&
        event.action === "short"
      ) {
        game.confirmSetupSelection();
        scheduleDraw();
      } else if (event.key === "start" && event.action === "long") {
        game.startRound();
        scheduleDraw();
      } else if (event.key === "back" && event.action === "short") {
        game.backspaceSetup();
        scheduleDraw();
      } else if (event.key === "back" && event.action === "long") {
        exitApp();
      }
      return;
    }

    if (game.state === "PLAYING") {
      if (
        (event.key === "ok" || event.key === "start") &&
        event.action === "short"
      ) {
        game.submitGuess();
        scheduleDraw();
      } else if (event.key === "back" && event.action === "long") {
        exitApp();
      }
      // Note: start long-press is intentionally ignored during PLAYING.
      return;
    }

    // GAMEOVER state
    if (
      (event.key === "ok" || event.key === "start") &&
      event.action === "short"
    ) {
      game.resetToSetup();
      scheduleDraw();
    } else if (event.key === "back" && event.action === "short") {
      exitApp();
    }
  });

  scheduleDraw();
  void loadDefaultWord().catch(report);
}

main();
