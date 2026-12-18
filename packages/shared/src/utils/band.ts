/**
 * Rasmiy IELTS yaxlitlash qoidasi:
 * - .25 -> .5 ga ko'tariladi
 * - .75 -> keyingi butun songa ko'tariladi
 * - Aks holda eng yaqin 0.5 ga yaxlitlanadi
 */
export function roundToIeltsBand(score: number): number {
  const clamped = Math.max(0, Math.min(9, score));
  const floor = Math.floor(clamped);
  const fraction = clamped - floor;

  if (fraction >= 0.75) {
    return Math.min(9, floor + 1);
  }
  if (fraction >= 0.25) {
    return floor + 0.5;
  }
  return floor;
}

/**
 * 4 ta ko'nikmaning o'rtachasini IELTS qoidasi bo'yicha 0.5 ga yaxlitlab hisoblaydi.
 */
export function calculateOverallBand(bands: {
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
}): number {
  const avg =
    (bands.listening + bands.reading + bands.writing + bands.speaking) / 4;
  return roundToIeltsBand(avg);
}

/**
 * Listening/Reading xom ballini (masalan, 10 ta savoldan 7 tasi yoki 40 tadan 30 tasi)
 * rasmiy IELTS 40 talik band jadvaliga proporsional moslashtiradi.
 */
export function rawScoreToBand(correct: number, total: number): number {
  if (total <= 0) return 0;
  const scaled40 = Math.round((Math.max(0, Math.min(correct, total)) / total) * 40);

  if (scaled40 >= 39) return 9.0;
  if (scaled40 >= 37) return 8.5;
  if (scaled40 >= 35) return 8.0;
  if (scaled40 >= 32) return 7.5;
  if (scaled40 >= 30) return 7.0;
  if (scaled40 >= 26) return 6.5;
  if (scaled40 >= 23) return 6.0;
  if (scaled40 >= 18) return 5.5;
  if (scaled40 >= 16) return 5.0;
  if (scaled40 >= 13) return 4.5;
  if (scaled40 >= 10) return 4.0;
  if (scaled40 >= 6) return 3.5;
  if (scaled40 >= 4) return 3.0;
  return 2.5;
}
