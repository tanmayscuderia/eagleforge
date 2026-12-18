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

// ../../../eaglekit/src/engines/number-words/strings.ts
var s = defineStrings("engines/number-words", {
  units: "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen",
  tens: "twenty thirty forty fifty sixty seventy eighty ninety",
  scales: "thousand million billion trillion quadrillion quintillion sextillion septillion octillion nonillion decillion",
  ordinalIrregular: "one:first two:second three:third five:fifth eight:eighth nine:ninth twelve:twelfth",
  /** Ordinal endings: "fourth", and "twentieth" for a word ending in y. */
  ordinalSuffix: "th",
  ordinalAfterY: "ieth",
  hundred: "hundred",
  and: "and",
  minus: "minus",
  point: "point",
  enterANumber: "Enter a number to spell out.",
  notANumber: (text) => `\u201C${text}\u201D is not a number.`,
  notANumberDetail: "Use digits with an optional minus sign and decimal point, such as -1250.75. Commas, spaces and underscores between digits are ignored.",
  tooLarge: "That number is too large to spell out.",
  tooLargeDetail: (digits) => `Whole numbers of up to ${digits} digits are supported, which reaches the decillions.`,
  tooManyDecimals: (digits) => `Up to ${digits} decimal places can be spelled out.`,
  ordinalNeedsWhole: "Only a whole number has an ordinal form.",
  ordinalNeedsWholeDetail: "Ordinals count positions, such as first or twenty-third.",
  ordinalNotNegative: "An ordinal cannot be negative."
});

// ../../../eaglekit/src/engines/number-words/index.ts
var UNITS = s.units.split(" ");
var TENS = s.tens.split(" ");
var SCALES = s.scales.split(" ");
var IRREGULAR = new Map(
  s.ordinalIrregular.split(" ").map((pair) => pair.split(":"))
);
var MAX_WHOLE_DIGITS = 3 * (SCALES.length + 1);
function underHundred(n) {
  if (n < 20) return UNITS[n] ?? "";
  const tens = TENS[Math.floor(n / 10) - 2] ?? "";
  return n % 10 === 0 ? tens : `${tens}-${UNITS[n % 10] ?? ""}`;
}
function underThousand(n, and) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts = [];
  if (hundreds > 0) parts.push(UNITS[hundreds] ?? "", s.hundred);
  if (rest > 0) {
    if (hundreds > 0 && and) parts.push(s.and);
    parts.push(underHundred(rest));
  }
  return parts.join(" ");
}
function wholeToWords(value, options = {}) {
  const and = options.and ?? false;
  let n = value < 0n ? -value : value;
  if (n === 0n) return UNITS[0] ?? "";
  const groups = [];
  while (n > 0n) {
    groups.push(Number(n % 1000n));
    n /= 1000n;
  }
  if (groups.length > SCALES.length + 1) {
    throw new ToolError(s.tooLarge, { detail: s.tooLargeDetail(MAX_WHOLE_DIGITS) });
  }
  const parts = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index] ?? 0;
    if (group === 0) continue;
    if (index === 0 && and && group < 100 && parts.length > 0) parts.push(s.and);
    parts.push(underThousand(group, and));
    if (index > 0) parts.push(SCALES[index - 1] ?? "");
  }
  return parts.join(" ");
}

// ../../../eaglekit/src/tools/business/amount-in-words/strings.ts
var s2 = defineStrings("business/amount-in-words", {
  amount: "Amount",
  amountPlaceholder: "For example 1,250.75",
  currency: "Currency",
  numbering: "Numbering",
  western: "Thousand, million",
  indian: "Lakh, crore",
  numberingHelp: "Lakh and crore are used on cheques in India and nearby countries.",
  style: "Cents written as",
  wordsStyle: "Words",
  fractionStyle: "Fraction (50/100)",
  letterCase: "Letter case",
  sentenceCase: "Sentence case",
  titleCase: "Title Case",
  upperCase: "UPPER CASE",
  lowerCase: "lower case",
  only: "End with \u201Conly\u201D",
  onlyHelp: "Customary on cheques in India, the UK and elsewhere, so nothing can be added after.",
  and: "Say \u201Cand\u201D inside numbers",
  andHelp: "British style: one hundred and five.",
  formTitle: "Amount",
  resultTitle: "In words",
  inWords: "In words",
  inFigures: "In figures",
  // Currency names: singular and plural of the main unit, then of the smaller unit.
  usd: "US dollar (USD)",
  eur: "Euro (EUR)",
  gbp: "Pound sterling (GBP)",
  inr: "Indian rupee (INR)",
  cad: "Canadian dollar (CAD)",
  aud: "Australian dollar (AUD)",
  nzd: "New Zealand dollar (NZD)",
  sgd: "Singapore dollar (SGD)",
  zar: "South African rand (ZAR)",
  chf: "Swiss franc (CHF)",
  aed: "UAE dirham (AED)",
  jpy: "Japanese yen (JPY)",
  cny: "Chinese yuan (CNY)",
  dollarOne: "dollar",
  dollarOther: "dollars",
  centOne: "cent",
  centOther: "cents",
  euroOne: "euro",
  euroOther: "euros",
  poundOne: "pound",
  poundOther: "pounds",
  pennyOne: "penny",
  pennyOther: "pence",
  rupeeOne: "rupee",
  rupeeOther: "rupees",
  paisaOne: "paisa",
  paisaOther: "paise",
  rand: "rand",
  francOne: "franc",
  francOther: "francs",
  centimeOne: "centime",
  centimeOther: "centimes",
  dirhamOne: "dirham",
  dirhamOther: "dirhams",
  fils: "fils",
  yen: "yen",
  yuan: "yuan",
  fen: "fen",
  lakh: "lakh",
  crore: "crore",
  thousand: "thousand",
  andWord: "and",
  majorOnly: (major, unit) => `${major} ${unit}`,
  majorAndMinor: (major, majorUnit, minor, minorUnit) => `${major} ${majorUnit} and ${minor} ${minorUnit}`,
  majorAndFraction: (major, fraction, unit) => `${major} and ${fraction} ${unit}`,
  withOnly: (words) => `${words} only`,
  enterAmount: "Enter an amount.",
  negative: "Enter an amount of zero or more. Cheques and invoices do not carry negative amounts.",
  notAnAmount: (text) => `\u201C${text}\u201D is not an amount.`,
  notAnAmountDetail: "Use digits, with an optional decimal point: 1250.75 or 1,250.75.",
  tooLarge: (digits) => `Amounts can have up to ${digits} digits before the decimal point.`,
  tooManyDecimals: (code, digits) => `${code} amounts have at most ${digits} decimal places.`,
  noDecimals: (code) => `${code} amounts have no decimal places.`
});

