const COLOR_NONE = ". c none";
const COLOR_GALLOWS = "g c #38BDF8"; // Cyan gallows
const COLOR_ROPE = "r c #F59E0B"; // Amber rope
const COLOR_BODY = "y c #FDE047"; // Yellow figure
const COLOR_EYE = "e c #FFFFFF"; // White eyes
const COLOR_MOUTH = "m c #CBD5E1"; // Silver mouth
const COLOR_DEAD = "d c #EF4444"; // Bright Red (Strike 10)

/**
 * Returns a 16x16 XPM2 formatted string for the given strike count (0 to 10).
 */
export function buildGallowsXpm(strikes: number): string {
  const grid: string[][] = Array.from({ length: 16 }, () =>
    Array<string>(16).fill("."),
  );

  const set = (x: number, y: number, char: string): void => {
    if (x >= 0 && x < 16 && y >= 0 && y < 16) {
      grid[y][x] = char;
    }
  };

  const isDead = strikes >= 10;
  const personColor = isDead ? "d" : "y";
  const eyeColor = isDead ? "d" : "e";
  const mouthColor = isDead ? "d" : "m";

  // Strike 1: Base Line (x: 1..7, y: 15)
  if (strikes >= 1) {
    for (let x = 1; x <= 7; x++) set(x, 15, "g");
  }

  // Strike 2: Vertical Post (x: 2, y: 1..15)
  if (strikes >= 2) {
    for (let y = 1; y <= 15; y++) set(2, y, "g");
  }

  // Strike 3: Top Beam (x: 2..10, y: 1)
  if (strikes >= 3) {
    for (let x = 2; x <= 10; x++) set(x, 1, "g");
  }

  // Strike 4: Rope (x: 10, y: 2..3)
  if (strikes >= 4) {
    set(10, 2, "r");
    set(10, 3, "r");
  }

  // Strike 5: Head + Face (x: 8..12, y: 4..8)
  if (strikes >= 5) {
    for (let x = 9; x <= 11; x++) set(x, 4, personColor); // Top
    for (let x = 9; x <= 11; x++) set(x, 8, personColor); // Bottom
    set(8, 5, personColor);
    set(12, 5, personColor);
    set(8, 6, personColor);
    set(12, 6, personColor);
    set(8, 7, personColor);
    set(12, 7, personColor);
    set(9, 5, eyeColor);
    set(11, 5, eyeColor);
    set(10, 7, mouthColor);
  }

  // Strike 6: Torso (x: 10, y: 9..12)
  if (strikes >= 6) {
    for (let y = 9; y <= 12; y++) set(10, y, personColor);
  }

  // Strike 7: Left Arm (x: 8..9, y: 10)
  if (strikes >= 7) {
    set(8, 10, personColor);
    set(9, 10, personColor);
  }

  // Strike 8: Right Arm (x: 11..12, y: 10)
  if (strikes >= 8) {
    set(11, 10, personColor);
    set(12, 10, personColor);
  }

  // Strike 9: Left Leg (x: 9, y: 13..14)
  if (strikes >= 9) {
    set(9, 13, personColor);
    set(9, 14, personColor);
  }

  // Strike 10: Right Leg (x: 11, y: 13..14) + Red figure
  if (strikes >= 10) {
    set(11, 13, personColor);
    set(11, 14, personColor);
  }

  const header = [
    "! XPM2",
    "16 16 7 1",
    COLOR_NONE,
    COLOR_GALLOWS,
    COLOR_ROPE,
    COLOR_BODY,
    COLOR_EYE,
    COLOR_MOUTH,
    COLOR_DEAD,
  ];
  const bodyLines = grid.map((row) => row.join(""));
  return [...header, ...bodyLines].join("\n");
}
