const UNICODE_FRACTIONS = {
  "¼": "1/4",
  "½": "1/2",
  "¾": "3/4",
  "⅓": "1/3",
  "⅔": "2/3",
  "⅛": "1/8",
};

function normalizeUnicodeFractions(text) {
  let result = text;
  for (const [sym, ascii] of Object.entries(UNICODE_FRACTIONS)) {
    result = result.replaceAll(sym, ` ${ascii}`);
  }
  return result.replace(/\s+/g, " ").trim();
}

function parseFractionToken(token) {
  const parts = token.split("/");
  if (parts.length !== 2) return Number.NaN;
  const num = Number(parts[0]);
  const den = Number(parts[1]);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
    return Number.NaN;
  }
  return num / den;
}

function parseSingleNumber(expr) {
  const clean = expr.trim();
  const mixed = clean.match(/^(\d+)\s+(\d+\/\d+)$/);
  if (mixed) {
    return Number(mixed[1]) + parseFractionToken(mixed[2]);
  }
  if (/^\d+\/\d+$/.test(clean)) {
    return parseFractionToken(clean);
  }
  const num = Number(clean);
  return Number.isFinite(num) ? num : Number.NaN;
}

function formatNumber(value) {
  if (!Number.isFinite(value) || value <= 0) return "";
  const whole = Math.floor(value);
  const frac = value - whole;

  const commonFractions = [
    [0.25, "1/4"],
    [0.33, "1/3"],
    [0.5, "1/2"],
    [0.67, "2/3"],
    [0.75, "3/4"],
  ];

  if (frac < 0.06) return String(whole || "");
  if (frac > 0.94) return String(whole + 1);

  for (const [target, label] of commonFractions) {
    if (Math.abs(frac - target) < 0.06) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }

  return Number(value.toFixed(1)).toString();
}

function parseIngredientLine(rawLine, ownedNames) {
  const withoutBullet = rawLine.replace(/^[-*•]\s*/, "").trim();
  const hasExtraMarker = /\((?:extra|missing|optional)\)|\[extra\]/i.test(
    withoutBullet
  );
  const cleanedLine = withoutBullet
    .replace(/\s*\((?:extra|missing)\)/gi, "")
    .replace(/\s*\[extra\]/gi, "")
    .trim();

  const normalized = normalizeUnicodeFractions(cleanedLine);
  const qtyMatch = normalized.match(
    /^((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*[-–]\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?)\s+(.*)$/
  );

  let quantity = null;
  let rest = cleanedLine;

  if (qtyMatch) {
    const rawQty = qtyMatch[1];
    rest = qtyMatch[2].trim();
    const rangeParts = rawQty.split(/\s*[-–]\s*/);
    if (rangeParts.length === 2) {
      const min = parseSingleNumber(rangeParts[0]);
      const max = parseSingleNumber(rangeParts[1]);
      if (Number.isFinite(min) && Number.isFinite(max)) {
        quantity = { min, max };
      }
    } else {
      const val = parseSingleNumber(rawQty);
      if (Number.isFinite(val)) {
        quantity = { min: val, max: val };
      }
    }
  }

  const lowerRest = rest.toLowerCase();
  const matchesOwned = ownedNames.some((owned) => {
    const token = owned.trim().toLowerCase();
    return token.length >= 2 && lowerRest.includes(token);
  });

  // Always let water pass as a pantry basic
  const isWater = /\bwater\b/i.test(rest);
  const isExtra = hasExtraMarker || (!matchesOwned && !isWater && ownedNames.length > 0);

  return {
    raw: cleanedLine,
    quantity,
    rest,
    isExtra,
  };
}

export function scaleIngredientText(item, scaleFactor) {
  if (!item.quantity || scaleFactor === 1) {
    return item.raw;
  }

  const { min, max } = item.quantity;
  const scaledMin = formatNumber(min * scaleFactor);
  const scaledMax = formatNumber(max * scaleFactor);

  if (min !== max && scaledMin && scaledMax) {
    return `${scaledMin}-${scaledMax} ${item.rest}`;
  }
  return scaledMin ? `${scaledMin} ${item.rest}` : item.raw;
}

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0
    ? `${hrs}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

function extractStepDurations(text) {
  const regex =
    /(\d+(?:\.\d+)?)(?:\s*(?:-|to|–)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;
  const durations = [];
  const seen = new Set();

  let match;
  while ((match = regex.exec(text)) !== null) {
    const primary = Number(match[2] || match[1]);
    if (!Number.isFinite(primary) || primary <= 0) continue;

    const unit = match[3].toLowerCase();
    let seconds = 0;
    if (unit.startsWith("h")) seconds = Math.round(primary * 3600);
    else if (unit.startsWith("m")) seconds = Math.round(primary * 60);
    else seconds = Math.round(primary);

    if (seconds < 5 || seconds > 14400) continue;
    const key = `${seconds}-${match[0].toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    durations.push({
      id: `${seconds}-${durations.length}`,
      label: match[0].trim(),
      seconds,
    });
  }

  return durations;
}