// ../../../eaglekit/src/tools/business/amount-in-words/logic.ts
var dollar = { one: s2.dollarOne, other: s2.dollarOther };
var cent = { one: s2.centOne, other: s2.centOther };
var CURRENCIES = {
  USD: { major: dollar, minor: cent, digits: 2 },
  EUR: { major: { one: s2.euroOne, other: s2.euroOther }, minor: cent, digits: 2 },
  GBP: {
    major: { one: s2.poundOne, other: s2.poundOther },
    minor: { one: s2.pennyOne, other: s2.pennyOther },
    digits: 2
  },
  INR: {
    major: { one: s2.rupeeOne, other: s2.rupeeOther },
    minor: { one: s2.paisaOne, other: s2.paisaOther },
    digits: 2
  },
  CAD: { major: dollar, minor: cent, digits: 2 },
  AUD: { major: dollar, minor: cent, digits: 2 },
  NZD: { major: dollar, minor: cent, digits: 2 },
  SGD: { major: dollar, minor: cent, digits: 2 },
  ZAR: { major: { one: s2.rand, other: s2.rand }, minor: cent, digits: 2 },
  CHF: {
    major: { one: s2.francOne, other: s2.francOther },
    minor: { one: s2.centimeOne, other: s2.centimeOther },
    digits: 2
  },
  AED: {
    major: { one: s2.dirhamOne, other: s2.dirhamOther },
    minor: { one: s2.fils, other: s2.fils },
    digits: 2
  },
  JPY: { major: { one: s2.yen, other: s2.yen }, minor: null, digits: 0 },
  CNY: { major: { one: s2.yuan, other: s2.yuan }, minor: { one: s2.fen, other: s2.fen }, digits: 2 }
};
var MAX_WHOLE_DIGITS2 = 15;
function parseAmount(text, code, digits) {
  const trimmed = text.trim();
  if (trimmed === "") throw new ToolError(s2.enterAmount);
  const spaced = trimmed.replace(/^[$€£₹¥]|^[A-Z]{3}(?=[\s\d.,])/i, "").replace(/[\s_  ]/g, "").replace(/^[−–]/, "-");
  const [wholeText = "", ...afterPoint] = spaced.replace(/^[+-]/, "").split(".");
  const badComma = afterPoint.some((part) => part.includes(",")) || wholeText.includes(",") && !/^\d{1,3}(,\d{3})+$/.test(wholeText) && !/^\d{1,2}(,\d{2})*,\d{3}$/.test(wholeText);
  if (badComma) throw new ToolError(s2.notAnAmount(trimmed), { detail: s2.notAnAmountDetail });
  const cleaned = spaced.replace(/,/g, "");
  const match = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(cleaned);
  const wholeDigits = match?.[2] ?? "";
  const fraction = match?.[3] ?? "";
  if (!match || wholeDigits === "" && fraction === "") {
    throw new ToolError(s2.notAnAmount(trimmed), { detail: s2.notAnAmountDetail });
  }
  const significant = wholeDigits.replace(/^0+/, "");
  if (significant.length > MAX_WHOLE_DIGITS2) throw new ToolError(s2.tooLarge(MAX_WHOLE_DIGITS2));
  const kept = fraction.slice(0, digits);
  if (/[1-9]/.test(fraction.slice(digits))) {
    throw new ToolError(digits === 0 ? s2.noDecimals(code) : s2.tooManyDecimals(code, digits));
  }
  const whole = BigInt(significant || "0");
  const minor = BigInt(kept.padEnd(digits, "0") || "0");
  if (match[1] === "-" && (whole > 0n || minor > 0n)) throw new ToolError(s2.negative);
  return { whole, minor };
}
function indianWords(value, and = false) {
  if (value === 0n) return wholeToWords(0n);
  const parts = [];
  const crores = value / 10000000n;
  const rest = value % 10000000n;
  if (crores > 0n) parts.push(indianWords(crores, and), s2.crore);
  const lakhs = rest / 100000n;
  const thousands = rest / 1000n % 100n;
  const units = rest % 1000n;
  if (lakhs > 0n) parts.push(wholeToWords(lakhs), s2.lakh);
  if (thousands > 0n) parts.push(wholeToWords(thousands), s2.thousand);
  if (units > 0n) {
    if (and && units < 100n && parts.length > 0) parts.push(s2.andWord);
    parts.push(wholeToWords(units, { and }));
  }
  return parts.join(" ");
}
function groupDigits(digits, numbering) {
  if (numbering === "western" || digits.length <= 3) {
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${head},${digits.slice(-3)}`;
}
function unitFor(count, unit) {
  return count === 1n ? unit.one : unit.other;
}
function applyCase(text, letterCase) {
  switch (letterCase) {
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "title":
      return text.replace(
        /(^|[\s-])(\p{L})/gu,
        (_, before, letter) => before + letter.toUpperCase()
      );
    default:
      return text.charAt(0).toUpperCase() + text.slice(1);
  }
}
function amountInWords(options) {
  const currency = CURRENCIES[options.currency];
  const { whole, minor } = parseAmount(options.amount, options.currency, currency.digits);
  const spell = (value) => options.numbering === "indian" ? indianWords(value, options.and) : wholeToWords(value, { and: options.and });
  const major = spell(whole);
  let words;
  if (!currency.minor) {
    words = s2.majorOnly(major, unitFor(whole, currency.major));
  } else if (options.style === "fraction") {
    const numerator = minor.toString().padStart(currency.digits, "0");
    const denominator = `1${"0".repeat(currency.digits)}`;
    words = s2.majorAndFraction(major, `${numerator}/${denominator}`, currency.major.other);
  } else if (minor === 0n) {
    words = s2.majorOnly(major, unitFor(whole, currency.major));
  } else {
    words = s2.majorAndMinor(
      major,
      unitFor(whole, currency.major),
      spell(minor),
      unitFor(minor, currency.minor)
    );
  }
  if (options.only) words = s2.withOnly(words);
  const grouped = groupDigits(whole.toString(), options.numbering);
  const decimals = currency.digits > 0 ? `.${minor.toString().padStart(currency.digits, "0")}` : "";
  return {
    words: applyCase(words, options.letterCase),
    figures: `${options.currency} ${grouped}${decimals}`
  };
}
function calculate(options) {
  const { words, figures } = amountInWords(options);
  return {
    summary: { tone: "ok", text: words },
    sections: [
      {
        kind: "rows",
        rows: [
          { label: s2.inWords, value: words, copy: true },
          { label: s2.inFigures, value: figures, mono: true, copy: true }
        ]
      }
    ]
  };
}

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

// ../../../eaglekit/src/tools/business/amount-in-words/options.ts
var fields = {
  amount: field.text(s2.amount, "1,250.75", {
    placeholder: s2.amountPlaceholder,
    inputMode: "decimal"
  }),
  currency: field.select(
    s2.currency,
    {
      USD: s2.usd,
      EUR: s2.eur,
      GBP: s2.gbp,
      INR: s2.inr,
      CAD: s2.cad,
      AUD: s2.aud,
      NZD: s2.nzd,
      SGD: s2.sgd,
      ZAR: s2.zar,
      CHF: s2.chf,
      AED: s2.aed,
      JPY: s2.jpy,
      CNY: s2.cny
    },
    "USD"
  ),
  numbering: field.segmented(s2.numbering, { western: s2.western, indian: s2.indian }, "western", {
    help: s2.numberingHelp
  }),
  style: field.segmented(s2.style, { words: s2.wordsStyle, fraction: s2.fractionStyle }, "words"),
  letterCase: field.select(
    s2.letterCase,
    { sentence: s2.sentenceCase, title: s2.titleCase, upper: s2.upperCase, lower: s2.lowerCase },
    "sentence"
  ),
  only: field.toggle(s2.only, false, { help: s2.onlyHelp }),
  and: field.toggle(s2.and, false, { help: s2.andHelp })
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
function formatFixed(value, digits = 2) {
  if (!Number.isFinite(value)) return "\u2013";
  return withoutNegativeZero(
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(value)
  );
}
function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count, 0)} ${count === 1 ? singular : plural}`;
}

// ../../../eaglekit/src/tools/business/cagr-calculator/strings.ts
var s3 = defineStrings("business/cagr-calculator", {
  formTitle: "Values",
  resultTitle: "Growth rate",
  startValue: "Starting value",
  endValue: "Ending value",
  period: "Period",
  periodUnit: "Period in",
  years: "Years",
  months: "Months",
  enterAStart: "Enter a starting value greater than zero. Growth from zero or below has no rate.",
  negativeEnd: "The ending value cannot be negative.",
  enterAPeriod: "Enter a period longer than zero.",
  periodTooLong: "Enter a period of 100 years or less.",
  tooLarge: "That growth is too large to express as a yearly rate.",
  cagr: "Compound annual growth rate",
  cagrHint: (years) => `Over ${years} years`,
  totalChange: "Total change",
  multiple: "Ending \xF7 starting value",
  multipleValue: (value) => `${formatNumber(value, 4)}\xD7`,
  percent: (value, digits) => `${formatNumber(value, digits)}%`,
  signedPercent: (value, digits) => `${value > 0 ? "+" : ""}${formatNumber(value, digits)}%`,
  wiped: "An ending value of zero is a loss of everything, which is \u2212100% a year however long it took.",
  shortPeriod: "Over less than a year, annualising stretches the change as if it carried on for a full year. Treat it with care.",
  details: "Details",
  formulaTitle: "Working",
  formula: (end, start, years, result) => `(${end} \xF7 ${start})^(1 \xF7 ${years}) \u2212 1 = ${result}`,
  pathTitle: "Steady path at this rate",
  yearColumn: "Year",
  valueColumn: "Value at year end",
  yearsValue: (value) => formatNumber(value, 4)
});

// ../../../eaglekit/src/tools/business/cagr-calculator/logic.ts
function cagr(input) {
  const { startValue, endValue, period } = input;
  if (!(startValue > 0)) throw new ToolError(s3.enterAStart);
  if (!(endValue >= 0)) throw new ToolError(s3.negativeEnd);
  if (!(period > 0)) throw new ToolError(s3.enterAPeriod);
  const years = input.periodUnit === "months" ? period / 12 : period;
  if (years > 100) throw new ToolError(s3.periodTooLong);
  const multiple = endValue / startValue;
  const rate = multiple === 0 ? -1 : Math.expm1(Math.log(multiple) / years);
  if (!Number.isFinite(rate) || !Number.isFinite(multiple)) throw new ToolError(s3.tooLarge);
  return { years, rate, change: multiple - 1, multiple };
}
function calculate2(input) {
  const result = cagr(input);
  const notes = [];
  if (result.multiple === 0) notes.push({ kind: "note", tone: "warn", text: s3.wiped });
  else if (result.years < 1) notes.push({ kind: "note", tone: "info", text: s3.shortPeriod });
  const wholeYears = Math.floor(result.years);
  const path = wholeYears >= 1 && result.multiple > 0 ? [
    {
      kind: "table",
      title: s3.pathTitle,
      columns: [s3.yearColumn, s3.valueColumn],
      rows: Array.from({ length: wholeYears + 1 }, (_, year) => [
        String(year),
        formatFixed(input.startValue * Math.pow(1 + result.rate, year), 2)
      ]),
      numeric: [0, 1]
    }
  ] : [];
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          {
            label: s3.cagr,
            value: s3.percent(result.rate * 100, 4),
            hint: s3.cagrHint(s3.yearsValue(result.years))
          },
          { label: s3.totalChange, value: s3.signedPercent(result.change * 100, 2) },
          { label: s3.multiple, value: s3.multipleValue(result.multiple) }
        ]
      },
      ...notes,
      {
        kind: "code",
        title: s3.formulaTitle,
        text: s3.formula(
          formatFixed(input.endValue, 2),
          formatFixed(input.startValue, 2),
          s3.yearsValue(result.years),
          s3.percent(result.rate * 100, 4)
        ),
        wrap: true
      },
      ...path
    ]
  };
}

