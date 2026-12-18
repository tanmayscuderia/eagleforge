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

// ../../../eaglekit/src/tools/code/css-specificity-calculator/strings.ts
var s = defineStrings("code/css-specificity-calculator", {
  selectors: "Selectors",
  selectorsHelp: "One per line. A comma-separated list is split into its selectors.",
  placeholder: "#nav .item > a:hover",
  sample: '#main-nav .menu-item > a:hover\nul li.active::before\n:is(#header, .banner) h1\n:where(.card) p\nbutton:not(.primary, [disabled])\ninput[type="checkbox"]:checked + label',
  order: "Order",
  bySpecificity: "Highest first",
  asWritten: "As written",
  formTitle: "Selectors to compare",
  resultTitle: "Specificity",
  empty: "Enter one or more selectors.",
  tooMany: (max2) => `Enter at most ${max2} selectors at a time.`,
  winner: (selector, value) => `${selector} wins, at ${value}.`,
  single: (selector, value) => `${selector} has a specificity of ${value}.`,
  tie: (count, value) => `${pluralize(count, "selector")} tie for the highest specificity, ${value}. Among rules that tie, the one that comes last in the stylesheet wins.`,
  selectorColumn: "Selector",
  idsColumn: "IDs (A)",
  classesColumn: "Classes (B)",
  typesColumn: "Types (C)",
  valueColumn: "Specificity",
  invalidTitle: "Not valid selectors",
  invalidCount: (count) => `${pluralize(count, "line")} could not be read and ${count === 1 ? "is" : "are"} not compared.`,
  nestingNote: "The & nesting selector takes the specificity of its parent rule, which is not known here, so it is counted as 0 in these figures.",
  howToRead: "Compare A first, then B, then C: one ID outweighs any number of classes, and one class any number of types. Inline styles and !important sit above all selectors.",
  // Parse errors.
  unexpected: (char, position) => `Unexpected \u201C${char}\u201D at character ${position}.`,
  unexpectedEnd: "The selector ends too soon.",
  emptyPart: (position) => `There is an empty selector at character ${position}.`,
  unclosed: (char) => `A \u201C${char}\u201D is opened and never closed.`,
  danglingCombinator: "A combinator must sit between two selectors.",
  tooDeep: "The selector is nested too deeply to read.",
  invalidNth: (text) => `\u201C${text}\u201D is not a valid An+B position.`,
  lineLabel: (line) => `Line ${line}`,
  lineProblem: (selector, message) => `${selector}: ${message}`,
  lineError: (line, selector, message) => `Line ${line}, ${selector}: ${message}`
});