export function parseRecipeMarkdown(markdown, ownedNames = []) {
  if (!markdown || typeof markdown !== "string") {
    return { isStructured: false };
  }

  const lines = markdown.split(/\r?\n/);
  let title = "Recipe";
  let prepTime = "";
  let cookTime = "";
  let servings = 2;
  const ingredients = [];
  const steps = [];
  const notes = [];

  let currentSection = "";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("# ") && title === "Recipe") {
      title = line.slice(2).trim();
      continue;
    }

    const headingMatch = line.match(/^#{2,3}\s+(.*)$/);
    if (headingMatch) {
      const heading = headingMatch[1].toLowerCase();
      if (heading.includes("ingredient")) currentSection = "ingredients";
      else if (heading.includes("instruction") || heading.includes("method") || heading.includes("direction")) {
        currentSection = "steps";
      } else if (heading.includes("note") || heading.includes("tip")) {
        currentSection = "notes";
      } else {
        currentSection = "other";
      }
      continue;
    }

    if (!currentSection) {
      const prepMatch = line.match(/prep(?:\s*time)?:\s*([^|•\n]+)/i);
      const cookMatch = line.match(/cook(?:\s*time)?:\s*([^|•\n]+)/i);
      const servMatch = line.match(/servings?:\s*(\d+)/i);
      if (prepMatch) prepTime = prepMatch[1].trim();
      if (cookMatch) cookTime = cookMatch[1].trim();
      if (servMatch) servings = Math.max(1, Number(servMatch[1]) || 2);
      continue;
    }

    if (currentSection === "ingredients") {
      if (/^[-*•]/.test(line)) {
        const parsed = parseIngredientLine(line, ownedNames);
        if (parsed.raw) {
          ingredients.push({
            id: `ing-${ingredients.length}`,
            ...parsed,
          });
        }
      }
      continue;
    }

    if (currentSection === "steps") {
      const stepMatch = line.match(/^(?:\d+[.)]|[-*•])\s+(.*)$/);
      if (stepMatch) {
        const text = stepMatch[1].trim();
        steps.push({
          id: `step-${steps.length}`,
          text,
          durations: extractStepDurations(text),
        });
      } else if (steps.length > 0) {
        const last = steps[steps.length - 1];
        last.text = `${last.text} ${line}`;
        last.durations = extractStepDurations(last.text);
      }
      continue;
    }

    if (currentSection === "notes") {
      notes.push(line.replace(/^[-*•]\s*/, ""));
    }
  }

  return {
    title,
    prepTime,
    cookTime,
    servings,
    ingredients,
    steps,
    notes,
    isStructured: ingredients.length > 0 && steps.length > 0,
  };
}

export function playTimerChime() {
  try {
    const AudioCtx =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [587.33, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.16;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // Ignore audio context restrictions
  }
}