// ../../../eaglekit/src/tools/business/cagr-calculator/options.ts
var fields2 = {
  startValue: field.number(s3.startValue, 1e4, { min: 0, step: 100 }),
  endValue: field.number(s3.endValue, 19500, { min: 0, step: 100 }),
  period: field.number(s3.period, 5, { min: 0, step: 1 }),
  periodUnit: field.segmented(s3.periodUnit, { years: s3.years, months: s3.months }, "years")
};

// ../../../eaglekit/src/engines/compound-growth/strings.ts
var s4 = defineStrings("engines/compound-growth", {
  notANumber: "Every figure must be a number.",
  negative: "Amounts, rates and periods cannot be negative.",
  badFrequency: "Compounding and deposits must happen at least once a year.",
  tooLarge: "Those figures are too large to calculate."
});

// ../../../eaglekit/src/engines/compound-growth/index.ts
function check(plan) {
  const values = [
    plan.principal,
    plan.annualRate,
    plan.compoundsPerYear,
    plan.contribution,
    plan.contributionsPerYear
  ];
  if (!values.every(Number.isFinite)) throw new ToolError(s4.notANumber);
  if (values.some((value) => value < 0)) throw new ToolError(s4.negative);
  if (plan.compoundsPerYear < 1 || plan.contributionsPerYear < 1) {
    throw new ToolError(s4.badFrequency);
  }
}
function ratePerPeriod(annualRate, compoundsPerYear, periodsPerYear) {
  const nominal = annualRate / 100;
  return Math.expm1(compoundsPerYear / periodsPerYear * Math.log1p(nominal / compoundsPerYear));
}
function balanceAfter(plan, periods) {
  const rate = ratePerPeriod(plan.annualRate, plan.compoundsPerYear, plan.contributionsPerYear);
  if (rate === 0) return plan.principal + plan.contribution * periods;
  const log = Math.log1p(rate);
  const growth = Math.exp(periods * log);
  const due = plan.timing === "start" ? 1 + rate : 1;
  return plan.principal * growth + plan.contribution * due * (Math.expm1(periods * log) / rate);
}
function projectGrowth(plan, years) {
  check(plan);
  if (!Number.isFinite(years)) throw new ToolError(s4.notANumber);
  if (years < 0) throw new ToolError(s4.negative);
  const perYear = plan.contributionsPerYear;
  const periods = Math.round(years * perYear);
  const rate = ratePerPeriod(plan.annualRate, plan.compoundsPerYear, perYear);
  const rows = [];
  let before = plan.principal;
  for (let year = 1; (year - 1) * perYear < periods; year += 1) {
    const end = Math.min(year * perYear, periods);
    const balance2 = balanceAfter(plan, end);
    const deposited2 = plan.principal + plan.contribution * end;
    const added = plan.contribution * (end - (year - 1) * perYear);
    rows.push({
      year,
      periods: end,
      deposited: deposited2,
      interest: balance2 - before - added,
      totalInterest: balance2 - deposited2,
      balance: balance2
    });
    before = balance2;
  }
  const balance = balanceAfter(plan, periods);
  const deposited = plan.principal + plan.contribution * periods;
  const effectiveAnnualRate = Math.expm1(perYear * Math.log1p(rate));
  if (![balance, deposited, effectiveAnnualRate].every(Number.isFinite)) {
    throw new ToolError(s4.tooLarge);
  }
  return {
    periods,
    ratePerPeriod: rate,
    effectiveAnnualRate,
    balance,
    deposited,
    interest: balance - deposited,
    years: rows
  };
}
function periodsToReach(plan, target) {
  check(plan);
  if (!Number.isFinite(target)) throw new ToolError(s4.notANumber);
  if (plan.principal >= target) return 0;
  const rate = ratePerPeriod(plan.annualRate, plan.compoundsPerYear, plan.contributionsPerYear);
  const due = plan.timing === "start" ? 1 + rate : 1;
  let estimate;
  if (rate === 0) {
    if (plan.contribution === 0) return Infinity;
    estimate = (target - plan.principal) / plan.contribution;
  } else {
    const annuity = plan.contribution * due / rate;
    if (plan.principal + annuity <= 0) return Infinity;
    estimate = Math.log((target + annuity) / (plan.principal + annuity)) / Math.log1p(rate);
  }
  if (!Number.isFinite(estimate)) return Infinity;
  if (estimate > 1e9) return Math.ceil(estimate);
  let periods = Math.max(1, Math.ceil(estimate - 1e-9));
  if (periods > 1 && balanceAfter(plan, periods - 1) >= target) periods -= 1;
  while (balanceAfter(plan, periods) < target) periods += 1;
  return periods;
}
function contributionToReach(plan, target, periods) {
  const full = { ...plan, contribution: 0 };
  check(full);
  if (!Number.isFinite(target) || !Number.isFinite(periods)) throw new ToolError(s4.notANumber);
  if (periods <= 0) throw new ToolError(s4.negative);
  const shortfall = target - balanceAfter(full, periods);
  if (shortfall <= 0) return 0;
  const rate = ratePerPeriod(plan.annualRate, plan.compoundsPerYear, plan.contributionsPerYear);
  if (rate === 0) return shortfall / periods;
  const log = Math.log1p(rate);
  const due = plan.timing === "start" ? 1 + rate : 1;
  const result = shortfall * rate / (due * Math.expm1(periods * log));
  if (!Number.isFinite(result)) throw new ToolError(s4.tooLarge);
  return result;
}
function doublingYears(annualRate, compoundsPerYear) {
  if (!Number.isFinite(annualRate)) throw new ToolError(s4.notANumber);
  if (annualRate < 0) throw new ToolError(s4.negative);
  if (annualRate === 0) return Infinity;
  const nominal = annualRate / 100;
  if (compoundsPerYear === "continuous") return Math.LN2 / nominal;
  if (!(compoundsPerYear >= 1)) throw new ToolError(s4.badFrequency);
  return Math.LN2 / (compoundsPerYear * Math.log1p(nominal / compoundsPerYear));
}

