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
function code(parts, ...values) {
  let out = parts[0] ?? "";
  for (let index = 0; index < values.length; index += 1) {
    out += String(values[index]) + (parts[index + 1] ?? "");
  }
  return out;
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
function isToolError(error) {
  return error instanceof Error && error.name === "ToolError";
}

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
function formatFixed(value, digits2 = 2) {
  if (!Number.isFinite(value)) return "\u2013";
  return withoutNegativeZero(
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: digits2,
      maximumFractionDigits: digits2
    }).format(value)
  );
}
function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count, 0)} ${count === 1 ? singular : plural}`;
}

// ../../../eaglekit/src/engines/calendar-date/strings.ts
var s = defineStrings("engines/calendar-date", {
  enterDate: "Enter a date.",
  notADate: (text) => `\u201C${text}\u201D is not a date this tool can read.`,
  dateFormatHint: "Write it as year, month and day, for example 2026-03-14.",
  noSuchDay: (text) => `\u201C${text}\u201D is not a day in the calendar.`,
  noSuchDayHint: (month, days) => `Month ${month} of that year has ${days} days.`,
  yearRange: (min, max) => `Use a year from ${min} to ${max}.`,
  enterDateTime: "Enter a date, or a date and time.",
  notADateTime: (text) => `\u201C${text}\u201D is not a date and time this tool can read.`,
  dateTimeHint: "Write it as 2026-03-14, 2026-03-14 09:30 or 2026-03-14T09:30:00+02:00.",
  noSuchTime: (text) => `\u201C${text}\u201D is not a time of day.`,
  noSuchTimeHint: "Hours run from 00 to 23, minutes and seconds from 00 to 59.",
  noSuchOffset: (text) => `\u201C${text}\u201D is not a UTC offset.`,
  noWorkdays: "Every day of the week is set as a weekend, so no day can count as a working day.",
  tooManyWorkdays: (max) => `Use at most ${max} working days.`
});

// ../../../eaglekit/src/engines/calendar-date/index.ts
var MIN_YEAR = 1;
var MAX_YEAR = 9999;
var DAY_MS = 864e5;
function isLeapYear(year) {
  return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}
var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function daysInMonth(year, month) {
  return month === 2 && isLeapYear(year) ? 29 : MONTH_DAYS[month - 1] ?? 0;
}
function toDayNumber({ year, month, day }) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const shiftedMonth = month > 2 ? month - 3 : month + 9;
  const dayOfYear2 = Math.floor((153 * shiftedMonth + 2) / 5) + day - 1;
  const dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear2;
  return era * 146097 + dayOfEra - 719468;
}
function fromDayNumber(dayNumber) {
  const z = dayNumber + 719468;
  const era = Math.floor(z / 146097);
  const dayOfEra = z - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra - Math.floor(dayOfEra / 1460) + Math.floor(dayOfEra / 36524) - Math.floor(dayOfEra / 146096)) / 365
  );
  const dayOfYear2 = dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const shiftedMonth = Math.floor((5 * dayOfYear2 + 2) / 153);
  const day = dayOfYear2 - Math.floor((153 * shiftedMonth + 2) / 5) + 1;
  const month = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9;
  const year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
  return { year, month, day };
}
function assertYear(year) {
  if (year < MIN_YEAR || year > MAX_YEAR) throw new ToolError(s.yearRange(MIN_YEAR, MAX_YEAR));
}
function dateFromDayNumber(dayNumber) {
  const date = fromDayNumber(dayNumber);
  assertYear(date.year);
  return date;
}
var pad = (value, length = 2) => String(value).padStart(length, "0");
function formatDate({ year, month, day }) {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}
function compareDates(a, b) {
  return toDayNumber(a) - toDayNumber(b);
}
var DATE_PATTERN = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/;
var COMPACT_DATE_PATTERN = /^(\d{4})(\d{2})(\d{2})$/;
function checkedDate(year, month, day, text) {
  assertYear(year);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new ToolError(s.noSuchDay(text), {
      detail: month >= 1 && month <= 12 ? s.noSuchDayHint(month, daysInMonth(year, month)) : ""
    });
  }
  return { year, month, day };
}
function parseDate(input) {
  const text = input.trim();
  if (!text) throw new ToolError(s.enterDate);
  const match = DATE_PATTERN.exec(text) ?? COMPACT_DATE_PATTERN.exec(text);
  if (!match) throw new ToolError(s.notADate(text), { detail: s.dateFormatHint });
  const parts = match.length === 5 ? [match[1], match[3], match[4]] : [match[1], match[2], match[3]];
  const [year, month, day] = parts.map(Number);
  return checkedDate(year, month, day, text);
}
function localDate(ms) {
  const date = new Date(ms);
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}
function isoWeekday(date) {
  const dayNumber = toDayNumber(date);
  return (dayNumber % 7 + 7 + 3) % 7 + 1;
}
function addDays(date, days) {
  return dateFromDayNumber(toDayNumber(date) + days);
}
function addMonths(date, months) {
  const index = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  assertYear(year);
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}
function addYears(date, years) {
  return addMonths(date, years * 12);
}
function diffCalendar(from, to) {
  const sign2 = compareDates(to, from) < 0 ? -1 : 1;
  const [start, end] = sign2 === 1 ? [from, to] : [to, from];
  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  if (totalMonths > 0 && compareDates(addMonths(start, totalMonths), end) > 0) totalMonths -= 1;
  const days = toDayNumber(end) - toDayNumber(addMonths(start, totalMonths));
  return {
    sign: sign2,
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
    totalMonths,
    totalDays: toDayNumber(end) - toDayNumber(start)
  };
}
function dayOfYear(date) {
  return toDayNumber(date) - toDayNumber({ year: date.year, month: 1, day: 1 }) + 1;
}
function isoWeek(date) {
  const weekday = isoWeekday(date);
  const thursday = fromDayNumber(toDayNumber(date) + 4 - weekday);
  return {
    weekYear: thursday.year,
    week: Math.floor((dayOfYear(thursday) - 1) / 7) + 1,
    weekday
  };
}
function weeksInIsoYear(year) {
  return isoWeek({ year, month: 12, day: 28 }).week;
}
function longDate(date, locale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(
    toDayNumber(date) * DAY_MS
  );
}
function weekdayName(date, locale) {
  return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(
    toDayNumber(date) * DAY_MS
  );
}
function formatIsoWeek(date, withWeekday = true) {
  const { weekYear, week, weekday } = isoWeek(date);
  return `${pad(weekYear, 4)}-W${pad(week)}${withWeekday ? `-${weekday}` : ""}`;
}
function formatOrdinalDate(date) {
  return `${pad(date.year, 4)}-${pad(dayOfYear(date), 3)}`;
}
var WEEKEND_DAYS = {
  "sat-sun": [6, 7],
  "fri-sat": [5, 6],
  sun: [7],
  none: []
};
function weekendDays(weekend) {
  return new Set(WEEKEND_DAYS[weekend]);
}
function countWorkdays(first, last, weekend, holidays = /* @__PURE__ */ new Set()) {
  if (last < first) return { workdays: 0, calendarDays: 0, weekendDays: 0, holidays: 0 };
  const calendarDays = last - first + 1;
  const fullWeeks = Math.floor(calendarDays / 7);
  let weekendCount = fullWeeks * weekend.size;
  const firstWeekday = isoWeekday(fromDayNumber(first));
  for (let offset = 0; offset < calendarDays % 7; offset += 1) {
    const weekday = (firstWeekday - 1 + fullWeeks * 7 + offset) % 7 + 1;
    if (weekend.has(weekday)) weekendCount += 1;
  }
  let holidayCount = 0;
  for (const holiday of holidays) {
    if (holiday < first || holiday > last) continue;
    if (!weekend.has(isoWeekday(fromDayNumber(holiday)))) holidayCount += 1;
  }
  return {
    workdays: calendarDays - weekendCount - holidayCount,
    calendarDays,
    weekendDays: weekendCount,
    holidays: holidayCount
  };
}
var MAX_WORKDAY_STEP = 1e5;
function isWorkday(dayNumber, weekend, holidays = /* @__PURE__ */ new Set()) {
  return !weekend.has(isoWeekday(fromDayNumber(dayNumber))) && !holidays.has(dayNumber);
}
function addWorkdays(date, count, weekend, holidays = /* @__PURE__ */ new Set()) {
  if (Math.abs(count) > MAX_WORKDAY_STEP) {
    throw new ToolError(s.tooManyWorkdays(formatNumber(MAX_WORKDAY_STEP)));
  }
  if (count !== 0 && weekend.size >= 7) throw new ToolError(s.noWorkdays);
  const step = count < 0 ? -1 : 1;
  let dayNumber = toDayNumber(date);
  let remaining = Math.abs(count);
  const lowest = toDayNumber({ year: MIN_YEAR, month: 1, day: 1 });
  const highest = toDayNumber({ year: MAX_YEAR, month: 12, day: 31 });
  while (remaining > 0) {
    dayNumber += step;
    if (dayNumber < lowest || dayNumber > highest) {
      throw new ToolError(s.yearRange(MIN_YEAR, MAX_YEAR));
    }
    if (isWorkday(dayNumber, weekend, holidays)) remaining -= 1;
  }
  return fromDayNumber(dayNumber);
}
var deviceClock = (f) => {
  const date = new Date(2e3, 0, 1);
  date.setFullYear(f.year, f.month - 1, f.day);
  date.setHours(f.hour, f.minute, f.second, f.millisecond);
  return date.getTime();
};
var DATE_TIME_PATTERN = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:(?:[Tt]|\s+)(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?)?\s*(Z|z|UTC|GMT|[+-]\d{2}(?::?\d{2})?)?$/;
function parseOffset(text) {
  if (/^(Z|z|UTC|GMT)$/.test(text)) return 0;
  const sign2 = text.startsWith("-") ? -1 : 1;
  const digits2 = text.slice(1).replace(":", "");
  const hours = Number(digits2.slice(0, 2));
  const minutes = Number(digits2.slice(2) || "0");
  if (hours > 18 || minutes > 59) throw new ToolError(s.noSuchOffset(text));
  return sign2 * (hours * 60 + minutes);
}
function parseDateTime(input, zone = "local", nowMs = Date.now(), clock2 = deviceClock) {
  const text = input.trim();
  if (!text) throw new ToolError(s.enterDateTime);
  if (/^now$/i.test(text)) return { ms: nowMs, hasTime: true, zoneSource: "assumed" };
  const match = DATE_TIME_PATTERN.exec(text);
  if (!match) throw new ToolError(s.notADateTime(text), { detail: s.dateTimeHint });
  const [, y, mo, d, h, mi, sec, fraction2, offset] = match;
  const date = checkedDate(Number(y), Number(mo), Number(d), text);
  const hour = Number(h ?? 0);
  const minute = Number(mi ?? 0);
  const second = Number(sec ?? 0);
  if (hour > 23 || minute > 59 || second > 59) {
    throw new ToolError(s.noSuchTime(text), { detail: s.noSuchTimeHint });
  }
  const millisecond = Number((fraction2 ?? "").padEnd(3, "0").slice(0, 3));
  const fields32 = { ...date, hour, minute, second, millisecond };
  const wallMs = toDayNumber(date) * DAY_MS + hour * 36e5 + minute * 6e4 + second * 1e3 + millisecond;
  const hasTime = h !== void 0;
  if (offset !== void 0) {
    return { ms: wallMs - parseOffset(offset) * 6e4, hasTime, zoneSource: "written" };
  }
  return { ms: zone === "utc" ? wallMs : clock2(fields32), hasTime, zoneSource: "assumed" };
}
function monthGrid(year, month, weekStart = 1) {
  const first = toDayNumber({ year, month, day: 1 });
  const last = first + daysInMonth(year, month) - 1;
  const lead2 = (isoWeekday({ year, month, day: 1 }) - weekStart + 7) % 7;
  const mondayOffset = (1 - weekStart + 7) % 7;
  const weeks = [];
  for (let rowStart = first - lead2; rowStart <= last; rowStart += 7) {
    const days = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const dayNumber = rowStart + offset;
      days.push(dayNumber < first || dayNumber > last ? null : dayNumber - first + 1);
    }
    weeks.push({ days, isoWeek: isoWeek(fromDayNumber(rowStart + mondayOffset)).week });
  }
  return weeks;
}
function monthName(month, locale, style = "long") {
  return new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" }).format(
    Date.UTC(2001, month - 1, 1)
  );
}
function weekdayNames(weekStart = 1, locale, style = "short") {
  const format = new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" });
  const names = [];
  for (let offset = 0; offset < 7; offset += 1) {
    names.push(format.format(Date.UTC(2001, 0, (weekStart - 1 + offset) % 7 + 1)));
  }
  return names;
}

// ../../../eaglekit/src/tools/calc/add-subtract-days/strings.ts
var s2 = defineStrings("calc/add-subtract-days", {
  calculation: "Calculation",
  result: "Result",
  startDate: "Start date",
  datePlaceholder: "YYYY-MM-DD",
  dateHelp: "Year first, for example 2026-03-14.",
  direction: "Direction",
  add: "Add (after)",
  subtract: "Subtract (before)",
  amount: "How many",
  unit: "Unit",
  days: "Days",
  weeks: "Weeks",
  months: "Months",
  years: "Years",
  businessDays: "Business days",
  weekend: "Weekend",
  satSun: "Saturday and Sunday",
  friSat: "Friday and Saturday",
  sunOnly: "Sunday only",
  today: "Today",
  wholeNumber: "Enter a whole number of units.",
  wholeNumberHint: "For half a week, use 3 or 4 days instead.",
  amountDays: (count) => pluralize(count, "day"),
  amountWeeks: (count) => pluralize(count, "week"),
  amountMonths: (count) => pluralize(count, "month"),
  amountYears: (count) => pluralize(count, "year"),
  amountBusinessDays: (count) => pluralize(count, "business day"),
  after: (amount, start, result) => `${amount} after ${start} is ${result}.`,
  before: (amount, start, result) => `${amount} before ${start} is ${result}.`,
  date: "Date",
  weekday: "Day of the week",
  calendarDays: "Calendar days apart",
  details: "Details",
  fullDate: "Full date",
  isoWeek: "ISO week",
  dayOfYear: "Day of the year",
  dayOfYearValue: (day, total) => `${day} of ${total}`,
  clamped: (day) => `The target month has no day ${day}, so its last day is used instead.`,
  businessNote: "Business days skip the chosen weekend only. Public holidays are counted as working days."
});

// ../../../eaglekit/src/tools/calc/add-subtract-days/logic.ts
function shiftDate(inputs) {
  const start = parseDate(inputs.start);
  if (!Number.isInteger(inputs.amount) || inputs.amount < 0) {
    throw new ToolError(s2.wholeNumber, { detail: s2.wholeNumberHint });
  }
  const amount = inputs.direction === "subtract" ? -inputs.amount : inputs.amount;
  let result;
  switch (inputs.unit) {
    case "days":
      result = addDays(start, amount);
      break;
    case "weeks":
      result = addDays(start, amount * 7);
      break;
    case "months":
      result = addMonths(start, amount);
      break;
    case "years":
      result = addMonths(start, amount * 12);
      break;
    case "business-days":
      result = addWorkdays(start, amount, weekendDays(inputs.weekend));
      break;
  }
  const clamped = (inputs.unit === "months" || inputs.unit === "years") && result.day !== start.day;
  return { start, result, clamped };
}
var AMOUNT_TEXT = {
  days: s2.amountDays,
  weeks: s2.amountWeeks,
  months: s2.amountMonths,
  years: s2.amountYears,
  "business-days": s2.amountBusinessDays
};
function calculate(inputs, locale) {
  const { start, result, clamped } = shiftDate(inputs);
  const amount = AMOUNT_TEXT[inputs.unit](inputs.amount);
  const sentence = inputs.direction === "subtract" ? s2.before : s2.after;
  const gap = Math.abs(toDayNumber(result) - toDayNumber(start));
  const notes = [];
  if (clamped) notes.push({ kind: "note", tone: "info", text: s2.clamped(start.day) });
  if (inputs.unit === "business-days") {
    notes.push({ kind: "note", tone: "neutral", text: s2.businessNote });
  }
  return {
    summary: {
      tone: "info",
      text: sentence(amount, longDate(start, locale), longDate(result, locale))
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s2.date, value: formatDate(result) },
          { label: s2.weekday, value: weekdayName(result, locale) },
          { label: s2.calendarDays, value: formatNumber(gap, 0) }
        ]
      },
      ...notes,
      {
        kind: "rows",
        title: s2.details,
        rows: [
          { label: s2.fullDate, value: longDate(result, locale), copy: true },
          { label: s2.isoWeek, value: formatIsoWeek(result), mono: true, copy: true },
          {
            label: s2.dayOfYear,
            value: s2.dayOfYearValue(dayOfYear(result), isLeapYear(result.year) ? 366 : 365)
          }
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

// ../../../eaglekit/src/tools/calc/add-subtract-days/options.ts
var fields = {
  start: field.text(s2.startDate, "2026-03-14", {
    mono: true,
    placeholder: s2.datePlaceholder,
    help: s2.dateHelp,
    maxLength: 32
  }),
  direction: field.segmented(s2.direction, { add: s2.add, subtract: s2.subtract }, "add"),
  amount: field.number(s2.amount, 30, { min: 0, max: 3652059, step: 1 }),
  unit: field.select(
    s2.unit,
    {
      days: s2.days,
      weeks: s2.weeks,
      months: s2.months,
      years: s2.years,
      "business-days": s2.businessDays
    },
    "days"
  ),
  weekend: field.select(
    s2.weekend,
    { "sat-sun": s2.satSun, "fri-sat": s2.friSat, sun: s2.sunOnly },
    "sat-sun",
    { when: (values) => values.unit === "business-days" }
  )
};

// ../../../eaglekit/src/tools/calc/age-calculator/strings.ts
function joinParts(parts) {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
var s3 = defineStrings("calc/age-calculator", {
  dates: "Dates",
  age: "Age",
  birthDate: "Date of birth",
  datePlaceholder: "YYYY-MM-DD",
  dateHelp: "Year first, for example 1990-06-15.",
  asOf: "Age on",
  asOfPlaceholder: "Today",
  asOfHelp: "Leave empty for today, or enter another date to see the age on that day.",
  today: "Use today",
  bornAfter: "The date of birth is after the date the age is worked out for.",
  bornAfterHint: "Check the two dates, or clear the \u201CAge on\u201D field to use today.",
  span: (years, months, days) => joinParts(
    [
      pluralize(years, "year"),
      months ? pluralize(months, "month") : "",
      days ? pluralize(days, "day") : ""
    ].filter(Boolean)
  ),
  summary: (span) => `${span} old.`,
  summaryBirthday: (span, years) => `${span} old. This is the ${years === 0 ? "day of birth" : "birthday"}.`,
  years: "Age in years",
  nextBirthday: "Next birthday",
  inDays: (days) => days === 1 ? "Tomorrow" : `In ${pluralize(days, "day")}`,
  turning: (date, age2) => `${date}, turning ${age2}`,
  totalDays: "Days lived",
  exactAge: "Exact age",
  yearsMonthsDays: "Years, months and days",
  totalMonths: "Months",
  totalWeeks: "Weeks",
  weeksDays: (weeks, days) => days ? `${pluralize(weeks, "week")} and ${pluralize(days, "day")}` : pluralize(weeks, "week"),
  totalHours: "Hours (about)",
  born: "Born on",
  leapDay: "Born on 29 February: in years without one, this tool counts the birthday on 28 February.",
  noNextBirthday: "Beyond the year 9999"
});

// ../../../eaglekit/src/tools/calc/age-calculator/logic.ts
function age(inputs, today) {
  const birth = parseDate(inputs.birth);
  const on2 = inputs.asOf.trim() ? parseDate(inputs.asOf) : today;
  if (toDayNumber(birth) > toDayNumber(on2)) {
    throw new ToolError(s3.bornAfter, { detail: s3.bornAfterHint });
  }
  const span = diffCalendar(birth, on2);
  const isBirthday = span.months === 0 && span.days === 0;
  const turning = span.years + 1;
  let next;
  if (birth.year + turning <= MAX_YEAR) {
    const date = addYears(birth, turning);
    next = { date, inDays: toDayNumber(date) - toDayNumber(on2), turning };
  }
  return {
    birth,
    on: on2,
    years: span.years,
    months: span.months,
    days: span.days,
    totalMonths: span.totalMonths,
    totalDays: span.totalDays,
    next,
    isBirthday
  };
}
var whole = (value) => formatNumber(value, 0);
function calculate2(inputs, today = localDate(Date.now()), locale) {
  const result = age(inputs, today);
  const span = s3.span(result.years, result.months, result.days);
  const notes = [];
  if (result.birth.month === 2 && result.birth.day === 29) {
    notes.push({ kind: "note", tone: "info", text: s3.leapDay });
  }
  return {
    summary: {
      tone: result.isBirthday ? "ok" : "info",
      text: result.isBirthday ? s3.summaryBirthday(span, result.years) : s3.summary(span)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s3.years, value: whole(result.years) },
          result.next ? {
            label: s3.nextBirthday,
            value: s3.inDays(result.next.inDays),
            hint: s3.turning(longDate(result.next.date, locale), result.next.turning)
          } : { label: s3.nextBirthday, value: s3.noNextBirthday },
          { label: s3.totalDays, value: whole(result.totalDays) }
        ]
      },
      ...notes,
      {
        kind: "rows",
        title: s3.exactAge,
        rows: [
          { label: s3.yearsMonthsDays, value: span, copy: true },
          { label: s3.totalMonths, value: whole(result.totalMonths), mono: true, copy: true },
          {
            label: s3.totalWeeks,
            value: s3.weeksDays(Math.floor(result.totalDays / 7), result.totalDays % 7)
          },
          { label: s3.totalHours, value: whole(result.totalDays * 24), mono: true },
          {
            label: s3.born,
            value: weekdayName(result.birth, locale),
            hint: formatDate(result.birth)
          }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/age-calculator/options.ts
var fields2 = {
  birth: field.text(s3.birthDate, "1990-06-15", {
    mono: true,
    placeholder: s3.datePlaceholder,
    help: s3.dateHelp,
    maxLength: 32
  }),
  asOf: field.text(s3.asOf, "", {
    mono: true,
    placeholder: s3.asOfPlaceholder,
    help: s3.asOfHelp,
    maxLength: 32
  })
};

// ../../../eaglekit/src/engines/pixel-geometry/strings.ts
var s4 = defineStrings("engines/pixel-geometry", {
  notPositive: "Sizes must be numbers greater than zero.",
  tooPrecise: "Use at most six decimal places in a size.",
  tooLarge: "That size is too large to work with exactly."
});

// ../../../eaglekit/src/engines/pixel-geometry/index.ts
var CM_PER_INCH = 2.54;
var MAX_DECIMALS = 6;
function assertPositive(...values) {
  for (const value of values) {
    if (!Number.isFinite(value) || value <= 0) throw new ToolError(s4.notPositive);
  }
}
function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}
function decimalsOf(value) {
  const text = String(value);
  const exponent = text.match(/e([+-]\d+)$/);
  if (exponent) {
    const mantissa = text.slice(0, exponent.index);
    const fraction2 = mantissa.split(".")[1]?.length ?? 0;
    return Math.max(0, fraction2 - Number(exponent[1]));
  }
  return text.split(".")[1]?.length ?? 0;
}
function reduceRatio(a, b) {
  assertPositive(a, b);
  const decimals = Math.max(decimalsOf(a), decimalsOf(b));
  if (decimals > MAX_DECIMALS) throw new ToolError(s4.tooPrecise);
  const scale = 10 ** decimals;
  const x = Math.round(a * scale);
  const y = Math.round(b * scale);
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) throw new ToolError(s4.tooLarge);
  const divisor = gcd(x, y);
  return { a: x / divisor, b: y / divisor };
}
var NAMED = [
  { long: 1, short: 1, label: ["1", "1"] },
  { long: 5, short: 4, label: ["5", "4"] },
  { long: 4, short: 3, label: ["4", "3"] },
  { long: 3, short: 2, label: ["3", "2"] },
  { long: 16, short: 10, label: ["16", "10"] },
  { long: 5, short: 3, label: ["5", "3"] },
  { long: 16, short: 9, label: ["16", "9"] },
  { long: 1.85, short: 1, label: ["1.85", "1"] },
  { long: 2, short: 1, label: ["2", "1"] },
  { long: 21, short: 9, label: ["21", "9"] },
  { long: 2.39, short: 1, label: ["2.39", "1"] },
  { long: 32, short: 9, label: ["32", "9"] }
];
var NAMED_TOLERANCE = 0.015;
function nearestNamedRatio(a, b) {
  assertPositive(a, b);
  const portrait = b > a;
  const value = portrait ? b / a : a / b;
  let best = null;
  let bestDistance = Infinity;
  for (const named of NAMED) {
    const target = named.long / named.short;
    const difference = value / target - 1;
    const distance = Math.abs(difference);
    if (distance <= NAMED_TOLERANCE && distance < bestDistance) {
      const [long, short] = named.label;
      best = {
        label: portrait ? `${short}:${long}` : `${long}:${short}`,
        exact: distance < 1e-12,
        difference
      };
      bestDistance = distance;
    }
  }
  return best;
}
function scaleKeepingRatio(ratio, side, value) {
  assertPositive(ratio.a, ratio.b, value);
  return side === "width" ? { width: value, height: value * ratio.b / ratio.a } : { width: value * ratio.a / ratio.b, height: value };
}
function pixelsPerInch(width, height, diagonalInches) {
  assertPositive(width, height, diagonalInches);
  return Math.hypot(width, height) / diagonalInches;
}
function screenSize(width, height, diagonalInches) {
  assertPositive(width, height, diagonalInches);
  const diagonalPixels = Math.hypot(width, height);
  return {
    width: diagonalInches * width / diagonalPixels,
    height: diagonalInches * height / diagonalPixels
  };
}
function printInches(pixels, dpi) {
  assertPositive(pixels, dpi);
  return pixels / dpi;
}
function pixelsForPrint(inches, dpi) {
  assertPositive(inches, dpi);
  return Math.ceil(inches * dpi - 1e-9);
}
function effectiveDpi(pixels, inches) {
  assertPositive(pixels, inches);
  return pixels / inches;
}

// ../../../eaglekit/src/tools/calc/aspect-ratio-calculator/strings.ts
var s5 = defineStrings("calc/aspect-ratio-calculator", {
  formTitle: "Dimensions",
  resultTitle: "Ratio",
  width: "Width",
  height: "Height",
  scaleSide: "Scale by",
  byWidth: "New width",
  byHeight: "New height",
  targetWidth: "New width",
  targetHeight: "New height",
  targetHelp: "The other side is worked out to keep the same ratio.",
  enterSize: "Enter a width and a height greater than zero.",
  enterTarget: "Enter a new size greater than zero.",
  ratio: "Aspect ratio",
  decimal: "As a decimal",
  decimalValue: (value) => `${value} : 1`,
  exactly: (name) => `Exactly ${name}`,
  closeTo: (name, percent, wider) => `Close to ${name} (${percent}% ${wider ? "wider" : "narrower"})`,
  noCommonName: "Not close to a common ratio",
  orientation: "Orientation",
  landscape: "Landscape",
  portrait: "Portrait",
  square: "Square",
  scaled: "Scaled size",
  newSize: "New size",
  size: (width, height) => `${width} \xD7 ${height}`,
  exactOther: "Exact other side",
  roundedNote: (exact, rounded) => `The exact value is ${exact}; the size above rounds it to ${rounded} whole units.`,
  evenSize: "Nearest even size",
  evenHint: "Many video encoders need both sides to be even numbers.",
  scale: "Scale factor",
  scaleValue: (percent) => `${percent}%`
});

// ../../../eaglekit/src/tools/calc/aspect-ratio-calculator/logic.ts
var positive = (value) => Number.isFinite(value) && value > 0;
function nearestEven(value) {
  return Math.max(2, 2 * Math.round(value / 2));
}
function aspect(inputs) {
  if (!positive(inputs.width) || !positive(inputs.height)) throw new ToolError(s5.enterSize);
  const target = inputs.side === "width" ? inputs.targetWidth : inputs.targetHeight;
  if (!positive(target)) throw new ToolError(s5.enterTarget);
  const ratio = reduceRatio(inputs.width, inputs.height);
  const scaled = scaleKeepingRatio({ a: inputs.width, b: inputs.height }, inputs.side, target);
  return {
    ratio,
    decimal: inputs.width / inputs.height,
    named: nearestNamedRatio(inputs.width, inputs.height),
    scaled,
    factor: scaled.width / inputs.width
  };
}
function nameHint(named) {
  if (!named) return s5.noCommonName;
  if (named.exact) return s5.exactly(named.label);
  return s5.closeTo(
    named.label,
    formatNumber(Math.abs(named.difference) * 100, 2),
    named.difference > 0
  );
}
function calculate3(inputs) {
  const result = aspect(inputs);
  const { width, height } = result.scaled;
  const other = inputs.side === "width" ? height : width;
  const rounded = Math.round(other);
  const roundedSize = inputs.side === "width" ? s5.size(formatNumber(width, 6), formatNumber(rounded, 0)) : s5.size(formatNumber(rounded, 0), formatNumber(height, 6));
  const orientation = inputs.width === inputs.height ? s5.square : inputs.width > inputs.height ? s5.landscape : s5.portrait;
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          {
            label: s5.ratio,
            value: `${result.ratio.a}:${result.ratio.b}`,
            hint: nameHint(result.named)
          },
          { label: s5.decimal, value: s5.decimalValue(formatNumber(result.decimal, 4)) },
          { label: s5.orientation, value: orientation }
        ]
      },
      {
        kind: "rows",
        title: s5.scaled,
        rows: [
          {
            label: s5.newSize,
            value: roundedSize,
            mono: true,
            copy: true,
            hint: rounded === other ? void 0 : s5.roundedNote(formatNumber(other, 6), formatNumber(rounded, 0))
          },
          { label: s5.exactOther, value: formatNumber(other, 6), mono: true, copy: true },
          {
            label: s5.evenSize,
            value: s5.size(
              formatNumber(nearestEven(width), 0),
              formatNumber(nearestEven(height), 0)
            ),
            mono: true,
            hint: s5.evenHint
          },
          { label: s5.scale, value: s5.scaleValue(formatNumber(result.factor * 100, 2)) }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/aspect-ratio-calculator/options.ts
var fields3 = {
  width: field.number(s5.width, 1920, { min: 0 }),
  height: field.number(s5.height, 1080, { min: 0 }),
  side: field.segmented(s5.scaleSide, { width: s5.byWidth, height: s5.byHeight }, "width"),
  targetWidth: field.number(s5.targetWidth, 1280, {
    min: 0,
    help: s5.targetHelp,
    when: (values) => values.side === "width"
  }),
  targetHeight: field.number(s5.targetHeight, 720, {
    min: 0,
    help: s5.targetHelp,
    when: (values) => values.side === "height"
  })
};

// ../../../eaglekit/src/engines/integer-math/index.ts
function abs(n) {
  return n < 0n ? -n : n;
}
function digitCount(n) {
  return abs(n).toString().length;
}
function gcd2(a, b) {
  let x = abs(a);
  let y = abs(b);
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}
function lcm(a, b) {
  if (a === 0n || b === 0n) return 0n;
  return abs(a / gcd2(a, b) * b);
}
function isqrt(n) {
  if (n < 0n) throw new RangeError("isqrt of a negative number");
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (; ; ) {
    const y = x + n / x >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

// ../../../eaglekit/src/engines/number-display/index.ts
var SUPERSCRIPT_DIGITS = "\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079";
function superscript(n) {
  return String(n).split("").map((ch) => ch === "-" ? "\u207B" : SUPERSCRIPT_DIGITS[Number(ch)] ?? ch).join("");
}
var DEFAULT_DIGITS = 15;
function tidy(value, digits2 = DEFAULT_DIGITS) {
  if (!Number.isFinite(value)) return value;
  if (value === 0) return 0;
  const rounded = Number(value.toPrecision(digits2));
  return Number.isFinite(rounded) ? rounded : value;
}
var PLAIN_MIN = 1e-6;
var PLAIN_MAX = 1e15;
function trimMantissa(text) {
  return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
}
function timesTenTo(mantissa, exponent) {
  return `${mantissa} \xD7 10${superscript(exponent)}`;
}
function formatReal(value, digits2 = DEFAULT_DIGITS) {
  if (Number.isNaN(value)) return code`NaN`;
  if (!Number.isFinite(value)) return value > 0 ? "\u221E" : "-\u221E";
  const rounded = tidy(value, digits2);
  if (rounded === 0) return "0";
  const magnitude = Math.abs(rounded);
  if (magnitude >= PLAIN_MIN && magnitude < PLAIN_MAX) {
    return trimMantissa(
      rounded.toFixed(Math.max(0, digits2 - 1 - Math.floor(Math.log10(magnitude))))
    ).replace(/^-0$/, "0");
  }
  const [mantissa = "0", exponent = "0"] = value.toExponential(digits2 - 1).split("e");
  return timesTenTo(trimMantissa(mantissa), Number(exponent));
}
function fromLog10(log10, negative = false, digits2 = DEFAULT_DIGITS) {
  if (!Number.isFinite(log10)) return log10 > 0 ? negative ? "-\u221E" : "\u221E" : "0";
  let exponent = Math.floor(log10);
  const kept = Math.max(3, Math.min(digits2, 14 - Math.ceil(Math.log10(Math.abs(exponent) + 1))));
  let mantissa = tidy(10 ** (log10 - exponent), kept);
  if (mantissa >= 10) {
    mantissa /= 10;
    exponent += 1;
  }
  const sign2 = negative ? "-" : "";
  if (exponent > -6 && exponent < 15)
    return formatReal((negative ? -1 : 1) * mantissa * 10 ** exponent, digits2);
  return `${sign2}${timesTenTo(trimMantissa(mantissa.toPrecision(kept)), exponent)}`;
}
function formatComplex(re, im, digits2 = DEFAULT_DIGITS) {
  const real = tidy(re, digits2);
  const imaginary = tidy(im, digits2);
  if (imaginary === 0) return formatReal(real, digits2);
  const magnitude = Math.abs(imaginary);
  const imText = magnitude === 1 ? "i" : `${formatReal(magnitude, digits2)}i`;
  if (real === 0) return imaginary < 0 ? `-${imText}` : imText;
  return `${formatReal(real, digits2)} ${imaginary < 0 ? "-" : "+"} ${imText}`;
}
function scientificFromDigits(digits2, significant = 10) {
  if (digits2.length <= significant) return digits2;
  let head = BigInt(digits2.slice(0, significant));
  if ((digits2[significant] ?? "0") >= "5") head++;
  let power4 = digits2.length - 1;
  let headDigits = head.toString();
  if (headDigits.length > significant) {
    headDigits = headDigits.slice(0, significant);
    power4++;
  }
  const mantissa = `${headDigits[0]}.${headDigits.slice(1)}`.replace(/\.?0+$/, "");
  return timesTenTo(mantissa, power4);
}

// ../../../eaglekit/src/tools/calc/big-number-calculator/strings.ts
var s6 = defineStrings("calc/big-number-calculator", {
  a: "First number (a)",
  b: "Second number (b)",
  numberHelp: "Digits with an optional sign, decimal point and exponent (1.5e300). Spaces and underscores between digits are ignored.",
  operation: "Operation",
  add: "Add (a + b)",
  subtract: "Subtract (a \u2212 b)",
  multiply: "Multiply (a \xD7 b)",
  divide: "Divide (a \xF7 b)",
  divmod: "Whole-number division with remainder",
  power: "Power (a to the power b)",
  sqrt: "Square root of a",
  precision: "Significant digits",
  precisionHelp: "For division, square roots and powers that do not come out exact.",
  input: "Numbers",
  result: "Result",
  empty: (name) => `${name} is empty.`,
  notANumber: (name) => `${name} is not a number this tool can read.`,
  notANumberDetail: "Use digits with an optional minus sign, one decimal point and an exponent such as e-20. Commas are not accepted, because they mean a decimal point in some countries.",
  tooManyDigits: (name, max) => `${name} has more than ${formatNumber(max)} significant digits.`,
  exponentTooLarge: (name, max) => `${name} is too large or too small: keep it between 10^-${formatNumber(max)} and 10^${formatNumber(max)}.`,
  limitDetail: "Larger numbers would make the page stop responding.",
  divideByZero: "Cannot divide by zero.",
  negativeRoot: "Negative numbers have no real square root.",
  negativeRootDetail: "The square root of \u2212x is i times the square root of x, an imaginary number.",
  zeroToNegative: "Zero to a negative power is undefined: it would mean dividing by zero.",
  negativeFractionalPower: "A negative number to a fractional power has no real value. Use a whole-number power, or a positive base.",
  resultTooLarge: (max) => `The result would have more than ${formatNumber(max)} digits, which is more than this tool shows.`,
  resultTooLargeDetail: "Try a smaller power, or fewer digits in the numbers.",
  exact: "Exact",
  rounded: (digits2) => `Rounded to ${pluralize(digits2, "significant digit")}`,
  summaryExact: (scientific2) => `${scientific2}, exact.`,
  summaryRounded: (scientific2, digits2) => `\u2248 ${scientific2}, rounded to ${pluralize(digits2, "significant digit")}.`,
  summaryDivmod: (quotient, remainder) => `Quotient ${quotient}, remainder ${remainder}.`,
  scientific: "Scientific notation",
  digits: "Digits before the point",
  decimals: "Digits after the point",
  significant: "Significant digits",
  accuracy: "Accuracy",
  resultValue: "Result in full",
  eNotation: "E notation (for pasting into code)",
  quotient: "Quotient (rounded toward zero)",
  remainder: "Remainder (same sign as a)",
  check: "Check: a = quotient \xD7 b + remainder",
  checkHolds: "Holds exactly."
});

// ../../../eaglekit/src/tools/calc/big-number-calculator/logic.ts
var MAX_DIGITS = 1e4;
var MAX_EXPONENT = 1e4;
var MAX_RESULT_DIGITS = 1e4;
var MAX_PRECISION = 300;
var BigDecimal = class _BigDecimal {
  coeff;
  exp;
  /** Base-10 exponent of the most significant digit (`0` for zero). */
  e;
  sigDigits;
  constructor(coeff, exp, sigDigits) {
    this.coeff = coeff;
    this.exp = exp;
    this.sigDigits = sigDigits;
    this.e = coeff === 0n ? 0 : exp + sigDigits - 1;
  }
  static from(value) {
    return typeof value === "string" ? parseRaw(value) : value;
  }
  isZero() {
    return this.coeff === 0n;
  }
  isNegative() {
    return this.coeff < 0n;
  }
  isPositive() {
    return this.coeff > 0n;
  }
  isInteger() {
    return this.exp >= 0;
  }
  decimalPlaces() {
    return this.exp < 0 ? -this.exp : 0;
  }
  sd() {
    return this.sigDigits;
  }
  abs() {
    return this.coeff < 0n ? new _BigDecimal(-this.coeff, this.exp, this.sigDigits) : this;
  }
  neg() {
    return this.coeff === 0n ? ZERO : new _BigDecimal(-this.coeff, this.exp, this.sigDigits);
  }
  plus(other) {
    const b = _BigDecimal.from(other);
    if (this.coeff === 0n) return b;
    if (b.coeff === 0n) return this;
    if (this.exp === b.exp) return normalize(this.coeff + b.coeff, this.exp);
    if (this.exp > b.exp) {
      return normalize(this.coeff * pow10(this.exp - b.exp) + b.coeff, b.exp);
    }
    return normalize(this.coeff + b.coeff * pow10(b.exp - this.exp), this.exp);
  }
  minus(other) {
    return this.plus(_BigDecimal.from(other).neg());
  }
  times(other) {
    const b = _BigDecimal.from(other);
    if (this.coeff === 0n || b.coeff === 0n) return ZERO;
    return normalize(this.coeff * b.coeff, this.exp + b.exp);
  }
  cmp(other) {
    const b = _BigDecimal.from(other);
    if (this.coeff === 0n) return b.coeff === 0n ? 0 : b.coeff > 0n ? -1 : 1;
    if (b.coeff === 0n) return this.coeff > 0n ? 1 : -1;
    const negA = this.coeff < 0n;
    const negB = b.coeff < 0n;
    if (negA !== negB) return negA ? -1 : 1;
    if (this.e !== b.e) {
      const mag = this.e > b.e ? 1 : -1;
      return negA ? -mag : mag;
    }
    let aScaled = this.coeff;
    let bScaled = b.coeff;
    if (this.exp > b.exp) aScaled *= pow10(this.exp - b.exp);
    else if (b.exp > this.exp) bScaled *= pow10(b.exp - this.exp);
    return aScaled === bScaled ? 0 : aScaled > bScaled ? 1 : -1;
  }
  eq(other) {
    return this.cmp(other) === 0;
  }
  lte(other) {
    return this.cmp(other) <= 0;
  }
  gte(other) {
    return this.cmp(other) >= 0;
  }
  /** Rounds half away from zero (`ROUND_HALF_UP`) to `significant` significant digits. */
  toSignificantDigits(significant) {
    if (this.coeff === 0n || this.sigDigits <= significant) return this;
    const excess = this.sigDigits - significant;
    const unit = pow10(excess);
    const neg = this.coeff < 0n;
    const abs3 = neg ? -this.coeff : this.coeff;
    let q = abs3 / unit;
    const rem = abs3 % unit;
    if (rem * 2n >= unit) q += 1n;
    return normalize(neg ? -q : q, this.exp + excess);
  }
  toFixed() {
    if (this.coeff === 0n) return "0";
    const neg = this.coeff < 0n;
    const digits2 = (neg ? -this.coeff : this.coeff).toString();
    const sign2 = neg ? "-" : "";
    if (this.exp >= 0) return `${sign2}${digits2}${"0".repeat(this.exp)}`;
    const point = digits2.length + this.exp;
    if (point > 0) return `${sign2}${digits2.slice(0, point)}.${digits2.slice(point)}`;
    return `${sign2}0.${"0".repeat(-point)}${digits2}`;
  }
  toExponential() {
    if (this.coeff === 0n) return "0e+0";
    const neg = this.coeff < 0n;
    const digits2 = (neg ? -this.coeff : this.coeff).toString();
    const sign2 = neg ? "-" : "";
    const mantissa = digits2.length === 1 ? digits2 : `${digits2[0]}.${digits2.slice(1)}`;
    const expStr = this.e >= 0 ? `+${this.e}` : String(this.e);
    return `${sign2}${mantissa}e${expStr}`;
  }
  toNumber() {
    if (this.coeff === 0n) return 0;
    return Number(this.toSignificantDigits(17).toExponential());
  }
};
var ZERO = new BigDecimal(0n, 0, 1);
var ONE = new BigDecimal(1n, 0, 1);
var TWO = new BigDecimal(2n, 0, 1);
function pow10(n) {
  return 10n ** BigInt(n);
}
function normalize(coeff, exp) {
  if (coeff === 0n) return ZERO;
  const neg = coeff < 0n;
  const str = (neg ? -coeff : coeff).toString();
  let end = str.length;
  while (end > 1 && str.charCodeAt(end - 1) === 48) end -= 1;
  if (end === str.length) return new BigDecimal(coeff, exp, str.length);
  const stripped = str.length - end;
  const trimmed = BigInt(str.slice(0, end));
  return new BigDecimal(neg ? -trimmed : trimmed, exp + stripped, end);
}
function parseRaw(compact, limit) {
  let idx = 0;
  let neg = false;
  if (compact[0] === "-") {
    neg = true;
    idx = 1;
  } else if (compact[0] === "+") {
    idx = 1;
  }
  const eIndex = compact.search(/[eE]/);
  const mantissa = eIndex === -1 ? compact.slice(idx) : compact.slice(idx, eIndex);
  const expOffset = eIndex === -1 ? 0 : Number(compact.slice(eIndex + 1));
  const dot = mantissa.indexOf(".");
  const raw = dot === -1 ? mantissa : mantissa.slice(0, dot) + mantissa.slice(dot + 1);
  const fracLen = dot === -1 ? 0 : mantissa.length - dot - 1;
  let start = 0;
  while (start < raw.length && raw.charCodeAt(start) === 48) start += 1;
  if (start === raw.length) return ZERO;
  let end = raw.length;
  while (end > start + 1 && raw.charCodeAt(end - 1) === 48) end -= 1;
  const digits2 = raw.slice(start, end);
  if (limit && digits2.length > limit.maxDigits) {
    throw new ToolError(s6.tooManyDigits(limit.name, limit.maxDigits), { detail: s6.limitDetail });
  }
  const trailingZeros = raw.length - end;
  const exp = expOffset - fracLen + trailingZeros;
  const coeff = BigInt(digits2);
  return new BigDecimal(neg ? -coeff : coeff, exp, digits2.length);
}
var NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function parseBig(text, name) {
  const trimmed = text.trim();
  if (!trimmed) throw new ToolError(s6.empty(name));
  const compact = trimmed.replace(/^[−–]/, "-").replace(/(\d)[\s_]+(?=\d)/g, "$1");
  if (!NUMBER.test(compact)) {
    throw new ToolError(s6.notANumber(name), { detail: s6.notANumberDetail });
  }
  const exponentPart = /e([+-]?\d+)$/i.exec(compact)?.[1];
  if (exponentPart !== void 0 && exponentPart.replace(/^[+-]?0*/, "").length > 9) {
    throw new ToolError(s6.exponentTooLarge(name, MAX_EXPONENT), { detail: s6.limitDetail });
  }
  const value = parseRaw(compact, { maxDigits: MAX_DIGITS, name });
  if (value.isZero()) return ZERO;
  if (Math.abs(value.e) > MAX_EXPONENT) {
    throw new ToolError(s6.exponentTooLarge(name, MAX_EXPONENT), { detail: s6.limitDetail });
  }
  return value;
}
function divideRounded(a, b, precision) {
  if (a.isZero()) return { value: ZERO, exact: true };
  const neg = a.coeff < 0n !== b.coeff < 0n;
  const ac = a.coeff < 0n ? -a.coeff : a.coeff;
  const bc = b.coeff < 0n ? -b.coeff : b.coeff;
  const delta = precision + 1 - (a.sd() - b.sd());
  let num = ac;
  let den = bc;
  if (delta >= 0) num *= pow10(delta);
  else den *= pow10(-delta);
  const resExp = a.exp - b.exp - delta;
  const q = num / den;
  const rem = num % den;
  const qLen = q.toString().length;
  const excess = qLen - precision;
  if (excess <= 0) {
    return { value: normalize(neg ? -q : q, resExp), exact: rem === 0n };
  }
  const scale = pow10(excess);
  let qHigh = q / scale;
  const qLow = q % scale;
  const exact = qLow === 0n && rem === 0n;
  if (2n * (qLow * den + rem) >= scale * den) qHigh += 1n;
  return { value: normalize(neg ? -qHigh : qHigh, resExp + excess), exact };
}
function divmodExact(a, b) {
  if (a.isZero()) return { quotient: ZERO, remainder: ZERO };
  const eMin = Math.min(a.exp, b.exp);
  const aScaled = a.exp === eMin ? a.coeff : a.coeff * pow10(a.exp - eMin);
  const bScaled = b.exp === eMin ? b.coeff : b.coeff * pow10(b.exp - eMin);
  const q = aScaled / bScaled;
  const r = aScaled - q * bScaled;
  return {
    quotient: normalize(q, 0),
    remainder: normalize(r, eMin)
  };
}
function sqrtRounded(a, precision) {
  if (a.isZero()) return { value: ZERO, exact: true };
  let exponent = a.exp;
  let coefficient = a.coeff;
  if (exponent % 2 !== 0) {
    coefficient *= 10n;
    exponent -= 1;
  }
  const rootDigits = Math.ceil(coefficient.toString().length / 2);
  const shift = Math.max(0, precision + 2 - rootDigits);
  const scaled = coefficient * pow10(2 * shift);
  let root2 = isqrt(scaled);
  const exact = root2 * root2 === scaled;
  let resultExponent = exponent / 2 - shift;
  const excess = root2.toString().length - precision;
  if (excess > 0) {
    const unit = pow10(excess);
    const rest = root2 % unit;
    root2 /= unit;
    if (rest * 2n >= unit) root2 += 1n;
    resultExponent += excess;
  }
  const value = normalize(root2, resultExponent);
  return { value, exact: exact && value.times(value).eq(a) };
}
function powerMagnitude(a, b) {
  const absA = a.abs();
  if (absA.eq(ONE)) return 0;
  if (absA.e === 0 || absA.e === -1) {
    const d = absA.minus(ONE);
    if (d.e <= -6) {
      const mD = Number(d.toSignificantDigits(15).toExponential().split("e")[0]);
      const mB = Number(b.toSignificantDigits(15).toExponential().split("e")[0]);
      const expSum = d.e + b.e;
      if (expSum > 300) return Math.sign(mD * mB) * Infinity;
      if (expSum < -300) return 0;
      return mD * mB / Math.LN10 * 10 ** expSum;
    }
  }
  const mA = Number(absA.toSignificantDigits(15).toExponential().split("e")[0]);
  const log10A = absA.e + Math.log10(mA);
  if (b.e > 15) return Math.sign(log10A) * (b.isNegative() ? -1 : 1) * Infinity;
  return log10A * b.toNumber();
}
var logConstantsCache = /* @__PURE__ */ new Map();
function atanhInvInt(q, scaleBits) {
  const one2 = 1n << BigInt(scaleBits);
  const q2 = q * q;
  let term2 = one2 / q;
  let sum = term2;
  let k = 3n;
  while (term2 !== 0n) {
    term2 /= q2;
    const delta = term2 / k;
    if (delta === 0n) break;
    sum += delta;
    k += 2n;
  }
  return sum;
}
function logConstants(scaleBits) {
  const cached = logConstantsCache.get(scaleBits);
  if (cached) return cached;
  const ln2 = (atanhInvInt(7n, scaleBits) << 2n) + (atanhInvInt(17n, scaleBits) << 1n);
  const ln10 = 3n * ln2 + (atanhInvInt(9n, scaleBits) << 1n);
  const entry = { ln2, ln10 };
  logConstantsCache.set(scaleBits, entry);
  return entry;
}
function decimalToFixed(x, scaleBits) {
  if (x.isZero()) return 0n;
  const neg = x.coeff < 0n;
  const c = neg ? -x.coeff : x.coeff;
  let fixed;
  if (x.exp >= 0) {
    fixed = c * pow10(x.exp) << BigInt(scaleBits);
  } else {
    const den = pow10(-x.exp);
    const num = c << BigInt(scaleBits);
    fixed = (num + (den >> 1n)) / den;
  }
  return neg ? -fixed : fixed;
}
function lnPositiveToFixed(a, workDigits, scaleBits) {
  const one2 = 1n << BigInt(scaleBits);
  const { ln2, ln10 } = logConstants(scaleBits);
  const trimmed = a.toSignificantDigits(workDigits + 10);
  const mShift = trimmed.sd() - 1;
  const den = pow10(mShift);
  let m = ((trimmed.coeff << BigInt(scaleBits)) + (den >> 1n)) / den;
  let k2 = 0n;
  const hi = one2 * 3n >> 1n;
  while (m > hi) {
    m >>= 1n;
    k2 += 1n;
  }
  const roots = 8;
  const shiftBig = BigInt(scaleBits);
  for (let i = 0; i < roots; i += 1) {
    m = isqrt(m << shiftBig);
  }
  const t = (m - one2 << shiftBig) / (m + one2);
  const t2 = t * t >> shiftBig;
  let term2 = t;
  let sum = t;
  let k = 3n;
  while (true) {
    term2 = term2 * t2 >> shiftBig;
    const delta = term2 / k;
    if (delta === 0n) break;
    sum += delta;
    k += 2n;
  }
  const lnM = (sum << BigInt(roots + 1)) + k2 * ln2;
  return lnM + BigInt(trimmed.e) * ln10;
}
function lnOnePlusSmall(d, workDigits) {
  const p = workDigits + 16;
  const t = divideRounded(d, TWO.plus(d), p).value;
  const tShift = t.exp - (t.e - p);
  const tInt = tShift >= 0 ? t.coeff * pow10(tShift) : t.coeff / pow10(-tShift);
  const stepExp = 2 * p - 2 * t.e;
  if (-2 * t.e > p + 2) return normalize(2n * tInt, t.e - p);
  const t2Div = pow10(stepExp);
  const tSq = tInt * tInt;
  let term2 = tInt;
  let sum = tInt;
  let k = 3n;
  while (true) {
    term2 = term2 * tSq / t2Div;
    const delta = term2 / k;
    if (delta === 0n) break;
    sum += delta;
    k += 2n;
  }
  return normalize(2n * sum, t.e - p);
}
function expFixedToDecimal(yFixed, scaleBits, digits2) {
  const { ln10 } = logConstants(scaleBits);
  const shiftBig = BigInt(scaleBits);
  const one2 = 1n << shiftBig;
  const k10 = (yFixed >= 0n ? yFixed + (ln10 >> 1n) : yFixed - (ln10 >> 1n)) / ln10;
  const r = yFixed - k10 * ln10;
  const halves = 10;
  const z = r >> BigInt(halves);
  let term2 = one2;
  let sum = one2;
  let k = 1n;
  while (true) {
    term2 = term2 * z >> shiftBig;
    term2 /= k;
    if (term2 === 0n) break;
    sum += term2;
    k += 1n;
  }
  for (let i = 0; i < halves; i += 1) {
    sum = sum * sum >> shiftBig;
  }
  const extra = 10;
  const decPlaces = digits2 + extra;
  const decInt = sum * pow10(decPlaces) + (one2 >> 1n) >> shiftBig;
  const decStr = decInt.toString();
  const excess = decStr.length - digits2;
  const baseExp = Number(k10) - decPlaces;
  if (excess <= 0) {
    return { value: normalize(decInt, baseExp), ambiguous: false };
  }
  const unit = pow10(excess);
  let high = decInt / unit;
  const rem = decInt % unit;
  const half = unit >> 1n;
  const distToHalf = rem >= half ? rem - half : half - rem;
  const ambiguous = distToHalf <= 4n;
  if (rem * 2n >= unit) high += 1n;
  return { value: normalize(high, baseExp + excess), ambiguous };
}
function powApprox(absA, b, digits2) {
  for (let guard = 26; guard <= 86; guard += 30) {
    const workDigits = digits2 + guard;
    const scaleBits = Math.ceil((workDigits + 10) * 3.321928095) + 40;
    let yFixed;
    const nearOne = (absA.e === 0 || absA.e === -1) && absA.minus(ONE).e <= -5;
    if (nearOne) {
      const lnADec = lnOnePlusSmall(absA.minus(ONE), workDigits);
      const yDec = b.times(lnADec);
      if (yDec.e < -(digits2 + 12)) return ONE;
      yFixed = decimalToFixed(yDec, scaleBits);
    } else {
      const lnAFixed = lnPositiveToFixed(absA, workDigits, scaleBits);
      const bTrimmed = b.toSignificantDigits(workDigits + 10);
      const shift = bTrimmed.exp;
      if (shift >= 0) {
        yFixed = lnAFixed * bTrimmed.coeff * pow10(shift);
      } else {
        const den = pow10(-shift);
        const prod = lnAFixed * bTrimmed.coeff;
        yFixed = prod >= 0n ? (prod + (den >> 1n)) / den : (prod - (den >> 1n)) / den;
      }
    }
    const { value, ambiguous } = expFixedToDecimal(yFixed, scaleBits, digits2);
    if (!ambiguous || guard >= 86) return value;
  }
  return ONE;
}
function powIntExact(a, n) {
  if (n === 0) return ONE;
  if (n === 1) return a;
  let base = a.coeff;
  let result = 1n;
  let k = n;
  while (k > 0) {
    if ((k & 1) === 1) result *= base;
    k >>>= 1;
    if (k > 0) base *= base;
  }
  return normalize(result, a.exp * n);
}
function isOddInteger(b) {
  if (b.exp > 0) return false;
  return (b.coeff & 1n) === 1n;
}
function compute(operation, a, b, precision) {
  const digits2 = Math.min(MAX_PRECISION, Math.max(1, Math.floor(precision)));
  const exactly = (value) => ({
    kind: "value",
    value,
    exact: true,
    precision: digits2
  });
  switch (operation) {
    case "add":
      return exactly(a.plus(b));
    case "subtract":
      return exactly(a.minus(b));
    case "multiply":
      return exactly(a.times(b));
    case "divide": {
      if (b.isZero()) throw new ToolError(s6.divideByZero);
      const { value, exact } = divideRounded(a, b, digits2);
      return { kind: "value", value, exact, precision: digits2 };
    }
    case "divmod": {
      if (b.isZero()) throw new ToolError(s6.divideByZero);
      const { quotient, remainder } = divmodExact(a, b);
      return { kind: "divmod", quotient, remainder };
    }
    case "sqrt": {
      if (a.isNegative() && !a.isZero()) {
        throw new ToolError(s6.negativeRoot, { detail: s6.negativeRootDetail });
      }
      const root2 = sqrtRounded(a, digits2);
      return { kind: "value", value: root2.value, exact: root2.exact, precision: digits2 };
    }
    case "power":
      return power(a, b, digits2);
  }
}
function power(a, b, digits2) {
  if (b.isZero()) return { kind: "value", value: ONE, exact: true, precision: digits2 };
  if (a.isZero()) {
    if (b.isNegative()) throw new ToolError(s6.zeroToNegative);
    return { kind: "value", value: ZERO, exact: true, precision: digits2 };
  }
  const whole3 = b.isInteger();
  if (a.isNegative() && !whole3) throw new ToolError(s6.negativeFractionalPower);
  const absA = a.abs();
  if (absA.eq(ONE)) {
    const value2 = a.isNegative() && isOddInteger(b) ? ONE.neg() : ONE;
    return { kind: "value", value: value2, exact: whole3 && b.isPositive(), precision: digits2 };
  }
  const magnitude = powerMagnitude(a, b);
  if (!Number.isFinite(magnitude) || Math.abs(magnitude) > MAX_RESULT_DIGITS) {
    throw new ToolError(s6.resultTooLarge(MAX_RESULT_DIGITS), { detail: s6.resultTooLargeDetail });
  }
  if (whole3 && b.isPositive()) {
    const expNum = b.toNumber();
    const places = a.decimalPlaces();
    const length = Math.max(0, Math.floor(magnitude) + 1) + (places === 0 ? 0 : places * expNum);
    if (!Number.isFinite(length) || length > MAX_RESULT_DIGITS) {
      throw new ToolError(s6.resultTooLarge(MAX_RESULT_DIGITS), {
        detail: s6.resultTooLargeDetail
      });
    }
    const result = powIntExact(a, expNum);
    const actualLength = (result.e >= 0 ? result.e + 1 : 0) + result.decimalPlaces();
    if (actualLength > MAX_RESULT_DIGITS) {
      throw new ToolError(s6.resultTooLarge(MAX_RESULT_DIGITS), {
        detail: s6.resultTooLargeDetail
      });
    }
    return { kind: "value", value: result, exact: true, precision: digits2 };
  }
  const negative = a.isNegative() && isOddInteger(b);
  let value;
  if (whole3 && b.isNegative()) {
    const absB = -b.toNumber();
    const denomDigits = Math.abs(magnitude) + a.decimalPlaces() * absB;
    if (Number.isFinite(absB) && absB <= 1e3 && denomDigits <= 2e3) {
      value = divideRounded(ONE, powIntExact(absA, absB), digits2).value;
    } else {
      value = powApprox(absA, b, digits2);
    }
  } else {
    value = powApprox(absA, b, digits2);
  }
  if (negative) value = value.neg();
  if (Math.abs(value.e) > MAX_RESULT_DIGITS) {
    throw new ToolError(s6.resultTooLarge(MAX_RESULT_DIGITS), { detail: s6.resultTooLargeDetail });
  }
  return { kind: "value", value, exact: false, precision: digits2 };
}
function scientific(value, significant = 10) {
  if (value.isZero()) return "0";
  const rounded = value.toSignificantDigits(significant);
  const plain = rounded.toFixed();
  if (Math.abs(value.e) < 12 && plain.replace(/[-.]/g, "").length <= 16) return plain;
  const [mantissa = "0", exponent = "0"] = rounded.toExponential().split("e");
  return timesTenTo(mantissa, Number(exponent));
}
function describe(value) {
  const plain = value.toFixed();
  const [whole3 = "", fraction2 = ""] = plain.replace(/^-/, "").split(".");
  return {
    kind: "rows",
    rows: [
      { label: s6.significant, value: String(value.isZero() ? 1 : value.sd()) },
      { label: s6.digits, value: String(whole3.length) },
      { label: s6.decimals, value: String(fraction2.length) },
      { label: s6.eNotation, value: value.toExponential(), mono: true, copy: true }
    ]
  };
}
function calculate4(inputs) {
  const a = parseBig(inputs.a, s6.a);
  const b = inputs.operation === "sqrt" ? ZERO : parseBig(inputs.b, s6.b);
  const outcome = compute(inputs.operation, a, b, inputs.precision);
  if (outcome.kind === "divmod") {
    return {
      summary: {
        tone: "ok",
        text: s6.summaryDivmod(scientific(outcome.quotient), scientific(outcome.remainder))
      },
      sections: [
        { kind: "code", title: s6.quotient, text: outcome.quotient.toFixed(), wrap: true },
        { kind: "code", title: s6.remainder, text: outcome.remainder.toFixed(), wrap: true },
        { kind: "note", tone: "ok", text: s6.check }
      ]
    };
  }
  const { value, exact, precision } = outcome;
  const shortForm = scientific(value);
  return {
    summary: {
      tone: "ok",
      text: exact ? s6.summaryExact(shortForm) : s6.summaryRounded(shortForm, precision)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s6.scientific, value: shortForm },
          { label: s6.accuracy, value: exact ? s6.exact : s6.rounded(precision) }
        ]
      },
      { kind: "code", title: s6.resultValue, text: value.toFixed(), wrap: true },
      describe(value)
    ]
  };
}

// ../../../eaglekit/src/tools/calc/big-number-calculator/options.ts
var MAX_FIELD_LENGTH = 25e3;
var ROUNDED = /* @__PURE__ */ new Set(["divide", "power", "sqrt"]);
var fields4 = {
  a: field.text(s6.a, "123456789012345678901234567890.0123456789", {
    mono: true,
    multiline: true,
    help: s6.numberHelp,
    maxLength: MAX_FIELD_LENGTH
  }),
  operation: field.select(
    s6.operation,
    {
      add: s6.add,
      subtract: s6.subtract,
      multiply: s6.multiply,
      divide: s6.divide,
      divmod: s6.divmod,
      power: s6.power,
      sqrt: s6.sqrt
    },
    "multiply"
  ),
  b: field.text(s6.b, "98765432109876543210.98765", {
    mono: true,
    multiline: true,
    maxLength: MAX_FIELD_LENGTH,
    when: (values) => values.operation !== "sqrt"
  }),
  precision: field.number(s6.precision, 50, {
    min: 1,
    max: 300,
    step: 1,
    help: s6.precisionHelp,
    when: (values) => ROUNDED.has(String(values.operation))
  })
};

// ../../../eaglekit/src/tools/calc/bitwise-calculator/strings.ts
var s7 = defineStrings("calc/bitwise-calculator", {
  a: "Value a",
  b: "Value b",
  places: "Places (b)",
  valueHelp: "Decimal, or prefixed: 0x for hex, 0b for binary, 0o for octal. Negatives allowed.",
  placesHelp: "How many bit positions to move.",
  operation: "Operation",
  width: "Bit width",
  bits: (n) => `${n}-bit`,
  and: "AND (a & b)",
  or: "OR (a | b)",
  xor: "XOR (a ^ b)",
  nand: "NAND, not of AND",
  nor: "NOR, not of OR",
  xnor: "XNOR, not of XOR",
  not: "NOT (~a)",
  shl: "Shift left (a << b)",
  sar: "Arithmetic shift right (a >> b)",
  shr: "Logical shift right (a >>> b)",
  rol: "Rotate left",
  ror: "Rotate right",
  input: "Operands",
  result: "Result",
  enterValue: (name) => `${name} is empty.`,
  notAnInteger: (name, text) => `${name}: \u201C${text}\u201D is not a whole number this tool can read.`,
  notAnIntegerDetail: "Use decimal digits, or 0x with hex digits, 0b with binary digits, or 0o with octal digits. Spaces and underscores between digits are ignored.",
  outOfRange: (name, width, low, high) => `${name} does not fit in ${width} bits: use a value from ${low} to ${high}.`,
  outOfRangeDetail: "Negative values are stored in two\u2019s complement, so the range runs from the most negative signed value to the largest unsigned one.",
  badShift: (width) => `Shift by 0 to ${width} places.`,
  summary: (expression, result) => `${expression} = ${result}`,
  unsigned: "Unsigned decimal",
  signed: "Signed decimal",
  signedHint: "Read as two\u2019s complement",
  hex: "Hexadecimal",
  binary: "Binary",
  octal: "Octal",
  bitsSet: "Bits set",
  bitsSetValue: (count, width) => `${count} of ${width}`,
  working: "Bit by bit",
  allForms: "The result in every base"
});

// ../../../eaglekit/src/tools/calc/bitwise-calculator/logic.ts
var SEPARATORS = /[\s_]/g;
var PATTERNS = [
  [/^0x([0-9a-f]+)$/i, "0x"],
  [/^0b([01]+)$/i, "0b"],
  [/^0o([0-7]+)$/i, "0o"],
  [/^([0-9]+)$/, ""]
];
function parseWhole(text, name) {
  const trimmed = text.trim();
  if (!trimmed) throw new ToolError(s7.enterValue(name));
  let body = trimmed.replace(/^[−-]/, "-").replace(/^\+/, "");
  const negative = body.startsWith("-");
  if (negative) body = body.slice(1);
  if (/^[\s_]|[\s_]$|[\s_]{2}/.test(body)) {
    throw new ToolError(s7.notAnInteger(name, trimmed), { detail: s7.notAnIntegerDetail });
  }
  const compact = body.replace(SEPARATORS, "");
  for (const [pattern, prefix] of PATTERNS) {
    const match = pattern.exec(compact);
    if (match) {
      const magnitude = BigInt(`${prefix}${match[1] ?? ""}`);
      return negative ? -magnitude : magnitude;
    }
  }
  throw new ToolError(s7.notAnInteger(name, trimmed), { detail: s7.notAnIntegerDetail });
}
function toBits(value, width, name) {
  const low = -(1n << BigInt(width - 1));
  const high = (1n << BigInt(width)) - 1n;
  if (value < low || value > high) {
    throw new ToolError(s7.outOfRange(name, width, low.toString(), high.toString()), {
      detail: s7.outOfRangeDetail
    });
  }
  return BigInt.asUintN(width, value);
}
function apply(operation, a, b, width) {
  const w = BigInt(width);
  const mask = (1n << w) - 1n;
  switch (operation) {
    case "and":
      return a & b;
    case "or":
      return a | b;
    case "xor":
      return a ^ b;
    case "nand":
      return ~(a & b) & mask;
    case "nor":
      return ~(a | b) & mask;
    case "xnor":
      return ~(a ^ b) & mask;
    case "not":
      return ~a & mask;
    case "shl":
      return a << b & mask;
    case "shr":
      return a >> b;
    case "sar":
      return BigInt.asUintN(width, BigInt.asIntN(width, a) >> b);
    case "rol": {
      const k = b % w;
      return (a << k | a >> w - k) & mask;
    }
    case "ror": {
      const k = b % w;
      return (a >> k | a << w - k) & mask;
    }
  }
}
function binary(value, width) {
  const digits2 = value.toString(2).padStart(width, "0");
  return digits2.replace(/(.{4})(?=.)/g, "$1 ");
}
function hex(value, width) {
  return code`0x${value.toString(16).toUpperCase().padStart(width / 4, "0")}`;
}
function popcount(value) {
  let count = 0;
  for (const bit of value.toString(2)) if (bit === "1") count += 1;
  return count;
}
var SYMBOL = {
  and: "AND",
  or: "OR",
  xor: "XOR",
  nand: "NAND",
  nor: "NOR",
  xnor: "XNOR",
  not: "NOT",
  shl: "<<",
  sar: ">>",
  shr: ">>>",
  rol: "ROL",
  ror: "ROR"
};
var SHIFTS = /* @__PURE__ */ new Set(["shl", "sar", "shr", "rol", "ror"]);
var LABEL_WIDTH = 7;
function calculate5(inputs) {
  const width = Number(inputs.width);
  const operation = inputs.operation;
  const symbol = SYMBOL[operation];
  const a = toBits(parseWhole(inputs.a, s7.a), width, s7.a);
  let b = 0n;
  let expression;
  let working;
  if (operation === "not") {
    expression = code`NOT ${hex(a, width)}`;
    working = "";
  } else if (SHIFTS.has(operation)) {
    b = parseWhole(inputs.places, s7.places);
    if (b < 0n || b > BigInt(width)) throw new ToolError(s7.badShift(width));
    expression = code`${hex(a, width)} ${symbol} ${b.toString()}`;
    working = "";
  } else {
    b = toBits(parseWhole(inputs.b, s7.b), width, s7.b);
    expression = code`${hex(a, width)} ${symbol} ${hex(b, width)}`;
    working = code`${"b".padStart(LABEL_WIDTH)}  ${binary(b, width)}\n`;
  }
  const result = apply(operation, a, b, width);
  const label = SHIFTS.has(operation) ? code`${symbol} ${b.toString()}` : symbol;
  const lines = code`${"a".padStart(LABEL_WIDTH)}  ${binary(a, width)}\n` + working + code`${label.padStart(LABEL_WIDTH)}  ${binary(result, width)}`;
  const signed = BigInt.asIntN(width, result);
  return {
    summary: { tone: "ok", text: s7.summary(expression, hex(result, width)) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s7.hex, value: hex(result, width) },
          { label: s7.unsigned, value: result.toString() },
          { label: s7.signed, value: signed.toString(), hint: s7.signedHint }
        ]
      },
      { kind: "code", title: s7.working, text: lines },
      {
        kind: "rows",
        title: s7.allForms,
        rows: [
          {
            label: s7.binary,
            value: code`0b${result.toString(2).padStart(width, "0")}`,
            mono: true,
            copy: true
          },
          { label: s7.hex, value: hex(result, width), mono: true, copy: true },
          { label: s7.octal, value: code`0o${result.toString(8)}`, mono: true, copy: true },
          { label: s7.unsigned, value: result.toString(), mono: true, copy: true },
          { label: s7.signed, value: signed.toString(), mono: true, copy: true },
          { label: s7.bitsSet, value: s7.bitsSetValue(popcount(result), width) }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/bitwise-calculator/options.ts
var SHIFTS2 = /* @__PURE__ */ new Set(["shl", "sar", "shr", "rol", "ror"]);
var fields5 = {
  operation: field.select(
    s7.operation,
    {
      and: s7.and,
      or: s7.or,
      xor: s7.xor,
      nand: s7.nand,
      nor: s7.nor,
      xnor: s7.xnor,
      not: s7.not,
      shl: s7.shl,
      sar: s7.sar,
      shr: s7.shr,
      rol: s7.rol,
      ror: s7.ror
    },
    "and"
  ),
  width: field.segmented(
    s7.width,
    { "8": s7.bits(8), "16": s7.bits(16), "32": s7.bits(32), "64": s7.bits(64), "128": s7.bits(128) },
    "8"
  ),
  a: field.text(s7.a, "0b1100_1010", { mono: true, help: s7.valueHelp, maxLength: 200 }),
  b: field.text(s7.b, "0x0F", {
    mono: true,
    maxLength: 200,
    when: (values) => values.operation !== "not" && !SHIFTS2.has(String(values.operation))
  }),
  places: field.text(s7.places, "1", {
    mono: true,
    help: s7.placesHelp,
    maxLength: 10,
    when: (values) => SHIFTS2.has(String(values.operation))
  })
};

// ../../../eaglekit/src/tools/calc/body-fat-calculator/strings.ts
var s8 = defineStrings("calc/body-fat-calculator", {
  formTitle: "Your measurements",
  resultTitle: "Body fat estimate",
  sex: "Sex",
  male: "Male",
  female: "Female",
  units: "Units",
  metric: "Metric (cm, kg)",
  imperial: "Imperial (in, lb)",
  height: "Height",
  feet: "Height, feet",
  inches: "Height, inches",
  neck: "Neck",
  neckHelp: "Just below the larynx, tape sloping slightly down to the front.",
  waist: "Waist",
  waistHelp: "Men at the navel, women at the narrowest point; relaxed, after a normal breath out.",
  hip: "Hips",
  hipHelp: "Around the widest part of the buttocks.",
  weight: "Weight (optional)",
  weightHelp: "Adds fat mass and lean mass. Leave at 0 to skip.",
  cm: "cm",
  kg: "kg",
  ft: "ft",
  in: "in",
  lb: "lb",
  enterAll: "Enter every measurement.",
  heightRange: "Height must be between 120 and 230 cm (about 3 ft 11 in to 7 ft 6 in).",
  neckRange: "Neck must be between 20 and 70 cm (8 to 27.5 in).",
  waistRange: "Waist must be between 40 and 200 cm (16 to 79 in).",
  hipRange: "Hips must be between 50 and 200 cm (20 to 79 in).",
  weightRange: "Weight must be 0, to skip it, or between 25 and 300 kg (55 to 660 lb).",
  waistBelowNeck: "The waist must measure more than the neck for this formula.",
  outOfRange: (value) => `These measurements give ${value}% body fat, outside what the formula can estimate. Check each one.`,
  summary: (value, category) => `About ${value}% body fat: ${category}.`,
  bodyFat: "Body fat",
  category: "Category",
  fatMass: "Fat mass",
  leanMass: "Lean mass",
  percent: (value) => `${value}%`,
  mass: (value, unit) => `${value} ${unit}`,
  belowEssential: "Below essential fat",
  essential: "Essential fat",
  athletes: "Athletes",
  fitness: "Fitness",
  average: "Average",
  obese: "Obese",
  tableTitle: (sex) => `Categories for ${sex.toLowerCase()} adults (ACE)`,
  columnCategory: "Category",
  columnRange: "Body fat",
  you: (label) => `${label} (you)`,
  below: (value) => `below ${value}%`,
  between: (low, high) => `${low} to ${high}%`,
  atLeast: (value) => `${value}% or more`,
  disclaimer: "The tape method is an estimate. Compared with laboratory methods it is often a few percentage points off, more so for very lean, very muscular or older people. It is not a diagnosis; talk to a health professional about your own health."
});

// ../../../eaglekit/src/tools/calc/body-fat-calculator/logic.ts
var CM_PER_IN = 2.54;
var KG_PER_LB = 0.45359237;
function navyBodyFat({ sex, height, neck, waist, hip }) {
  if (sex === "female") {
    return 163.205 * Math.log10(waist + hip - neck) - 97.684 * Math.log10(height) - 78.387;
  }
  return 86.01 * Math.log10(waist - neck) - 70.041 * Math.log10(height) + 36.76;
}
var SLACK = 1;
function inRangeCm(cm, min, max, message) {
  if (cm < min - SLACK || cm > max + SLACK) throw new ToolError(message);
}
function measurements(inputs) {
  const imperial2 = inputs.units === "imperial";
  const female = inputs.sex === "female";
  const raw = imperial2 ? [
    inputs.heightFt * 12 + inputs.heightIn,
    inputs.neckIn,
    inputs.waistIn,
    female ? inputs.hipIn : 0,
    inputs.weightLb
  ] : [inputs.heightCm, inputs.neckCm, inputs.waistCm, female ? inputs.hipCm : 0, inputs.weightKg];
  if (raw.some((value) => !Number.isFinite(value))) throw new ToolError(s8.enterAll);
  if (imperial2 && inputs.heightIn < 0) throw new ToolError(s8.heightRange);
  const [height = 0, neck = 0, waist = 0, hip = 0, weight = 0] = raw;
  const toCm = (value) => imperial2 ? value * CM_PER_IN : value;
  inRangeCm(toCm(height), 120, 230, s8.heightRange);
  inRangeCm(toCm(neck), 20, 70, s8.neckRange);
  inRangeCm(toCm(waist), 40, 200, s8.waistRange);
  if (female) inRangeCm(toCm(hip), 50, 200, s8.hipRange);
  const kg = imperial2 ? weight * KG_PER_LB : weight;
  if (kg !== 0 && (kg < 25 - 0.1 || kg > 300 + 0.5)) throw new ToolError(s8.weightRange);
  const toIn = (value) => imperial2 ? value : value / CM_PER_IN;
  return {
    sex: inputs.sex,
    height: toIn(height),
    neck: toIn(neck),
    waist: toIn(waist),
    hip: toIn(hip),
    kg
  };
}
var BANDS = {
  male: [
    { label: s8.belowEssential, from: 0 },
    { label: s8.essential, from: 2 },
    { label: s8.athletes, from: 6 },
    { label: s8.fitness, from: 14 },
    { label: s8.average, from: 18 },
    { label: s8.obese, from: 25 }
  ],
  female: [
    { label: s8.belowEssential, from: 0 },
    { label: s8.essential, from: 10 },
    { label: s8.athletes, from: 14 },
    { label: s8.fitness, from: 21 },
    { label: s8.average, from: 25 },
    { label: s8.obese, from: 32 }
  ]
};
function bandIndex(sex, percent) {
  const rounded = Math.round(percent * 10) / 10;
  let index = 0;
  BANDS[sex].forEach((band, position) => {
    if (rounded >= band.from) index = position;
  });
  return index;
}
function calculate6(inputs) {
  const m = measurements(inputs);
  if (m.sex === "male" ? m.waist <= m.neck : m.waist + m.hip <= m.neck) {
    throw new ToolError(s8.waistBelowNeck);
  }
  const percent = navyBodyFat(m);
  if (!Number.isFinite(percent) || percent < 2 || percent > 70) {
    throw new ToolError(s8.outOfRange(Number.isFinite(percent) ? formatFixed(percent, 1) : "?"));
  }
  const bands = BANDS[m.sex];
  const index = bandIndex(m.sex, percent);
  const category = bands[index]?.label ?? "";
  const shown = formatFixed(percent, 1);
  const stats = [
    { label: s8.bodyFat, value: s8.percent(shown) },
    { label: s8.category, value: category }
  ];
  if (m.kg > 0) {
    const imperial2 = inputs.units === "imperial";
    const unit = imperial2 ? s8.lb : s8.kg;
    const show = (kg) => formatNumber(imperial2 ? kg / KG_PER_LB : kg, 1);
    const fat = m.kg * percent / 100;
    stats.push(
      { label: s8.fatMass, value: s8.mass(show(fat), unit) },
      { label: s8.leanMass, value: s8.mass(show(m.kg - fat), unit) }
    );
  }
  const rows = bands.slice(1).map((band, offset) => {
    const position = offset + 1;
    const next = bands[position + 1];
    const range = next ? s8.between(String(band.from), String(next.from - 1)) : s8.atLeast(String(band.from));
    return [position === index ? s8.you(band.label) : band.label, range];
  });
  const first = bands[1];
  if (first) {
    rows.unshift([
      index === 0 ? s8.you(s8.belowEssential) : s8.belowEssential,
      s8.below(String(first.from))
    ]);
  }
  return {
    summary: {
      tone: index === 0 || index === bands.length - 1 ? "warn" : "ok",
      text: s8.summary(shown, category)
    },
    sections: [
      { kind: "stats", stats },
      {
        kind: "table",
        title: s8.tableTitle(m.sex === "male" ? s8.male : s8.female),
        columns: [s8.columnCategory, s8.columnRange],
        rows
      },
      { kind: "note", tone: "info", text: s8.disclaimer }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/body-fat-calculator/options.ts
var metric = (values) => values.units === "metric";
var imperial = (values) => values.units === "imperial";
var fields6 = {
  sex: field.segmented(s8.sex, { male: s8.male, female: s8.female }, "male"),
  units: field.segmented(s8.units, { metric: s8.metric, imperial: s8.imperial }, "metric"),
  heightCm: field.number(s8.height, 175, { min: 120, max: 230, unit: s8.cm, when: metric }),
  heightFt: field.number(s8.feet, 5, { min: 3, max: 7, step: 1, unit: s8.ft, when: imperial }),
  heightIn: field.number(s8.inches, 9, { min: 0, max: 11.99, unit: s8.in, when: imperial }),
  neckCm: field.number(s8.neck, 37, {
    min: 20,
    max: 70,
    unit: s8.cm,
    help: s8.neckHelp,
    when: metric
  }),
  neckIn: field.number(s8.neck, 14.5, {
    min: 8,
    max: 27.5,
    unit: s8.in,
    help: s8.neckHelp,
    when: imperial
  }),
  waistCm: field.number(s8.waist, 85, {
    min: 40,
    max: 200,
    unit: s8.cm,
    help: s8.waistHelp,
    when: metric
  }),
  waistIn: field.number(s8.waist, 33.5, {
    min: 16,
    max: 79,
    unit: s8.in,
    help: s8.waistHelp,
    when: imperial
  }),
  hipCm: field.number(s8.hip, 98, {
    min: 50,
    max: 200,
    unit: s8.cm,
    help: s8.hipHelp,
    when: (values) => metric(values) && values.sex === "female"
  }),
  hipIn: field.number(s8.hip, 38.5, {
    min: 20,
    max: 79,
    unit: s8.in,
    help: s8.hipHelp,
    when: (values) => imperial(values) && values.sex === "female"
  }),
  weightKg: field.number(s8.weight, 75, {
    min: 0,
    max: 300,
    unit: s8.kg,
    help: s8.weightHelp,
    when: metric
  }),
  weightLb: field.number(s8.weight, 165, {
    min: 0,
    max: 660,
    unit: s8.lb,
    help: s8.weightHelp,
    when: imperial
  })
};

// ../../../eaglekit/src/tools/calc/date-difference-calculator/strings.ts
function joinParts2(parts) {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
var s9 = defineStrings("calc/date-difference-calculator", {
  dates: "Dates",
  difference: "Difference",
  startDate: "Start date",
  endDate: "End date",
  datePlaceholder: "YYYY-MM-DD",
  dateHelp: "Year first, for example 2026-03-14.",
  includeEnd: "Include the end date",
  includeEndHelp: "Counts the last day as well, as in \u201CMonday to Friday inclusive\u201D (5 days, not 4).",
  weekend: "Weekend for business days",
  satSun: "Saturday and Sunday",
  friSat: "Friday and Saturday",
  sunOnly: "Sunday only",
  noWeekend: "No weekend",
  startToday: "Start today",
  endToday: "End today",
  swap: "Swap dates",
  span: (years, months, days) => joinParts2(
    [
      years ? pluralize(years, "year") : "",
      months ? pluralize(months, "month") : "",
      days || !years && !months ? pluralize(days, "day") : ""
    ].filter(Boolean)
  ),
  summary: (span, days) => `${span}, ${days} in all.`,
  summaryBackwards: (span, days) => `${span}, ${days} in all. The end date is before the start date.`,
  summaryDays: (days) => `${days}.`,
  summaryDaysBackwards: (days) => `${days}. The end date is before the start date.`,
  days: (count) => pluralize(count, "day"),
  totalDays: "Total days",
  yearsMonthsDays: "Years, months and days",
  weeksAndDays: "Weeks and days",
  weeksDays: (weeks, days) => days ? `${pluralize(weeks, "week")} and ${pluralize(days, "day")}` : pluralize(weeks, "week"),
  businessDays: "Business days",
  businessDaysHint: "Weekdays only; public holidays are not taken off.",
  otherUnits: "In other units",
  totalMonths: "Whole months",
  totalWeeks: "Weeks",
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
  clockNote: "Hours, minutes and seconds count every day as 24 hours, so a daylight saving change is not included.",
  theDates: "The dates",
  from: "From",
  to: "To",
  lastCounted: "Last day counted"
});

// ../../../eaglekit/src/tools/calc/date-difference-calculator/logic.ts
function dateDifference(inputs) {
  const start = parseDate(inputs.start);
  const end = parseDate(inputs.end);
  const backwards = toDayNumber(end) < toDayNumber(start);
  const [earlier, later] = backwards ? [end, start] : [start, end];
  const stop = inputs.includeEnd ? addDays(later, 1) : later;
  const span = diffCalendar(earlier, stop);
  const business = countWorkdays(
    toDayNumber(earlier),
    toDayNumber(stop) - 1,
    weekendDays(inputs.weekend)
  );
  return {
    sign: backwards ? -1 : 1,
    years: span.years,
    months: span.months,
    days: span.days,
    totalMonths: span.totalMonths,
    totalDays: span.totalDays,
    businessDays: business.workdays,
    earlier,
    later
  };
}
var whole2 = (value) => formatNumber(value, 0);
function calculate7(inputs, locale) {
  const result = dateDifference(inputs);
  const span = s9.span(result.years, result.months, result.days);
  const days = s9.days(result.totalDays);
  const weeks = Math.floor(result.totalDays / 7);
  return {
    summary: {
      tone: "info",
      text: result.totalMonths === 0 ? result.sign < 0 ? s9.summaryDaysBackwards(days) : s9.summaryDays(days) : result.sign < 0 ? s9.summaryBackwards(span, days) : s9.summary(span, days)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s9.totalDays, value: whole2(result.totalDays) },
          { label: s9.yearsMonthsDays, value: span },
          { label: s9.weeksAndDays, value: s9.weeksDays(weeks, result.totalDays % 7) },
          { label: s9.businessDays, value: whole2(result.businessDays), hint: s9.businessDaysHint }
        ]
      },
      {
        kind: "rows",
        title: s9.otherUnits,
        rows: [
          { label: s9.totalMonths, value: whole2(result.totalMonths), mono: true, copy: true },
          {
            label: s9.totalWeeks,
            value: formatNumber(result.totalDays / 7, 2),
            mono: true,
            copy: true
          },
          { label: s9.hours, value: whole2(result.totalDays * 24), mono: true, copy: true },
          { label: s9.minutes, value: whole2(result.totalDays * 1440), mono: true, copy: true },
          { label: s9.seconds, value: whole2(result.totalDays * 86400), mono: true, copy: true }
        ]
      },
      { kind: "note", tone: "neutral", text: s9.clockNote },
      {
        kind: "rows",
        title: s9.theDates,
        rows: [
          {
            label: s9.from,
            value: longDate(result.earlier, locale),
            hint: formatDate(result.earlier)
          },
          {
            label: inputs.includeEnd ? s9.lastCounted : s9.to,
            value: longDate(result.later, locale),
            hint: formatDate(result.later)
          }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/date-difference-calculator/options.ts
var fields7 = {
  start: field.text(s9.startDate, "2026-01-01", {
    mono: true,
    placeholder: s9.datePlaceholder,
    help: s9.dateHelp,
    maxLength: 32
  }),
  end: field.text(s9.endDate, "2026-12-31", {
    mono: true,
    placeholder: s9.datePlaceholder,
    maxLength: 32
  }),
  includeEnd: field.toggle(s9.includeEnd, false, { help: s9.includeEndHelp }),
  weekend: field.select(
    s9.weekend,
    { "sat-sun": s9.satSun, "fri-sat": s9.friSat, sun: s9.sunOnly, none: s9.noWeekend },
    "sat-sun"
  )
};

// ../../../eaglekit/src/tools/calc/date-format-converter/strings.ts
var s10 = defineStrings("calc/date-format-converter", {
  input: "Date and time",
  formats: "Formats",
  value: "Date, time or timestamp",
  valuePlaceholder: "2026-03-14T09:30:00Z",
  valueHelp: "A date and time written year first, a Unix timestamp in seconds or milliseconds, or \u201Cnow\u201D.",
  readAs: "Read a time with no zone as",
  showIn: "Show the result in",
  local: "My time zone",
  utc: "UTC",
  locale: "Language and region",
  browserLocale: "My browser\u2019s setting",
  now: "Now",
  numberTooLong: "That number is too long for a Unix timestamp in seconds or milliseconds.",
  numberTooLongHint: "Seconds have up to 11 digits, milliseconds 12 to 14.",
  outOfRange: "Use a moment between the years 1 and 9999.",
  readAsSeconds: "Read as a Unix timestamp in seconds.",
  readAsMilliseconds: "Read as a Unix timestamp in milliseconds.",
  readWithZone: "Read as a date and time with its own zone.",
  readInLocal: (zone) => `Read in your time zone (${zone}), as it names no zone.`,
  readInUtc: "Read as UTC, as it names no zone.",
  readNow: "The current moment.",
  zoneTitle: (zone) => `Shown in ${zone}`,
  standards: "Standard formats",
  iso: "ISO 8601",
  isoUtc: "ISO 8601 in UTC",
  isoBasic: "ISO 8601, basic",
  rfc3339: "RFC 3339",
  rfc2822: "RFC 2822 (email)",
  http: "HTTP date",
  unixSeconds: "Unix seconds",
  unixMs: "Unix milliseconds",
  weekDate: "ISO week date",
  ordinal: "ISO ordinal date",
  spreadsheet: "Spreadsheet serial number",
  spreadsheetHint: "Days since 30 December 1899, as LibreOffice and Google Sheets count them. Excel agrees from 1 March 1900 on.",
  localeFormats: "Written out",
  full: "Full",
  long: "Long",
  medium: "Medium",
  short: "Short",
  noIntl: "This browser cannot write dates in other languages.",
  enUS: "English (United States)",
  enGB: "English (United Kingdom)",
  deDE: "German (Germany)",
  frFR: "French (France)",
  esES: "Spanish (Spain)",
  itIT: "Italian (Italy)",
  ptBR: "Portuguese (Brazil)",
  nlNL: "Dutch (Netherlands)",
  svSE: "Swedish (Sweden)",
  plPL: "Polish (Poland)",
  ruRU: "Russian (Russia)",
  trTR: "Turkish (Turkey)",
  arEG: "Arabic (Egypt)",
  hiIN: "Hindi (India)",
  jaJP: "Japanese (Japan)",
  zhCN: "Chinese (China)",
  koKR: "Korean (South Korea)"
});

// ../../../eaglekit/src/tools/calc/date-format-converter/logic.ts
function browserEnvironment() {
  return {
    nowMs: Date.now(),
    offsetAt: (ms) => -new Date(ms).getTimezoneOffset(),
    zoneName: Intl.DateTimeFormat().resolvedOptions().timeZone,
    clock: deviceClock
  };
}
var DAY_MS2 = 864e5;
function readInstant(input, readAs, env) {
  const text = input.trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(text)) {
    const digits2 = text.replace(/^[+-]/, "").split(".")[0]?.length ?? 0;
    if (digits2 > 14) throw new ToolError(s10.numberTooLong, { detail: s10.numberTooLongHint });
    const value = Number(text);
    return digits2 <= 11 ? { ms: Math.round(value * 1e3), source: "seconds" } : { ms: Math.round(value), source: "milliseconds" };
  }
  if (/^now$/i.test(text)) return { ms: env.nowMs, source: "now" };
  const parsed = parseDateTime(text, readAs, env.nowMs, env.clock);
  return { ms: parsed.ms, source: parsed.zoneSource === "written" ? "written" : readAs };
}
var pad2 = (value, length = 2) => String(Math.trunc(Math.abs(value))).padStart(length, "0");
function offsetText(minutesEast, colon) {
  const sign2 = minutesEast < 0 ? "-" : "+";
  return `${sign2}${pad2(minutesEast / 60)}${colon ? ":" : ""}${pad2(minutesEast % 60)}`;
}
function wall(ms, minutesEast) {
  const date = new Date(ms + minutesEast * 6e4);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
    millisecond: date.getUTCMilliseconds(),
    weekday: date.getUTCDay()
  };
}
var DAY_NAMES = code`Sun Mon Tue Wed Thu Fri Sat`.split(" ");
var MONTH_NAMES = code`Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`.split(" ");
function machineFormats(ms, minutesEast) {
  const w = wall(ms, minutesEast);
  const u = wall(ms, 0);
  if (w.year < 1 || w.year > 9999 || u.year < 1 || u.year > 9999) {
    throw new ToolError(s10.outOfRange);
  }
  const date = `${pad2(w.year, 4)}-${pad2(w.month)}-${pad2(w.day)}`;
  const time = `${pad2(w.hour)}:${pad2(w.minute)}:${pad2(w.second)}`;
  const fraction2 = w.millisecond ? `.${pad2(w.millisecond, 3)}` : "";
  const zone = minutesEast === 0 ? "Z" : offsetText(minutesEast, true);
  const utcTime = `${pad2(u.hour)}:${pad2(u.minute)}:${pad2(u.second)}`;
  const calendar = { year: w.year, month: w.month, day: w.day };
  const serial = (ms + minutesEast * 6e4) / DAY_MS2 + 25569;
  return {
    iso: `${date}T${time}${fraction2}${zone}`,
    isoUtc: `${pad2(u.year, 4)}-${pad2(u.month)}-${pad2(u.day)}T${utcTime}.${pad2(u.millisecond, 3)}Z`,
    isoBasic: code`${date.replaceAll("-", "")}T${time.replaceAll(":", "")}${minutesEast === 0 ? "Z" : offsetText(minutesEast, false)}`,
    rfc3339: `${date}T${time}${fraction2}${zone}`,
    rfc2822: code`${DAY_NAMES[w.weekday]}, ${w.day} ${MONTH_NAMES[w.month - 1]} ${pad2(w.year, 4)} ${time} ${offsetText(minutesEast, false)}`,
    http: code`${DAY_NAMES[u.weekday]}, ${pad2(u.day)} ${MONTH_NAMES[u.month - 1]} ${pad2(u.year, 4)} ${utcTime} GMT`,
    unixSeconds: String(Math.floor(ms / 1e3)),
    unixMs: String(ms),
    weekDate: formatIsoWeek(calendar),
    ordinal: formatOrdinalDate(calendar),
    spreadsheet: String(Math.round(serial * 1e8) / 1e8)
  };
}
var SOURCE_TEXT = {
  seconds: s10.readAsSeconds,
  milliseconds: s10.readAsMilliseconds,
  written: s10.readWithZone,
  utc: s10.readInUtc,
  now: s10.readNow
};
function calculate8(inputs, env = browserEnvironment()) {
  const { ms, source } = readInstant(inputs.value, inputs.readAs, env);
  if (!Number.isFinite(ms)) throw new ToolError(s10.outOfRange);
  const showUtc = inputs.showIn === "utc";
  const offset = showUtc ? 0 : env.offsetAt(ms);
  const f = machineFormats(ms, offset);
  const zoneName = showUtc ? s10.utc : env.zoneName ?? s10.local;
  if (typeof Intl.DateTimeFormat !== "function") throw new ToolError(s10.noIntl);
  const locale = inputs.locale === "browser" ? void 0 : inputs.locale;
  const styles = [
    ["full", s10.full],
    ["long", s10.long],
    ["medium", s10.medium],
    ["short", s10.short]
  ];
  return {
    summary: {
      tone: "info",
      text: source === "local" ? s10.readInLocal(env.zoneName ?? s10.local) : SOURCE_TEXT[source]
    },
    sections: [
      {
        kind: "rows",
        title: s10.zoneTitle(zoneName),
        rows: [
          { label: s10.iso, value: f.iso, mono: true, copy: true },
          { label: s10.rfc3339, value: f.rfc3339, mono: true, copy: true },
          { label: s10.rfc2822, value: f.rfc2822, mono: true, copy: true },
          { label: s10.isoBasic, value: f.isoBasic, mono: true, copy: true },
          { label: s10.weekDate, value: f.weekDate, mono: true, copy: true },
          { label: s10.ordinal, value: f.ordinal, mono: true, copy: true },
          {
            label: s10.spreadsheet,
            value: f.spreadsheet,
            mono: true,
            copy: true,
            hint: s10.spreadsheetHint
          }
        ]
      },
      {
        kind: "rows",
        title: s10.localeFormats,
        rows: styles.map(([style, label]) => ({
          label,
          value: new Intl.DateTimeFormat(locale, {
            dateStyle: style,
            timeStyle: style === "full" ? "long" : style,
            timeZone: showUtc ? "UTC" : void 0
          }).format(ms),
          copy: true
        }))
      },
      {
        kind: "rows",
        title: s10.standards,
        rows: [
          { label: s10.unixSeconds, value: f.unixSeconds, mono: true, copy: true },
          { label: s10.unixMs, value: f.unixMs, mono: true, copy: true },
          { label: s10.isoUtc, value: f.isoUtc, mono: true, copy: true },
          { label: s10.http, value: f.http, mono: true, copy: true }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/date-format-converter/options.ts
var fields8 = {
  value: field.text(s10.value, "2026-03-14T09:30:00Z", {
    mono: true,
    placeholder: s10.valuePlaceholder,
    help: s10.valueHelp,
    maxLength: 64
  }),
  readAs: field.segmented(s10.readAs, { local: s10.local, utc: s10.utc }, "local"),
  showIn: field.segmented(s10.showIn, { local: s10.local, utc: s10.utc }, "local"),
  locale: field.select(
    s10.locale,
    {
      browser: s10.browserLocale,
      "en-US": s10.enUS,
      "en-GB": s10.enGB,
      "de-DE": s10.deDE,
      "fr-FR": s10.frFR,
      "es-ES": s10.esES,
      "it-IT": s10.itIT,
      "pt-BR": s10.ptBR,
      "nl-NL": s10.nlNL,
      "sv-SE": s10.svSE,
      "pl-PL": s10.plPL,
      "ru-RU": s10.ruRU,
      "tr-TR": s10.trTR,
      "ar-EG": s10.arEG,
      "hi-IN": s10.hiIN,
      "ja-JP": s10.jaJP,
      "zh-CN": s10.zhCN,
      "ko-KR": s10.koKR
    },
    "browser"
  )
};

// ../../../eaglekit/src/tools/calc/day-of-week-finder/strings.ts
var ORDINALS = ["first", "second", "third", "fourth", "fifth"];
var s11 = defineStrings("calc/day-of-week-finder", {
  date: "Date",
  dateHelp: "Year first, for example 2026-03-14 or 1969/7/20. Any year from 1 to 9999.",
  weekStart: "Weeks start on",
  monday: "Monday",
  sunday: "Sunday",
  saturday: "Saturday",
  input: "Date",
  result: "Day of the week",
  today: "Today",
  summary: (date, weekday) => `${date} is a ${weekday}.`,
  weekday: "Weekday",
  occurrence: "In its month",
  occurrenceValue: (n, weekday, month) => `The ${ORDINALS[n - 1] ?? String(n)} ${weekday} of ${month}`,
  lastOne: (weekday, month) => `It is also the last ${weekday} of ${month}.`,
  isoWeekday: "ISO weekday number",
  isoWeekdayHint: "Monday is 1, Sunday is 7",
  details: "About this date",
  longForm: "In full",
  dayOfYear: "Day of the year",
  dayOfYearValue: (day, total) => `${day} of ${total}`,
  isoWeek: "ISO week",
  monthLength: "Days in this month",
  monthLengthValue: (count) => pluralize(count, "day"),
  leapYear: "Leap year",
  yes: "Yes",
  no: "No",
  calendarTitle: (month, year) => `${month} ${year}`,
  weekColumn: "Week",
  marked: (day) => `[${day}]`,
  markedNote: "The date you entered is shown in square brackets.",
  laterYears: "The same date in later years",
  laterLeapYears: "29 February in later leap years",
  yearColumn: "Year",
  weekdayColumn: "Weekday"
});

// ../../../eaglekit/src/tools/calc/day-of-week-finder/logic.ts
var WEEK_START = {
  monday: 1,
  sunday: 7,
  saturday: 6
};
var LATER_YEARS = 6;
function occurrence(date) {
  return {
    n: Math.floor((date.day - 1) / 7) + 1,
    last: date.day + 7 > daysInMonth(date.year, date.month)
  };
}
function laterYears(date, count = LATER_YEARS) {
  const leapDay = date.month === 2 && date.day === 29;
  const years = [];
  for (let year = date.year + 1; year <= MAX_YEAR && years.length < count; year += 1) {
    if (leapDay && !isLeapYear(year)) continue;
    years.push({ year, month: date.month, day: date.day });
  }
  return years;
}
function calculate9(inputs, locale) {
  const date = parseDate(inputs.date);
  const weekStart = WEEK_START[inputs.weekStart];
  const weekday = weekdayName(date, locale);
  const month = monthName(date.month, locale);
  const place = occurrence(date);
  const yearDays = isLeapYear(date.year) ? 366 : 365;
  const grid = monthGrid(date.year, date.month, weekStart).map((row) => [
    String(row.isoWeek),
    ...row.days.map((day) => day === null ? "" : day === date.day ? s11.marked(day) : String(day))
  ]);
  const leapDay = date.month === 2 && date.day === 29;
  const later = laterYears(date).map((each) => [String(each.year), weekdayName(each, locale)]);
  const laterSection = later.length === 0 ? [] : [
    {
      kind: "table",
      title: leapDay ? s11.laterLeapYears : s11.laterYears,
      columns: [s11.yearColumn, s11.weekdayColumn],
      rows: later
    }
  ];
  return {
    summary: { tone: "info", text: s11.summary(formatDate(date), weekday) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s11.weekday, value: weekday },
          {
            label: s11.occurrence,
            value: s11.occurrenceValue(place.n, weekday, month),
            hint: place.last ? s11.lastOne(weekday, month) : void 0
          },
          { label: s11.isoWeekday, value: String(isoWeekday(date)), hint: s11.isoWeekdayHint }
        ]
      },
      {
        kind: "rows",
        title: s11.details,
        rows: [
          { label: s11.longForm, value: longDate(date, locale) },
          { label: s11.dayOfYear, value: s11.dayOfYearValue(dayOfYear(date), yearDays) },
          { label: s11.isoWeek, value: formatIsoWeek(date, false), mono: true },
          {
            label: s11.monthLength,
            value: s11.monthLengthValue(daysInMonth(date.year, date.month))
          },
          { label: s11.leapYear, value: isLeapYear(date.year) ? s11.yes : s11.no }
        ]
      },
      {
        kind: "table",
        title: s11.calendarTitle(month, date.year),
        columns: [s11.weekColumn, ...weekdayNames(weekStart, locale)],
        rows: grid,
        numeric: [0, 1, 2, 3, 4, 5, 6, 7]
      },
      { kind: "note", tone: "neutral", text: s11.markedNote },
      ...laterSection
    ]
  };
}

// ../../../eaglekit/src/tools/calc/day-of-week-finder/options.ts
var fields9 = {
  date: field.text(s11.date, "1969-07-20", {
    mono: true,
    placeholder: "2026-03-14",
    help: s11.dateHelp,
    maxLength: 32
  }),
  weekStart: field.segmented(
    s11.weekStart,
    { monday: s11.monday, sunday: s11.sunday, saturday: s11.saturday },
    "monday"
  )
};

// ../../../eaglekit/src/tools/calc/dpi-print-size-calculator/strings.ts
var s12 = defineStrings("calc/dpi-print-size-calculator", {
  formTitle: "Image and print",
  resultTitle: "Result",
  mode: "Work out",
  modeSize: "Print size",
  modePixels: "Pixels needed",
  modeDpi: "Resolution",
  pixelWidth: "Image width",
  pixelHeight: "Image height",
  pixelsUnit: "px",
  dpi: "Resolution",
  dpiUnit: "DPI",
  dpiHelp: "300 is the usual figure for sharp prints viewed up close.",
  printWidth: "Print width",
  printHeight: "Print height",
  printUnit: "Print size in",
  inches: "Inches",
  centimetres: "Centimetres",
  fromImage: "Or take the pixel size from an image",
  dropHint: "Only its width and height are read. It stays on this device.",
  loadedImage: (name, width, height) => `Using ${name}: ${width} \xD7 ${height} pixels.`,
  enterPixels: "Enter the image width and height in pixels, greater than zero.",
  wholePixels: "Pixel counts are whole numbers.",
  tooManyPixels: (max) => `Each side can be at most ${max} pixels.`,
  enterDpi: (max) => `Enter a resolution between 1 and ${max} DPI.`,
  enterPrint: "Enter a print width and height greater than zero.",
  printRange: (min, max) => `Each print side must be between ${min} and ${max} inches.`,
  printSize: "Print size",
  inchesSize: (width, height) => `${width} \xD7 ${height} in`,
  cmSize: (width, height) => `${width} \xD7 ${height} cm`,
  pixelsNeeded: "Pixels needed",
  pixelsSize: (width, height) => `${width} \xD7 ${height} px`,
  megapixels: (value) => `${value} megapixels`,
  effectiveDpi: "Resolution in print",
  dpiValue: (value) => `${value} DPI`,
  perSide: (across, down) => `${across} DPI across, ${down} DPI down`,
  eachDirection: "Each direction",
  limitedBy: "The lower figure decides how sharp the print is.",
  proportionsDiffer: "The print and the image have different proportions, so the image will be cropped or will leave a border.",
  rotateBetter: (dpi) => `Turning the print the other way round would give ${dpi} DPI, because it matches the image\u2019s orientation.`,
  quality: "Quality",
  verdictSharp: "Sharp, even up close",
  verdictGood: "Good at arm\u2019s length",
  verdictFair: "Fine from a step back",
  verdictSoft: "Soft up close; suits posters seen from afar",
  commonSizes: "Common print sizes",
  commonSizesNote: "Each size is turned to match the image and the whole image fits inside it, so one side may have a border.",
  sizeColumn: "Size",
  dpiColumn: "DPI",
  verdictColumn: "Quality",
  inchPaper: (width, height) => `${width} \xD7 ${height} in`,
  isoPaper: (name, width, height) => `${name} (${width} \xD7 ${height} mm)`
});

// ../../../eaglekit/src/tools/calc/dpi-print-size-calculator/logic.ts
var MAX_SIDE = 1e6;
var MAX_DPI = 1e4;
var MIN_PRINT_INCHES = 0.01;
var MAX_PRINT_INCHES = 1e4;
var PROPORTION_TOLERANCE = 0.01;
var INCH_SIZES = [
  [4, 6],
  [5, 7],
  [8, 10],
  [8.5, 11],
  [11, 14],
  [12, 18],
  [16, 20],
  [20, 30],
  [24, 36]
];
var ISO_SIZES = [
  ["A6", 105, 148],
  ["A5", 148, 210],
  ["A4", 210, 297],
  ["A3", 297, 420],
  ["A2", 420, 594],
  ["A1", 594, 841]
];
function verdict(dpi) {
  if (dpi >= 300) return s12.verdictSharp;
  if (dpi >= 200) return s12.verdictGood;
  if (dpi >= 150) return s12.verdictFair;
  return s12.verdictSoft;
}
function readPixels(inputs) {
  const { pixelWidth: width, pixelHeight: height } = inputs;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new ToolError(s12.enterPixels);
  }
  if (!Number.isInteger(width) || !Number.isInteger(height)) throw new ToolError(s12.wholePixels);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    throw new ToolError(s12.tooManyPixels(formatNumber(MAX_SIDE)));
  }
  return { width, height };
}
function readDpi(inputs) {
  if (!Number.isFinite(inputs.dpi) || inputs.dpi < 1 || inputs.dpi > MAX_DPI) {
    throw new ToolError(s12.enterDpi(formatNumber(MAX_DPI)));
  }
  return inputs.dpi;
}
function readPrint(inputs) {
  const { printWidth: width, printHeight: height } = inputs;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new ToolError(s12.enterPrint);
  }
  const factor = inputs.unit === "cm" ? 1 / CM_PER_INCH : 1;
  const print = { width: width * factor, height: height * factor };
  for (const side of [print.width, print.height]) {
    if (side < MIN_PRINT_INCHES || side > MAX_PRINT_INCHES) {
      throw new ToolError(
        s12.printRange(formatNumber(MIN_PRINT_INCHES, 2), formatNumber(MAX_PRINT_INCHES))
      );
    }
  }
  return print;
}
function printSize(pixels, dpi) {
  return { width: printInches(pixels.width, dpi), height: printInches(pixels.height, dpi) };
}
function pixelsNeeded(print, dpi) {
  return { width: pixelsForPrint(print.width, dpi), height: pixelsForPrint(print.height, dpi) };
}
function printResolution(pixels, print) {
  const across = effectiveDpi(pixels.width, print.width);
  const down = effectiveDpi(pixels.height, print.height);
  const dpi = Math.min(across, down);
  const turned = Math.min(
    effectiveDpi(pixels.width, print.height),
    effectiveDpi(pixels.height, print.width)
  );
  const proportions = pixels.width / pixels.height / (print.width / print.height);
  return {
    across,
    down,
    dpi,
    mismatched: Math.abs(proportions - 1) > PROPORTION_TOLERANCE,
    rotated: turned > dpi * (1 + 1e-9) ? turned : null
  };
}
function fitDpi(pixels, paper) {
  const long = Math.max(pixels.width, pixels.height);
  const short = Math.min(pixels.width, pixels.height);
  const paperLong = Math.max(paper.width, paper.height);
  const paperShort = Math.min(paper.width, paper.height);
  return Math.min(long / paperLong, short / paperShort);
}
function commonSizes(pixels) {
  const inch = INCH_SIZES.map(([width, height]) => ({
    label: s12.inchPaper(formatNumber(width, 1), formatNumber(height, 1)),
    dpi: fitDpi(pixels, { width, height })
  }));
  const iso = ISO_SIZES.map(([name, width, height]) => ({
    label: s12.isoPaper(name, String(width), String(height)),
    dpi: fitDpi(pixels, { width: width / 25.4, height: height / 25.4 })
  }));
  return [...inch, ...iso];
}
function sizesTable(pixels) {
  return [
    {
      kind: "table",
      title: s12.commonSizes,
      columns: [s12.sizeColumn, s12.dpiColumn, s12.verdictColumn],
      rows: commonSizes(pixels).map((row) => [
        row.label,
        formatNumber(row.dpi, 0),
        verdict(row.dpi)
      ]),
      numeric: [1]
    },
    { kind: "note", tone: "info", text: s12.commonSizesNote }
  ];
}
var inchText = (size2) => s12.inchesSize(formatNumber(size2.width, 2), formatNumber(size2.height, 2));
var cmText = (size2) => s12.cmSize(formatNumber(size2.width * CM_PER_INCH, 2), formatNumber(size2.height * CM_PER_INCH, 2));
function calculate10(inputs) {
  switch (inputs.mode) {
    case "size": {
      const pixels = readPixels(inputs);
      const dpi = readDpi(inputs);
      const size2 = printSize(pixels, dpi);
      return {
        sections: [
          {
            kind: "stats",
            stats: [
              { label: s12.printSize, value: inchText(size2), hint: cmText(size2) },
              { label: s12.quality, value: verdict(dpi) }
            ]
          },
          ...sizesTable(pixels)
        ]
      };
    }
    case "pixels": {
      const dpi = readDpi(inputs);
      const print = readPrint(inputs);
      const needed = pixelsNeeded(print, dpi);
      return {
        sections: [
          {
            kind: "stats",
            stats: [
              {
                label: s12.pixelsNeeded,
                value: s12.pixelsSize(formatNumber(needed.width, 0), formatNumber(needed.height, 0)),
                hint: s12.megapixels(formatNumber(needed.width * needed.height / 1e6, 1))
              },
              { label: s12.printSize, value: inchText(print), hint: cmText(print) }
            ]
          }
        ]
      };
    }
    case "dpi": {
      const pixels = readPixels(inputs);
      const print = readPrint(inputs);
      const result = printResolution(pixels, print);
      const notes = [];
      if (result.mismatched) notes.push({ kind: "note", tone: "warn", text: s12.proportionsDiffer });
      if (result.rotated !== null) {
        notes.push({
          kind: "note",
          tone: "info",
          text: s12.rotateBetter(formatNumber(result.rotated, 0))
        });
      }
      return {
        sections: [
          {
            kind: "stats",
            stats: [
              {
                label: s12.effectiveDpi,
                value: s12.dpiValue(formatNumber(result.dpi, 0)),
                hint: s12.limitedBy
              },
              { label: s12.quality, value: verdict(result.dpi) },
              {
                label: s12.eachDirection,
                value: s12.perSide(formatNumber(result.across, 0), formatNumber(result.down, 0))
              }
            ]
          },
          ...notes,
          ...sizesTable(pixels)
        ]
      };
    }
  }
}

// ../../../eaglekit/src/tools/calc/dpi-print-size-calculator/options.ts
var fields10 = {
  mode: field.segmented(s12.mode, { size: s12.modeSize, pixels: s12.modePixels, dpi: s12.modeDpi }, "size"),
  pixelWidth: field.number(s12.pixelWidth, 4e3, {
    min: 0,
    step: 1,
    unit: s12.pixelsUnit,
    when: (values) => values.mode !== "pixels"
  }),
  pixelHeight: field.number(s12.pixelHeight, 3e3, {
    min: 0,
    step: 1,
    unit: s12.pixelsUnit,
    when: (values) => values.mode !== "pixels"
  }),
  dpi: field.number(s12.dpi, 300, {
    min: 1,
    step: 1,
    unit: s12.dpiUnit,
    help: s12.dpiHelp,
    when: (values) => values.mode !== "dpi"
  }),
  printWidth: field.number(s12.printWidth, 8, {
    min: 0,
    step: 0.1,
    when: (values) => values.mode !== "size"
  }),
  printHeight: field.number(s12.printHeight, 10, {
    min: 0,
    step: 0.1,
    when: (values) => values.mode !== "size"
  }),
  unit: field.segmented(s12.printUnit, { in: s12.inches, cm: s12.centimetres }, "in", {
    when: (values) => values.mode !== "size"
  })
};

// ../../../eaglekit/src/tools/calc/due-date-calculator/strings.ts
var s13 = defineStrings("calc/due-date-calculator", {
  formTitle: "Your dates",
  resultTitle: "Estimated due date",
  method: "Count from",
  methodLmp: "First day of last period",
  methodConception: "Conception date",
  methodIvf3: "IVF transfer, day-3 embryo",
  methodIvf5: "IVF transfer, day-5 embryo",
  date: "Date",
  datePlaceholder: "YYYY-MM-DD",
  dateHelp: "Year first, for example 2026-05-20.",
  cycleLength: "Usual cycle length",
  cycleHelp: "From the first day of one period to the first day of the next. 28 is typical.",
  daysUnit: "days",
  asOf: "Progress on",
  asOfPlaceholder: "Today",
  asOfHelp: "Leave empty for today, or enter another date to see how far along on that day.",
  today: "Today",
  cycleRange: "Cycle length must be from 20 to 45 days.",
  yearRange: "Use a date from the year 1900 to 2200.",
  summary: (date) => `Estimated due date: ${date}.`,
  dueDate: "Due date",
  progress: "How far along",
  progressValue: (weeks, days) => `${weeks} ${weeks === 1 ? "week" : "weeks"}, ${days} ${days === 1 ? "day" : "days"}`,
  progressHint: (date) => `On ${date}`,
  trimester: "Trimester",
  trimester1: "First",
  trimester2: "Second",
  trimester3: "Third",
  toGo: "Until the due date",
  daysToGo: (days) => days === 1 ? "1 day" : `${days} days`,
  daysPast: (days) => days === 1 ? "1 day past" : `${days} days past`,
  dueToday: "Due today",
  datesTitle: "Key dates",
  startDate: "Pregnancy counted from",
  startHint: "Week 0, day 0: the first day of the last period, or its equivalent",
  conceptionDate: "Conception, estimated",
  milestonesTitle: "Milestones",
  columnMilestone: "Milestone",
  columnWeek: "Week",
  columnDate: "Date",
  weekValue: (weeks, days) => `${weeks}w ${days}d`,
  mConception: "Conception, estimated",
  mSecond: "Second trimester begins",
  mThird: "Third trimester begins",
  mEarlyTerm: "Early term begins",
  mFullTerm: "Full term begins",
  mDue: "Due date",
  mLateTerm: "Late term begins",
  mPostTerm: "Post-term begins",
  notStarted: "That date is still ahead, so there is no progress to show yet. The due date and milestones are what they would be.",
  longPast: "More than 44 weeks have passed since that date, so progress is not shown. Check the date if you meant a current pregnancy.",
  disclaimer: "This is an estimate from dates alone. Cycles vary, and a dating ultrasound is usually more accurate. Few babies arrive on the due date itself. Always follow the advice of your midwife or doctor."
});

// ../../../eaglekit/src/tools/calc/due-date-calculator/logic.ts
var TERM_DAYS = 280;
var MAX_PROGRESS_DAYS = 44 * 7;
function offsetToStart(inputs) {
  switch (inputs.method) {
    case "conception":
      return -14;
    case "ivf3":
      return -17;
    case "ivf5":
      return -19;
    default: {
      const cycle = inputs.cycleLength;
      if (!Number.isFinite(cycle) || cycle < 20 || cycle > 45) throw new ToolError(s13.cycleRange);
      return Math.round(cycle) - 28;
    }
  }
}
function checkedDate2(text) {
  const date = parseDate(text);
  if (date.year < 1900 || date.year > 2200) throw new ToolError(s13.yearRange);
  return date;
}
function pregnancy(inputs, today) {
  const entered = checkedDate2(inputs.date);
  const on2 = inputs.asOf.trim() ? checkedDate2(inputs.asOf) : today;
  const start = addDays(entered, offsetToStart(inputs));
  return {
    start,
    conception: addDays(start, 14),
    due: addDays(start, TERM_DAYS),
    on: on2,
    elapsedDays: toDayNumber(on2) - toDayNumber(start)
  };
}
function trimester(elapsedDays) {
  if (elapsedDays < 14 * 7) return 1;
  if (elapsedDays < 28 * 7) return 2;
  return 3;
}
var MILESTONES = [
  [s13.mConception, 2],
  [s13.mSecond, 14],
  [s13.mThird, 28],
  [s13.mEarlyTerm, 37],
  [s13.mFullTerm, 39],
  [s13.mDue, 40],
  [s13.mLateTerm, 41],
  [s13.mPostTerm, 42]
];
function calculate11(inputs, today = localDate(Date.now()), locale) {
  const p = pregnancy(inputs, today);
  const show = (date) => longDate(date, locale);
  const stats = [{ label: s13.dueDate, value: formatDate(p.due), hint: show(p.due) }];
  const notes = [];
  if (p.elapsedDays < 0) {
    notes.push({ kind: "note", tone: "info", text: s13.notStarted });
  } else if (p.elapsedDays > MAX_PROGRESS_DAYS) {
    notes.push({ kind: "note", tone: "warn", text: s13.longPast });
  } else {
    const remaining = TERM_DAYS - p.elapsedDays;
    const names = [s13.trimester1, s13.trimester2, s13.trimester3];
    stats.push(
      {
        label: s13.progress,
        value: s13.progressValue(Math.floor(p.elapsedDays / 7), p.elapsedDays % 7),
        hint: s13.progressHint(formatDate(p.on))
      },
      { label: s13.trimester, value: names[trimester(p.elapsedDays) - 1] ?? "", hint: "" },
      {
        label: s13.toGo,
        value: remaining > 0 ? s13.daysToGo(remaining) : remaining === 0 ? s13.dueToday : s13.daysPast(-remaining),
        hint: ""
      }
    );
  }
  return {
    summary: { tone: "ok", text: s13.summary(show(p.due)) },
    sections: [
      { kind: "stats", stats: stats.map(({ hint, ...rest }) => hint ? { ...rest, hint } : rest) },
      {
        kind: "rows",
        title: s13.datesTitle,
        rows: [
          { label: s13.startDate, value: formatDate(p.start), hint: s13.startHint },
          { label: s13.conceptionDate, value: formatDate(p.conception) }
        ]
      },
      {
        kind: "table",
        title: s13.milestonesTitle,
        columns: [s13.columnMilestone, s13.columnWeek, s13.columnDate],
        rows: MILESTONES.map(([label, weeks]) => [
          label,
          s13.weekValue(weeks, 0),
          formatDate(addDays(p.start, weeks * 7))
        ])
      },
      ...notes,
      { kind: "note", tone: "info", text: s13.disclaimer }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/due-date-calculator/options.ts
var fields11 = {
  method: field.select(
    s13.method,
    {
      lmp: s13.methodLmp,
      conception: s13.methodConception,
      ivf3: s13.methodIvf3,
      ivf5: s13.methodIvf5
    },
    "lmp"
  ),
  date: field.text(s13.date, "2026-05-20", {
    mono: true,
    placeholder: s13.datePlaceholder,
    help: s13.dateHelp,
    maxLength: 32
  }),
  cycleLength: field.number(s13.cycleLength, 28, {
    min: 20,
    max: 45,
    step: 1,
    unit: s13.daysUnit,
    help: s13.cycleHelp,
    when: (values) => values.method === "lmp"
  }),
  asOf: field.text(s13.asOf, "", {
    mono: true,
    placeholder: s13.asOfPlaceholder,
    help: s13.asOfHelp,
    maxLength: 32
  })
};

// ../../../eaglekit/src/engines/time-span/strings.ts
var s14 = defineStrings("engines/time-span", {
  enterDuration: "Enter a duration.",
  notADuration: (text) => `\u201C${text}\u201D is not a duration this tool can read.`,
  durationHint: "Write it as 1h 30m, 90 min, 1:30:00 or PT1H30M.",
  unknownUnit: (unit) => `\u201C${unit}\u201D is not a unit of time this tool knows.`,
  unknownUnitHint: "Use w, d, h, m, s or ms, or the words week, day, hour, minute, second.",
  clockPart: (text) => `\u201C${text}\u201D has minutes or seconds of 60 or more.`,
  clockPartHint: "In 1:30:00 the minutes and seconds run from 00 to 59.",
  calendarUnits: "Years and months have no fixed length, so they cannot be part of a duration here.",
  calendarUnitsHint: "Use weeks, days, hours, minutes and seconds.",
  tooLong: "That duration is longer than this tool can add up (about 31,000 years).",
  enterTime: "Enter a time of day.",
  notATime: (text) => `\u201C${text}\u201D is not a time of day this tool can read.`,
  timeHint: "Write it as 14:30, 14:30:15, 2:30 pm or 2pm."
});

// ../../../eaglekit/src/engines/time-span/index.ts
var SECOND = 1e3;
var MINUTE = 60 * SECOND;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
var WEEK = 7 * DAY;
var MAX_SPAN_MS = 1e15;
var BARE_UNIT_MS = { seconds: SECOND, minutes: MINUTE, hours: HOUR };
var UNIT_MS = new Map([
  ...["w", "wk", "wks", "week", "weeks"].map((u) => [u, WEEK]),
  ...["d", "day", "days"].map((u) => [u, DAY]),
  ...["h", "hr", "hrs", "hour", "hours"].map((u) => [u, HOUR]),
  ...["m", "min", "mins", "minute", "minutes"].map((u) => [u, MINUTE]),
  ...["s", "sec", "secs", "second", "seconds"].map((u) => [u, SECOND]),
  ...["ms", "msec", "msecs", "millisecond", "milliseconds"].map((u) => [u, 1])
]);
var NUMBER2 = String.raw`\d+(?:[.,]\d+)?`;
var CLOCK = /^(\d+):(\d{1,2})(?::(\d{1,2})(?:[.,](\d{1,3}))?)?$/;
var PLAIN = new RegExp(`^${NUMBER2}$`);
var ISO = new RegExp(
  `^P(?:(${NUMBER2})W)?(?:(${NUMBER2})D)?(?:T(?=\\d)(?:(${NUMBER2})H)?(?:(${NUMBER2})M)?(?:(${NUMBER2})S)?)?$`,
  "i"
);
var ISO_CALENDAR = /^P[^T]*[YM]/i;
var UNIT_PART = /(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)/y;
var SEPARATOR = /(?:\s|,|\+|\band\b)*/y;
var toNumber = (text) => Number(text.replace(",", "."));
function checked(ms) {
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_SPAN_MS) throw new ToolError(s14.tooLong);
  return ms;
}
function parseUnits(text) {
  let total = 0;
  let index = 0;
  let parts = 0;
  while (index < text.length) {
    SEPARATOR.lastIndex = index;
    SEPARATOR.exec(text);
    index = SEPARATOR.lastIndex;
    if (index >= text.length) break;
    UNIT_PART.lastIndex = index;
    const match = UNIT_PART.exec(text);
    if (!match) return void 0;
    const [, amount = "", unit = ""] = match;
    const size2 = UNIT_MS.get(unit.toLowerCase());
    if (size2 === void 0) throw new ToolError(s14.unknownUnit(unit), { detail: s14.unknownUnitHint });
    total += Math.round(toNumber(amount) * size2);
    index = UNIT_PART.lastIndex;
    parts += 1;
  }
  return parts > 0 ? total : void 0;
}
function parseDuration(input, bareUnit = "seconds") {
  const trimmed = input.trim();
  if (!trimmed) throw new ToolError(s14.enterDuration);
  const sign2 = trimmed.startsWith("-") || trimmed.startsWith("\u2212") ? -1 : 1;
  const text = trimmed.replace(/^[-−+]\s*/, "");
  const fail = () => new ToolError(s14.notADuration(trimmed), { detail: s14.durationHint });
  if (PLAIN.test(text)) return checked(sign2 * Math.round(toNumber(text) * BARE_UNIT_MS[bareUnit]));
  const clock2 = CLOCK.exec(text);
  if (clock2) {
    const [, h = "0", m = "0", sec = "0", fraction2 = ""] = clock2;
    if (Number(m) > 59 || Number(sec) > 59) {
      throw new ToolError(s14.clockPart(trimmed), { detail: s14.clockPartHint });
    }
    const ms = Number(h) * HOUR + Number(m) * MINUTE + Number(sec) * SECOND + Number(fraction2.padEnd(3, "0"));
    return checked(sign2 * ms);
  }
  if (/^P/i.test(text)) {
    if (ISO_CALENDAR.test(text)) {
      throw new ToolError(s14.calendarUnits, { detail: s14.calendarUnitsHint });
    }
    const iso = ISO.exec(text);
    if (!iso || text.length < 3 || /T$/i.test(text)) throw fail();
    const sizes = [WEEK, DAY, HOUR, MINUTE, SECOND];
    let total = 0;
    sizes.forEach((size2, index) => {
      const value = iso[index + 1];
      if (value !== void 0) total += Math.round(toNumber(value) * size2);
    });
    return checked(sign2 * total);
  }
  const units = parseUnits(text);
  if (units === void 0) throw fail();
  return checked(sign2 * units);
}
function splitSpan(ms) {
  const sign2 = ms < 0 ? -1 : 1;
  let rest = Math.abs(Math.round(ms));
  const days = Math.floor(rest / DAY);
  rest -= days * DAY;
  const hours = Math.floor(rest / HOUR);
  rest -= hours * HOUR;
  const minutes = Math.floor(rest / MINUTE);
  rest -= minutes * MINUTE;
  const seconds = Math.floor(rest / SECOND);
  return { sign: sign2, days, hours, minutes, seconds, milliseconds: rest - seconds * SECOND };
}
var pad3 = (value, length = 2) => String(value).padStart(length, "0");
function formatClock(ms) {
  const p = splitSpan(ms);
  const hours = p.days * 24 + p.hours;
  const fraction2 = p.milliseconds ? `.${pad3(p.milliseconds, 3)}` : "";
  return `${p.sign < 0 ? "-" : ""}${hours}:${pad3(p.minutes)}:${pad3(p.seconds)}${fraction2}`;
}
function formatIsoDuration(ms) {
  const p = splitSpan(ms);
  const hours = p.days * 24 + p.hours;
  const seconds = p.milliseconds ? `${p.seconds}.${pad3(p.milliseconds, 3).replace(/0+$/, "")}` : String(p.seconds);
  let body = "";
  if (hours) body += `${hours}H`;
  if (p.minutes) body += `${p.minutes}M`;
  if (p.seconds || p.milliseconds) body += `${seconds}S`;
  return `${p.sign < 0 ? "-" : ""}PT${body || "0S"}`;
}
var TIME_OF_DAY = /^(\d{1,2})(?::(\d{2})(?::(\d{2})(?:[.,](\d{1,3}))?)?)?\s*([ap])?\.?\s*(?:m\.?)?$/i;
function parseTimeOfDay(input) {
  const text = input.trim();
  if (!text) throw new ToolError(s14.enterTime);
  const fail = () => new ToolError(s14.notATime(text), { detail: s14.timeHint });
  const match = TIME_OF_DAY.exec(text);
  if (!match) throw fail();
  const [, h = "", m, sec, fraction2 = "", meridiem] = match;
  if (m === void 0 && meridiem === void 0) throw fail();
  if (meridiem === void 0 && /m\.?$/i.test(text)) throw fail();
  let hour = Number(h);
  const minute = Number(m ?? 0);
  const second = Number(sec ?? 0);
  if (minute > 59 || second > 59) throw fail();
  if (meridiem) {
    if (hour < 1 || hour > 12) throw fail();
    hour = hour % 12 + (meridiem.toLowerCase() === "p" ? 12 : 0);
  } else if (hour > 23) {
    throw fail();
  }
  return hour * HOUR + minute * MINUTE + second * SECOND + Number(fraction2.padEnd(3, "0"));
}
function clockTime(msFromMidnight) {
  const dayOffset = Math.floor(msFromMidnight / DAY);
  const p = splitSpan(msFromMidnight - dayOffset * DAY);
  return {
    dayOffset,
    hour: p.hours,
    minute: p.minutes,
    second: p.seconds,
    millisecond: p.milliseconds
  };
}

// ../../../eaglekit/src/tools/calc/duration-calculator/strings.ts
var s15 = defineStrings("calc/duration-calculator", {
  durations: "Durations",
  total: "Total",
  entries: "Durations, one per line",
  entriesHelp: "Mix formats freely: 1h 30m, 2:20:00, 45 min, PT1H. Start a line with - to subtract it.",
  entriesPlaceholder: "1h 30m\n2:20:00\n-15 min",
  sample: "1h 30m\n2:20:00\n45 min\n-15m\nPT2H5M30S",
  bare: "A number on its own means",
  seconds: "Seconds",
  minutes: "Minutes",
  hours: "Hours",
  enterDurations: "Enter at least one duration.",
  tooManyLines: (max) => `Use at most ${max} lines.`,
  lineError: (line, message) => `Line ${line}: ${message}`,
  summary: (clock2, words2) => `Total ${clock2} (${words2}).`,
  words: (days, hours, minutes, seconds, ms) => {
    const parts = [
      days ? pluralize(days, "day") : "",
      hours ? pluralize(hours, "hour") : "",
      minutes ? pluralize(minutes, "minute") : "",
      seconds || !days && !hours && !minutes && !ms ? pluralize(seconds, "second") : "",
      ms ? pluralize(ms, "millisecond") : ""
    ].filter(Boolean);
    return parts.join(" ");
  },
  totalTooLong: "The total is longer than this tool can add up (about 31,000 years).",
  negative: (words2) => `minus ${words2}`,
  clock: "Hours:minutes:seconds",
  totalSeconds: "Seconds",
  totalMinutes: "Minutes",
  totalHours: "Hours",
  totalDays: "Days (24 hours each)",
  formats: "Other formats",
  iso: "ISO 8601",
  isoHint: "Days are written as 24 hours, as a day is not always 24 hours long on a calendar.",
  breakdown: "Days, hours, minutes and seconds",
  lines: "Line by line",
  lineColumn: "Line",
  inputColumn: "Entry",
  valueColumn: "Read as",
  runningColumn: "Running total"
});

// ../../../eaglekit/src/tools/calc/duration-calculator/logic.ts
var MAX_LINES = 300;
function sumDurations(inputs) {
  const raw = inputs.entries.split(/\r?\n/);
  const lines = [];
  let running = 0;
  raw.forEach((rawLine, index) => {
    const text = rawLine.trim();
    if (!text) return;
    if (lines.length >= MAX_LINES) {
      throw new ToolError(s15.tooManyLines(formatNumber(MAX_LINES, 0)));
    }
    let ms;
    try {
      ms = parseDuration(text, inputs.bare);
    } catch (error) {
      if (!isToolError(error)) throw error;
      throw new ToolError(s15.lineError(index + 1, error.message), { detail: error.detail });
    }
    running += ms;
    lines.push({ line: index + 1, text, ms, running });
  });
  if (!lines.length) throw new ToolError(s15.enterDurations);
  if (Math.abs(running) > MAX_SPAN_MS) throw new ToolError(s15.totalTooLong);
  return { totalMs: running, lines };
}
function words(ms) {
  const p = splitSpan(ms);
  const text = s15.words(p.days, p.hours, p.minutes, p.seconds, p.milliseconds);
  return p.sign < 0 ? s15.negative(text) : text;
}
var decimal = (value) => formatNumber(value, 6);
function calculate12(inputs) {
  const { totalMs, lines } = sumDurations(inputs);
  const clock2 = formatClock(totalMs);
  return {
    summary: { tone: "info", text: s15.summary(clock2, words(totalMs)) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s15.clock, value: clock2 },
          { label: s15.totalHours, value: decimal(totalMs / HOUR) },
          { label: s15.totalMinutes, value: decimal(totalMs / MINUTE) },
          { label: s15.totalSeconds, value: decimal(totalMs / SECOND) }
        ]
      },
      {
        kind: "rows",
        title: s15.formats,
        rows: [
          {
            label: s15.iso,
            value: formatIsoDuration(totalMs),
            mono: true,
            copy: true,
            hint: s15.isoHint
          },
          { label: s15.clock, value: clock2, mono: true, copy: true },
          { label: s15.breakdown, value: words(totalMs), copy: true },
          { label: s15.totalDays, value: decimal(totalMs / DAY), mono: true, copy: true }
        ]
      },
      {
        kind: "table",
        title: s15.lines,
        columns: [s15.lineColumn, s15.inputColumn, s15.valueColumn, s15.runningColumn],
        rows: lines.map((line) => [
          String(line.line),
          line.text,
          formatClock(line.ms),
          formatClock(line.running)
        ]),
        numeric: [0, 2, 3]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/duration-calculator/options.ts
var fields12 = {
  entries: field.text(s15.entries, s15.sample, {
    multiline: true,
    mono: true,
    placeholder: s15.entriesPlaceholder,
    help: s15.entriesHelp,
    maxLength: 1e4
  }),
  bare: field.segmented(
    s15.bare,
    { seconds: s15.seconds, minutes: s15.minutes, hours: s15.hours },
    "minutes"
  )
};

// ../../../eaglekit/src/engines/rational/strings.ts
var s16 = defineStrings("engines/rational", {
  empty: "Enter a number or a fraction.",
  notANumber: (text) => `\u201C${text}\u201D is not a number or a fraction.`,
  forms: "Write a whole number (7), a decimal (0.75), a fraction (3/4) or a mixed number (1 1/2).",
  zeroDenominator: "A fraction cannot have zero as its denominator.",
  divideByZero: "Division by zero is undefined.",
  notFinite: "Enter a finite number.",
  tooLong: (max) => `Keep each number under ${max} characters.`,
  exponentTooLarge: "That exponent is too large to work with exactly."
});

// ../../../eaglekit/src/engines/rational/index.ts
function rational(num, den = 1n) {
  if (den === 0n) throw new ToolError(s16.zeroDenominator);
  const divisor = gcd2(num, den) || 1n;
  const sign2 = den < 0n ? -1n : 1n;
  return { num: sign2 * num / divisor, den: sign2 * den / divisor };
}
function add(a, b) {
  return rational(a.num * b.den + b.num * a.den, a.den * b.den);
}
function subtract(a, b) {
  return rational(a.num * b.den - b.num * a.den, a.den * b.den);
}
function multiply(a, b) {
  return rational(a.num * b.num, a.den * b.den);
}
function divide(a, b) {
  if (b.num === 0n) throw new ToolError(s16.divideByZero);
  return rational(a.num * b.den, a.den * b.num);
}
function formatFraction(r) {
  return r.den === 1n ? r.num.toString() : `${r.num}/${r.den}`;
}
function toMixed(r) {
  const n = abs(r.num);
  return { negative: r.num < 0n, whole: n / r.den, num: n % r.den, den: r.den };
}
function decimalExpansion(r, maxDigits = 60) {
  const n = abs(r.num);
  const whole3 = n / r.den;
  let remainder = n % r.den;
  const seen = /* @__PURE__ */ new Map();
  let digits2 = "";
  while (remainder !== 0n && digits2.length < maxDigits) {
    const at2 = seen.get(remainder);
    if (at2 !== void 0) {
      return {
        negative: r.num < 0n,
        whole: whole3,
        fixed: digits2.slice(0, at2),
        repeating: digits2.slice(at2),
        truncated: false
      };
    }
    seen.set(remainder, digits2.length);
    remainder *= 10n;
    digits2 += (remainder / r.den).toString();
    remainder %= r.den;
  }
  const repeatsNow = remainder !== 0n && seen.has(remainder);
  if (repeatsNow) {
    const at2 = seen.get(remainder);
    return {
      negative: r.num < 0n,
      whole: whole3,
      fixed: digits2.slice(0, at2),
      repeating: digits2.slice(at2),
      truncated: false
    };
  }
  return { negative: r.num < 0n, whole: whole3, fixed: digits2, repeating: "", truncated: remainder !== 0n };
}
function toDecimalString(r, places = 12) {
  const scale = 10n ** BigInt(places);
  const n = abs(r.num) * scale;
  let q = n / r.den;
  if (n % r.den * 2n >= r.den) q++;
  const digits2 = q.toString().padStart(places + 1, "0");
  const whole3 = digits2.slice(0, digits2.length - places);
  const fraction2 = digits2.slice(digits2.length - places).replace(/0+$/, "");
  const sign2 = r.num < 0n && q !== 0n ? "-" : "";
  return fraction2 ? `${sign2}${whole3}.${fraction2}` : `${sign2}${whole3}`;
}
var MAX_EXPONENT2 = 400;
var DECIMAL = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?$/i;
var MIXED = /^([+-]?)(\d+) (\d+) ?\/ ?(\d+)$/;
var FRACTION = /^([^/]+?) ?\/ ?([^/]+)$/;
function parseDecimal(text) {
  const match = DECIMAL.exec(text);
  if (!match) return null;
  const [, sign2 = "", body = "", exponentText = "0"] = match;
  const [intPart = "", fracPart = ""] = body.split(".");
  const exponent = Number(exponentText) - fracPart.length;
  if (Math.abs(Number(exponentText)) > MAX_EXPONENT2) throw new ToolError(s16.exponentTooLarge);
  const mantissa = BigInt(`${sign2}${intPart}${fracPart}` || "0");
  return exponent >= 0 ? rational(mantissa * 10n ** BigInt(exponent)) : rational(mantissa, 10n ** BigInt(-exponent));
}
function parseRational(text, maxLength = 200) {
  const normal = text.trim().replace(/[−‒–]/g, "-").replace(/[⁄∕]/g, "/").replace(/\s+/g, " ");
  if (normal === "") throw new ToolError(s16.empty);
  if (normal.length > maxLength) throw new ToolError(s16.tooLong(maxLength));
  const invalid = () => {
    const shown = normal.length > 40 ? `${normal.slice(0, 40)}\u2026` : normal;
    return new ToolError(s16.notANumber(shown), { detail: s16.forms });
  };
  const mixed = MIXED.exec(normal);
  if (mixed) {
    const [, sign2 = "", whole3 = "0", num = "0", den = "1"] = mixed;
    const magnitude = add(rational(BigInt(whole3)), rational(BigInt(num), BigInt(den)));
    return sign2 === "-" ? rational(-magnitude.num, magnitude.den) : magnitude;
  }
  const decimal2 = parseDecimal(normal);
  if (decimal2) return decimal2;
  const fraction2 = FRACTION.exec(normal);
  if (fraction2) {
    const top = parseDecimal(fraction2[1] ?? "");
    const bottom = parseDecimal(fraction2[2] ?? "");
    if (top && bottom) {
      if (bottom.num === 0n) throw new ToolError(s16.zeroDenominator);
      return divide(top, bottom);
    }
  }
  throw invalid();
}
function fromNumber(value) {
  if (!Number.isFinite(value)) throw new ToolError(s16.notFinite);
  return parseDecimal(String(value)) ?? rational(0n);
}

// ../../../eaglekit/src/tools/calc/exponent-root-calculator/strings.ts
var s17 = defineStrings("calc/exponent-root-calculator", {
  mode: "Calculate",
  power: "Power",
  sqrt: "Square root",
  cbrt: "Cube root",
  nth: "nth root",
  x: "Number (x)",
  exponent: "Exponent (n)",
  exponentHelp: "A whole number, decimal or fraction such as 1/3. Negative exponents work too.",
  index: "Root (n)",
  indexHelp: "A whole number from 1 to 1,000.",
  inputTitle: "Calculation",
  resultTitle: "Result",
  enterX: "Enter a number.",
  exponentError: (message) => `Exponent: ${message}`,
  badIndex: "The root must be a whole number from 1 to 1,000.",
  zeroNegative: "Zero cannot be raised to a negative power.",
  zeroNegativeDetail: "That would mean dividing by zero.",
  value: "Value",
  exactInteger: "Exact",
  exactFraction: "Exact fraction",
  fullValue: "Full value",
  digitsHint: (count) => `${count} digits`,
  rounded: "Rounded to 15 significant digits.",
  working: "Working",
  exponentAsFraction: "Exponent as a fraction",
  ruleNegative: "A negative exponent means the reciprocal",
  ruleFraction: "A fractional exponent a/b means the b-th root raised to the power a",
  ruleZero: "Anything except zero raised to the power 0 is 1",
  check: "Check",
  zeroToZero: "0\u2070 is taken as 1, the convention used in algebra, combinatorics and most programming languages. Some texts leave it undefined.",
  noReal: "No real value",
  noRealPower: "A negative number raised to a fraction with an even denominator has no real value. The principal complex value is shown.",
  noRealRoot: (n) => n === 2 ? "A negative number has no real square root, because a square is never negative. The principal complex root is shown." : `A negative number has no real root of even index ${n}, because an even power is never negative. The principal complex root is shown.`,
  equation: (expression, value) => `${expression} = ${value}`,
  otherRoot: (value) => `${value} is also a root, since an even power hides the sign.`,
  conjugateRoot: (value) => `${value} is also a root; the one shown is the principal root.`,
  principal: "Principal value"
});

// ../../../eaglekit/src/tools/calc/exponent-root-calculator/options.ts
var MAX_INDEX = 1e3;
var inMode = (mode) => ({
  when: (values) => values.mode === mode
});
var fields13 = {
  mode: field.segmented(
    s17.mode,
    { power: s17.power, sqrt: s17.sqrt, cbrt: s17.cbrt, nth: s17.nth },
    "power"
  ),
  x: field.number(s17.x, 2),
  exponent: field.text(s17.exponent, "10", {
    mono: true,
    maxLength: 60,
    help: s17.exponentHelp,
    ...inMode("power")
  }),
  index: field.number(s17.index, 4, {
    min: 1,
    max: MAX_INDEX,
    step: 1,
    help: s17.indexHelp,
    ...inMode("nth")
  })
};

// ../../../eaglekit/src/tools/calc/exponent-root-calculator/logic.ts
function polar(magnitude, angle) {
  const re = magnitude * Math.cos(angle);
  const im = magnitude * Math.sin(angle);
  const noise = magnitude * 1e-14;
  return formatComplex(Math.abs(re) < noise ? 0 : re, Math.abs(im) < noise ? 0 : im);
}
var EXACT_DIGITS = 5e3;
var SHORT = 15;
function readExponent(text) {
  try {
    return parseRational(text, 60);
  } catch (error) {
    if (isToolError(error))
      throw new ToolError(s17.exponentError(error.message), { detail: error.detail });
    throw error;
  }
}
function fromExact(r, approx, log10) {
  if (r.den === 1n) {
    const digits2 = abs(r.num).toString();
    const sign2 = r.num < 0n ? "-" : "";
    if (digits2.length <= SHORT) return { text: `${sign2}${digits2}`, exact: true, approx };
    return {
      text: `${sign2}${scientificFromDigits(digits2, SHORT)}`,
      exact: false,
      full: `${sign2}${digits2}`,
      approx
    };
  }
  const expansion = decimalExpansion(r, 40);
  const fraction2 = digitCount(r.num) + digitCount(r.den) <= 60 ? formatFraction(r) : void 0;
  if (expansion.repeating === "" && !expansion.truncated) {
    return { text: toDecimalString(r, 40), exact: true, fraction: fraction2, approx };
  }
  const text = Number.isFinite(approx) && approx !== 0 ? formatReal(approx) : fromLog10(log10, r.num < 0n);
  return { text, exact: false, fraction: fraction2, approx };
}
function power2(x, exponentText) {
  const p = readExponent(exponentText);
  if (!Number.isFinite(x)) throw new ToolError(s17.enterX);
  const rules = [];
  const notes = [];
  if (p.den !== 1n) {
    rules.push({ label: s17.exponentAsFraction, value: formatFraction(p), mono: true });
    rules.push({ label: s17.ruleFraction, value: `x^(a/b) = (\u1D47\u221Ax)\u1D43`, mono: true });
  }
  if (p.num < 0n) rules.push({ label: s17.ruleNegative, value: `x\u207B\u207F = 1 / x\u207F`, mono: true });
  if (x === 0) {
    if (p.num < 0n) throw new ToolError(s17.zeroNegative, { detail: s17.zeroNegativeDetail });
    if (p.num === 0n) notes.push(s17.zeroToZero);
    return {
      text: p.num === 0n ? "1" : "0",
      exact: true,
      approx: p.num === 0n ? 1 : 0,
      notes,
      rules
    };
  }
  if (p.num === 0n) {
    rules.push({ label: s17.ruleZero, value: "x\u2070 = 1", mono: true });
    return { text: "1", exact: true, approx: 1, notes, rules };
  }
  const pv = Number(p.num) / Number(p.den);
  const log10 = pv * Math.log10(Math.abs(x));
  const negative = x < 0;
  if (negative && p.den % 2n === 0n) {
    const magnitude = Math.abs(x) ** pv;
    const angle = Math.PI * Number(p.num % (2n * p.den)) / Number(p.den);
    notes.push(s17.noRealPower);
    return {
      text: polar(magnitude, angle),
      exact: false,
      complex: true,
      notes,
      rules
    };
  }
  const sign2 = negative && abs(p.num) % 2n === 1n ? -1 : 1;
  if (Math.abs(x) === 1) return { text: String(sign2), exact: true, approx: sign2, notes, rules };
  const approx = sign2 * Math.abs(x) ** pv;
  if (p.den === 1n) {
    const base = fromNumber(x);
    const e = abs(p.num);
    const size2 = Number(e) * (digitCount(base.num) + digitCount(base.den));
    if (size2 <= EXACT_DIGITS) {
      const raised = rational(base.num ** e, base.den ** e);
      const exact = p.num > 0n ? raised : rational(raised.den, raised.num);
      return { ...fromExact(exact, approx, log10), notes, rules };
    }
  }
  const text = Number.isFinite(approx) && approx !== 0 && Math.abs(log10) < 300 ? formatReal(approx) : fromLog10(log10, sign2 < 0);
  return { text, exact: false, approx, notes, rules };
}
function realRoot(x, n) {
  if (n === 1) return x;
  let r = n === 2 ? Math.sqrt(x) : n === 3 ? Math.cbrt(x) : x ** (1 / n);
  if (r > 0 && Number.isFinite(r) && n > 3) {
    const refined = r - (r ** n - x) / (n * r ** (n - 1));
    if (Number.isFinite(refined) && refined > 0) r = refined;
  }
  const nearest = Math.round(r);
  return nearest ** n === x ? nearest : r;
}
function root(x, n) {
  if (!Number.isFinite(x)) throw new ToolError(s17.enterX);
  if (!Number.isInteger(n) || n < 1 || n > MAX_INDEX) throw new ToolError(s17.badIndex);
  const notes = [];
  const rules = [];
  const even = n % 2 === 0;
  if (x < 0 && even) {
    const magnitude = realRoot(-x, n);
    const angle = Math.PI / n;
    notes.push(s17.noRealRoot(n));
    if (n === 2) notes.push(s17.conjugateRoot(formatComplex(0, -magnitude)));
    return { text: polar(magnitude, angle), exact: false, complex: true, notes, rules };
  }
  const r = x < 0 ? -realRoot(-x, n) : realRoot(x, n);
  const text = formatReal(r);
  if (even && r !== 0) notes.push(s17.otherRoot(formatReal(-r)));
  const exact = r ** n === x;
  return { text, exact, approx: r, notes, rules };
}
function calculate13(inputs) {
  switch (inputs.mode) {
    case "power": {
      const outcome = power2(inputs.x, inputs.exponent);
      const p = readExponent(inputs.exponent);
      const exponent = p.den === 1n && p.num >= 0n ? formatFraction(p) : `(${formatFraction(p)})`;
      const base = inputs.x < 0 ? `(${formatReal(inputs.x)})` : formatReal(inputs.x);
      return { outcome, expression: `${base}^${exponent}` };
    }
    case "sqrt":
    case "cbrt":
    case "nth": {
      const n = inputs.mode === "sqrt" ? 2 : inputs.mode === "cbrt" ? 3 : inputs.index;
      const outcome = root(inputs.x, n);
      const symbol = n === 2 ? "\u221A" : n === 3 ? "\u221B" : `${superscript(n)}\u221A`;
      const check = outcome.approx === void 0 ? void 0 : `${formatReal(outcome.approx)}${superscript(n)} = ${formatReal(outcome.approx ** n)}`;
      return { outcome, expression: `${symbol}${formatReal(inputs.x)}`, check };
    }
  }
}

// ../../../eaglekit/src/tools/calc/final-grade-calculator/strings.ts
var s18 = defineStrings("calc/final-grade-calculator", {
  formTitle: "Your course",
  resultTitle: "Score needed on the final",
  current: "Current grade",
  currentHelp: "Your grade in the course so far, before the final.",
  weight: "Final exam weight",
  weightHelp: "The share of the course grade the final counts for.",
  target: "Grade you want",
  percentUnit: "%",
  currentRange: "The current grade must be from 0 to 200%.",
  weightRange: "The final\u2019s weight must be more than 0% and at most 100%.",
  targetRange: "The grade you want must be from 0 to 200%.",
  percent: (value) => `${value}%`,
  summaryNeed: (score, target) => `You need at least ${score} on the final to finish with ${target}.`,
  summaryOver: (score, target) => `Reaching ${target} would take ${score} on the final, more than full marks.`,
  summarySecured: (target) => `You finish with at least ${target} even with 0 on the final.`,
  needed: "Needed on the final",
  withFull: "With 100% on the final",
  withZero: "With 0% on the final",
  courseGrade: "Course grade",
  tableTitle: "Other targets",
  columnTarget: "Course grade",
  columnNeeded: "Needed on the final",
  columnVerdict: "Within reach",
  letterTarget: (letter, value) => `${letter} (${value})`,
  yourTarget: (value) => `${value} (your target)`,
  reachable: "Yes",
  secured: "Already secured",
  impossible: "Needs more than 100%",
  tableNote: "The letter targets use the common 90, 80, 70 and 60 percent cut-offs. Your course may use others. Scores needed are rounded up to the next tenth."
});

// ../../../eaglekit/src/tools/calc/final-grade-calculator/logic.ts
var LETTER_TARGETS = [
  ["A", 90],
  ["B", 80],
  ["C", 70],
  ["D", 60]
];
function checked2(inputs) {
  const { current, weight, target } = inputs;
  if (!Number.isFinite(current) || current < 0 || current > 200) {
    throw new ToolError(s18.currentRange);
  }
  if (!Number.isFinite(weight) || weight <= 0 || weight > 100) throw new ToolError(s18.weightRange);
  if (!Number.isFinite(target) || target < 0 || target > 200) throw new ToolError(s18.targetRange);
  return { current, weight: weight / 100, target };
}
function requiredScore(current, weight, target) {
  return (target - current * (1 - weight)) / weight;
}
function courseGrade(current, weight, finalScore) {
  return current * (1 - weight) + finalScore * weight;
}
function roundUpTenth(value) {
  return Math.ceil(value * 10 - 1e-9) / 10;
}
var pct = (value) => s18.percent(formatNumber(value, 2));
var neededText = (value) => s18.percent(formatFixed(value <= 0 ? 0 : roundUpTenth(value), 1));
function verdict2(value) {
  if (value <= 0) return s18.secured;
  if (roundUpTenth(value) > 100) return s18.impossible;
  return s18.reachable;
}
function calculate14(inputs) {
  const { current, weight, target } = checked2(inputs);
  const needed = requiredScore(current, weight, target);
  const targetText = pct(target);
  let summary;
  if (needed <= 0) summary = { tone: "ok", text: s18.summarySecured(targetText) };
  else if (roundUpTenth(needed) > 100) {
    summary = { tone: "warn", text: s18.summaryOver(neededText(needed), targetText) };
  } else summary = { tone: "ok", text: s18.summaryNeed(neededText(needed), targetText) };
  const rows = LETTER_TARGETS.map(([letter, percent]) => {
    const value = requiredScore(current, weight, percent);
    return [s18.letterTarget(letter, pct(percent)), neededText(value), verdict2(value)];
  });
  if (!LETTER_TARGETS.some(([, percent]) => percent === target)) {
    const position = LETTER_TARGETS.findIndex(([, percent]) => percent < target);
    rows.splice(position === -1 ? rows.length : position, 0, [
      s18.yourTarget(targetText),
      neededText(needed),
      verdict2(needed)
    ]);
  }
  return {
    summary,
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s18.needed, value: neededText(needed) },
          { label: s18.withFull, value: pct(courseGrade(current, weight, 100)), hint: s18.courseGrade },
          { label: s18.withZero, value: pct(courseGrade(current, weight, 0)), hint: s18.courseGrade }
        ]
      },
      {
        kind: "table",
        title: s18.tableTitle,
        columns: [s18.columnTarget, s18.columnNeeded, s18.columnVerdict],
        numeric: [1],
        rows
      },
      { kind: "note", tone: "info", text: s18.tableNote }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/final-grade-calculator/options.ts
var fields14 = {
  current: field.number(s18.current, 88, {
    min: 0,
    max: 200,
    unit: s18.percentUnit,
    help: s18.currentHelp
  }),
  weight: field.number(s18.weight, 25, {
    min: 0.1,
    max: 100,
    unit: s18.percentUnit,
    help: s18.weightHelp
  }),
  target: field.number(s18.target, 90, { min: 0, max: 200, unit: s18.percentUnit })
};

// ../../../eaglekit/src/tools/calc/fraction-calculator/strings.ts
var s19 = defineStrings("calc/fraction-calculator", {
  first: "First number",
  second: "Second number",
  operation: "Operation",
  add: "Add (+)",
  subtract: "Subtract (\u2212)",
  multiply: "Multiply (\xD7)",
  divide: "Divide (\xF7)",
  fractionHelp: "A fraction (3/4), mixed number (1 1/2), whole number or decimal.",
  calculation: "Calculation",
  result: "Result",
  simplified: "Simplified fraction",
  mixed: "Mixed number",
  decimal: "Decimal",
  repeatingHint: "The digits in brackets repeat forever.",
  truncatedHint: (digits2) => `First ${digits2} decimal places; the digits go on.`,
  exactHint: "Exact.",
  steps: "Steps",
  stepRead: "Write both as fractions",
  stepCommon: (lcd) => `Rewrite over the lowest common denominator, ${lcd}`,
  stepCombineAdd: "Add the numerators",
  stepCombineSubtract: "Subtract the numerators",
  stepMultiply: "Multiply the numerators and the denominators",
  stepFlip: "Dividing is multiplying by the reciprocal of the second fraction",
  stepSimplify: (divisor) => `Divide the top and bottom by their greatest common factor, ${divisor}`,
  stepAlreadySimplest: "Already in lowest terms",
  stepMixed: "As a mixed number",
  equation: (problem, answer) => `${problem} = ${answer}`,
  firstLabel: (problem) => `First number: ${problem}`,
  secondLabel: (problem) => `Second number: ${problem}`
});

// ../../../eaglekit/src/tools/calc/fraction-calculator/options.ts
var MAX_LENGTH = 200;
var fields15 = {
  first: field.text(s19.first, "1 1/2", { mono: true, maxLength: MAX_LENGTH, help: s19.fractionHelp }),
  operation: field.segmented(
    s19.operation,
    { add: s19.add, subtract: s19.subtract, multiply: s19.multiply, divide: s19.divide },
    "add"
  ),
  second: field.text(s19.second, "3/4", { mono: true, maxLength: MAX_LENGTH })
};

// ../../../eaglekit/src/tools/calc/fraction-calculator/logic.ts
var SYMBOL2 = {
  add: "+",
  subtract: "\u2212",
  multiply: "\xD7",
  divide: "\xF7"
};
function read(text, label) {
  try {
    return parseRational(text, MAX_LENGTH);
  } catch (error) {
    if (isToolError(error)) throw new ToolError(label(error.message), { detail: error.detail });
    throw error;
  }
}
function term(n) {
  return n < 0n ? `(${n.toString().replace("-", "\u2212")})` : n.toString();
}
function fraction(num, den) {
  return den === 1n ? num.toString().replace("-", "\u2212") : `${num}/${den}`.replace("-", "\u2212");
}
function formatMixed(r) {
  const { negative, whole: whole3, num, den } = toMixed(r);
  const sign2 = negative ? "\u2212" : "";
  if (num === 0n) return `${sign2}${whole3}`;
  if (whole3 === 0n) return `${sign2}${num}/${den}`;
  return `${sign2}${whole3} ${num}/${den}`;
}
function calculate15(firstText, operation, secondText) {
  const a = read(firstText, s19.firstLabel);
  const b = read(secondText, s19.secondLabel);
  const steps = [];
  steps.push({
    label: s19.stepRead,
    value: `${fraction(a.num, a.den)} ${SYMBOL2[operation]} ${fraction(b.num, b.den)}`
  });
  let rawNum;
  let rawDen;
  if (operation === "add" || operation === "subtract") {
    const lcd = lcm(a.den, b.den);
    const an = a.num * (lcd / a.den);
    const bn = b.num * (lcd / b.den);
    if (a.den !== b.den) {
      steps.push({
        label: s19.stepCommon(lcd.toString()),
        value: `${fraction(an, lcd)} ${SYMBOL2[operation]} ${fraction(bn, lcd)}`
      });
    }
    rawNum = operation === "add" ? an + bn : an - bn;
    rawDen = lcd;
    steps.push({
      label: operation === "add" ? s19.stepCombineAdd : s19.stepCombineSubtract,
      value: `(${term(an)} ${SYMBOL2[operation]} ${term(bn)})/${lcd} = ${rawNum.toString().replace("-", "\u2212")}/${lcd}`
    });
  } else {
    let bn = b.num;
    let bd = b.den;
    if (operation === "divide") {
      if (b.num === 0n) divide(a, b);
      bn = b.den;
      bd = b.num;
      if (bd < 0n) {
        bn = -bn;
        bd = -bd;
      }
      steps.push({
        label: s19.stepFlip,
        value: `${fraction(a.num, a.den)} \xD7 ${fraction(bn, bd)}`
      });
    }
    rawNum = a.num * bn;
    rawDen = a.den * bd;
    steps.push({
      label: s19.stepMultiply,
      value: `(${term(a.num)} \xD7 ${term(bn)})/(${a.den} \xD7 ${bd}) = ${rawNum.toString().replace("-", "\u2212")}/${rawDen}`
    });
  }
  const result = rational(rawNum, rawDen);
  const divisor = gcd2(rawNum, rawDen);
  if (divisor > 1n) {
    steps.push({
      label: s19.stepSimplify(divisor.toString()),
      value: fraction(result.num, result.den)
    });
  } else {
    steps.push({ label: s19.stepAlreadySimplest, value: fraction(result.num, result.den) });
  }
  if (result.den !== 1n && toMixed(result).whole !== 0n) {
    steps.push({ label: s19.stepMixed, value: formatMixed(result) });
  }
  return { a, b, result, steps };
}

// ../../../eaglekit/src/tools/calc/gpa-calculator/strings.ts
var s20 = defineStrings("calc/gpa-calculator", {
  formTitle: "Your courses",
  resultTitle: "Grade point average",
  courses: "Courses, one per line",
  coursesHelp: "Course name, grade and credits, separated by commas: Biology, B+, 4. The name may be left out.",
  coursesPlaceholder: "Biology, B+, 4",
  sampleCourses: "English Literature, A-, 3\nCalculus, B+, 4\nAP Biology, A, 4\nWorld History, B, 3\nSpanish II, A, 3\nStudio Art, P, 1",
  scale: "Grade scale",
  scaleUs4: "4.0 scale (A+ counts 4.0)",
  scaleUs43: "4.3 scale (A+ counts 4.3)",
  scalePercent: "Percentages, converted to 4.0",
  weighted: "Add honors, AP and IB weighting",
  weightedHelp: "Courses with Honors in the name add 0.5 point, AP or IB add 1.0. An F gets no extra point.",
  priorGpa: "GPA so far (optional)",
  priorGpaHelp: "For a cumulative GPA, enter your GPA to date and the credits behind it.",
  priorCredits: "Credits so far",
  enterCourses: "Enter at least one course.",
  tooManyCourses: (max) => `Enter at most ${max} courses.`,
  lineProblem: (line, text) => `Line ${line}: \u201C${text}\u201D needs a grade and credits.`,
  lineHint: "Write the course name, the grade and the credits: Biology, B+, 4.",
  badGrade: (line, grade) => `Line ${line}: \u201C${grade}\u201D is not a grade.`,
  badGradeHint: "Use a letter from A+ to F, P or W for courses that do not count, or a number.",
  badPoints: (line, grade, max) => `Line ${line}: ${grade} is more than the scale\u2019s top of ${max} points.`,
  badPercent: (line, grade) => `Line ${line}: ${grade} is not a percentage from 0 to 100.`,
  badCredits: (line, credits) => `Line ${line}: \u201C${credits}\u201D is not a number of credits from 0 to 30.`,
  noCredits: "None of the courses carries graded credits, so there is no GPA to work out.",
  priorRange: "The GPA so far must be from 0 to 5, and the credits so far from 0 to 10,000.",
  summary: (gpa2, credits) => `GPA ${gpa2} over ${credits} graded credits.`,
  gpa: "GPA",
  unweighted: "Unweighted GPA",
  weightedGpa: "Weighted GPA",
  cumulative: "Cumulative GPA",
  cumulativeHint: (credits) => `Over ${credits} credits in all`,
  exact: (value) => `${value} before rounding`,
  credits: "Graded credits",
  qualityPoints: "Quality points",
  tableTitle: "Each course",
  columnCourse: "Course",
  columnGrade: "Grade",
  columnCredits: "Credits",
  columnPoints: "Points",
  columnQuality: "Quality points",
  courseNumber: (n) => `Course ${n}`,
  notCounted: "Not counted",
  withBonus: (points, bonus) => `${points} (+${bonus})`,
  percentNote: "Percentages are converted with a common US scale: 93 and above is an A, 90 an A\u2212, 87 a B+, and so on down to below 60 for an F. Schools differ, so check yours.",
  passNote: "Pass/fail, credit-only, withdrawn, incomplete and audited courses (P, NP, S, U, CR, NC, W, WP, WF, I, AU) are left out. Some schools count a WF as an F; if yours does, enter F instead."
});

// ../../../eaglekit/src/tools/calc/gpa-calculator/logic.ts
var MAX_COURSES = 200;
var MAX_CREDITS = 30;
var LETTER_POINTS = {
  A: 4,
  "A-": 3.7,
  "B+": 3.3,
  B: 3,
  "B-": 2.7,
  "C+": 2.3,
  C: 2,
  "C-": 1.7,
  "D+": 1.3,
  D: 1,
  "D-": 0.7,
  F: 0
};
var NOT_COUNTED = /* @__PURE__ */ new Set(["P", "NP", "S", "U", "CR", "NC", "W", "WF", "WP", "I", "AU"]);
var PERCENT_BANDS = [
  [97, "A+"],
  [93, "A"],
  [90, "A-"],
  [87, "B+"],
  [83, "B"],
  [80, "B-"],
  [77, "C+"],
  [73, "C"],
  [70, "C-"],
  [67, "D+"],
  [63, "D"],
  [60, "D-"],
  [0, "F"]
];
function scaleTop(scale) {
  return scale === "us43" ? 4.3 : 4;
}
function letterPoints(letter, scale) {
  if (letter === "A+") return scaleTop(scale);
  return LETTER_POINTS[letter];
}
function percentToLetter(percent) {
  const band = PERCENT_BANDS.find(([from]) => percent >= from);
  return band?.[1] ?? "F";
}
var NUMBER3 = /^\d+(?:\.\d+)?$/;
function weighting(name) {
  if (/(^|[^\p{L}])(AP|IB)([^\p{L}]|$)/u.test(name)) return 1;
  if (/(^|[^\p{L}])(honou?rs|hon|H)([^\p{L}]|$)/iu.test(name)) return 0.5;
  return 0;
}
function parseCourse(text, line, scale) {
  const parts = (/[,;\t]/.test(text) ? text.split(/[,;\t]/) : text.split(/\s+/)).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) throw new ToolError(s20.lineProblem(line, text), { detail: s20.lineHint });
  const creditsText = parts.pop() ?? "";
  const rawGrade = parts.pop() ?? "";
  const name = parts.join(" ");
  if (!NUMBER3.test(creditsText) || Number(creditsText) > MAX_CREDITS) {
    throw new ToolError(s20.badCredits(line, creditsText));
  }
  const credits = Number(creditsText);
  const grade = rawGrade.toUpperCase().replace(/[−–—]/g, "-");
  let points;
  if (NOT_COUNTED.has(grade)) {
    points = void 0;
  } else if (NUMBER3.test(grade)) {
    const value = Number(grade);
    if (scale === "percent") {
      if (value > 100) throw new ToolError(s20.badPercent(line, grade));
      points = letterPoints(percentToLetter(value), scale);
    } else {
      const top = scaleTop(scale);
      if (value > top) throw new ToolError(s20.badPoints(line, grade, formatFixed(top, 1)));
      points = value;
    }
  } else {
    points = letterPoints(grade, scale);
    if (points === void 0) {
      throw new ToolError(s20.badGrade(line, rawGrade), { detail: s20.badGradeHint });
    }
  }
  const bonus = points !== void 0 && points > 0 ? weighting(name) : 0;
  return { line, name, grade, credits, points, bonus };
}
function parseCourses(text, scale) {
  const courses = [];
  text.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    if (courses.length >= MAX_COURSES) throw new ToolError(s20.tooManyCourses(MAX_COURSES));
    courses.push(parseCourse(trimmed, index + 1, scale));
  });
  if (courses.length === 0) throw new ToolError(s20.enterCourses);
  return courses;
}
function gpa(inputs) {
  const courses = parseCourses(inputs.courses, inputs.scale);
  const graded = courses.filter((course) => course.points !== void 0 && course.credits > 0);
  const credits = graded.reduce((sum, course) => sum + course.credits, 0);
  if (credits === 0) throw new ToolError(s20.noCredits);
  const qualityPoints = graded.reduce((sum, c) => sum + (c.points ?? 0) * c.credits, 0);
  const weightedPoints = graded.reduce(
    (sum, c) => sum + ((c.points ?? 0) + c.bonus) * c.credits,
    0
  );
  const result = {
    courses,
    credits,
    qualityPoints,
    gpa: qualityPoints / credits,
    weightedGpa: weightedPoints / credits
  };
  const priorGpa = inputs.priorGpa;
  const priorCredits = inputs.priorCredits;
  if (!Number.isFinite(priorGpa) || !Number.isFinite(priorCredits) || priorGpa < 0 || priorGpa > 5 || priorCredits < 0 || priorCredits > 1e4) {
    throw new ToolError(s20.priorRange);
  }
  if (priorCredits > 0) {
    const current = inputs.weighted ? weightedPoints : qualityPoints;
    const total = priorCredits + credits;
    result.cumulative = { gpa: (priorGpa * priorCredits + current) / total, credits: total };
  }
  return result;
}
var twoPlaces = (value) => formatFixed(value, 2);
function calculate16(inputs) {
  const result = gpa(inputs);
  const headline = inputs.weighted ? result.weightedGpa : result.gpa;
  const credits = formatNumber(result.credits, 2);
  const stats = [
    {
      label: inputs.weighted ? s20.weightedGpa : s20.gpa,
      value: twoPlaces(headline),
      hint: s20.exact(formatFixed(headline, 3))
    }
  ];
  if (inputs.weighted) {
    stats.push({
      label: s20.unweighted,
      value: twoPlaces(result.gpa),
      hint: s20.exact(formatFixed(result.gpa, 3))
    });
  }
  if (result.cumulative) {
    stats.push({
      label: s20.cumulative,
      value: twoPlaces(result.cumulative.gpa),
      hint: s20.cumulativeHint(formatNumber(result.cumulative.credits, 2))
    });
  }
  stats.push(
    { label: s20.credits, value: credits, hint: "" },
    { label: s20.qualityPoints, value: formatNumber(headline * result.credits, 2), hint: "" }
  );
  const sections = [
    { kind: "stats", stats: stats.map(({ hint, ...rest }) => hint ? { ...rest, hint } : rest) },
    {
      kind: "table",
      title: s20.tableTitle,
      columns: [s20.columnCourse, s20.columnGrade, s20.columnCredits, s20.columnPoints, s20.columnQuality],
      numeric: [2, 3, 4],
      rows: result.courses.map((course) => {
        const counted = course.points !== void 0 && course.credits > 0;
        const points = course.points ?? 0;
        const shownPoints = course.points === void 0 ? s20.notCounted : inputs.weighted && course.bonus > 0 ? s20.withBonus(formatFixed(points, 1), formatFixed(course.bonus, 1)) : formatFixed(points, 1);
        const earned = (points + (inputs.weighted ? course.bonus : 0)) * course.credits;
        return [
          course.name || s20.courseNumber(course.line),
          course.grade,
          formatNumber(course.credits, 2),
          shownPoints,
          counted ? formatNumber(earned, 2) : s20.notCounted
        ];
      })
    }
  ];
  if (inputs.scale === "percent")
    sections.push({ kind: "note", tone: "info", text: s20.percentNote });
  if (result.courses.some((course) => course.points === void 0)) {
    sections.push({ kind: "note", tone: "info", text: s20.passNote });
  }
  return {
    summary: { tone: "ok", text: s20.summary(twoPlaces(headline), credits) },
    sections
  };
}

// ../../../eaglekit/src/tools/calc/gpa-calculator/options.ts
var fields16 = {
  courses: field.text(s20.courses, s20.sampleCourses, {
    multiline: true,
    placeholder: s20.coursesPlaceholder,
    help: s20.coursesHelp,
    maxLength: 1e4
  }),
  scale: field.select(
    s20.scale,
    { us4: s20.scaleUs4, us43: s20.scaleUs43, percent: s20.scalePercent },
    "us4"
  ),
  weighted: field.toggle(s20.weighted, false, { help: s20.weightedHelp }),
  priorGpa: field.number(s20.priorGpa, 0, { min: 0, max: 5, step: 0.01, help: s20.priorGpaHelp }),
  priorCredits: field.number(s20.priorCredits, 0, { min: 0, max: 1e4, step: 1 })
};

// ../../../eaglekit/src/engines/rational-matrix/polynomial.ts
var ZERO2 = rational(0n);
function trim(p) {
  let end = p.length;
  while (end > 0 && p[end - 1]?.num === 0n) end--;
  return p.slice(0, end);
}
function degree(p) {
  return trim(p).length - 1;
}
function lead(p) {
  return p[p.length - 1] ?? ZERO2;
}
function derivative(p) {
  return trim(p.slice(1).map((c, i) => multiply(c, rational(BigInt(i + 1)))));
}
function subtractPoly(a, b) {
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    out.push(subtract(a[i] ?? ZERO2, b[i] ?? ZERO2));
  }
  return trim(out);
}
function divMod(a, b) {
  const divisor = trim(b);
  let remainder = trim(a);
  if (divisor.length === 0) throw new RangeError("polynomial division by zero");
  const quotient = Array.from(
    { length: Math.max(0, remainder.length - divisor.length + 1) },
    () => ZERO2
  );
  while (remainder.length >= divisor.length) {
    const shift = remainder.length - divisor.length;
    const factor = divide(lead(remainder), lead(divisor));
    quotient[shift] = factor;
    const next = remainder.slice();
    divisor.forEach((c, i) => {
      next[i + shift] = subtract(next[i + shift] ?? ZERO2, multiply(factor, c));
    });
    remainder = trim(next);
  }
  return { quotient: trim(quotient), remainder };
}
function monic(p) {
  const t = trim(p);
  const l = lead(t);
  return t.map((c) => divide(c, l));
}
function gcdPoly(a, b) {
  let x = trim(a);
  let y = trim(b);
  while (y.length > 0) [x, y] = [y, divMod(x, y).remainder];
  return x.length === 0 ? x : monic(x);
}
function squareFree(p) {
  const f = monic(p);
  const out = [];
  if (degree(f) < 1) return out;
  const fPrime = derivative(f);
  const a0 = gcdPoly(f, fPrime);
  let b = divMod(f, a0).quotient;
  let c = divMod(fPrime, a0).quotient;
  let d = subtractPoly(c, derivative(b));
  for (let i = 1; degree(b) >= 1; i++) {
    const a = d.length === 0 ? monic(b) : gcdPoly(b, d);
    if (degree(a) >= 1) out.push({ factor: a, multiplicity: i });
    b = divMod(b, a).quotient;
    c = divMod(d, a).quotient;
    d = subtractPoly(c, derivative(b));
  }
  return out;
}
function sign(r) {
  return r.num > 0n ? 1 : r.num < 0n ? -1 : 0;
}
function signChanges(signs) {
  let changes = 0;
  let previous = 0;
  for (const value of signs) {
    if (value === 0) continue;
    if (previous !== 0 && value !== previous) changes++;
    previous = value;
  }
  return changes;
}
function countRealRoots(p) {
  const live = sturmChain(p);
  const atPlus = live.map((q) => sign(lead(q)));
  const atMinus = live.map((q) => sign(lead(q)) * (degree(q) % 2 === 0 ? 1 : -1));
  return signChanges(atMinus) - signChanges(atPlus);
}
function countNegativeRoots(p) {
  let q = trim(p);
  while (q.length > 1 && q[0]?.num === 0n) q = q.slice(1);
  const live = sturmChain(q);
  const atZero = live.map((r) => sign(r[0] ?? ZERO2));
  const atMinus = live.map((r) => sign(lead(r)) * (degree(r) % 2 === 0 ? 1 : -1));
  return signChanges(atMinus) - signChanges(atZero);
}
function sturmChain(p) {
  const chain = [trim(p), derivative(p)];
  for (; ; ) {
    const previous = chain[chain.length - 2] ?? [];
    const current = chain[chain.length - 1] ?? [];
    if (current.length === 0) break;
    const r = divMod(previous, current).remainder;
    if (r.length === 0) break;
    chain.push(r.map((c) => rational(-c.num, c.den)));
  }
  return chain.filter((q) => q.length > 0);
}

// ../../../eaglekit/src/engines/rational-matrix/roots.ts
function bitLength(n) {
  return n === 0n ? 0 : abs(n).toString(2).length;
}
function toDouble(r) {
  const excess = Math.max(bitLength(r.num), bitLength(r.den)) - 1e3;
  if (excess <= 0) return Number(r.num) / Number(r.den);
  const shift = BigInt(excess);
  return Number(r.num >> shift) / Number(r.den >> shift);
}
function times2(r, power4) {
  return power4 >= 0 ? rational(r.num << BigInt(power4), r.den) : rational(r.num, r.den << BigInt(-power4));
}
function cmul(a, b) {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
function cdiv(a, b) {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}
function horner(coefficients, z) {
  let value = { re: 0, im: 0 };
  let slope = { re: 0, im: 0 };
  for (let i = coefficients.length - 1; i >= 0; i--) {
    slope = { re: cmul(slope, z).re + value.re, im: cmul(slope, z).im + value.im };
    const next = cmul(value, z);
    value = { re: next.re + (coefficients[i] ?? 0), im: next.im };
  }
  return { value, slope };
}
function aberth(coefficients) {
  const n = coefficients.length - 1;
  const z = Array.from({ length: n }, (_, k) => {
    const angle = 2 * Math.PI * k / n + 0.4;
    return { re: Math.cos(angle), im: Math.sin(angle) };
  });
  for (let iteration = 0; iteration < 800; iteration++) {
    let largest = 0;
    for (let k = 0; k < n; k++) {
      const zk = z[k];
      const { value, slope } = horner(coefficients, zk);
      if (value.re === 0 && value.im === 0) continue;
      const ratio = cdiv(value, slope);
      let sum = { re: 0, im: 0 };
      for (let j = 0; j < n; j++) {
        if (j === k) continue;
        const zj = z[j];
        const inv = cdiv({ re: 1, im: 0 }, { re: zk.re - zj.re, im: zk.im - zj.im });
        sum = { re: sum.re + inv.re, im: sum.im + inv.im };
      }
      const rs = cmul(ratio, sum);
      const step = cdiv(ratio, { re: 1 - rs.re, im: -rs.im });
      if (!Number.isFinite(step.re) || !Number.isFinite(step.im)) continue;
      z[k] = { re: zk.re - step.re, im: zk.im - step.im };
      largest = Math.max(largest, Math.hypot(step.re, step.im) / (1 + Math.hypot(zk.re, zk.im)));
    }
    if (largest < 1e-16) break;
  }
  return z;
}
function convergents(x, limit = 40) {
  const out = [];
  let [h0, h1, k0, k1] = [0n, 1n, 1n, 0n];
  let value = x;
  for (let i = 0; i < limit && Number.isFinite(value); i++) {
    const a = Math.floor(value);
    const big = BigInt(a);
    [h0, h1] = [h1, big * h1 + h0];
    [k0, k1] = [k1, big * k1 + k0];
    out.push(rational(h1, k1));
    const fraction2 = value - a;
    if (fraction2 < 1e-18 || k1 > 10n ** 15n) break;
    value = 1 / fraction2;
  }
  return out;
}
function candidates(x, limit = 40) {
  const tolerance = 1e-8 * (1 + Math.abs(x));
  return convergents(x, limit).filter((r) => Math.abs(toDouble(r) - x) <= tolerance);
}
function wholeCoefficients(p) {
  const scale = p.reduce((l, c) => lcm(l, c.den), 1n) || 1n;
  return p.map((c) => c.num * scale / c.den);
}
function homogeneous(c, a, b) {
  const n = c.length - 1;
  let value = 0n;
  let slope = 0n;
  let aPower = 1n;
  let lower = 1n;
  const bPowers = [1n];
  for (let i = 1; i <= n; i++) bPowers.push(bPowers[i - 1] * b);
  for (let i = 0; i <= n; i++) {
    const ci = c[i];
    value += ci * aPower * bPowers[n - i];
    if (i >= 1) {
      slope += BigInt(i) * ci * lower * bPowers[n - i];
      lower = aPower;
    }
    aPower *= a;
  }
  return { value, slope };
}
function polishReal(c, x) {
  let value = x;
  for (let i = 0; i < 2; i++) {
    const r = fromNumber(value);
    const { value: v, slope: d } = homogeneous(c, r.num, r.den);
    if (d === 0n) break;
    const next = toDouble(rational(r.num * d - v, r.den * d));
    if (!Number.isFinite(next)) break;
    value = next;
  }
  return value;
}
function exactReal(c, x) {
  return candidates(x).find((r) => homogeneous(c, r.num, r.den).value === 0n);
}
function complexZero(c, x, y, b) {
  let re = 0n;
  let im = 0n;
  let bPower = 1n;
  for (let i = c.length - 1; i >= 0; i--) {
    [re, im] = [re * x - im * y, re * y + im * x];
    re += c[i] * bPower;
    bPower *= b;
  }
  return re === 0n && im === 0n;
}
function exactComplex(c, z) {
  for (const re of candidates(z.re)) {
    for (const im of candidates(z.im)) {
      if (im.num === 0n) continue;
      const b = re.den * im.den;
      if (complexZero(c, re.num * im.den, im.num * re.den, b)) return { re, im };
    }
  }
  return void 0;
}
var ZERO3 = rational(0n);
function pureImaginaryPairs(p) {
  const even = p.filter((_, i) => i % 2 === 0);
  const odd = p.filter((_, i) => i % 2 === 1);
  const common = gcdPoly(even, odd);
  return degree(common) < 1 ? 0 : countNegativeRoots(common);
}
function rootsOf(poly, exact = true) {
  const p = monic(poly);
  const n = degree(p);
  if (n < 1) return [];
  if (n === 1) {
    const x = rational(-p[0].num, p[0].den);
    return [{ re: toDouble(x), im: 0, exactRe: x }];
  }
  let bound = 0;
  for (let k = 1; k <= n; k++) {
    const c = p[n - k];
    if (c.num === 0n) continue;
    const log2 = (Math.log2(Math.abs(toDouble(c))) || 0) / k;
    bound = Math.max(bound, log2);
  }
  const e = Math.ceil(bound) + 1;
  const scaled = p.map((c, i) => toDouble(times2(c, (i - n) * e)));
  const found = aberth(scaled).map((z) => ({ re: z.re * 2 ** e, im: z.im * 2 ** e }));
  const whole3 = wholeCoefficients(p);
  const realCount = exact ? countRealRoots(p) : found.filter((z) => Math.abs(z.im) <= 1e-8 * (1 + Math.abs(z.re))).length;
  found.sort((a, b) => Math.abs(a.im) - Math.abs(b.im));
  const reals = found.slice(0, realCount).map((z) => {
    const exact2 = exactReal(whole3, z.re);
    return exact2 ? { re: toDouble(exact2), im: 0, exactRe: exact2 } : { re: polishReal(whole3, z.re), im: 0 };
  });
  reals.sort((a, b) => a.re - b.re);
  const nonReal = found.slice(realCount).sort((a, b) => b.im - a.im);
  const upper = nonReal.slice(0, nonReal.length / 2);
  const lower = nonReal.slice(nonReal.length / 2);
  const pairs = upper.map((a) => {
    let best = 0;
    lower.forEach((b2, j) => {
      const mate = lower[best];
      if (Math.hypot(b2.re - a.re, b2.im + a.im) < Math.hypot(mate.re - a.re, mate.im + a.im))
        best = j;
    });
    const b = lower.splice(best, 1)[0] ?? { re: a.re, im: -a.im };
    return { re: (a.re + b.re) / 2, im: (a.im - b.im) / 2 };
  });
  const imaginaryCount = exact ? pureImaginaryPairs(p) : 0;
  const byRealShare = pairs.slice().sort(
    (a, b) => Math.abs(a.re) / Math.hypot(a.re, a.im) - Math.abs(b.re) / Math.hypot(b.re, b.im)
  );
  for (const z of byRealShare.slice(0, imaginaryCount)) z.re = 0;
  pairs.sort((a, b) => a.re - b.re || a.im - b.im);
  const complex = [];
  for (const z of pairs) {
    const exact2 = exactComplex(whole3, z);
    if (exact2) {
      const re = toDouble(exact2.re);
      const im = Math.abs(toDouble(exact2.im));
      const exactIm = exact2.im.num < 0n ? rational(-exact2.im.num, exact2.im.den) : exact2.im;
      complex.push(
        { re, im, exactRe: exact2.re, exactIm },
        { re, im: -im, exactRe: exact2.re, exactIm: rational(-exactIm.num, exactIm.den) }
      );
    } else if (z.re === 0) {
      complex.push({ ...z, exactRe: ZERO3 }, { re: 0, im: -z.im, exactRe: ZERO3 });
    } else {
      complex.push(z, { re: z.re, im: -z.im });
    }
  }
  return [...reals, ...complex];
}

// ../../../eaglekit/src/engines/rational-matrix/strings.ts
var s21 = defineStrings("engines/rational-matrix", {
  empty: "Enter a matrix: one row per line, with the entries separated by spaces or commas.",
  tooManyRows: (max) => `A matrix can have at most ${max} rows.`,
  tooManyColumns: (max) => `A matrix can have at most ${max} columns.`,
  ragged: (row, found, expected) => `Row ${row} has ${pluralize(found, "entry", "entries")}, but row 1 has ${expected}. Every row needs the same number of entries.`,
  badEntry: (row, column, text) => `Row ${row}, column ${column}: \u201C${text}\u201D is not a number or a fraction.`,
  entryForms: "Write whole numbers (7), decimals (0.75) or fractions (3/4), with no spaces inside a number.",
  entryTooLarge: (row, column, digits2) => `Row ${row}, column ${column} has too many digits. Keep each numerator and denominator to ${digits2} digits.`,
  sizeMismatch: (ar, ac, br, bc) => `Both matrices must be the same size; these are ${ar}\xD7${ac} and ${br}\xD7${bc}.`,
  productMismatch: (aColumns, bRows) => `To multiply A \xD7 B, A needs as many columns as B has rows; A has ${aColumns} and B has ${bRows}.`,
  notSquare: (rows, columns) => `This needs a square matrix, with as many rows as columns; this one is ${rows}\xD7${columns}.`,
  singular: "This matrix has no inverse: its determinant is 0."
});

// ../../../eaglekit/src/engines/rational-matrix/index.ts
var MAX_DIMENSION = 10;
var MAX_ENTRY_DIGITS = 15;
var ZERO4 = rational(0n);
var ONE2 = rational(1n);
function negate(r) {
  return rational(-r.num, r.den);
}
function isZero(r) {
  return r.num === 0n;
}
function parseEntry(text, row, column) {
  let value;
  try {
    value = parseRational(text, 64);
  } catch (error) {
    if (!isToolError(error)) throw error;
    throw new ToolError(
      s21.badEntry(row, column, text.length > 24 ? `${text.slice(0, 24)}\u2026` : text),
      {
        detail: s21.entryForms
      }
    );
  }
  const digits2 = (n) => (n < 0n ? -n : n).toString().length;
  if (digits2(value.num) > MAX_ENTRY_DIGITS || digits2(value.den) > MAX_ENTRY_DIGITS) {
    throw new ToolError(s21.entryTooLarge(row, column, MAX_ENTRY_DIGITS));
  }
  return value;
}
function parseMatrix(text, maxDimension = MAX_DIMENSION) {
  const lines = text.replace(/\]\s*[,;]?\s*\[/g, "\n").replace(/[[\](){}|│]/g, " ").split(/[\n;]+/).map((line) => line.trim()).filter((line) => line !== "");
  if (lines.length === 0) throw new ToolError(s21.empty);
  if (lines.length > maxDimension) throw new ToolError(s21.tooManyRows(maxDimension));
  const rows = lines.map((line, i) => {
    const cells = line.split(/[\s,]+/).filter((cell) => cell !== "");
    if (cells.length > maxDimension) throw new ToolError(s21.tooManyColumns(maxDimension));
    return cells.map((cell, j) => parseEntry(cell, i + 1, j + 1));
  });
  const width = rows[0]?.length ?? 0;
  rows.forEach((row, i) => {
    if (row.length !== width) throw new ToolError(s21.ragged(i + 1, row.length, width));
  });
  return rows;
}
function size(m) {
  return { rows: m.length, columns: m[0]?.length ?? 0 };
}
function at(m, i, j) {
  return m[i]?.[j] ?? ZERO4;
}
function requireSquare(m) {
  const { rows, columns } = size(m);
  if (rows !== columns) throw new ToolError(s21.notSquare(rows, columns));
  return rows;
}
function requireSameSize(a, b) {
  const x = size(a);
  const y = size(b);
  if (x.rows !== y.rows || x.columns !== y.columns) {
    throw new ToolError(s21.sizeMismatch(x.rows, x.columns, y.rows, y.columns));
  }
}
function identity(n) {
  return Array.from(
    { length: n },
    (_, i) => Array.from({ length: n }, (_2, j) => i === j ? ONE2 : ZERO4)
  );
}
function addMatrices(a, b) {
  requireSameSize(a, b);
  return a.map((row, i) => row.map((x, j) => add(x, at(b, i, j))));
}
function subtractMatrices(a, b) {
  requireSameSize(a, b);
  return a.map((row, i) => row.map((x, j) => subtract(x, at(b, i, j))));
}
function scaleMatrix(m, k) {
  return m.map((row) => row.map((x) => multiply(x, k)));
}
function multiplyMatrices(a, b) {
  const x = size(a);
  const y = size(b);
  if (x.columns !== y.rows) throw new ToolError(s21.productMismatch(x.columns, y.rows));
  return a.map(
    (row) => Array.from(
      { length: y.columns },
      (_, j) => row.reduce((sum, value, k) => add(sum, multiply(value, at(b, k, j))), ZERO4)
    )
  );
}
function transpose(m) {
  const { rows, columns } = size(m);
  return Array.from(
    { length: columns },
    (_, j) => Array.from({ length: rows }, (_2, i) => at(m, i, j))
  );
}
function trace(m) {
  const n = requireSquare(m);
  let sum = ZERO4;
  for (let i = 0; i < n; i++) sum = add(sum, at(m, i, i));
  return sum;
}
function copy(m) {
  return m.map((row) => row.slice());
}
function rref(input, options = {}) {
  const m = copy(input);
  const { rows, columns: width } = size(m);
  const columns = Math.min(options.columns ?? width, width);
  const steps = [];
  const pivots = [];
  const log = (step) => {
    if (options.record) steps.push({ ...step, matrix: copy(m) });
  };
  let r = 0;
  for (let c = 0; c < columns && r < rows; c++) {
    let pick = -1;
    for (let i = r; i < rows; i++) {
      const value = at(m, i, c);
      if (isZero(value)) continue;
      if (pick === -1) pick = i;
      if (value.den === 1n && (value.num === 1n || value.num === -1n)) {
        pick = i;
        break;
      }
    }
    if (pick === -1) continue;
    if (pick !== r) {
      [m[r], m[pick]] = [m[pick], m[r]];
      log({ kind: "swap", a: r, b: pick });
    }
    const pivot = at(m, r, c);
    if (!(pivot.num === 1n && pivot.den === 1n)) {
      const factor = divide(ONE2, pivot);
      m[r] = m[r].map((x) => multiply(x, factor));
      log({ kind: "scale", row: r, factor });
    }
    for (let i = 0; i < rows; i++) {
      const value = at(m, i, c);
      if (i === r || isZero(value)) continue;
      const factor = negate(value);
      const source = m[r];
      m[i] = m[i].map((x, j) => add(x, multiply(factor, source[j] ?? ZERO4)));
      log({ kind: "addMultiple", target: i, source: r, factor });
    }
    pivots.push(c);
    r++;
  }
  return { matrix: m, pivots, steps };
}
function rank(m) {
  return rref(m).pivots.length;
}
function wholeNumbers(m) {
  const scale = m.reduce((l, row) => row.reduce((acc, x) => lcm(acc, x.den), l), 1n) || 1n;
  return { b: m.map((row) => row.map((x) => x.num * scale / x.den)), scale };
}
function determinant(input) {
  const n = requireSquare(input);
  const { b, scale } = wholeNumbers(input);
  const get = (i, j) => b[i]?.[j] ?? 0n;
  let sign2 = 1n;
  let previous = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (get(k, k) === 0n) {
      let pick = -1;
      for (let i = k + 1; i < n; i++) {
        if (get(i, k) !== 0n) {
          pick = i;
          break;
        }
      }
      if (pick === -1) return ZERO4;
      [b[k], b[pick]] = [b[pick], b[k]];
      sign2 = -sign2;
    }
    const pivot = get(k, k);
    for (let i = k + 1; i < n; i++) {
      const row = b[i];
      const lead2 = get(i, k);
      for (let j = k + 1; j < n; j++) row[j] = (get(i, j) * pivot - lead2 * get(k, j)) / previous;
      row[k] = 0n;
    }
    previous = pivot;
  }
  return rational(sign2 * get(n - 1, n - 1), scale ** BigInt(n));
}
function inverse(m) {
  const n = requireSquare(m);
  const id = identity(n);
  const augmented = m.map((row, i) => [...row, ...id[i]]);
  const reduced = rref(augmented, { columns: n });
  if (reduced.pivots.length < n) throw new ToolError(s21.singular);
  return reduced.matrix.map((row) => row.slice(n));
}
function power3(m, k) {
  const n = requireSquare(m);
  const { b, scale } = wholeNumbers(m);
  const times = (x, y) => x.map(
    (row) => Array.from(
      { length: n },
      (_, j) => row.reduce((sum, value, i) => sum + value * (y[i]?.[j] ?? 0n), 0n)
    )
  );
  let result = Array.from(
    { length: n },
    (_, i) => Array.from({ length: n }, (_2, j) => i === j ? 1n : 0n)
  );
  let base = b;
  for (let e = k; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = times(result, base);
    if (e > 1) base = times(base, base);
  }
  const divisor = scale ** BigInt(k);
  return result.map((row) => row.map((x) => reduceOver(x, scale, divisor)));
}
function reduceOver(x, s38, d) {
  let num = x;
  let den = d;
  for (; ; ) {
    const common = gcd2(s38, num % s38);
    const shared = gcd2(common, den % common);
    if (shared === 1n) break;
    num /= shared;
    den /= shared;
  }
  return { num, den };
}
function nullSpace(m) {
  const { columns } = size(m);
  const { matrix, pivots } = rref(m);
  const free = Array.from({ length: columns }, (_, j) => j).filter((j) => !pivots.includes(j));
  return free.map((f) => {
    const v = Array.from({ length: columns }, (_, j) => j === f ? ONE2 : ZERO4);
    pivots.forEach((p, row) => {
      v[p] = negate(at(matrix, row, f));
    });
    return integerVector(v);
  });
}
function integerVector(v) {
  const denominators = v.reduce((l, x) => lcm(l, x.den), 1n) || 1n;
  const whole3 = v.map((x) => x.num * denominators / x.den);
  const divisor = whole3.reduce((g, x) => gcd2(g, x), 0n) || 1n;
  const first = whole3.find((x) => x !== 0n) ?? 1n;
  const sign2 = first < 0n ? -1n : 1n;
  return whole3.map((x) => rational(sign2 * x / divisor));
}
function characteristicPolynomial(m) {
  const n = requireSquare(m);
  const { b, scale } = wholeNumbers(m);
  const times = (x, y) => x.map(
    (row) => Array.from(
      { length: n },
      (_, j) => row.reduce((sum, value, k) => sum + value * (y[k]?.[j] ?? 0n), 0n)
    )
  );
  const c = Array.from({ length: n + 1 }, () => 0n);
  c[n] = 1n;
  let current = b.map((row) => row.map(() => 0n));
  for (let k = 1; k <= n; k++) {
    const add2 = c[n - k + 1] ?? 0n;
    current = times(b, current).map((row, i) => row.map((x, j) => i === j ? x + add2 : x));
    const product = times(b, current);
    let tr = 0n;
    for (let i = 0; i < n; i++) tr += product[i]?.[i] ?? 0n;
    c[n - k] = -tr / BigInt(k);
  }
  return c.map((x, i) => rational(x, scale ** BigInt(n - i)));
}
var EXACT_DIGIT_BUDGET = 150;
function eigenvalues(m) {
  requireSquare(m);
  const p = trim(characteristicPolynomial(m));
  const out = [];
  const length = (n) => (n < 0n ? -n : n).toString().length;
  const largest = Math.max(...p.map((c) => length(c.num) + length(c.den)));
  if (largest > EXACT_DIGIT_BUDGET) {
    for (const root2 of rootsOf(p, false)) out.push({ ...root2, multiplicity: 1, ungrouped: true });
  } else {
    for (const { factor, multiplicity } of squareFree(p)) {
      if (degree(factor) < 1) continue;
      for (const root2 of rootsOf(factor)) out.push({ ...root2, multiplicity });
    }
  }
  return out.sort((a, b) => {
    const aReal = a.im === 0 ? 0 : 1;
    const bReal = b.im === 0 ? 0 : 1;
    return aReal - bReal || a.re - b.re || b.im - a.im;
  });
}
function formatEntry(r, style, places = 6) {
  return style === "fraction" ? formatFraction(r) : toDecimalString(r, places);
}
function formatMatrix(m, style = "fraction", options = {}) {
  const cells = m.map((row) => row.map((x) => formatEntry(x, style, options.places)));
  const widths = (cells[0] ?? []).map(
    (_, j) => Math.max(...cells.map((row) => (row[j] ?? "").length))
  );
  return cells.map((row) => {
    const parts = row.map((cell, j) => cell.padStart(widths[j] ?? 0));
    if (options.bar !== void 0 && options.bar > 0 && options.bar < parts.length) {
      return `[ ${parts.slice(0, options.bar).join("  ")} | ${parts.slice(options.bar).join("  ")} ]`;
    }
    return `[ ${parts.join("  ")} ]`;
  }).join("\n");
}

// ../../../eaglekit/src/tools/calc/matrix-calculator/strings.ts
var s22 = defineStrings("calc/matrix-calculator", {
  operation: "Operation",
  opAdd: "A + B",
  opSubtract: "A \u2212 B",
  opMultiply: "A \xD7 B",
  opTranspose: "Transpose of A",
  opInverse: "Inverse of A",
  opDeterminant: "Determinant of A",
  opRank: "Rank of A",
  opEigen: "Eigenvalues of A",
  opPower: "A to a power",
  matrixA: "Matrix A",
  matrixB: "Matrix B",
  matrixHelp: "One row per line; separate entries with spaces or commas. Fractions like 3/4 work.",
  matrixPlaceholder: "1 2\n3 4",
  exponent: "Power",
  exponentHelp: "A whole number from 0 to 20. A\u2070 is the identity matrix.",
  style: "Show numbers as",
  fractions: "Fractions",
  decimals: "Decimals",
  inputTitle: "Matrices",
  resultTitle: "Result",
  inMatrix: (name) => `Matrix ${name} could not be read.`,
  badExponent: (max) => `Enter a whole-number power from 0 to ${max}.`,
  result: "Result",
  size: "Size",
  sizeValue: (rows, columns) => `${rows} \xD7 ${columns}`,
  determinant: "Determinant",
  rank: "Rank",
  nullity: "Nullity",
  trace: "Trace",
  fullRank: "Full rank: the rows are linearly independent.",
  notFullRank: (rank2, rows, columns) => `Rank ${rank2} is below the full rank of ${Math.min(rows, columns)} for a ${rows} \xD7 ${columns} matrix, so its rows (and columns) are linearly dependent.`,
  invertible: "The determinant is not 0, so A has an inverse.",
  singular: "The determinant is 0: A is singular and has no inverse.",
  roundedNote: (places) => `Decimals are rounded to ${places} places; the calculation itself is exact.`,
  summaryMatrix: (rows, columns) => `The result is a ${rows} \xD7 ${columns} matrix.`,
  summaryDeterminant: (value) => `det(A) = ${value}`,
  summaryRank: (rank2) => `rank(A) = ${rank2}`,
  summaryEigen: (count) => count === 1 ? "A has 1 distinct eigenvalue." : `A has ${count} distinct eigenvalues.`,
  summaryEigenAll: (count) => `A has ${count} eigenvalues, counted with multiplicity.`,
  summaryInverse: "A\u207B\xB9 found exactly.",
  characteristic: "Characteristic polynomial",
  characteristicLabel: "det(\u03BBI \u2212 A)",
  eigenvalue: "Eigenvalue \u03BB",
  multiplicity: "Multiplicity",
  form: "Form",
  exact: "Exact",
  rounded: "Rounded to 15 digits",
  eigenvector: "Eigenvectors",
  noVector: "Not shown for non-rational values",
  eigenTitle: "Eigenvalues",
  eigenNote: "Rational eigenvalues are exact, and their eigenvectors are given as whole numbers. Irrational and complex eigenvalues are rounded to 15 significant digits.",
  approxNote: "The characteristic polynomial has very long coefficients here, so the eigenvalues were found numerically; a repeated eigenvalue is listed once per occurrence."
});

// ../../../eaglekit/src/tools/calc/matrix-calculator/options.ts
var MAX_LENGTH2 = 4e3;
var MAX_POWER = 20;
var usesB = (v) => v.operation === "add" || v.operation === "subtract" || v.operation === "multiply";
var fields17 = {
  operation: field.select(
    s22.operation,
    {
      add: s22.opAdd,
      subtract: s22.opSubtract,
      multiply: s22.opMultiply,
      transpose: s22.opTranspose,
      inverse: s22.opInverse,
      determinant: s22.opDeterminant,
      rank: s22.opRank,
      eigen: s22.opEigen,
      power: s22.opPower
    },
    "multiply"
  ),
  a: field.text(s22.matrixA, "2 -1 0\n-1 2 -1\n0 -1 2", {
    multiline: true,
    mono: true,
    maxLength: MAX_LENGTH2,
    placeholder: s22.matrixPlaceholder,
    help: s22.matrixHelp
  }),
  b: field.text(s22.matrixB, "1 0 2\n0 1 0\n3 0 1", {
    multiline: true,
    mono: true,
    maxLength: MAX_LENGTH2,
    placeholder: s22.matrixPlaceholder,
    when: usesB
  }),
  exponent: field.number(s22.exponent, 2, {
    min: 0,
    max: MAX_POWER,
    step: 1,
    help: s22.exponentHelp,
    when: (v) => v.operation === "power"
  }),
  style: field.segmented(s22.style, { fraction: s22.fractions, decimal: s22.decimals }, "fraction")
};

// ../../../eaglekit/src/tools/calc/matrix-calculator/logic.ts
var PLACES = 6;
function read2(text, name) {
  try {
    return parseMatrix(text);
  } catch (error) {
    if (!isToolError(error)) throw error;
    throw new ToolError(s22.inMatrix(name), { detail: error.message });
  }
}
function formatPolynomial(coefficients, variable = "\u03BB") {
  const terms = [];
  for (let i = coefficients.length - 1; i >= 0; i--) {
    const c = coefficients[i];
    if (c.num === 0n) continue;
    const negative = c.num < 0n;
    const magnitude = formatFraction(rational(negative ? -c.num : c.num, c.den));
    const power4 = i === 0 ? "" : i === 1 ? variable : `${variable}${superscript(i)}`;
    const body = i === 0 ? magnitude : magnitude === "1" ? power4 : `${magnitude}${power4}`;
    if (terms.length === 0) terms.push(negative ? `\u2212${body}` : body);
    else terms.push(negative ? `\u2212 ${body}` : `+ ${body}`);
  }
  return terms.length === 0 ? "0" : terms.join(" ");
}
function formatEigenvalue(e, style) {
  if (e.exactRe && e.im === 0) return formatEntry(e.exactRe, style, PLACES);
  if (e.exactRe && e.exactIm) {
    const negative = e.exactIm.num < 0n;
    const magnitude = rational(negative ? -e.exactIm.num : e.exactIm.num, e.exactIm.den);
    const im = magnitude.num === 1n && magnitude.den === 1n ? "" : formatEntry(magnitude, style, PLACES);
    const imaginary = `${im}i`;
    if (e.exactRe.num === 0n) return negative ? `\u2212${imaginary}` : imaginary;
    return `${formatEntry(e.exactRe, style, PLACES)} ${negative ? "\u2212" : "+"} ${imaginary}`;
  }
  return formatComplex(e.re, e.im);
}
function vectorText(v) {
  return `(${v.map(formatFraction).join(", ")})`;
}
function matrixSections(m, style) {
  const { rows, columns } = size(m);
  const sections = [
    { kind: "code", title: s22.result, text: formatMatrix(m, style, { places: PLACES }) },
    { kind: "stats", stats: [{ label: s22.size, value: s22.sizeValue(rows, columns) }] }
  ];
  if (style === "decimal")
    sections.push({ kind: "note", tone: "info", text: s22.roundedNote(PLACES) });
  return sections;
}
function matrixReadout(m, style, extra = []) {
  const { rows, columns } = size(m);
  return {
    summary: { tone: "ok", text: s22.summaryMatrix(rows, columns) },
    sections: [...matrixSections(m, style), ...extra]
  };
}
function eigenReadout(a, style) {
  const values = eigenvalues(a);
  const n = size(a).rows;
  const rows = values.map((e) => {
    let vectors = s22.noVector;
    if (e.exactRe && e.im === 0) {
      const shifted = subtractMatrices(a, scaleMatrix(identity(n), e.exactRe));
      vectors = nullSpace(shifted).map(vectorText).join(", ");
    }
    return [
      formatEigenvalue(e, style),
      String(e.multiplicity),
      (e.im === 0 ? e.exactRe : e.exactIm) ? s22.exact : s22.rounded,
      vectors
    ];
  });
  const sections = [
    {
      kind: "rows",
      rows: [
        {
          label: s22.characteristicLabel,
          value: formatPolynomial(characteristicPolynomial(a)),
          mono: true,
          copy: true
        }
      ],
      title: s22.characteristic
    },
    {
      kind: "table",
      title: s22.eigenTitle,
      columns: [s22.eigenvalue, s22.multiplicity, s22.form, s22.eigenvector],
      rows,
      numeric: [1]
    },
    { kind: "note", tone: "info", text: s22.eigenNote }
  ];
  if (values.some((e) => e.ungrouped))
    sections.push({ kind: "note", tone: "warn", text: s22.approxNote });
  const ungrouped = values.some((e) => e.ungrouped);
  const summary = ungrouped ? s22.summaryEigenAll(values.length) : s22.summaryEigen(values.length);
  return { summary: { tone: "ok", text: summary }, sections };
}
function calculate17(inputs) {
  const style = inputs.style;
  const a = read2(inputs.a, "A");
  switch (inputs.operation) {
    case "add":
      return matrixReadout(addMatrices(a, read2(inputs.b, "B")), style);
    case "subtract":
      return matrixReadout(subtractMatrices(a, read2(inputs.b, "B")), style);
    case "multiply":
      return matrixReadout(multiplyMatrices(a, read2(inputs.b, "B")), style);
    case "transpose":
      return matrixReadout(transpose(a), style);
    case "power": {
      const k = inputs.exponent;
      if (!Number.isInteger(k) || k < 0 || k > MAX_POWER)
        throw new ToolError(s22.badExponent(MAX_POWER));
      return matrixReadout(power3(a, k), style);
    }
    case "inverse": {
      const det = determinant(a);
      const result = inverse(a);
      return {
        summary: { tone: "ok", text: s22.summaryInverse },
        sections: [
          ...matrixSections(result, style),
          {
            kind: "stats",
            stats: [{ label: s22.determinant, value: formatEntry(det, style, PLACES) }]
          }
        ]
      };
    }
    case "determinant": {
      const det = determinant(a);
      const text = formatEntry(det, style, PLACES);
      const hint = style === "fraction" && det.den !== 1n ? formatEntry(det, "decimal", PLACES) : void 0;
      return {
        summary: { tone: "ok", text: s22.summaryDeterminant(text) },
        sections: [
          {
            kind: "stats",
            stats: [
              { label: s22.determinant, value: text, hint },
              { label: s22.trace, value: formatEntry(trace(a), style, PLACES) },
              { label: s22.rank, value: String(rank(a)) }
            ]
          },
          { kind: "note", tone: "info", text: det.num === 0n ? s22.singular : s22.invertible }
        ]
      };
    }
    case "rank": {
      const r = rank(a);
      const { rows, columns } = size(a);
      return {
        summary: { tone: "ok", text: s22.summaryRank(r) },
        sections: [
          {
            kind: "stats",
            stats: [
              { label: s22.rank, value: String(r) },
              { label: s22.nullity, value: String(columns - r) },
              { label: s22.size, value: s22.sizeValue(rows, columns) }
            ]
          },
          {
            kind: "note",
            tone: "info",
            text: r === Math.min(rows, columns) ? s22.fullRank : s22.notFullRank(r, rows, columns)
          }
        ]
      };
    }
    case "eigen":
      return eigenReadout(a, style);
  }
}

// ../../../eaglekit/src/tools/calc/number-base-converter/limits.ts
var MAX_DIGITS2 = 2e4;

// ../../../eaglekit/src/tools/calc/number-base-converter/strings.ts
var s23 = defineStrings("calc/number-base-converter", {
  number: "Number",
  numberHelp: "A whole number, optionally negative. Spaces and underscores are ignored.",
  from: "Written in",
  binary: "Binary (base 2)",
  octal: "Octal (base 8)",
  decimal: "Decimal (base 10)",
  hexadecimal: "Hexadecimal (base 16)",
  otherBase: "Another base",
  fromBase: "Its base",
  alsoShow: "Also show base",
  alsoShowHelp: "Any base from 2 to 36. Digits above 9 use the letters a to z.",
  uppercase: "Upper-case letters",
  convert: "Convert",
  inEveryBase: "In every base",
  baseN: (base) => `Base ${base}`,
  bitLength: "Bit length",
  digitCount: "Decimal digits",
  enterANumber: "Enter a number to convert.",
  badBase: "The base must be a whole number from 2 to 36.",
  notADigit: (character, base) => `\u201C${character}\u201D is not a digit in base ${base}.`,
  digitsAllowed: (base, last) => base <= 10 ? `Base ${base} uses the digits 0 to ${last}.` : `Base ${base} uses the digits 0 to 9 and the letters a to ${last}, in either case.`,
  tooLong: (limit) => `Numbers of up to ${limit} digits can be converted.`
});

// ../../../eaglekit/src/tools/calc/number-base-converter/logic.ts
var DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
var PREFIXES = { 2: "0b", 8: "0o", 16: "0x" };
function checkBase(base) {
  if (!Number.isInteger(base) || base < 2 || base > 36) throw new ToolError(s23.badBase);
}
function parseInBase(text, base) {
  checkBase(base);
  let body = text.replace(/[\s_]/g, "");
  const negative = body.startsWith("-") || body.startsWith("\u2212");
  if (negative || body.startsWith("+")) body = body.slice(1);
  const prefix = PREFIXES[base];
  if (prefix && body.toLowerCase().startsWith(prefix)) body = body.slice(2);
  if (body === "") throw new ToolError(s23.enterANumber);
  if (body.length > MAX_DIGITS2) throw new ToolError(s23.tooLong(formatNumber(MAX_DIGITS2)));
  for (const character of body) {
    const lower = /[A-Z]/.test(character) ? character.toLowerCase() : character;
    const value = DIGITS.indexOf(lower);
    if (value < 0 || value >= base) {
      throw new ToolError(s23.notADigit(character, base), {
        detail: s23.digitsAllowed(base, DIGITS[base - 1] ?? "")
      });
    }
  }
  let result;
  if (base === 10) result = BigInt(body);
  else if (prefix) result = BigInt(prefix + body);
  else {
    const chunk = Math.floor(53 / Math.log2(base));
    result = 0n;
    for (let start = 0; start < body.length; start += chunk) {
      const piece = body.slice(start, start + chunk);
      result = result * BigInt(base) ** BigInt(piece.length) + BigInt(parseInt(piece, base));
    }
  }
  return negative ? -result : result;
}
function formatInBase(value, base, uppercase = false) {
  checkBase(base);
  const text = value.toString(base);
  return uppercase ? text.toUpperCase() : text;
}
var NAMED2 = [
  [2, s23.binary],
  [8, s23.octal],
  [10, s23.decimal],
  [16, s23.hexadecimal]
];
function calculate18(inputs) {
  const fromBase = inputs.from === "other" ? inputs.fromBase : Number(inputs.from);
  const value = parseInBase(inputs.number, fromBase);
  checkBase(inputs.alsoShow);
  const row = (label, base) => ({
    label,
    value: formatInBase(value, base, inputs.uppercase),
    mono: true,
    copy: true
  });
  const rows = NAMED2.map(([base, label]) => row(label, base));
  if (!NAMED2.some(([base]) => base === inputs.alsoShow)) {
    rows.push(row(s23.baseN(inputs.alsoShow), inputs.alsoShow));
  }
  const magnitude = value < 0n ? -value : value;
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          {
            label: s23.bitLength,
            value: formatNumber(magnitude === 0n ? 0 : magnitude.toString(2).length)
          },
          { label: s23.digitCount, value: formatNumber(magnitude.toString().length) }
        ]
      },
      { kind: "rows", title: s23.inEveryBase, rows }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/number-base-converter/options.ts
var fields18 = {
  number: field.text(s23.number, "255", {
    help: s23.numberHelp,
    mono: true,
    maxLength: MAX_DIGITS2 + 8
  }),
  from: field.select(
    s23.from,
    {
      "2": s23.binary,
      "8": s23.octal,
      "10": s23.decimal,
      "16": s23.hexadecimal,
      other: s23.otherBase
    },
    "10"
  ),
  fromBase: field.number(s23.fromBase, 36, {
    min: 2,
    max: 36,
    step: 1,
    when: (values) => values.from === "other"
  }),
  alsoShow: field.number(s23.alsoShow, 36, { min: 2, max: 36, step: 1, help: s23.alsoShowHelp }),
  uppercase: field.toggle(s23.uppercase, false)
};

// ../../../eaglekit/src/engines/number-words/strings.ts
var s24 = defineStrings("engines/number-words", {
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
  tooLargeDetail: (digits2) => `Whole numbers of up to ${digits2} digits are supported, which reaches the decillions.`,
  tooManyDecimals: (digits2) => `Up to ${digits2} decimal places can be spelled out.`,
  ordinalNeedsWhole: "Only a whole number has an ordinal form.",
  ordinalNeedsWholeDetail: "Ordinals count positions, such as first or twenty-third.",
  ordinalNotNegative: "An ordinal cannot be negative."
});

// ../../../eaglekit/src/engines/number-words/index.ts
var UNITS = s24.units.split(" ");
var TENS = s24.tens.split(" ");
var SCALES = s24.scales.split(" ");
var IRREGULAR = new Map(
  s24.ordinalIrregular.split(" ").map((pair) => pair.split(":"))
);
var MAX_WHOLE_DIGITS = 3 * (SCALES.length + 1);
var MAX_DECIMAL_DIGITS = 100;
function parseNumber(text) {
  const trimmed = text.trim();
  if (trimmed === "") throw new ToolError(s24.enterANumber);
  const cleaned = trimmed.replace(/[\s,_]/g, "").replace(/^−/, "-");
  const match = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(cleaned);
  const wholeDigits = match?.[2] ?? "";
  const fraction2 = match?.[3] ?? "";
  if (!match || wholeDigits === "" && fraction2 === "") {
    throw new ToolError(s24.notANumber(trimmed), { detail: s24.notANumberDetail });
  }
  const significant = wholeDigits.replace(/^0+/, "");
  if (significant.length > MAX_WHOLE_DIGITS) {
    throw new ToolError(s24.tooLarge, { detail: s24.tooLargeDetail(MAX_WHOLE_DIGITS) });
  }
  if (fraction2.length > MAX_DECIMAL_DIGITS) {
    throw new ToolError(s24.tooManyDecimals(MAX_DECIMAL_DIGITS));
  }
  return {
    negative: match[1] === "-",
    whole: BigInt(significant || "0"),
    fraction: fraction2
  };
}
function underHundred(n) {
  if (n < 20) return UNITS[n] ?? "";
  const tens = TENS[Math.floor(n / 10) - 2] ?? "";
  return n % 10 === 0 ? tens : `${tens}-${UNITS[n % 10] ?? ""}`;
}
function underThousand(n, and) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts = [];
  if (hundreds > 0) parts.push(UNITS[hundreds] ?? "", s24.hundred);
  if (rest > 0) {
    if (hundreds > 0 && and) parts.push(s24.and);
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
    throw new ToolError(s24.tooLarge, { detail: s24.tooLargeDetail(MAX_WHOLE_DIGITS) });
  }
  const parts = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group2 = groups[index] ?? 0;
    if (group2 === 0) continue;
    if (index === 0 && and && group2 < 100 && parts.length > 0) parts.push(s24.and);
    parts.push(underThousand(group2, and));
    if (index > 0) parts.push(SCALES[index - 1] ?? "");
  }
  return parts.join(" ");
}
function ordinalOfWord(word) {
  const irregular = IRREGULAR.get(word);
  if (irregular) return irregular;
  if (word.endsWith("y")) return word.slice(0, -1) + s24.ordinalAfterY;
  return word + s24.ordinalSuffix;
}
function toOrdinal(words2) {
  const match = /^(.*?)([a-z]+)$/.exec(words2);
  if (!match) return words2;
  return `${match[1] ?? ""}${ordinalOfWord(match[2] ?? "")}`;
}
function digitsToWords(digits2) {
  return [...digits2].map((digit) => UNITS[Number(digit)] ?? "").join(" ");
}
function numberToWords(text, options = {}) {
  const { negative, whole: whole3, fraction: fraction2 } = parseNumber(text);
  const isZero2 = whole3 === 0n && /^0*$/.test(fraction2);
  if (options.ordinal) {
    if (fraction2 !== "" && !/^0*$/.test(fraction2)) {
      throw new ToolError(s24.ordinalNeedsWhole, { detail: s24.ordinalNeedsWholeDetail });
    }
    if (negative && !isZero2) throw new ToolError(s24.ordinalNotNegative);
    return toOrdinal(wholeToWords(whole3, options));
  }
  const parts = [];
  if (negative && !isZero2) parts.push(s24.minus);
  parts.push(wholeToWords(whole3, options));
  if (fraction2 !== "") parts.push(s24.point, digitsToWords(fraction2));
  return parts.join(" ");
}

// ../../../eaglekit/src/tools/calc/number-to-words/strings.ts
var s25 = defineStrings("calc/number-to-words", {
  number: "Number",
  numberHelp: "Digits, with an optional minus sign and decimal point. Commas are ignored.",
  form: "Form",
  cardinal: "Cardinal (one, two)",
  ordinal: "Ordinal (first, second)",
  style: "Style",
  american: "American",
  british: "British (with \u201Cand\u201D)",
  letterCase: "Letter case",
  lower: "lower case",
  sentence: "Sentence case",
  upper: "UPPER CASE",
  inWords: "In words",
  spelledOut: "Spelled out",
  wordCount: "Words",
  decimalsNote: "Decimals are read digit by digit after \u201Cpoint\u201D, as they are spoken: 3.14 is \u201Cthree point one four\u201D."
});

// ../../../eaglekit/src/tools/calc/number-to-words/logic.ts
function applyCase(words2, letterCase) {
  if (letterCase === "upper") return words2.toUpperCase();
  if (letterCase === "sentence") return words2.charAt(0).toUpperCase() + words2.slice(1);
  return words2;
}
function spell(inputs) {
  const words2 = numberToWords(inputs.number, {
    ordinal: inputs.form === "ordinal",
    and: inputs.style === "uk"
  });
  return applyCase(words2, inputs.letterCase);
}
function calculate19(inputs) {
  const words2 = spell(inputs);
  const sections = [
    {
      kind: "rows",
      title: s25.inWords,
      rows: [
        { label: s25.spelledOut, value: words2, copy: true },
        { label: s25.wordCount, value: String(words2.split(" ").length), mono: true }
      ]
    }
  ];
  if (inputs.form === "cardinal" && inputs.number.includes(".")) {
    sections.push({ kind: "note", tone: "info", text: s25.decimalsNote });
  }
  return { sections };
}

// ../../../eaglekit/src/tools/calc/number-to-words/options.ts
var fields19 = {
  number: field.text(s25.number, "1234.56", {
    help: s25.numberHelp,
    inputMode: "decimal",
    maxLength: 200,
    mono: true
  }),
  form: field.segmented(s25.form, { cardinal: s25.cardinal, ordinal: s25.ordinal }, "cardinal"),
  style: field.segmented(s25.style, { us: s25.american, uk: s25.british }, "us"),
  letterCase: field.select(
    s25.letterCase,
    { lower: s25.lower, sentence: s25.sentence, upper: s25.upper },
    "lower"
  )
};

// ../../../eaglekit/src/engines/decimal-numbers/index.ts
var NUMBER4 = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function readNumber(token) {
  const normal = token.replace(/−/g, "-");
  if (!NUMBER4.test(normal)) return void 0;
  const value = Number(normal);
  return Number.isFinite(value) ? value : void 0;
}

// ../../../eaglekit/src/tools/calc/ohms-law/strings.ts
var s26 = defineStrings("calc/ohms-law", {
  voltage: "Voltage (V)",
  current: "Current (A)",
  resistance: "Resistance (\u03A9)",
  power: "Power (W)",
  voltageHelp: "In volts. Prefixes work: 250m, 3.3, 1.2k.",
  currentHelp: "In amperes. 20m is 20 mA, 150u is 150 \xB5A.",
  resistanceHelp: "In ohms. 4.7k is 4,700 \u03A9, 1M is one million.",
  powerHelp: "In watts. 500m is half a watt.",
  placeholder: "Leave empty to solve",
  input: "Known values",
  result: "All four values",
  clear: "Clear all",
  voltageName: "Voltage",
  currentName: "Current",
  resistanceName: "Resistance",
  powerName: "Power",
  notANumber: (name, text) => `${name}: \u201C${text}\u201D is not a number this tool can read.`,
  notANumberDetail: "Write digits with an optional decimal point and one SI prefix: p, n, u or \xB5, m, k, M, G or T. A unit symbol after it is ignored.",
  needTwo: "Enter exactly two of the four values.",
  needTwoDetail: (count) => count < 2 ? "Ohm\u2019s law needs two known values to work out the other two." : "With more than two, the values could contradict each other. Clear the ones you want worked out.",
  resistancePositive: "Resistance must be greater than zero.",
  resistancePositiveDetail: "A resistance of zero or less is not something Ohm\u2019s law can describe: zero would be a short circuit.",
  powerPositive: "Power must be greater than zero here.",
  powerNegative: "Power cannot be negative for a resistor.",
  powerNegativeDetail: "A resistor only ever turns electrical energy into heat.",
  zeroCurrent: "With zero current the resistance cannot be worked out.",
  zeroCurrentDetail: "No current flows through an open circuit, whatever the resistance.",
  zeroVoltage: "With zero voltage the other values cannot be worked out.",
  zeroVoltageDetail: "Zero volts with any power above zero would need infinite current.",
  oppositeSigns: "Voltage and current must have the same sign.",
  oppositeSignsDetail: "With current flowing against the voltage, the resistance would be negative, which a resistor cannot have.",
  tooLarge: "The result is too large to show.",
  summary: (v, i, r, p) => `${v}, ${i}, ${r}, ${p}`,
  given: "Given",
  solved: (formula) => `Worked out: ${formula}`,
  exact: "To fifteen significant figures",
  negativeNote: "Negative voltage and current mean they point the other way from the direction you chose. Power is always positive for a resistor."
});

// ../../../eaglekit/src/tools/calc/ohms-law/logic.ts
var QUANTITIES = ["voltage", "current", "resistance", "power"];
var SYMBOL3 = {
  voltage: "V",
  current: "A",
  resistance: "\u03A9",
  power: "W"
};
var NAME = {
  voltage: s26.voltageName,
  current: s26.currentName,
  resistance: s26.resistanceName,
  power: s26.powerName
};
var UNIT_WORDS = {
  voltage: ["volts", "volt", "v"],
  current: ["amperes", "ampere", "amps", "amp", "a"],
  resistance: ["ohms", "ohm", "\u03C9", "\u03A9"],
  power: ["watts", "watt", "w"]
};
var PREFIX_POWER = {
  p: -12,
  n: -9,
  u: -6,
  \u00B5: -6,
  \u03BC: -6,
  m: -3,
  k: 3,
  K: 3,
  M: 6,
  G: 9,
  T: 12
};
var PREFIX_PATTERN = /^(.+?)\s*([pnuµμmkKMGT]?)$/;
function readQuantity(text, quantity) {
  let body = text.trim();
  if (!body) return void 0;
  const lower = body.toLowerCase();
  const unit = UNIT_WORDS[quantity].find((word) => lower.endsWith(word));
  if (unit) body = body.slice(0, body.length - unit.length).trim();
  const match = PREFIX_PATTERN.exec(body);
  const number = match ? readNumber(match[1] ?? "") : void 0;
  if (!match || number === void 0) {
    throw new ToolError(s26.notANumber(NAME[quantity], text.trim()), { detail: s26.notANumberDetail });
  }
  const power4 = PREFIX_POWER[match[2] ?? ""] ?? 0;
  const value = power4 < 0 ? number / 10 ** -power4 : number * 10 ** power4;
  if (!Number.isFinite(value)) throw new ToolError(s26.tooLarge);
  return value;
}
function solve(known) {
  const given = QUANTITIES.filter((q) => known[q] !== void 0);
  if (given.length !== 2) {
    throw new ToolError(s26.needTwo, { detail: s26.needTwoDetail(given.length) });
  }
  const { voltage: v, current: i, resistance: r, power: p } = known;
  if (r !== void 0 && !(r > 0)) {
    throw new ToolError(s26.resistancePositive, { detail: s26.resistancePositiveDetail });
  }
  if (p !== void 0 && p < 0) {
    throw new ToolError(s26.powerNegative, { detail: s26.powerNegativeDetail });
  }
  let result;
  if (v !== void 0 && i !== void 0) {
    if (i === 0) throw new ToolError(s26.zeroCurrent, { detail: s26.zeroCurrentDetail });
    if (v === 0) throw new ToolError(s26.resistancePositive, { detail: s26.resistancePositiveDetail });
    if (v < 0 !== i < 0) throw new ToolError(s26.oppositeSigns, { detail: s26.oppositeSignsDetail });
    result = { voltage: v, current: i, resistance: v / i, power: v * i };
  } else if (v !== void 0 && r !== void 0) {
    result = { voltage: v, current: v / r, resistance: r, power: v * v / r };
  } else if (v !== void 0 && p !== void 0) {
    if (v === 0) throw new ToolError(s26.zeroVoltage, { detail: s26.zeroVoltageDetail });
    if (p === 0) throw new ToolError(s26.powerPositive);
    result = { voltage: v, current: p / v, resistance: v * v / p, power: p };
  } else if (i !== void 0 && r !== void 0) {
    result = { voltage: i * r, current: i, resistance: r, power: i * i * r };
  } else if (i !== void 0 && p !== void 0) {
    if (i === 0) throw new ToolError(s26.zeroCurrent, { detail: s26.zeroCurrentDetail });
    if (p === 0) throw new ToolError(s26.powerPositive);
    result = { voltage: p / i, current: i, resistance: p / (i * i), power: p };
  } else {
    const rr = r ?? 1;
    const pp = p ?? 0;
    result = {
      voltage: Math.sqrt(pp * rr),
      current: Math.sqrt(pp / rr),
      resistance: rr,
      power: pp
    };
  }
  for (const q of QUANTITIES) {
    if (!Number.isFinite(result[q])) throw new ToolError(s26.tooLarge);
    result[q] = tidy(result[q]);
  }
  return result;
}
var PREFIXES2 = {
  [-12]: "p",
  [-9]: "n",
  [-6]: "\xB5",
  [-3]: "m",
  0: "",
  3: "k",
  6: "M",
  9: "G",
  12: "T"
};
function engineering(value, unit, digits2 = 6) {
  if (value === 0) return code`0 ${unit}`;
  let power4 = Math.floor(Math.log10(Math.abs(value)) / 3) * 3;
  power4 = Math.min(12, Math.max(-12, power4));
  let mantissa = Number((value / 10 ** power4).toPrecision(digits2));
  if (Math.abs(mantissa) >= 1e3 && power4 < 12) {
    power4 += 3;
    mantissa = Number((value / 10 ** power4).toPrecision(digits2));
  }
  return code`${String(mantissa)} ${PREFIXES2[power4] ?? ""}${unit}`;
}
function calculate20(inputs) {
  const known = {};
  for (const q of QUANTITIES) {
    const value = readQuantity(inputs[q], q);
    if (value !== void 0) known[q] = value;
  }
  const values = solve(known);
  const shown = (q) => engineering(values[q], SYMBOL3[q]);
  const solvedBy = formulasFor(known);
  const notes = values.voltage < 0 ? [{ kind: "note", tone: "info", text: s26.negativeNote }] : [];
  return {
    summary: {
      tone: "ok",
      text: s26.summary(shown("voltage"), shown("current"), shown("resistance"), shown("power"))
    },
    sections: [
      {
        kind: "stats",
        stats: QUANTITIES.map((q) => ({
          label: NAME[q],
          value: shown(q),
          hint: known[q] === void 0 ? s26.solved(solvedBy[q]) : s26.given
        }))
      },
      ...notes,
      {
        kind: "rows",
        title: s26.exact,
        rows: QUANTITIES.map((q) => ({
          label: NAME[q],
          value: code`${formatReal(values[q])} ${SYMBOL3[q]}`,
          mono: true,
          copy: true
        }))
      }
    ]
  };
}
function formulasFor(known) {
  const has = (q) => known[q] !== void 0;
  const voltage = has("current") ? has("resistance") ? code`V = I × R` : code`V = P / I` : code`V = √(P × R)`;
  const current = has("voltage") ? has("resistance") ? code`I = V / R` : code`I = P / V` : code`I = √(P / R)`;
  const resistance = has("voltage") ? has("current") ? code`R = V / I` : code`R = V² / P` : code`R = P / I²`;
  const power4 = has("voltage") ? has("current") ? code`P = V × I` : code`P = V² / R` : code`P = I² × R`;
  return { voltage, current, resistance, power: power4 };
}

// ../../../eaglekit/src/tools/calc/ohms-law/options.ts
var fields20 = {
  voltage: field.text(s26.voltage, "12", {
    mono: true,
    placeholder: s26.placeholder,
    help: s26.voltageHelp,
    maxLength: 40
  }),
  current: field.text(s26.current, "", {
    mono: true,
    placeholder: s26.placeholder,
    help: s26.currentHelp,
    maxLength: 40
  }),
  resistance: field.text(s26.resistance, "470", {
    mono: true,
    placeholder: s26.placeholder,
    help: s26.resistanceHelp,
    maxLength: 40
  }),
  power: field.text(s26.power, "", {
    mono: true,
    placeholder: s26.placeholder,
    help: s26.powerHelp,
    maxLength: 40
  })
};

// ../../../eaglekit/src/tools/calc/ratio-calculator/strings.ts
var s27 = defineStrings("calc/ratio-calculator", {
  mode: "Calculation",
  simplify: "Simplify A : B",
  solve: "Solve A : B = C : D",
  a: "A",
  b: "B",
  c: "C",
  d: "D",
  termA: "First term (A)",
  termB: "Second term (B)",
  termC: "Third term (C)",
  termD: "Fourth term (D)",
  missing: "Unknown term",
  ratio: "Ratio",
  result: "Result",
  simplest: "Simplest form",
  oneToN: "As 1 : n",
  nToOne: "As n : 1",
  shares: "Shares of the total",
  shareOf: (term2) => `${term2} as a share of A + B`,
  pair: (left, right) => `${left} : ${right}`,
  proportion: (a, b, c, d) => `${a} : ${b} = ${c} : ${d}`,
  unknownIs: (term2) => `${term2} =`,
  working: "Working",
  formula: "Formula",
  product: (term2, left, right, divisor) => `${term2} = ${left} \xD7 ${right} \xF7 ${divisor}`,
  exactFraction: "Exact fraction",
  percent: (value) => `${value}%`,
  roundedNote: "The decimal is rounded to ten places; the exact value is the fraction shown.",
  enterAll: "Enter a number for every term.",
  positive: "Both terms of a ratio to simplify must be greater than zero.",
  divideByZero: (term2) => `${term2} cannot be zero here: the unknown is found by dividing by it.`,
  tooPrecise: "Use numbers with at most 10 decimal places and 15 digits before the point."
});

// ../../../eaglekit/src/tools/calc/ratio-calculator/logic.ts
var MAX_DECIMALS2 = 10;
var MAX_WHOLE_DIGITS2 = 15;
function abs2(n) {
  return n < 0n ? -n : n;
}
function gcd3(x, y) {
  let a = abs2(x);
  let b = abs2(y);
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}
function reduce(num, den) {
  const sign2 = den < 0n ? -1n : 1n;
  const divisor = gcd3(num, den) || 1n;
  return { num: sign2 * num / divisor, den: sign2 * den / divisor };
}
function toRational(value) {
  if (!Number.isFinite(value)) throw new ToolError(s27.enterAll);
  const written = String(value).replace(
    /^(-?)(\d)(?:\.(\d+))?e-(\d+)$/,
    (_, sign2, digit, rest, exponent) => `${sign2}0.${"0".repeat(Number(exponent) - 1)}${digit}${rest ?? ""}`
  );
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(written);
  const whole3 = match?.[2] ?? "";
  const fraction2 = match?.[3] ?? "";
  if (!match || whole3.length > MAX_WHOLE_DIGITS2 || fraction2.length > MAX_DECIMALS2) {
    throw new ToolError(s27.tooPrecise);
  }
  const num = BigInt(`${match[1] ?? ""}${whole3}${fraction2}`);
  return reduce(num, 10n ** BigInt(fraction2.length));
}
function multiply2(x, y) {
  return reduce(x.num * y.num, x.den * y.den);
}
function divide2(x, y) {
  return reduce(x.num * y.den, x.den * y.num);
}
function group(digits2) {
  return digits2.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function formatRational(value, places = MAX_DECIMALS2) {
  const scale = 10n ** BigInt(places);
  const scaled = (abs2(value.num) * scale * 2n + value.den) / (value.den * 2n);
  const whole3 = scaled / scale;
  const fraction2 = (scaled % scale).toString().padStart(places, "0").replace(/0+$/, "");
  const sign2 = value.num < 0n && scaled !== 0n ? "-" : "";
  return `${sign2}${group(whole3.toString())}${fraction2 ? `.${fraction2}` : ""}`;
}
function isExactIn(value, places) {
  return value.num * 10n ** BigInt(places) % value.den === 0n;
}
function simplifyRatio(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new ToolError(s27.enterAll);
  if (a <= 0 || b <= 0) throw new ToolError(s27.positive);
  const x = toRational(a);
  const y = toRational(b);
  const left = x.num * y.den;
  const right = y.num * x.den;
  const divisor = gcd3(left, right);
  return [left / divisor, right / divisor];
}
var DIVISOR = { a: "d", b: "c", c: "b", d: "a" };
var FACTORS = {
  a: ["b", "c"],
  b: ["a", "d"],
  c: ["a", "d"],
  d: ["b", "c"]
};
var LABEL = { a: s27.a, b: s27.b, c: s27.c, d: s27.d };
function solveProportion(terms, missing) {
  const known = (term2) => toRational(terms[term2]);
  const [first, second] = FACTORS[missing];
  const divisor = DIVISOR[missing];
  for (const term2 of [first, second, divisor]) {
    if (!Number.isFinite(terms[term2])) throw new ToolError(s27.enterAll);
  }
  const by = known(divisor);
  if (by.num === 0n) throw new ToolError(s27.divideByZero(LABEL[divisor]));
  return {
    value: divide2(multiply2(known(first), known(second)), by),
    factors: [first, second],
    divisor
  };
}
function simplifyReadout(inputs) {
  const [left, right] = simplifyRatio(inputs.a, inputs.b);
  const whole3 = (n) => group(n.toString());
  const total = left + right;
  const shareA = reduce(left * 100n, total);
  const shareB = reduce(right * 100n, total);
  return {
    sections: [
      {
        kind: "stats",
        stats: [{ label: s27.simplest, value: s27.pair(whole3(left), whole3(right)) }]
      },
      {
        kind: "rows",
        title: s27.ratio,
        rows: [
          {
            label: s27.simplest,
            value: s27.pair(whole3(left), whole3(right)),
            mono: true,
            copy: true
          },
          {
            label: s27.oneToN,
            value: s27.pair("1", formatRational(reduce(right, left), 4)),
            mono: true,
            copy: true
          },
          {
            label: s27.nToOne,
            value: s27.pair(formatRational(reduce(left, right), 4), "1"),
            mono: true,
            copy: true
          }
        ]
      },
      {
        kind: "rows",
        title: s27.shares,
        rows: [
          { label: s27.shareOf(s27.a), value: s27.percent(formatRational(shareA, 2)), mono: true },
          { label: s27.shareOf(s27.b), value: s27.percent(formatRational(shareB, 2)), mono: true }
        ]
      }
    ]
  };
}
function solveReadout(inputs) {
  const missing = inputs.missing;
  const { value, factors, divisor } = solveProportion(inputs, missing);
  const answer = formatRational(value);
  const shown = (term2) => term2 === missing ? answer : formatRational(toRational(inputs[term2]));
  const exact = isExactIn(value, MAX_DECIMALS2);
  const sections = [
    { kind: "stats", stats: [{ label: s27.unknownIs(LABEL[missing]), value: answer }] },
    {
      kind: "rows",
      title: s27.working,
      rows: [
        {
          label: s27.ratio,
          value: s27.proportion(shown("a"), shown("b"), shown("c"), shown("d")),
          mono: true,
          copy: true
        },
        {
          label: s27.formula,
          value: s27.product(LABEL[missing], shown(factors[0]), shown(factors[1]), shown(divisor)),
          mono: true
        }
      ]
    }
  ];
  if (!exact) {
    const section = sections[1];
    if (section?.kind === "rows") {
      section.rows.push({
        label: s27.exactFraction,
        value: `${value.num}/${value.den}`,
        mono: true,
        copy: true
      });
    }
    sections.push({ kind: "note", tone: "info", text: s27.roundedNote });
  }
  return { sections };
}
function calculate21(inputs) {
  return inputs.mode === "solve" ? solveReadout(inputs) : simplifyReadout(inputs);
}

// ../../../eaglekit/src/tools/calc/ratio-calculator/options.ts
var shownUnlessUnknown = (term2) => ({
  when: (values) => values.mode !== "solve" || values.missing !== term2
});
var solvingAndShown = (term2) => ({
  when: (values) => values.mode === "solve" && values.missing !== term2
});
var fields21 = {
  mode: field.segmented(s27.mode, { simplify: s27.simplify, solve: s27.solve }, "simplify"),
  missing: field.segmented(s27.missing, { a: s27.a, b: s27.b, c: s27.c, d: s27.d }, "d", {
    when: (values) => values.mode === "solve"
  }),
  a: field.number(s27.termA, 1920, shownUnlessUnknown("a")),
  b: field.number(s27.termB, 1080, shownUnlessUnknown("b")),
  c: field.number(s27.termC, 1280, solvingAndShown("c")),
  d: field.number(s27.termD, 720, solvingAndShown("d"))
};

// ../../../eaglekit/src/tools/calc/relative-time-calculator/strings.ts
var s28 = defineStrings("calc/relative-time-calculator", {
  input: "Moments",
  phrase: "Relative time",
  target: "Date and time",
  targetPlaceholder: "2026-03-14 09:30",
  targetHelp: "Written year first, with an optional time and zone, or a Unix timestamp in seconds.",
  base: "Compared with",
  basePlaceholder: "Now",
  baseHelp: "Leave empty to compare with the current moment.",
  readAs: "Read a time with no zone as",
  local: "My time zone",
  utc: "UTC",
  unit: "Unit",
  auto: "Best fit",
  seconds: "Seconds",
  minutes: "Minutes",
  hours: "Hours",
  days: "Days",
  weeks: "Weeks",
  months: "Months",
  years: "Years",
  numeric: "Wording",
  numericAuto: "Words where possible (yesterday)",
  numericAlways: "Always a number (1 day ago)",
  style: "Length",
  long: "Long",
  short: "Short",
  narrow: "Narrow",
  locale: "Language",
  browserLocale: "My browser\u2019s setting",
  setNow: "Set to now",
  noRelativeTime: "This browser cannot write relative times. Try a recent version of any browser.",
  outOfRange: "Use a moment between the years 1 and 9999.",
  exact: "Exact difference",
  exactValue: (days, hours, minutes, seconds) => {
    const parts = [
      days ? pluralize(days, "day") : "",
      hours ? pluralize(hours, "hour") : "",
      minutes ? pluralize(minutes, "minute") : "",
      seconds || !days && !hours && !minutes ? pluralize(seconds, "second") : ""
    ].filter(Boolean);
    return parts.join(" ");
  },
  direction: "Direction",
  future: "In the future",
  past: "In the past",
  same: "The same moment",
  inLanguages: "In other languages",
  languageColumn: "Language",
  phraseColumn: "Phrase",
  moments: "The two moments",
  targetUtc: "Date and time (UTC)",
  baseUtc: "Compared with (UTC)",
  lengthsNote: "Months are counted as 30.44 days and years as 365.24 days, so the phrase is a rounded length of time, not a count of calendar months.",
  enUS: "English",
  deDE: "German",
  frFR: "French",
  esES: "Spanish",
  itIT: "Italian",
  ptBR: "Portuguese",
  nlNL: "Dutch",
  svSE: "Swedish",
  plPL: "Polish",
  ruRU: "Russian",
  trTR: "Turkish",
  arEG: "Arabic",
  hiIN: "Hindi",
  jaJP: "Japanese",
  zhCN: "Chinese",
  koKR: "Korean"
});

// ../../../eaglekit/src/tools/calc/relative-time-calculator/options.ts
var LANGUAGES = {
  "en-US": s28.enUS,
  "de-DE": s28.deDE,
  "fr-FR": s28.frFR,
  "es-ES": s28.esES,
  "it-IT": s28.itIT,
  "pt-BR": s28.ptBR,
  "nl-NL": s28.nlNL,
  "sv-SE": s28.svSE,
  "pl-PL": s28.plPL,
  "ru-RU": s28.ruRU,
  "tr-TR": s28.trTR,
  "ar-EG": s28.arEG,
  "hi-IN": s28.hiIN,
  "ja-JP": s28.jaJP,
  "zh-CN": s28.zhCN,
  "ko-KR": s28.koKR
};
var fields22 = {
  target: field.text(s28.target, "2026-01-01 00:00", {
    mono: true,
    placeholder: s28.targetPlaceholder,
    help: s28.targetHelp,
    maxLength: 64
  }),
  base: field.text(s28.base, "", {
    mono: true,
    placeholder: s28.basePlaceholder,
    help: s28.baseHelp,
    maxLength: 64
  }),
  readAs: field.segmented(s28.readAs, { local: s28.local, utc: s28.utc }, "local"),
  unit: field.select(
    s28.unit,
    {
      auto: s28.auto,
      second: s28.seconds,
      minute: s28.minutes,
      hour: s28.hours,
      day: s28.days,
      week: s28.weeks,
      month: s28.months,
      year: s28.years
    },
    "auto"
  ),
  numeric: field.segmented(s28.numeric, { auto: s28.numericAuto, always: s28.numericAlways }, "auto"),
  style: field.segmented(s28.style, { long: s28.long, short: s28.short, narrow: s28.narrow }, "long"),
  locale: field.select(s28.locale, { browser: s28.browserLocale, ...LANGUAGES }, "browser")
};

// ../../../eaglekit/src/tools/calc/relative-time-calculator/logic.ts
var DAY2 = 864e5;
var UNIT_MS2 = {
  second: 1e3,
  minute: 6e4,
  hour: 36e5,
  day: DAY2,
  week: 7 * DAY2,
  month: 365.2425 / 12 * DAY2,
  year: 365.2425 * DAY2
};
var AUTO_LIMIT = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 5],
  ["month", 12],
  ["year", Infinity]
];
var roundAmount = (value) => Math.sign(value) * Math.round(Math.abs(value)) || 0;
function pickUnit(diffMs, unit) {
  if (unit !== "auto") return { unit, value: roundAmount(diffMs / UNIT_MS2[unit]) };
  for (const [candidate, limit] of AUTO_LIMIT) {
    const value = roundAmount(diffMs / UNIT_MS2[candidate]);
    if (Math.abs(value) < limit) return { unit: candidate, value };
  }
  return { unit: "year", value: roundAmount(diffMs / UNIT_MS2.year) };
}
function phrase(value, unit, options) {
  if (typeof Intl.RelativeTimeFormat !== "function") throw new ToolError(s28.noRelativeTime);
  return new Intl.RelativeTimeFormat(options.locale, {
    numeric: options.numeric,
    style: options.style
  }).format(value, unit);
}
function browserEnvironment2() {
  return { nowMs: Date.now(), clock: deviceClock };
}
var MIN_MS = -621355968e5;
var MAX_MS = 253402300799999;
function readMoment(text, readAs, env) {
  const trimmed = text.trim();
  const ms = /^[+-]?\d{1,11}$/.test(trimmed) ? Number(trimmed) * 1e3 : parseDateTime(trimmed, readAs, env.nowMs, env.clock).ms;
  if (ms < MIN_MS || ms > MAX_MS) throw new ToolError(s28.outOfRange);
  return ms;
}
function relativeTime(inputs, env = browserEnvironment2()) {
  const target = readMoment(inputs.target, inputs.readAs, env);
  const base = inputs.base.trim() ? readMoment(inputs.base, inputs.readAs, env) : env.nowMs;
  const diffMs = target - base;
  return { target, base, diffMs, ...pickUnit(diffMs, inputs.unit) };
}
function calculate22(inputs, env = browserEnvironment2()) {
  const result = relativeTime(inputs, env);
  const locale = inputs.locale === "browser" ? void 0 : inputs.locale;
  const options = { numeric: inputs.numeric, style: inputs.style };
  const text = phrase(result.value, result.unit, { ...options, locale });
  const p = splitSpan(result.diffMs);
  const exact = s28.exactValue(p.days, p.hours, p.minutes, p.seconds);
  const direction = result.diffMs > 0 ? s28.future : result.diffMs < 0 ? s28.past : s28.same;
  return {
    summary: { tone: "info", text },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s28.phrase, value: text },
          { label: s28.exact, value: exact },
          { label: s28.direction, value: direction }
        ]
      },
      { kind: "note", tone: "neutral", text: s28.lengthsNote },
      {
        kind: "table",
        title: s28.inLanguages,
        columns: [s28.languageColumn, s28.phraseColumn],
        rows: Object.entries(LANGUAGES).map(([code2, name]) => [
          name,
          phrase(result.value, result.unit, { ...options, locale: code2 })
        ])
      },
      {
        kind: "rows",
        title: s28.moments,
        rows: [
          { label: s28.targetUtc, value: new Date(result.target).toISOString(), mono: true },
          { label: s28.baseUtc, value: new Date(result.base).toISOString(), mono: true }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/resistor-color-code/strings.ts
var s29 = defineStrings("calc/resistor-color-code", {
  mode: "Direction",
  decode: "Colors to value",
  encode: "Value to colors",
  bands: "Number of bands",
  fourBands: "4 bands",
  fiveBands: "5 bands",
  sixBands: "6 bands",
  digit1: "1st band (first digit)",
  digit2: "2nd band (second digit)",
  digit3: "3rd band (third digit)",
  multiplier: "Multiplier band",
  tolerance: "Tolerance band",
  tempco: "Temperature coefficient band",
  value: "Resistance",
  valueHelp: "In ohms: 470, 4.7k, 4k7, 2.2M or 0R47.",
  input: "Resistor",
  result: "Reading",
  black: "Black",
  brown: "Brown",
  red: "Red",
  orange: "Orange",
  yellow: "Yellow",
  green: "Green",
  blue: "Blue",
  violet: "Violet",
  grey: "Grey",
  white: "White",
  gold: "Gold",
  silver: "Silver",
  none: "No band",
  digitOption: (color, digit) => `${color} (${digit})`,
  multiplierOption: (color, factor) => `${color} (\xD7 ${factor})`,
  toleranceOption: (color, percent) => `${color} (\xB1${percent}%)`,
  tempcoOption: (color, ppm) => `${color} (${ppm} ppm/K)`,
  resistance: "Resistance",
  toleranceStat: "Tolerance",
  toleranceValue: (percent) => `\xB1${percent}%`,
  range: "Range",
  rangeValue: (low, high) => `${low} to ${high}`,
  tempcoStat: "Temperature coefficient",
  tempcoValue: (ppm) => `${ppm} ppm/K`,
  tempcoHint: (drift) => `Changes by up to ${drift} per kelvin (\xB0C)`,
  summaryDecode: (value, tolerance) => `${value} ${tolerance}`,
  summaryEncode: (value, colors) => `${value}: ${colors}`,
  colorList: (colors) => colors.join(", "),
  bandsTitle: "The bands, left to right",
  bandColumn: "Band",
  colorColumn: "Color",
  meaningColumn: "Meaning",
  digitMeaning: (digit) => `Digit ${digit}`,
  multiplierMeaning: (factor) => `Multiply by ${factor}`,
  toleranceMeaning: (percent) => `Tolerance \xB1${percent}%`,
  tempcoMeaning: (ppm) => `${ppm} ppm/K`,
  noBandMeaning: "No tolerance band: \xB120%",
  series: (names) => `A standard value in the ${names} series.`,
  seriesJoin: (names) => names.join(", "),
  notInSeries: "Not a standard E-series value. If you read this from a resistor, try reading it from the other end.",
  blackFirst: "A first band of black is unusual: check that you are reading from the end with the bands grouped closest together.",
  swatchLabel: (colors) => `Resistor bands: ${colors}`,
  enterValue: "Enter a resistance.",
  notAValue: (text) => `\u201C${text}\u201D is not a resistance this tool can read.`,
  notAValueDetail: "Write it in ohms, for example 470, 4.7k, 4k7, 2.2M or 0R47.",
  zeroOhm: "A zero-ohm resistor is marked with a single black band.",
  zeroOhmDetail: "It is a link that looks like a resistor, so it has no value or tolerance bands.",
  tooPrecise: (value, digits2, bands) => `${value} needs more than ${digits2} significant digits, so ${bands} bands cannot show it.`,
  tooPreciseDetail: "Choose more bands, or round the value to a standard one.",
  outOfRange: (low, high) => `With this many bands, the value must be between ${low} and ${high}.`
});

// ../../../eaglekit/src/tools/calc/resistor-color-code/logic.ts
var DIGIT = {
  black: 0,
  brown: 1,
  red: 2,
  orange: 3,
  yellow: 4,
  green: 5,
  blue: 6,
  violet: 7,
  grey: 8,
  white: 9
};
var DIGIT_COLORS = Object.keys(DIGIT);
var MULTIPLIER = {
  ...DIGIT,
  gold: -1,
  silver: -2
};
var TOLERANCE = {
  brown: 1,
  red: 2,
  orange: 0.05,
  yellow: 0.02,
  green: 0.5,
  blue: 0.25,
  violet: 0.1,
  grey: 0.01,
  gold: 5,
  silver: 10,
  none: 20
};
var TEMPCO = {
  black: 250,
  brown: 100,
  red: 50,
  orange: 15,
  yellow: 25,
  green: 20,
  blue: 10,
  violet: 5,
  grey: 1
};
var COLOR_NAME = {
  black: s29.black,
  brown: s29.brown,
  red: s29.red,
  orange: s29.orange,
  yellow: s29.yellow,
  green: s29.green,
  blue: s29.blue,
  violet: s29.violet,
  grey: s29.grey,
  white: s29.white,
  gold: s29.gold,
  silver: s29.silver,
  none: s29.none
};
var E24 = [
  10,
  11,
  12,
  13,
  15,
  16,
  18,
  20,
  22,
  24,
  27,
  30,
  33,
  36,
  39,
  43,
  47,
  51,
  56,
  62,
  68,
  75,
  82,
  91
];
var E96 = [
  100,
  102,
  105,
  107,
  110,
  113,
  115,
  118,
  121,
  124,
  127,
  130,
  133,
  137,
  140,
  143,
  147,
  150,
  154,
  158,
  162,
  165,
  169,
  174,
  178,
  182,
  187,
  191,
  196,
  200,
  205,
  210,
  215,
  221,
  226,
  232,
  237,
  243,
  249,
  255,
  261,
  267,
  274,
  280,
  287,
  294,
  301,
  309,
  316,
  324,
  332,
  340,
  348,
  357,
  365,
  374,
  383,
  392,
  402,
  412,
  422,
  432,
  442,
  453,
  464,
  475,
  487,
  499,
  511,
  523,
  536,
  549,
  562,
  576,
  590,
  604,
  619,
  634,
  649,
  665,
  681,
  698,
  715,
  732,
  750,
  768,
  787,
  806,
  825,
  845,
  866,
  887,
  909,
  931,
  953,
  976
];
var E_SERIES = [
  ["E6", new Set(E24.filter((_, i) => i % 4 === 0).map((n) => n * 10))],
  ["E12", new Set(E24.filter((_, i) => i % 2 === 0).map((n) => n * 10))],
  ["E24", new Set(E24.map((n) => n * 10))],
  ["E48", new Set(E96.filter((_, i) => i % 2 === 0))],
  ["E96", new Set(E96)]
];
function seriesOf(digits2) {
  const trimmed = digits2.replace(/0+$/, "");
  if (trimmed.length === 0 || trimmed.length > 3) return [];
  const significand = Number(trimmed.padEnd(3, "0"));
  return E_SERIES.filter(([, values]) => values.has(significand)).map(([name]) => name);
}
function ohms({ digits: digits2, exponent }) {
  const n = Number(digits2);
  return tidy(exponent < 0 ? n / 10 ** -exponent : n * 10 ** exponent);
}
var OHM_PREFIXES = ["", "k", "M", "G", "T"];
function formatOhms(value) {
  if (value === 0) return code`0 Ω`;
  let step = Math.max(0, Math.min(4, Math.floor(Math.log10(Math.abs(value)) / 3)));
  let mantissa = Number((value / 1e3 ** step).toPrecision(6));
  if (Math.abs(mantissa) >= 1e3 && step < 4) {
    step += 1;
    mantissa = Number((value / 1e3 ** step).toPrecision(6));
  }
  return code`${String(mantissa)} ${OHM_PREFIXES[step] ?? ""}Ω`;
}
var PLAIN2 = /^(\d+(?:\.\d*)?|\.\d+)\s*([kKMG]?)$/;
var RKM = /^(\d*)([RrKkMG])(\d+)$/;
var LETTER_POWER = { "": 0, R: 0, r: 0, k: 3, K: 3, M: 6, G: 9 };
var UNIT_SUFFIXES = ["ohms", "ohm", "\u03C9"];
function parseResistance(text) {
  let body = text.trim();
  if (!body) throw new ToolError(s29.enterValue);
  const lower = body.toLowerCase();
  const unit = UNIT_SUFFIXES.find((suffix) => lower.endsWith(suffix));
  if (unit) body = body.slice(0, body.length - unit.length).trim();
  if (/^\d+(?:\.\d+)?[Rr]$/.test(body)) body = body.slice(0, -1);
  const match = PLAIN2.exec(body) ?? RKM.exec(body);
  if (!match) throw new ToolError(s29.notAValue(text.trim()), { detail: s29.notAValueDetail });
  let whole3;
  let fraction2;
  let letter;
  if (match.length === 3) {
    [whole3 = "", fraction2 = ""] = (match[1] ?? "").split(".");
    letter = match[2] ?? "";
  } else {
    whole3 = match[1] ?? "";
    letter = match[2] ?? "";
    fraction2 = match[3] ?? "";
  }
  let digits2 = `${whole3}${fraction2}`.replace(/^0+/, "");
  let exponent = (LETTER_POWER[letter] ?? 0) - fraction2.length;
  const trailing = /0*$/.exec(digits2)?.[0].length ?? 0;
  digits2 = digits2.slice(0, digits2.length - trailing);
  exponent += trailing;
  if (!digits2) throw new ToolError(s29.zeroOhm, { detail: s29.zeroOhmDetail });
  return { digits: digits2, exponent };
}
var SIGNIFICANT = { "4": 2, "5": 3, "6": 3 };
function multiplierColor(exponent) {
  return Object.keys(MULTIPLIER).find(
    (color) => MULTIPLIER[color] === exponent
  ) ?? "black";
}
function finish(digitColors, multiplier, tolerance, tempco) {
  const digits2 = digitColors.map((color) => DIGIT[color]).join("");
  const bands = [
    ...digitColors.map((color) => ({ color, role: "digit" })),
    { color: multiplier, role: "multiplier" }
  ];
  if (tolerance !== "none") bands.push({ color: tolerance, role: "tolerance" });
  if (tempco) bands.push({ color: tempco, role: "tempco" });
  return { resistance: { digits: digits2, exponent: MULTIPLIER[multiplier] }, tolerance, tempco, bands };
}
function decode(inputs) {
  const digitColors = inputs.bands === "4" ? [inputs.d1, inputs.d2] : [inputs.d1, inputs.d2, inputs.d3];
  return finish(
    digitColors,
    inputs.multiplier,
    inputs.tolerance,
    inputs.bands === "6" ? inputs.tempco : void 0
  );
}
function encode(inputs) {
  const parsed = parseResistance(inputs.value);
  const count = SIGNIFICANT[inputs.bands];
  if (parsed.digits.length > count) {
    throw new ToolError(s29.tooPrecise(formatOhms(ohms(parsed)), count, Number(inputs.bands)), {
      detail: s29.tooPreciseDetail
    });
  }
  const pad5 = count - parsed.digits.length;
  const digits2 = parsed.digits.padEnd(count, "0");
  const exponent = parsed.exponent - pad5;
  if (exponent < -2 || exponent > 9) {
    const low = ohms({ digits: `1${"0".repeat(count - 1)}`, exponent: -2 });
    const high = ohms({ digits: "9".repeat(count), exponent: 9 });
    throw new ToolError(s29.outOfRange(formatOhms(low), formatOhms(high)));
  }
  const digitColors = [...digits2].map((d) => DIGIT_COLORS[Number(d)] ?? "black");
  return finish(
    digitColors,
    multiplierColor(exponent),
    inputs.tolerance,
    inputs.bands === "6" ? inputs.tempco : void 0
  );
}
function meaning(band) {
  switch (band.role) {
    case "digit":
      return s29.digitMeaning(DIGIT[band.color]);
    case "multiplier": {
      const exponent = MULTIPLIER[band.color];
      return s29.multiplierMeaning(formatFactor(exponent));
    }
    case "tolerance":
      return s29.toleranceMeaning(String(TOLERANCE[band.color]));
    case "tempco":
      return s29.tempcoMeaning(TEMPCO[band.color]);
  }
}
function formatFactor(exponent) {
  if (exponent < 0) return String(tidy(10 ** exponent));
  return (10 ** exponent).toLocaleString("en-US");
}
function calculate23(inputs) {
  const reading = inputs.mode === "decode" ? decode(inputs) : encode(inputs);
  const value = ohms(reading.resistance);
  const shown = formatOhms(value);
  const percent = TOLERANCE[reading.tolerance];
  const toleranceText = s29.toleranceValue(String(percent));
  const low = formatOhms(tidy(value * (1 - percent / 100), 12));
  const high = formatOhms(tidy(value * (1 + percent / 100), 12));
  const colors = s29.colorList(reading.bands.map((band) => COLOR_NAME[band.color]));
  const stats = [
    { label: s29.resistance, value: shown },
    { label: s29.toleranceStat, value: toleranceText },
    { label: s29.range, value: s29.rangeValue(low, high) }
  ];
  if (reading.tempco) {
    const ppm = TEMPCO[reading.tempco];
    stats.push({
      label: s29.tempcoStat,
      value: s29.tempcoValue(ppm),
      hint: s29.tempcoHint(formatOhms(tidy(value * ppm / 1e6, 12)))
    });
  }
  const notes = [];
  if (inputs.mode === "decode" && reading.bands[0]?.color === "black") {
    notes.push({ kind: "note", tone: "warn", text: s29.blackFirst });
  }
  const series = seriesOf(reading.resistance.digits.replace(/^0+/, ""));
  notes.push(
    series.length > 0 ? { kind: "note", tone: "info", text: s29.series(s29.seriesJoin(series)) } : { kind: "note", tone: "warn", text: s29.notInSeries }
  );
  return {
    summary: {
      tone: "ok",
      text: inputs.mode === "decode" ? s29.summaryDecode(shown, toleranceText) : s29.summaryEncode(shown, colors)
    },
    sections: [
      { kind: "stats", stats },
      {
        kind: "table",
        title: s29.bandsTitle,
        columns: [s29.bandColumn, s29.colorColumn, s29.meaningColumn],
        rows: reading.bands.map((band, index) => [
          String(index + 1),
          COLOR_NAME[band.color],
          meaning(band)
        ]),
        numeric: [0]
      },
      ...notes
    ]
  };
}

// ../../../eaglekit/src/tools/calc/resistor-color-code/options.ts
var digits = {
  black: s29.digitOption(s29.black, 0),
  brown: s29.digitOption(s29.brown, 1),
  red: s29.digitOption(s29.red, 2),
  orange: s29.digitOption(s29.orange, 3),
  yellow: s29.digitOption(s29.yellow, 4),
  green: s29.digitOption(s29.green, 5),
  blue: s29.digitOption(s29.blue, 6),
  violet: s29.digitOption(s29.violet, 7),
  grey: s29.digitOption(s29.grey, 8),
  white: s29.digitOption(s29.white, 9)
};
var decoding = (values) => values.mode === "decode";
var fields23 = {
  mode: field.segmented(s29.mode, { decode: s29.decode, encode: s29.encode }, "decode"),
  bands: field.segmented(s29.bands, { "4": s29.fourBands, "5": s29.fiveBands, "6": s29.sixBands }, "4"),
  value: field.text(s29.value, "4.7k", {
    mono: true,
    help: s29.valueHelp,
    maxLength: 40,
    when: (values) => values.mode === "encode"
  }),
  d1: field.select(s29.digit1, digits, "yellow", { when: decoding }),
  d2: field.select(s29.digit2, digits, "violet", { when: decoding }),
  d3: field.select(s29.digit3, digits, "black", {
    when: (values) => decoding(values) && values.bands !== "4"
  }),
  multiplier: field.select(
    s29.multiplier,
    {
      black: s29.multiplierOption(s29.black, "1"),
      brown: s29.multiplierOption(s29.brown, "10"),
      red: s29.multiplierOption(s29.red, "100"),
      orange: s29.multiplierOption(s29.orange, "1k"),
      yellow: s29.multiplierOption(s29.yellow, "10k"),
      green: s29.multiplierOption(s29.green, "100k"),
      blue: s29.multiplierOption(s29.blue, "1M"),
      violet: s29.multiplierOption(s29.violet, "10M"),
      grey: s29.multiplierOption(s29.grey, "100M"),
      white: s29.multiplierOption(s29.white, "1G"),
      gold: s29.multiplierOption(s29.gold, "0.1"),
      silver: s29.multiplierOption(s29.silver, "0.01")
    },
    "red",
    { when: decoding }
  ),
  tolerance: field.select(
    s29.tolerance,
    {
      brown: s29.toleranceOption(s29.brown, "1"),
      red: s29.toleranceOption(s29.red, "2"),
      orange: s29.toleranceOption(s29.orange, "0.05"),
      yellow: s29.toleranceOption(s29.yellow, "0.02"),
      green: s29.toleranceOption(s29.green, "0.5"),
      blue: s29.toleranceOption(s29.blue, "0.25"),
      violet: s29.toleranceOption(s29.violet, "0.1"),
      grey: s29.toleranceOption(s29.grey, "0.01"),
      gold: s29.toleranceOption(s29.gold, "5"),
      silver: s29.toleranceOption(s29.silver, "10"),
      none: s29.toleranceOption(s29.none, "20")
    },
    "gold"
  ),
  tempco: field.select(
    s29.tempco,
    {
      black: s29.tempcoOption(s29.black, 250),
      brown: s29.tempcoOption(s29.brown, 100),
      red: s29.tempcoOption(s29.red, 50),
      orange: s29.tempcoOption(s29.orange, 15),
      yellow: s29.tempcoOption(s29.yellow, 25),
      green: s29.tempcoOption(s29.green, 20),
      blue: s29.tempcoOption(s29.blue, 10),
      violet: s29.tempcoOption(s29.violet, 5),
      grey: s29.tempcoOption(s29.grey, 1)
    },
    "brown",
    { when: (values) => values.bands === "6" }
  )
};

// ../../../eaglekit/src/tools/calc/resolution-calculator/strings.ts
var s30 = defineStrings("calc/resolution-calculator", {
  formTitle: "Screen",
  resultTitle: "Resolution",
  width: "Width",
  height: "Height",
  pixelsUnit: "px",
  diagonal: "Diagonal size",
  diagonalHelp: "Measured corner to corner across the visible picture.",
  unit: "Diagonal in",
  inches: "Inches",
  centimetres: "Centimetres",
  enterPixels: "Enter a width and a height in pixels, greater than zero.",
  wholePixels: "Pixel counts are whole numbers.",
  tooManyPixels: (max) => `Each side can be at most ${max} pixels.`,
  enterDiagonal: "Enter a diagonal size greater than zero.",
  ppi: "Pixel density",
  ppiValue: (value) => `${value} PPI`,
  megapixels: "Megapixels",
  megapixelsValue: (value) => `${value} MP`,
  ratio: "Aspect ratio",
  exactly: (name) => `Exactly ${name}`,
  closeTo: (name) => `Close to ${name}`,
  noCommonName: "Not close to a common ratio",
  details: "Details",
  totalPixels: "Total pixels",
  pixelPitch: "Pixel pitch",
  millimetres: (value) => `${value} mm`,
  physicalSize: "Visible area",
  inchesSize: (width, height) => `${width} \xD7 ${height} in`,
  cmSize: (width, height) => `${width} \xD7 ${height} cm`,
  diagonalPixels: "Diagonal in pixels",
  pixelsValue: (value) => `${value} px`,
  distance: "Pixels blend from about",
  distanceValue: (inches, cm) => `${inches} in (${cm} cm)`,
  distanceHint: "Beyond this distance a person with typical (20/20) eyesight cannot pick out single pixels.",
  squareNote: "Assumes square pixels, as on almost every modern screen."
});

// ../../../eaglekit/src/tools/calc/resolution-calculator/logic.ts
var MAX_SIDE2 = 1e6;
var ARCMINUTE = Math.PI / (180 * 60);
function resolve(inputs) {
  const { width, height } = inputs;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new ToolError(s30.enterPixels);
  }
  if (!Number.isInteger(width) || !Number.isInteger(height)) throw new ToolError(s30.wholePixels);
  if (width > MAX_SIDE2 || height > MAX_SIDE2) {
    throw new ToolError(s30.tooManyPixels(formatNumber(MAX_SIDE2)));
  }
  if (!Number.isFinite(inputs.diagonal) || inputs.diagonal <= 0) {
    throw new ToolError(s30.enterDiagonal);
  }
  const diagonalInches = inputs.unit === "cm" ? inputs.diagonal / CM_PER_INCH : inputs.diagonal;
  const ppi = pixelsPerInch(width, height, diagonalInches);
  const totalPixels = width * height;
  return {
    ppi,
    totalPixels,
    megapixels: totalPixels / 1e6,
    ratio: reduceRatio(width, height),
    named: nearestNamedRatio(width, height),
    pitchMm: CM_PER_INCH * 10 / ppi,
    sizeInches: screenSize(width, height, diagonalInches),
    diagonalPixels: Math.hypot(width, height),
    blendInches: 1 / (ppi * Math.tan(ARCMINUTE))
  };
}
function ratioHint(named) {
  if (!named) return s30.noCommonName;
  return named.exact ? s30.exactly(named.label) : s30.closeTo(named.label);
}
function calculate24(inputs) {
  const r = resolve(inputs);
  const { width, height } = r.sizeInches;
  return {
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s30.ppi, value: s30.ppiValue(formatNumber(r.ppi, 2)) },
          { label: s30.megapixels, value: s30.megapixelsValue(formatNumber(r.megapixels, 2)) },
          { label: s30.ratio, value: `${r.ratio.a}:${r.ratio.b}`, hint: ratioHint(r.named) }
        ]
      },
      {
        kind: "rows",
        title: s30.details,
        rows: [
          { label: s30.totalPixels, value: formatNumber(r.totalPixels, 0), mono: true, copy: true },
          { label: s30.pixelPitch, value: s30.millimetres(formatNumber(r.pitchMm, 4)), mono: true },
          {
            label: s30.physicalSize,
            value: s30.inchesSize(formatNumber(width, 2), formatNumber(height, 2)),
            hint: s30.cmSize(
              formatNumber(width * CM_PER_INCH, 2),
              formatNumber(height * CM_PER_INCH, 2)
            ),
            mono: true
          },
          {
            label: s30.diagonalPixels,
            value: s30.pixelsValue(formatNumber(r.diagonalPixels, 2)),
            mono: true
          },
          {
            label: s30.distance,
            value: s30.distanceValue(
              formatNumber(r.blendInches, 1),
              formatNumber(r.blendInches * CM_PER_INCH, 0)
            ),
            hint: s30.distanceHint
          }
        ]
      },
      { kind: "note", tone: "info", text: s30.squareNote }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/resolution-calculator/options.ts
var fields24 = {
  width: field.number(s30.width, 3840, { min: 0, step: 1, unit: s30.pixelsUnit }),
  height: field.number(s30.height, 2160, { min: 0, step: 1, unit: s30.pixelsUnit }),
  diagonal: field.number(s30.diagonal, 27, { min: 0, step: 0.1, help: s30.diagonalHelp }),
  unit: field.segmented(s30.unit, { in: s30.inches, cm: s30.centimetres }, "in")
};

// ../../../eaglekit/src/tools/calc/roman-numeral-converter/strings.ts
var s31 = defineStrings("calc/roman-numeral-converter", {
  input: "Number or Roman numeral",
  inputHelp: "Type 1 to 3999 to get a numeral, or a numeral such as MCMXCIV to get its value.",
  convert: "Convert",
  result: "Result",
  romanNumeral: "Roman numeral",
  number: "Number",
  parts: "How it adds up",
  part: "Part",
  value: "Value",
  sum: (parts, total) => `${parts} = ${total}`,
  standardForm: "Standard form",
  notStandard: (input, standard) => `\u201C${input}\u201D is not written the standard way. Its value is read by the usual rule, and the standard form is ${standard}.`,
  enterSomething: "Enter a number from 1 to 3999, or a Roman numeral.",
  zero: "There is no Roman numeral for zero.",
  zeroDetail: "The Romans had no symbol for zero; the numerals start at I (1).",
  tooLarge: "Standard Roman numerals stop at 3999 (MMMCMXCIX).",
  tooLargeDetail: "Larger values used a bar over a letter to multiply it by 1,000, which has no agreed plain-text form.",
  wholeOnly: "Only whole numbers from 1 to 3999 have Roman numerals.",
  notANumeral: (character) => `\u201C${character}\u201D is not a Roman numeral letter.`,
  numeralLetters: "Roman numerals use only I, V, X, L, C, D and M.",
  numeralTooLarge: "That numeral adds up to more than 3999, the largest standard value.",
  numeralTooLong: "That numeral is too long to be a standard Roman numeral."
});

// ../../../eaglekit/src/tools/calc/roman-numeral-converter/logic.ts
var TABLE = [
  ["M", 1e3],
  ["CM", 900],
  ["D", 500],
  ["CD", 400],
  ["C", 100],
  ["XC", 90],
  ["L", 50],
  ["XL", 40],
  ["X", 10],
  ["IX", 9],
  ["V", 5],
  ["IV", 4],
  ["I", 1]
];
var LETTERS = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1e3 };
var UNICODE_NUMERALS = "I II III IV V VI VII VIII IX X XI XII L C D M".split(" ");
var STANDARD = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
function romanParts(value) {
  if (!Number.isInteger(value)) throw new ToolError(s31.wholeOnly);
  if (value === 0) throw new ToolError(s31.zero, { detail: s31.zeroDetail });
  if (value < 0) throw new ToolError(s31.wholeOnly);
  if (value > 3999) throw new ToolError(s31.tooLarge, { detail: s31.tooLargeDetail });
  const parts = [];
  let rest = value;
  for (const [symbol, amount] of TABLE) {
    while (rest >= amount) {
      parts.push([symbol, amount]);
      rest -= amount;
    }
  }
  return parts;
}
function toRoman(value) {
  return romanParts(value).map(([symbol]) => symbol).join("");
}
function normalizeNumeral(text) {
  let result = "";
  for (const character of text.replace(/\s/g, "")) {
    const code2 = character.codePointAt(0) ?? 0;
    if (code2 >= 8544 && code2 <= 8575) result += UNICODE_NUMERALS[(code2 - 8544) % 16] ?? "";
    else result += character.toUpperCase();
  }
  return result;
}
function fromRoman(text) {
  const numeral = normalizeNumeral(text);
  if (numeral === "") throw new ToolError(s31.enterSomething);
  if (numeral.length > 20) throw new ToolError(s31.numeralTooLong);
  const values = [];
  for (const character of numeral) {
    const value = LETTERS[character];
    if (value === void 0) {
      throw new ToolError(s31.notANumeral(character), { detail: s31.numeralLetters });
    }
    values.push(value);
  }
  let total = 0;
  values.forEach((value, index) => {
    const next = values[index + 1] ?? 0;
    total += value < next ? -value : value;
  });
  if (total > 3999) throw new ToolError(s31.numeralTooLarge);
  if (total <= 0) throw new ToolError(s31.zero, { detail: s31.zeroDetail });
  return { value: total, numeral, standard: STANDARD.test(numeral) };
}
function calculate25(inputs) {
  const text = inputs.input.trim();
  if (text === "") throw new ToolError(s31.enterSomething);
  if (/^[+-]?[\d.,]*\d[\d.,]*$/.test(text)) {
    const value = Number(text.replace(/,/g, ""));
    const parts = romanParts(value);
    const numeral = parts.map(([symbol]) => symbol).join("");
    return {
      sections: [
        {
          kind: "stats",
          stats: [
            { label: s31.romanNumeral, value: numeral },
            { label: s31.number, value: String(value) }
          ]
        },
        partsTable(parts, value)
      ]
    };
  }
  const parsed = fromRoman(text);
  const standard = toRoman(parsed.value);
  const sections = [
    {
      kind: "stats",
      stats: [
        { label: s31.number, value: String(parsed.value) },
        { label: s31.standardForm, value: standard }
      ]
    }
  ];
  if (!parsed.standard) {
    sections.push({ kind: "note", tone: "warn", text: s31.notStandard(parsed.numeral, standard) });
  }
  sections.push(partsTable(romanParts(parsed.value), parsed.value));
  return { sections };
}
function partsTable(parts, total) {
  return {
    kind: "table",
    title: s31.sum(parts.map(([, amount]) => amount).join(" + "), String(total)),
    columns: [s31.part, s31.value],
    rows: parts.map(([symbol, amount]) => [symbol, String(amount)]),
    numeric: [1]
  };
}

// ../../../eaglekit/src/tools/calc/roman-numeral-converter/options.ts
var fields25 = {
  input: field.text(s31.input, "2026", { help: s31.inputHelp, mono: true, maxLength: 40 })
};

// ../../../eaglekit/src/tools/calc/scientific-calculator-pro/strings.ts
var s32 = defineStrings("calc/scientific-calculator-pro", {
  formTitle: "Expression",
  resultTitle: "Result",
  expression: "Expression",
  expressionHelp: "Type a formula, or use the keys below. Names are not case-sensitive.",
  sample: "2 \xD7 sin(30) + nCr(10, 3)",
  angle: "Angles in",
  degrees: "Degrees",
  radians: "Radians",
  registerA: "Memory A",
  registerB: "Memory B",
  registerC: "Memory C",
  registerM: "Memory M",
  insert: "Insert",
  insertKey: (text) => `Insert ${text}`,
  memory: "Memory",
  storeIn: (name) => `Store in ${name}`,
  addToM: "M+",
  addToMLabel: "M+, add the result to memory M",
  subtractFromM: "M\u2212",
  subtractFromMLabel: "M\u2212, subtract the result from memory M",
  clearM: "MC",
  clearMLabel: "MC, clear memory M",
  clearExpression: "Clear",
  memoryHelp: "Use A, B, C and M by name in an expression.",
  empty: "Type an expression to see its value.",
  result: "Result",
  angleRow: "Angle unit",
  memoryRow: (name) => `Memory ${name}`,
  precisionNote: "Results are shown to 12 significant digits; whole numbers below one quadrillion are shown in full.",
  tooLong: (max) => `An expression can be at most ${max} characters long.`,
  tooDeep: "The expression is nested too deeply.",
  incomplete: "The expression is incomplete.",
  unexpected: (text, position) => `Unexpected "${text}" at character ${position}.`,
  unexpectedDetail: "Check for a missing operator, number or bracket there.",
  missingClose: "A bracket is opened but never closed.",
  unknownName: (name) => `"${name}" is not a function, constant or memory name.`,
  needsBrackets: (name) => `Put the value for ${name} in brackets, as in ${name}(2).`,
  notAFunction: (name) => `${name} is a value, not a function.`,
  argumentCount: (name, expected) => `${name} takes ${expected}.`,
  oneValue: "one value",
  oneOrTwoValues: "one or two values",
  twoValues: "two values",
  percentSign: "The % sign is not used here. Write a percentage as a fraction, such as 15/100, and a remainder with mod.",
  divideByZero: "Division by zero is undefined.",
  noRealResult: (name) => `${name} has no real result for that value.`,
  tooLarge: "The result is too large to represent.",
  tanUndefined: "The tangent of an odd multiple of 90\xB0 is undefined.",
  factorialWhole: "Factorial needs a whole number from 0 to 170.",
  countingWhole: (name) => `${name} needs whole numbers that are zero or more.`,
  logBase: "A logarithm base must be positive and not 1.",
  rootDegree: "The degree of a root cannot be zero."
});

// ../../../eaglekit/src/tools/calc/scientific-calculator-pro/evaluate.ts
var MAX_LENGTH3 = 500;
var MAX_DEPTH = 200;
var OPERATOR_ALIASES = {
  "\xD7": "*",
  "\xB7": "*",
  "\u22C5": "*",
  "\xF7": "/",
  "\u2212": "-",
  "\u2013": "-"
};
var OPERATORS = /* @__PURE__ */ new Set(["+", "-", "*", "/", "^", "!", "(", ")", ",", "\u221A"]);
var NUMBER5 = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
var NAME2 = /^[A-Za-z_][A-Za-z0-9_]*/;
function tokenize(input) {
  const tokens = [];
  let index = 0;
  while (index < input.length) {
    const rest = input.slice(index);
    const char = rest[0] ?? "";
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    const number = NUMBER5.exec(rest);
    if (number) {
      tokens.push({ kind: "number", value: Number(number[0]), at: index, text: number[0] });
      index += number[0].length;
      continue;
    }
    const name = NAME2.exec(rest);
    if (name) {
      tokens.push({ kind: "name", value: name[0].toLowerCase(), at: index, text: name[0] });
      index += name[0].length;
      continue;
    }
    if (char === "\u03C0") {
      tokens.push({ kind: "name", value: "pi", at: index, text: char });
      index += 1;
      continue;
    }
    if (rest.startsWith("**")) {
      tokens.push({ kind: "op", value: "^", at: index, text: "**" });
      index += 2;
      continue;
    }
    const op = OPERATOR_ALIASES[char] ?? char;
    if (OPERATORS.has(op)) {
      tokens.push({ kind: "op", value: op, at: index, text: char });
      index += 1;
      continue;
    }
    if (char === "%") throw new ToolError(s32.percentSign);
    const whole3 = String.fromCodePoint(rest.codePointAt(0) ?? 0);
    throw new ToolError(s32.unexpected(whole3, index + 1), { detail: s32.unexpectedDetail });
  }
  return tokens;
}
function checked3(value, name) {
  if (Number.isNaN(value)) throw new ToolError(s32.noRealResult(name));
  if (!Number.isFinite(value)) throw new ToolError(s32.tooLarge);
  return value;
}
function quarterTurns(x, angle) {
  const turns = angle === "deg" ? x / 90 : x / (Math.PI / 2);
  const whole3 = Math.round(turns);
  if (Math.abs(whole3) > 1e9) return null;
  const exact = angle === "deg" ? turns === whole3 : Math.abs(turns - whole3) <= 8 * Number.EPSILON * Math.abs(whole3);
  return exact ? (whole3 % 4 + 4) % 4 : null;
}
var toRadians = (x, angle) => angle === "deg" ? x * Math.PI / 180 : x;
var fromRadians = (x, angle) => angle === "deg" ? x * 180 / Math.PI : x;
function wholeAtLeastZero(value, name) {
  if (!Number.isInteger(value) || value < 0) throw new ToolError(s32.countingWhole(name));
  return value;
}
var MAX_BITS = 1030;
function permutations(n, k) {
  wholeAtLeastZero(n, "nPr");
  wholeAtLeastZero(k, "nPr");
  if (k > n) return 0;
  let result = BigInt(1);
  for (let i = 0; i < k; i += 1) {
    result *= BigInt(n - i);
    if (result.toString(2).length > MAX_BITS) throw new ToolError(s32.tooLarge);
  }
  return checked3(Number(result), "nPr");
}
function combinations(n, k) {
  wholeAtLeastZero(n, "nCr");
  wholeAtLeastZero(k, "nCr");
  if (k > n) return 0;
  const steps = Math.min(k, n - k);
  let result = BigInt(1);
  for (let i = 1; i <= steps; i += 1) {
    result = result * BigInt(n - steps + i) / BigInt(i);
    if (result.toString(2).length > MAX_BITS) throw new ToolError(s32.tooLarge);
  }
  return checked3(Number(result), "nCr");
}
function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new ToolError(s32.factorialWhole);
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}
function modulo(x, y) {
  if (y === 0) throw new ToolError(s32.divideByZero);
  const remainder = x % y;
  return remainder !== 0 && remainder < 0 !== y < 0 ? remainder + y : remainder;
}
var one = (run) => ({
  arity: [1, 1],
  run: ([x = 0], context) => run(x, context)
});
function positiveFor(name, x) {
  if (x <= 0) throw new ToolError(s32.noRealResult(name));
  return x;
}
var FUNCTIONS = {
  sin: one((x, { angle }) => {
    const quarter = quarterTurns(x, angle);
    if (quarter !== null) return [0, 1, 0, -1][quarter] ?? 0;
    return Math.sin(toRadians(x, angle));
  }),
  cos: one((x, { angle }) => {
    const quarter = quarterTurns(x, angle);
    if (quarter !== null) return [1, 0, -1, 0][quarter] ?? 0;
    return Math.cos(toRadians(x, angle));
  }),
  tan: one((x, { angle }) => {
    const quarter = quarterTurns(x, angle);
    if (quarter === 1 || quarter === 3) throw new ToolError(s32.tanUndefined);
    if (quarter !== null) return 0;
    return Math.tan(toRadians(x, angle));
  }),
  asin: one((x, { angle }) => fromRadians(checked3(Math.asin(x), "asin"), angle)),
  acos: one((x, { angle }) => fromRadians(checked3(Math.acos(x), "acos"), angle)),
  atan: one((x, { angle }) => fromRadians(Math.atan(x), angle)),
  sinh: one((x) => checked3(Math.sinh(x), "sinh")),
  cosh: one((x) => checked3(Math.cosh(x), "cosh")),
  tanh: one((x) => Math.tanh(x)),
  asinh: one((x) => Math.asinh(x)),
  acosh: one((x) => checked3(Math.acosh(x), "acosh")),
  atanh: one((x) => {
    if (Math.abs(x) >= 1) throw new ToolError(s32.noRealResult("atanh"));
    return Math.atanh(x);
  }),
  sqrt: one((x) => checked3(Math.sqrt(x), "sqrt")),
  cbrt: one((x) => Math.cbrt(x)),
  root: {
    arity: [2, 2],
    run: ([x = 0, n = 0]) => {
      if (n === 0) throw new ToolError(s32.rootDegree);
      if (x < 0 && Number.isInteger(n) && Math.abs(n) % 2 === 1) return -((-x) ** (1 / n));
      return checked3(x ** (1 / n), "root");
    }
  },
  ln: one((x) => Math.log(positiveFor("ln", x))),
  log: {
    arity: [1, 2],
    run: ([x = 0, base]) => {
      positiveFor("log", x);
      if (base === void 0) return Math.log10(x);
      if (base <= 0 || base === 1) throw new ToolError(s32.logBase);
      return Math.log(x) / Math.log(base);
    }
  },
  log2: one((x) => Math.log2(positiveFor("log2", x))),
  exp: one((x) => checked3(Math.exp(x), "exp")),
  abs: one((x) => Math.abs(x)),
  floor: one((x) => Math.floor(x)),
  ceil: one((x) => Math.ceil(x)),
  round: one((x) => Math.round(x)),
  ncr: { arity: [2, 2], run: ([n = 0, k = 0]) => combinations(n, k) },
  npr: { arity: [2, 2], run: ([n = 0, k = 0]) => permutations(n, k) }
};
var CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
  phi: (1 + Math.sqrt(5)) / 2
};
var REGISTERS = /* @__PURE__ */ new Set(["a", "b", "c", "m"]);
function arityText(arity) {
  if (arity[0] === 2) return s32.twoValues;
  return arity[1] === 2 ? s32.oneOrTwoValues : s32.oneValue;
}
var Parser = class {
  constructor(tokens, context) {
    this.tokens = tokens;
    this.context = context;
  }
  tokens;
  context;
  index = 0;
  depth = 0;
  peek() {
    return this.tokens[this.index];
  }
  isOp(value, token = this.peek()) {
    return token?.kind === "op" && token.value === value;
  }
  fail(token) {
    if (!token) throw new ToolError(s32.incomplete);
    throw new ToolError(s32.unexpected(token.text, token.at + 1), { detail: s32.unexpectedDetail });
  }
  parse() {
    const value = this.additive();
    const extra = this.peek();
    if (extra) this.fail(extra);
    return value;
  }
  additive() {
    let value = this.term();
    for (; ; ) {
      if (this.isOp("+")) {
        this.index += 1;
        value = checked3(value + this.term(), "+");
      } else if (this.isOp("-")) {
        this.index += 1;
        value = checked3(value - this.term(), "\u2212");
      } else {
        return value;
      }
    }
  }
  /** Whether the next token can start a factor written straight after another: 2π, 3(4). */
  impliesMultiplication() {
    const token = this.peek();
    if (!token) return false;
    if (token.kind === "name") return token.value !== "mod";
    return this.isOp("(") || this.isOp("\u221A");
  }
  term() {
    let value = this.unary();
    for (; ; ) {
      const token = this.peek();
      if (this.isOp("*")) {
        this.index += 1;
        value = checked3(value * this.unary(), "\xD7");
      } else if (this.isOp("/")) {
        this.index += 1;
        const divisor = this.unary();
        if (divisor === 0) throw new ToolError(s32.divideByZero);
        value = checked3(value / divisor, "\xF7");
      } else if (token?.kind === "name" && token.value === "mod") {
        this.index += 1;
        value = modulo(value, this.unary());
      } else if (this.impliesMultiplication()) {
        value = checked3(value * this.unary(), "\xD7");
      } else {
        return value;
      }
    }
  }
  unary() {
    this.depth += 1;
    if (this.depth > MAX_DEPTH) throw new ToolError(s32.tooDeep);
    try {
      if (this.isOp("-")) {
        this.index += 1;
        return -this.unary();
      }
      if (this.isOp("+")) {
        this.index += 1;
        return this.unary();
      }
      if (this.isOp("\u221A")) {
        this.index += 1;
        return checked3(Math.sqrt(this.unary()), "\u221A");
      }
      return this.power();
    } finally {
      this.depth -= 1;
    }
  }
  power() {
    const base = this.postfix();
    if (!this.isOp("^")) return base;
    this.index += 1;
    const exponent = this.unary();
    if (base === 0 && exponent < 0) throw new ToolError(s32.divideByZero);
    return checked3(base ** exponent, "^");
  }
  postfix() {
    let value = this.primary();
    while (this.isOp("!")) {
      this.index += 1;
      value = factorial(value);
    }
    return value;
  }
  primary() {
    const token = this.peek();
    if (!token) this.fail(token);
    if (token.kind === "number") {
      this.index += 1;
      return checked3(token.value, token.text);
    }
    if (this.isOp("(")) {
      this.index += 1;
      const value = this.additive();
      if (!this.isOp(")")) {
        if (!this.peek()) throw new ToolError(s32.missingClose);
        this.fail(this.peek());
      }
      this.index += 1;
      return value;
    }
    if (token.kind === "name") return this.name(token);
    return this.fail(token);
  }
  name(token) {
    this.index += 1;
    const fn = Object.hasOwn(FUNCTIONS, token.value) ? FUNCTIONS[token.value] : void 0;
    if (fn) {
      if (!this.isOp("(")) throw new ToolError(s32.needsBrackets(token.text));
      this.index += 1;
      const args = [];
      if (!this.isOp(")")) {
        args.push(this.additive());
        while (this.isOp(",")) {
          this.index += 1;
          args.push(this.additive());
        }
      }
      if (!this.isOp(")")) {
        if (!this.peek()) throw new ToolError(s32.missingClose);
        this.fail(this.peek());
      }
      this.index += 1;
      if (args.length < fn.arity[0] || args.length > fn.arity[1]) {
        throw new ToolError(s32.argumentCount(token.text, arityText(fn.arity)));
      }
      return checked3(fn.run(args, this.context), token.text);
    }
    if (Object.hasOwn(CONSTANTS, token.value)) return CONSTANTS[token.value] ?? 0;
    if (REGISTERS.has(token.value)) {
      const key = token.value;
      return checked3(this.context.registers[key], token.text);
    }
    throw new ToolError(s32.unknownName(token.text));
  }
};
function evaluate(expression, context) {
  if ([...expression].length > MAX_LENGTH3) throw new ToolError(s32.tooLong(MAX_LENGTH3));
  const tokens = tokenize(expression);
  if (tokens.length === 0) throw new ToolError(s32.incomplete);
  const value = new Parser(tokens, context).parse();
  return Object.is(value, -0) ? 0 : value;
}
var FULL_INTEGER_LIMIT = 1e15;
var SIGNIFICANT2 = 12;
function display(value) {
  if (!Number.isFinite(value)) return "\u2013";
  if (Number.isInteger(value) && Math.abs(value) < FULL_INTEGER_LIMIT) return String(value);
  const rounded = Number(value.toPrecision(SIGNIFICANT2));
  const magnitude = Math.abs(rounded);
  if (magnitude !== 0 && (magnitude >= FULL_INTEGER_LIMIT || magnitude < 1e-9)) {
    return rounded.toExponential().replace("e+", "e");
  }
  return String(rounded);
}

// ../../../eaglekit/src/tools/calc/scientific-calculator-pro/logic.ts
function contextOf(inputs) {
  return {
    angle: inputs.angle,
    registers: { a: inputs.a, b: inputs.b, c: inputs.c, m: inputs.m }
  };
}
function calculate26(inputs) {
  if (inputs.expression.trim() === "") {
    return { sections: [{ kind: "note", tone: "info", text: s32.empty }] };
  }
  const value = evaluate(inputs.expression, contextOf(inputs));
  const shown = display(value);
  return {
    sections: [
      { kind: "stats", stats: [{ label: s32.result, value: shown }] },
      {
        kind: "rows",
        rows: [
          { label: s32.result, value: shown, mono: true, copy: true },
          { label: s32.angleRow, value: inputs.angle === "deg" ? s32.degrees : s32.radians },
          { label: s32.memoryRow("A"), value: display(inputs.a), mono: true },
          { label: s32.memoryRow("B"), value: display(inputs.b), mono: true },
          { label: s32.memoryRow("C"), value: display(inputs.c), mono: true },
          { label: s32.memoryRow("M"), value: display(inputs.m), mono: true }
        ]
      },
      { kind: "note", tone: "neutral", text: s32.precisionNote }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/scientific-calculator-pro/options.ts
var fields26 = {
  expression: field.text(s32.expression, s32.sample, {
    mono: true,
    maxLength: MAX_LENGTH3,
    help: s32.expressionHelp
  }),
  angle: field.segmented(s32.angle, { deg: s32.degrees, rad: s32.radians }, "deg"),
  a: field.number(s32.registerA, 0),
  b: field.number(s32.registerB, 0),
  c: field.number(s32.registerC, 0),
  m: field.number(s32.registerM, 0, { help: s32.memoryHelp })
};

// ../../../eaglekit/src/tools/calc/sleep-calculator/strings.ts
var s33 = defineStrings("calc/sleep-calculator", {
  formTitle: "Your night",
  resultTitle: "Suggested times",
  mode: "I know",
  modeWake: "When I must wake up",
  modeBed: "When I go to bed",
  wakeAt: "Wake-up time",
  bedAt: "Bedtime",
  timePlaceholder: "7:00 or 7 am",
  fallAsleep: "Time to fall asleep",
  fallAsleepHelp: "Most people take 10 to 20 minutes.",
  cycle: "Sleep cycle length",
  cycleHelp: "About 90 minutes on average; it varies from person to person.",
  minutesUnit: "min",
  clock: "Clock",
  clock24: "24-hour",
  clock12: "12-hour",
  clock24Value: (hours, minutes) => `${hours}:${minutes}`,
  clock12Value: (hours, minutes, pm) => `${hours}:${minutes} ${pm ? "pm" : "am"}`,
  sleepLength: (hours, minutes) => minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`,
  summaryBed: (time, length) => `Go to bed at ${time} for five full cycles (${length} of sleep).`,
  summaryWake: (time, length) => `Set your alarm for ${time} for five full cycles (${length} of sleep).`,
  bestBedtime: "Bedtime for 5 cycles",
  longerBedtime: "Bedtime for 6 cycles",
  bestWake: "Wake up after 5 cycles",
  longerWake: "Wake up after 6 cycles",
  hintCycles: (length) => `${length} asleep`,
  tableTitleBed: "Bedtimes",
  tableTitleWake: "Wake-up times",
  columnCycles: "Cycles",
  columnSleep: "Sleep",
  columnBed: "Go to bed",
  columnWake: "Wake up",
  columnAdvice: "Meets adult advice",
  yes: "Yes, 7 h or more",
  no: "No, under 7 h",
  fallAsleepRange: "Time to fall asleep must be from 0 to 120 minutes.",
  cycleRange: "Cycle length must be from 60 to 120 minutes.",
  disclaimer: "Cycle timing is a rule of thumb, not a measurement of your sleep. Adults are generally advised to sleep at least 7 hours a night. If you are often tired however long you sleep, talk to a health professional."
});

// ../../../eaglekit/src/tools/calc/sleep-calculator/logic.ts
var CYCLE_COUNTS = [3, 4, 5, 6];
var wrap = (ms) => (ms % DAY + DAY) % DAY;
function checkedMinutes(value, min, max, message) {
  if (!Number.isFinite(value) || value < min || value > max) throw new ToolError(message);
  return value;
}
function suggestions(inputs) {
  const fallAsleep = checkedMinutes(inputs.fallAsleep, 0, 120, s33.fallAsleepRange) * MINUTE;
  const cycle = checkedMinutes(inputs.cycle, 60, 120, s33.cycleRange) * MINUTE;
  if (inputs.mode === "wake") {
    const wake = parseTimeOfDay(inputs.wakeAt);
    return [...CYCLE_COUNTS].reverse().map((cycles) => ({
      cycles,
      sleepMs: cycles * cycle,
      time: wrap(wake - cycles * cycle - fallAsleep)
    }));
  }
  const bed = parseTimeOfDay(inputs.bedAt);
  return CYCLE_COUNTS.map((cycles) => ({
    cycles,
    sleepMs: cycles * cycle,
    time: wrap(bed + fallAsleep + cycles * cycle)
  }));
}
function formatClock2(ms, clock2) {
  const totalMinutes = Math.round(wrap(ms) / MINUTE) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  if (clock2 === "12") return s33.clock12Value(hours % 12 || 12, minutes, hours >= 12);
  return s33.clock24Value(String(hours).padStart(2, "0"), minutes);
}
function formatLength(ms) {
  const totalMinutes = Math.round(ms / MINUTE);
  return s33.sleepLength(Math.floor(totalMinutes / 60), totalMinutes % 60);
}
function calculate27(inputs) {
  const list = suggestions(inputs);
  const five = list.find((entry) => entry.cycles === 5);
  const six = list.find((entry) => entry.cycles === 6);
  const wakeMode = inputs.mode === "wake";
  const time = (entry) => formatClock2(entry.time, inputs.clock);
  const length = formatLength(five.sleepMs);
  return {
    summary: {
      tone: "ok",
      text: wakeMode ? s33.summaryBed(time(five), length) : s33.summaryWake(time(five), length)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          {
            label: wakeMode ? s33.bestBedtime : s33.bestWake,
            value: time(five),
            hint: s33.hintCycles(length)
          },
          {
            label: wakeMode ? s33.longerBedtime : s33.longerWake,
            value: time(six),
            hint: s33.hintCycles(formatLength(six.sleepMs))
          }
        ]
      },
      {
        kind: "table",
        title: wakeMode ? s33.tableTitleBed : s33.tableTitleWake,
        columns: [
          wakeMode ? s33.columnBed : s33.columnWake,
          s33.columnCycles,
          s33.columnSleep,
          s33.columnAdvice
        ],
        numeric: [1],
        rows: list.map((entry) => [
          time(entry),
          String(entry.cycles),
          formatLength(entry.sleepMs),
          entry.sleepMs >= 7 * HOUR ? s33.yes : s33.no
        ])
      },
      { kind: "note", tone: "info", text: s33.disclaimer }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/sleep-calculator/options.ts
var fields27 = {
  mode: field.segmented(s33.mode, { wake: s33.modeWake, bed: s33.modeBed }, "wake"),
  wakeAt: field.text(s33.wakeAt, "7:00", {
    placeholder: s33.timePlaceholder,
    maxLength: 16,
    when: (values) => values.mode === "wake"
  }),
  bedAt: field.text(s33.bedAt, "22:30", {
    placeholder: s33.timePlaceholder,
    maxLength: 16,
    when: (values) => values.mode === "bed"
  }),
  fallAsleep: field.number(s33.fallAsleep, 15, {
    min: 0,
    max: 120,
    step: 1,
    unit: s33.minutesUnit,
    help: s33.fallAsleepHelp
  }),
  cycle: field.number(s33.cycle, 90, {
    min: 60,
    max: 120,
    step: 1,
    unit: s33.minutesUnit,
    help: s33.cycleHelp
  }),
  clock: field.segmented(s33.clock, { "24": s33.clock24, "12": s33.clock12 }, "24")
};

// ../../../eaglekit/src/tools/calc/time-calculator/strings.ts
var pad4 = (value) => String(value).padStart(2, "0");
var s34 = defineStrings("calc/time-calculator", {
  times: "Times",
  result: "Result",
  mode: "Calculate",
  shift: "A time plus or minus",
  between: "Time between two times",
  startTime: "Start time",
  timePlaceholder: "09:30 or 9:30 am",
  timeHelp: "A time of day, in 24-hour form or with am or pm.",
  operation: "Operation",
  add: "Add",
  subtract: "Subtract",
  amount: "Hours, minutes and seconds",
  amountPlaceholder: "2h 45m or 2:45",
  amountHelp: "Any mix such as 2h 45m, 2:45, 90 min or 1.5h. A number on its own is minutes.",
  endTime: "End time",
  clock12: "Show 12-hour times",
  now: "Now",
  time24: (hour, minute, second, ms) => `${pad4(hour)}:${pad4(minute)}${second || ms ? `:${pad4(second)}` : ""}${ms ? `.${String(ms).padStart(3, "0")}` : ""}`,
  time12: (hour, minute, second, ms) => `${hour % 12 || 12}:${pad4(minute)}${second || ms ? `:${pad4(second)}` : ""}${ms ? `.${String(ms).padStart(3, "0")}` : ""} ${hour < 12 ? "AM" : "PM"}`,
  sameDay: "Same day",
  nextDay: "Next day",
  previousDay: "Previous day",
  daysLater: (count) => `${pluralize(count, "day")} later`,
  daysEarlier: (count) => `${pluralize(count, "day")} earlier`,
  shiftSummary: (start, amount, result, day) => `${start} plus ${amount} is ${result} (${day.toLowerCase()}).`,
  shiftSummaryMinus: (start, amount, result, day) => `${start} minus ${amount} is ${result} (${day.toLowerCase()}).`,
  betweenSummary: (start, end, length) => `From ${start} to ${end} is ${length}.`,
  overnight: "The end time is earlier than the start time, so it is taken to be on the next day.",
  resultTime: "Time",
  day: "Day",
  length: "Length",
  decimalHours: "Decimal hours",
  totalMinutes: "Minutes",
  totalSeconds: "Seconds",
  details: "Details",
  iso: "ISO 8601",
  clockTimes: "On a 24-hour clock",
  clock12Times: "On a 12-hour clock"
});

// ../../../eaglekit/src/tools/calc/time-calculator/logic.ts
function formatTime(time, clock12) {
  const format = clock12 ? s34.time12 : s34.time24;
  return format(time.hour, time.minute, time.second, time.millisecond);
}
function dayLabel(offset) {
  if (offset === 0) return s34.sameDay;
  if (offset === 1) return s34.nextDay;
  if (offset === -1) return s34.previousDay;
  return offset > 0 ? s34.daysLater(offset) : s34.daysEarlier(-offset);
}
function shiftTime(start, amount, subtract2) {
  const from = parseTimeOfDay(start);
  const by = parseDuration(amount, "minutes");
  return clockTime(from + (subtract2 ? -by : by));
}
function timeBetween(start, end) {
  const from = parseTimeOfDay(start);
  const to = parseTimeOfDay(end);
  return to >= from ? { ms: to - from, overnight: false } : { ms: to + DAY - from, overnight: true };
}
function shiftReadout(inputs) {
  const subtract2 = inputs.operation === "subtract";
  const result = shiftTime(inputs.start, inputs.amount, subtract2);
  const startTime = clockTime(parseTimeOfDay(inputs.start));
  const by = parseDuration(inputs.amount, "minutes");
  const text = formatTime(result, inputs.clock12);
  const day = dayLabel(result.dayOffset);
  const summary = subtract2 ? s34.shiftSummaryMinus : s34.shiftSummary;
  return {
    summary: {
      tone: "info",
      text: summary(formatTime(startTime, inputs.clock12), formatClock(by), text, day)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s34.resultTime, value: text },
          { label: s34.day, value: day }
        ]
      },
      {
        kind: "rows",
        title: s34.details,
        rows: [
          { label: s34.clockTimes, value: formatTime(result, false), mono: true, copy: true },
          { label: s34.clock12Times, value: formatTime(result, true), mono: true, copy: true }
        ]
      }
    ]
  };
}
function betweenReadout(inputs) {
  const { ms, overnight } = timeBetween(inputs.start, inputs.end);
  const start = formatTime(clockTime(parseTimeOfDay(inputs.start)), inputs.clock12);
  const end = formatTime(clockTime(parseTimeOfDay(inputs.end)), inputs.clock12);
  const notes = overnight ? [{ kind: "note", tone: "info", text: s34.overnight }] : [];
  return {
    summary: { tone: "info", text: s34.betweenSummary(start, end, formatClock(ms)) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s34.length, value: formatClock(ms) },
          { label: s34.decimalHours, value: formatNumber(ms / HOUR, 4) },
          { label: s34.totalMinutes, value: formatNumber(ms / MINUTE, 3) },
          { label: s34.totalSeconds, value: formatNumber(ms / SECOND, 3) }
        ]
      },
      ...notes,
      {
        kind: "rows",
        title: s34.details,
        rows: [{ label: s34.iso, value: formatIsoDuration(ms), mono: true, copy: true }]
      }
    ]
  };
}
function calculate28(inputs) {
  return inputs.mode === "between" ? betweenReadout(inputs) : shiftReadout(inputs);
}

// ../../../eaglekit/src/tools/calc/time-calculator/options.ts
var fields28 = {
  mode: field.segmented(s34.mode, { shift: s34.shift, between: s34.between }, "shift"),
  start: field.text(s34.startTime, "09:30", {
    mono: true,
    placeholder: s34.timePlaceholder,
    help: s34.timeHelp,
    maxLength: 32
  }),
  operation: field.segmented(s34.operation, { add: s34.add, subtract: s34.subtract }, "add", {
    when: (values) => values.mode === "shift"
  }),
  amount: field.text(s34.amount, "2h 45m", {
    mono: true,
    placeholder: s34.amountPlaceholder,
    help: s34.amountHelp,
    maxLength: 200,
    when: (values) => values.mode === "shift"
  }),
  end: field.text(s34.endTime, "17:15", {
    mono: true,
    placeholder: s34.timePlaceholder,
    maxLength: 32,
    when: (values) => values.mode === "between"
  }),
  clock12: field.toggle(s34.clock12, false)
};

// ../../../eaglekit/src/tools/calc/time-card-calculator/strings.ts
var s35 = defineStrings("calc/time-card-calculator", {
  formTitle: "Shifts",
  resultTitle: "Hours worked",
  shifts: "Shifts, one per line",
  shiftsHelp: "Day, time in, time out and an optional unpaid break: Mon 9:00 17:30 30. Breaks are minutes unless you write 1h or 0:45.",
  shiftsPlaceholder: "Mon 9:00 17:30 30",
  sampleShifts: "Mon 8:30 17:00 30\nTue 8:30 17:15 30\nWed 9:00 19:30 45\nThu 8:45 17:00 30\nFri 8:30 15:00 0",
  rounding: "Round clock times",
  roundNone: "Exact",
  round5: "Nearest 5 min",
  round6: "Nearest 6 min",
  round15: "Nearest 15 min",
  overtime: "Overtime",
  overtimeNone: "None",
  overtimeWeekly: "Over hours a week",
  overtimeDaily: "Over hours a day",
  weeklyThreshold: "Overtime after, per week",
  dailyThreshold: "Overtime after, per day",
  hoursUnit: "h",
  rate: "Hourly rate",
  rateHelp: "Leave at 0 to show hours only. Any currency.",
  multiplier: "Overtime multiplier",
  multiplierUnit: "\xD7",
  enterShifts: "Enter at least one shift.",
  tooManyShifts: (max) => `Enter at most ${max} shifts.`,
  lineProblem: (line, text) => `Line ${line}: \u201C${text}\u201D is not a shift.`,
  lineHint: "Write a time in and a time out, then an optional break: Mon 9:00 17:30 30.",
  sameTime: (line) => `Line ${line}: the time in and the time out are the same.`,
  breakTooLong: (line) => `Line ${line}: the break is as long as the shift or longer.`,
  negativeBreak: (line) => `Line ${line}: a break cannot be negative.`,
  lineError: (line, message) => `Line ${line}: ${message}`,
  total: "Total hours",
  decimalHint: (decimal2) => `${decimal2} in decimal hours`,
  regular: "Regular",
  overtimeHours: "Overtime",
  pay: "Gross pay",
  payHint: (regular, overtime) => `${regular} regular + ${overtime} overtime`,
  summary: (total, count) => `${total} worked over ${count === 1 ? "1 shift" : `${count} shifts`}.`,
  tableTitle: "Each shift",
  columnDay: "Day",
  columnIn: "In",
  columnOut: "Out",
  columnBreak: "Break",
  columnHours: "Hours",
  shiftNumber: (n) => `Shift ${n}`,
  nextDay: (time) => `${time} (next day)`,
  minutes: (n) => `${n} min`,
  hm: (hours, minutes) => `${hours}:${minutes}`,
  daysTitle: "By day",
  overnightNote: "A shift whose time out is earlier than its time in is counted as running past midnight.",
  dailyNote: "Daily overtime groups shifts by the day written at the start of each line; a line with no day counts as a day of its own."
});

// ../../../eaglekit/src/tools/calc/time-card-calculator/logic.ts
var MAX_SHIFTS = 200;
var AM_PM = /(\d)\s+([ap])\.?\s*(m\.?)?(?=[\s,;-]|$)/gi;
function rethrow(line, error) {
  if (error instanceof ToolError) {
    throw new ToolError(s35.lineError(line, error.message), { detail: error.detail });
  }
  throw error;
}
function parseShift(text, line, roundMinutes) {
  const match = /^([^\d]*)([\s\S]*)$/.exec(text.trim());
  const label = (match?.[1] ?? "").trim().replace(/[:,;\-–—]+$/, "").trim();
  const rest = (match?.[2] ?? "").replace(/[–—]/g, "-").replace(AM_PM, "$1$2$3").replace(/\bto\b/gi, " ").replace(/[-,;]/g, " ").trim();
  const tokens = rest ? rest.split(/\s+/) : [];
  if (tokens.length < 2 || tokens.length > 3) {
    throw new ToolError(s35.lineProblem(line, text.trim()), { detail: s35.lineHint });
  }
  const [inText = "", outText = "", breakText] = tokens;
  let rawStart;
  let rawEnd;
  let breakMs = 0;
  try {
    rawStart = parseTimeOfDay(inText);
    rawEnd = parseTimeOfDay(outText);
    if (breakText !== void 0) breakMs = parseDuration(breakText, "minutes");
  } catch (error) {
    rethrow(line, error);
  }
  if (rawStart === rawEnd) throw new ToolError(s35.sameTime(line));
  if (breakMs < 0) throw new ToolError(s35.negativeBreak(line));
  const overnight = rawEnd < rawStart;
  const unit = roundMinutes * MINUTE;
  const round = (ms) => unit > 0 ? Math.round(ms / unit) * unit : ms;
  const start = round(rawStart);
  const end = round(rawEnd + (overnight ? DAY : 0));
  const span = end - start;
  if (breakMs > 0 && breakMs >= span) throw new ToolError(s35.breakTooLong(line));
  return { line, label, start, end, breakMs, workedMs: span - breakMs, overnight };
}
function parseShifts(text, roundMinutes) {
  const shifts = [];
  text.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    if (shifts.length >= MAX_SHIFTS) throw new ToolError(s35.tooManyShifts(MAX_SHIFTS));
    shifts.push(parseShift(trimmed, index + 1, roundMinutes));
  });
  if (shifts.length === 0) throw new ToolError(s35.enterShifts);
  return shifts;
}
function timeCard(inputs) {
  const roundMinutes = inputs.rounding === "none" ? 0 : Number(inputs.rounding);
  const shifts = parseShifts(inputs.shifts, roundMinutes);
  const totalMs = shifts.reduce((sum, shift) => sum + shift.workedMs, 0);
  const byDay = /* @__PURE__ */ new Map();
  shifts.forEach((shift) => {
    const key = shift.label ? shift.label.toLowerCase() : `\0${shift.line}`;
    const day = byDay.get(key) ?? {
      label: shift.label || s35.shiftNumber(shift.line),
      workedMs: 0,
      overtimeMs: 0
    };
    day.workedMs += shift.workedMs;
    byDay.set(key, day);
  });
  const days = [...byDay.values()];
  let overtimeMs = 0;
  if (inputs.overtime === "weekly") {
    const threshold = Math.max(0, inputs.weeklyThreshold || 0) * HOUR;
    overtimeMs = Math.max(0, totalMs - threshold);
  } else if (inputs.overtime === "daily") {
    const threshold = Math.max(0, inputs.dailyThreshold || 0) * HOUR;
    days.forEach((day) => {
      day.overtimeMs = Math.max(0, day.workedMs - threshold);
      overtimeMs += day.overtimeMs;
    });
  }
  const regularMs = totalMs - overtimeMs;
  const rate = Number.isFinite(inputs.rate) ? inputs.rate : 0;
  let pay;
  if (rate > 0) {
    const multiplier = Number.isFinite(inputs.multiplier) ? inputs.multiplier : 1;
    const regular = regularMs / HOUR * rate;
    const overtime = overtimeMs / HOUR * rate * multiplier;
    pay = { regular, overtime, total: regular + overtime };
  }
  return { shifts, totalMs, regularMs, overtimeMs, days, pay };
}
function hoursMinutes(ms) {
  const minutes = Math.round(ms / MINUTE);
  return s35.hm(Math.floor(minutes / 60), String(minutes % 60).padStart(2, "0"));
}
function clock(ms) {
  const minutes = Math.round(ms / MINUTE) % (24 * 60);
  const text = s35.hm(Math.floor(minutes / 60), String(minutes % 60).padStart(2, "0"));
  return ms >= DAY ? s35.nextDay(text) : text;
}
var money = (value) => formatFixed(value, 2);
function calculate29(inputs) {
  const card = timeCard(inputs);
  const stats = [
    {
      label: s35.total,
      value: hoursMinutes(card.totalMs),
      hint: s35.decimalHint(formatFixed(card.totalMs / HOUR, 2))
    }
  ];
  if (inputs.overtime !== "none") {
    stats.push(
      {
        label: s35.regular,
        value: hoursMinutes(card.regularMs),
        hint: s35.decimalHint(formatFixed(card.regularMs / HOUR, 2))
      },
      {
        label: s35.overtimeHours,
        value: hoursMinutes(card.overtimeMs),
        hint: s35.decimalHint(formatFixed(card.overtimeMs / HOUR, 2))
      }
    );
  }
  if (card.pay) {
    stats.push({
      label: s35.pay,
      value: money(card.pay.total),
      hint: s35.payHint(money(card.pay.regular), money(card.pay.overtime))
    });
  }
  const sections = [
    { kind: "stats", stats },
    {
      kind: "table",
      title: s35.tableTitle,
      columns: [s35.columnDay, s35.columnIn, s35.columnOut, s35.columnBreak, s35.columnHours],
      numeric: [4],
      rows: card.shifts.map((shift) => [
        shift.label || s35.shiftNumber(shift.line),
        clock(shift.start),
        clock(shift.end),
        s35.minutes(formatNumber(shift.breakMs / MINUTE, 1)),
        hoursMinutes(shift.workedMs)
      ])
    }
  ];
  if (inputs.overtime === "daily") {
    sections.push(
      {
        kind: "table",
        title: s35.daysTitle,
        columns: [s35.columnDay, s35.columnHours, s35.overtimeHours],
        numeric: [1, 2],
        rows: card.days.map((day) => [
          day.label,
          hoursMinutes(day.workedMs),
          hoursMinutes(day.overtimeMs)
        ])
      },
      { kind: "note", tone: "info", text: s35.dailyNote }
    );
  }
  if (card.shifts.some((shift) => shift.overnight)) {
    sections.push({ kind: "note", tone: "info", text: s35.overnightNote });
  }
  return {
    summary: { tone: "ok", text: s35.summary(hoursMinutes(card.totalMs), card.shifts.length) },
    sections
  };
}

// ../../../eaglekit/src/tools/calc/time-card-calculator/options.ts
var fields29 = {
  shifts: field.text(s35.shifts, s35.sampleShifts, {
    multiline: true,
    mono: true,
    placeholder: s35.shiftsPlaceholder,
    help: s35.shiftsHelp,
    maxLength: 1e4
  }),
  rounding: field.select(
    s35.rounding,
    { none: s35.roundNone, "5": s35.round5, "6": s35.round6, "15": s35.round15 },
    "none"
  ),
  overtime: field.segmented(
    s35.overtime,
    { none: s35.overtimeNone, weekly: s35.overtimeWeekly, daily: s35.overtimeDaily },
    "weekly"
  ),
  weeklyThreshold: field.number(s35.weeklyThreshold, 40, {
    min: 0,
    max: 168,
    unit: s35.hoursUnit,
    when: (values) => values.overtime === "weekly"
  }),
  dailyThreshold: field.number(s35.dailyThreshold, 8, {
    min: 0,
    max: 24,
    unit: s35.hoursUnit,
    when: (values) => values.overtime === "daily"
  }),
  rate: field.number(s35.rate, 0, { min: 0, max: 1e6, help: s35.rateHelp }),
  multiplier: field.number(s35.multiplier, 1.5, {
    min: 1,
    max: 10,
    step: 0.25,
    unit: s35.multiplierUnit,
    when: (values) => values.overtime !== "none"
  })
};

// ../../../eaglekit/src/tools/calc/week-number/strings.ts
var s36 = defineStrings("calc/week-number", {
  input: "Date",
  week: "Week",
  dateOrWeek: "Date or ISO week",
  placeholder: "Today",
  help: "A date written year first, or a week such as 2026-W11 (add -3 for its Wednesday). Leave it empty for today.",
  today: "Today",
  noSuchWeek: (week, year, weeks) => `There is no week ${week} in ${year}: that year has ${weeks} ISO weeks.`,
  summary: (date, week, year) => `${date} is in week ${week} of ${year}.`,
  isoWeek: "ISO week",
  weekYear: "Week-year",
  dayOfYear: "Day of the year",
  dayOfYearValue: (day, total) => `${day} of ${total}`,
  notations: "ISO 8601 notations",
  weekDate: "Week date",
  ordinalDate: "Ordinal date",
  calendarDate: "Calendar date",
  theWeek: "Monday to Sunday",
  dayColumn: "Day",
  dateColumn: "Date",
  weeksInYear: (year) => `Weeks in ${year}`,
  daysLeft: "Days left in the year",
  daysLeftValue: (count) => pluralize(count, "day"),
  summaryToday: (date, week, year) => `Today, ${date}, is in week ${week} of ${year}.`,
  fromClock: "An empty date means today, as this device\u2019s clock gives it.",
  yearTitle: (year) => `The year ${year}`,
  isoWeeksLabel: "ISO weeks",
  inWeeksLabel: "In whole weeks",
  weeksAndDays: (weeks, days) => `${weeks} weeks and ${pluralize(days, "day")}`,
  daysLabel: "Days",
  longYearThursday: (year) => `${year} has 53 ISO weeks: it starts on a Thursday, so it holds 53 Thursdays, and each ISO week counts in the year of its Thursday.`,
  longYearLeap: (year) => `${year} has 53 ISO weeks: it is a leap year that starts on a Wednesday, so it holds 53 Thursdays, and each ISO week counts in the year of its Thursday.`,
  otherYear: (calendarYear, weekYear) => `This date is in calendar year ${calendarYear} but in ISO week-year ${weekYear}, because its week has more days in ${weekYear}.`
});

// ../../../eaglekit/src/tools/calc/week-number/logic.ts
var WEEK_PATTERN = /^(\d{4})-?W(\d{1,2})(?:-?([1-7]))?$/i;
function weekOneMonday(weekYear) {
  const fourth = toDayNumber({ year: weekYear, month: 1, day: 4 });
  return fourth - (isoWeek({ year: weekYear, month: 1, day: 4 }).weekday - 1);
}
function readDate(input) {
  const match = WEEK_PATTERN.exec(input.trim());
  if (!match) return parseDate(input);
  const [, y = "", w = "", d] = match;
  const weekYear = Number(y);
  const week = Number(w);
  if (weekYear < MIN_YEAR || weekYear > MAX_YEAR) return parseDate(`${y}-01-01`);
  const weeks = weeksInIsoYear(weekYear);
  if (week < 1 || week > weeks) throw new ToolError(s36.noSuchWeek(week, weekYear, weeks));
  return dateFromDayNumber(weekOneMonday(weekYear) + (week - 1) * 7 + Number(d ?? 1) - 1);
}
function yearInWeeks(year) {
  const days = isLeapYear(year) ? 366 : 365;
  const isoWeeks = weeksInIsoYear(year);
  const firstWeekday = isoWeekday({ year, month: 1, day: 1 });
  const longBecause = isoWeeks === 53 ? firstWeekday === 4 ? "starts-thursday" : "leap-starts-wednesday" : null;
  return { days, isoWeeks, wholeWeeks: Math.floor(days / 7), extraDays: days % 7, longBecause };
}
function chosenDate(input, nowMs) {
  if (input.trim() === "") return { date: localDate(nowMs), today: true };
  return { date: readDate(input), today: false };
}
function calculate30(inputs, locale, nowMs = Date.now()) {
  const { date, today } = chosenDate(inputs.date, nowMs);
  const week = isoWeek(date);
  const yearDays = isLeapYear(date.year) ? 366 : 365;
  const day = dayOfYear(date);
  const monday = toDayNumber(date) - (week.weekday - 1);
  const days = [];
  for (let offset = 0; offset < 7; offset += 1) {
    if (monday + offset < toDayNumber({ year: MIN_YEAR, month: 1, day: 1 })) continue;
    if (monday + offset > toDayNumber({ year: MAX_YEAR, month: 12, day: 31 })) continue;
    const each = addDays(date, monday + offset - toDayNumber(date));
    days.push([weekdayName(each, locale), formatDate(each)]);
  }
  const notes = week.weekYear === date.year ? [] : [{ kind: "note", tone: "info", text: s36.otherYear(date.year, week.weekYear) }];
  if (today) notes.unshift({ kind: "note", tone: "info", text: s36.fromClock });
  const yearAsked = WEEK_PATTERN.test(inputs.date.trim()) ? week.weekYear : date.year;
  const year = yearInWeeks(yearAsked);
  const yearSections = [
    {
      kind: "stats",
      title: s36.yearTitle(yearAsked),
      stats: [
        { label: s36.isoWeeksLabel, value: String(year.isoWeeks) },
        { label: s36.inWeeksLabel, value: s36.weeksAndDays(year.wholeWeeks, year.extraDays) },
        { label: s36.daysLabel, value: String(year.days) }
      ]
    }
  ];
  if (year.longBecause) {
    yearSections.push({
      kind: "note",
      tone: "info",
      text: year.longBecause === "starts-thursday" ? s36.longYearThursday(yearAsked) : s36.longYearLeap(yearAsked)
    });
  }
  const summary = (today ? s36.summaryToday : s36.summary)(
    longDate(date, locale),
    week.week,
    week.weekYear
  );
  return {
    summary: { tone: "info", text: summary },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s36.isoWeek, value: String(week.week) },
          { label: s36.weekYear, value: String(week.weekYear) },
          { label: s36.dayOfYear, value: s36.dayOfYearValue(day, yearDays) }
        ]
      },
      ...notes,
      ...yearSections,
      {
        kind: "rows",
        title: s36.notations,
        rows: [
          { label: s36.weekDate, value: formatIsoWeek(date), mono: true, copy: true },
          { label: s36.isoWeek, value: formatIsoWeek(date, false), mono: true, copy: true },
          { label: s36.ordinalDate, value: formatOrdinalDate(date), mono: true, copy: true },
          { label: s36.calendarDate, value: formatDate(date), mono: true, copy: true },
          { label: s36.weeksInYear(week.weekYear), value: String(weeksInIsoYear(week.weekYear)) },
          { label: s36.daysLeft, value: s36.daysLeftValue(yearDays - day) }
        ]
      },
      { kind: "table", title: s36.theWeek, columns: [s36.dayColumn, s36.dateColumn], rows: days }
    ]
  };
}

// ../../../eaglekit/src/tools/calc/week-number/options.ts
var fields30 = {
  date: field.text(s36.dateOrWeek, "2026-03-14", {
    mono: true,
    placeholder: s36.placeholder,
    help: s36.help,
    maxLength: 32
  })
};

// ../../../eaglekit/src/tools/calc/working-days-calculator/strings.ts
var s37 = defineStrings("calc/working-days-calculator", {
  period: "Period",
  workingDays: "Working days",
  startDate: "Start date",
  endDate: "End date",
  datePlaceholder: "YYYY-MM-DD",
  dateHelp: "Year first, for example 2026-03-14.",
  includeEnd: "Count the end date",
  includeEndHelp: "On: Monday to Friday is 5 working days. Off: the end date is not counted.",
  weekend: "Weekend",
  satSun: "Saturday and Sunday",
  friSat: "Friday and Saturday",
  sunOnly: "Sunday only",
  noWeekend: "No weekend",
  country: "Public holidays",
  noCountry: "None (my list only)",
  us: "United States (federal)",
  gb: "United Kingdom (England and Wales)",
  de: "Germany (nationwide)",
  fr: "France",
  holidays: "Extra days off",
  holidaysHelp: "One date per line, with an optional name after it. Lines starting with # are ignored.",
  holidaysPlaceholder: "2026-12-24 Office closed\n2026-12-31",
  copyIntoList: "Copy these holidays into my list",
  badLine: (line, text) => `Line ${line} of the extra days off, \u201C${text}\u201D, does not start with a date.`,
  badLineHint: "Start each line with a date written year first, such as 2026-12-24.",
  summary: (count, from, to) => `${count} from ${from} to ${to}.`,
  summaryBackwards: (count, from, to) => `${count} from ${from} to ${to}. The dates were entered in reverse order.`,
  workingDaysCount: (count) => pluralize(count, "working day"),
  calendarDays: "Calendar days",
  weekendDays: "Weekend days",
  holidaysOff: "Holidays on working days",
  holidaysInPeriod: "Holidays in this period",
  date: "Date",
  day: "Day",
  name: "Name",
  effect: "Effect",
  takenOff: "Day off",
  onWeekend: "Already a weekend day",
  unnamed: "Day off",
  moreHolidays: (shown, total) => `Showing the first ${formatNumber(shown, 0)} of ${formatNumber(total, 0)} holidays in this period.`,
  observedNote: "The holiday lists follow today\u2019s rules for every year, including the usual moves to a weekday when a holiday falls on a weekend. One-off holidays and dates moved for a special occasion are not included: add them to your list.",
  frNote: "Whit Monday is listed as a public holiday, but many French employers use it as the unpaid \u201Csolidarity day\u201D and stay open.",
  deNote: "Only the nine holidays kept in every German state are listed. Add the holidays of your state to your list.",
  usNote: "Federal holidays apply to federal offices. Many private employers keep only some of them.",
  newYear: "New Year\u2019s Day",
  mlk: "Birthday of Martin Luther King, Jr.",
  washington: "Washington\u2019s Birthday",
  memorial: "Memorial Day",
  juneteenth: "Juneteenth National Independence Day",
  independence: "Independence Day",
  labor: "Labor Day",
  columbus: "Columbus Day",
  veterans: "Veterans Day",
  thanksgiving: "Thanksgiving Day",
  christmas: "Christmas Day",
  observed: (name) => `${name} (observed)`,
  substitute: (name) => `${name} (substitute day)`,
  goodFriday: "Good Friday",
  easterMonday: "Easter Monday",
  earlyMay: "Early May bank holiday",
  springBank: "Spring bank holiday",
  summerBank: "Summer bank holiday",
  boxingDay: "Boxing Day",
  labourDay: "Labour Day",
  ascension: "Ascension Day",
  whitMonday: "Whit Monday",
  germanUnity: "German Unity Day",
  secondChristmas: "Second Day of Christmas",
  victory: "Victory in Europe Day",
  bastille: "Bastille Day",
  assumption: "Assumption Day",
  allSaints: "All Saints\u2019 Day",
  armistice: "Armistice Day"
});

// ../../../eaglekit/src/tools/calc/working-days-calculator/holidays.ts
function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = (h + l - 7 * m + 114) % 31 + 1;
  return { year, month, day };
}
function nthWeekday(year, month, weekday, n) {
  if (n > 0) {
    const first = { year, month, day: 1 };
    const shift = (weekday - isoWeekday(first) + 7) % 7;
    return { year, month, day: 1 + shift + (n - 1) * 7 };
  }
  const last = { year, month, day: daysInMonth(year, month) };
  const back = (isoWeekday(last) - weekday + 7) % 7;
  return { year, month, day: last.day - back };
}
var on = (year, month, day) => ({ year, month, day });
var isWeekend = (date) => isoWeekday(date) >= 6;
function usObserved(holiday) {
  const weekday = isoWeekday(holiday.date);
  if (weekday === 6) return { date: addDays(holiday.date, -1), name: s37.observed(holiday.name) };
  if (weekday === 7) return { date: addDays(holiday.date, 1), name: s37.observed(holiday.name) };
  return holiday;
}
function ukSubstitutes(holidays) {
  const taken = new Set(holidays.filter((h) => !isWeekend(h.date)).map((h) => toDayNumber(h.date)));
  return holidays.map((holiday) => {
    if (!isWeekend(holiday.date)) return holiday;
    let date = holiday.date;
    while (isWeekend(date) || taken.has(toDayNumber(date))) date = addDays(date, 1);
    taken.add(toDayNumber(date));
    return { date, name: s37.substitute(holiday.name) };
  });
}
function usHolidays(year) {
  const list = [
    { date: on(year, 1, 1), name: s37.newYear },
    { date: nthWeekday(year, 2, 1, 3), name: s37.washington },
    { date: nthWeekday(year, 5, 1, -1), name: s37.memorial },
    { date: on(year, 7, 4), name: s37.independence },
    { date: nthWeekday(year, 9, 1, 1), name: s37.labor },
    { date: nthWeekday(year, 10, 1, 2), name: s37.columbus },
    { date: on(year, 11, 11), name: s37.veterans },
    { date: nthWeekday(year, 11, 4, 4), name: s37.thanksgiving },
    { date: on(year, 12, 25), name: s37.christmas }
  ];
  if (year >= 1986) list.push({ date: nthWeekday(year, 1, 1, 3), name: s37.mlk });
  if (year >= 2021) list.push({ date: on(year, 6, 19), name: s37.juneteenth });
  return list.map(usObserved);
}
function gbHolidays(year) {
  const easter = easterSunday(year);
  return ukSubstitutes([
    { date: on(year, 1, 1), name: s37.newYear },
    { date: addDays(easter, -2), name: s37.goodFriday },
    { date: addDays(easter, 1), name: s37.easterMonday },
    { date: nthWeekday(year, 5, 1, 1), name: s37.earlyMay },
    { date: nthWeekday(year, 5, 1, -1), name: s37.springBank },
    { date: nthWeekday(year, 8, 1, -1), name: s37.summerBank },
    { date: on(year, 12, 25), name: s37.christmas },
    { date: on(year, 12, 26), name: s37.boxingDay }
  ]);
}
function deHolidays(year) {
  const easter = easterSunday(year);
  const list = [
    { date: on(year, 1, 1), name: s37.newYear },
    { date: addDays(easter, -2), name: s37.goodFriday },
    { date: addDays(easter, 1), name: s37.easterMonday },
    { date: on(year, 5, 1), name: s37.labourDay },
    { date: addDays(easter, 39), name: s37.ascension },
    { date: addDays(easter, 50), name: s37.whitMonday },
    { date: on(year, 12, 25), name: s37.christmas },
    { date: on(year, 12, 26), name: s37.secondChristmas }
  ];
  if (year >= 1990) list.push({ date: on(year, 10, 3), name: s37.germanUnity });
  return list;
}
function frHolidays(year) {
  const easter = easterSunday(year);
  return [
    { date: on(year, 1, 1), name: s37.newYear },
    { date: addDays(easter, 1), name: s37.easterMonday },
    { date: on(year, 5, 1), name: s37.labourDay },
    { date: on(year, 5, 8), name: s37.victory },
    { date: addDays(easter, 39), name: s37.ascension },
    { date: addDays(easter, 50), name: s37.whitMonday },
    { date: on(year, 7, 14), name: s37.bastille },
    { date: on(year, 8, 15), name: s37.assumption },
    { date: on(year, 11, 1), name: s37.allSaints },
    { date: on(year, 11, 11), name: s37.armistice },
    { date: on(year, 12, 25), name: s37.christmas }
  ];
}
var RULES = {
  us: usHolidays,
  gb: gbHolidays,
  de: deHolidays,
  fr: frHolidays
};
function countryHolidays(country, first, last) {
  const out = [];
  const firstYear = Math.max(1, yearOf(first) - 1);
  const lastYear = Math.min(9999, yearOf(last) + 1);
  for (let year = firstYear; year <= lastYear; year += 1) {
    for (const holiday of safeRules(country, year)) {
      const day = toDayNumber(holiday.date);
      if (day >= first && day <= last) out.push(holiday);
    }
  }
  return out.sort((a, b) => toDayNumber(a.date) - toDayNumber(b.date));
}
function safeRules(country, year) {
  try {
    return RULES[country](year);
  } catch (error) {
    if (isToolError(error)) return [];
    throw error;
  }
}
function yearOf(dayNumber) {
  return Math.floor(1970 + dayNumber / 365.2425);
}

// ../../../eaglekit/src/tools/calc/working-days-calculator/options.ts
var MAX_HOLIDAY_TEXT = 2e4;
var fields31 = {
  start: field.text(s37.startDate, "2026-01-01", {
    mono: true,
    placeholder: s37.datePlaceholder,
    help: s37.dateHelp,
    maxLength: 32
  }),
  end: field.text(s37.endDate, "2026-12-31", {
    mono: true,
    placeholder: s37.datePlaceholder,
    maxLength: 32
  }),
  includeEnd: field.toggle(s37.includeEnd, true, { help: s37.includeEndHelp }),
  weekend: field.select(
    s37.weekend,
    { "sat-sun": s37.satSun, "fri-sat": s37.friSat, sun: s37.sunOnly, none: s37.noWeekend },
    "sat-sun"
  ),
  country: field.select(
    s37.country,
    { none: s37.noCountry, us: s37.us, gb: s37.gb, de: s37.de, fr: s37.fr },
    "us"
  ),
  holidays: field.text(s37.holidays, "", {
    multiline: true,
    mono: true,
    placeholder: s37.holidaysPlaceholder,
    help: s37.holidaysHelp,
    maxLength: MAX_HOLIDAY_TEXT
  })
};

// ../../../eaglekit/src/tools/calc/working-days-calculator/logic.ts
function parseHolidayList(text) {
  const out = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const [, first = "", rest = ""] = /^(\S+)\s*(.*)$/.exec(line) ?? [];
    let date;
    try {
      date = parseDate(first);
    } catch (error) {
      if (!isToolError(error)) throw error;
      throw new ToolError(s37.badLine(index + 1, line), { detail: error.message });
    }
    out.push({ date, name: rest.trim() });
  });
  return out;
}
function workingDays(inputs) {
  const start = parseDate(inputs.start);
  const end = parseDate(inputs.end);
  const own = parseHolidayList(inputs.holidays);
  const backwards = toDayNumber(end) < toDayNumber(start);
  const [from, to] = backwards ? [end, start] : [start, end];
  const first = toDayNumber(from);
  const last = toDayNumber(to) - (inputs.includeEnd ? 0 : 1);
  const weekend = weekendDays(inputs.weekend);
  const byDay = /* @__PURE__ */ new Map();
  if (inputs.country !== "none") {
    for (const holiday of countryHolidays(inputs.country, first, last)) {
      byDay.set(toDayNumber(holiday.date), holiday.name);
    }
  }
  for (const holiday of own) {
    const day = toDayNumber(holiday.date);
    if (day < first || day > last) continue;
    byDay.set(day, holiday.name || byDay.get(day) || "");
  }
  const counts = countWorkdays(first, last, weekend, new Set(byDay.keys()));
  const holidays = [...byDay.entries()].sort(([a], [b]) => a - b).map(([day, name]) => ({
    day,
    name,
    onWeekend: weekend.has(isoWeekday(fromDayNumber(day)))
  }));
  return {
    from,
    to,
    backwards,
    workdays: counts.workdays,
    calendarDays: counts.calendarDays,
    weekendDays: counts.weekendDays,
    holidaysOff: counts.holidays,
    holidays
  };
}
var MAX_TABLE_ROWS = 300;
var COUNTRY_NOTE = {
  us: s37.usNote,
  gb: s37.observedNote,
  de: s37.deNote,
  fr: s37.frNote
};
function calculate31(inputs, locale) {
  const result = workingDays(inputs);
  const count = s37.workingDaysCount(result.workdays);
  const from = longDate(result.from, locale);
  const to = longDate(result.to, locale);
  const notes = [];
  if (inputs.country !== "none") {
    notes.push({ kind: "note", tone: "neutral", text: COUNTRY_NOTE[inputs.country] });
    if (inputs.country !== "gb")
      notes.push({ kind: "note", tone: "neutral", text: s37.observedNote });
  }
  const shown = result.holidays.slice(0, MAX_TABLE_ROWS);
  const table = shown.length ? [
    {
      kind: "table",
      title: s37.holidaysInPeriod,
      columns: [s37.date, s37.day, s37.name, s37.effect],
      rows: shown.map((holiday) => {
        const date = fromDayNumber(holiday.day);
        return [
          formatDate(date),
          weekdayName(date, locale),
          holiday.name || s37.unnamed,
          holiday.onWeekend ? s37.onWeekend : s37.takenOff
        ];
      })
    }
  ] : [];
  if (result.holidays.length > shown.length) {
    table.push({
      kind: "note",
      tone: "info",
      text: s37.moreHolidays(shown.length, result.holidays.length)
    });
  }
  return {
    summary: {
      tone: "info",
      text: result.backwards ? s37.summaryBackwards(count, from, to) : s37.summary(count, from, to)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s37.workingDays, value: formatNumber(result.workdays, 0) },
          { label: s37.calendarDays, value: formatNumber(result.calendarDays, 0) },
          { label: s37.weekendDays, value: formatNumber(result.weekendDays, 0) },
          { label: s37.holidaysOff, value: formatNumber(result.holidaysOff, 0) }
        ]
      },
      ...table,
      ...notes
    ]
  };
}

// ../../.jellykit-build/entry-calc.mjs
var REG = {};
REG["add-subtract-days"] = { contract: "calculate", io: "options", call: (args) => calculate(args), fields };
REG["age-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate2(args), fields: fields2 };
REG["aspect-ratio-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate3(args), fields: fields3 };
REG["big-number-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate4(args), fields: fields4 };
REG["bitwise-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate5(args), fields: fields5 };
REG["body-fat-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate6(args), fields: fields6 };
REG["date-difference-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate7(args), fields: fields7 };
REG["date-format-converter"] = { contract: "calculate", io: "options", call: (args) => calculate8(args), fields: fields8 };
REG["day-of-week-finder"] = { contract: "calculate", io: "options", call: (args) => calculate9(args), fields: fields9 };
REG["dpi-print-size-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate10(args), fields: fields10 };
REG["due-date-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate11(args), fields: fields11 };
REG["duration-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate12(args), fields: fields12 };
REG["exponent-root-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate13(args), fields: fields13 };
REG["final-grade-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate14(args), fields: fields14 };
REG["fraction-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate15(args), fields: fields15 };
REG["gpa-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate16(args), fields: fields16 };
REG["matrix-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate17(args), fields: fields17 };
REG["number-base-converter"] = { contract: "calculate", io: "options", call: (args) => calculate18(args), fields: fields18 };
REG["number-to-words"] = { contract: "calculate", io: "options", call: (args) => calculate19(args), fields: fields19 };
REG["ohms-law"] = { contract: "calculate", io: "options", call: (args) => calculate20(args), fields: fields20 };
REG["ratio-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate21(args), fields: fields21 };
REG["relative-time-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate22(args), fields: fields22 };
REG["resistor-color-code"] = { contract: "calculate", io: "options", call: (args) => calculate23(args), fields: fields23 };
REG["resolution-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate24(args), fields: fields24 };
REG["roman-numeral-converter"] = { contract: "calculate", io: "options", call: (args) => calculate25(args), fields: fields25 };
REG["scientific-calculator-pro"] = { contract: "calculate", io: "options", call: (args) => calculate26(args), fields: fields26 };
REG["sleep-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate27(args), fields: fields27 };
REG["time-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate28(args), fields: fields28 };
REG["time-card-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate29(args), fields: fields29 };
REG["week-number"] = { contract: "calculate", io: "options", call: (args) => calculate30(args), fields: fields30 };
REG["working-days-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate31(args), fields: fields31 };
var TOOLS = REG;
export {
  TOOLS
};
