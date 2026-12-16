export function addDays(date, days) {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export function clampEase(ease) {
  return Math.max(1.3, Math.min(3, ease));
}

export function clampInterval(interval) {
  return Math.max(1, Math.min(180, interval));
}

export function previewIntervals(card) {
  const interval = card?.intervalDays || 1;
  const ease = card?.ease || 2.5;
  const repetitions = card?.repetitions || 0;
  const again = 1;
  const hard = clampInterval(Math.max(1, Math.round(interval * 1.2)));
  const good = clampInterval(repetitions === 0 ? 1 : repetitions === 1 ? 3 : Math.round(interval * ease));
  const easy = clampInterval(Math.max(4, Math.round(Math.max(interval, 1) * ease * 1.3)));
  return { again, hard, good, easy };
}

export function applyRating(card, rating) {
  const previousInterval = card?.intervalDays || 1;
  let ease = card?.ease || 2.5;
  let repetitions = card?.repetitions || 0;
  let lapses = card?.lapses || 0;
  let interval = previousInterval;
  let status = "learning";

  if (rating === "again") {
    lapses += 1;
    repetitions = 0;
    interval = 1;
    ease = clampEase(ease - 0.2);
    status = "revisit";
  } else if (rating === "hard") {
    interval = clampInterval(Math.max(1, Math.round(interval * 1.2)));
    ease = clampEase(ease - 0.15);
    status = "learning";
  } else if (rating === "good") {
    repetitions += 1;
    interval = repetitions === 1 ? 1 : repetitions === 2 ? 3 : clampInterval(Math.round(interval * ease));
    interval = clampInterval(interval);
    status = repetitions >= 2 ? "confident" : "learning";
  } else if (rating === "easy") {
    repetitions += 1;
    interval = clampInterval(Math.max(4, Math.round(Math.max(interval, 1) * ease * 1.3)));
    ease = clampEase(ease + 0.15);
    status = "confident";
  }

  return {
    intervalDays: interval,
    ease,
    repetitions,
    lapses,
    status,
  };
}