// ../../../eaglekit/src/tools/business/compound-interest-calculator/strings.ts
var s5 = defineStrings("business/compound-interest-calculator", {
  formTitle: "Investment",
  resultTitle: "Growth",
  principal: "Starting amount",
  annualRate: "Interest rate",
  aYear: "% a year",
  years: "Time",
  yearsUnit: "years",
  yearsHelp: "Fractions are rounded to whole deposit periods.",
  compounding: "Compounded",
  annually: "Yearly",
  semiannually: "Twice a year",
  quarterly: "Quarterly",
  monthly: "Monthly",
  daily: "Daily",
  contribution: "Regular deposit",
  contributionHelp: "Optional. Added every period below.",
  contributionFrequency: "Deposit every",
  month: "Month",
  year: "Year",
  timing: "Deposits made at the",
  start: "Start of the period",
  end: "End of the period",
  rateTooHigh: "Enter an interest rate of 100% a year or less.",
  tooLong: "Enter a time of 100 years or less.",
  negativeAmount: "Amounts cannot be negative.",
  negativeRate: "The interest rate cannot be negative.",
  negativeTime: "The time cannot be negative.",
  finalBalance: "Final balance",
  totalDeposited: "Total deposited",
  depositedHint: (principal, deposits) => `${principal} to start + ${deposits} in deposits`,
  interestEarned: "Interest earned",
  details: "Details",
  effectiveRate: "Effective annual rate",
  ratePerPeriod: "Rate per deposit period",
  interestShare: "Interest as a share of the balance",
  growthMultiple: "Growth on money deposited",
  multiple: (value) => `${formatNumber(value, 2)}\xD7`,
  percent: (value, digits) => `${formatNumber(value, digits)}%`,
  yearByYear: "Year by year",
  yearColumn: "Year",
  depositedColumn: "Deposited to date",
  interestColumn: "Interest that year",
  balanceColumn: "Balance",
  partYear: (year, months) => `${year} (${months} mo)`,
  nothingYet: "Enter a starting amount or a regular deposit, and a time, to see it grow."
});

// ../../../eaglekit/src/tools/business/compound-interest-calculator/logic.ts
var COMPOUNDS = {
  annually: 1,
  semiannually: 2,
  quarterly: 4,
  monthly: 12,
  daily: 365
};
var DEPOSITS = { monthly: 12, yearly: 1 };
function compoundInterest(input) {
  const { principal, contribution, annualRate, years } = input;
  if (!(principal >= 0) || !(contribution >= 0)) throw new ToolError(s5.negativeAmount);
  if (!(annualRate >= 0)) throw new ToolError(s5.negativeRate);
  if (annualRate > 100) throw new ToolError(s5.rateTooHigh);
  if (!(years >= 0)) throw new ToolError(s5.negativeTime);
  if (years > 100) throw new ToolError(s5.tooLong);
  return projectGrowth(
    {
      principal,
      annualRate,
      compoundsPerYear: COMPOUNDS[input.compounding],
      contribution,
      contributionsPerYear: DEPOSITS[input.contributionFrequency],
      timing: input.timing
    },
    years
  );
}
var money = (value) => formatFixed(value, 2);
function calculate3(input) {
  const result = compoundInterest(input);
  if (result.balance === 0) {
    return { sections: [{ kind: "note", tone: "info", text: s5.nothingYet }] };
  }
  const perYear = DEPOSITS[input.contributionFrequency];
  const deposits = result.deposited - input.principal;
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s5.finalBalance, value: money(result.balance) },
          {
            label: s5.totalDeposited,
            value: money(result.deposited),
            hint: deposits > 0 ? s5.depositedHint(money(input.principal), money(deposits)) : void 0
          },
          { label: s5.interestEarned, value: money(result.interest) }
        ]
      },
      {
        kind: "rows",
        title: s5.details,
        rows: [
          {
            label: s5.effectiveRate,
            value: s5.percent(result.effectiveAnnualRate * 100, 4),
            mono: true
          },
          ...perYear > 1 ? [
            {
              label: s5.ratePerPeriod,
              value: s5.percent(result.ratePerPeriod * 100, 6),
              mono: true
            }
          ] : [],
          {
            label: s5.interestShare,
            value: s5.percent(result.balance > 0 ? result.interest / result.balance * 100 : 0, 1),
            mono: true
          },
          ...result.deposited > 0 ? [
            {
              label: s5.growthMultiple,
              value: s5.multiple(result.balance / result.deposited),
              mono: true
            }
          ] : []
        ]
      },
      ...result.years.length > 0 ? [
        {
          kind: "table",
          title: s5.yearByYear,
          columns: [s5.yearColumn, s5.depositedColumn, s5.interestColumn, s5.balanceColumn],
          rows: result.years.map((row) => {
            const inYear = row.periods - (row.year - 1) * perYear;
            const label = inYear < perYear && perYear === 12 ? s5.partYear(row.year, inYear) : String(row.year);
            return [label, money(row.deposited), money(row.interest), money(row.balance)];
          }),
          numeric: [0, 1, 2, 3]
        }
      ] : []
    ]
  };
}

