// ../../../eaglekit/src/engines/decimal-numbers/index.ts
var PRECISION = 15;
var NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function readNumber(token) {
  const normal = token.replace(/−/g, "-");
  if (!NUMBER.test(normal)) return void 0;
  const value = Number(normal);
  return Number.isFinite(value) ? value : void 0;
}
function tidy(value) {
  const rounded = Number.isFinite(value) ? Number(value.toPrecision(PRECISION)) : value;
  return rounded === 0 ? 0 : rounded;
}
function decimalPlaces(value) {
  if (!Number.isFinite(value) || value === 0) return 0;
  const [mantissa = "", exponent = "0"] = value.toExponential().split("e");
  const digits = mantissa.replace(/[-.]/g, "").length;
  return Math.max(0, digits - 1 - Number(exponent));
}
function snap(value, places) {
  if (places > 100 || !Number.isFinite(value)) return value;
  const snapped = Number(value.toFixed(places));
  return snapped === 0 ? 0 : snapped;
}
function compensatedSum(values) {
  let total = 0;
  let compensation = 0;
  for (const value of values) {
    const next = total + value;
    if (!Number.isFinite(next)) return next;
    compensation += Math.abs(total) >= Math.abs(value) ? total - next + value : value - next + total;
    total = next;
  }
  return total + compensation;
}
function decimalSum(values) {
  const raw = compensatedSum(values);
  let places = 0;
  for (const value of values) places = Math.max(places, decimalPlaces(value));
  return snap(raw, places);
}
function roundTo(value, places) {
  if (!Number.isFinite(value)) return value;
  const [mantissa = "0", exponent = "0"] = Math.abs(value).toExponential().split("e");
  const shifted = Number(`${mantissa}e${Number(exponent) + places}`);
  if (shifted >= Number.MAX_SAFE_INTEGER) return value;
  const rounded = Number(`${Math.round(shifted)}e-${places}`);
  return value < 0 && rounded !== 0 ? -rounded : rounded;
}
var SMALLEST_PLAIN = 1e-9;
var LARGEST_PLAIN = 1e21;
function formatDecimal(value, places = "auto") {
  if (!Number.isFinite(value)) return "\u2013";
  if (places !== "auto") {
    const rounded = roundTo(value, places);
    if (Math.abs(rounded) >= LARGEST_PLAIN) return rounded.toExponential();
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: places,
      maximumFractionDigits: places
    }).format(rounded === 0 ? 0 : rounded);
  }
  const tidied = tidy(value);
  const magnitude = Math.abs(tidied);
  if (magnitude !== 0 && (magnitude < SMALLEST_PLAIN || magnitude >= LARGEST_PLAIN)) {
    return tidied.toExponential();
  }
  return new Intl.NumberFormat("en-US", { maximumSignificantDigits: PRECISION }).format(tidied);
}

// ../../../eaglekit/src/lib/strings.ts
var DEFAULT_LOCALE = "en";
var NAMESPACE = /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/;
var translations = /* @__PURE__ */ new Map();
var declared = /* @__PURE__ */ new WeakMap();
var namespaces = /* @__PURE__ */ new Set();
var active = DEFAULT_LOCALE;
function view(namespace, english, locale) {
  const table = {};
  for (const key of Object.keys(english)) {
    Object.defineProperty(table, key, {
      enumerable: true,
      get: () => translations.get(locale())?.get(namespace)?.[key] ?? english[key]
    });
  }
  declared.set(table, { namespace, english });
  return table;
}
function defineStrings(namespace, english) {
  if (!NAMESPACE.test(namespace)) {
    throw new Error(`defineStrings: "${namespace}" is not a valid namespace`);
  }
  namespaces.add(namespace);
  return view(namespace, english, () => active);
}

// ../../../eaglekit/src/lib/errors.ts
var ToolError = class extends Error {
  /** Optional extra line, e.g. where in the input the problem is. */
  detail;
  /**
   * The same run may well work if tried again unchanged (an engine that could not be downloaded
   * while offline). Where the shell can rerun, the message carries a "Try again" button.
   */
  retry;
  constructor(message, options = {}) {
    super(message, options.cause === void 0 ? void 0 : { cause: options.cause });
    this.name = "ToolError";
    this.detail = options.detail;
    if (options.retry) this.retry = true;
  }
};