// ../../../eaglekit/src/tools/code/css-specificity-calculator/logic.ts
var MAX_SELECTORS = 200;
var MAX_DEPTH = 32;
var ZERO = [0, 0, 0];
function compare(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}
function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function max(list) {
  return list.reduce((best, item) => compare(item, best) > 0 ? item : best, ZERO);
}
function formatSpecificity(value) {
  return `(${value[0]}, ${value[1]}, ${value[2]})`;
}
var MATCHES_ANY = /* @__PURE__ */ new Set(["is", "not", "has", "matches", "-webkit-any", "-moz-any"]);
var LEGACY_ELEMENTS = /* @__PURE__ */ new Set(["before", "after", "first-line", "first-letter"]);
var NTH_OF = /* @__PURE__ */ new Set(["nth-child", "nth-last-child"]);
var AN_PLUS_B = /^(?:odd|even|[+-]?\d*n(?:\s*[+-]\s*\d+)?|[+-]?\d+)$/i;
var Parser = class _Parser {
  constructor(text, offset, depth) {
    this.text = text;
    this.offset = offset;
    this.depth = depth;
    if (depth > MAX_DEPTH) throw new ToolError(s.tooDeep);
  }
  text;
  offset;
  depth;
  pos = 0;
  nesting = false;
  peek(ahead = 0) {
    return this.text.charAt(this.pos + ahead);
  }
  atEnd() {
    return this.pos >= this.text.length;
  }
  fail() {
    if (this.atEnd()) throw new ToolError(s.unexpectedEnd);
    const char = String.fromCodePoint(this.text.codePointAt(this.pos) ?? 0);
    throw new ToolError(s.unexpected(char, this.offset + this.pos + 1));
  }
  skipSpace() {
    const start = this.pos;
    while (/\s/.test(this.peek())) this.pos += 1;
    return this.pos > start;
  }
  /** A backslash escape: up to six hex digits and one optional space, or any other character. */
  readEscape() {
    this.pos += 1;
    if (this.atEnd() || this.peek() === "\n") this.fail();
    let digits = 0;
    while (digits < 6 && /[0-9a-fA-F]/.test(this.peek())) {
      this.pos += 1;
      digits += 1;
    }
    if (digits > 0) {
      if (/\s/.test(this.peek())) this.pos += 1;
    } else this.pos += (this.text.codePointAt(this.pos) ?? 0) > 65535 ? 2 : 1;
  }
  isNameChar(char) {
    return /[A-Za-z0-9_-]/.test(char) || char > "\x7F";
  }
  /** Name characters, as after # (an ID may not start with a digit, but browsers report that). */
  readName() {
    const start = this.pos;
    while (!this.atEnd()) {
      const char = this.peek();
      if (char === "\\") this.readEscape();
      else if (this.isNameChar(char)) this.pos += 1;
      else break;
    }
    if (this.pos === start) this.fail();
    return this.text.slice(start, this.pos);
  }
  startsIdent() {
    let char = this.peek();
    let ahead = 0;
    if (char === "-") {
      ahead = 1;
      char = this.peek(1);
      if (char === "-") return true;
    }
    if (char === "\\") return this.peek(ahead + 1) !== "\n" && this.peek(ahead + 1) !== "";
    return /[A-Za-z_]/.test(char) || char > "\x7F";
  }
  readIdent() {
    if (!this.startsIdent()) this.fail();
    return this.readName();
  }
  /** The text between a ( at the current position and its matching ), skipping strings. */
  readArguments() {
    this.pos += 1;
    const start = this.pos;
    let level = 1;
    while (!this.atEnd()) {
      const char = this.peek();
      if (char === "\\") this.readEscape();
      else if (char === '"' || char === "'") this.readString();
      else {
        if (char === "(") level += 1;
        else if (char === ")") {
          level -= 1;
          if (level === 0) {
            const inner = this.text.slice(start, this.pos);
            this.pos += 1;
            return { inner, start };
          }
        }
        this.pos += 1;
      }
    }
    throw new ToolError(s.unclosed("("));
  }
  readString() {
    const quote = this.peek();
    this.pos += 1;
    while (!this.atEnd()) {
      const char = this.peek();
      if (char === "\\") this.readEscape();
      else if (char === quote) {
        this.pos += 1;
        return;
      } else this.pos += 1;
    }
    throw new ToolError(s.unclosed(quote));
  }
  readAttribute() {
    this.pos += 1;
    this.skipSpace();
    if (this.peek() === "*" && this.peek(1) === "|") this.pos += 2;
    else if (this.peek() === "|") this.pos += 1;
    this.readIdent();
    if (this.peek() === "|" && this.peek(1) !== "=") {
      this.pos += 1;
      this.readIdent();
    }
    this.skipSpace();
    if (this.peek() === "]") {
      this.pos += 1;
      return;
    }
    if (/[~|^$*]/.test(this.peek())) this.pos += 1;
    if (this.atEnd()) throw new ToolError(s.unclosed("["));
    if (this.peek() !== "=") this.fail();
    this.pos += 1;
    this.skipSpace();
    if (this.peek() === '"' || this.peek() === "'") this.readString();
    else this.readIdent();
    this.skipSpace();
    if (/[iIsS]/.test(this.peek()) && !this.isNameChar(this.peek(1))) {
      this.pos += 1;
      this.skipSpace();
    }
    if (this.peek() !== "]") {
      if (this.atEnd()) throw new ToolError(s.unclosed("["));
      this.fail();
    }
    this.pos += 1;
  }
  /** Parses a selector list held in a function's argument and returns each selector's weight. */
  nested(inner, start, relative) {
    const parser = new _Parser(inner, this.offset + start, this.depth + 1);
    const list = parser.list(relative).map((item) => item.specificity);
    if (parser.nesting) this.nesting = true;
    return list;
  }
  pseudo() {
    this.pos += 1;
    const element = this.peek() === ":";
    if (element) this.pos += 1;
    const name = this.readIdent().toLowerCase();
    const hasArguments = this.peek() === "(";
    if (element) {
      if (!hasArguments) return [0, 0, 1];
      const { inner: inner2, start: start2 } = this.readArguments();
      if (name === "slotted") return add([0, 0, 1], max(this.nested(inner2, start2, false)));
      return [0, 0, 1];
    }
    if (LEGACY_ELEMENTS.has(name) && !hasArguments) return [0, 0, 1];
    if (!hasArguments) return [0, 1, 0];
    const { inner, start } = this.readArguments();
    if (MATCHES_ANY.has(name)) return max(this.nested(inner, start, name === "has"));
    if (name === "where") {
      this.nested(inner, start, false);
      return ZERO;
    }
    if (name === "host" || name === "host-context") {
      return add([0, 1, 0], max(this.nested(inner, start, false)));
    }
    if (NTH_OF.has(name)) {
      const split = /\sof\s/i.exec(inner);
      const formula = (split ? inner.slice(0, split.index) : inner).trim();
      if (!AN_PLUS_B.test(formula)) throw new ToolError(s.invalidNth(formula));
      if (!split) return [0, 1, 0];
      const rest = split.index + split[0].length;
      return add([0, 1, 0], max(this.nested(inner.slice(rest), start + rest, false)));
    }
    if (name.startsWith("nth-")) {
      const formula = inner.trim();
      if (!AN_PLUS_B.test(formula)) throw new ToolError(s.invalidNth(formula));
    }
    return [0, 1, 0];
  }
  /** A type or universal selector with an optional namespace prefix. */
  typeSelector() {
    let isType;
    if (this.peek() === "|") {
      isType = false;
    } else if (this.peek() === "*") {
      this.pos += 1;
      isType = false;
    } else {
      this.readIdent();
      isType = true;
    }
    if (this.peek() === "|" && this.peek(1) !== "|") {
      this.pos += 1;
      if (this.peek() === "*") {
        this.pos += 1;
        return ZERO;
      }
      this.readIdent();
      return [0, 0, 1];
    }
    return isType ? [0, 0, 1] : ZERO;
  }
  /** One selector, up to a comma, a closing parenthesis or the end. */
  complex(relative) {
    let total = ZERO;
    let needSelector = true;
    let seenAny = false;
    let afterCombinator = false;
    for (; ; ) {
      const spaced = this.skipSpace();
      const char = this.peek();
      if (this.atEnd() || char === "," || char === ")") break;
      if (char === ">" || char === "+" || char === "~" || char === "|" && this.peek(1) === "|") {
        if (!seenAny && !relative || afterCombinator) this.fail();
        this.pos += char === "|" ? 2 : 1;
        afterCombinator = true;
        needSelector = true;
        continue;
      }
      if (seenAny && !spaced && !afterCombinator && !this.continuesCompound(char)) this.fail();
      total = add(total, this.simple());
      seenAny = true;
      needSelector = false;
      afterCombinator = false;
    }
    if (needSelector) {
      if (afterCombinator) throw new ToolError(s.danglingCombinator);
      throw new ToolError(s.emptyPart(this.offset + this.pos + 1));
    }
    return total;
  }
  continuesCompound(char) {
    return "#.[:&".includes(char);
  }
  simple() {
    const char = this.peek();
    if (char === "#") {
      this.pos += 1;
      this.readName();
      return [1, 0, 0];
    }
    if (char === ".") {
      this.pos += 1;
      this.readIdent();
      return [0, 1, 0];
    }
    if (char === "[") {
      this.readAttribute();
      return [0, 1, 0];
    }
    if (char === ":") return this.pseudo();
    if (char === "&") {
      this.pos += 1;
      this.nesting = true;
      return ZERO;
    }
    if (char === "*" || char === "|" || this.startsIdent()) return this.typeSelector();
    this.fail();
  }
  list(relative) {
    const items = [];
    for (; ; ) {
      const start = this.pos;
      const specificity = this.complex(relative);
      items.push({ specificity, start, end: this.pos });
      if (this.peek() === ",") {
        this.pos += 1;
        continue;
      }
      if (this.atEnd()) return items;
      this.fail();
    }
  }
};
function measureList(text) {
  const parser = new Parser(text, 0, 0);
  return parser.list(false).map(({ specificity, start, end }) => {
    const selector = text.slice(start, end).trim();
    return { selector, specificity, nesting: selector.includes("&") && parser.nesting };
  });
}
function measureLines(input) {
  const measured = [];
  const errors = [];
  input.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const text = raw.trim();
    if (!text) return;
    try {
      measured.push(...measureList(text));
    } catch (error) {
      if (!(error instanceof ToolError)) throw error;
      errors.push({ line: index + 1, text, message: error.message });
    }
  });
  if (measured.length > MAX_SELECTORS) throw new ToolError(s.tooMany(MAX_SELECTORS));
  return { measured, errors };
}
function calculate(inputs) {
  const { measured, errors } = measureLines(inputs.selectors);
  if (measured.length === 0 && errors.length === 0) {
    return { summary: { tone: "neutral", text: s.empty }, sections: [] };
  }
  const first = errors[0];
  if (measured.length === 0 && first) {
    throw new ToolError(s.lineError(first.line, first.text, first.message));
  }
  const ranked = inputs.order === "specificity" ? measured.map((item, order) => ({ item, order })).sort((a, b) => compare(b.item.specificity, a.item.specificity) || a.order - b.order).map(({ item }) => item) : measured;
  const top = max(measured.map((item) => item.specificity));
  const leaders = measured.filter((item) => compare(item.specificity, top) === 0);
  const leader = leaders[0];
  let summary;
  if (measured.length === 1 && leader) {
    summary = { tone: "neutral", text: s.single(leader.selector, formatSpecificity(top)) };
  } else if (leaders.length > 1) {
    summary = { tone: "info", text: s.tie(leaders.length, formatSpecificity(top)) };
  } else if (leader) {
    summary = { tone: "ok", text: s.winner(leader.selector, formatSpecificity(top)) };
  }
  const sections = [
    {
      kind: "table",
      columns: [s.selectorColumn, s.idsColumn, s.classesColumn, s.typesColumn, s.valueColumn],
      rows: ranked.map((item) => [
        item.selector,
        String(item.specificity[0]),
        String(item.specificity[1]),
        String(item.specificity[2]),
        formatSpecificity(item.specificity)
      ]),
      numeric: [1, 2, 3]
    },
    { kind: "note", tone: "info", text: s.howToRead }
  ];
  if (measured.some((item) => item.nesting)) {
    sections.push({ kind: "note", tone: "warn", text: s.nestingNote });
  }
  if (errors.length > 0) {
    sections.push(
      { kind: "note", tone: "danger", text: s.invalidCount(errors.length) },
      {
        kind: "rows",
        title: s.invalidTitle,
        rows: errors.map((error) => ({
          label: s.lineLabel(error.line),
          value: s.lineProblem(error.text, error.message),
          tone: "danger"
        }))
      }
    );
  }
  return { summary, sections };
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

// ../../../eaglekit/src/tools/code/css-specificity-calculator/options.ts
var fields = {
  selectors: field.text(s.selectors, s.sample, {
    multiline: true,
    mono: true,
    maxLength: 2e4,
    placeholder: s.placeholder,
    help: s.selectorsHelp
  }),
  order: field.segmented(
    s.order,
    { specificity: s.bySpecificity, input: s.asWritten },
    "specificity"
  )
};

// ../../../eaglekit/src/engines/http-request/strings.ts
var s2 = defineStrings("engines/http-request", {
  noUrl: "Enter the address the request goes to.",
  badUrl: "That address could not be read as a URL.",
  badUrlDetail: "Write it in full, starting with https:// or http://.",
  badScheme: (scheme) => `Only http and https addresses can be requested; this one starts with ${scheme}.`,
  badHeaderLine: (line) => `Header line ${line} has no colon between name and value.`,
  headerFormat: "Write one header per line, as Name: value.",
  badHeaderName: (name) => `\u201C${name}\u201D is not a valid header name.`,
  headerNameRule: "A header name may contain letters, digits and ! # $ % & ' * + - . ^ _ ` | ~.",
  badJson: "The body is not valid JSON.",
  tooDeep: (levels) => `The JSON body nests more than ${levels} levels deep.`,
  badFormLine: (field2) => `The form field \u201C${field2}\u201D has no name before its = sign.`
});

// ../../../eaglekit/src/engines/http-request/index.ts
var MAX_JSON_DEPTH = 200;
var TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
function parseRequest(form) {
  return {
    method: form.method,
    url: parseUrl(form.url),
    headers: parseHeaders(form.headers),
    body: parseBody(form.bodyKind, form.body)
  };
}
function parseUrl(text) {
  const trimmed = text.trim();
  if (!trimmed) throw new ToolError(s2.noUrl);
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new ToolError(s2.badUrl, { detail: s2.badUrlDetail });
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ToolError(s2.badScheme(url.protocol.slice(0, -1)), { detail: s2.badUrlDetail });
  }
  return url.href;
}
function parseHeaders(text) {
  const headers = [];
  text.split(/\r\n|\r|\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const colon = line.indexOf(":");
    if (colon <= 0 || !line.slice(0, colon).trim()) {
      throw new ToolError(s2.badHeaderLine(index + 1), { detail: s2.headerFormat });
    }
    const name = line.slice(0, colon).trim();
    if (!TOKEN.test(name)) throw new ToolError(s2.badHeaderName(name), { detail: s2.headerNameRule });
    headers.push({ name, value: line.slice(colon + 1).trim() });
  });
  return headers;
}
function parseBody(kind, text) {
  if (kind === "none" || !text.trim()) return null;
  if (kind === "text") return { kind, text };
  if (kind === "form") {
    const fields9 = [];
    for (const line of text.split(/\r\n|\r|\n/)) {
      if (!line.trim()) continue;
      const equals = line.indexOf("=");
      if (equals === 0) throw new ToolError(s2.badFormLine(line.trim()));
      if (equals < 0) fields9.push([line.trim(), ""]);
      else fields9.push([line.slice(0, equals).trim(), line.slice(equals + 1)]);
    }
    return { kind, fields: fields9 };
  }
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ToolError(s2.badJson);
  }
  if (jsonDepth(text) > MAX_JSON_DEPTH) throw new ToolError(s2.tooDeep(MAX_JSON_DEPTH));
  return { kind, raw: text, value };
}
function browserSendsBody(method) {
  return method !== "GET" && method !== "HEAD";
}
function findHeader(headers, name) {
  const wanted = name.toLowerCase();
  return headers.find((header) => header.name.toLowerCase() === wanted)?.value;
}
var FORBIDDEN = /* @__PURE__ */ new Set([
  "accept-charset",
  "accept-encoding",
  "access-control-request-headers",
  "access-control-request-method",
  "connection",
  "content-length",
  "cookie",
  "cookie2",
  "date",
  "dnt",
  "expect",
  "host",
  "keep-alive",
  "origin",
  "referer",
  "set-cookie",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "via"
]);
function browserForbiddenHeaders(headers) {
  return headers.map((header) => header.name).filter((name) => {
    const lower = name.toLowerCase();
    return FORBIDDEN.has(lower) || lower.startsWith("proxy-") || lower.startsWith("sec-");
  });
}
function mergeHeaders(headers) {
  const byName = /* @__PURE__ */ new Map();
  const merged = [];
  for (const header of headers) {
    const key = header.name.toLowerCase();
    const existing = byName.get(key);
    if (!existing) {
      byName.set(key, { ...header });
      continue;
    }
    existing.value += (key === "cookie" ? "; " : ", ") + header.value;
    if (!merged.includes(existing.name)) merged.push(existing.name);
  }
  return { headers: [...byName.values()], merged };
}
function jsString(value) {
  let out = "'";
  for (const char of value) {
    const code2 = char.codePointAt(0) ?? 0;
    if (char === "\\") out += "\\\\";
    else if (char === "'") out += "\\'";
    else if (char === "\n") out += "\\n";
    else if (char === "\r") out += "\\r";
    else if (char === "	") out += "\\t";
    else if (code2 < 32 || code2 === 127 || code2 === 8232 || code2 === 8233) {
      out += `\\u${code2.toString(16).padStart(4, "0")}`;
    } else out += char;
  }
  return `${out}'`;
}
var IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
function jsKey(name, alwaysQuote = false) {
  if (name === "__proto__") return `[${jsString(name)}]`;
  return !alwaysQuote && IDENTIFIER.test(name) ? name : jsString(name);
}
var TOKENS = /\s+|"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\]:,]/gy;
function tokenize(raw) {
  const tokens2 = [];
  TOKENS.lastIndex = 0;
  let match;
  while ((match = TOKENS.exec(raw)) !== null) {
    const text = match[0];
    const first = text[0] ?? "";
    if (/\s/.test(first)) continue;
    if (first === '"') tokens2.push({ type: "string", text });
    else if (first === "-" || first >= "0" && first <= "9") tokens2.push({ type: "number", text });
    else if (/[a-z]/.test(first)) tokens2.push({ type: "literal", text });
    else tokens2.push({ type: "punct", text });
  }
  return tokens2;
}
function jsonDepth(raw) {
  let depth = 0;
  let deepest = 0;
  for (const token of tokenize(raw)) {
    if (token.type !== "punct") continue;
    if (token.text === "{" || token.text === "[") deepest = Math.max(deepest, ++depth);
    else if (token.text === "}" || token.text === "]") depth--;
  }
  return deepest;
}
function jsonToJs(raw, indent = "") {
  const tokens2 = tokenize(raw);
  let position = 0;
  const next2 = () => tokens2[position++] ?? { type: "punct", text: "" };
  function value(pad) {
    const token = next2();
    if (token.type === "string") return jsString(JSON.parse(token.text));
    if (token.type !== "punct") return token.text;
    const close = token.text === "{" ? "}" : "]";
    if (tokens2[position]?.text === close) {
      position++;
      return token.text + close;
    }
    const inner = `${pad}  `;
    const items = [];
    for (; ; ) {
      if (close === "}") {
        const key = JSON.parse(next2().text);
        next2();
        items.push(`${inner}${jsKey(key)}: ${value(inner)}`);
      } else items.push(`${inner}${value(inner)}`);
      if (next2().text === close) break;
    }
    return `${token.text}
${items.join(",\n")},
${pad}${close}`;
  }
  return value(indent);
}
function minifyJson(raw) {
  return tokenize(raw).map((token) => token.text).join("");
}
function hasUnsafeIntegers(raw) {
  return tokenize(raw).some(
    (token) => token.type === "number" && !/[.eE]/.test(token.text) && !Number.isSafeInteger(Number(token.text))
  );
}
var SHELL_SAFE = /^[A-Za-z0-9_\/.:@%+,^-][A-Za-z0-9_\/.:@%+=,^-]*$/;
function shellQuote(value) {
  if (SHELL_SAFE.test(value)) return value;
  return `'${value.replace(/'/g, "'\\''")}'`;
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/strings.ts
var s3 = defineStrings("code/fetch-code-generator", {
  target: "Write for",
  targetFetch: "fetch()",
  targetAxios: "Axios",
  targetHttpie: "HTTPie",
  method: "Method",
  url: "URL",
  urlPlaceholder: "https://api.example.com/v1/items",
  headers: "Headers",
  headersHelp: "One per line, as Name: value.",
  bodyKind: "Body",
  none: "None",
  json: "JSON",
  form: "Form",
  text: "Text",
  body: "Body content",
  bodyHelp: "For a form, one field per line as name=value. Values are encoded for you.",
  style: "Style",
  asyncAwait: "async/await",
  promises: ".then()",
  responseAs: "Read the response as",
  responseJson: "JSON",
  responseText: "Text",
  responseNone: "Do not read it",
  checkStatus: "Throw on HTTP errors",
  checkStatusHelp: "fetch only rejects on network failure, not on a 404 or 500.",
  call: "Call",
  shorthand: "axios.post()",
  config: "axios({ \u2026 })",
  loading: "Load Axios with",
  esImport: "import",
  scriptTag: "a script tag",
  multiline: "One argument per line",
  verbose: "Show the request too (--verbose)",
  follow: "Follow redirects (--follow)",
  offline: "Build without sending (--offline)",
  formTitle: "Request",
  resultTitle: "Code",
  codeTitle: "JavaScript",
  shellTitle: "Shell",
  // What the fetch() code had to change.
  bodyDropped: (method) => `Browsers refuse to send a body with ${method}, so fetch would throw. The body is left out; choose POST, PUT or PATCH to send it.`,
  headNoBody: "A HEAD response has no body, so the code does not try to read one.",
  contentTypeAdded: "A Content-Type: application/json header is added, because fetch labels a string body as plain text.",
  merged: (names) => `Repeated headers were joined into one, since a headers object holds each name once: ${names}.`,
  unsafeIntegers: "The JSON holds integers too large for JavaScript to keep exactly, so it is sent as the string you wrote instead of being rebuilt as an object.",
  forbidden: (names) => `Browsers do not let a script set ${names}, and quietly send the request without it. Node.js and Deno send it as written.`,
  // What the Axios code had to change.
  axiosBodyOnGet: (method) => `Browsers send no body with ${method}, so Axios drops it there; Node.js sends it. Many servers ignore a ${method} body either way.`,
  axiosJsonAsText: "The JSON is sent as the text you wrote, with a Content-Type header, because it is not an object or array, or because rebuilding it would round its large integers.",
  axiosTextContentType: "A Content-Type: text/plain header is added so the server is told what the text is.",
  axiosForbidden: (names) => `Browsers do not let a script set ${names}, and quietly send the request without it. Node.js sends it as written.`,
  // What the HTTPie command had to change.
  httpieRawJson: "The JSON is passed whole with --raw (HTTPie 3.0 or later), because it is not a flat object with plain keys, or it holds integers too large to rebuild exactly.",
  httpieRawForm: "The form is passed encoded with --raw (HTTPie 3.0 or later), because a field name or value contains a character HTTPie would read as an instruction.",
  httpieRawText: "The text is passed with --raw, which needs HTTPie 3.0 or later.",
  httpieContentTypeAdded: (type) => `A Content-Type: ${type} header is added so the server is told what the --raw body is.`,
  httpieBackslash: (name) => `The ${name} header contains a backslash, which HTTPie reads as an escape before : = @ or ;. Check that the value arrives as you meant.`
});

// ../../../eaglekit/src/tools/code/fetch-code-generator/axios.ts
var LIST = ", ";
var CONTENT_TYPE = code`Content-Type`;
var WITH_DATA = /* @__PURE__ */ new Set(["post", "put", "patch"]);
function formData(fields9) {
  const names = fields9.map(([name]) => name);
  if (new Set(names).size === names.length) {
    const lines2 = fields9.map(([name, value]) => code`  ${jsKey(name)}: ${jsString(value)},`);
    return code`new URLSearchParams({\n${lines2.join("\n")}\n})`;
  }
  const lines = fields9.map(([name, value]) => code`  [${jsString(name)}, ${jsString(value)}],`);
  return code`new URLSearchParams([\n${lines.join("\n")}\n])`;
}
function dataExpression(body, headers, notes) {
  const hasType = Boolean(findHeader(headers, CONTENT_TYPE));
  if (body.kind === "form") return formData(body.fields);
  if (body.kind === "text") {
    if (!hasType) {
      headers.push({ name: CONTENT_TYPE, value: code`text/plain` });
      notes.push(s3.axiosTextContentType);
    }
    return jsString(body.text);
  }
  if (typeof body.value === "object" && body.value !== null && !hasUnsafeIntegers(body.raw)) {
    return jsonToJs(body.raw);
  }
  if (!hasType) headers.push({ name: CONTENT_TYPE, value: code`application/json` });
  notes.push(s3.axiosJsonAsText);
  return jsString(minifyJson(body.raw));
}
function headersBlock(headers) {
  const lines = headers.map(
    (header) => code`    ${jsKey(header.name, true)}: ${jsString(header.value)},`
  );
  return code`  headers: {\n${lines.join("\n")}\n  },`;
}
function generateAxios(inputs) {
  const request = parseRequest(inputs);
  const notes = [];
  const { headers, merged } = mergeHeaders(request.headers);
  const method = request.method.toLowerCase();
  const url = jsString(request.url);
  if (request.body && !browserSendsBody(request.method)) {
    notes.push(s3.axiosBodyOnGet(request.method));
  }
  const data = request.body ? dataExpression(request.body, headers, notes) : null;
  if (merged.length) notes.push(s3.merged(merged.join(LIST)));
  const forbidden = browserForbiddenHeaders(headers);
  if (forbidden.length) notes.push(s3.axiosForbidden(forbidden.join(LIST)));
  let call;
  if (inputs.call === "config") {
    const lines = [code`  method: ${jsString(method)},`, code`  url: ${url},`];
    if (headers.length) lines.push(headersBlock(headers));
    if (data) lines.push(code`  data,`);
    call = code`axios({\n${lines.join("\n")}\n})`;
  } else {
    const config = [];
    if (headers.length) config.push(headersBlock(headers));
    const args = [url];
    if (WITH_DATA.has(method)) {
      if (data || config.length) args.push(data ? code`data` : code`null`);
    } else if (data) config.push(code`  data,`);
    if (config.length) args.push(code`{\n${config.join("\n")}\n}`);
    call = code`axios.${method}(${args.join(", ")})`;
  }
  const parts = [];
  if (inputs.loading === "import") parts.push(code`import axios from 'axios';`);
  if (data) parts.push(code`const data = ${data};`);
  if (inputs.style === "async") {
    parts.push(code`const response = await ${call};\nconsole.log(response.data);`);
  } else {
    parts.push(
      [
        call,
        code`  .then((response) => {\n    console.log(response.data);\n  })`,
        code`  .catch((error) => {\n    console.error(error);\n  });`
      ].join("\n")
    );
  }
  return { code: parts.join("\n\n"), notes };
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/httpie.ts
var CONTENT_TYPE2 = code`Content-Type`;
var PLAIN_KEY = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;
function plainValue(value) {
  return !/^[=@]/.test(value) && !value.includes("\\");
}
function headerItem(header) {
  if (header.value === "") return code`${header.name};`;
  const value = /^[=@]/.test(header.value) ? code`\\${header.value}` : header.value;
  return code`${header.name}:${value}`;
}
function bodyArguments(body) {
  if (body.kind === "text") {
    return {
      flags: [code`--raw`, body.text],
      items: [],
      contentType: code`text/plain`,
      note: s3.httpieRawText
    };
  }
  if (body.kind === "form") {
    if (body.fields.every(([name, value2]) => PLAIN_KEY.test(name) && plainValue(value2))) {
      return {
        flags: [code`--form`],
        items: body.fields.map(([name, value2]) => code`${name}=${value2}`)
      };
    }
    return {
      flags: [code`--raw`, new URLSearchParams(body.fields).toString()],
      items: [],
      contentType: code`application/x-www-form-urlencoded`,
      note: s3.httpieRawForm
    };
  }
  const value = body.value;
  const flat = typeof value === "object" && value !== null && !Array.isArray(value) && Object.keys(value).length > 0 && !hasUnsafeIntegers(body.raw) && Object.entries(value).every(
    ([key, item]) => PLAIN_KEY.test(key) && (typeof item !== "string" || plainValue(item))
  );
  if (!flat) {
    return {
      flags: [code`--raw`, minifyJson(body.raw)],
      items: [],
      contentType: code`application/json`,
      note: s3.httpieRawJson
    };
  }
  const items = Object.entries(value).map(
    ([key, item]) => typeof item === "string" ? code`${key}=${item}` : code`${key}:=${JSON.stringify(item)}`
  );
  return { flags: [], items };
}
function generateHttpie(inputs) {
  const request = parseRequest(inputs);
  const notes = [];
  const headers = [...request.headers];
  const body = request.body ? bodyArguments(request.body) : { flags: [], items: [] };
  if (body.note) notes.push(body.note);
  if (body.contentType && !findHeader(headers, CONTENT_TYPE2)) {
    headers.push({ name: CONTENT_TYPE2, value: body.contentType });
    notes.push(s3.httpieContentTypeAdded(body.contentType));
  }
  for (const header of headers) {
    if (header.value.includes("\\")) notes.push(s3.httpieBackslash(header.name));
  }
  const options = [];
  if (inputs.verbose) options.push(code`--verbose`);
  if (inputs.follow) options.push(code`--follow`);
  if (inputs.offline) options.push(code`--offline`);
  const words = [
    ...[...options, ...body.flags].map(shellQuote),
    request.method,
    shellQuote(request.url),
    ...headers.map((header) => shellQuote(headerItem(header))),
    ...body.items.map(shellQuote)
  ];
  const lines = [];
  for (let index = 0; index < words.length; index++) {
    const word = words[index] ?? "";
    if (word === "--raw") lines.push(code`${word} ${words[++index] ?? ""}`);
    else lines.push(word);
  }
  const separator = inputs.multiline && lines.length > 2 ? " \\\n  " : " ";
  return { code: code`http ${lines.join(separator)}`, notes };
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/logic.ts
var LIST2 = ", ";
var CONTENT_TYPE3 = code`Content-Type`;
function formBody(fields9) {
  const names = fields9.map(([name]) => name);
  if (new Set(names).size === names.length) {
    const lines2 = fields9.map(([name, value]) => code`    ${jsKey(name)}: ${jsString(value)},`);
    return code`new URLSearchParams({\n${lines2.join("\n")}\n  })`;
  }
  const lines = fields9.map(([name, value]) => code`    [${jsString(name)}, ${jsString(value)}],`);
  return code`new URLSearchParams([\n${lines.join("\n")}\n  ])`;
}
function bodyExpression(body, notes) {
  if (body.kind === "text") return jsString(body.text);
  if (body.kind === "form") return formBody(body.fields);
  if (hasUnsafeIntegers(body.raw)) {
    notes.push(s3.unsafeIntegers);
    return jsString(minifyJson(body.raw));
  }
  return code`JSON.stringify(${jsonToJs(body.raw, "  ")})`;
}
function generateFetch(inputs) {
  const request = parseRequest(inputs);
  const notes = [];
  const { headers, merged } = mergeHeaders(request.headers);
  let body = request.body;
  if (body && !browserSendsBody(request.method)) {
    notes.push(s3.bodyDropped(request.method));
    body = null;
  }
  if (body?.kind === "json" && !findHeader(headers, CONTENT_TYPE3)) {
    headers.push({ name: CONTENT_TYPE3, value: code`application/json` });
    notes.push(s3.contentTypeAdded);
  }
  if (merged.length) notes.push(s3.merged(merged.join(LIST2)));
  const forbidden = browserForbiddenHeaders(headers);
  if (forbidden.length) notes.push(s3.forbidden(forbidden.join(LIST2)));
  const init = [];
  if (request.method !== "GET") init.push(code`  method: ${jsString(request.method)},`);
  if (headers.length) {
    const lines = headers.map(
      (header) => code`    ${jsKey(header.name, true)}: ${jsString(header.value)},`
    );
    init.push(code`  headers: {\n${lines.join("\n")}\n  },`);
  }
  if (body) init.push(code`  body: ${bodyExpression(body, notes)},`);
  const call = init.length ? code`fetch(${jsString(request.url)}, {\n${init.join("\n")}\n})` : code`fetch(${jsString(request.url)})`;
  let read = inputs.response;
  if (request.method === "HEAD" && read !== "none") {
    notes.push(s3.headNoBody);
    read = "none";
  }
  const failure = code`throw new Error(\`Request failed: \${response.status} \${response.statusText}\`);`;
  const reader = read === "json" ? code`response.json()` : code`response.text()`;
  if (inputs.style === "async") {
    const lines = [code`const response = await ${call};`];
    if (inputs.checkStatus) lines.push("", code`if (!response.ok) {\n  ${failure}\n}`);
    lines.push("");
    if (read === "none") lines.push(code`console.log(response.status);`);
    else lines.push(code`const data = await ${reader};`, code`console.log(data);`);
    return { code: lines.join("\n"), notes };
  }
  const steps = [];
  const check = inputs.checkStatus ? code`    if (!response.ok) {\n      ${failure}\n    }\n` : "";
  if (read === "none") {
    steps.push(code`  .then((response) => {\n${check}    console.log(response.status);\n  })`);
  } else {
    steps.push(code`  .then((response) => {\n${check}    return ${reader};\n  })`);
    steps.push(code`  .then((data) => {\n    console.log(data);\n  })`);
  }
  steps.push(code`  .catch((error) => {\n    console.error(error);\n  });`);
  return { code: [call, ...steps].join("\n"), notes };
}
var GENERATORS = {
  fetch: generateFetch,
  axios: generateAxios,
  httpie: generateHttpie
};
function calculate2(inputs) {
  const { code: text, notes } = GENERATORS[inputs.target](inputs);
  return {
    sections: [
      { kind: "code", title: inputs.target === "httpie" ? s3.shellTitle : s3.codeTitle, text },
      ...notes.map((note) => ({ kind: "note", tone: "info", text: note }))
    ]
  };
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/options.ts
var fields2 = {
  // What the request is written as. The Axios and HTTPie routes are this page opened on theirs.
  target: field.segmented(
    s3.target,
    { fetch: s3.targetFetch, axios: s3.targetAxios, httpie: s3.targetHttpie },
    "fetch"
  ),
  method: field.select(
    s3.method,
    {
      GET: "GET",
      POST: "POST",
      PUT: "PUT",
      PATCH: "PATCH",
      DELETE: "DELETE",
      HEAD: "HEAD",
      OPTIONS: "OPTIONS"
    },
    "POST"
  ),
  url: field.text(s3.url, "https://api.example.com/v1/orders", {
    mono: true,
    inputMode: "url",
    placeholder: s3.urlPlaceholder,
    maxLength: 8192
  }),
  headers: field.text(s3.headers, code`Authorization: Bearer YOUR_TOKEN\nAccept: application/json`, {
    multiline: true,
    mono: true,
    maxLength: 2e4,
    help: s3.headersHelp
  }),
  bodyKind: field.segmented(
    s3.bodyKind,
    { none: s3.none, json: s3.json, form: s3.form, text: s3.text },
    "json"
  ),
  body: field.text(s3.body, '{\n  "item": "notebook",\n  "quantity": 2,\n  "gift": false\n}', {
    multiline: true,
    mono: true,
    maxLength: 2e5,
    help: s3.bodyHelp,
    when: (values) => values.bodyKind !== "none"
  }),
  // JavaScript: fetch() and Axios.
  call: field.segmented(s3.call, { shorthand: s3.shorthand, config: s3.config }, "shorthand", {
    when: (values) => values.target === "axios"
  }),
  style: field.segmented(s3.style, { async: s3.asyncAwait, then: s3.promises }, "async", {
    when: (values) => values.target !== "httpie"
  }),
  response: field.select(
    s3.responseAs,
    { json: s3.responseJson, text: s3.responseText, none: s3.responseNone },
    "json",
    { when: (values) => values.target === "fetch" }
  ),
  checkStatus: field.toggle(s3.checkStatus, true, {
    help: s3.checkStatusHelp,
    when: (values) => values.target === "fetch"
  }),
  loading: field.segmented(s3.loading, { import: s3.esImport, global: s3.scriptTag }, "import", {
    when: (values) => values.target === "axios"
  }),
  // The HTTPie command line.
  multiline: field.toggle(s3.multiline, true, { when: (values) => values.target === "httpie" }),
  verbose: field.toggle(s3.verbose, false, { when: (values) => values.target === "httpie" }),
  follow: field.toggle(s3.follow, false, { when: (values) => values.target === "httpie" }),
  offline: field.toggle(s3.offline, false, { when: (values) => values.target === "httpie" })
};

// ../../../eaglekit/src/engines/ip-address/strings.ts
var s4 = defineStrings("engines/ip-address", {
  emptyIpv4: "Enter an IPv4 address, such as 192.168.1.10.",
  notIpv4: (text) => `\u201C${text}\u201D is not an IPv4 address. Write it as four numbers from 0 to 255 separated by dots.`,
  octetTooLarge: (octet) => `${octet} is larger than 255, the most one part can hold.`,
  leadingZero: (octet) => `\u201C${octet}\u201D has a leading zero. Some systems read that as octal, so write it without the zero.`,
  emptyCidr: "Enter an address with a prefix length, such as 192.168.1.10/24.",
  missingPrefix: "Add a prefix length such as /24, or a netmask such as 255.255.255.0.",
  badPrefix: (text) => `\u201C${text}\u201D is not a prefix length. Use a whole number from 0 to 32.`,
  badMask: (text) => `${text} is not a valid netmask: its ones must all come before its zeros, as in 255.255.255.0.`,
  emptyIpv6: "Enter an IPv6 address, such as 2001:db8::1.",
  notIpv6: (text) => `\u201C${text}\u201D is not an IPv6 address.`,
  badGroup: (group2) => `\u201C${group2}\u201D is not a valid group. Each group is one to four hexadecimal digits.`,
  tooManyGroups: "An IPv6 address has eight groups; this one has more.",
  tooFewGroups: "An IPv6 address has eight groups. Write them all, or use :: for a run of zeros.",
  doubleColonTwice: "Only one :: may appear in an address, or it would be ambiguous.",
  strayColon: "An address cannot start or end with a single colon.",
  badZone: (zone) => `\u201C${zone}\u201D is not a usable zone index.`,
  typePublic: "Public",
  typePrivate: "Private (RFC 1918)",
  typeLoopback: "Loopback",
  typeLinkLocal: "Link-local",
  typeShared: "Shared address space (carrier-grade NAT)",
  typeDocumentation: "Documentation (not routed)",
  typeBenchmarking: "Benchmark testing",
  typeMulticast: "Multicast",
  typeBroadcast: "Limited broadcast",
  typeReserved: "Reserved for future use",
  typeThisNetwork: "\u201CThis network\u201D (not a usable destination)",
  typeProtocol: "IETF protocol assignments"
});

// ../../../eaglekit/src/engines/ip-address/ipv4.ts
var IPV4_SPACE = 2 ** 32;
var DOTTED = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/;
function parseIpv4(text) {
  const trimmed = text.trim();
  if (trimmed === "") throw new ToolError(s4.emptyIpv4);
  const match = DOTTED.exec(trimmed);
  if (!match) throw new ToolError(s4.notIpv4(trimmed));
  let value = 0;
  for (const part of match.slice(1, 5)) {
    const octet = part ?? "";
    if (octet.length > 1 && octet.startsWith("0")) throw new ToolError(s4.leadingZero(octet));
    const number = Number(octet);
    if (octet.length > 3 || number > 255) throw new ToolError(s4.octetTooLarge(octet));
    value = value * 256 + number;
  }
  return value;
}
function octets(value) {
  return [
    Math.floor(value / 2 ** 24) % 256,
    Math.floor(value / 2 ** 16) % 256,
    Math.floor(value / 2 ** 8) % 256,
    value % 256
  ];
}
function formatIpv4(value) {
  return octets(value).join(".");
}
function formatIpv4Hex(value) {
  return `0x${value.toString(16).toUpperCase().padStart(8, "0")}`;
}
function formatIpv4Binary(value) {
  return octets(value).map((octet) => octet.toString(2).padStart(8, "0")).join(".");
}
function ipv4ReverseName(value) {
  return `${octets(value).reverse().join(".")}.in-addr.arpa`;
}
function blockSize(prefix) {
  return 2 ** (32 - prefix);
}
function prefixMask(prefix) {
  return IPV4_SPACE - blockSize(prefix);
}
function prefixFromMask(mask) {
  const hostPart = IPV4_SPACE - 1 - mask;
  const size = hostPart + 1;
  if (!Number.isInteger(Math.log2(size))) return null;
  return 32 - Math.log2(size);
}
function networkOf(value, prefix) {
  const size = blockSize(prefix);
  return value - value % size;
}
function parseIpv4Cidr(text, fallbackPrefix) {
  const trimmed = text.trim();
  if (trimmed === "") throw new ToolError(s4.emptyCidr);
  const parts = trimmed.split(/\s*\/\s*|\s+/);
  if (parts.length > 2) throw new ToolError(s4.notIpv4(trimmed));
  const address = parseIpv4(parts[0] ?? "");
  const suffix = parts[1];
  if (suffix === void 0 || suffix === "") {
    if (fallbackPrefix === void 0) throw new ToolError(s4.missingPrefix);
    return { address, prefix: fallbackPrefix };
  }
  if (suffix.includes(".")) {
    const mask = parseIpv4(suffix);
    const prefix = prefixFromMask(mask);
    if (prefix === null) throw new ToolError(s4.badMask(suffix));
    return { address, prefix };
  }
  if (!/^\d{1,2}$/.test(suffix) || Number(suffix) > 32) throw new ToolError(s4.badPrefix(suffix));
  return { address, prefix: Number(suffix) };
}
function ipv4Block(address, prefix) {
  const size = blockSize(prefix);
  const network = networkOf(address, prefix);
  const broadcast = network + size - 1;
  const mask = prefixMask(prefix);
  const pointToPoint = prefix >= 31;
  return {
    network,
    broadcast,
    prefix,
    mask,
    wildcard: IPV4_SPACE - 1 - mask,
    size,
    firstHost: pointToPoint ? network : network + 1,
    lastHost: pointToPoint ? broadcast : broadcast - 1,
    usable: pointToPoint ? size : size - 2
  };
}
function rangeToCidrs(start, end) {
  const blocks = [];
  let current = start;
  while (current <= end) {
    let size = current === 0 ? IPV4_SPACE : (current & -current) >>> 0;
    while (size > end - current + 1) size /= 2;
    blocks.push({ address: current, prefix: 32 - Math.log2(size) });
    current += size;
  }
  return blocks;
}
function splitIpv4(network, prefix, newPrefix, limit) {
  const available = 2 ** (newPrefix - prefix);
  const size = blockSize(newPrefix);
  const base = networkOf(network, prefix);
  const networks = [];
  for (let index = 0; index < Math.min(available, limit); index += 1) {
    networks.push(base + index * size);
  }
  return { available, networks };
}
var SPECIAL = [
  ["255.255.255.255", 32, "broadcast"],
  ["0.0.0.0", 8, "thisNetwork"],
  ["10.0.0.0", 8, "private"],
  ["100.64.0.0", 10, "shared"],
  ["127.0.0.0", 8, "loopback"],
  ["169.254.0.0", 16, "linkLocal"],
  ["172.16.0.0", 12, "private"],
  ["192.0.0.0", 24, "protocol"],
  ["192.0.2.0", 24, "documentation"],
  ["192.168.0.0", 16, "private"],
  ["198.18.0.0", 15, "benchmarking"],
  ["198.51.100.0", 24, "documentation"],
  ["203.0.113.0", 24, "documentation"],
  ["224.0.0.0", 4, "multicast"],
  ["240.0.0.0", 4, "reserved"]
];
function classifyIpv4(value) {
  for (const [start, prefix, kind] of SPECIAL) {
    if (networkOf(value, prefix) === parseIpv4(start)) return { kind, block: `${start}/${prefix}` };
  }
  return { kind: "public", block: null };
}
var KIND_LABELS = {
  thisNetwork: s4.typeThisNetwork,
  private: s4.typePrivate,
  shared: s4.typeShared,
  loopback: s4.typeLoopback,
  linkLocal: s4.typeLinkLocal,
  protocol: s4.typeProtocol,
  documentation: s4.typeDocumentation,
  benchmarking: s4.typeBenchmarking,
  multicast: s4.typeMulticast,
  broadcast: s4.typeBroadcast,
  reserved: s4.typeReserved,
  public: s4.typePublic
};
function ipv4KindLabel(kind) {
  return KIND_LABELS[kind];
}

// ../../../eaglekit/src/engines/ip-address/ipv6.ts
var IPV6_BITS = 128n;
var IPV6_MAX = (1n << IPV6_BITS) - 1n;
var HEX_GROUP = /^[0-9a-fA-F]{1,4}$/;
var ZONE = /^[0-9A-Za-z._~-]{1,64}$/;
function readGroups(text) {
  if (text === "") return [];
  const parts = text.split(":");
  const groups = [];
  parts.forEach((part, index) => {
    if (part.includes(".") && index === parts.length - 1) {
      const v4 = parseIpv4(part);
      groups.push(Math.floor(v4 / 65536), v4 % 65536);
      return;
    }
    if (!HEX_GROUP.test(part)) throw new ToolError(s4.badGroup(part));
    groups.push(parseInt(part, 16));
  });
  return groups;
}
function parseIpv6(text) {
  let rest = text.trim();
  if (rest === "") throw new ToolError(s4.emptyIpv6);
  if (rest.startsWith("[") && rest.endsWith("]")) rest = rest.slice(1, -1);
  let zone = null;
  const percent = rest.indexOf("%");
  if (percent !== -1) {
    zone = rest.slice(percent + 1);
    rest = rest.slice(0, percent);
    if (!ZONE.test(zone)) throw new ToolError(s4.badZone(zone));
  }
  if (!rest.includes(":")) throw new ToolError(s4.notIpv6(text.trim()));
  const halves = rest.split("::");
  if (halves.length > 2) throw new ToolError(s4.doubleColonTwice);
  let groups;
  if (halves.length === 2) {
    const [head = "", tail = ""] = halves;
    if (head.startsWith(":") || tail.endsWith(":")) throw new ToolError(s4.strayColon);
    if (head.endsWith(":") || tail.startsWith(":")) throw new ToolError(s4.notIpv6(text.trim()));
    if (head.includes(".")) throw new ToolError(s4.notIpv6(text.trim()));
    const left = readGroups(head);
    const right = readGroups(tail);
    if (left.length + right.length > 7) throw new ToolError(s4.tooManyGroups);
    groups = [...left, ...new Array(8 - left.length - right.length).fill(0), ...right];
  } else {
    if (rest.startsWith(":") || rest.endsWith(":")) throw new ToolError(s4.strayColon);
    groups = readGroups(rest);
    if (groups.length > 8) throw new ToolError(s4.tooManyGroups);
    if (groups.length < 8) throw new ToolError(s4.tooFewGroups);
  }
  let value = 0n;
  for (const group2 of groups) value = value << 16n | BigInt(group2);
  return { value, zone };
}
function ipv6Groups(value) {
  const groups = [];
  for (let index = 7; index >= 0; index -= 1) {
    groups.push(Number(value >> BigInt(index * 16) & 0xffffn));
  }
  return groups;
}
function formatIpv6Expanded(value) {
  return ipv6Groups(value).map((group2) => group2.toString(16).padStart(4, "0")).join(":");
}
var MAPPED_PREFIX = 0xffffn << 32n;
function isIpv4Mapped(value) {
  return value >> 32n === 0xffffn;
}
function ipv4ToMapped(ipv4) {
  return MAPPED_PREFIX | BigInt(ipv4);
}
function formatIpv6(value, { mixed = true } = {}) {
  const groups = ipv6Groups(value);
  if (mixed && isIpv4Mapped(value)) {
    const v4 = Number(value & 0xffffffffn);
    const dotted = [24, 16, 8, 0].map((shift) => Math.floor(v4 / 2 ** shift) % 256).join(".");
    return `::ffff:${dotted}`;
  }
  let bestStart = -1;
  let bestLength = 0;
  let runStart = -1;
  for (let index = 0; index <= 8; index += 1) {
    if (index < 8 && groups[index] === 0) {
      if (runStart === -1) runStart = index;
      continue;
    }
    if (runStart !== -1) {
      const length = index - runStart;
      if (length > bestLength) {
        bestStart = runStart;
        bestLength = length;
      }
      runStart = -1;
    }
  }
  const text = groups.map((group2) => group2.toString(16));
  if (bestLength < 2) return text.join(":");
  const head = text.slice(0, bestStart).join(":");
  const tail = text.slice(bestStart + bestLength).join(":");
  return `${head}::${tail}`;
}
function ipv6ReverseName(value) {
  const nibbles = value.toString(16).padStart(32, "0").split("").reverse();
  return `${nibbles.join(".")}.ip6.arpa`;
}

// ../../../eaglekit/src/tools/code/ip-address-converter/strings.ts
var s5 = defineStrings("code/ip-address-converter", {
  address: "IPv4 address",
  addressHelp: "Dotted (192.168.0.1), integer (3232235521), hex (0xC0A80001), binary, or IPv4-mapped IPv6 (::ffff:192.168.0.1).",
  addressPlaceholder: "192.168.0.1",
  formTitle: "Address",
  resultTitle: "Every form",
  forms: "Forms",
  dotted: "Dotted decimal",
  integer: "Integer",
  hex: "Hexadecimal",
  binary: "Binary",
  mapped: "IPv4-mapped IPv6",
  mappedHex: "IPv4-mapped IPv6 (hex)",
  mappedFull: "IPv4-mapped IPv6 (expanded)",
  reverse: "Reverse DNS name",
  addressType: "Address type",
  readAs: (form) => `Read as ${form}`,
  summary: (dotted, type) => `${dotted} \xB7 ${type}`,
  formDotted: "dotted decimal",
  formInteger: "an integer",
  formHex: "hexadecimal",
  formBinary: "binary",
  formMapped: "IPv4-mapped IPv6",
  empty: "Enter an IPv4 address in any of its forms.",
  unknown: (text) => `\u201C${text}\u201D is not a form this tool recognises. Try 192.168.0.1, 3232235521, 0xC0A80001, 32 binary digits or ::ffff:192.168.0.1.`,
  integerTooLarge: (text) => `${text} is larger than 4,294,967,295, the highest IPv4 address as an integer.`,
  hexTooLong: "A hexadecimal IPv4 address has at most eight digits.",
  binaryLength: (digits) => `A binary IPv4 address has 32 digits, or four groups of eight. This has ${digits}.`,
  notMapped: (text) => `${text} is an IPv6 address but not an IPv4-mapped one. Only addresses in ::ffff:0:0/96 hold an IPv4 address.`
});

// ../../../eaglekit/src/tools/code/ip-address-converter/logic.ts
var MAX = 2 ** 32 - 1;
function readAnyIpv4(text) {
  const trimmed = text.trim();
  if (trimmed === "") throw new ToolError(s5.empty);
  if (trimmed.includes(":")) {
    const { value } = parseIpv6(trimmed);
    if (!isIpv4Mapped(value)) throw new ToolError(s5.notMapped(trimmed));
    return { value: Number(value & 0xffffffffn), form: "mapped" };
  }
  const compact = trimmed.replace(/[\s_]/g, "");
  const binary = /^0b/i.test(compact) ? compact.slice(2) : compact;
  const binaryDigits = binary.replace(/\./g, "");
  const looksBinary = /^0b/i.test(compact) || /^[01]{8}(\.[01]{8}){3}$/.test(binary) || /^[01]+$/.test(binary) && binary.length > 10;
  if (looksBinary) {
    if (!/^[01]+$/.test(binaryDigits)) throw new ToolError(s5.unknown(trimmed));
    if (binaryDigits.length !== 32) throw new ToolError(s5.binaryLength(binaryDigits.length));
    return { value: parseInt(binaryDigits, 2), form: "binary" };
  }
  if (trimmed.includes(".")) return { value: parseIpv4(trimmed), form: "dotted" };
  if (/^0x[0-9a-f]+$/i.test(compact)) {
    const digits = compact.slice(2);
    if (digits.length > 8) throw new ToolError(s5.hexTooLong);
    return { value: parseInt(digits, 16), form: "hex" };
  }
  if (/^\d+$/.test(compact)) {
    const value = Number(compact);
    if (value > MAX) throw new ToolError(s5.integerTooLarge(compact));
    return { value, form: "integer" };
  }
  throw new ToolError(s5.unknown(trimmed));
}
var FORM_NAMES = {
  dotted: s5.formDotted,
  integer: s5.formInteger,
  hex: s5.formHex,
  binary: s5.formBinary,
  mapped: s5.formMapped
};
function calculate3(inputs) {
  const { value, form } = readAnyIpv4(inputs.address);
  const dotted = formatIpv4(value);
  const mapped = ipv4ToMapped(value);
  const type = ipv4KindLabel(classifyIpv4(value).kind);
  return {
    summary: { tone: "ok", text: s5.summary(dotted, type) },
    sections: [
      {
        kind: "rows",
        title: s5.forms,
        rows: [
          { label: s5.dotted, value: dotted, mono: true, copy: true },
          { label: s5.integer, value: String(value), mono: true, copy: true },
          { label: s5.hex, value: formatIpv4Hex(value), mono: true, copy: true },
          { label: s5.binary, value: formatIpv4Binary(value), mono: true, copy: true },
          { label: s5.mapped, value: formatIpv6(mapped), mono: true, copy: true },
          {
            label: s5.mappedHex,
            value: formatIpv6(mapped, { mixed: false }),
            mono: true,
            copy: true
          },
          { label: s5.mappedFull, value: formatIpv6Expanded(mapped), mono: true, copy: true },
          { label: s5.reverse, value: ipv4ReverseName(value), mono: true, copy: true },
          { label: s5.addressType, value: type }
        ]
      },
      { kind: "note", tone: "info", text: s5.readAs(FORM_NAMES[form]) }
    ]
  };
}

// ../../../eaglekit/src/tools/code/ip-address-converter/options.ts
var fields3 = {
  address: field.text(s5.address, "192.168.0.1", {
    placeholder: s5.addressPlaceholder,
    help: s5.addressHelp,
    mono: true,
    maxLength: 64
  })
};

// ../../../eaglekit/src/tools/code/ip-range-to-cidr/strings.ts
var s6 = defineStrings("code/ip-range-to-cidr", {
  start: "First address",
  end: "Last address",
  startPlaceholder: "192.168.1.10",
  endPlaceholder: "192.168.1.99",
  endHelp: "Both ends are included in the range.",
  range: "Range",
  blocksTitle: "CIDR blocks",
  blocks: "Blocks",
  addresses: "Addresses",
  cidr: "CIDR",
  first: "First",
  last: "Last",
  list: "One per line",
  reversed: "The last address comes before the first. Swap them round.",
  summary: (blocks, addresses) => `${pluralize(blocks, "block")} cover ${pluralize(addresses, "address", "addresses")} exactly`,
  summaryOne: (block) => `The range is exactly one block: ${block}`
});

// ../../../eaglekit/src/tools/code/ip-range-to-cidr/logic.ts
function coverRange(startText, endText) {
  const start = parseIpv4(startText);
  const end = parseIpv4(endText);
  if (end < start) throw new ToolError(s6.reversed);
  return rangeToCidrs(start, end).map(({ address, prefix }) => {
    const size = blockSize(prefix);
    return {
      cidr: `${formatIpv4(address)}/${prefix}`,
      first: formatIpv4(address),
      last: formatIpv4(address + size - 1),
      size
    };
  });
}
function calculate4(inputs) {
  const blocks = coverRange(inputs.start, inputs.end);
  const total = blocks.reduce((sum, block) => sum + block.size, 0);
  const [only] = blocks;
  return {
    summary: {
      tone: "ok",
      text: blocks.length === 1 && only ? s6.summaryOne(only.cidr) : s6.summary(blocks.length, total)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s6.blocks, value: formatNumber(blocks.length, 0) },
          { label: s6.addresses, value: formatNumber(total, 0) }
        ]
      },
      { kind: "code", title: s6.list, text: blocks.map((block) => block.cidr).join("\n") },
      {
        kind: "table",
        title: s6.blocksTitle,
        columns: [s6.cidr, s6.first, s6.last, s6.addresses],
        rows: blocks.map((block) => [
          block.cidr,
          block.first,
          block.last,
          formatNumber(block.size, 0)
        ]),
        numeric: [3]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/code/ip-range-to-cidr/options.ts
var fields4 = {
  start: field.text(s6.start, "192.168.1.10", {
    placeholder: s6.startPlaceholder,
    mono: true,
    maxLength: 32
  }),
  end: field.text(s6.end, "192.168.1.99", {
    placeholder: s6.endPlaceholder,
    help: s6.endHelp,
    mono: true,
    maxLength: 32
  })
};

// ../../../eaglekit/src/tools/code/ipv6-calculator/strings.ts
var s7 = defineStrings("code/ipv6-calculator", {
  address: "IPv6 address",
  addressHelp: "Any form, compressed or not. Add /64 or another prefix length to see its range.",
  addressPlaceholder: "2001:db8::1/64",
  formTitle: "Address",
  resultTitle: "IPv6",
  addressTitle: "Address",
  prefixTitle: "Prefix",
  compressed: "Compressed",
  expanded: "Expanded",
  zone: "Zone index",
  addressType: "Address type",
  reverse: "Reverse DNS name",
  integer: "As an integer",
  prefixLength: "Prefix length",
  network: "Network",
  first: "First address",
  last: "Last address",
  addresses: "Addresses",
  subnets64: "/64 subnets",
  power: (bits, count) => `2^${bits} = ${count}`,
  summary: (address, type) => `${address} \xB7 ${type}`,
  noPrefix: "Add a prefix length, such as /64, to see the network and its range.",
  hostBits: (network) => `The address has bits set after the prefix; the network it belongs to is ${network}.`,
  badPrefix: (text) => `\u201C${text}\u201D is not a prefix length. Use a whole number from 0 to 128.`,
  typeUnspecified: "Unspecified",
  typeLoopback: "Loopback",
  typeMapped: "IPv4-mapped",
  typeNat64: "NAT64 (IPv4-embedded)",
  typeDiscard: "Discard-only",
  typeTeredo: "Teredo tunnelling",
  typeDocumentation: "Documentation (not routed)",
  type6to4: "6to4",
  typeUniqueLocal: "Unique local (private)",
  typeLinkLocal: "Link-local",
  typeMulticast: "Multicast",
  typeGlobal: "Global unicast",
  typeReserved: "Reserved by the IETF"
});

// ../../../eaglekit/src/tools/code/ipv6-calculator/logic.ts
var SPECIAL2 = [
  ["::", 128, "unspecified"],
  ["::1", 128, "loopback"],
  ["::ffff:0:0", 96, "mapped"],
  ["64:ff9b::", 96, "nat64"],
  ["64:ff9b:1::", 48, "nat64"],
  ["100::", 64, "discard"],
  ["2001:db8::", 32, "documentation"],
  ["3fff::", 20, "documentation"],
  ["2001::", 32, "teredo"],
  ["2002::", 16, "6to4"],
  ["fc00::", 7, "uniqueLocal"],
  ["fe80::", 10, "linkLocal"],
  ["ff00::", 8, "multicast"],
  ["2000::", 3, "global"]
];
var LABELS = {
  unspecified: s7.typeUnspecified,
  loopback: s7.typeLoopback,
  mapped: s7.typeMapped,
  nat64: s7.typeNat64,
  discard: s7.typeDiscard,
  teredo: s7.typeTeredo,
  documentation: s7.typeDocumentation,
  "6to4": s7.type6to4,
  uniqueLocal: s7.typeUniqueLocal,
  linkLocal: s7.typeLinkLocal,
  multicast: s7.typeMulticast,
  global: s7.typeGlobal,
  reserved: s7.typeReserved
};
function prefixMask2(prefix) {
  const hostBits = IPV6_BITS - BigInt(prefix);
  return IPV6_MAX ^ (1n << hostBits) - 1n;
}
function classifyIpv6(value) {
  for (const [start, prefix, kind] of SPECIAL2) {
    if ((value & prefixMask2(prefix)) === parseIpv6(start).value) return kind;
  }
  return "reserved";
}
function ipv6Range(value, prefix) {
  const network = value & prefixMask2(prefix);
  const size = 1n << IPV6_BITS - BigInt(prefix);
  return { network, last: network + size - 1n, size };
}
function readPrefix(text) {
  if (!/^\d{1,3}$/.test(text) || Number(text) > 128) throw new ToolError(s7.badPrefix(text));
  return Number(text);
}
var group = (value) => value.toLocaleString("en-US");
function calculate5(inputs) {
  const [addressText = "", prefixText, ...extra] = inputs.address.split("/");
  if (extra.length > 0) throw new ToolError(s7.badPrefix(extra.join("/")));
  const { value, zone } = parseIpv6(addressText);
  const prefix = prefixText === void 0 ? null : readPrefix(prefixText.trim());
  const compressed = formatIpv6(value);
  const type = LABELS[classifyIpv6(value)];
  const addressRows = [
    { label: s7.compressed, value: compressed, mono: true, copy: true },
    { label: s7.expanded, value: formatIpv6Expanded(value), mono: true, copy: true },
    ...zone ? [{ label: s7.zone, value: zone, mono: true }] : [],
    { label: s7.addressType, value: type },
    { label: s7.reverse, value: ipv6ReverseName(value), mono: true, copy: true },
    { label: s7.integer, value: value.toString(), mono: true, copy: true }
  ];
  const sections = [{ kind: "rows", title: s7.addressTitle, rows: addressRows }];
  if (prefix === null) {
    sections.push({ kind: "note", tone: "info", text: s7.noPrefix });
  } else {
    const range = ipv6Range(value, prefix);
    const network = `${formatIpv6(range.network, { mixed: false })}/${prefix}`;
    const prefixRows = [
      { label: s7.prefixLength, value: `/${prefix}`, mono: true },
      { label: s7.network, value: network, mono: true, copy: true },
      {
        label: s7.first,
        value: formatIpv6(range.network, { mixed: false }),
        mono: true,
        copy: true
      },
      { label: s7.last, value: formatIpv6(range.last, { mixed: false }), mono: true, copy: true },
      { label: s7.addresses, value: s7.power(128 - prefix, group(range.size)), mono: true }
    ];
    if (prefix <= 64) {
      const subnets = 1n << BigInt(64 - prefix);
      prefixRows.push({
        label: s7.subnets64,
        value: s7.power(64 - prefix, group(subnets)),
        mono: true
      });
    }
    sections.push({ kind: "rows", title: s7.prefixTitle, rows: prefixRows });
    if (range.network !== value && prefix < 128) {
      sections.push({ kind: "note", tone: "info", text: s7.hostBits(network) });
    }
  }
  return { summary: { tone: "ok", text: s7.summary(compressed, type) }, sections };
}

// ../../../eaglekit/src/tools/code/ipv6-calculator/options.ts
var fields5 = {
  address: field.text(s7.address, "2001:db8:85a3::8a2e:370:7334/64", {
    placeholder: s7.addressPlaceholder,
    help: s7.addressHelp,
    mono: true,
    maxLength: 128
  })
};

// ../../../eaglekit/src/tools/code/semver-calculator/strings.ts
var s8 = defineStrings("code/semver-calculator", {
  task: "Task",
  compare: "Compare",
  bump: "Bump",
  range: "Range",
  parse: "Parse",
  firstVersion: "First version",
  secondVersion: "Second version",
  version: "Version",
  releaseType: "Release type",
  major: "Major",
  minor: "Minor",
  patch: "Patch",
  premajor: "Pre-major",
  preminor: "Pre-minor",
  prepatch: "Pre-patch",
  prerelease: "Prerelease",
  preid: "Prerelease label",
  preidPlaceholder: "beta",
  preidHelp: "Optional, such as alpha, beta or rc. Used by the pre- release types.",
  rangeLabel: "Range",
  rangeHelp: "npm syntax: ^1.2.0, ~1.4, >=2 <3, 1.x || 2.x, 1.0.0 - 1.5.0.",
  versionsToTest: "Versions to test",
  versionsHelp: "One per line, up to 1,000.",
  formTitle: "Versions",
  resultTitle: "Result",
  // Errors
  enterAVersion: "Enter a version.",
  tooLong: (max2) => `A version can be at most ${max2} characters long.`,
  notAVersion: (text) => `\u201C${text}\u201D is not a valid semantic version.`,
  expectedShape: "A version is three numbers separated by dots, such as 1.4.2, optionally followed by -prerelease and +build parts.",
  leadingZero: (part) => `The ${part} number has a leading zero, which semantic versioning does not allow.`,
  tooLarge: (part) => `The ${part} number is larger than 9,007,199,254,740,991, the most npm accepts.`,
  emptyIdentifier: (part) => `The ${part} part has an empty identifier (two dots in a row, or a dot at an end).`,
  badIdentifierChar: (part, identifier) => `The ${part} identifier \u201C${identifier}\u201D may contain only letters, digits and hyphens.`,
  prereleaseLeadingZero: (identifier) => `The prerelease identifier \u201C${identifier}\u201D is a number with a leading zero, which is not allowed.`,
  partMajor: "major",
  partMinor: "minor",
  partPatch: "patch",
  partPrerelease: "prerelease",
  partBuild: "build",
  badPreid: (preid) => `\u201C${preid}\u201D cannot be used as a prerelease label: use letters, digits, hyphens and dots.`,
  enterARange: "Enter a range.",
  rangeTooLong: (max2) => `A range can be at most ${max2} characters long.`,
  notARange: (part) => `\u201C${part}\u201D is not something a version range can contain.`,
  rangeShape: "A range is made of comparators such as >=1.2.0, a caret or tilde range such as ^1.2.0, an x-range such as 1.x, or a hyphen range such as 1.0.0 - 2.0.0, joined with spaces (and) or || (or).",
  tooManyVersions: (max2) => `Test at most ${max2} versions at once.`,
  // Compare
  isLower: (a, b) => `${a} is lower than ${b}`,
  isHigher: (a, b) => `${a} is higher than ${b}`,
  isEqual: (a, b) => `${a} and ${b} have the same precedence`,
  order: "Order",
  changeType: "Change type",
  changeTypeHint: "The release type that would take the lower version to the higher one.",
  none: "None",
  higher: "Higher",
  lower: "Lower",
  buildIgnored: "The versions differ only in build metadata (after +), which semantic versioning ignores when ordering versions.",
  sorted: "Lowest to highest",
  // Bump
  bumpedTo: (from, to, type) => `${type}: ${from} becomes ${to}`,
  next: "Next version",
  everyBump: "Every release type",
  releaseTypeColumn: "Release type",
  resultColumn: "Result",
  buildDropped: "Build metadata is dropped when a version is bumped, as npm does.",
  // Range
  matchesSome: (matched, total) => `${matched} of ${pluralize(total, "version")} ${total === 1 ? "satisfies" : "satisfy"} the range`,
  normalised: "Means",
  normalisedHint: "The range rewritten as plain comparators; each line is one alternative.",
  anyVersion: "any version",
  highestMatch: "Highest match",
  lowestMatch: "Lowest match",
  noMatch: "No match",
  versionColumn: "Version",
  satisfiesColumn: "Satisfies",
  yes: "Yes",
  no: "No",
  invalid: (reason) => `Not valid: ${reason}`,
  enterVersionsToTest: "Enter one or more versions to test against the range.",
  prereleaseRule: "As in npm, a prerelease such as 1.3.0-beta.1 satisfies a range only when a comparator in the same alternative names a prerelease of 1.3.0 itself.",
  // Parse
  validVersion: (version) => `${version} is a valid semantic version`,
  normalisedVersion: "Normalised",
  prereleaseIds: "Prerelease",
  buildMetadata: "Build metadata",
  stability: "Stability",
  stable: "Stable release",
  isPrerelease: "Prerelease (lower precedence than the release)",
  initialDevelopment: "Initial development (0.y.z): anything may change",
  identifiers: "Identifiers",
  identifierColumn: "Identifier",
  partColumn: "Part",
  kindColumn: "Kind",
  numeric: "Numeric",
  alphanumeric: "Alphanumeric",
  prefixRemoved: "The leading \u201Cv\u201D or \u201C=\u201D was removed; it is not part of the version.",
  emptyPart: "none"
});

// ../../../eaglekit/src/tools/code/semver-calculator/semver.ts
var MAX_VERSION_LENGTH = 256;
var MAX_RANGE_LENGTH = 2048;
var NUMERIC = /^(0|[1-9]\d*)$/;
var ALNUM = /^[0-9A-Za-z-]+$/;
var DIGITS = /^\d+$/;
function numberPart(text, part, original) {
  if (!DIGITS.test(text)) throw invalidVersion(original);
  if (text.length > 1 && text.startsWith("0")) throw new ToolError(s8.leadingZero(part));
  const value = Number(text);
  if (!Number.isSafeInteger(value)) throw new ToolError(s8.tooLarge(part));
  return value;
}
function invalidVersion(text) {
  return new ToolError(s8.notAVersion(text), { detail: s8.expectedShape });
}
function identifiers(text, part) {
  const list = text.split(".");
  for (const id of list) {
    if (id === "") throw new ToolError(s8.emptyIdentifier(part));
    if (!ALNUM.test(id)) throw new ToolError(s8.badIdentifierChar(part, id));
  }
  return list;
}
function prereleaseIdentifiers(text) {
  return identifiers(text, s8.partPrerelease).map((id) => {
    if (!DIGITS.test(id)) return id;
    if (!NUMERIC.test(id)) throw new ToolError(s8.prereleaseLeadingZero(id));
    const value = Number(id);
    return Number.isSafeInteger(value) ? value : id;
  });
}
function stripPrefix(text) {
  const trimmed = text.trim();
  const match = /^(?:=\s*)?v?/i.exec(trimmed);
  const prefix = match ? match[0] : "";
  return { text: trimmed.slice(prefix.length), stripped: prefix.length > 0 };
}
function parseVersion(input) {
  const raw = input.trim();
  if (raw === "") throw new ToolError(s8.enterAVersion);
  if (raw.length > MAX_VERSION_LENGTH) throw new ToolError(s8.tooLong(MAX_VERSION_LENGTH));
  const { text } = stripPrefix(raw);
  const plus = text.indexOf("+");
  const beforeBuild = plus === -1 ? text : text.slice(0, plus);
  const buildText = plus === -1 ? null : text.slice(plus + 1);
  const dash = beforeBuild.indexOf("-");
  const core = dash === -1 ? beforeBuild : beforeBuild.slice(0, dash);
  const preText = dash === -1 ? null : beforeBuild.slice(dash + 1);
  const parts = core.split(".");
  if (parts.length !== 3) throw invalidVersion(raw);
  const [majorText = "", minorText = "", patchText = ""] = parts;
  const major = numberPart(majorText, s8.partMajor, raw);
  const minor = numberPart(minorText, s8.partMinor, raw);
  const patch = numberPart(patchText, s8.partPatch, raw);
  const prerelease = preText === null ? [] : prereleaseIdentifiers(preText);
  const build = buildText === null ? [] : identifiers(buildText, s8.partBuild);
  return { major, minor, patch, prerelease, build };
}
function formatVersion(v2) {
  const core = `${v2.major}.${v2.minor}.${v2.patch}`;
  return v2.prerelease.length ? `${core}-${v2.prerelease.join(".")}` : core;
}
function formatFull(v2) {
  const base = formatVersion(v2);
  return v2.build.length ? `${base}+${v2.build.join(".")}` : base;
}
function compareNumbers(a, b) {
  return a === b ? 0 : a < b ? -1 : 1;
}
function isNumericId(id) {
  return typeof id === "number" || DIGITS.test(id);
}
function compareDigitStrings(a, b) {
  if (a.length !== b.length) return a.length < b.length ? -1 : 1;
  return a === b ? 0 : a < b ? -1 : 1;
}
function compareIdentifiers(a, b) {
  const aNum = isNumericId(a);
  const bNum = isNumericId(b);
  if (aNum && bNum) return compareDigitStrings(String(a), String(b));
  if (aNum) return -1;
  if (bNum) return 1;
  const x = String(a);
  const y = String(b);
  return x === y ? 0 : x < y ? -1 : 1;
}
function compareMain(a, b) {
  return compareNumbers(a.major, b.major) || compareNumbers(a.minor, b.minor) || compareNumbers(a.patch, b.patch);
}
function comparePrerelease(a, b) {
  const x = a.prerelease;
  const y = b.prerelease;
  if (x.length === 0 && y.length === 0) return 0;
  if (x.length === 0) return 1;
  if (y.length === 0) return -1;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = x[i];
    const q = y[i];
    if (p === void 0) return -1;
    if (q === void 0) return 1;
    const order = compareIdentifiers(p, q);
    if (order !== 0) return order;
  }
  return 0;
}
function compare2(a, b) {
  return compareMain(a, b) || comparePrerelease(a, b);
}
function changeType(a, b) {
  const order = compare2(a, b);
  if (order === 0) return null;
  const high = order > 0 ? a : b;
  const low = order > 0 ? b : a;
  const highPre = high.prerelease.length > 0;
  const lowPre = low.prerelease.length > 0;
  if (lowPre && !highPre) {
    if (low.patch === 0 && low.minor === 0) return "major";
    if (compareMain(low, high) === 0) return low.minor !== 0 && low.patch === 0 ? "minor" : "patch";
  }
  if (a.major !== b.major) return highPre ? "premajor" : "major";
  if (a.minor !== b.minor) return highPre ? "preminor" : "minor";
  if (a.patch !== b.patch) return highPre ? "prepatch" : "patch";
  return "prerelease";
}
var RELEASE_TYPES = [
  "major",
  "minor",
  "patch",
  "premajor",
  "preminor",
  "prepatch",
  "prerelease"
];
function validatePreid(preid) {
  const id = preid.trim();
  if (id === "") return "";
  const parts = id.split(".");
  const ok = parts.every((p) => ALNUM.test(p) && (!DIGITS.test(p) || NUMERIC.test(p)));
  if (!ok) throw new ToolError(s8.badPreid(id));
  return id;
}
function bumpNumber(value, part) {
  const next2 = value + 1;
  if (!Number.isSafeInteger(next2)) throw new ToolError(s8.tooLarge(part));
  return next2;
}
function stepPrerelease(current, preid) {
  let next2;
  if (current.length === 0) {
    next2 = [0];
  } else {
    next2 = [...current];
    let i = next2.length - 1;
    while (i >= 0 && typeof next2[i] !== "number") i--;
    if (i >= 0) next2[i] = bumpNumber(next2[i], s8.partPrerelease);
    else next2.push(0);
  }
  if (preid) {
    const ids = preid.split(".").map((p) => NUMERIC.test(p) ? Number(p) : p);
    const sameLabel = ids.length === 1 && next2[0] !== void 0 && compareIdentifiers(next2[0], ids[0]) === 0 && typeof next2[1] === "number";
    if (!sameLabel) next2 = [...ids, 0];
  }
  return next2;
}
function increment(v2, type, preidInput = "") {
  const preid = validatePreid(preidInput);
  const { major, minor, patch, prerelease } = v2;
  const hasPre = prerelease.length > 0;
  const base = { major, minor, patch, prerelease: [], build: [] };
  const pre = (p) => stepPrerelease(p, preid);
  switch (type) {
    case "major":
      if (hasPre && minor === 0 && patch === 0) return base;
      return { ...base, major: bumpNumber(major, s8.partMajor), minor: 0, patch: 0 };
    case "minor":
      if (hasPre && patch === 0) return base;
      return { ...base, minor: bumpNumber(minor, s8.partMinor), patch: 0 };
    case "patch":
      if (hasPre) return base;
      return { ...base, patch: bumpNumber(patch, s8.partPatch) };
    case "premajor":
      return {
        ...base,
        major: bumpNumber(major, s8.partMajor),
        minor: 0,
        patch: 0,
        prerelease: pre([])
      };
    case "preminor":
      return { ...base, minor: bumpNumber(minor, s8.partMinor), patch: 0, prerelease: pre([]) };
    case "prepatch":
      return { ...base, patch: bumpNumber(patch, s8.partPatch), prerelease: pre([]) };
    case "prerelease":
      if (!hasPre) return { ...base, patch: bumpNumber(patch, s8.partPatch), prerelease: pre([]) };
      return { ...base, prerelease: pre(prerelease) };
  }
}
var ANY = { operator: "any" };
var X = /^[xX*]$/;
function partialPart(text, part, original) {
  if (text === void 0 || X.test(text)) return null;
  if (!DIGITS.test(text)) throw rangeError(original);
  return numberPart(text, part, original);
}
function rangeError(part) {
  return new ToolError(s8.notARange(part), { detail: s8.rangeShape });
}
function parsePartial(input) {
  const { text } = stripPrefix(input);
  if (text === "") throw rangeError(input);
  const plus = text.indexOf("+");
  const noBuild = plus === -1 ? text : text.slice(0, plus);
  if (plus !== -1) identifiers(text.slice(plus + 1), s8.partBuild);
  const dash = noBuild.indexOf("-");
  const core = dash === -1 ? noBuild : noBuild.slice(0, dash);
  const preText = dash === -1 ? null : noBuild.slice(dash + 1);
  const parts = core.split(".");
  if (parts.length > 3) throw rangeError(input);
  const major = partialPart(parts[0], s8.partMajor, input);
  const minor = major === null ? null : partialPart(parts[1], s8.partMinor, input);
  const patch = minor === null ? null : partialPart(parts[2], s8.partPatch, input);
  if (preText !== null && patch === null) throw rangeError(input);
  const prerelease = preText === null ? [] : prereleaseIdentifiers(preText);
  return { major, minor, patch, prerelease };
}
function v(major, minor, patch, prerelease = []) {
  return { major, minor, patch, prerelease, build: [] };
}
function next(value, part) {
  return bumpNumber(value, part);
}
var ZERO_PRE = [0];
function cmp(operator, version) {
  return { operator, version };
}
function xRange(p) {
  if (p.major === null) return [ANY];
  if (p.minor === null)
    return [cmp(">=", v(p.major, 0, 0)), cmp("<", v(next(p.major, s8.partMajor), 0, 0, ZERO_PRE))];
  if (p.patch === null)
    return [
      cmp(">=", v(p.major, p.minor, 0)),
      cmp("<", v(p.major, next(p.minor, s8.partMinor), 0, ZERO_PRE))
    ];
  return [cmp("=", v(p.major, p.minor, p.patch, p.prerelease))];
}
function full(p) {
  return v(p.major ?? 0, p.minor ?? 0, p.patch ?? 0, p.prerelease);
}
function tilde(p) {
  if (p.major === null) return [ANY];
  if (p.minor === null) return xRange(p);
  return [cmp(">=", full(p)), cmp("<", v(p.major, next(p.minor, s8.partMinor), 0, ZERO_PRE))];
}
function caret(p) {
  if (p.major === null) return [ANY];
  if (p.minor === null) return xRange(p);
  const low = cmp(">=", full(p));
  if (p.major !== 0) return [low, cmp("<", v(next(p.major, s8.partMajor), 0, 0, ZERO_PRE))];
  if (p.patch === null || p.minor !== 0)
    return [low, cmp("<", v(0, next(p.minor, s8.partMinor), 0, ZERO_PRE))];
  return [low, cmp("<", v(0, 0, next(p.patch, s8.partPatch), ZERO_PRE))];
}
function primitive(operator, p) {
  if (operator === "=") return xRange(p);
  if (p.major === null) {
    return operator === ">" || operator === "<" ? [cmp("<", v(0, 0, 0, ZERO_PRE))] : [ANY];
  }
  if (p.minor !== null && p.patch !== null) return [cmp(operator, full(p))];
  const major = p.major;
  const minor = p.minor;
  switch (operator) {
    case ">":
      return [
        cmp(
          ">=",
          minor === null ? v(next(major, s8.partMajor), 0, 0) : v(major, next(minor, s8.partMinor), 0)
        )
      ];
    case ">=":
      return [cmp(">=", v(major, minor ?? 0, 0))];
    case "<":
      return [cmp("<", v(major, minor ?? 0, 0, ZERO_PRE))];
    case "<=":
      return [
        cmp(
          "<",
          minor === null ? v(next(major, s8.partMajor), 0, 0, ZERO_PRE) : v(major, next(minor, s8.partMinor), 0, ZERO_PRE)
        )
      ];
  }
}
function hyphen(fromText, toText) {
  const from = parsePartial(fromText);
  const to = parsePartial(toText);
  const low = from.major === null ? [] : [cmp(">=", full(from))];
  let high;
  if (to.major === null) high = [];
  else if (to.minor === null) high = [cmp("<", v(next(to.major, s8.partMajor), 0, 0, ZERO_PRE))];
  else if (to.patch === null)
    high = [cmp("<", v(to.major, next(to.minor, s8.partMinor), 0, ZERO_PRE))];
  else high = [cmp("<=", full(to))];
  const all = [...low, ...high];
  return all.length ? all : [ANY];
}
var OPERATOR = /^(<=|>=|<|>|=|~>|~|\^)?\s*(.*)$/s;
function simple(token) {
  const match = OPERATOR.exec(token);
  const op = match?.[1] ?? "";
  const rest = match?.[2] ?? "";
  if (rest === "") throw rangeError(token);
  const p = parsePartial(rest);
  if (op === "~" || op === "~>") return tilde(p);
  if (op === "^") return caret(p);
  if (op === "") return xRange(p);
  return primitive(op, p);
}
function tokens(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (/^(<=|>=|<|>|=|~>|~|\^)$/.test(word)) {
      const following = words[i + 1];
      if (following === void 0) throw rangeError(word);
      out.push(word + following);
      i++;
    } else out.push(word);
  }
  return out;
}
function parseRange(input) {
  const text = input.trim();
  if (text === "") throw new ToolError(s8.enterARange);
  if (text.length > MAX_RANGE_LENGTH) throw new ToolError(s8.rangeTooLong(MAX_RANGE_LENGTH));
  return text.split("||").map((alternative) => {
    const part = alternative.trim();
    if (part === "") return [ANY];
    const hyphenMatch = /^(\S+)\s+-\s+(\S+)$/.exec(part);
    if (hyphenMatch) return hyphen(hyphenMatch[1], hyphenMatch[2]);
    const comparators = tokens(part).flatMap(simple);
    const specific = comparators.filter((c) => c.operator !== "any");
    return specific.length ? specific : [ANY];
  });
}
function test(c, version) {
  if (c.operator === "any") return true;
  const order = compare2(version, c.version);
  switch (c.operator) {
    case "<":
      return order < 0;
    case "<=":
      return order <= 0;
    case ">":
      return order > 0;
    case ">=":
      return order >= 0;
    case "=":
      return order === 0;
  }
}
function testAlternative(set, version) {
  if (!set.every((c) => test(c, version))) return false;
  if (version.prerelease.length === 0) return true;
  return set.some(
    (c) => c.operator !== "any" && c.version.prerelease.length > 0 && compareMain(c.version, version) === 0
  );
}
function satisfies(version, range) {
  return range.some((set) => testAlternative(set, version));
}
function formatComparator(c) {
  if (c.operator === "any") return "*";
  const op = c.operator === "=" ? "" : c.operator;
  return op + formatVersion(c.version);
}
function formatRange(range) {
  return range.map((set) => set.map(formatComparator).join(" "));
}

// ../../../eaglekit/src/tools/code/semver-calculator/logic.ts
var MAX_TEST_VERSIONS = 1e3;
var RELEASE_LABELS = {
  major: s8.major,
  minor: s8.minor,
  patch: s8.patch,
  premajor: s8.premajor,
  preminor: s8.preminor,
  prepatch: s8.prepatch,
  prerelease: s8.prerelease
};
function releaseLabel(type) {
  return type === null ? s8.none : RELEASE_LABELS[type];
}
function compareReadout(firstText, secondText) {
  const a = parseVersion(firstText);
  const b = parseVersion(secondText);
  const order = compare2(a, b);
  const af = formatFull(a);
  const bf = formatFull(b);
  const summary = order < 0 ? s8.isLower(af, bf) : order > 0 ? s8.isHigher(af, bf) : s8.isEqual(af, bf);
  const [low, high] = order <= 0 ? [af, bf] : [bf, af];
  const sections = [
    {
      kind: "stats",
      stats: [
        { label: s8.order, value: order < 0 ? "<" : order > 0 ? ">" : "=" },
        { label: s8.changeType, value: releaseLabel(changeType(a, b)), hint: s8.changeTypeHint }
      ]
    },
    {
      kind: "rows",
      title: s8.sorted,
      rows: [
        { label: s8.lower, value: low, mono: true, copy: true },
        { label: s8.higher, value: high, mono: true, copy: true }
      ]
    }
  ];
  if (order === 0 && af !== bf) sections.push({ kind: "note", tone: "info", text: s8.buildIgnored });
  return { summary: { tone: "info", text: summary }, sections };
}
function bumpReadout(versionText, type, preid) {
  const version = parseVersion(versionText);
  const result = formatVersion(increment(version, type, preid));
  const from = formatFull(version);
  const sections = [
    { kind: "stats", stats: [{ label: s8.next, value: result }] },
    {
      kind: "table",
      title: s8.everyBump,
      columns: [s8.releaseTypeColumn, s8.resultColumn],
      rows: RELEASE_TYPES.map((t) => [
        RELEASE_LABELS[t],
        formatVersion(increment(version, t, preid))
      ])
    }
  ];
  if (version.build.length) sections.push({ kind: "note", tone: "info", text: s8.buildDropped });
  return {
    summary: { tone: "ok", text: s8.bumpedTo(from, result, RELEASE_LABELS[type]) },
    sections
  };
}
function rangeReadout(rangeText, versionsText) {
  const range = parseRange(rangeText);
  const lines = versionsText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > MAX_TEST_VERSIONS) throw new ToolError(s8.tooManyVersions(MAX_TEST_VERSIONS));
  const means = formatRange(range).map((alt) => alt === "*" ? s8.anyVersion : alt).join("\n");
  const sections = [];
  const rows = [];
  const matched = [];
  for (const line of lines) {
    let version;
    try {
      version = parseVersion(line);
    } catch (error) {
      if (!(error instanceof ToolError)) throw error;
      rows.push([line, s8.invalid(error.message)]);
      continue;
    }
    const ok = satisfies(version, range);
    if (ok) matched.push(version);
    rows.push([line, ok ? s8.yes : s8.no]);
  }
  matched.sort(compare2);
  const lowest = matched[0];
  const highest = matched[matched.length - 1];
  if (lines.length) {
    sections.push({
      kind: "stats",
      stats: [
        { label: s8.highestMatch, value: highest ? formatFull(highest) : s8.noMatch },
        { label: s8.lowestMatch, value: lowest ? formatFull(lowest) : s8.noMatch }
      ]
    });
  }
  sections.push({ kind: "code", title: s8.normalised, text: means, wrap: true });
  if (lines.length) {
    sections.push({
      kind: "table",
      columns: [s8.versionColumn, s8.satisfiesColumn],
      rows
    });
  } else {
    sections.push({ kind: "note", tone: "info", text: s8.enterVersionsToTest });
  }
  if (lines.some((line) => line.includes("-"))) {
    sections.push({ kind: "note", tone: "info", text: s8.prereleaseRule });
  }
  if (!lines.length) return { sections };
  return {
    summary: {
      tone: matched.length ? "ok" : "warn",
      text: s8.matchesSome(matched.length, lines.length)
    },
    sections
  };
}
function parseReadout(text) {
  const version = parseVersion(text);
  const { stripped } = stripPrefix(text);
  const pre = version.prerelease;
  const rows = [
    { label: s8.normalisedVersion, value: formatFull(version), mono: true, copy: true },
    { label: s8.major, value: String(version.major), mono: true },
    { label: s8.minor, value: String(version.minor), mono: true },
    { label: s8.patch, value: String(version.patch), mono: true },
    { label: s8.prereleaseIds, value: pre.length ? pre.join(".") : s8.emptyPart, mono: true },
    {
      label: s8.buildMetadata,
      value: version.build.length ? version.build.join(".") : s8.emptyPart,
      mono: true
    },
    {
      label: s8.stability,
      value: pre.length ? s8.isPrerelease : version.major === 0 ? s8.initialDevelopment : s8.stable,
      tone: pre.length || version.major === 0 ? "warn" : "ok"
    }
  ];
  const sections = [{ kind: "rows", rows }];
  const ids = [
    ...pre.map((id) => [
      String(id),
      s8.prereleaseIds,
      typeof id === "number" || /^\d+$/.test(id) ? s8.numeric : s8.alphanumeric
    ]),
    ...version.build.map((id) => [
      id,
      s8.buildMetadata,
      /^\d+$/.test(id) ? s8.numeric : s8.alphanumeric
    ])
  ];
  if (ids.length) {
    sections.push({
      kind: "table",
      title: s8.identifiers,
      columns: [s8.identifierColumn, s8.partColumn, s8.kindColumn],
      rows: ids
    });
  }
  if (stripped) sections.push({ kind: "note", tone: "info", text: s8.prefixRemoved });
  return {
    summary: { tone: "ok", text: s8.validVersion(formatFull(version)) },
    sections
  };
}
function calculate6(values) {
  switch (values.mode) {
    case "compare":
      return compareReadout(values.first, values.second);
    case "bump":
      return bumpReadout(values.bumpVersion, values.release, values.preid);
    case "range":
      return rangeReadout(values.range, values.versions);
    case "parse":
      return parseReadout(values.parseVersion);
  }
}

// ../../../eaglekit/src/tools/code/semver-calculator/options.ts
var when = (...modes) => ({
  when: (values) => modes.includes(String(values.mode))
});
var VERSION = { mono: true, maxLength: 256 };
var fields6 = {
  mode: field.segmented(
    s8.task,
    { compare: s8.compare, bump: s8.bump, range: s8.range, parse: s8.parse },
    "compare"
  ),
  first: field.text(s8.firstVersion, "2.4.0-beta.3", { ...VERSION, ...when("compare") }),
  second: field.text(s8.secondVersion, "2.4.0", { ...VERSION, ...when("compare") }),
  bumpVersion: field.text(s8.version, "1.9.4", { ...VERSION, ...when("bump") }),
  release: field.select(
    s8.releaseType,
    {
      major: s8.major,
      minor: s8.minor,
      patch: s8.patch,
      premajor: s8.premajor,
      preminor: s8.preminor,
      prepatch: s8.prepatch,
      prerelease: s8.prerelease
    },
    "minor",
    when("bump")
  ),
  preid: field.text(s8.preid, "", {
    mono: true,
    maxLength: 64,
    placeholder: s8.preidPlaceholder,
    help: s8.preidHelp,
    ...when("bump")
  }),
  range: field.text(s8.rangeLabel, "^2.3.0 || >=3.1 <3.4", {
    mono: true,
    maxLength: 2048,
    help: s8.rangeHelp,
    ...when("range")
  }),
  versions: field.text(s8.versionsToTest, "2.2.9\n2.3.0\n2.9.1\n3.0.0\n3.2.0-rc.1\n3.3.5\n3.4.0", {
    mono: true,
    multiline: true,
    maxLength: 5e4,
    help: s8.versionsHelp,
    ...when("range")
  }),
  parseVersion: field.text(s8.version, "v3.0.0-rc.2+build.20261204", {
    ...VERSION,
    ...when("parse")
  })
};

// ../../../eaglekit/src/tools/code/subnet-calculator/strings.ts
var s9 = defineStrings("code/subnet-calculator", {
  address: "IP address and prefix",
  addressHelp: "Write it as 192.168.1.10/24, or follow the address with a netmask.",
  addressPlaceholder: "192.168.1.10/24",
  network: "Network",
  subnet: "Subnet",
  usableHosts: "Usable hosts",
  totalAddresses: "Total addresses",
  prefixLength: "Prefix length",
  details: "Details",
  binary: "In binary",
  addressRow: "Address",
  networkAddress: "Network address",
  broadcastAddress: "Broadcast address",
  netmask: "Netmask",
  wildcard: "Wildcard mask",
  firstHost: "First usable host",
  lastHost: "Last usable host",
  addressType: "Address type",
  previousNetwork: "Previous network",
  nextNetwork: "Next network",
  none: "None",
  summary: (cidr, hosts) => `${cidr}: ${hosts}`,
  hosts: (count) => pluralize(count, "usable host"),
  singleHost: "A /32 is a single address, used for one host or a route to it.",
  pointToPoint: "A /31 has no network or broadcast address: both addresses are usable on a point-to-point link (RFC 3021).",
  isNetwork: "The address you entered is the network address of this subnet, not a host in it.",
  isBroadcast: "The address you entered is the broadcast address of this subnet, not a host in it.",
  specialBlock: (type, block) => `${type}: part of ${block}.`
});

// ../../../eaglekit/src/tools/code/subnet-calculator/logic.ts
function calculate7(inputs) {
  const { address, prefix } = parseIpv4Cidr(inputs.address);
  const block = ipv4Block(address, prefix);
  const type = classifyIpv4(address);
  const cidr = `${formatIpv4(block.network)}/${prefix}`;
  const previous = block.network - block.size;
  const next2 = block.network + block.size;
  const notes = [];
  if (prefix === 32) notes.push({ kind: "note", tone: "info", text: s9.singleHost });
  if (prefix === 31) notes.push({ kind: "note", tone: "info", text: s9.pointToPoint });
  if (prefix < 31 && address === block.network) {
    notes.push({ kind: "note", tone: "warn", text: s9.isNetwork });
  }
  if (prefix < 31 && address === block.broadcast) {
    notes.push({ kind: "note", tone: "warn", text: s9.isBroadcast });
  }
  if (type.block) {
    notes.push({
      kind: "note",
      tone: "info",
      text: s9.specialBlock(ipv4KindLabel(type.kind), type.block)
    });
  }
  return {
    summary: { tone: "ok", text: s9.summary(cidr, s9.hosts(block.usable)) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s9.usableHosts, value: formatNumber(block.usable, 0) },
          { label: s9.totalAddresses, value: formatNumber(block.size, 0) },
          { label: s9.prefixLength, value: `/${prefix}` }
        ]
      },
      {
        kind: "rows",
        title: s9.details,
        rows: [
          { label: s9.addressRow, value: formatIpv4(address), mono: true },
          { label: s9.networkAddress, value: cidr, mono: true, copy: true },
          { label: s9.broadcastAddress, value: formatIpv4(block.broadcast), mono: true, copy: true },
          { label: s9.netmask, value: formatIpv4(block.mask), mono: true, copy: true },
          { label: s9.wildcard, value: formatIpv4(block.wildcard), mono: true, copy: true },
          { label: s9.firstHost, value: formatIpv4(block.firstHost), mono: true, copy: true },
          { label: s9.lastHost, value: formatIpv4(block.lastHost), mono: true, copy: true },
          { label: s9.addressType, value: ipv4KindLabel(type.kind) },
          {
            label: s9.previousNetwork,
            value: previous >= 0 ? `${formatIpv4(previous)}/${prefix}` : s9.none,
            mono: previous >= 0
          },
          {
            label: s9.nextNetwork,
            value: next2 < IPV4_SPACE ? `${formatIpv4(next2)}/${prefix}` : s9.none,
            mono: next2 < IPV4_SPACE
          }
        ]
      },
      ...notes,
      {
        kind: "rows",
        title: s9.binary,
        rows: [
          { label: s9.addressRow, value: formatIpv4Binary(address), mono: true },
          { label: s9.netmask, value: formatIpv4Binary(block.mask), mono: true },
          { label: s9.networkAddress, value: formatIpv4Binary(block.network), mono: true }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/code/subnet-calculator/options.ts
var fields7 = {
  address: field.text(s9.address, "192.168.10.37/24", {
    placeholder: s9.addressPlaceholder,
    help: s9.addressHelp,
    mono: true,
    maxLength: 64
  })
};

// ../../../eaglekit/src/tools/code/subnet-splitter/strings.ts
var s10 = defineStrings("code/subnet-splitter", {
  network: "Network to split",
  networkPlaceholder: "10.20.0.0/16",
  networkHelp: "An address with a prefix length, or followed by a netmask.",
  splitBy: "Split into",
  byCount: "A number of subnets",
  byPrefix: "Subnets of a prefix",
  count: "How many subnets",
  countHelp: "Equal subnets come in powers of two, so the size is chosen to fit at least this many.",
  newPrefix: "New prefix length",
  newPrefixHelp: "Longer than the network\u2019s own prefix: /24 inside a /16 makes 256 subnets.",
  formTitle: "Network",
  resultTitle: "Subnets",
  subnets: "Subnets",
  eachPrefix: "Each subnet",
  addressesEach: "Addresses each",
  hostsEach: "Usable hosts each",
  listTitle: "One per line",
  tableTitle: "Subnets in order",
  number: "#",
  subnet: "Subnet",
  hostRange: "Usable hosts",
  broadcast: "Broadcast",
  range: (first, last) => `${first} \u2013 ${last}`,
  none: "None",
  summary: (count, network, prefix) => `${pluralize(count, "subnet")} of /${prefix} in ${network}`,
  countTooSmall: "Ask for at least one subnet.",
  countNotWhole: "The number of subnets must be a whole number.",
  countTooLarge: (count, network, most) => `${network} cannot hold ${count} subnets: it has room for at most ${most}, one per address.`,
  prefixNotWhole: "The new prefix length must be a whole number from 0 to 32.",
  prefixTooShort: (prefix, network) => `A /${prefix} is larger than ${network}. Choose a longer prefix to split it.`,
  hostBitsSet: (typed, network) => `${typed} has host bits set, so the split starts from its network, ${network}.`,
  unusedSpace: (count, first) => count === 1 ? `Equal subnets come in powers of two. One more of the same size is left unallocated, at ${first}.` : `Equal subnets come in powers of two. ${pluralize(count, "more subnet")} of the same size are left unallocated, starting at ${first}.`,
  truncated: (shown, total) => `Showing the first ${shown} of ${total} subnets. The rest continue in the same steps.`
});

// ../../../eaglekit/src/tools/code/subnet-splitter/logic.ts
var LIST_LIMIT = 1024;
function chooseNewPrefix(inputs, prefix, network) {
  if (inputs.by === "prefix") {
    const next2 = inputs.newPrefix;
    if (!Number.isInteger(next2) || next2 < 0 || next2 > 32) throw new ToolError(s10.prefixNotWhole);
    if (next2 < prefix) throw new ToolError(s10.prefixTooShort(next2, network));
    return next2;
  }
  const count = inputs.count;
  if (!Number.isFinite(count)) throw new ToolError(s10.countNotWhole);
  if (count < 1) throw new ToolError(s10.countTooSmall);
  if (!Number.isInteger(count)) throw new ToolError(s10.countNotWhole);
  const most = blockSize(prefix);
  if (count > most) {
    throw new ToolError(s10.countTooLarge(formatNumber(count, 0), network, formatNumber(most, 0)));
  }
  let bits = 0;
  while (2 ** bits < count) bits += 1;
  return prefix + bits;
}
function splitNetwork(inputs) {
  const { address, prefix } = parseIpv4Cidr(inputs.network);
  const base = networkOf(address, prefix);
  const network = `${formatIpv4(base)}/${prefix}`;
  const newPrefix = chooseNewPrefix(inputs, prefix, network);
  const { available, networks } = splitIpv4(base, prefix, newPrefix, LIST_LIMIT);
  const count = inputs.by === "count" ? inputs.count : available;
  const unused = available - count;
  return {
    network,
    normalised: base !== address,
    newPrefix,
    count,
    unused,
    firstUnused: unused > 0 ? formatIpv4(base + count * blockSize(newPrefix)) : null,
    subnets: networks.slice(0, count).map((start) => {
      const block = ipv4Block(start, newPrefix);
      return {
        cidr: `${formatIpv4(start)}/${newPrefix}`,
        first: formatIpv4(block.firstHost),
        last: formatIpv4(block.lastHost),
        broadcast: newPrefix >= 31 ? "" : formatIpv4(block.broadcast),
        usable: block.usable
      };
    })
  };
}
function calculate8(inputs) {
  const split = splitNetwork(inputs);
  const { address } = parseIpv4Cidr(inputs.network);
  const sample = ipv4Block(0, split.newPrefix);
  const notes = [];
  if (split.normalised) {
    notes.push({
      kind: "note",
      tone: "info",
      text: s10.hostBitsSet(formatIpv4(address), split.network)
    });
  }
  if (split.unused > 0 && split.firstUnused) {
    notes.push({
      kind: "note",
      tone: "info",
      text: s10.unusedSpace(split.unused, split.firstUnused)
    });
  }
  if (split.subnets.length < split.count) {
    notes.push({
      kind: "note",
      tone: "warn",
      text: s10.truncated(formatNumber(split.subnets.length, 0), formatNumber(split.count, 0))
    });
  }
  return {
    summary: { tone: "ok", text: s10.summary(split.count, split.network, split.newPrefix) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s10.subnets, value: formatNumber(split.count, 0) },
          { label: s10.eachPrefix, value: `/${split.newPrefix}` },
          { label: s10.addressesEach, value: formatNumber(sample.size, 0) },
          { label: s10.hostsEach, value: formatNumber(sample.usable, 0) }
        ]
      },
      ...notes,
      {
        kind: "table",
        title: s10.tableTitle,
        columns: [s10.number, s10.subnet, s10.hostRange, s10.broadcast],
        rows: split.subnets.map((subnet, index) => [
          String(index + 1),
          subnet.cidr,
          s10.range(subnet.first, subnet.last),
          subnet.broadcast || s10.none
        ]),
        numeric: [0]
      },
      {
        kind: "code",
        title: s10.listTitle,
        text: split.subnets.map((subnet) => subnet.cidr).join("\n")
      }
    ]
  };
}

// ../../../eaglekit/src/tools/code/subnet-splitter/options.ts
var fields8 = {
  network: field.text(s10.network, "10.20.0.0/16", {
    placeholder: s10.networkPlaceholder,
    help: s10.networkHelp,
    mono: true,
    maxLength: 64
  }),
  by: field.segmented(s10.splitBy, { count: s10.byCount, prefix: s10.byPrefix }, "count"),
  count: field.number(s10.count, 4, {
    min: 1,
    max: 2 ** 32,
    step: 1,
    help: s10.countHelp,
    when: (values) => values.by === "count"
  }),
  newPrefix: field.number(s10.newPrefix, 24, {
    min: 0,
    max: 32,
    step: 1,
    help: s10.newPrefixHelp,
    when: (values) => values.by === "prefix"
  })
};

// ../../.jellykit-build/entry-code.mjs
var REG = {};
REG["css-specificity-calculator"] = { run: (input) => calculate(input), fields };
REG["fetch-code-generator"] = { run: (input) => calculate2(input), fields: fields2 };
REG["ip-address-converter"] = { run: (input) => calculate3(input), fields: fields3 };
REG["ip-range-to-cidr"] = { run: (input) => calculate4(input), fields: fields4 };
REG["ipv6-calculator"] = { run: (input) => calculate5(input), fields: fields5 };
REG["semver-calculator"] = { run: (input) => calculate6(input), fields: fields6 };
REG["subnet-calculator"] = { run: (input) => calculate7(input), fields: fields7 };
REG["subnet-splitter"] = { run: (input) => calculate8(input), fields: fields8 };
var TOOLS = REG;
var SLUGS = ["css-specificity-calculator", "fetch-code-generator", "ip-address-converter", "ip-range-to-cidr", "ipv6-calculator", "semver-calculator", "subnet-calculator", "subnet-splitter"];
export {
  SLUGS,
  TOOLS
};