// ../../../eaglekit/src/tools/business/compound-interest-calculator/options.ts
var fields3 = {
  principal: field.number(s5.principal, 1e4, { min: 0, step: 100 }),
  contribution: field.number(s5.contribution, 200, {
    min: 0,
    step: 10,
    help: s5.contributionHelp
  }),
  contributionFrequency: field.segmented(
    s5.contributionFrequency,
    { monthly: s5.month, yearly: s5.year },
    "monthly"
  ),
  annualRate: field.number(s5.annualRate, 6, { min: 0, max: 100, step: 0.1, unit: s5.aYear }),
  compounding: field.select(
    s5.compounding,
    {
      annually: s5.annually,
      semiannually: s5.semiannually,
      quarterly: s5.quarterly,
      monthly: s5.monthly,
      daily: s5.daily
    },
    "monthly"
  ),
  years: field.number(s5.years, 10, {
    min: 0,
    max: 100,
    step: 1,
    unit: s5.yearsUnit,
    help: s5.yearsHelp
  }),
  timing: field.segmented(s5.timing, { end: s5.end, start: s5.start }, "end")
};

// ../../../eaglekit/src/tools/business/mortgage-calculator/strings.ts
var s6 = defineStrings("business/mortgage-calculator", {
  formTitle: "Home and loan",
  resultTitle: "Monthly cost",
  homePrice: "Home price",
  downPaymentUnit: "Down payment as",
  percent: "Percentage",
  amount: "Amount",
  downPaymentPercent: "Down payment",
  downPaymentAmount: "Down payment",
  percentUnit: "% of price",
  annualRate: "Interest rate",
  aYear: "% a year",
  years: "Term",
  yearsUnit: "years",
  propertyTax: "Property tax",
  insurance: "Home insurance",
  perYear: "a year",
  pmiRate: "PMI rate",
  pmiUnit: "% of loan a year",
  pmiHelp: "Charged only when the down payment is under 20%. Use 0 if you pay none.",
  hoa: "HOA or service fees",
  perMonth: "a month",
  enterAPrice: "Enter a home price greater than zero.",
  negativeDown: "The down payment cannot be negative.",
  downTooLarge: "The down payment covers the whole price, so there is nothing to borrow.",
  negativeRate: "The interest rate cannot be negative.",
  rateTooHigh: "Enter an interest rate of 100% a year or less.",
  enterATerm: "Enter a term of at least one year.",
  termTooLong: "Enter a term of 50 years or less.",
  negativeCost: "Taxes, insurance and fees cannot be negative.",
  pmiTooHigh: "Enter a PMI rate of 10% a year or less.",
  tooLarge: "Those amounts are too large to calculate.",
  monthlyPayment: "Monthly payment",
  afterPmi: (amount) => `${amount} once PMI ends`,
  loanAmount: "Loan amount",
  totalInterest: "Total interest",
  totalPaid: "Total of all payments",
  totalPaidHint: (years) => `Over ${years}, with tax, insurance and fees`,
  breakdown: "Each month",
  principalAndInterest: "Principal and interest",
  pmi: "PMI",
  loanDetails: "Loan",
  downPayment: "Down payment",
  downPaymentValue: (amount, percent) => `${amount} (${percent}%)`,
  loanToValue: "Loan-to-value",
  ltvValue: (percent) => `${percent}%`,
  pmiEnds: "PMI stops after",
  pmiTotal: "Total PMI paid",
  noPmi: "Not needed",
  pmiNote: (months) => `PMI is included until the balance is scheduled to fall to 78% of the price, after ${months}. Many lenders will cancel it at 80% if you ask.`,
  yearByYear: "Year by year",
  yearColumn: "Year",
  principalColumn: "Principal",
  interestColumn: "Interest",
  pmiColumn: "PMI",
  balanceColumn: "Balance",
  yearCount: (count) => pluralize(count, "year"),
  monthCount: (count) => pluralize(count, "month"),
  term: (years, months) => `${years} ${months}`,
  number: (value, digits) => formatNumber(value, digits)
});