// ../../../eaglekit/src/lib/fields.ts
var field = {
  toggle(label, initial = false, extra = {}) {
    return { kind: "toggle", label, default: initial, ...extra };
  },
  /** A dropdown. `options` maps each value to its label. */
  select(label, options, initial, extra = {}) {
    return {
      kind: "select",
      label,
      default: initial,
      options: Object.entries(options).map(([value, text]) => ({
        value,
        label: text
      })),
      display: "menu",
      ...extra
    };
  },
  /** Like `select`, drawn as a row of buttons. */
  segmented(label, options, initial, extra = {}) {
    return { ...field.select(label, options, initial, extra), display: "segmented" };
  },
  number(label, initial, extra = {}) {
    return { kind: "number", label, default: initial, display: "input", ...extra };
  },
  slider(label, initial, range, extra = {}) {
    return { kind: "number", label, default: initial, display: "slider", ...range, ...extra };
  },
  text(label, initial = "", extra = {}) {
    return { kind: "text", label, default: initial, ...extra };
  },
  color(label, initial, extra = {}) {
    return { kind: "color", label, default: initial, ...extra };
  }
};

// ../../../eaglekit/src/lib/format.ts
function withoutNegativeZero(text) {
  return /^-[0.,]+$/.test(text) ? text.slice(1) : text;
}
function formatNumber(value, maximumFractionDigits = 2) {
  if (!Number.isFinite(value)) return "\u2013";
  return withoutNegativeZero(
    new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value)
  );
}
function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count, 0)} ${count === 1 ? singular : plural}`;
}

// ../../../eaglekit/src/tools/data/average-calculator/strings.ts
var s = defineStrings("data/average-calculator", {
  numbers: "Numbers",
  numbersPlaceholder: "One number per line, or separated by commas, spaces or semicolons",
  numbersHelp: "Use a point for decimals (2.5). A comma always separates two numbers, so write 1200, not 1,200.",
  decimals: "Round results to",
  auto: "Full precision",
  places: (count) => pluralize(count, "decimal place"),
  formTitle: "Your list",
  resultTitle: "Averages",
  count: "Count",
  sum: "Sum",
  mean: "Mean (average)",
  median: "Median",
  mode: "Mode",
  noMode: "None",
  noModeHint: "No value appears more often than the others.",
  modeHint: (times) => `Appears ${pluralize(times, "time")}`,
  modesMore: (shown, more) => `${shown} and ${formatNumber(more, 0)} more`,
  spread: "Spread",
  minimum: "Smallest",
  maximum: "Largest",
  range: "Range",
  working: "Working",
  meanFormula: "Mean",
  medianRule: "Median",
  medianOdd: (position) => `The middle value of the sorted list (position ${position}).`,
  medianEven: (low, high) => `Halfway between the two middle values of the sorted list (positions ${low} and ${high}).`,
  enterNumbers: "Enter at least one number.",
  enterNumbersDetail: "Paste or type a list, for example 4, 8, 15, 16, 23, 42.",
  notANumber: (token, position) => `Item ${position}, \u201C${token}\u201D, is not a number.`,
  notANumberDetail: "Write numbers with digits and a decimal point, such as 12, -3.5 or 2e6. Remove units, currency signs and thousands separators.",
  tooMany: (max) => `This tool takes up to ${formatNumber(max, 0)} numbers at once.`,
  tooLarge: "The numbers are too large to add together.",
  tooLargeDetail: "Their total is beyond the largest number a browser can represent (about 1.8e308).",
  truncated: (max) => `The list reached the ${formatNumber(max, 0)}-character limit, so anything after that was cut off.`
});

// ../../../eaglekit/src/tools/data/average-calculator/options.ts
var MAX_CHARS = 2e5;
var fields = {
  numbers: field.text(s.numbers, "72, 85, 91, 85, 64, 78, 85, 90, 69, 88", {
    multiline: true,
    mono: true,
    maxLength: MAX_CHARS,
    placeholder: s.numbersPlaceholder,
    help: s.numbersHelp
  }),
  decimals: field.select(
    s.decimals,
    {
      auto: s.auto,
      "0": s.places(0),
      "1": s.places(1),
      "2": s.places(2),
      "3": s.places(3),
      "4": s.places(4)
    },
    "auto"
  )
};

// ../../../eaglekit/src/tools/data/average-calculator/logic.ts
var MAX_VALUES = 1e5;
var MODES_SHOWN = 10;
var SEPARATORS = /[\s,;]+/u;
function parseNumbers(text) {
  const values = [];
  let position = 0;
  for (const token of text.split(SEPARATORS)) {
    if (token === "") continue;
    position += 1;
    if (position > MAX_VALUES) throw new ToolError(s.tooMany(MAX_VALUES));
    const value = readNumber(token);
    if (value === void 0) {
      const shown = [...token].length > 24 ? `${[...token].slice(0, 24).join("")}\u2026` : token;
      throw new ToolError(s.notANumber(shown, position), { detail: s.notANumberDetail });
    }
    values.push(value);
  }
  return values;
}
function averages(values) {
  const count = values.length;
  if (count === 0) throw new ToolError(s.enterNumbers, { detail: s.enterNumbersDetail });
  const raw = compensatedSum(values);
  if (!Number.isFinite(raw)) throw new ToolError(s.tooLarge, { detail: s.tooLargeDetail });
  let places = 0;
  for (const value of values) places = Math.max(places, decimalPlaces(value));
  const total = snap(raw, places);
  const sorted = Float64Array.from(values).sort();
  const at = (index) => sorted[index] ?? Number.NaN;
  const middle = Math.floor(count / 2);
  let median;
  let medianPositions;
  if (count % 2 === 1) {
    median = at(middle);
    medianPositions = [middle + 1];
  } else {
    const low = at(middle - 1);
    const high = at(middle);
    median = snap(low / 2 + high / 2, places + 1);
    medianPositions = [middle, middle + 1];
  }
  let modeCount = 0;
  let modes = [];
  const runLengths = /* @__PURE__ */ new Set();
  for (let start = 0; start < count; ) {
    let end = start + 1;
    while (end < count && at(end) === at(start)) end += 1;
    const run = end - start;
    runLengths.add(run);
    if (run > modeCount) {
      modeCount = run;
      modes = [at(start)];
    } else if (run === modeCount) {
      modes.push(at(start));
    }
    start = end;
  }
  const distinct = runLengths.size === 1 && modes.length > 1;
  if (modeCount === 1 || distinct) modes = [];
  const min = at(0);
  const max = at(count - 1);
  return {
    count,
    sum: tidy(total),
    mean: tidy(total / count),
    median: tidy(median),
    medianPositions,
    modes: modes.map(tidy),
    modeCount,
    min: tidy(min),
    max: tidy(max),
    range: tidy(snap(max - min, places))
  };
}
function calculate(inputs) {
  const result = averages(parseNumbers(inputs.numbers));
  const exact = (value) => formatDecimal(value);
  const rounded = (value) => formatDecimal(value, inputs.decimals === "auto" ? "auto" : Number(inputs.decimals));
  const shownModes = result.modes.slice(0, MODES_SHOWN).map(exact).join(", ");
  const modeText = result.modes.length === 0 ? s.noMode : result.modes.length > MODES_SHOWN ? s.modesMore(shownModes, result.modes.length - MODES_SHOWN) : shownModes;
  const sections = [
    {
      kind: "stats",
      stats: [
        { label: s.mean, value: rounded(result.mean) },
        { label: s.median, value: rounded(result.median) },
        {
          label: s.mode,
          value: modeText,
          hint: result.modes.length === 0 ? s.noModeHint : s.modeHint(result.modeCount)
        },
        { label: s.count, value: exact(result.count) },
        { label: s.sum, value: exact(result.sum) }
      ]
    },
    {
      kind: "rows",
      title: s.spread,
      rows: [
        { label: s.minimum, value: exact(result.min), mono: true },
        { label: s.maximum, value: exact(result.max), mono: true },
        { label: s.range, value: exact(result.range), mono: true }
      ]
    },
    {
      kind: "rows",
      title: s.working,
      rows: [
        {
          label: s.meanFormula,
          value: `${exact(result.sum)} \xF7 ${exact(result.count)} = ${exact(result.mean)}`,
          mono: true,
          copy: true
        },
        {
          label: s.medianRule,
          value: result.medianPositions.length === 1 ? s.medianOdd(result.medianPositions[0]) : s.medianEven(result.medianPositions[0], result.medianPositions[1])
        }
      ]
    }
  ];
  if (inputs.numbers.length >= MAX_CHARS) {
    sections.unshift({ kind: "note", tone: "warn", text: s.truncated(MAX_CHARS) });
  }
  return { sections };
}

// ../../../eaglekit/src/tools/data/normal-distribution-calculator/strings.ts
var s2 = defineStrings("data/normal-distribution-calculator", {
  formTitle: "Distribution",
  resultTitle: "Result",
  mean: "Mean (\u03BC)",
  meanHelp: "The centre of the distribution. Use 0 for the standard normal.",
  sd: "Standard deviation (\u03C3)",
  sdHelp: "The spread. Use 1 for the standard normal.",
  find: "Find",
  findBelow: "P(X \u2264 x): area to the left",
  findAbove: "P(X \u2265 x): area to the right",
  findBetween: "P(a \u2264 X \u2264 b): area between",
  findOutside: "P(X \u2264 a or X \u2265 b): both tails",
  findValue: "x for a percentile (inverse)",
  x: "Value (x)",
  lower: "Lower value (a)",
  upper: "Upper value (b)",
  percent: "Percentile",
  percentHelp: "The share of the distribution that lies below the value you want.",
  needMean: "Enter a mean.",
  needSd: "Enter a standard deviation.",
  sdPositive: "The standard deviation must be greater than zero.",
  needX: "Enter a value for x.",
  needBounds: "Enter both a lower and an upper value.",
  boundsOrder: "The lower value (a) must not be greater than the upper value (b).",
  needPercent: "Enter a percentile.",
  percentRange: "The percentile must be greater than 0 and less than 100: at 0 and 100 the value is infinite.",
  qBelow: (x) => `P(X \u2264 ${x})`,
  qAbove: (x) => `P(X \u2265 ${x})`,
  qBetween: (a, b) => `P(${a} \u2264 X \u2264 ${b})`,
  qOutside: (a, b) => `P(X \u2264 ${a} or X \u2265 ${b})`,
  probabilitySummary: (question, p, percent) => `${question} = ${p}, which is ${percent}.`,
  valueSummary: (percent, x) => `${percent} of the distribution lies below ${x}.`,
  details: "Details",
  zScore: "z-score",
  zLower: "z-score of a",
  zUpper: "z-score of b",
  percentile: "Percentile of x",
  percentileHint: "The share of the distribution below x.",
  density: "Density at x, f(x)",
  formula: "Working",
  zFormula: (x, mean, sd) => `z = (${x} \u2212 ${mean}) / ${sd}`,
  zFormulaPair: (a, b, mean, sd) => `z = (${a} \u2212 ${mean}) / ${sd} and (${b} \u2212 ${mean}) / ${sd}`,
  valueFormula: (mean, z, sd) => `x = ${mean} + ${z} \xD7 ${sd}`,
  valueAt: "Value (x)",
  belowShare: "Share below x",
  aboveShare: "Share above x",
  topCut: (percent) => `Value with ${percent} above it`,
  middle: (percent) => `Middle ${percent} lies between`,
  range: (a, b) => `${a} and ${b}`,
  continuousNote: "For a continuous distribution the chance of any single exact value is zero, so \u2264 and < give the same answer, as do \u2265 and >.",
  oneMinus: (tail) => `1 \u2212 ${tail}`,
  scientific: (mantissa, exponent) => `${mantissa} \xD7 10^${exponent}`,
  percentValue: (value) => `${value}%`,
  percentTiny: "less than 0.0001%",
  percentNearlyAll: "more than 99.9999%",
  curveTitle: "Curve",
  curveAlt: (mean, sd, percent) => `A bell curve centred on ${mean} with standard deviation ${sd}; the shaded area is ${percent} of the total.`
});

// ../../../eaglekit/src/tools/data/normal-distribution-calculator/logic.ts
var SQRT_2PI = Math.sqrt(2 * Math.PI);
function standardPdf(z) {
  return Math.exp(-0.5 * z * z) / SQRT_2PI;
}
function standardCdf(z) {
  if (Number.isNaN(z)) return Number.NaN;
  const a = Math.abs(z);
  let tail;
  if (a > 37) {
    tail = 0;
  } else {
    const e = Math.exp(-0.5 * a * a);
    if (a >= 3) {
      tail = millsTail(a, e);
    } else {
      let num = 0.0352624965998911 * a + 0.700383064443688;
      num = num * a + 6.37396220353165;
      num = num * a + 33.912866078383;
      num = num * a + 112.079291497871;
      num = num * a + 221.213596169931;
      num = num * a + 220.206867912376;
      let den = 0.0883883476483184 * a + 1.75566716318264;
      den = den * a + 16.064177579207;
      den = den * a + 86.7807322029461;
      den = den * a + 296.564248779674;
      den = den * a + 637.333633378831;
      den = den * a + 793.826512519948;
      den = den * a + 440.413735824752;
      tail = e * num / den;
    }
  }
  return z > 0 ? 1 - tail : tail;
}
var MILLS_TERMS = 400;
function millsTail(a, e) {
  let cf = a;
  for (let k = MILLS_TERMS; k >= 1; k--) cf = a + k / cf;
  return e / cf / SQRT_2PI;
}
function standardUpper(z) {
  return standardCdf(-z);
}
var ACKLAM_A = [
  -39.69683028665376,
  220.9460984245205,
  -275.9285104469687,
  138.357751867269,
  -30.66479806614716,
  2.506628277459239
];
var ACKLAM_B = [
  -54.47609879822406,
  161.5858368580409,
  -155.6989798598866,
  66.80131188771972,
  -13.28068155288572
];
var ACKLAM_C = [
  -0.007784894002430293,
  -0.3223964580411365,
  -2.400758277161838,
  -2.549732539343734,
  4.374664141464968,
  2.938163982698783
];
var ACKLAM_D = [
  0.007784695709041462,
  0.3224671290700398,
  2.445134137142996,
  3.754408661907416
];
function poly(coefficients, x) {
  return coefficients.reduce((acc, c) => acc * x + c, 0);
}
function standardQuantile(p) {
  if (!(p > 0 && p < 1)) {
    if (p === 0) return -Infinity;
    if (p === 1) return Infinity;
    return Number.NaN;
  }
  const low = 0.02425;
  let z;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    z = poly(ACKLAM_C, q) / (poly(ACKLAM_D, q) * q + 1);
  } else if (p <= 1 - low) {
    const q = p - 0.5;
    const r = q * q;
    z = poly(ACKLAM_A, r) * q / (poly(ACKLAM_B, r) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log1p(-p));
    z = -poly(ACKLAM_C, q) / (poly(ACKLAM_D, q) * q + 1);
  }
  const error = p < 0.5 ? standardCdf(z) - p : 1 - p - standardUpper(z);
  const u = error * SQRT_2PI * Math.exp(0.5 * z * z);
  z = z - u / (1 + 0.5 * z * u);
  return z;
}
function check(inputs) {
  const { mean, sd } = inputs;
  if (!Number.isFinite(mean)) throw new ToolError(s2.needMean);
  if (!Number.isFinite(sd)) throw new ToolError(s2.needSd);
  if (!(sd > 0)) throw new ToolError(s2.sdPositive);
}
function solve(inputs) {
  check(inputs);
  const { mean, sd, find } = inputs;
  const toZ = (x2) => (x2 - mean) / sd;
  if (find === "below" || find === "above") {
    if (!Number.isFinite(inputs.x)) throw new ToolError(s2.needX);
    const z2 = toZ(inputs.x);
    const below = standardCdf(z2);
    const above = standardUpper(z2);
    return find === "below" ? {
      find,
      probability: below,
      complement: above,
      z: [z2],
      values: [inputs.x],
      regions: [{ from: -Infinity, to: inputs.x }]
    } : {
      find,
      probability: above,
      complement: below,
      z: [z2],
      values: [inputs.x],
      regions: [{ from: inputs.x, to: Infinity }]
    };
  }
  if (find === "between" || find === "outside") {
    const { lower, upper } = inputs;
    if (!Number.isFinite(lower) || !Number.isFinite(upper)) throw new ToolError(s2.needBounds);
    if (lower > upper) throw new ToolError(s2.boundsOrder);
    const za = toZ(lower);
    const zb = toZ(upper);
    const left = standardCdf(za);
    const right = standardUpper(zb);
    const outside = Math.min(1, left + right);
    const inside = zb <= 0 ? Math.max(0, standardCdf(zb) - left) : za >= 0 ? Math.max(0, standardUpper(za) - right) : Math.max(0, 1 - outside);
    return find === "between" ? {
      find,
      probability: inside,
      complement: outside,
      z: [za, zb],
      values: [lower, upper],
      regions: [{ from: lower, to: upper }]
    } : {
      find,
      probability: outside,
      complement: inside,
      z: [za, zb],
      values: [lower, upper],
      regions: [
        { from: -Infinity, to: lower },
        { from: upper, to: Infinity }
      ]
    };
  }
  const { percent } = inputs;
  if (!Number.isFinite(percent)) throw new ToolError(s2.needPercent);
  if (!(percent > 0 && percent < 100)) throw new ToolError(s2.percentRange);
  const p = percent / 100;
  const z = standardQuantile(p);
  const x = mean + z * sd;
  return {
    find,
    probability: p,
    complement: 1 - p,
    z: [z],
    values: [x],
    regions: [{ from: -Infinity, to: x }]
  };
}
function formatProbability(p) {
  if (!Number.isFinite(p)) return "\u2013";
  if (p === 0) return "0";
  if (p === 1) return "1";
  if (p < 1e-4) return tiny(p);
  if (1 - p < 1e-4) return s2.oneMinus(tiny(1 - p));
  return formatNumber(p, 6);
}
function tiny(p) {
  const [mantissa = "0", exponent = "0"] = p.toExponential(4).split("e");
  return s2.scientific(mantissa, String(Number(exponent)));
}
function formatPercent(p) {
  if (p > 0 && p < 1e-6) return s2.percentTiny;
  if (p < 1 && p > 1 - 1e-6) return s2.percentNearlyAll;
  return s2.percentValue(formatNumber(p * 100, 4));
}
function formatValue(x) {
  return formatNumber(x, 6);
}
function zRow(label, z) {
  return { label, value: formatNumber(z, 4), mono: true };
}
function calculate2(inputs) {
  const result = solve(inputs);
  const { mean, sd } = inputs;
  const p = formatProbability(result.probability);
  const q = formatProbability(result.complement);
  const meanText = formatValue(mean);
  const sdText = formatValue(sd);
  if (result.find === "value") {
    const [z = 0] = result.z;
    const [x = 0] = result.values;
    const half = standardQuantile(0.5 + result.probability / 2);
    const top = mean + standardQuantile(result.complement) * sd;
    return {
      summary: {
        tone: "ok",
        text: s2.valueSummary(formatPercent(result.probability), formatValue(x))
      },
      sections: [
        {
          kind: "stats",
          stats: [
            { label: s2.valueAt, value: formatValue(x) },
            { label: s2.zScore, value: formatNumber(z, 4) }
          ]
        },
        {
          kind: "rows",
          title: s2.details,
          rows: [
            { label: s2.belowShare, value: formatPercent(result.probability), mono: true },
            { label: s2.aboveShare, value: formatPercent(result.complement), mono: true },
            {
              label: s2.topCut(formatPercent(result.probability)),
              value: formatValue(top),
              mono: true
            },
            {
              label: s2.middle(formatPercent(result.probability)),
              value: s2.range(formatValue(mean - half * sd), formatValue(mean + half * sd)),
              mono: true
            },
            {
              label: s2.formula,
              value: s2.valueFormula(meanText, formatNumber(z, 4), sdText),
              mono: true
            }
          ]
        }
      ]
    };
  }
  const zRows = result.z.length === 1 ? [zRow(s2.zScore, result.z[0] ?? 0)] : [zRow(s2.zLower, result.z[0] ?? 0), zRow(s2.zUpper, result.z[1] ?? 0)];
  const [a = 0, b = 0] = result.values;
  const question = result.find === "below" ? s2.qBelow(formatValue(a)) : result.find === "above" ? s2.qAbove(formatValue(a)) : result.find === "between" ? s2.qBetween(formatValue(a), formatValue(b)) : s2.qOutside(formatValue(a), formatValue(b));
  const complementLabel = result.find === "below" ? s2.qAbove(formatValue(a)) : result.find === "above" ? s2.qBelow(formatValue(a)) : result.find === "between" ? s2.qOutside(formatValue(a), formatValue(b)) : s2.qBetween(formatValue(a), formatValue(b));
  const rows = [{ label: complementLabel, value: q, mono: true }, ...zRows];
  if (result.find === "below" || result.find === "above") {
    rows.push({
      label: s2.percentile,
      value: formatPercent(standardCdf(result.z[0] ?? 0)),
      mono: true,
      hint: s2.percentileHint
    });
    rows.push({
      label: s2.density,
      value: formatNumber(standardPdf(result.z[0] ?? 0) / sd, 8),
      mono: true
    });
  }
  rows.push({
    label: s2.formula,
    value: result.values.length === 1 ? s2.zFormula(formatValue(a), meanText, sdText) : s2.zFormulaPair(formatValue(a), formatValue(b), meanText, sdText),
    mono: true
  });
  return {
    summary: {
      tone: "ok",
      text: s2.probabilitySummary(question, p, formatPercent(result.probability))
    },
    sections: [
      {
        kind: "stats",
        stats: [{ label: question, value: p, hint: formatPercent(result.probability) }]
      },
      { kind: "rows", title: s2.details, rows },
      { kind: "note", tone: "info", text: s2.continuousNote }
    ]
  };
}

// ../../../eaglekit/src/tools/data/normal-distribution-calculator/options.ts
var fields2 = {
  mean: field.number(s2.mean, 100, { help: s2.meanHelp }),
  sd: field.number(s2.sd, 15, { min: 0, help: s2.sdHelp }),
  find: field.select(
    s2.find,
    {
      below: s2.findBelow,
      above: s2.findAbove,
      between: s2.findBetween,
      outside: s2.findOutside,
      value: s2.findValue
    },
    "below"
  ),
  x: field.number(s2.x, 115, { when: (v) => v.find === "below" || v.find === "above" }),
  lower: field.number(s2.lower, 85, {
    when: (v) => v.find === "between" || v.find === "outside"
  }),
  upper: field.number(s2.upper, 115, {
    when: (v) => v.find === "between" || v.find === "outside"
  }),
  percent: field.number(s2.percent, 95, {
    min: 0,
    max: 100,
    unit: "%",
    help: s2.percentHelp,
    when: (v) => v.find === "value"
  })
};

// ../../../eaglekit/src/tools/data/weighted-average-calculator/strings.ts
var s3 = defineStrings("data/weighted-average-calculator", {
  pairs: "Values and weights",
  pairsPlaceholder: "One item per line: an optional name, then the value, then its weight",
  pairsHelp: "Example: Calculus 88 4. Separate with spaces, tabs, commas or semicolons. A first line with no digits, such as a header, is skipped.",
  sample: "Calculus 88 4\nChemistry 92 3\nEnglish 79 3\nHistory 85 2\nStudio art 95 1",
  decimals: "Round result to",
  auto: "Full precision",
  places: (count) => pluralize(count, "decimal place"),
  formTitle: "Your items",
  resultTitle: "Weighted average",
  weightedMean: "Weighted average",
  totalWeight: "Total weight",
  items: "Items",
  plainMean: "Unweighted mean",
  plainMeanHint: "Every item counted equally, for comparison",
  working: "Working",
  weightedSum: "Sum of value \xD7 weight",
  division: "Weighted average",
  breakdown: "Items",
  item: "Item",
  value: "Value",
  weight: "Weight",
  share: "Share of weight",
  percent: (value) => `${value}%`,
  unnamed: (line) => `Line ${line}`,
  moreRows: (shown, total) => `Showing the first ${formatNumber(shown, 0)} of ${formatNumber(total, 0)} items. The result uses all of them.`,
  enterPairs: "Enter at least one value and its weight.",
  enterPairsDetail: "Put each item on its own line, for example: Calculus 88 4",
  needsTwo: (line) => `Line ${line} needs a value followed by a weight.`,
  needsTwoDetail: "End the line with two numbers: the value, then its weight. Use a point for decimals (2.5) and no thousands separators.",
  tooManyNumbers: (line) => `Line ${line} has more than two numbers, so its value and weight are unclear.`,
  tooManyNumbersDetail: "Give the line a name that starts with a letter, or remove the extra numbers.",
  negativeWeight: (line) => `The weight on line ${line} is negative.`,
  negativeWeightDetail: "Weights must be zero or more.",
  zeroWeight: "The weights add up to zero.",
  zeroWeightDetail: "At least one item needs a weight above zero.",
  tooMany: (max) => `This tool takes up to ${formatNumber(max, 0)} items at once.`,
  tooLarge: "The numbers are too large to work with.",
  tooLargeDetail: "A total is beyond the largest number a browser can represent (about 1.8e308).",
  truncated: (max) => `The list reached the ${formatNumber(max, 0)}-character limit, so anything after that was cut off.`
});

// ../../../eaglekit/src/tools/data/weighted-average-calculator/options.ts
var MAX_CHARS2 = 2e5;
var fields3 = {
  pairs: field.text(s3.pairs, s3.sample, {
    multiline: true,
    mono: true,
    maxLength: MAX_CHARS2,
    placeholder: s3.pairsPlaceholder,
    help: s3.pairsHelp
  }),
  decimals: field.select(
    s3.decimals,
    {
      auto: s3.auto,
      "0": s3.places(0),
      "1": s3.places(1),
      "2": s3.places(2),
      "3": s3.places(3),
      "4": s3.places(4)
    },
    "auto"
  )
};

// ../../../eaglekit/src/tools/data/weighted-average-calculator/logic.ts
var MAX_ITEMS = 5e4;
var ROWS_SHOWN = 100;
var LINES = /\r\n|\r|\n/;
var SPACES = /\s+/u;
function splitLine(line) {
  const delimiter = ["	", ";", ","].find((candidate) => line.includes(candidate));
  const fields4 = delimiter === void 0 ? line.split(SPACES) : line.split(delimiter);
  return fields4.map((field2) => field2.trim()).filter((field2) => field2 !== "");
}
var DIGIT = /[0-9]/;
function readAmount(token) {
  return readNumber(token.endsWith("%") ? token.slice(0, -1) : token);
}
function parseItems(text) {
  const items = [];
  let seenContent = false;
  const lines = text.split(LINES);
  for (let index = 0; index < lines.length; index += 1) {
    const line = index + 1;
    const tokens = splitLine(lines[index] ?? "");
    if (tokens.length === 0) continue;
    const first = !seenContent;
    seenContent = true;
    if (first && !DIGIT.test(lines[index] ?? "")) continue;
    const value = readAmount(tokens.at(-2) ?? "");
    const weight = readAmount(tokens.at(-1) ?? "");
    if (tokens.length < 2 || value === void 0 || weight === void 0) {
      throw new ToolError(s3.needsTwo(line), { detail: s3.needsTwoDetail });
    }
    const labelTokens = tokens.slice(0, -2);
    if (labelTokens.length > 0 && labelTokens.every((token) => readAmount(token) !== void 0)) {
      throw new ToolError(s3.tooManyNumbers(line), { detail: s3.tooManyNumbersDetail });
    }
    if (weight < 0) {
      throw new ToolError(s3.negativeWeight(line), { detail: s3.negativeWeightDetail });
    }
    if (items.length >= MAX_ITEMS) throw new ToolError(s3.tooMany(MAX_ITEMS));
    items.push({
      label: labelTokens.join(" ").replace(/\s+/gu, " "),
      line,
      value,
      weight: weight === 0 ? 0 : weight
    });
  }
  return items;
}
function weightedAverage(items) {
  if (items.length === 0) throw new ToolError(s3.enterPairs, { detail: s3.enterPairsDetail });
  let productPlaces = 0;
  const products = [];
  const weights = [];
  const values = [];
  for (const item of items) {
    products.push(item.value * item.weight);
    weights.push(item.weight);
    values.push(item.value);
    productPlaces = Math.max(productPlaces, decimalPlaces(item.value) + decimalPlaces(item.weight));
  }
  const weightedSum = snap(compensatedSum(products), productPlaces);
  const totalWeight = decimalSum(weights);
  const valueSum = decimalSum(values);
  if (![weightedSum, totalWeight, valueSum].every(Number.isFinite)) {
    throw new ToolError(s3.tooLarge, { detail: s3.tooLargeDetail });
  }
  if (totalWeight === 0) throw new ToolError(s3.zeroWeight, { detail: s3.zeroWeightDetail });
  return {
    count: items.length,
    weightedSum: tidy(weightedSum),
    totalWeight: tidy(totalWeight),
    mean: tidy(weightedSum / totalWeight),
    plainMean: tidy(valueSum / items.length)
  };
}
function calculate3(inputs) {
  const items = parseItems(inputs.pairs);
  const result = weightedAverage(items);
  const exact = (value) => formatDecimal(value);
  const rounded = (value) => formatDecimal(value, inputs.decimals === "auto" ? "auto" : Number(inputs.decimals));
  const sections = [
    {
      kind: "stats",
      stats: [
        { label: s3.weightedMean, value: rounded(result.mean) },
        { label: s3.totalWeight, value: exact(result.totalWeight) },
        { label: s3.items, value: exact(result.count) },
        { label: s3.plainMean, value: rounded(result.plainMean), hint: s3.plainMeanHint }
      ]
    },
    {
      kind: "rows",
      title: s3.working,
      rows: [
        { label: s3.weightedSum, value: exact(result.weightedSum), mono: true },
        { label: s3.totalWeight, value: exact(result.totalWeight), mono: true },
        {
          label: s3.division,
          value: `${exact(result.weightedSum)} \xF7 ${exact(result.totalWeight)} = ${exact(result.mean)}`,
          mono: true,
          copy: true
        }
      ]
    },
    {
      kind: "table",
      title: s3.breakdown,
      columns: [s3.item, s3.value, s3.weight, s3.share],
      numeric: [1, 2, 3],
      rows: items.slice(0, ROWS_SHOWN).map((item) => [
        item.label || s3.unnamed(item.line),
        exact(item.value),
        exact(item.weight),
        s3.percent(formatDecimal(item.weight / result.totalWeight * 100, 1))
      ])
    }
  ];
  if (items.length > ROWS_SHOWN) {
    sections.push({ kind: "note", tone: "info", text: s3.moreRows(ROWS_SHOWN, items.length) });
  }
  if (inputs.pairs.length >= MAX_CHARS2) {
    sections.unshift({ kind: "note", tone: "warn", text: s3.truncated(MAX_CHARS2) });
  }
  return { sections };
}

// ../../.jellykit-build/entry-data.mjs
var REG = {};
REG["average-calculator"] = { run: (input) => calculate(input), fields };
REG["normal-distribution-calculator"] = { run: (input) => calculate2(input), fields: fields2 };
REG["weighted-average-calculator"] = { run: (input) => calculate3(input), fields: fields3 };
var TOOLS = REG;
var SLUGS = ["average-calculator", "normal-distribution-calculator", "weighted-average-calculator"];
export {
  SLUGS,
  TOOLS
};