// ../../../eaglekit/src/tools/business/mortgage-calculator/logic.ts
var PMI_NEEDED_ABOVE = 0.8;
var PMI_ENDS_AT = 0.78;
function annuityPayment(loan, rate, months) {
  if (rate === 0) return loan / months;
  return loan * rate / -Math.expm1(-months * Math.log1p(rate));
}
function balanceAfter2(loan, rate, months, paid) {
  if (paid >= months) return 0;
  if (rate === 0) return loan - loan / months * paid;
  const log = Math.log1p(rate);
  return loan * Math.expm1((paid - months) * log) / Math.expm1(-months * log);
}
function downPaymentOf(input) {
  return input.downPaymentUnit === "percent" ? input.homePrice * input.downPaymentPercent / 100 : input.downPaymentAmount;
}
function calculateMortgage(input) {
  const { homePrice, annualRate, years, propertyTax, insurance, pmiRate, hoa } = input;
  if (!(homePrice > 0)) throw new ToolError(s6.enterAPrice);
  const downPayment = downPaymentOf(input);
  if (!(downPayment >= 0)) throw new ToolError(s6.negativeDown);
  if (downPayment >= homePrice) throw new ToolError(s6.downTooLarge);
  if (!(annualRate >= 0)) throw new ToolError(s6.negativeRate);
  if (annualRate > 100) throw new ToolError(s6.rateTooHigh);
  if (!(years >= 1)) throw new ToolError(s6.enterATerm);
  if (years > 50) throw new ToolError(s6.termTooLong);
  if (![propertyTax, insurance, pmiRate, hoa].every((value) => value >= 0)) {
    throw new ToolError(s6.negativeCost);
  }
  if (pmiRate > 10) throw new ToolError(s6.pmiTooHigh);
  const loan = homePrice - downPayment;
  const months = Math.round(years * 12);
  const rate = annualRate / 100 / 12;
  const payment = annuityPayment(loan, rate, months);
  const balance = (paid) => balanceAfter2(loan, rate, months, paid);
  const needsPmi = pmiRate > 0 && loan > PMI_NEEDED_ABOVE * homePrice;
  const pmi = needsPmi ? loan * pmiRate / 100 / 12 : 0;
  let pmiMonths = 0;
  if (needsPmi) {
    const floor = PMI_ENDS_AT * homePrice;
    while (pmiMonths < months && balance(pmiMonths) > floor) pmiMonths += 1;
  }
  const rows = [];
  for (let year = 1; (year - 1) * 12 < months; year += 1) {
    const first = (year - 1) * 12;
    const last = Math.min(year * 12, months);
    const principal = balance(first) - balance(last);
    const withPmi = Math.max(0, Math.min(last, pmiMonths) - first);
    rows.push({
      year,
      principal,
      interest: payment * (last - first) - principal,
      pmi: pmi * withPmi,
      balance: balance(last)
    });
  }
  const tax = propertyTax / 12;
  const insure = insurance / 12;
  const totalInterest = payment * months - loan;
  const totalPmi = pmi * pmiMonths;
  const totalPaid = payment * months + totalPmi + (tax + insure + hoa) * months;
  if (![payment, totalInterest, totalPaid].every(Number.isFinite)) {
    throw new ToolError(s6.tooLarge);
  }
  return {
    downPayment,
    loan,
    months,
    payment,
    tax,
    insurance: insure,
    pmi,
    hoa,
    pmiMonths,
    totalInterest,
    totalPmi,
    totalPaid,
    years: rows
  };
}
function formatTerm(months) {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return s6.monthCount(rest);
  if (rest === 0) return s6.yearCount(years);
  return s6.term(s6.yearCount(years), s6.monthCount(rest));
}
var money2 = (value) => formatFixed(value, 2);
function calculate4(input) {
  const m = calculateMortgage(input);
  const withoutPmi = m.payment + m.tax + m.insurance + m.hoa;
  const first = withoutPmi + (m.pmiMonths > 0 ? m.pmi : 0);
  const hasPmi = m.pmiMonths > 0;
  const pmiNote = hasPmi && m.pmiMonths < m.months ? [{ kind: "note", tone: "info", text: s6.pmiNote(formatTerm(m.pmiMonths)) }] : [];
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          {
            label: s6.monthlyPayment,
            value: money2(first),
            hint: hasPmi ? s6.afterPmi(money2(withoutPmi)) : void 0
          },
          { label: s6.loanAmount, value: money2(m.loan) },
          { label: s6.totalInterest, value: money2(m.totalInterest) },
          {
            label: s6.totalPaid,
            value: money2(m.totalPaid),
            hint: s6.totalPaidHint(formatTerm(m.months))
          }
        ]
      },
      {
        kind: "rows",
        title: s6.breakdown,
        rows: [
          { label: s6.principalAndInterest, value: money2(m.payment), mono: true },
          { label: s6.propertyTax, value: money2(m.tax), mono: true },
          { label: s6.insurance, value: money2(m.insurance), mono: true },
          ...hasPmi ? [{ label: s6.pmi, value: money2(m.pmi), mono: true }] : [],
          ...m.hoa > 0 ? [{ label: s6.hoa, value: money2(m.hoa), mono: true }] : []
        ]
      },
      ...pmiNote,
      {
        kind: "rows",
        title: s6.loanDetails,
        rows: [
          {
            label: s6.downPayment,
            value: s6.downPaymentValue(
              money2(m.downPayment),
              s6.number(m.downPayment / input.homePrice * 100, 2)
            ),
            mono: true
          },
          {
            label: s6.loanToValue,
            value: s6.ltvValue(s6.number(m.loan / input.homePrice * 100, 2)),
            mono: true
          },
          {
            label: s6.pmiEnds,
            value: hasPmi ? formatTerm(m.pmiMonths) : s6.noPmi,
            mono: true
          },
          ...hasPmi ? [{ label: s6.pmiTotal, value: money2(m.totalPmi), mono: true }] : []
        ]
      },
      {
        kind: "table",
        title: s6.yearByYear,
        columns: hasPmi ? [s6.yearColumn, s6.principalColumn, s6.interestColumn, s6.pmiColumn, s6.balanceColumn] : [s6.yearColumn, s6.principalColumn, s6.interestColumn, s6.balanceColumn],
        rows: m.years.map((row) => [
          String(row.year),
          money2(row.principal),
          money2(row.interest),
          ...hasPmi ? [money2(row.pmi)] : [],
          money2(row.balance)
        ]),
        numeric: hasPmi ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/business/mortgage-calculator/options.ts
var fields4 = {
  homePrice: field.number(s6.homePrice, 4e5, { min: 0, step: 5e3 }),
  downPaymentUnit: field.segmented(
    s6.downPaymentUnit,
    { percent: s6.percent, amount: s6.amount },
    "percent"
  ),
  downPaymentPercent: field.number(s6.downPaymentPercent, 20, {
    min: 0,
    max: 100,
    step: 1,
    unit: s6.percentUnit,
    when: (values) => values.downPaymentUnit === "percent"
  }),
  downPaymentAmount: field.number(s6.downPaymentAmount, 8e4, {
    min: 0,
    step: 1e3,
    when: (values) => values.downPaymentUnit === "amount"
  }),
  annualRate: field.number(s6.annualRate, 6.5, { min: 0, max: 100, step: 0.125, unit: s6.aYear }),
  years: field.number(s6.years, 30, { min: 1, max: 50, step: 1, unit: s6.yearsUnit }),
  propertyTax: field.number(s6.propertyTax, 4800, { min: 0, step: 100, unit: s6.perYear }),
  insurance: field.number(s6.insurance, 1500, { min: 0, step: 100, unit: s6.perYear }),
  pmiRate: field.number(s6.pmiRate, 0.5, {
    min: 0,
    max: 10,
    step: 0.05,
    unit: s6.pmiUnit,
    help: s6.pmiHelp
  }),
  hoa: field.number(s6.hoa, 0, { min: 0, step: 10, unit: s6.perMonth })
};

// ../../../eaglekit/src/tools/business/rule-of-72/strings.ts
var s7 = defineStrings("business/rule-of-72", {
  formTitle: "Rate",
  resultTitle: "Time to double",
  annualRate: "Annual rate of return",
  aYear: "% a year",
  compounding: "Compounded",
  annually: "Yearly",
  monthly: "Monthly",
  daily: "Daily",
  continuous: "Continuously",
  compoundingHelp: "Only the exact answer depends on this. The rules of thumb ignore it.",
  enterARate: "Enter a rate greater than zero. At 0% money never doubles.",
  rateTooHigh: "Enter a rate of 1,000% a year or less.",
  rateTooLow: "Enter a rate of at least 0.0001% a year.",
  estimate: "Rule of 72 estimate",
  estimateHint: (rate) => `72 \xF7 ${rate}`,
  exact: "Exact time",
  exactHint: "From logarithms",
  error: "Error of the estimate",
  errorValue: (years, percent) => `${years} years (${percent}%)`,
  yearsValue: (value) => `${formatNumber(value, 2)} years`,
  yearsAndMonths: (years, months) => `About ${formatNumber(years, 0)} years ${formatNumber(months, 0)} months`,
  otherRules: "Other rules of thumb",
  rule: (constant) => `Rule of ${constant}`,
  workingTitle: "Working",
  working: (rate, estimate, exact) => `72 \xF7 ${rate} = ${estimate}
ln 2 \xF7 ln(1 + ${rate}%) = ${exact}`,
  workingMonthly: (rate, estimate, exact) => `72 \xF7 ${rate} = ${estimate}
ln 2 \xF7 (12 \xD7 ln(1 + ${rate}% \xF7 12)) = ${exact}`,
  workingDaily: (rate, estimate, exact) => `72 \xF7 ${rate} = ${estimate}
ln 2 \xF7 (365 \xD7 ln(1 + ${rate}% \xF7 365)) = ${exact}`,
  workingContinuous: (rate, estimate, exact) => `72 \xF7 ${rate} = ${estimate}
ln 2 \xF7 ${rate}% = ${exact}`,
  highRate: "The rule of 72 is a good guide only between about 2% and 20% a year. At this rate, use the exact figure.",
  number: (value, digits) => formatNumber(value, digits)
});

// ../../../eaglekit/src/tools/business/rule-of-72/logic.ts
var COMPOUNDS2 = {
  annually: 1,
  monthly: 12,
  daily: 365,
  continuous: "continuous"
};
function doubling(input) {
  const rate = input.annualRate;
  if (!(rate > 0)) throw new ToolError(s7.enterARate);
  if (rate > 1e3) throw new ToolError(s7.rateTooHigh);
  if (rate < 1e-4) throw new ToolError(s7.rateTooLow);
  return {
    estimate: 72 / rate,
    exact: doublingYears(rate, COMPOUNDS2[input.compounding]),
    rule70: 70 / rate,
    rule69: 69.3 / rate
  };
}
var WORKING = {
  annually: s7.working,
  monthly: s7.workingMonthly,
  daily: s7.workingDaily,
  continuous: s7.workingContinuous
};
function calculate5(input) {
  const result = doubling(input);
  const rate = s7.number(input.annualRate, 4);
  const error = result.estimate - result.exact;
  const wholeMonths = Math.round(result.exact * 12);
  const notes = input.annualRate < 2 || input.annualRate > 20 ? [{ kind: "note", tone: "warn", text: s7.highRate }] : [];
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          {
            label: s7.estimate,
            value: s7.yearsValue(result.estimate),
            hint: s7.estimateHint(rate)
          },
          {
            label: s7.exact,
            value: s7.yearsValue(result.exact),
            hint: s7.yearsAndMonths(Math.floor(wholeMonths / 12), wholeMonths % 12)
          },
          {
            label: s7.error,
            value: s7.errorValue(s7.number(error, 3), s7.number(error / result.exact * 100, 2))
          }
        ]
      },
      ...notes,
      {
        kind: "rows",
        title: s7.otherRules,
        rows: [
          { label: s7.rule("70"), value: s7.yearsValue(result.rule70), mono: true },
          { label: s7.rule("69.3"), value: s7.yearsValue(result.rule69), mono: true }
        ]
      },
      {
        kind: "code",
        title: s7.workingTitle,
        text: WORKING[input.compounding](
          rate,
          s7.number(result.estimate, 4),
          s7.number(result.exact, 4)
        ),
        wrap: true
      }
    ]
  };
}

// ../../../eaglekit/src/tools/business/rule-of-72/options.ts
var fields5 = {
  annualRate: field.number(s7.annualRate, 8, { min: 0, max: 1e3, step: 0.5, unit: s7.aYear }),
  compounding: field.segmented(
    s7.compounding,
    { annually: s7.annually, monthly: s7.monthly, daily: s7.daily, continuous: s7.continuous },
    "annually",
    { help: s7.compoundingHelp }
  )
};

// ../../../eaglekit/src/tools/business/savings-goal-calculator/strings.ts
var s8 = defineStrings("business/savings-goal-calculator", {
  formTitle: "Goal",
  resultTitle: "Plan",
  goal: "Savings goal",
  current: "Saved so far",
  annualRate: "Interest rate",
  aYear: "% a year",
  rateHelp: "Compounded monthly. Use 0 for cash that earns nothing.",
  solveFor: "Work out",
  solveDeposit: "Monthly deposit",
  solveTime: "Time needed",
  years: "Reach it within",
  yearsUnit: "years",
  monthlyDeposit: "Monthly deposit",
  depositHelp: "Paid in at the end of every month.",
  enterAGoal: "Enter a savings goal greater than zero.",
  negativeSaved: "The amount saved so far cannot be negative.",
  negativeDeposit: "The monthly deposit cannot be negative.",
  negativeRate: "The interest rate cannot be negative.",
  rateTooHigh: "Enter an interest rate of 100% a year or less.",
  enterATime: "Enter a time longer than zero.",
  timeTooLong: "Enter a time of 100 years or less.",
  neverReached: "With these figures the balance never grows. Enter a monthly deposit, or an interest rate if you have savings already.",
  tooFar: "At this deposit and rate the goal is more than 100 years away. Try a larger deposit.",
  alreadyThere: "What you have saved already meets this goal.",
  interestAlone: "What you have saved reaches the goal on interest alone in that time, with no deposits.",
  depositNeeded: "Monthly deposit needed",
  timeNeeded: "Time to reach the goal",
  months: (count) => pluralize(count, "month"),
  yearCount: (count) => pluralize(count, "year"),
  yearsAndMonths: (years, months) => `${years} ${months}`,
  monthCountHint: (count) => `${count} deposits`,
  totalDeposited: "Total paid in",
  depositedHint: (current, deposits) => `${current} saved + ${deposits} in deposits`,
  interestEarned: "Interest earned",
  finalBalance: "Balance at the end",
  yearByYear: "Year by year",
  yearColumn: "Year",
  depositedColumn: "Paid in to date",
  interestColumn: "Interest that year",
  balanceColumn: "Balance",
  partYear: (year, months) => `${year} (${months} mo)`
});

// ../../../eaglekit/src/tools/business/savings-goal-calculator/logic.ts
var MAX_MONTHS = 1200;
function validate(input) {
  if (!(input.goal > 0)) throw new ToolError(s8.enterAGoal);
  if (!(input.current >= 0)) throw new ToolError(s8.negativeSaved);
  if (!(input.annualRate >= 0)) throw new ToolError(s8.negativeRate);
  if (input.annualRate > 100) throw new ToolError(s8.rateTooHigh);
}
var base = (input) => ({
  principal: input.current,
  annualRate: input.annualRate,
  compoundsPerYear: 12,
  contributionsPerYear: 12,
  timing: "end"
});
var monthly = (input, contribution) => ({
  ...base(input),
  contribution
});
function planSavings(input) {
  validate(input);
  if (input.current >= input.goal) return { kind: "reached" };
  if (input.solveFor === "deposit") {
    if (!(input.years > 0)) throw new ToolError(s8.enterATime);
    if (input.years > 100) throw new ToolError(s8.timeTooLong);
    const months2 = Math.max(1, Math.round(input.years * 12));
    const monthlyDeposit = contributionToReach(base(input), input.goal, months2);
    return {
      kind: "deposit",
      monthlyDeposit,
      months: months2,
      growth: projectGrowth(monthly(input, monthlyDeposit), months2 / 12)
    };
  }
  if (!(input.monthlyDeposit >= 0)) throw new ToolError(s8.negativeDeposit);
  const plan = monthly(input, input.monthlyDeposit);
  const months = periodsToReach(plan, input.goal);
  if (months === Infinity) throw new ToolError(s8.neverReached);
  if (months > MAX_MONTHS) throw new ToolError(s8.tooFar);
  return { kind: "time", months, growth: projectGrowth(plan, months / 12) };
}
function formatMonths(months) {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return s8.months(rest);
  if (rest === 0) return s8.yearCount(years);
  return s8.yearsAndMonths(s8.yearCount(years), s8.months(rest));
}
var money3 = (value) => formatFixed(value, 2);
function yearTable(growth) {
  return {
    kind: "table",
    title: s8.yearByYear,
    columns: [s8.yearColumn, s8.depositedColumn, s8.interestColumn, s8.balanceColumn],
    rows: growth.years.map((row) => {
      const inYear = row.periods - (row.year - 1) * 12;
      return [
        inYear < 12 ? s8.partYear(row.year, inYear) : String(row.year),
        money3(row.deposited),
        money3(row.interest),
        money3(row.balance)
      ];
    }),
    numeric: [0, 1, 2, 3]
  };
}
function calculate6(input) {
  const plan = planSavings(input);
  if (plan.kind === "reached") {
    return { sections: [{ kind: "note", tone: "ok", text: s8.alreadyThere }] };
  }
  const { growth } = plan;
  const deposits = growth.deposited - input.current;
  const lead = plan.kind === "deposit" ? {
    label: s8.depositNeeded,
    value: money3(plan.monthlyDeposit),
    hint: s8.monthCountHint(formatNumber(plan.months, 0))
  } : { label: s8.timeNeeded, value: formatMonths(plan.months) };
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          lead,
          {
            label: s8.totalDeposited,
            value: money3(growth.deposited),
            hint: deposits > 0 ? s8.depositedHint(money3(input.current), money3(deposits)) : void 0
          },
          { label: s8.interestEarned, value: money3(growth.interest) },
          { label: s8.finalBalance, value: money3(growth.balance) }
        ]
      },
      ...plan.kind === "deposit" && plan.monthlyDeposit === 0 ? [{ kind: "note", tone: "ok", text: s8.interestAlone }] : [],
      yearTable(growth)
    ]
  };
}

// ../../../eaglekit/src/tools/business/savings-goal-calculator/options.ts
var fields6 = {
  goal: field.number(s8.goal, 2e4, { min: 0, step: 500 }),
  current: field.number(s8.current, 2e3, { min: 0, step: 100 }),
  annualRate: field.number(s8.annualRate, 4, {
    min: 0,
    max: 100,
    step: 0.1,
    unit: s8.aYear,
    help: s8.rateHelp
  }),
  solveFor: field.segmented(s8.solveFor, { deposit: s8.solveDeposit, time: s8.solveTime }, "deposit"),
  years: field.number(s8.years, 5, {
    min: 0,
    max: 100,
    step: 1,
    unit: s8.yearsUnit,
    when: (values) => values.solveFor === "deposit"
  }),
  monthlyDeposit: field.number(s8.monthlyDeposit, 300, {
    min: 0,
    step: 10,
    help: s8.depositHelp,
    when: (values) => values.solveFor === "time"
  })
};

// ../../../eaglekit/src/tools/business/simple-interest-calculator/strings.ts
var s9 = defineStrings("business/simple-interest-calculator", {
  formTitle: "Loan or deposit",
  resultTitle: "Interest",
  principal: "Principal",
  annualRate: "Interest rate",
  aYear: "% a year",
  term: "Time",
  termUnit: "Time in",
  days: "Days",
  months: "Months",
  years: "Years",
  dayBasis: "Days in a year",
  dayBasisHelp: "Most deposits and loans use 365. Some money-market and commercial loans use 360.",
  basis365: "365 (actual)",
  basis360: "360 (banker\u2019s year)",
  negativePrincipal: "The principal cannot be negative.",
  negativeRate: "The interest rate cannot be negative.",
  rateTooHigh: "Enter an interest rate of 1,000% a year or less.",
  negativeTerm: "The time cannot be negative.",
  termTooLong: "Enter a time of 100 years or less.",
  tooLarge: "Those figures are too large to calculate.",
  interest: "Simple interest",
  finalAmount: "Final amount",
  finalHint: (principal, interest) => `${principal} + ${interest} interest`,
  details: "Details",
  timeInYears: "Time in years",
  perYear: "Interest per year",
  perMonth: "Interest per month",
  perDay: (basis) => `Interest per day (${basis}-day year)`,
  compoundedYearly: "If it compounded yearly instead",
  compoundedHint: (difference) => `${difference} more than simple interest`,
  workingTitle: "Working",
  working: (principal, rate, years, interest) => `${principal} \xD7 ${rate}% \xD7 ${years} years = ${interest}`,
  yearsValue: (value) => formatNumber(value, 6),
  rateValue: (value) => formatNumber(value, 6)
});

// ../../../eaglekit/src/tools/business/simple-interest-calculator/logic.ts
function termInYears(term, unit, basis) {
  if (unit === "years") return term;
  if (unit === "months") return term / 12;
  return term / basis;
}
function simpleInterest(input) {
  const { principal, annualRate, term } = input;
  if (!(principal >= 0)) throw new ToolError(s9.negativePrincipal);
  if (!(annualRate >= 0)) throw new ToolError(s9.negativeRate);
  if (annualRate > 1e3) throw new ToolError(s9.rateTooHigh);
  if (!(term >= 0)) throw new ToolError(s9.negativeTerm);
  const basis = input.dayBasis === "360" ? 360 : 365;
  const years = termInYears(term, input.termUnit, basis);
  if (years > 100) throw new ToolError(s9.termTooLong);
  const rate = annualRate / 100;
  const interest = principal * rate * years;
  const compoundedYearly = principal * Math.expm1(years * Math.log1p(rate));
  if (!Number.isFinite(principal + interest)) throw new ToolError(s9.tooLarge);
  return {
    years,
    interest,
    total: principal + interest,
    perYear: principal * rate,
    compoundedYearly
  };
}
var money4 = (value) => formatFixed(value, 2);
function calculate7(input) {
  const result = simpleInterest(input);
  const basis = input.dayBasis === "360" ? 360 : 365;
  const showsCompound = Number.isFinite(result.compoundedYearly) && result.compoundedYearly - result.interest >= 5e-3;
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s9.interest, value: money4(result.interest) },
          {
            label: s9.finalAmount,
            value: money4(result.total),
            hint: s9.finalHint(money4(input.principal), money4(result.interest))
          }
        ]
      },
      {
        kind: "rows",
        title: s9.details,
        rows: [
          { label: s9.timeInYears, value: s9.yearsValue(result.years), mono: true },
          { label: s9.perYear, value: money4(result.perYear), mono: true },
          { label: s9.perMonth, value: money4(result.perYear / 12), mono: true },
          ...input.termUnit === "days" ? [
            {
              label: s9.perDay(basis),
              value: formatFixed(result.perYear / basis, 4),
              mono: true
            }
          ] : [],
          ...showsCompound ? [
            {
              label: s9.compoundedYearly,
              value: money4(result.compoundedYearly),
              mono: true,
              hint: s9.compoundedHint(money4(result.compoundedYearly - result.interest))
            }
          ] : []
        ]
      },
      {
        kind: "code",
        title: s9.workingTitle,
        text: s9.working(
          money4(input.principal),
          s9.rateValue(input.annualRate),
          s9.yearsValue(result.years),
          money4(result.interest)
        ),
        wrap: true
      }
    ]
  };
}

// ../../../eaglekit/src/tools/business/simple-interest-calculator/options.ts
var fields7 = {
  principal: field.number(s9.principal, 5e3, { min: 0, step: 100 }),
  annualRate: field.number(s9.annualRate, 6, { min: 0, max: 1e3, step: 0.1, unit: s9.aYear }),
  term: field.number(s9.term, 18, { min: 0, step: 1 }),
  termUnit: field.segmented(
    s9.termUnit,
    { days: s9.days, months: s9.months, years: s9.years },
    "months"
  ),
  dayBasis: field.segmented(s9.dayBasis, { "365": s9.basis365, "360": s9.basis360 }, "365", {
    help: s9.dayBasisHelp,
    when: (values) => values.termUnit === "days"
  })
};

// ../../.jellykit-build/entry-business.mjs
var REG = {};
REG["amount-in-words"] = { contract: "calculate", io: "options", call: (args) => calculate(args), fields };
REG["cagr-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate2(args), fields: fields2 };
REG["compound-interest-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate3(args), fields: fields3 };
REG["mortgage-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate4(args), fields: fields4 };
REG["rule-of-72"] = { contract: "calculate", io: "options", call: (args) => calculate5(args), fields: fields5 };
REG["savings-goal-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate6(args), fields: fields6 };
REG["simple-interest-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate7(args), fields: fields7 };
var TOOLS = REG;
export {
  TOOLS
};
