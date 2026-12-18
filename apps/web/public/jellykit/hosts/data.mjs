var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/error.js
function getLineColFromPtr(string, ptr) {
  let lines = string.slice(0, ptr).split(/\r?\n/);
  return [lines.length, lines.pop().length + 1];
}
function makeCodeBlock(string, line, column) {
  let lines = string.split(/\r?\n/);
  let codeblock = "";
  let numberLen = (Math.log10(line + 1) | 0) + 1;
  for (let i = line - 1; i <= line + 1; i++) {
    let l = lines[i - 1];
    if (!l)
      continue;
    codeblock += i.toString().padEnd(numberLen, " ");
    codeblock += ":  ";
    codeblock += l;
    codeblock += "\n";
    if (i === line) {
      codeblock += " ".repeat(numberLen + column + 2);
      codeblock += "^\n";
    }
  }
  return codeblock;
}
var TomlError;
var init_error = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/error.js"() {
    TomlError = class _TomlError extends Error {
      line;
      column;
      codeblock;
      constructor(message, options) {
        const [line, column] = getLineColFromPtr(options.toml, options.ptr);
        const codeblock = makeCodeBlock(options.toml, line, column);
        super(`Invalid TOML document: ${message}

${codeblock}`, options);
        this.line = line;
        this.column = column;
        this.codeblock = codeblock;
      }
      /** @internal */
      static x(message, ctx, ptr) {
        throw new _TomlError(message, { toml: ctx.s, ptr: ptr ?? ctx.p });
      }
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/primitive.js
function parseString(ctx) {
  let startPtr = ctx.p;
  let c = ctx.s.charCodeAt(ctx.p++);
  let first = c;
  let isLiteral = c === 39;
  let isMultiline = c === ctx.s.charCodeAt(ctx.p) && c === ctx.s.charCodeAt(ctx.p + 1);
  if (isMultiline) {
    if ((c = ctx.s.charCodeAt(ctx.p += 2)) === 10)
      ctx.p++;
    else if (c === 13 && ctx.s.charCodeAt(ctx.p + 1) === 10)
      ctx.p += 2;
  }
  let parsed = "";
  let sliceStart = ctx.p;
  let state = 0;
  for (; ctx.p < ctx.s.length; ctx.p++) {
    c = ctx.s.charCodeAt(ctx.p);
    if (isMultiline && (c === 10 || c === 13 && ctx.s.charCodeAt(ctx.p + 1) === 10)) {
      state = state && 3;
    } else if (c < 32 && c !== 9 || c === 127) {
      TomlError.x("control characters are not allowed in strings", ctx);
    } else if ((!state || state === 3) && c === first && (!isMultiline || ctx.s.charCodeAt(ctx.p + 1) === first && ctx.s.charCodeAt(ctx.p + 2) === first)) {
      if (isMultiline) {
        if (ctx.s.charCodeAt(ctx.p + 3) === first)
          ctx.p++;
        if (ctx.s.charCodeAt(ctx.p + 3) === first)
          ctx.p++;
      }
      if (!state) {
        let s14 = ctx.s.slice(sliceStart, ctx.p);
        parsed = parsed ? parsed + s14 : s14;
      }
      ctx.p += isMultiline ? 3 : 1;
      return parsed;
    } else if (!state) {
      if (!isLiteral && c === 92) {
        parsed += ctx.s.slice(sliceStart, sliceStart = ctx.p);
        state = 1;
      }
    } else if (state === 1) {
      if (c === 120 || c === 117 || c === 85) {
        let errPtr = ctx.p++ - 1;
        let value = 0;
        let len = c === 120 ? 2 : c === 117 ? 4 : 8;
        for (let j = 0; j < len; j++, ctx.p++) {
          let hex = ctx.s.charCodeAt(ctx.p);
          let digit = (
            /* 0-9 */
            hex >= 48 && hex <= 57 ? hex - 48 : (
              /* A-F */
              hex >= 65 && hex <= 70 ? hex - 65 + 10 : (
                /* a-f */
                hex >= 97 && hex <= 102 ? hex - 97 + 10 : -1
              )
            )
          );
          if (digit < 0)
            TomlError.x("invalid non-hex character in unicode escape", ctx);
          value = value << 4 | digit;
        }
        if (value < 0 || value > 1114111 || value >= 55296 && value <= 57343) {
          TomlError.x("invalid unicode escape", ctx, errPtr);
        }
        parsed += String.fromCodePoint(value);
        sliceStart = ctx.p--;
        state = 0;
      } else if (isMultiline && (c === 32 || c === 9)) {
        state = 2;
      } else {
        if (c === 98)
          parsed += "\b";
        else if (c === 116)
          parsed += "	";
        else if (c === 110)
          parsed += "\n";
        else if (c === 102)
          parsed += "\f";
        else if (c === 114)
          parsed += "\r";
        else if (c === 101)
          parsed += "\x1B";
        else if (c === 34)
          parsed += '"';
        else if (c === 92)
          parsed += "\\";
        else
          TomlError.x("unrecognised escape sequence", ctx);
        sliceStart = ctx.p + 1;
        state = 0;
      }
    } else if (c !== 32 && c !== 9) {
      if (state === 2)
        TomlError.x("invalid escape: only line-ending whitespace may be escaped", ctx, sliceStart);
      state = !isLiteral && c === 92 ? 1 : 0;
      sliceStart = ctx.p;
    }
  }
  TomlError.x("unfinished string", ctx, startPtr);
}
var init_primitive = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/primitive.js"() {
    init_error();
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/date.js
var DATE_TIME_RE, TomlDate;
var init_date = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/date.js"() {
    DATE_TIME_RE = /^(\d{4}-\d{2}-\d{2})?[Tt ]?(?:(\d{2}):\d{2}(?::\d{2}(?:\.\d+)?)?)?(Z|z|[-+]\d{2}:\d{2})?$/i;
    TomlDate = class _TomlDate extends Date {
      #hasDate = false;
      #hasTime = false;
      #offset = null;
      constructor(date, fasttype, unsafeDelim) {
        let hasDate = true;
        let hasTime = true;
        let offset = "Z";
        let c;
        if (typeof date === "string") {
          if (fasttype)
            prep: {
              if (fasttype < 3) {
                if (+date.slice(11, 13) > 23) {
                  date = "";
                  break prep;
                }
                if (fasttype === 2) {
                  offset = null;
                  date += "Z";
                } else if ((c = date.charCodeAt(date.length - 1)) !== 90 && c !== 122) {
                  offset = date.slice(date.length - 6);
                }
                if (unsafeDelim)
                  date = date.slice(0, 10) + "T" + date.slice(11);
              } else if (fasttype === 4) {
                date = +date.slice(0, 2) > 23 ? "" : `0000-01-01T${date}Z`;
              }
              hasDate = fasttype !== 4;
              hasTime = fasttype !== 3;
            }
          else {
            let match = date.match(DATE_TIME_RE);
            if (match) {
              if (!match[1]) {
                hasDate = false;
                date = `0000-01-01T${date}`;
              }
              hasTime = !!match[2];
              hasTime && date[10] === " " && (date = date.replace(" ", "T"));
              if (match[2] && +match[2] > 23) {
                date = "";
              } else {
                offset = match[3] || null;
                if (!offset && hasTime)
                  date += "Z";
              }
            } else {
              date = "";
            }
          }
        }
        super(date);
        if (!isNaN(this.getTime())) {
          this.#hasDate = hasDate;
          this.#hasTime = hasTime;
          this.#offset = offset;
        }
      }
      isDateTime() {
        return this.#hasDate && this.#hasTime;
      }
      isLocal() {
        return !this.#hasDate || !this.#hasTime || !this.#offset;
      }
      isDate() {
        return this.#hasDate && !this.#hasTime;
      }
      isTime() {
        return this.#hasTime && !this.#hasDate;
      }
      isValid() {
        return this.#hasDate || this.#hasTime;
      }
      toISOString() {
        let iso = super.toISOString();
        if (this.isDate())
          return iso.slice(0, 10);
        if (this.isTime())
          return iso.slice(11, 23);
        if (this.#offset === null)
          return iso.slice(0, -1);
        if (this.#offset === "Z" || this.#offset === "z")
          return iso;
        let offset = +this.#offset.slice(1, 3) * 60 + +this.#offset.slice(4, 6);
        offset = this.#offset[0] === "-" ? offset : -offset;
        let offsetDate = new Date(this.getTime() - offset * 6e4);
        return offsetDate.toISOString().slice(0, -1) + this.#offset;
      }
      static wrapAsOffsetDateTime(jsDate, offset = "Z") {
        let date = new _TomlDate(jsDate);
        date.#offset = offset;
        return date;
      }
      static wrapAsLocalDateTime(jsDate) {
        let date = new _TomlDate(jsDate);
        date.#offset = null;
        return date;
      }
      static wrapAsLocalDate(jsDate) {
        let date = new _TomlDate(jsDate);
        date.#hasTime = false;
        date.#offset = null;
        return date;
      }
      static wrapAsLocalTime(jsDate) {
        let date = new _TomlDate(jsDate);
        date.#hasDate = false;
        date.#offset = null;
        return date;
      }
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/extract.js
function isDigit2(char, base = 10) {
  return base === 16 ? char > 47 && char < 58 || char > 64 && char < 71 || char > 96 && char < 103 : char > 47 && char < 48 + base;
}
function isEndOfValue(char, delim) {
  return char === 32 || char === 9 || char === 10 || char === 13 || // Structure end or next value delimiter
  delim && (char === delim || char === 44) || // Comment
  char === 35;
}
function extractValue(ctx, end) {
  let errPtr = ctx.p;
  let c = ctx.s.charCodeAt(ctx.p);
  if (c === 91 || c === 123) {
    ctx.d-- || TomlError.x("document contains excessively nested structures. aborting.", ctx);
    let value = c === 91 ? parseArray(ctx) : parseInlineTable(ctx);
    ctx.d++;
    return value;
  }
  if (c === 34 || c === 39) {
    return parseString(ctx);
  }
  if (c === 116) {
    if (ctx.s.charCodeAt(++ctx.p) !== 114 || ctx.s.charCodeAt(++ctx.p) !== 117 || ctx.s.charCodeAt(++ctx.p) !== 101)
      TomlError.x("invalid value", ctx, errPtr);
    return ctx.p++, true;
  }
  if (c === 102) {
    if (ctx.s.charCodeAt(++ctx.p) !== 97 || ctx.s.charCodeAt(++ctx.p) !== 108 || ctx.s.charCodeAt(++ctx.p) !== 115 || ctx.s.charCodeAt(++ctx.p) !== 101)
      TomlError.x("invalid value", ctx, errPtr);
    return ctx.p++, false;
  }
  if (c === 43 || c === 45) {
    return parseNumber(ctx, ctx.p, ctx.s.charCodeAt(++ctx.p), 44 - c, end);
  }
  if (ctx.s.charCodeAt(ctx.p + 4) === 45 && ctx.s.charCodeAt(ctx.p + 7) === 45) {
    return parseDate(ctx, c, end);
  }
  if (ctx.s.charCodeAt(ctx.p + 2) === 58) {
    return parseTime(ctx, c, end);
  }
  return parseNumber(ctx, ctx.p, c, 0, end);
}
function parseNumber(ctx, startPtr, startChr, sign, endChr) {
  let c = startChr;
  let state = 0;
  let hasUnderscores = false;
  if (c === 105) {
    if (ctx.s.charCodeAt(++ctx.p) !== 110 || ctx.s.charCodeAt(++ctx.p) !== 102)
      TomlError.x("invalid value", ctx, startPtr);
    return ctx.p++, (sign || 1) / 0;
  }
  if (c === 110) {
    if (ctx.s.charCodeAt(++ctx.p) !== 97 || ctx.s.charCodeAt(++ctx.p) !== 110)
      TomlError.x("invalid value", ctx, startPtr);
    return ctx.p++, NaN;
  }
  if (c === 48) {
    if (++ctx.p >= ctx.s.length || isEndOfValue(c = ctx.s.charCodeAt(ctx.p), endChr))
      return ctx.bi === true ? 0n : 0;
    if (!sign) {
      if (c === 120)
        return parseIntegerBaseN(ctx, startPtr, 16, endChr);
      else if (c === 98)
        return parseIntegerBaseN(ctx, startPtr, 2, endChr);
      else if (c === 111)
        return parseIntegerBaseN(ctx, startPtr, 8, endChr);
    }
    if (c === 46)
      state = 2;
    else if (c === 101 || c === 69)
      state = 4;
    else
      TomlError.x("illegal leading zero", ctx, startPtr);
  } else if (!isDigit2(c))
    TomlError.x("invalid value", ctx, startPtr);
  while (++ctx.p < ctx.s.length && (c = ctx.s.charCodeAt(ctx.p), !isEndOfValue(c, endChr))) {
    if (!state)
      state = 1;
    if (c === 95) {
      if (!(state & 1))
        TomlError.x("illegal underscore", ctx);
      state += 11;
      hasUnderscores = true;
    } else if (state === 1 && c === 46)
      state = 2;
    else if ((state === 1 || state === 3) && (c === 101 || c === 69))
      state = 4;
    else if (state === 4 && (c === 43 || c === 45)) {
      state = 6;
    } else if (!isDigit2(c))
      TomlError.x(`illegal character in numeric literal`, ctx);
    else if (state > 9)
      state -= 11;
    else if (!(state & 1))
      state++;
  }
  if (!state) {
    let val = (startChr - 48) * (sign || 1);
    return ctx.bi === true ? BigInt(val) : val;
  }
  if (!(state & 1))
    TomlError.x("unfinished numeric value", ctx, startPtr);
  let str = ctx.s.slice(startPtr, ctx.p);
  if (hasUnderscores)
    str = str.replaceAll("_", "");
  return state > 1 ? parseFloat(str) : parseInteger(ctx, str, 10, startPtr);
}
function parseIntegerBaseN(ctx, startPtr, base, endChr) {
  let c, underscore = 1;
  while (++ctx.p < ctx.s.length && (c = ctx.s.charCodeAt(ctx.p), !isEndOfValue(c, endChr))) {
    if (c === 95) {
      if (underscore & 1)
        TomlError.x("illegal underscore", ctx);
      underscore = 3;
    } else if (!isDigit2(c, base))
      TomlError.x(`illegal character in numeric literal`, ctx);
    else if (underscore & 1)
      underscore--;
  }
  if (underscore & 1)
    TomlError.x("unfinished numeric value", ctx);
  let str = ctx.s.slice(startPtr + 2, ctx.p);
  if (underscore)
    str = str.replaceAll("_", "");
  return parseInteger(ctx, str, base, startPtr);
}
function parseInteger(ctx, str, base, startPtr) {
  if (ctx.bi !== true)
    int: {
      let val = parseInt(str, base);
      if (!Number.isSafeInteger(val)) {
        if (ctx.bi)
          break int;
        TomlError.x("integer value cannot be represented losslessly", ctx, startPtr);
      }
      return val;
    }
  return base === 10 ? BigInt(str) : BigInt((base === 2 ? "0b" : base === 8 ? "0o" : "0x") + str);
}
function parseDate(ctx, c, endChr) {
  let startPtr = ctx.p++, unsafeSeparator;
  if (!isDigit2(c) || !isDigit2(ctx.s.charCodeAt(ctx.p++)) || !isDigit2(ctx.s.charCodeAt(ctx.p++)) || !isDigit2(ctx.s.charCodeAt(ctx.p++))) {
    return parseNumber(ctx, ctx.p = startPtr, c, 0, endChr);
  }
  ctx.p += 5;
  if (!isDigit2(ctx.s.charCodeAt(ctx.p++)))
    TomlError.x("invalid date-time: date part is malformed", ctx, startPtr);
  if (ctx.p >= ctx.s.length || ((c = ctx.s.charCodeAt(ctx.p)) !== 32 || (unsafeSeparator = true, !isDigit2(ctx.s.charCodeAt(ctx.p + 1)))) && c !== 84 && c !== 116) {
    let t2 = ctx.s.slice(startPtr, ctx.p);
    return readDate(ctx, t2, 3, false, startPtr);
  }
  if (ctx.s.charCodeAt(ctx.p += 3) !== 58)
    TomlError.x("invalid date-time: time part is malformed", ctx, startPtr);
  if (ctx.s.charCodeAt(ctx.p += 3) === 58)
    ctx.p += 3;
  if (ctx.s.charCodeAt(ctx.p) === 46)
    while (isDigit2(ctx.s.charCodeAt(++ctx.p)))
      ;
  if (c = ctx.s.charCodeAt(ctx.p)) {
    if (c === 90 || c === 122) {
      let t2 = ctx.s.slice(startPtr, ++ctx.p);
      return readDate(ctx, t2, 1, unsafeSeparator, startPtr, "[+00:00]");
    }
    if (c === 43 || c === 45) {
      let t2 = ctx.s.slice(startPtr, ctx.p += 6);
      return readDate(ctx, t2, 1, unsafeSeparator, startPtr, !ctx.ld && "[" + ctx.s.slice(ctx.p - 6, ctx.p) + "]");
    }
  }
  let t = ctx.s.slice(startPtr, ctx.p);
  return readDate(ctx, t, 2, unsafeSeparator, startPtr);
}
function parseTime(ctx, c, endChr) {
  let start = ctx.p;
  if (!isDigit2(c) || !isDigit2(ctx.s.charCodeAt(++ctx.p))) {
    return parseNumber(ctx, --ctx.p, c, 0, endChr);
  }
  if (ctx.s.charCodeAt(ctx.p += 4) === 58)
    ctx.p += 3;
  if (ctx.s.charCodeAt(ctx.p) === 46)
    while (isDigit2(ctx.s.charCodeAt(++ctx.p)))
      ;
  let t = ctx.s.slice(start, ctx.p);
  return readDate(ctx, t, 4, false, start);
}
function readDate(ctx, str, type, unsafeDelim, errPtr, temporalSuffix) {
  if (ctx.ld) {
    let date = new TomlDate(str, type, unsafeDelim);
    if (!date.isValid())
      TomlError.x("invalid date", ctx, errPtr);
    return date;
  }
  try {
    if (temporalSuffix)
      str += temporalSuffix;
    switch (type) {
      case 1:
        return Temporal.ZonedDateTime.from(str);
      case 2:
        return Temporal.PlainDateTime.from(str);
      case 3:
        return Temporal.PlainDate.from(str);
      case 4:
        return Temporal.PlainTime.from(str);
    }
  } catch (e) {
    TomlError.x(e instanceof Error ? e.message : "" + e, ctx, errPtr);
  }
}
var init_extract = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/extract.js"() {
    init_primitive();
    init_struct();
    init_error();
    init_date();
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/util.js
function skipComment(ctx) {
  for (; ctx.p < ctx.s.length; ctx.p++) {
    let c = ctx.s.charCodeAt(ctx.p);
    if (c === 10)
      break;
    if (c === 13 && ctx.s.charCodeAt(ctx.p + 1) === 10) {
      ctx.p++;
      break;
    }
    if (c < 32 && c !== 9 || c === 127) {
      TomlError.x("control characters are not allowed in comments", ctx);
    }
  }
}
function skipVoid(ctx, banNewLines, banComments) {
  let c;
  while (ctx.p < ctx.s.length) {
    while (ctx.p < ctx.s.length && ((c = ctx.s.charCodeAt(ctx.p)) === 32 || c === 9 || !banNewLines && (c === 10 || c === 13 && ctx.s.charCodeAt(ctx.p + 1) === 10)))
      ctx.p++;
    if (banComments || c !== 35)
      break;
    skipComment(ctx);
  }
}
var init_util = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/util.js"() {
    init_error();
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/struct.js
function parseKey(ctx, end = 61) {
  let startPtr;
  let state = 0;
  let parsed = [];
  let sliceStart;
  let c = ctx.s.charCodeAt(startPtr = ctx.p);
  do {
    if (c === end) {
      if (!state)
        TomlError.x("unexpected end of key", ctx);
      if (state === 1)
        parsed.push(ctx.s.slice(sliceStart, ctx.p));
      return ctx.p++, parsed;
    } else if (c === 46) {
      if (!state)
        TomlError.x("illegal empty bare key", ctx);
      if (state === 1)
        parsed.push(ctx.s.slice(sliceStart, ctx.p));
      state = 0;
    } else if (!state && (c === 34 || c === 39)) {
      if (c === ctx.s.charCodeAt(ctx.p + 1) && c === ctx.s.charCodeAt(ctx.p + 2))
        TomlError.x("illegal quoted key: multiline strings are not allowed", ctx);
      parsed.push(parseString(ctx));
      state = 2;
      ctx.p--;
    } else if (c === 32 || c === 9) {
      if (state === 1) {
        parsed.push(ctx.s.slice(sliceStart, ctx.p));
        state = 2;
      }
    } else if (state === 2 || c < 48 && c !== 45 || c > 57 && c < 65 || c > 90 && c < 97 && c !== 95 || c > 122) {
      TomlError.x("illegal character in key", ctx);
    } else if (!state) {
      state = 1;
      sliceStart = ctx.p;
    }
  } while (c = ctx.s.charCodeAt(++ctx.p));
  TomlError.x("incomplete key-value: cannot find end of key", ctx, startPtr);
}
function parseInlineTable(ctx) {
  let startPtr = ctx.p++;
  let res = /* @__PURE__ */ Object.create(null);
  let seen = /* @__PURE__ */ new Set();
  let c;
  while (ctx.p < ctx.s.length) {
    skipVoid(ctx);
    if ((c = ctx.s.charCodeAt(ctx.p)) === 125) {
      ctx.p++;
      return res;
    }
    let k;
    let t = res;
    let hasOwn = false;
    let errPtr = ctx.p;
    let key = parseKey(ctx);
    for (let i = 0; i < key.length; i++) {
      if (i)
        t = hasOwn ? t[k] : t[k] = /* @__PURE__ */ Object.create(null);
      k = key[i];
      if ((hasOwn = Object.hasOwn(t, k)) && (typeof t[k] !== "object" || seen.has(t[k]))) {
        TomlError.x("trying to redefine an already defined value", ctx, errPtr);
      }
      let unsafe = k === "__proto__";
      if (ctx.uk && (unsafe || k === "constructor")) {
        t = ctx.uk !== 1 && TomlError.x("document contains an unsafe property", ctx, errPtr);
        break;
      }
      if (!hasOwn && unsafe) {
        Object.defineProperty(t, k, { enumerable: true, configurable: true, writable: true });
      }
    }
    if (hasOwn) {
      TomlError.x("trying to redefine an already defined value", ctx, errPtr);
    }
    skipVoid(ctx, true, true);
    let value = extractValue(
      ctx,
      125
      /* } */
    );
    if (t && typeof (t[k] = value) === "object")
      seen.add(value);
    skipVoid(ctx);
    if ((c = ctx.s.charCodeAt(ctx.p++)) === 125) {
      return res;
    }
    if (c !== 44)
      TomlError.x("expected comma or end of structure", ctx, ctx.p - 1);
  }
  TomlError.x("unfinished table", ctx, startPtr);
}
function parseArray(ctx) {
  let startPtr = ctx.p++;
  let res = [];
  let c;
  while (ctx.p < ctx.s.length) {
    skipVoid(ctx);
    if ((c = ctx.s.charCodeAt(ctx.p)) === 93) {
      ctx.p++;
      return res;
    }
    res.push(extractValue(
      ctx,
      93
      /* ] */
    ));
    skipVoid(ctx);
    if ((c = ctx.s.charCodeAt(ctx.p++)) === 93) {
      return res;
    }
    if (c !== 44)
      TomlError.x("expected comma or end of structure", ctx, ctx.p - 1);
  }
  TomlError.x("unfinished array", ctx, startPtr);
}
var init_struct = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/struct.js"() {
    init_primitive();
    init_extract();
    init_util();
    init_error();
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/parse.js
function peekTable(ctx, key, table, meta, type) {
  let t = table;
  let m = meta;
  let k;
  let hasOwn = false;
  let state;
  for (let i = 0; i < key.length; i++) {
    if (i) {
      t = hasOwn ? t[k] : t[k] = /* @__PURE__ */ Object.create(null);
      m = (state = m[k]).c;
      if (type === 0 && (state.t === 1 || state.t === 2)) {
        return null;
      }
      if (state.t === 2) {
        let l = t.length - 1;
        t = t[l];
        m = m[l].c;
      }
    }
    k = key[i];
    if ((hasOwn = Object.hasOwn(t, k)) && m[k]?.t === 0 && m[k]?.d) {
      return null;
    }
    if (!hasOwn) {
      let unsafe = k === "__proto__";
      if (ctx.uk && (unsafe || k === "constructor"))
        return false;
      if (unsafe) {
        Object.defineProperty(t, k, { enumerable: true, configurable: true, writable: true });
        Object.defineProperty(m, k, { enumerable: true, configurable: true, writable: true });
      }
      m[k] = {
        t: i < key.length - 1 && type === 2 ? 3 : type,
        d: false,
        i: 0,
        c: /* @__PURE__ */ Object.create(null)
      };
    }
  }
  state = m[k];
  if (state.t !== type && !(type === 1 && state.t === 3)) {
    return null;
  }
  if (type === 2) {
    if (!state.d) {
      state.d = true;
      t[k] = [];
    }
    t[k].push(t = /* @__PURE__ */ Object.create(null));
    state.c[state.i++] = state = { t: 1, d: false, i: 0, c: /* @__PURE__ */ Object.create(null) };
  }
  if (state.d) {
    return null;
  }
  state.d = true;
  if (type === 1) {
    t = hasOwn ? t[k] : t[k] = /* @__PURE__ */ Object.create(null);
  } else if (type === 0 && hasOwn) {
    return null;
  }
  return [k, t, state.c];
}
function validateTablePeek(ctx, peek, ptr) {
  if (peek === null || ctx.uk === 2)
    TomlError.x(peek === null ? "trying to redefine an already defined table or value" : "document contains an unsafe property", ctx, ptr);
}
function parse2(toml, options = {}) {
  let ctx = {
    s: toml,
    p: 0,
    d: options.maxDepth ?? 1e3,
    bi: options.integersAsBigInt ?? false,
    ld: options.useLegacyDate ?? true,
    uk: options.unsafeKeyBehaviour === "throw" ? 2 : options.unsafeKeyBehaviour === "drop" ? 1 : 0
  };
  let res = /* @__PURE__ */ Object.create(null);
  let meta = /* @__PURE__ */ Object.create(null);
  let tmp;
  let skipping = false;
  let tbl = res;
  let m = meta;
  if (toml.charCodeAt(0) === 65279)
    ctx.p++;
  skipVoid(ctx);
  while (ctx.p < toml.length) {
    if (toml.charCodeAt(ctx.p) === 91) {
      let isTableArray = toml.charCodeAt(++ctx.p) === 91;
      tmp = ctx.p += +isTableArray;
      skipping = false;
      let k = parseKey(
        ctx,
        93
        /* ] */
      );
      if (isTableArray) {
        if (toml.charCodeAt(ctx.p) !== 93) {
          TomlError.x("expected end of table array declaration", ctx);
        }
        ctx.p++;
      }
      let p = peekTable(
        ctx,
        k,
        res,
        meta,
        isTableArray ? 2 : 1
        /* Type.EXPLICIT */
      );
      if (!p) {
        validateTablePeek(ctx, p, tmp);
        skipping = true;
      } else {
        m = p[2];
        tbl = p[1];
      }
    } else {
      tmp = ctx.p;
      let k = parseKey(ctx);
      let p = peekTable(
        ctx,
        k,
        tbl,
        m,
        0
        /* Type.DOTTED */
      );
      if (!p && !skipping)
        validateTablePeek(ctx, p, tmp);
      skipVoid(ctx, true, true);
      let v = extractValue(ctx, void 0);
      if (p && !skipping)
        p[1][p[0]] = v;
    }
    skipVoid(ctx, true);
    if (ctx.p < toml.length && (tmp = toml.charCodeAt(ctx.p)) !== 10 && (tmp !== 13 || toml.charCodeAt(ctx.p + 1) !== 10)) {
      TomlError.x("each key-value declaration must be followed by an end-of-line", ctx);
    }
    skipVoid(ctx);
  }
  return res;
}
var init_parse = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/parse.js"() {
    init_struct();
    init_extract();
    init_util();
    init_error();
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/stringify.js
function extendedTypeOf(obj) {
  let type = typeof obj;
  if (type === "object") {
    if (Array.isArray(obj))
      return "array";
    if (typeof obj.getUTCDate === "function" && obj instanceof Date)
      return "date";
    if (globalThis.Temporal) {
      if (obj.until) {
        if (obj instanceof Temporal.ZonedDateTime)
          return "temporal/tz+uc";
        if (obj instanceof Temporal.PlainDateTime || obj instanceof Temporal.PlainDate)
          return "temporal/uc";
        if (obj instanceof Temporal.PlainTime || obj instanceof Temporal.Instant)
          return "temporal";
        if (obj instanceof Temporal.PlainYearMonth)
          return "temporal/x";
      } else if (obj.toPlainDate && obj instanceof Temporal.PlainMonthDay || obj.negated && obj instanceof Temporal.Duration) {
        return "temporal/x";
      }
    }
  }
  return type;
}
function isArrayOfTables(obj) {
  for (let i = 0; i < obj.length; i++) {
    if (extendedTypeOf(obj[i]) !== "object")
      return false;
  }
  return obj.length != 0;
}
function formatWellFormedStringUnchecked(s14) {
  return JSON.stringify(s14).replaceAll("\x7F", "\\u007f");
}
function formatString(s14) {
  return formatWellFormedStringUnchecked(HAS_WELLFORMED ? s14.toWellFormed() : s14);
}
function formatKey(s14) {
  if (BARE_KEY.test(s14))
    return s14;
  if (HAS_WELLFORMED && !s14.isWellFormed())
    throw new RangeError("key contains illegal lone surrogates");
  return formatWellFormedStringUnchecked(s14);
}
function stringifyValue(val, type, depth, numberAsFloat, strictTemporal) {
  if (depth === 0) {
    throw new Error("Could not stringify the object: maximum object depth exceeded");
  }
  switch (type) {
    // @ts-expect-error -- intentional fallthrough case
    case "number":
      if (isNaN(val))
        return "nan";
      if (val === Infinity)
        return "inf";
      if (val === -Infinity)
        return "-inf";
      if (Number.isInteger(val) && (numberAsFloat || !Number.isSafeInteger(val)))
        return val.toFixed(1);
    case "bigint":
    case "boolean":
    case "temporal":
      return val.toString();
    case "string":
      return formatString(val);
    case "date":
      if (isNaN(val.getTime()))
        throw new TypeError("cannot serialize invalid date");
      return val.toISOString();
    case "object":
      return stringifyInlineTable(val, depth, numberAsFloat, strictTemporal);
    case "array":
      return stringifyArray(val, depth, numberAsFloat, strictTemporal);
    // @ts-expect-error -- intentional fallthrough case
    case "temporal/tz+uc":
      if (strictTemporal) {
        let tz = val.timeZoneId;
        let tzc = tz.charCodeAt(0);
        if (
          // Classic offset
          tzc !== 43 && tzc !== 45 && // Fast pre-check pass; see below for the actually accepted values
          (tzc !== 85 && tzc !== 71 && tzc !== 90 && tzc !== 69 || // UTC and its aliases; Temporal implementations don't all canonicalise unfortunately
          tz !== "UTC" && tz !== "UCT" && tz !== "Universal" && tz !== "Zulu" && // GMT is a TZ but it's for all intents and purposes equivalent to UTC. Safe to downgrade.
          !tz.startsWith("GMT") && tz !== "Greenwich" && // Etc/* are all safe to downgrade to offset (either UTC, GMT, or offset)
          !tz.startsWith("Etc/"))
        ) {
          throw new TypeError("Temporal objects with an IANA timezone are not allowed in Temporal strict mode");
        }
      }
    case "temporal/uc":
      if (strictTemporal && val.calendarId !== "iso8601")
        throw new TypeError("Temporal objects with a non-default calendar are not allowed in Temporal strict mode");
      return val.toString({
        calendarName: "never",
        timeZoneName: "never"
      });
    case "temporal/x":
      throw new TypeError("Unsupported " + val[Symbol.toStringTag]);
  }
}
function stringifyInlineTable(obj, depth, numberAsFloat, strictTemporal) {
  let keys = Object.keys(obj);
  if (keys.length === 0)
    return "{}";
  let res = "{ ";
  for (let i = 0; i < keys.length; i++) {
    let k = keys[i];
    if (i)
      res += ", ";
    res += formatKey(k) + " = " + stringifyValue(obj[k], extendedTypeOf(obj[k]), depth - 1, numberAsFloat, strictTemporal);
  }
  return res + " }";
}
function stringifyArray(array, depth, numberAsFloat, strictTemporal) {
  if (array.length === 0)
    return "[]";
  let res = "[ ";
  for (let i = 0; i < array.length; i++) {
    if (i)
      res += ", ";
    if (array[i] === null || array[i] === void 0) {
      throw new TypeError("arrays cannot contain null or undefined values");
    }
    res += stringifyValue(array[i], extendedTypeOf(array[i]), depth - 1, numberAsFloat, strictTemporal);
  }
  return res + " ]";
}
function stringifyArrayTable(array, key, depth, numberAsFloat, strictTemporal) {
  if (depth === 0) {
    throw new Error("Could not stringify the object: maximum object depth exceeded");
  }
  let res = "";
  for (let i = 0; i < array.length; i++) {
    res += `${res && "\n"}[[${key}]]
`;
    res += stringifyTable(0, array[i], key, depth, numberAsFloat, strictTemporal);
  }
  return res;
}
function stringifyTable(tableKey, obj, prefix, depth, numberAsFloat, strictTemporal) {
  if (depth === 0) {
    throw new Error("Could not stringify the object: maximum object depth exceeded");
  }
  let preamble = "";
  let tables = "";
  let keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    let k = keys[i];
    if (obj[k] !== null && obj[k] !== void 0) {
      let type = extendedTypeOf(obj[k]);
      if (type === "symbol" || type === "function") {
        throw new TypeError(`cannot serialize values of type '${type}'`);
      }
      let key = formatKey(k);
      if (type === "array" && isArrayOfTables(obj[k])) {
        tables += (tables && "\n") + stringifyArrayTable(obj[k], prefix ? `${prefix}.${key}` : key, depth - 1, numberAsFloat, strictTemporal);
      } else if (type === "object") {
        let tblKey = prefix ? `${prefix}.${key}` : key;
        tables += (tables && "\n") + stringifyTable(tblKey, obj[k], tblKey, depth - 1, numberAsFloat, strictTemporal);
      } else {
        preamble += key;
        preamble += " = ";
        preamble += stringifyValue(obj[k], type, depth, numberAsFloat, strictTemporal);
        preamble += "\n";
      }
    }
  }
  if (tableKey && (preamble || !tables))
    preamble = preamble ? `[${tableKey}]
${preamble}` : `[${tableKey}]`;
  return preamble && tables ? `${preamble}
${tables}` : preamble || tables;
}
function stringify(obj, { maxDepth = 1e3, numbersAsFloat = false, strictTemporal = false } = {}) {
  if (extendedTypeOf(obj) !== "object") {
    throw new TypeError("stringify can only be called with an object");
  }
  let str = stringifyTable(0, obj, "", maxDepth, numbersAsFloat, strictTemporal);
  if (str[str.length - 1] !== "\n")
    return str + "\n";
  return str;
}
var BARE_KEY, HAS_WELLFORMED;
var init_stringify = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/stringify.js"() {
    BARE_KEY = /^[a-z0-9-_]+$/i;
    HAS_WELLFORMED = !!"".isWellFormed;
  }
});

// ../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/index.js
var dist_exports = {};
__export(dist_exports, {
  TomlDate: () => TomlDate,
  TomlError: () => TomlError,
  default: () => dist_default,
  parse: () => parse2,
  stringify: () => stringify
});
var dist_default;
var init_dist = __esm({
  "../../../eaglekit/node_modules/.pnpm/smol-toml@1.9.1/node_modules/smol-toml/dist/index.js"() {
    init_parse();
    init_stringify();
    init_date();
    init_error();
    dist_default = { parse: parse2, stringify, TomlDate, TomlError };
  }
});

// ../../../eaglekit/node_modules/.pnpm/js-yaml@5.5.0/node_modules/js-yaml/dist/js-yaml.mjs
var js_yaml_exports = {};
__export(js_yaml_exports, {
  CHOMPING_CLIP: () => CHOMPING_CLIP,
  CHOMPING_KEEP: () => CHOMPING_KEEP,
  CHOMPING_MODE: () => CHOMPING_MODE,
  CHOMPING_STRIP: () => CHOMPING_STRIP,
  COLLECTION_STYLE: () => COLLECTION_STYLE,
  COLLECTION_STYLE_BLOCK: () => COLLECTION_STYLE_BLOCK,
  COLLECTION_STYLE_FLOW: () => COLLECTION_STYLE_FLOW,
  CORE_SCHEMA: () => CORE_SCHEMA,
  DEFAULT_SCALAR_STYLE_RULES: () => DEFAULT_SCALAR_STYLE_RULES,
  DUMP_SCHEMA: () => DUMP_SCHEMA,
  EVENT_ALIAS: () => EVENT_ALIAS,
  EVENT_DOCUMENT: () => EVENT_DOCUMENT,
  EVENT_ID: () => EVENT_ID,
  EVENT_MAPPING: () => EVENT_MAPPING,
  EVENT_POP: () => EVENT_POP,
  EVENT_SCALAR: () => EVENT_SCALAR,
  EVENT_SEQUENCE: () => EVENT_SEQUENCE,
  FAILSAFE_SCHEMA: () => FAILSAFE_SCHEMA,
  JSON_SCHEMA: () => JSON_SCHEMA,
  NOT_RESOLVED: () => NOT_RESOLVED,
  SCALAR_STYLE: () => SCALAR_STYLE,
  SCALAR_STYLE_DOUBLE_QUOTED: () => SCALAR_STYLE_DOUBLE_QUOTED,
  SCALAR_STYLE_FOLDED_BLOCK: () => SCALAR_STYLE_FOLDED_BLOCK,
  SCALAR_STYLE_LITERAL_BLOCK: () => SCALAR_STYLE_LITERAL_BLOCK,
  SCALAR_STYLE_PLAIN: () => SCALAR_STYLE_PLAIN,
  SCALAR_STYLE_SINGLE_QUOTED: () => SCALAR_STYLE_SINGLE_QUOTED,
  Schema: () => Schema,
  VISIT_BREAK: () => VISIT_BREAK,
  VISIT_SKIP: () => VISIT_SKIP,
  YAML11_SCHEMA: () => YAML11_SCHEMA,
  YAMLException: () => YAMLException,
  binaryTag: () => binaryTag,
  boolCoreTag: () => boolCoreTag,
  boolJsonTag: () => boolJsonTag,
  boolYaml11Tag: () => boolYaml11Tag,
  constructFromEvents: () => constructFromEvents,
  defineMappingTag: () => defineMappingTag,
  defineScalarTag: () => defineScalarTag,
  defineSequenceTag: () => defineSequenceTag,
  dump: () => dump,
  eventsToAst: () => eventsToAst,
  floatCoreTag: () => floatCoreTag,
  floatJsonTag: () => floatJsonTag,
  floatYaml11Tag: () => floatYaml11Tag,
  getScalarValue: () => getScalarValue,
  intCoreTag: () => intCoreTag,
  intJsonTag: () => intJsonTag,
  intYaml11Tag: () => intYaml11Tag,
  jsToAst: () => jsToAst,
  legacyMapTag: () => legacyMapTag,
  load: () => load,
  loadAll: () => loadAll,
  mapTag: () => mapTag,
  mergeTag: () => mergeTag,
  nullCoreTag: () => nullCoreTag,
  nullJsonTag: () => nullJsonTag,
  nullYaml11Tag: () => nullYaml11Tag,
  omapTag: () => omapTag,
  pairsTag: () => pairsTag,
  parseEvents: () => parseEvents,
  present: () => present,
  realMapTag: () => realMapTag,
  seqTag: () => seqTag,
  setTag: () => setTag,
  strTag: () => strTag,
  timestampTag: () => timestampTag,
  visit: () => visit
});
function defineScalarTag(tagName, options) {
  return {
    tagName,
    nodeKind: "scalar",
    implicit: options.implicit ?? false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    implicitFirstChars: options.implicitFirstChars ?? null,
    resolve: options.resolve,
    identify: options.identify,
    represent: options.represent ?? ((data) => String(data)),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function defineSequenceTag(tagName, options) {
  const carrierIsResult = options.finalize === void 0;
  return {
    tagName,
    nodeKind: "sequence",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addItem: options.addItem,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function defineMappingTag(tagName, options) {
  const carrierIsResult = options.finalize === void 0;
  return {
    tagName,
    nodeKind: "mapping",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addPair: options.addPair,
    has: options.has,
    keys: options.keys,
    get: options.get,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function parseYamlInteger$2(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o")) return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$2(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN$1.test(source)) return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN$1.test(source)) return NOT_RESOLVED;
  const result = parseYamlInteger$2(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
function parseYamlInteger$1(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o")) return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  const result = parseYamlInteger$1(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
function parseYamlInteger(source) {
  let value = source.replace(/_/g, "");
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  if (value.includes(":")) {
    let result = 0;
    for (const part of value.split(":")) result = result * 60 + Number(part);
    return sign * result;
  }
  if (value !== "0" && value[0] === "0") return sign * parseInt(value, 8);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger(source) {
  if (!YAML_INTEGER_PATTERN.test(source)) return NOT_RESOLVED;
  const result = parseYamlInteger(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
function resolveYamlFloat$2(source) {
  if (!YAML_FLOAT_PATTERN$1.test(source)) return NOT_RESOLVED;
  let value = source.toLowerCase();
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0])) value = value.slice(1);
  if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan") return NaN;
  const result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN$1.test(source)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat$2(object) {
  if (isNaN(object)) return ".nan";
  if (object === Number.POSITIVE_INFINITY) return ".inf";
  if (object === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object, -0)) return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
function resolveYamlFloat$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_FLOAT_EXPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
    let value = source.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".includes(value[0])) value = value.slice(1);
    if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    if (value === ".nan") return NaN;
    const result2 = sign * parseFloat(value);
    return Number.isFinite(result2) ? result2 : NOT_RESOLVED;
  }
  if (!YAML_FLOAT_IMPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  const result = Number(source);
  if (Number.isFinite(result)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat$1(object) {
  if (isNaN(object)) return ".nan";
  if (object === Number.POSITIVE_INFINITY) return ".inf";
  if (object === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object, -0)) return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
function resolveYamlFloat(source) {
  if (!YAML_FLOAT_PATTERN.test(source)) return NOT_RESOLVED;
  let value = source.toLowerCase().replace(/_/g, "");
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0])) value = value.slice(1);
  if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan") return NaN;
  let result = 0;
  if (value.includes(":")) {
    for (const part of value.split(":")) result = result * 60 + Number(part);
    result *= sign;
  } else result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN.test(source)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat(object) {
  if (isNaN(object)) return ".nan";
  if (object === Number.POSITIVE_INFINITY) return ".inf";
  if (object === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object, -0)) return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
function resolveYamlBinary(source) {
  const input = source.replace(/\s/g, "");
  if (input.length % 4 !== 0 || !BASE64_PATTERN.test(input)) return NOT_RESOLVED;
  const binary = atob(input);
  const result = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) result[index] = binary.charCodeAt(index);
  return result;
}
function representYamlBinary(object) {
  let binary = "";
  for (let index = 0; index < object.length; index++) binary += String.fromCharCode(object[index]);
  return btoa(binary);
}
function makeUtcDate(year, month, day, hour = 0, minute = 0, second = 0, fraction = 0) {
  const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
  date.setUTCFullYear(year, month, day);
  return date;
}
function resolveYamlTimestamp(source) {
  let match = YAML_DATE_REGEXP.exec(source);
  if (match === null) match = YAML_TIMESTAMP_REGEXP.exec(source);
  if (match === null) return NOT_RESOLVED;
  const year = +match[1];
  const month = +match[2] - 1;
  const day = +match[3];
  if (!match[4]) {
    const date2 = makeUtcDate(year, month, day);
    if (date2.getUTCFullYear() !== year || date2.getUTCMonth() !== month || date2.getUTCDate() !== day) return NOT_RESOLVED;
    return date2;
  }
  const hour = +match[4];
  const minute = +match[5];
  const second = +match[6];
  let fraction = 0;
  if (hour > 23 || minute > 59 || second > 59) return NOT_RESOLVED;
  if (match[7]) {
    let value = match[7].slice(0, 3);
    while (value.length < 3) value += "0";
    fraction = +value;
  }
  const date = makeUtcDate(year, month, day, hour, minute, second, fraction);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return NOT_RESOLVED;
  if (match[9]) {
    const offsetHour = +match[10];
    const offsetMinute = +(match[11] || 0);
    if (offsetHour > 23 || offsetMinute > 59) return NOT_RESOLVED;
    const offset = (offsetHour * 60 + offsetMinute) * 6e4;
    date.setTime(date.getTime() - (match[9] === "-" ? -offset : offset));
  }
  return date;
}
function isPlainObject(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) return false;
  const prototype = Object.getPrototypeOf(data);
  return prototype === null || prototype === Object.prototype;
}
function pick(object, keys) {
  const result = {};
  for (const key of keys) if (object[key] !== void 0) result[key] = object[key];
  return result;
}
function createTagDefinitionMap() {
  return {
    scalar: /* @__PURE__ */ Object.create(null),
    sequence: /* @__PURE__ */ Object.create(null),
    mapping: /* @__PURE__ */ Object.create(null)
  };
}
function createTagDefinitionListMap() {
  return {
    scalar: [],
    sequence: [],
    mapping: []
  };
}
function compileTags(tags) {
  const result = [];
  for (const tag of tags) {
    let index = result.length;
    for (let previousIndex = 0; previousIndex < result.length; previousIndex++) {
      const previous = result[previousIndex];
      if (previous.nodeKind === tag.nodeKind && previous.tagName === tag.tagName && previous.matchByTagPrefix === tag.matchByTagPrefix) {
        index = previousIndex;
        break;
      }
    }
    result[index] = tag;
  }
  return result;
}
function normalizeKey(key) {
  if (Array.isArray(key)) {
    const array = Array.prototype.slice.call(key);
    for (let index = 0; index < array.length; index++) {
      if (Array.isArray(array[index])) return null;
      if (typeof array[index] === "object" && Object.prototype.toString.call(array[index]) === "[object Object]") array[index] = "[object Object]";
    }
    return String(array);
  }
  if (typeof key === "object" && Object.prototype.toString.call(key) === "[object Object]") return "[object Object]";
  return String(key);
}
function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
  let head = "";
  let tail = "";
  const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
  if (position - lineStart > maxHalfLength) {
    head = " ... ";
    lineStart = position - maxHalfLength + head.length;
  }
  if (lineEnd - position > maxHalfLength) {
    tail = " ...";
    lineEnd = position + maxHalfLength - tail.length;
  }
  return {
    str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
    pos: position - lineStart + head.length
  };
}
function padStart(string, max) {
  return " ".repeat(Math.max(max - string.length, 0)) + string;
}
function makeSnippet(mark, options) {
  if (!mark.buffer) return null;
  const opts = {
    ...DEFAULT_SNIPPET_OPTIONS,
    ...options
  };
  const re = /\r?\n|\r|\0/g;
  const lineStarts = [0];
  const lineEnds = [];
  let match;
  let foundLineNo = -1;
  while (match = re.exec(mark.buffer)) {
    lineEnds.push(match.index);
    lineStarts.push(match.index + match[0].length);
    if (mark.position <= match.index && foundLineNo < 0) foundLineNo = lineStarts.length - 2;
  }
  if (foundLineNo < 0) foundLineNo = lineStarts.length - 1;
  let result = "";
  const lineNoLength = Math.min(mark.line + opts.linesAfter, lineEnds.length).toString().length;
  const maxLineLength = opts.maxLength - (opts.indent + lineNoLength + 3);
  for (let i = 1; i <= opts.linesBefore; i++) {
    if (foundLineNo - i < 0) break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo - i], lineEnds[foundLineNo - i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]), maxLineLength);
    result = `${" ".repeat(opts.indent)}${padStart((mark.line - i + 1).toString(), lineNoLength)} | ${line2.str}
${result}`;
  }
  const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
  result += `${" ".repeat(opts.indent)}${padStart((mark.line + 1).toString(), lineNoLength)} | ${line.str}
`;
  result += `${"-".repeat(opts.indent + lineNoLength + 3 + line.pos)}^
`;
  for (let i = 1; i <= opts.linesAfter; i++) {
    if (foundLineNo + i >= lineEnds.length) break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo + i], lineEnds[foundLineNo + i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]), maxLineLength);
    result += `${" ".repeat(opts.indent)}${padStart((mark.line + i + 1).toString(), lineNoLength)} | ${line2.str}
`;
  }
  return result.replace(/\n$/, "");
}
function formatError(exception, compact) {
  let where = "";
  if (!exception.mark) return exception.reason;
  if (exception.mark.name) where += `in "${exception.mark.name}" `;
  where += `(${exception.mark.line + 1}:${exception.mark.column + 1})`;
  if (!compact && exception.mark.snippet) where += `

${exception.mark.snippet}`;
  return `${exception.reason} ${where}`;
}
function simpleEscapeSequence(c) {
  switch (c) {
    case 48:
      return "\0";
    case 97:
      return "\x07";
    case 98:
      return "\b";
    case 116:
      return "	";
    case 9:
      return "	";
    case 110:
      return "\n";
    case 118:
      return "\v";
    case 102:
      return "\f";
    case 114:
      return "\r";
    case 101:
      return "\x1B";
    case 32:
      return " ";
    case 34:
      return '"';
    case 47:
      return "/";
    case 92:
      return "\\";
    case 78:
      return "\x85";
    case 95:
      return "\xA0";
    case 76:
      return "\u2028";
    case 80:
      return "\u2029";
    default:
      return "";
  }
}
function charFromCodepoint(c) {
  if (c <= 65535) return String.fromCharCode(c);
  return String.fromCharCode((c - 65536 >> 10) + 55296, (c - 65536 & 1023) + 56320);
}
function fromHexCode$1(c) {
  if (c >= 48 && c <= 57) return c - 48;
  return (c | 32) - 97 + 10;
}
function escapedHexLen$1(c) {
  if (c === 120) return 2;
  if (c === 117) return 4;
  return 8;
}
function skipFoldedBreaks(input, position, end) {
  let breaks = 0;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10) {
      breaks++;
      position++;
    } else if (ch === 13) {
      breaks++;
      position++;
      if (input.charCodeAt(position) === 10) position++;
    } else if (ch === 32 || ch === 9) position++;
    else break;
  }
  return {
    position,
    breaks
  };
}
function foldedBreaks(count) {
  if (count === 1) return " ";
  return "\n".repeat(count - 1);
}
function getPlainValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, captureEnd);
}
function getSingleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 39) {
      result += input.slice(captureStart, position) + "'";
      position += 2;
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getDoubleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 92) {
      result += input.slice(captureStart, position);
      position++;
      const escaped = input.charCodeAt(position);
      if (escaped === 10 || escaped === 13) position = skipFoldedBreaks(input, position, end).position;
      else if (escaped < 256 && simpleEscapeCheck[escaped]) {
        result += simpleEscapeMap[escaped];
        position++;
      } else {
        let hexLength = escapedHexLen$1(escaped);
        let hexResult = 0;
        for (; hexLength > 0; hexLength--) {
          position++;
          const digit = fromHexCode$1(input.charCodeAt(position));
          hexResult = (hexResult << 4) + digit;
        }
        result += charFromCodepoint(hexResult);
        position++;
      }
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getBlockValue(input, start, end, indent, chomping, folded) {
  const textIndent = indent < 0 ? 0 : indent;
  const region = input.slice(start, end).replace(/\r\n?/g, "\n");
  const lines = region === "" ? [] : (region.endsWith("\n") ? region.slice(0, -1) : region).split("\n");
  let result = "";
  let didReadContent = false;
  let emptyLines = 0;
  let atMoreIndented = false;
  for (const line of lines) {
    let column = 0;
    while (column < textIndent && line.charCodeAt(column) === 32) column++;
    if (indent < 0 || column >= line.length) {
      emptyLines++;
      continue;
    }
    const content = line.slice(textIndent);
    const first = content.charCodeAt(0);
    if (folded) {
      if (first === 32 || first === 9) {
        atMoreIndented = true;
        result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
      } else if (atMoreIndented) {
        atMoreIndented = false;
        result += "\n".repeat(emptyLines + 1);
      } else if (emptyLines === 0) {
        if (didReadContent) result += " ";
      } else result += "\n".repeat(emptyLines);
    } else result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
    result += content;
    didReadContent = true;
    emptyLines = 0;
  }
  if (chomping === CHOMPING_MODE.KEEP) result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
  else if (chomping !== CHOMPING_MODE.STRIP) {
    if (didReadContent) result += "\n";
  }
  return result;
}
function getScalarValue(input, scalar) {
  if (scalar.valueStart === NO_RANGE$3) return "";
  const { valueStart, valueEnd } = scalar;
  if (scalar.fast) return input.slice(valueStart, valueEnd);
  switch (scalar.style) {
    case SCALAR_STYLE.SINGLE_QUOTED:
      return getSingleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.DOUBLE_QUOTED:
      return getDoubleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.LITERAL_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, false);
    case SCALAR_STYLE.FOLDED_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, true);
    default:
      return getPlainValue(input, valueStart, valueEnd);
  }
}
function percentByte(byte) {
  return "%" + HEX[byte >> 4] + HEX[byte & 15];
}
function tagPercentEncode(source, isSuffix) {
  const allowed = isSuffix ? TAG_SUFFIX_CHARS : TAG_URI_CHARS;
  let result = "";
  for (let index = 0; index < source.length; index++) {
    let ch = source.charCodeAt(index);
    if (ch >= 48 && ch <= 57 || ch >= 65 && ch <= 90 || ch >= 97 && ch <= 122 || allowed.includes(source[index])) {
      result += source[index];
      continue;
    }
    if (ch >= 55296 && ch <= 56319) ch = 65536 + ((ch & 1023) << 10) + (source.charCodeAt(++index) & 1023);
    if (ch < 128) result += percentByte(ch);
    else if (ch < 2048) result += percentByte(192 | ch >> 6) + percentByte(128 | ch & 63);
    else if (ch < 65536) result += percentByte(224 | ch >> 12) + percentByte(128 | ch >> 6 & 63) + percentByte(128 | ch & 63);
    else result += percentByte(240 | ch >> 18) + percentByte(128 | ch >> 12 & 63) + percentByte(128 | ch >> 6 & 63) + percentByte(128 | ch & 63);
  }
  return result;
}
function tagPercentDecode(source) {
  let result = "";
  let index = 0;
  while (index < source.length) {
    if (source.charCodeAt(index) !== 37) {
      result += source[index++];
      continue;
    }
    let ch = parseInt(source.slice(index + 1, index + 3), 16);
    index += 3;
    if (ch >= 192) {
      let remaining = ch < 224 ? 1 : ch < 240 ? 2 : 3;
      ch &= (1 << 6 - remaining) - 1;
      while (remaining-- > 0) {
        ch = ch << 6 | parseInt(source.slice(index + 1, index + 3), 16) & 63;
        index += 3;
      }
    }
    if (ch < 65536) result += String.fromCharCode(ch);
    else {
      ch -= 65536;
      result += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
    }
  }
  return result;
}
function tagNameFull(rawTag2, tagHandlers) {
  if (rawTag2.startsWith("!<") && rawTag2.endsWith(">")) return tagPercentDecode(rawTag2.slice(2, -1));
  const handleEnd = rawTag2.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag2.slice(0, handleEnd + 1);
  return tagPercentDecode(tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle) + tagPercentDecode(rawTag2.slice(handle.length));
}
function tagNameShort(fullTag) {
  let tag = fullTag;
  if (tag.charCodeAt(0) === 33) {
    tag = tag.slice(1);
    return `!${tagPercentEncode(tag, true)}`;
  }
  if (tag.slice(0, 18) === "tag:yaml.org,2002:") return `!!${tagPercentEncode(tag.slice(18), true)}`;
  return `!<${tagPercentEncode(tag, false)}>`;
}
function eventPosition$1(event) {
  if ("tagStart" in event && event.tagStart !== NO_RANGE$2) return event.tagStart;
  if ("anchorStart" in event && event.anchorStart !== NO_RANGE$2) return event.anchorStart;
  if ("valueStart" in event && event.valueStart !== NO_RANGE$2) return event.valueStart;
  if ("start" in event) return event.start;
  return 0;
}
function throwError$1(state, message) {
  YAMLException.throwAt(state.source, state.position, message, state.filename);
}
function finalizeCollection(state, position, tag, carrier) {
  try {
    return tag.finalize(carrier);
  } catch (error) {
    if (error instanceof YAMLException) throw error;
    YAMLException.throwAt(state.source, position, error instanceof Error ? error.message : String(error), state.filename);
  }
}
function constructScalar(state, event) {
  const source = getScalarValue(state.source, event);
  const rawTag2 = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const strTag2 = state.schema.defaultScalarTag;
  if (rawTag2 !== "") {
    if (rawTag2 === "!") return {
      value: source,
      tag: strTag2
    };
    const tagName = tagNameFull(rawTag2, state.tagHandlers);
    const scalarTag = state.schema.lookupScalarTag(tagName);
    if (scalarTag) {
      const result = scalarTag.resolve(source, true, tagName);
      if (result === NOT_RESOLVED) throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      return {
        value: result,
        tag: scalarTag
      };
    }
    const collectionTagDef = state.schema.lookupMappingTag(tagName) ?? state.schema.lookupSequenceTag(tagName);
    if (collectionTagDef) {
      if (source !== "") throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      const carrier = collectionTagDef.create(tagName);
      return {
        value: collectionTagDef.carrierIsResult ? carrier : finalizeCollection(state, state.position, collectionTagDef, carrier),
        tag: collectionTagDef
      };
    }
    throwError$1(state, `unknown scalar tag !<${tagName}>`);
  }
  if (event.style === SCALAR_STYLE.PLAIN) return state.schema.resolveImplicitScalarTag(source);
  return {
    value: strTag2.resolve(source, false, strTag2.tagName),
    tag: strTag2
  };
}
function collectionTagName(state, event, defaultTagName) {
  const rawTag2 = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  return rawTag2 === "" || rawTag2 === "!" ? defaultTagName : tagNameFull(rawTag2, state.tagHandlers);
}
function isMappingTag(tag) {
  return tag.nodeKind === "mapping";
}
function chargeMergeWork(state) {
  state.totalMergeKeys++;
  if (state.maxTotalMergeKeys !== -1 && state.totalMergeKeys > state.maxTotalMergeKeys) throwError$1(state, `merge keys exceeded maxTotalMergeKeys (${state.maxTotalMergeKeys})`);
}
function mergeKeys(state, frame, source, sourceTag) {
  chargeMergeWork(state);
  for (const sourceKey of sourceTag.keys(source)) {
    chargeMergeWork(state);
    if (frame.tag.has(frame.value, sourceKey)) continue;
    const err = frame.tag.addPair(frame.value, sourceKey, sourceTag.get(source, sourceKey));
    if (err) throwError$1(state, err);
    frame.overridable ??= /* @__PURE__ */ new Set();
    frame.overridable.add(sourceKey);
  }
}
function mergeSource(state, frame, source, sourceTag) {
  state.position = frame.keyPosition;
  if (isMappingTag(sourceTag)) mergeKeys(state, frame, source, sourceTag);
  else if (sourceTag.nodeKind === "sequence" && Array.isArray(source)) {
    if (source.length > 100) throwError$1(state, "abnormal merge sequence size");
    for (const element of source) {
      const elementTag = state.nodeTags.get(element);
      if (!elementTag) throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
      mergeKeys(state, frame, element, elementTag);
    }
  } else throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
}
function addMappingValue(state, frame, key, value, tag) {
  state.position = frame.keyPosition;
  if (frame.keyIsMerge) {
    mergeSource(state, frame, value, tag);
    return;
  }
  if (!state.json && frame.tag.has(frame.value, key) && !frame.overridable?.has(key)) throwError$1(state, "duplicated mapping key");
  const err = frame.tag.addPair(frame.value, key, value);
  if (err) throwError$1(state, err);
  frame.overridable?.delete(key);
}
function addValue(state, value, tag) {
  const frame = state.frames[state.frames.length - 1];
  if (frame.kind === "document") {
    frame.value = value;
    frame.hasValue = true;
  } else if (frame.kind === "sequence") {
    if (isMappingTag(tag)) state.nodeTags.set(value, tag);
    const err = frame.tag.addItem(frame.value, value, frame.index++);
    if (err) throwError$1(state, err);
  } else if (frame.hasKey) {
    const key = frame.key;
    frame.key = void 0;
    frame.hasKey = false;
    addMappingValue(state, frame, key, value, tag);
  } else {
    frame.key = value;
    frame.keyPosition = state.position;
    frame.hasKey = true;
    frame.keyIsMerge = tag.tagName === MERGE_TAG_NAME;
  }
}
function storeAnchor(state, event, value, tag, isValueFinal) {
  if (event.anchorStart !== NO_RANGE$2) {
    const anchor = {
      value,
      tag,
      isValueFinal
    };
    state.anchors.set(state.source.slice(event.anchorStart, event.anchorEnd), anchor);
    return anchor;
  }
  return null;
}
function constructFromEvents(events, options) {
  const state = {
    ...DEFAULT_CONSTRUCTOR_OPTIONS,
    ...options,
    events,
    documents: [],
    eventIndex: 0,
    position: 0,
    frames: [],
    anchors: /* @__PURE__ */ new Map(),
    nodeTags: /* @__PURE__ */ new Map(),
    tagHandlers: /* @__PURE__ */ Object.create(null),
    totalMergeKeys: 0,
    aliasCount: 0
  };
  while (state.eventIndex < state.events.length) {
    const event = state.events[state.eventIndex++];
    state.position = eventPosition$1(event);
    switch (event.type) {
      case EVENT_ID.DOCUMENT:
        state.anchors = /* @__PURE__ */ new Map();
        state.nodeTags = /* @__PURE__ */ new Map();
        state.aliasCount = 0;
        state.tagHandlers = /* @__PURE__ */ Object.create(null);
        for (const directive of event.directives) if (directive.kind === "tag") state.tagHandlers[directive.handle] = directive.prefix;
        state.frames.push({
          kind: "document",
          position: state.position,
          value: void 0,
          hasValue: false
        });
        break;
      case EVENT_ID.SCALAR: {
        const { value, tag } = constructScalar(state, event);
        storeAnchor(state, event, value, tag, true);
        addValue(state, value, tag);
        break;
      }
      case EVENT_ID.SEQUENCE: {
        const tagName = collectionTagName(state, event, "tag:yaml.org,2002:seq");
        const tag = state.schema.lookupSequenceTag(tagName);
        if (!tag) throwError$1(state, `unknown sequence tag !<${tagName}>`);
        const value = tag.create(tagName);
        const anchor = storeAnchor(state, event, value, tag, tag.carrierIsResult);
        state.frames.push({
          kind: "sequence",
          position: state.position,
          value,
          tag,
          anchor,
          index: 0
        });
        break;
      }
      case EVENT_ID.MAPPING: {
        const tagName = collectionTagName(state, event, "tag:yaml.org,2002:map");
        const tag = state.schema.lookupMappingTag(tagName);
        if (!tag) throwError$1(state, `unknown mapping tag !<${tagName}>`);
        const value = tag.create(tagName);
        const anchor = storeAnchor(state, event, value, tag, tag.carrierIsResult);
        state.frames.push({
          kind: "mapping",
          position: state.position,
          value,
          tag,
          anchor,
          key: void 0,
          keyPosition: state.position,
          hasKey: false,
          keyIsMerge: false,
          overridable: null
        });
        break;
      }
      case EVENT_ID.ALIAS: {
        if (state.maxAliases !== -1 && ++state.aliasCount > state.maxAliases) throwError$1(state, `aliases exceeded maxAliases (${state.maxAliases})`);
        const name = state.source.slice(event.anchorStart, event.anchorEnd);
        const anchor = state.anchors.get(name);
        if (!anchor) throwError$1(state, `unidentified alias "${name}"`);
        if (!anchor.isValueFinal) throwError$1(state, `recursive alias "${name}" is not supported for tag ${anchor.tag.tagName} because it uses finalize()`);
        addValue(state, anchor.value, anchor.tag);
        break;
      }
      case EVENT_ID.POP: {
        const frame = state.frames.pop();
        if (frame.kind === "mapping" && frame.hasKey) {
          state.position = frame.keyPosition;
          throwError$1(state, "incomplete mapping pair in event stream");
        }
        if (frame.kind === "document") state.documents.push(frame.value);
        else {
          const value = frame.tag.carrierIsResult ? frame.value : finalizeCollection(state, frame.position, frame.tag, frame.value);
          if (frame.anchor) {
            frame.anchor.value = value;
            frame.anchor.isValueFinal = true;
          }
          addValue(state, value, frame.tag);
        }
        break;
      }
    }
  }
  return state.documents;
}
function addDocumentEvent(state, explicitStart, explicitEnd) {
  state.events.push({
    type: EVENT_ID.DOCUMENT,
    explicitStart,
    explicitEnd,
    directives: state.directives
  });
}
function addSequenceEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: EVENT_ID.SEQUENCE,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function addMappingEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: EVENT_ID.MAPPING,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function insertFlowPairMappingEvent(state, snapshot) {
  state.events.splice(snapshot.eventsLength, 0, {
    type: EVENT_ID.MAPPING,
    start: snapshot.position,
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1,
    style: COLLECTION_STYLE.FLOW
  });
}
function addScalarEvent(state, valueStart, valueEnd, anchorStart, anchorEnd, tagStart, tagEnd, style, chomping = CHOMPING_MODE.CLIP, indent = -1, fast = false) {
  state.events.push({
    type: EVENT_ID.SCALAR,
    valueStart,
    valueEnd,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style,
    chomping,
    indent,
    fast
  });
}
function addAliasEvent(state, anchorStart, anchorEnd) {
  state.events.push({
    type: EVENT_ID.ALIAS,
    anchorStart,
    anchorEnd
  });
}
function addPopEvent(state) {
  state.events.push({ type: EVENT_ID.POP });
}
function addEmptyScalarEvent(state) {
  addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, SCALAR_STYLE.PLAIN);
}
function emptyProperties() {
  return {
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1
  };
}
function snapshotState(state) {
  return {
    position: state.position,
    line: state.line,
    lineStart: state.lineStart,
    lineIndent: state.lineIndent,
    firstTabInLine: state.firstTabInLine,
    eventsLength: state.events.length
  };
}
function restoreState(state, snapshot) {
  state.position = snapshot.position;
  state.line = snapshot.line;
  state.lineStart = snapshot.lineStart;
  state.lineIndent = snapshot.lineIndent;
  state.firstTabInLine = snapshot.firstTabInLine;
  state.events.length = snapshot.eventsLength;
}
function throwError(state, message) {
  YAMLException.throwAt(state.input.slice(0, state.length), state.position, message, state.filename);
}
function isEol(c) {
  return c === 10 || c === 13;
}
function isWhiteSpace(c) {
  return c === 9 || c === 32;
}
function isWsOrEol(c) {
  return isWhiteSpace(c) || isEol(c);
}
function isWsOrEolOrEnd(c) {
  return c === 0 || isWsOrEol(c);
}
function isFlowIndicator(c) {
  return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
}
function fromDecimalCode(c) {
  return c >= 48 && c <= 57 ? c - 48 : -1;
}
function fromHexCode(c) {
  if (c >= 48 && c <= 57) return c - 48;
  const lc = c | 32;
  if (lc >= 97 && lc <= 102) return lc - 97 + 10;
  return -1;
}
function escapedHexLen(c) {
  if (c === 120) return 2;
  if (c === 117) return 4;
  if (c === 85) return 8;
  return 0;
}
function isSimpleEscape(c) {
  return c === 48 || c === 97 || c === 98 || c === 116 || c === 9 || c === 110 || c === 118 || c === 102 || c === 114 || c === 101 || c === 32 || c === 34 || c === 47 || c === 92 || c === 78 || c === 95 || c === 76 || c === 80;
}
function consumeLineBreak(state) {
  if (state.input.charCodeAt(state.position) === 10) state.position++;
  else {
    state.position++;
    if (state.input.charCodeAt(state.position) === 10) state.position++;
  }
  state.line++;
  state.lineStart = state.position;
  state.lineIndent = 0;
  state.firstTabInLine = -1;
}
function skipSeparationSpace(state, allowComments) {
  let lineBreaks = 0;
  let ch = state.input.charCodeAt(state.position);
  let hasSeparation = state.position === state.lineStart || isWsOrEol(state.input.charCodeAt(state.position - 1));
  while (ch !== 0) {
    while (isWhiteSpace(ch)) {
      hasSeparation = true;
      if (ch === 9 && state.firstTabInLine === -1) state.firstTabInLine = state.position;
      ch = state.input.charCodeAt(++state.position);
    }
    if (allowComments && hasSeparation && ch === 35) do
      ch = state.input.charCodeAt(++state.position);
    while (!isEol(ch) && ch !== 0);
    if (!isEol(ch)) break;
    consumeLineBreak(state);
    lineBreaks++;
    hasSeparation = true;
    ch = state.input.charCodeAt(state.position);
    while (ch === 32) {
      state.lineIndent++;
      ch = state.input.charCodeAt(++state.position);
    }
  }
  return lineBreaks;
}
function testDocumentSeparator(state, position = state.position) {
  const ch = state.input.charCodeAt(position);
  if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(position + 1) && ch === state.input.charCodeAt(position + 2)) {
    const following = state.input.charCodeAt(position + 3);
    return following === 0 || isWsOrEol(following);
  }
  return false;
}
function skipByteOrderMark(state) {
  if (state.position === state.lineStart && state.input.charCodeAt(state.position) === 65279) {
    state.position++;
    state.lineStart = state.position;
  }
}
function testDocumentBoundary(state) {
  if (state.position !== state.lineStart) return false;
  if (testDocumentSeparator(state)) return true;
  if (state.input.charCodeAt(state.position) !== 65279) return false;
  const snapshot = snapshotState(state);
  skipByteOrderMark(state);
  skipSeparationSpace(state, true);
  const ch = state.input.charCodeAt(state.position);
  const result = state.position === state.lineStart && (ch === 37 || ch === 45 && testDocumentSeparator(state));
  restoreState(state, snapshot);
  return result;
}
function skipUntilLineEnd(state) {
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0 && !isEol(ch)) ch = state.input.charCodeAt(++state.position);
}
function checkPrintable(state, start, end) {
  const match = PATTERN_NON_PRINTABLE.exec(state.input.slice(start, end));
  if (match !== null) {
    state.position = start + match.index + match[0].length - 1;
    throwError(state, "the stream contains non-printable characters");
  }
}
function readTagProperty(state, props, inFlow) {
  if (state.input.charCodeAt(state.position) !== 33) return false;
  if (props.tagStart !== NO_RANGE$1) throwError(state, "duplication of a tag property");
  const start = state.position;
  let isVerbatim = false;
  let isNamed = false;
  let tagHandle = "!";
  let ch = state.input.charCodeAt(++state.position);
  if (ch === 60) {
    isVerbatim = true;
    ch = state.input.charCodeAt(++state.position);
  } else if (ch === 33) {
    isNamed = true;
    tagHandle = "!!";
    ch = state.input.charCodeAt(++state.position);
  }
  let suffixStart = state.position;
  let tagName;
  if (isVerbatim) {
    while (ch !== 0 && ch !== 62) ch = state.input.charCodeAt(++state.position);
    if (ch !== 62) throwError(state, "unexpected end of the stream within a verbatim tag");
    tagName = state.input.slice(suffixStart, state.position);
    state.position++;
  } else {
    while (ch !== 0 && !isWsOrEol(ch) && !(inFlow && isFlowIndicator(ch))) {
      if (ch === 33) {
        if (!isNamed) {
          tagHandle = state.input.slice(suffixStart - 1, state.position + 1);
          if (!PATTERN_TAG_HANDLE.test(tagHandle)) throwError(state, "named tag handle cannot contain such characters");
          isNamed = true;
          suffixStart = state.position + 1;
        } else throwError(state, "tag suffix cannot contain exclamation marks");
      }
      ch = state.input.charCodeAt(++state.position);
    }
    tagName = state.input.slice(suffixStart, state.position);
    if (PATTERN_FLOW_INDICATORS.test(tagName)) throwError(state, "tag suffix cannot contain flow indicator characters");
  }
  if (tagName && !(isVerbatim ? PATTERN_TAG_URI.test(tagName) : PATTERN_TAG_SUFFIX.test(tagName))) throwError(state, `tag name cannot contain such characters: ${tagName}`);
  if (!isVerbatim && tagHandle !== "!" && tagHandle !== "!!" && !HAS_OWN.call(state.tagHandlers, tagHandle)) throwError(state, `undeclared tag handle "${tagHandle}"`);
  props.tagStart = start;
  props.tagEnd = state.position;
  return true;
}
function readAnchorProperty(state, props) {
  if (state.input.charCodeAt(state.position) !== 38) return false;
  if (props.anchorStart !== NO_RANGE$1) throwError(state, "duplication of an anchor property");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position))) state.position++;
  if (state.position === start) throwError(state, "name of an anchor node must contain at least one character");
  props.anchorStart = start;
  props.anchorEnd = state.position;
  return true;
}
function readAlias(state, props) {
  if (state.input.charCodeAt(state.position) !== 42) return false;
  if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) throwError(state, "alias node should not have any properties");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position))) state.position++;
  if (state.position === start) throwError(state, "name of an alias node must contain at least one character");
  addAliasEvent(state, start, state.position);
  return true;
}
function readFlowScalarBreak(state, nodeIndent) {
  skipSeparationSpace(state, false);
  if (state.lineIndent < nodeIndent) throwError(state, "deficient indentation");
}
function readSingleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 39) return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 39) {
      if (state.input.charCodeAt(state.position + 1) === 39) {
        simple = false;
        state.position += 2;
        continue;
      }
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.SINGLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple);
      return true;
    }
    if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) throwError(state, "unexpected end of the document within a single quoted scalar");
    else if (ch !== 9 && ch < 32) throwError(state, "expected valid JSON character");
    else state.position++;
  }
  throwError(state, "unexpected end of the stream within a single quoted scalar");
}
function readDoubleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 34) return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 34) {
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.DOUBLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple);
      return true;
    }
    if (ch === 92) {
      simple = false;
      const escaped = state.input.charCodeAt(++state.position);
      if (isEol(escaped)) readFlowScalarBreak(state, nodeIndent);
      else if (isSimpleEscape(escaped)) state.position++;
      else {
        let hexLength = escapedHexLen(escaped);
        if (hexLength === 0) throwError(state, "unknown escape sequence");
        while (hexLength-- > 0) {
          state.position++;
          if (fromHexCode(state.input.charCodeAt(state.position)) < 0) throwError(state, "expected hexadecimal character");
        }
        state.position++;
      }
    } else if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) throwError(state, "unexpected end of the document within a double quoted scalar");
    else if (ch !== 9 && ch < 32) throwError(state, "expected valid JSON character");
    else state.position++;
  }
  throwError(state, "unexpected end of the stream within a double quoted scalar");
}
function readBlockScalar(state, parentIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  let chomping = CHOMPING_MODE.CLIP;
  let indent = -1;
  let detectedIndent = false;
  if (ch !== 124 && ch !== 62) return false;
  const style = ch === 124 ? SCALAR_STYLE.LITERAL_BLOCK : SCALAR_STYLE.FOLDED_BLOCK;
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    const current = state.input.charCodeAt(state.position);
    const digit = fromDecimalCode(current);
    if (current === 43 || current === 45) {
      if (chomping !== CHOMPING_MODE.CLIP) throwError(state, "repeat of a chomping mode identifier");
      chomping = current === 43 ? CHOMPING_MODE.KEEP : CHOMPING_MODE.STRIP;
      state.position++;
    } else if (digit >= 0) {
      if (digit === 0) throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
      if (detectedIndent) throwError(state, "repeat of an indentation width identifier");
      indent = parentIndent + digit - 1;
      detectedIndent = true;
      state.position++;
    } else break;
  }
  let hadWhitespace = false;
  while (isWhiteSpace(state.input.charCodeAt(state.position))) {
    hadWhitespace = true;
    state.position++;
  }
  if (hadWhitespace && state.input.charCodeAt(state.position) === 35) skipUntilLineEnd(state);
  if (isEol(state.input.charCodeAt(state.position))) consumeLineBreak(state);
  else if (state.input.charCodeAt(state.position) !== 0) throwError(state, "a line break is expected");
  let contentIndent = detectedIndent ? indent : -1;
  let maxLeadingIndent = 0;
  const valueStart = state.position;
  let valueEnd = state.position;
  while (state.input.charCodeAt(state.position) !== 0) {
    const linePosition = state.position;
    let column = 0;
    while (state.input.charCodeAt(linePosition + column) === 32) column++;
    const first = state.input.charCodeAt(linePosition + column);
    if (first === 0) {
      if (contentIndent >= 0) {
        if (column > contentIndent) valueEnd = linePosition + column;
      } else if (column > 0) valueEnd = linePosition + column;
      break;
    }
    if (testDocumentBoundary(state)) break;
    if (!detectedIndent && contentIndent === -1 && isEol(first)) maxLeadingIndent = Math.max(maxLeadingIndent, column);
    if (!detectedIndent && contentIndent === -1 && !isEol(first)) {
      if (first === 9 && column < parentIndent) {
        state.position = linePosition + column;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (column >= parentIndent && column < maxLeadingIndent) {
        state.position = linePosition + column;
        throwError(state, "bad indentation of a mapping entry");
      }
    }
    if (contentIndent === -1 && first !== 0 && !isEol(first) && column < parentIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    if (!detectedIndent && first !== 0 && !isEol(first) && contentIndent === -1) contentIndent = column;
    const requiredIndent = contentIndent === -1 ? parentIndent + 1 : contentIndent;
    if (first !== 0 && !isEol(first) && column < requiredIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    skipUntilLineEnd(state);
    valueEnd = state.position;
    if (isEol(state.input.charCodeAt(state.position))) {
      consumeLineBreak(state);
      valueEnd = state.position;
    }
  }
  checkPrintable(state, valueStart, valueEnd);
  addScalarEvent(state, valueStart, valueEnd, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, style, chomping, contentIndent);
  return true;
}
function canStartPlainScalar(state, nodeContext) {
  const ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  if (ch === 0 || isWsOrEol(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96 || isFlowIndicator(ch)) return false;
  if (ch === 63 || ch === 45) {
    const following = state.input.charCodeAt(state.position + 1);
    if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following)) return false;
  }
  return true;
}
function readPlainScalar(state, nodeIndent, nodeContext, props) {
  if (!canStartPlainScalar(state, nodeContext)) return false;
  const start = state.position;
  let end = state.position;
  let ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  let multiline = false;
  while (ch !== 0) {
    if (testDocumentBoundary(state)) break;
    if (ch === 58) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following)) break;
    } else if (ch === 35) {
      if (isWsOrEol(state.input.charCodeAt(state.position - 1))) break;
    } else if (inFlow && isFlowIndicator(ch)) break;
    else if (isEol(ch)) {
      const savedPosition = state.position;
      const savedLine = state.line;
      const savedLineStart = state.lineStart;
      const savedLineIndent = state.lineIndent;
      skipSeparationSpace(state, false);
      if (state.lineIndent >= nodeIndent) {
        multiline = true;
        ch = state.input.charCodeAt(state.position);
        continue;
      }
      state.position = savedPosition;
      state.line = savedLine;
      state.lineStart = savedLineStart;
      state.lineIndent = savedLineIndent;
      break;
    }
    if (!isWhiteSpace(ch)) end = state.position + 1;
    ch = state.input.charCodeAt(++state.position);
  }
  if (end === start) return false;
  checkPrintable(state, start, end);
  addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.PLAIN, CHOMPING_MODE.CLIP, -1, !multiline);
  return true;
}
function skipFlowSeparationSpace(state, nodeIndent) {
  const startLine = state.line;
  skipSeparationSpace(state, true);
  if (state.line > startLine && state.lineIndent < nodeIndent || state.firstTabInLine !== -1 && state.lineIndent < nodeIndent) throwError(state, "deficient indentation");
}
function readFlowCollection(state, nodeIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  const isMapping = ch === 123;
  const start = state.position;
  let readNext = true;
  if (ch !== 91 && ch !== 123) return false;
  const terminator = isMapping ? 125 : 93;
  if (isMapping) addMappingEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.FLOW);
  else addSequenceEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.FLOW);
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    skipFlowSeparationSpace(state, nodeIndent);
    let ch2 = state.input.charCodeAt(state.position);
    if (ch2 === terminator) {
      state.position++;
      addPopEvent(state);
      return true;
    } else if (!readNext) throwError(state, "missed comma between flow collection entries");
    else if (ch2 === 44) throwError(state, "expected the node content, but found ','");
    let isPair = false;
    let isExplicitPair = false;
    if (ch2 === 63 && isWsOrEol(state.input.charCodeAt(state.position + 1))) {
      isPair = isExplicitPair = true;
      state.position += 1;
      skipFlowSeparationSpace(state, nodeIndent);
    }
    const entryLine = state.line;
    const entryStart = snapshotState(state);
    const keyWasRead = parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
    skipFlowSeparationSpace(state, nodeIndent);
    ch2 = state.input.charCodeAt(state.position);
    if ((isMapping || isExplicitPair || state.line === entryLine) && ch2 === 58) {
      isPair = true;
      state.position++;
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) {
        insertFlowPairMappingEvent(state, entryStart);
        if (!keyWasRead) addEmptyScalarEvent(state);
      } else if (!keyWasRead) addEmptyScalarEvent(state);
      if (!parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true)) addEmptyScalarEvent(state);
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) addPopEvent(state);
    } else if (isMapping && isPair) {
      if (!keyWasRead) addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
    } else if (isMapping) addEmptyScalarEvent(state);
    else if (isPair) {
      insertFlowPairMappingEvent(state, entryStart);
      if (!keyWasRead) addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
      addPopEvent(state);
    }
    ch2 = state.input.charCodeAt(state.position);
    if (ch2 === 44) {
      readNext = true;
      state.position++;
    } else readNext = false;
  }
  throwError(state, "unexpected end of the stream within a flow collection");
}
function readBlockSequence(state, nodeIndent, props) {
  if (state.firstTabInLine !== -1 || state.input.charCodeAt(state.position) !== 45 || !isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) return false;
  addSequenceEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.BLOCK);
  while (state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) {
    if (state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const entryLine = state.line;
    state.position++;
    const hadBreak = skipSeparationSpace(state, true) > 0;
    if (state.firstTabInLine !== -1 && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) throwError(state, "bad indentation of a sequence entry");
    if (hadBreak && state.lineIndent <= nodeIndent) addEmptyScalarEvent(state);
    else parseNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
    skipSeparationSpace(state, true);
    if (state.lineIndent < nodeIndent || state.position >= state.length) break;
    if (state.lineIndent > nodeIndent) throwError(state, "bad indentation of a sequence entry");
    if (state.line === entryLine && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) throwError(state, "bad indentation of a sequence entry");
  }
  addPopEvent(state);
  return true;
}
function readBlockMapping(state, nodeIndent, flowIndent, props) {
  let atExplicitKey = false;
  let detected = false;
  let mappingOpened = false;
  let pendingExplicitKey = false;
  if (state.firstTabInLine !== -1) return false;
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (!atExplicitKey && state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const following = state.input.charCodeAt(state.position + 1);
    const entryLine = state.line;
    if ((ch === 63 || ch === 58) && isWsOrEolOrEnd(following)) {
      if (!mappingOpened) {
        addMappingEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.BLOCK);
        mappingOpened = true;
      }
      if (ch === 63) {
        if (atExplicitKey) addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = true;
      } else if (atExplicitKey) atExplicitKey = false;
      else {
        addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = false;
      }
      state.position += 1;
      pendingExplicitKey = true;
    } else {
      if (atExplicitKey) {
        addEmptyScalarEvent(state);
        atExplicitKey = false;
      }
      const beforeKey = snapshotState(state);
      if (!parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) break;
      if (state.line === entryLine) {
        ch = state.input.charCodeAt(state.position);
        while (isWhiteSpace(ch)) ch = state.input.charCodeAt(++state.position);
        if (ch === 58) {
          ch = state.input.charCodeAt(++state.position);
          if (!isWsOrEolOrEnd(ch)) throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
          if (!mappingOpened) {
            state.events.splice(beforeKey.eventsLength, 0, {
              type: EVENT_ID.MAPPING,
              start: beforeKey.position,
              anchorStart: props.anchorStart,
              anchorEnd: props.anchorEnd,
              tagStart: props.tagStart,
              tagEnd: props.tagEnd,
              style: COLLECTION_STYLE.BLOCK
            });
            mappingOpened = true;
          }
          detected = true;
          atExplicitKey = false;
          pendingExplicitKey = false;
        } else if (detected) throwError(state, "expected ':' after a mapping key");
        else {
          if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
            restoreState(state, beforeKey);
            return false;
          }
          return true;
        }
      } else if (detected) throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
      else {
        if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
          restoreState(state, beforeKey);
          return false;
        }
        return true;
      }
    }
    if (parseNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, pendingExplicitKey)) pendingExplicitKey = false;
    if (!atExplicitKey) {
      if (pendingExplicitKey) {
        addEmptyScalarEvent(state);
        pendingExplicitKey = false;
      }
    }
    skipSeparationSpace(state, true);
    ch = state.input.charCodeAt(state.position);
    if ((state.line === entryLine || state.lineIndent > nodeIndent) && ch !== 0) throwError(state, "bad indentation of a mapping entry");
    else if (state.lineIndent < nodeIndent) break;
  }
  if (!detected) return false;
  if (atExplicitKey) addEmptyScalarEvent(state);
  if (mappingOpened) addPopEvent(state);
  return true;
}
function parseNode(state, parentIndent, nodeContext, allowToSeek, allowCompact, allowPropertyMapping = true) {
  if (state.depth >= state.maxDepth) throwError(state, `nesting exceeded maxDepth (${state.maxDepth})`);
  state.depth++;
  let indentStatus = 1;
  let atNewLine = false;
  let hasContent = false;
  let propertyStart = null;
  const props = emptyProperties();
  let allowBlockScalars = nodeContext === CONTEXT_BLOCK_OUT || nodeContext === CONTEXT_BLOCK_IN;
  let allowBlockCollections = allowBlockScalars;
  const allowBlockStyles = allowBlockScalars;
  if (allowToSeek && skipSeparationSpace(state, true)) {
    atNewLine = true;
    if (state.lineIndent > parentIndent) indentStatus = 1;
    else if (state.lineIndent === parentIndent) indentStatus = 0;
    else indentStatus = -1;
  }
  if (indentStatus === 1) while (true) {
    const ch = state.input.charCodeAt(state.position);
    const propertyState = snapshotState(state);
    if (atNewLine && indentStatus !== 1 && (ch === 33 || ch === 38)) break;
    if (atNewLine && allowBlockStyles && (props.tagStart !== NO_RANGE$1 || props.anchorStart !== NO_RANGE$1) && (ch === 33 || ch === 38)) {
      const fallbackState = snapshotState(state);
      const flowIndent = parentIndent + 1;
      if (readBlockMapping(state, state.position - state.lineStart, flowIndent, props) && state.events[fallbackState.eventsLength]?.type === EVENT_ID.MAPPING) {
        state.depth--;
        return true;
      }
      restoreState(state, fallbackState);
    }
    if (atNewLine && (ch === 33 && props.tagStart !== NO_RANGE$1 || ch === 38 && props.anchorStart !== NO_RANGE$1)) break;
    if (!readTagProperty(state, props, nodeContext === CONTEXT_FLOW_IN) && !readAnchorProperty(state, props)) break;
    if (propertyStart === null) propertyStart = propertyState;
    if (skipSeparationSpace(state, true)) {
      atNewLine = true;
      allowBlockCollections = allowBlockStyles;
      if (state.lineIndent > parentIndent) indentStatus = 1;
      else if (state.lineIndent === parentIndent) indentStatus = 0;
      else indentStatus = -1;
    } else allowBlockCollections = false;
  }
  if (allowBlockCollections) allowBlockCollections = atNewLine || allowCompact;
  if (indentStatus === 1 || nodeContext === CONTEXT_BLOCK_OUT) {
    const flowIndent = nodeContext === CONTEXT_FLOW_IN || nodeContext === CONTEXT_FLOW_OUT ? parentIndent : parentIndent + 1;
    const blockIndent = state.position - state.lineStart;
    if (indentStatus === 1) {
      if (allowBlockCollections && (readBlockSequence(state, blockIndent, props) || readBlockMapping(state, blockIndent, flowIndent, props)) || readFlowCollection(state, flowIndent, props)) hasContent = true;
      else {
        const ch = state.input.charCodeAt(state.position);
        if (propertyStart !== null && allowPropertyMapping && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62) {
          const fallbackState = snapshotState(state);
          const propertyIndent = propertyStart.position - propertyStart.lineStart;
          restoreState(state, propertyStart);
          if (readBlockMapping(state, propertyIndent, flowIndent, emptyProperties()) && state.events[fallbackState.eventsLength]?.type === EVENT_ID.MAPPING) hasContent = true;
          else restoreState(state, fallbackState);
        }
        if (!hasContent && (allowBlockScalars && readBlockScalar(state, flowIndent, props) || readSingleQuotedScalar(state, flowIndent, props) || readDoubleQuotedScalar(state, flowIndent, props) || readAlias(state, props) || readPlainScalar(state, flowIndent, nodeContext, props))) hasContent = true;
      }
    } else if (indentStatus === 0) hasContent = allowBlockCollections && readBlockSequence(state, blockIndent, props);
  }
  allowBlockScalars = allowBlockScalars && !hasContent;
  if (!hasContent && (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1 || allowBlockScalars)) {
    addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.PLAIN);
    hasContent = true;
  }
  state.depth--;
  return hasContent || props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1;
}
function readDirective(state) {
  if (state.lineIndent > 0 || state.input.charCodeAt(state.position) !== 37) return false;
  state.position++;
  const nameStart = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position))) state.position++;
  const name = state.input.slice(nameStart, state.position);
  const args = [];
  if (name.length === 0) throwError(state, "directive name must not be less than one character in length");
  while (state.input.charCodeAt(state.position) !== 0 && !isEol(state.input.charCodeAt(state.position))) {
    while (isWhiteSpace(state.input.charCodeAt(state.position))) state.position++;
    if (state.input.charCodeAt(state.position) === 35 || isEol(state.input.charCodeAt(state.position)) || state.input.charCodeAt(state.position) === 0) break;
    const start = state.position;
    while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position))) state.position++;
    args.push(state.input.slice(start, state.position));
  }
  if (isEol(state.input.charCodeAt(state.position))) consumeLineBreak(state);
  if (name === "YAML") {
    if (state.directives.some((directive) => directive.kind === "yaml")) throwError(state, "duplication of %YAML directive");
    if (args.length !== 1) throwError(state, "YAML directive accepts exactly one argument");
    const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
    if (match === null) throwError(state, "ill-formed argument of the YAML directive");
    if (parseInt(match[1], 10) !== 1) throwError(state, "unacceptable YAML version of the document");
    state.directives.push({
      kind: "yaml",
      version: args[0]
    });
  } else if (name === "TAG") {
    if (args.length !== 2) throwError(state, "TAG directive accepts exactly two arguments");
    const [handle, prefix] = args;
    if (!PATTERN_TAG_HANDLE.test(handle)) throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
    if (HAS_OWN.call(state.tagHandlers, handle)) throwError(state, `there is a previously declared suffix for "${handle}" tag handle`);
    if (!PATTERN_TAG_PREFIX.test(prefix)) throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
    state.tagHandlers[handle] = prefix;
    state.directives.push({
      kind: "tag",
      handle,
      prefix
    });
  }
  return true;
}
function readDocument(state) {
  state.directives = [];
  state.tagHandlers = /* @__PURE__ */ Object.create(null);
  let hasDirectives = false;
  skipSeparationSpace(state, true);
  while (readDirective(state)) {
    hasDirectives = true;
    skipSeparationSpace(state, true);
  }
  let explicitStart = false;
  let explicitEnd = false;
  let allowCompact = true;
  if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 3))) {
    explicitStart = true;
    const markerLine = state.line;
    state.position += 3;
    skipSeparationSpace(state, true);
    allowCompact = state.line > markerLine;
  } else if (hasDirectives) throwError(state, "directives end mark is expected");
  const documentEventIndex = state.events.length;
  if (!explicitStart && state.position === state.lineStart && state.input.charCodeAt(state.position) === 46 && testDocumentSeparator(state)) {
    state.position += 3;
    skipSeparationSpace(state, true);
    return;
  }
  addDocumentEvent(state, explicitStart, false);
  if (!parseNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, allowCompact, allowCompact)) addEmptyScalarEvent(state);
  skipSeparationSpace(state, true);
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    explicitEnd = state.input.charCodeAt(state.position) === 46;
    if (explicitEnd) {
      const markerLine = state.line;
      state.position += 3;
      skipSeparationSpace(state, true);
      if (state.line === markerLine && state.position < state.length) throwError(state, "end of the stream or a document separator is expected");
    }
  }
  const documentEvent = state.events[documentEventIndex];
  if (documentEvent?.type === EVENT_ID.DOCUMENT) documentEvent.explicitEnd = explicitEnd;
  addPopEvent(state);
  if (!explicitEnd && state.position < state.length && !testDocumentBoundary(state)) throwError(state, "end of the stream or a document separator is expected");
}
function parseEvents(input, options) {
  const length = input.length;
  const state = {
    ...DEFAULT_PARSER_OPTIONS,
    ...options,
    input: `${input}\0`,
    length,
    position: 0,
    line: 0,
    lineStart: 0,
    lineIndent: 0,
    firstTabInLine: -1,
    depth: 0,
    directives: [],
    tagHandlers: /* @__PURE__ */ Object.create(null),
    events: []
  };
  const nullpos = input.indexOf("\0");
  if (nullpos !== -1) YAMLException.throwAt(input, nullpos, "null byte is not allowed in input", state.filename);
  while (state.position < state.length) {
    skipByteOrderMark(state);
    skipSeparationSpace(state, true);
    if (state.position >= state.length) break;
    const documentStart = state.position;
    readDocument(state);
    if (state.position === documentStart)
      throwError(state, "can not read a document");
  }
  return state.events;
}
function loadDocuments(input, options = {}) {
  const opts = {
    ...DEFAULT_LOAD_OPTIONS,
    ...options
  };
  const source = String(input);
  const PARSER_OPT_KEYS = Object.keys(DEFAULT_PARSER_OPTIONS);
  const CONSTRUCTOR_OPT_KEYS = Object.keys(DEFAULT_CONSTRUCTOR_OPTIONS);
  return constructFromEvents(parseEvents(source, pick(opts, PARSER_OPT_KEYS)), {
    ...pick(opts, CONSTRUCTOR_OPT_KEYS),
    source
  });
}
function loadAll(input, iteratorOrOptions, options) {
  let iterator = null;
  if (typeof iteratorOrOptions === "function") iterator = iteratorOrOptions;
  else if (iteratorOrOptions !== null && typeof iteratorOrOptions === "object") options = iteratorOrOptions;
  const documents = loadDocuments(input, options);
  if (iterator === null) return documents;
  for (const document of documents) iterator(document);
}
function load(input, options) {
  const documents = loadDocuments(input, options);
  if (documents.length === 0) throw new YAMLException("expected a document, but the input is empty");
  if (documents.length === 1) return documents[0];
  throw new YAMLException("expected a single document in the stream, but found more");
}
function buildRepresentTypes(schema) {
  const defaultTags = new Set([
    schema.defaultScalarTag,
    schema.defaultSequenceTag,
    schema.defaultMappingTag
  ].filter((t) => t !== void 0));
  const implicitScalars = schema.implicitScalarTags;
  const explicitTags = schema.tags.filter((t) => !(t.nodeKind === "scalar" && t.implicit) && !defaultTags.has(t));
  const defaultTagsLast = schema.tags.filter((t) => defaultTags.has(t));
  return [
    ...implicitScalars.map((tag) => ({
      tag,
      implicitTag: true
    })),
    ...explicitTags.map((tag) => ({
      tag,
      implicitTag: false
    })),
    ...defaultTagsLast.map((tag) => ({
      tag,
      implicitTag: true
    }))
  ];
}
function matchTag(state, object) {
  for (let index = 0, length = state.representTypes.length; index < length; index += 1) {
    const { tag, implicitTag } = state.representTypes[index];
    if (tag.identify(object)) {
      let tagName;
      if (tag.matchByTagPrefix) tagName = tag.representTagName(object);
      else tagName = tag.tagName;
      return {
        tag,
        tagName,
        implicitTag
      };
    }
  }
  return null;
}
function build(state, object) {
  if (!state.noRefs && object !== null && typeof object === "object") {
    const existing = state.refs.get(object);
    if (existing) {
      if (existing.anchor === void 0) existing.anchor = `ref_${state.refCounter++}`;
      return {
        kind: "alias",
        anchor: existing.anchor
      };
    }
  }
  const matched = matchTag(state, object);
  if (!matched) {
    if (object === void 0) return INVALID;
    if (state.skipInvalid) return INVALID;
    throw new YAMLException(`unacceptable kind of an object to dump ${Object.prototype.toString.call(object)}`);
  }
  const { tag, tagName, implicitTag } = matched;
  const nodeTagName = implicitTag ? tagName : tagNameShort(tagName);
  if (tag.nodeKind === "scalar") return {
    kind: "scalar",
    tag: nodeTagName,
    tagged: !implicitTag,
    style: SCALAR_STYLE.PLAIN,
    value: tag.represent(object)
  };
  if (tag.nodeKind === "sequence") {
    const container = tag.represent(object);
    const node2 = {
      kind: "sequence",
      tag: nodeTagName,
      tagged: !implicitTag,
      style: COLLECTION_STYLE.BLOCK,
      items: []
    };
    if (!state.noRefs) state.refs.set(object, node2);
    for (let index = 0, length = container.length; index < length; index += 1) {
      let item = build(state, container[index]);
      if (item === INVALID && container[index] === void 0) item = build(state, null);
      if (item === INVALID) continue;
      node2.items.push(item);
    }
    return node2;
  }
  const map = tag.represent(object);
  const node = {
    kind: "mapping",
    tag: nodeTagName,
    tagged: !implicitTag,
    style: COLLECTION_STYLE.BLOCK,
    items: []
  };
  if (!state.noRefs) state.refs.set(object, node);
  for (const [objectKey, objectValue] of map) {
    const key = build(state, objectKey);
    if (key === INVALID) continue;
    const value = build(state, objectValue);
    if (value === INVALID) continue;
    node.items.push({
      key,
      value
    });
  }
  return node;
}
function jsToAst(input, schema, options = {}) {
  const root = build({
    representTypes: buildRepresentTypes(schema),
    noRefs: options.noRefs ?? false,
    skipInvalid: options.skipInvalid ?? false,
    refs: /* @__PURE__ */ new Map(),
    refCounter: 0
  }, input);
  return [{
    contents: root === INVALID ? null : root,
    directives: []
  }];
}
function visitNode(node, visitor, ctx) {
  const control = visitor(node, ctx);
  if (control === VISIT_BREAK) return true;
  if (control === VISIT_SKIP) return false;
  const depth = ctx.depth + 1;
  switch (node.kind) {
    case "sequence":
      for (const item of node.items) if (visitNode(item, visitor, {
        depth,
        parent: node,
        isKey: false
      })) return true;
      break;
    case "mapping":
      for (const { key, value } of node.items) {
        if (visitNode(key, visitor, {
          depth,
          parent: node,
          isKey: true
        })) return true;
        if (visitNode(value, visitor, {
          depth,
          parent: node,
          isKey: false
        })) return true;
      }
  }
  return false;
}
function visit(documents, visitor) {
  for (const doc of documents) if (doc.contents && visitNode(doc.contents, visitor, {
    depth: 0,
    parent: null,
    isKey: false
  })) return;
}
function hasBit(mask, bit) {
  return (mask & 1 << bit) !== 0;
}
function _preferredQuotedStyle(layout) {
  if (layout.presenterOptions.quoteStyle === "single" && hasBit(layout.allowedStylesMask, SCALAR_STYLE.SINGLE_QUOTED)) return SCALAR_STYLE.SINGLE_QUOTED;
  return SCALAR_STYLE.DOUBLE_QUOTED;
}
function applyQuoteFlowKeysOption(layout) {
  if (!layout.presenterOptions.quoteFlowKeys) return;
  if (!layout.isKey || !layout.flowOnly || layout.style !== SCALAR_STYLE.PLAIN) return;
  layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function doubleQuoteForInvisibles(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && /[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function doubleQuoteWhitespaceOnly(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && /^\s+$/.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function applyForceQuotesOption(layout) {
  if (!layout.presenterOptions.forceQuotes) return;
  if (layout.isKey || layout.style !== SCALAR_STYLE.PLAIN) return;
  if (layout.node.tag !== layout.presenterOptions.schema.defaultScalarTag.tagName) return;
  layout.style = layout.node.value.includes("\n") ? SCALAR_STYLE.DOUBLE_QUOTED : _preferredQuotedStyle(layout);
}
function tryLongOrMultilineAsBlock(layout) {
  if (layout.style !== SCALAR_STYLE.PLAIN || layout.isKey) return;
  const value = layout.node.value;
  const multiline = value.indexOf("\n") !== -1;
  if (!hasBit(layout.allowedStylesMask, SCALAR_STYLE.LITERAL_BLOCK)) {
    if (multiline) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
    return;
  }
  const w = layout.presenterOptions.lineWidth;
  if (w === -1) {
    if (multiline) layout.style = SCALAR_STYLE.LITERAL_BLOCK;
    return;
  }
  const availableWidth = Math.max(Math.min(w, 40), w - layout.shiftOfContent);
  let position = 0;
  let shouldFold = false;
  while (position <= value.length) {
    let lineEnd = value.length;
    const nextLineBreak = value.indexOf("\n", position);
    if (nextLineBreak !== -1) lineEnd = nextLineBreak;
    const line = value.slice(position, lineEnd);
    if (line.length > availableWidth && line[0] !== " " && / [^ \t]/.test(line)) shouldFold = true;
    if (nextLineBreak === -1) break;
    position = nextLineBreak + 1;
  }
  if (shouldFold) layout.style = SCALAR_STYLE.FOLDED_BLOCK;
  else if (multiline) layout.style = SCALAR_STYLE.LITERAL_BLOCK;
}
function quoteInvalidPlain(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && !hasBit(layout.allowedStylesMask, SCALAR_STYLE.PLAIN)) layout.style = _preferredQuotedStyle(layout);
}
function fallbackToDoubleQuoted(layout) {
  if (!hasBit(layout.allowedStylesMask, layout.style)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function setBit(mask, bit) {
  return mask | 1 << bit;
}
function canUsePlain(layout) {
  const str = layout.node.value;
  if (str !== "") {
    if (!(layout.isKey ? layout.flowOnly ? NS_PLAIN_FLOW_KEY : NS_PLAIN_BLOCK_KEY : layout.flowOnly ? NS_PLAIN_FLOW_IN : NS_PLAIN_FLOW_OUT).test(str)) return false;
    if (layout.shiftOfFirstLine === 0 && C_FORBIDDEN_FIRST_LINE.test(str)) return false;
    if (layout.shiftOfContent === 0) {
      const firstLineBreak = str.indexOf("\n");
      if (firstLineBreak !== -1) {
        const content = str.slice(firstLineBreak + 1);
        if (C_FORBIDDEN_CONTENT.test(content)) return false;
      }
    }
  }
  const resolvedTag = layout.presenterOptions.schema.resolveImplicitScalarTag(str).tag.tagName;
  if (!layout.node.tagged && resolvedTag !== layout.node.tag) return false;
  if (!layout.node.tagged && str === "=" && resolvedTag === layout.presenterOptions.schema.defaultScalarTag.tagName) return false;
  return true;
}
function canUseSingleQuoted(layout) {
  const str = layout.node.value;
  if (!(layout.isKey ? NB_SINGLE_ONE_LINE : NB_SINGLE_MULTI_LINE).test(str)) return false;
  if (/[ \t]\n|\n[ \t]/.test(str)) return false;
  if (!layout.isKey && layout.shiftOfContent === 0) {
    const firstLineBreak = str.indexOf("\n");
    if (firstLineBreak !== -1 && C_FORBIDDEN_CONTENT.test(str.slice(firstLineBreak + 1))) return false;
  }
  return true;
}
function canUseBlock(layout) {
  if (layout.flowOnly || !BLOCK_SCALAR_CONTENT.test(layout.node.value)) return false;
  const contentIndent = layout.shiftOfContent - layout.shiftOfParent;
  if (contentIndent < 1) return false;
  if (contentIndent > 9 && /^\n* /.test(layout.node.value)) return false;
  if (layout.shiftOfContent === 0 && C_FORBIDDEN_CONTENT.test(layout.node.value)) return false;
  return true;
}
function detectAllowedStyles(layout) {
  let mask = setBit(0, SCALAR_STYLE.DOUBLE_QUOTED);
  if (canUsePlain(layout)) mask = setBit(mask, SCALAR_STYLE.PLAIN);
  if (canUseSingleQuoted(layout)) mask = setBit(mask, SCALAR_STYLE.SINGLE_QUOTED);
  if (canUseBlock(layout)) mask = setBit(setBit(mask, SCALAR_STYLE.LITERAL_BLOCK), SCALAR_STYLE.FOLDED_BLOCK);
  layout.allowedStylesMask = mask;
}
function renderScalar(layout) {
  switch (layout.style) {
    case SCALAR_STYLE.PLAIN:
      return renderPlain(layout);
    case SCALAR_STYLE.SINGLE_QUOTED:
      return renderSingleQuoted(layout);
    case SCALAR_STYLE.LITERAL_BLOCK:
      return renderLiteralBlock(layout);
    case SCALAR_STYLE.FOLDED_BLOCK:
      return renderFoldedBlock(layout);
    case SCALAR_STYLE.DOUBLE_QUOTED:
      return renderDoubleQuoted(layout);
  }
}
function renderPlain(layout) {
  return encodeFlowBreaks(layout.node.value, layout.shiftOfContent);
}
function renderSingleQuoted(layout) {
  return `'${encodeFlowBreaks(layout.node.value, layout.shiftOfContent).replace(/'/g, "''")}'`;
}
function renderLiteralBlock(layout) {
  const value = layout.node.value;
  return "|" + blockHeader(value, layout.shiftOfParent, layout.shiftOfContent) + dropEndingNewline(indentString(value, layout.shiftOfContent));
}
function renderFoldedBlock(layout) {
  const value = layout.node.value;
  const w = layout.presenterOptions.lineWidth;
  let availableWidth = Infinity;
  if (w !== -1) availableWidth = Math.max(Math.min(w, 40), w - layout.shiftOfContent);
  return ">" + blockHeader(value, layout.shiftOfParent, layout.shiftOfContent) + dropEndingNewline(indentString(foldBlockScalar(value, availableWidth), layout.shiftOfContent));
}
function renderDoubleQuoted(layout) {
  return `"${escapeString(layout.node.value)}"`;
}
function encodeFlowBreaks(string, shiftOfContent) {
  let nextLF = string.indexOf("\n");
  if (nextLF === -1) return string;
  const pad = " ".repeat(shiftOfContent);
  let result = string.slice(0, nextLF);
  const lineRe = /(\n+)([^\n]*)/g;
  lineRe.lastIndex = nextLF;
  let match;
  while (match = lineRe.exec(string)) {
    const breaks = match[1].length;
    const line = match[2];
    result += "\n".repeat(breaks + 1) + pad + line;
  }
  return result;
}
function indentString(string, spaces) {
  const indent = " ".repeat(spaces);
  let position = 0;
  let result = "";
  const length = string.length;
  while (position < length) {
    let line;
    const next = string.indexOf("\n", position);
    if (next === -1) {
      line = string.slice(position);
      position = length;
    } else {
      line = string.slice(position, next + 1);
      position = next + 1;
    }
    if (line.length && line !== "\n") result += indent;
    result += line;
  }
  return result;
}
function needIndentIndicator(string) {
  return /^\n* /.test(string);
}
function blockHeader(string, shiftOfParent, shiftOfContent) {
  const indentIndicator = needIndentIndicator(string) ? String(shiftOfContent - shiftOfParent) : "";
  const clip = string[string.length - 1] === "\n";
  return `${indentIndicator}${clip && (string[string.length - 2] === "\n" || string === "\n") ? "+" : clip ? "" : "-"}
`;
}
function dropEndingNewline(string) {
  return string[string.length - 1] === "\n" ? string.slice(0, -1) : string;
}
function isMoreIndented(char) {
  return char === " " || char === "	";
}
function foldLine(line, width) {
  if (line === "" || isMoreIndented(line[0])) return line;
  const breakRe = / [^ \t]/g;
  let match;
  let start = 0;
  let end;
  let curr = 0;
  let next = 0;
  let result = "";
  while (match = breakRe.exec(line)) {
    next = match.index;
    if (next - start > width) {
      end = curr > start ? curr : next;
      result += `
${line.slice(start, end)}`;
      start = end + 1;
    }
    curr = next;
  }
  result += "\n";
  if (line.length - start > width && curr > start) result += `${line.slice(start, curr)}
${line.slice(curr + 1)}`;
  else result += line.slice(start);
  return result.slice(1);
}
function foldBlockScalar(string, width) {
  const lineRe = /(\n+)([^\n]*)/g;
  let nextLF = string.indexOf("\n");
  if (nextLF === -1) nextLF = string.length;
  lineRe.lastIndex = nextLF;
  let result = foldLine(string.slice(0, nextLF), width);
  let prevMoreIndented = string[0] === "\n" || isMoreIndented(string[0]);
  let moreIndented;
  let match;
  while (match = lineRe.exec(string)) {
    const prefix = match[1];
    const line = match[2];
    moreIndented = line !== "" && isMoreIndented(line[0]);
    result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? "\n" : "") + foldLine(line, width);
    prevMoreIndented = moreIndented;
  }
  return result;
}
function escapeCharacter(character) {
  switch (character) {
    case "\0":
      return "\\0";
    case "\x07":
      return "\\a";
    case "\b":
      return "\\b";
    case "	":
      return "\\t";
    case "\n":
      return "\\n";
    case "\v":
      return "\\v";
    case "\f":
      return "\\f";
    case "\r":
      return "\\r";
    case "\x1B":
      return "\\e";
    case '"':
      return '\\"';
    case "\\":
      return "\\\\";
    case "\x85":
      return "\\N";
    case "\xA0":
      return "\\_";
    case "\u2028":
      return "\\L";
    case "\u2029":
      return "\\P";
  }
  const code2 = character.charCodeAt(0);
  const hex = code2.toString(16).toUpperCase();
  if (code2 <= 255) return `\\x${"0".repeat(2 - hex.length)}${hex}`;
  return `\\u${"0".repeat(4 - hex.length)}${hex}`;
}
function escapeString(string) {
  return string.replace(CHARACTERS_TO_ESCAPE, escapeCharacter);
}
function nodeTagShort(node) {
  return node.tagged ? node.tag : tagNameShort(node.tag);
}
function createPresenterState(options) {
  const opts = {
    ...DEFAULT_PRESENTER_OPTIONS,
    ...options
  };
  if (opts.flowSkipColonSpace) opts.quoteFlowKeys = true;
  return {
    ...opts,
    defaultScalarTagName: opts.schema.defaultScalarTag.tagName,
    openEnded: false
  };
}
function generateNextLine(state, level) {
  return `
${" ".repeat(state.indent * level)}`;
}
function scalarLayout(state, node, parent, level, isKey, flowOnly) {
  return {
    node,
    parent,
    level,
    isKey,
    flowOnly,
    shiftOfParent: level === 0 ? -1 : state.indent * (level - 1),
    shiftOfContent: state.indent * Math.max(1, level),
    shiftOfFirstLine: level === 0 ? 0 : state.indent * level,
    presenterOptions: state,
    allowedStylesMask: 0,
    style: node.style
  };
}
function writeFlowSequence(state, level, node) {
  let result = "";
  for (let index = 0, length = node.items.length; index < length; index += 1) {
    const item = writeNode(state, level, node.items[index], node, {}).text;
    if (index > 0) result += `,${!state.flowSkipCommaSpace ? " " : ""}`;
    result += item;
  }
  const pad = state.flowBracketPadding && node.items.length > 0 ? " " : "";
  return `[${pad}${result}${pad}]`;
}
function writeBlockSequence(state, level, node, compact) {
  let result = "";
  for (let index = 0, length = node.items.length; index < length; index += 1) {
    const item = writeNode(state, level + 1, node.items[index], node, {
      block: true,
      compact: state.seqInlineFirst,
      isblockseq: true
    }).text;
    if (!compact || result !== "") result += generateNextLine(state, level);
    if (item === "" || CHAR_LINE_FEED === item.charCodeAt(0)) result += "-";
    else result += "- ";
    result += item;
  }
  return result;
}
function writeFlowMapping(state, level, node) {
  let result = "";
  for (const { key, value } of node.items) {
    let pairBuffer = "";
    if (result !== "") pairBuffer += `,${!state.flowSkipCommaSpace ? " " : ""}`;
    const keyRender = writeNode(state, level, key, node, { iskey: true });
    const keyText = keyRender.text;
    const valueText = writeNode(state, level, value, node, {}).text;
    const sep = state.flowSkipColonSpace || valueText === "" ? "" : " ";
    const keyIsBareProps = key.kind === "scalar" && keyRender.noBody && (key.tagged || key.anchor !== void 0);
    const keyColonSep = key.kind === "alias" || keyIsBareProps ? " " : "";
    pairBuffer += `${keyText}${keyColonSep}:${sep}${valueText}`;
    result += pairBuffer;
  }
  const pad = state.flowBracketPadding && result !== "" ? " " : "";
  return `{${pad}${result}${pad}}`;
}
function writeBlockMapping(state, level, node, compact) {
  let result = "";
  for (let index = 0, length = node.items.length; index < length; index += 1) {
    let pairBuffer = "";
    if (!compact || result !== "") pairBuffer += generateNextLine(state, level);
    const { key, value } = node.items[index];
    const keyIsBlock = (key.kind === "mapping" || key.kind === "sequence") && key.style === COLLECTION_STYLE.BLOCK && key.items.length !== 0 || key.kind === "scalar" && (key.style === SCALAR_STYLE.LITERAL_BLOCK || key.style === SCALAR_STYLE.FOLDED_BLOCK);
    const keyRender = keyIsBlock ? writeNode(state, level + 1, key, node, {
      block: true,
      compact: true,
      isblockseq: !cannotBeCompact(state, key, level + 1)
    }) : writeNode(state, level + 1, key, node, {
      block: true,
      compact: true,
      iskey: true
    });
    const keyText = keyRender.text;
    const keyHasLineBreak = key.kind === "scalar" && key.value.indexOf("\n") !== -1;
    const keyIsTooLong = keyText.length > 1024 && /^[\s\S]{1025}/u.test(keyText);
    const explicitPair = keyIsBlock || keyHasLineBreak || keyIsTooLong;
    if (explicitPair) {
      if (keyText && CHAR_LINE_FEED === keyText.charCodeAt(0)) pairBuffer += "?";
      else pairBuffer += "? ";
    }
    pairBuffer += keyText;
    if (explicitPair) pairBuffer += generateNextLine(state, level);
    const valueText = writeNode(state, level + 1, value, node, {
      block: true,
      compact: explicitPair,
      isblockseq: explicitPair && !cannotBeCompact(state, value, level + 1)
    }).text;
    const keyIsBareProps = key.kind === "scalar" && keyRender.noBody && (key.tagged || key.anchor !== void 0);
    const keyColonSep = !explicitPair && (key.kind === "alias" || keyIsBareProps) ? " " : "";
    if (valueText === "" || CHAR_LINE_FEED === valueText.charCodeAt(0)) pairBuffer += `${keyColonSep}:`;
    else pairBuffer += `${keyColonSep}: `;
    pairBuffer += valueText;
    result += pairBuffer;
  }
  return result;
}
function cannotBeCompact(state, node, level) {
  if (node.kind === "alias") return true;
  return node.tagged || node.anchor !== void 0 || state.indent < 2 && level > 0;
}
function writeNode(state, level, node, parent, ctx) {
  if (node.kind === "alias") {
    state.openEnded = false;
    return {
      text: `*${node.anchor}`,
      noBody: false
    };
  }
  const { block = false, iskey = false, isblockseq = false } = ctx;
  let compact = ctx.compact ?? false;
  const hasAnchor = node.anchor !== void 0;
  if (cannotBeCompact(state, node, level)) compact = false;
  let body;
  let shouldPrintTag = node.tagged;
  const useBlockCollection = block && (node.kind === "mapping" || node.kind === "sequence") && node.style === COLLECTION_STYLE.BLOCK && node.items.length !== 0;
  if (node.kind === "mapping") {
    if (useBlockCollection) body = writeBlockMapping(state, level, node, compact);
    else body = writeFlowMapping(state, level, node);
  } else if (node.kind === "sequence") {
    if (useBlockCollection) {
      if (state.seqNoIndent && !isblockseq && level > 0) body = writeBlockSequence(state, level - 1, node, compact);
      else body = writeBlockSequence(state, level, node, compact);
    } else body = writeFlowSequence(state, level, node);
  } else {
    const layout = scalarLayout(state, node, parent, level, iskey, !block);
    detectAllowedStyles(layout);
    for (const rule of state.scalarStyleRules) rule(layout);
    body = renderScalar(layout);
    state.openEnded = (layout.style === SCALAR_STYLE.LITERAL_BLOCK || layout.style === SCALAR_STYLE.FOLDED_BLOCK) && (node.value === "\n" || node.value.endsWith("\n\n"));
    shouldPrintTag = node.tagged || body === "" && layout.flowOnly && parent?.kind === "sequence" && !hasAnchor || layout.style !== SCALAR_STYLE.PLAIN && node.tag !== state.defaultScalarTagName;
  }
  if ((node.kind === "mapping" || node.kind === "sequence") && !useBlockCollection) state.openEnded = false;
  if (useBlockCollection && compact && level > 0 && state.indent > 2) body = `${" ".repeat(state.indent - 2)}${body}`;
  const noBody = body === "";
  let text = body;
  if (shouldPrintTag || hasAnchor) {
    const props = [];
    const tag = shouldPrintTag ? nodeTagShort(node) : null;
    const anchor = hasAnchor ? `&${node.anchor}` : null;
    if (state.tagBeforeAnchor) {
      if (tag !== null) props.push(tag);
      if (anchor !== null) props.push(anchor);
    } else {
      if (anchor !== null) props.push(anchor);
      if (tag !== null) props.push(tag);
    }
    const sep = body === "" || body.charCodeAt(0) === CHAR_LINE_FEED ? "" : " ";
    text = `${props.join(" ")}${sep}${body}`;
  }
  return {
    text,
    noBody
  };
}
function rootStartsOwnLine(node) {
  return (node.kind === "sequence" || node.kind === "mapping") && node.style === COLLECTION_STYLE.BLOCK && node.items.length !== 0 && !node.tagged && node.anchor === void 0;
}
function writeDocumentDirectives(doc) {
  let result = "";
  for (const directive of doc.directives) {
    if (directive.kind === "yaml") {
      result += `%YAML ${directive.version}
`;
      continue;
    }
    const { handle, prefix } = directive;
    result += `%TAG ${handle} ${prefix}
`;
  }
  return result;
}
function present(documents, options) {
  const state = createPresenterState(options);
  let result = "";
  let previousEnded = false;
  for (let index = 0; index < documents.length; index += 1) {
    const doc = documents[index];
    state.openEnded = false;
    const directives = writeDocumentDirectives(doc);
    const hasDirectives = directives !== "";
    const marker = doc.explicitStart || hasDirectives || index > 0 && !previousEnded;
    result += directives;
    if (doc.contents === null) {
      if (marker) result += "---\n";
    } else if (marker) {
      const body = writeNode(state, 0, doc.contents, null, {
        block: true,
        compact: true
      }).text;
      const sep = body === "" ? "" : hasDirectives || rootStartsOwnLine(doc.contents) ? "\n" : " ";
      result += `---${sep}${body}
`;
    } else result += writeNode(state, 0, doc.contents, null, {
      block: true,
      compact: true
    }).text + "\n";
    previousEnded = doc.explicitEnd || state.openEnded;
    if (previousEnded) result += "...\n";
  }
  return result;
}
function defaultCompareFn(a, b) {
  const x = String(a);
  const y = String(b);
  if (x < y) return -1;
  if (x > y) return 1;
  return 0;
}
function dump(input, options = {}) {
  const opts = {
    ...DEFAULT_DUMP_OPTIONS,
    ...options
  };
  const documents = jsToAst(input, opts.schema, {
    noRefs: opts.noRefs,
    skipInvalid: opts.skipInvalid
  });
  if (opts.flowLevel >= 0) visit(documents, (node, ctx) => {
    if (ctx.depth < opts.flowLevel) return;
    if (node.kind === "sequence" || node.kind === "mapping") node.style = COLLECTION_STYLE.FLOW;
    return VISIT_SKIP;
  });
  if (opts.sortKeys) {
    const compareFn = opts.sortKeys === true ? defaultCompareFn : opts.sortKeys;
    visit(documents, (node) => {
      if (node.kind !== "mapping") return;
      node.items.sort((a, b) => compareFn(a.key.kind === "scalar" ? a.key.value : "", b.key.kind === "scalar" ? b.key.value : ""));
    });
  }
  opts.transform(documents);
  return present(documents, {
    ...pick(opts, Object.keys(DEFAULT_PRESENTER_OPTIONS)),
    schema: opts.schema
  });
}
function eventPosition(event) {
  if ("tagStart" in event && event.tagStart !== NO_RANGE) return event.tagStart;
  if ("anchorStart" in event && event.anchorStart !== NO_RANGE) return event.anchorStart;
  if ("valueStart" in event && event.valueStart !== NO_RANGE) return event.valueStart;
  if ("start" in event) return event.start;
  return 0;
}
function rawTag(state, event) {
  return event.tagStart === NO_RANGE ? "" : state.source.slice(event.tagStart, event.tagEnd);
}
function anchorName(state, event) {
  return event.anchorStart === NO_RANGE ? void 0 : state.source.slice(event.anchorStart, event.anchorEnd);
}
function buildScalar(state, event) {
  const value = getScalarValue(state.source, event);
  const raw = rawTag(state, event);
  let tag;
  let tagged = false;
  if (raw !== "") {
    tagged = true;
    tag = raw;
  } else if (event.style === SCALAR_STYLE.PLAIN) tag = state.schema.resolveImplicitScalarTag(value).tag.tagName;
  else tag = state.schema.defaultScalarTag.tagName;
  return {
    kind: "scalar",
    tag,
    tagged,
    style: event.style,
    anchor: anchorName(state, event),
    value
  };
}
function buildCollection(state, event, defaultTagName) {
  const raw = rawTag(state, event);
  let tag;
  let tagged = false;
  if (raw === "") tag = defaultTagName;
  else {
    tag = raw;
    tagged = true;
  }
  return {
    tag,
    tagged,
    style: event.style,
    anchor: anchorName(state, event)
  };
}
function addNode(state, node) {
  const frame = state.frames[state.frames.length - 1];
  if (frame.kind === "document") frame.doc.contents = node;
  else if (frame.kind === "sequence") frame.node.items.push(node);
  else if (frame.key) {
    frame.node.items.push({
      key: frame.key,
      value: node
    });
    frame.key = null;
  } else frame.key = node;
}
function eventsToAst(events, options) {
  const state = {
    source: options.source,
    schema: options.schema,
    eventIndex: 0,
    position: 0,
    frames: [],
    documents: []
  };
  while (state.eventIndex < events.length) {
    const event = events[state.eventIndex++];
    state.position = eventPosition(event);
    switch (event.type) {
      case EVENT_ID.DOCUMENT: {
        const doc = {
          contents: null,
          explicitStart: event.explicitStart,
          explicitEnd: event.explicitEnd,
          directives: event.directives
        };
        state.frames.push({
          kind: "document",
          doc
        });
        break;
      }
      case EVENT_ID.SCALAR:
        addNode(state, buildScalar(state, event));
        break;
      case EVENT_ID.SEQUENCE: {
        const { tag, tagged, style, anchor } = buildCollection(state, event, "tag:yaml.org,2002:seq");
        const node = {
          kind: "sequence",
          tag,
          tagged,
          style,
          anchor,
          items: []
        };
        state.frames.push({
          kind: "sequence",
          node
        });
        break;
      }
      case EVENT_ID.MAPPING: {
        const { tag, tagged, style, anchor } = buildCollection(state, event, "tag:yaml.org,2002:map");
        const node = {
          kind: "mapping",
          tag,
          tagged,
          style,
          anchor,
          items: []
        };
        state.frames.push({
          kind: "mapping",
          node,
          key: null
        });
        break;
      }
      case EVENT_ID.ALIAS:
        addNode(state, {
          kind: "alias",
          anchor: state.source.slice(event.anchorStart, event.anchorEnd)
        });
        break;
      case EVENT_ID.POP: {
        const frame = state.frames.pop();
        if (frame.kind === "mapping" && frame.key) throw new Error("incomplete mapping pair in event stream");
        if (frame.kind === "document") state.documents.push(frame.doc);
        else addNode(state, frame.node);
        break;
      }
    }
  }
  return state.documents;
}
var NOT_RESOLVED, strTag, NULL_VALUES$1, nullCoreTag, nullJsonTag, NULL_VALUES, nullYaml11Tag, TRUE_VALUES$2, FALSE_VALUES$2, boolCoreTag, TRUE_VALUES$1, FALSE_VALUES$1, boolJsonTag, TRUE_VALUES, FALSE_VALUES, boolYaml11Tag, YAML_INTEGER_IMPLICIT_PATTERN$1, YAML_INTEGER_EXPLICIT_PATTERN$1, intCoreTag, YAML_INTEGER_IMPLICIT_PATTERN, YAML_INTEGER_EXPLICIT_PATTERN, intJsonTag, YAML_INTEGER_PATTERN, intYaml11Tag, YAML_FLOAT_PATTERN$1, YAML_FLOAT_SPECIAL_PATTERN$1, floatCoreTag, YAML_FLOAT_IMPLICIT_PATTERN, YAML_FLOAT_EXPLICIT_PATTERN, floatJsonTag, YAML_FLOAT_PATTERN, YAML_FLOAT_SPECIAL_PATTERN, floatYaml11Tag, mergeTag, BASE64_PATTERN, binaryTag, YAML_DATE_REGEXP, YAML_TIMESTAMP_REGEXP, timestampTag, seqTag, omapTag, pairsTag, mapTag, setTag, Schema, FAILSAFE_SCHEMA, JSON_SCHEMA, CORE_SCHEMA, YAML11_SCHEMA, DUMP_SCHEMA, realMapTag, legacyMapTag, DEFAULT_SNIPPET_OPTIONS, YAMLException, EVENT_ID, SCALAR_STYLE, COLLECTION_STYLE, CHOMPING_MODE, NO_RANGE$3, simpleEscapeCheck, simpleEscapeMap, DEFAULT_TAG_HANDLERS, TAG_SUFFIX_CHARS, TAG_URI_CHARS, HEX, NO_RANGE$2, MERGE_TAG_NAME, DEFAULT_CONSTRUCTOR_OPTIONS, NO_RANGE$1, HAS_OWN, CONTEXT_FLOW_IN, CONTEXT_FLOW_OUT, CONTEXT_BLOCK_IN, CONTEXT_BLOCK_OUT, PATTERN_NON_PRINTABLE, PATTERN_FLOW_INDICATORS, PATTERN_TAG_HANDLE, NS_URI_CHAR, NS_TAG_CHAR, PATTERN_TAG_URI, PATTERN_TAG_SUFFIX, PATTERN_TAG_PREFIX, DEFAULT_PARSER_OPTIONS, DEFAULT_LOAD_OPTIONS, INVALID, VISIT_BREAK, VISIT_SKIP, DEFAULT_SCALAR_STYLE_RULES, SRC_C_PRINTABLE, SRC_B_CHAR, SRC_C_BYTE_ORDER_MARK, SRC_S_WHITE, SRC_NB_CHAR, SRC_NS_CHAR, SRC_NB_JSON, SRC_C_INDICATOR, SRC_C_FLOW_INDICATOR, SRC_NS_PLAIN_SAFE_FLOW_OUT, SRC_NS_PLAIN_SAFE_FLOW_IN, SRC_NS_PLAIN_FIRST_FLOW_OUT, SRC_NS_PLAIN_FIRST_FLOW_IN, SRC_NS_PLAIN_CHAR_FLOW_OUT, SRC_NS_PLAIN_CHAR_FLOW_IN, SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT, SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN, SRC_NS_PLAIN_ONE_LINE_FLOW_OUT, SRC_NS_PLAIN_ONE_LINE_FLOW_IN, SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY, SRC_NS_PLAIN_ONE_LINE_FLOW_KEY, SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT, SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN, SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT, SRC_NS_PLAIN_MULTI_LINE_FLOW_IN, NS_PLAIN_FLOW_OUT, NS_PLAIN_FLOW_IN, NS_PLAIN_BLOCK_KEY, NS_PLAIN_FLOW_KEY, NB_SINGLE_ONE_LINE, NB_SINGLE_MULTI_LINE, BLOCK_SCALAR_CONTENT, C_FORBIDDEN_FIRST_LINE, C_FORBIDDEN_CONTENT, CHARACTERS_TO_ESCAPE, CHAR_LINE_FEED, DEFAULT_PRESENTER_OPTIONS, DEFAULT_DUMP_OPTIONS, NO_RANGE, EVENT_DOCUMENT, EVENT_SEQUENCE, EVENT_MAPPING, EVENT_SCALAR, EVENT_ALIAS, EVENT_POP, SCALAR_STYLE_PLAIN, SCALAR_STYLE_SINGLE_QUOTED, SCALAR_STYLE_DOUBLE_QUOTED, SCALAR_STYLE_LITERAL_BLOCK, SCALAR_STYLE_FOLDED_BLOCK, COLLECTION_STYLE_BLOCK, COLLECTION_STYLE_FLOW, CHOMPING_CLIP, CHOMPING_STRIP, CHOMPING_KEEP;
var init_js_yaml = __esm({
  "../../../eaglekit/node_modules/.pnpm/js-yaml@5.5.0/node_modules/js-yaml/dist/js-yaml.mjs"() {
    NOT_RESOLVED = /* @__PURE__ */ Symbol("NOT_RESOLVED");
    strTag = defineScalarTag("tag:yaml.org,2002:str", {
      resolve: (source) => source,
      identify: (data) => typeof data === "string"
    });
    NULL_VALUES$1 = [
      "",
      "~",
      "null",
      "Null",
      "NULL"
    ];
    nullCoreTag = defineScalarTag("tag:yaml.org,2002:null", {
      implicit: true,
      implicitFirstChars: [
        "",
        "~",
        "n",
        "N"
      ],
      resolve: (source) => {
        if (NULL_VALUES$1.indexOf(source) !== -1) return null;
        return NOT_RESOLVED;
      },
      identify: (object) => object === null,
      represent: () => "null"
    });
    nullJsonTag = defineScalarTag("tag:yaml.org,2002:null", {
      implicit: true,
      implicitFirstChars: ["n"],
      resolve: (source, isExplicit) => {
        if (source === "null" || isExplicit && source === "") return null;
        return NOT_RESOLVED;
      },
      identify: (object) => object === null,
      represent: () => "null"
    });
    NULL_VALUES = [
      "",
      "~",
      "null",
      "Null",
      "NULL"
    ];
    nullYaml11Tag = defineScalarTag("tag:yaml.org,2002:null", {
      implicit: true,
      implicitFirstChars: [
        "",
        "~",
        "n",
        "N"
      ],
      resolve: (source) => {
        if (NULL_VALUES.indexOf(source) !== -1) return null;
        return NOT_RESOLVED;
      },
      identify: (object) => object === null,
      represent: () => "null"
    });
    TRUE_VALUES$2 = [
      "true",
      "True",
      "TRUE"
    ];
    FALSE_VALUES$2 = [
      "false",
      "False",
      "FALSE"
    ];
    boolCoreTag = defineScalarTag("tag:yaml.org,2002:bool", {
      implicit: true,
      implicitFirstChars: [
        "t",
        "T",
        "f",
        "F"
      ],
      resolve: (source) => {
        if (TRUE_VALUES$2.indexOf(source) !== -1) return true;
        if (FALSE_VALUES$2.indexOf(source) !== -1) return false;
        return NOT_RESOLVED;
      },
      identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
      represent: (object) => object ? "true" : "false"
    });
    TRUE_VALUES$1 = ["true"];
    FALSE_VALUES$1 = ["false"];
    boolJsonTag = defineScalarTag("tag:yaml.org,2002:bool", {
      implicit: true,
      implicitFirstChars: ["t", "f"],
      resolve: (source) => {
        if (TRUE_VALUES$1.indexOf(source) !== -1) return true;
        if (FALSE_VALUES$1.indexOf(source) !== -1) return false;
        return NOT_RESOLVED;
      },
      identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
      represent: (object) => object ? "true" : "false"
    });
    TRUE_VALUES = [
      "true",
      "True",
      "TRUE",
      "y",
      "Y",
      "yes",
      "Yes",
      "YES",
      "on",
      "On",
      "ON"
    ];
    FALSE_VALUES = [
      "false",
      "False",
      "FALSE",
      "n",
      "N",
      "no",
      "No",
      "NO",
      "off",
      "Off",
      "OFF"
    ];
    boolYaml11Tag = defineScalarTag("tag:yaml.org,2002:bool", {
      implicit: true,
      implicitFirstChars: [
        "y",
        "Y",
        "n",
        "N",
        "t",
        "T",
        "f",
        "F",
        "o",
        "O"
      ],
      resolve: (source) => {
        if (TRUE_VALUES.indexOf(source) !== -1) return true;
        if (FALSE_VALUES.indexOf(source) !== -1) return false;
        return NOT_RESOLVED;
      },
      identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
      represent: (object) => object ? "true" : "false"
    });
    YAML_INTEGER_IMPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
    YAML_INTEGER_EXPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
    intCoreTag = defineScalarTag("tag:yaml.org,2002:int", {
      implicit: true,
      implicitFirstChars: [
        "-",
        "+",
        ..."0123456789"
      ],
      resolve: resolveYamlInteger$2,
      identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
      represent: (object) => object.toString(10)
    });
    YAML_INTEGER_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)$");
    YAML_INTEGER_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
    intJsonTag = defineScalarTag("tag:yaml.org,2002:int", {
      implicit: true,
      implicitFirstChars: ["-", ..."0123456789"],
      resolve: resolveYamlInteger$1,
      identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
      represent: (object) => object.toString(10)
    });
    YAML_INTEGER_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");
    intYaml11Tag = defineScalarTag("tag:yaml.org,2002:int", {
      implicit: true,
      implicitFirstChars: [
        "-",
        "+",
        ..."0123456789"
      ],
      resolve: resolveYamlInteger,
      identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
      represent: (object) => object.toString(10)
    });
    YAML_FLOAT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
    YAML_FLOAT_SPECIAL_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
    floatCoreTag = defineScalarTag("tag:yaml.org,2002:float", {
      implicit: true,
      implicitFirstChars: [
        "-",
        "+",
        ".",
        ..."0123456789"
      ],
      resolve: resolveYamlFloat$2,
      identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
      represent: representYamlFloat$2
    });
    YAML_FLOAT_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$");
    YAML_FLOAT_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
    floatJsonTag = defineScalarTag("tag:yaml.org,2002:float", {
      implicit: true,
      implicitFirstChars: ["-", ..."0123456789"],
      resolve: resolveYamlFloat$1,
      identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
      represent: representYamlFloat$1
    });
    YAML_FLOAT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
    YAML_FLOAT_SPECIAL_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
    floatYaml11Tag = defineScalarTag("tag:yaml.org,2002:float", {
      implicit: true,
      implicitFirstChars: [
        "-",
        "+",
        ".",
        ..."0123456789"
      ],
      resolve: resolveYamlFloat,
      identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
      represent: representYamlFloat
    });
    mergeTag = defineScalarTag("tag:yaml.org,2002:merge", {
      implicit: true,
      implicitFirstChars: ["<"],
      resolve: (source, isExplicit) => {
        if (source === "<<" || isExplicit && source === "") return "<<";
        return NOT_RESOLVED;
      },
      identify: () => false
    });
    BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
    binaryTag = defineScalarTag("tag:yaml.org,2002:binary", {
      resolve: resolveYamlBinary,
      identify: (object) => Object.prototype.toString.call(object) === "[object Uint8Array]",
      represent: representYamlBinary
    });
    YAML_DATE_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$");
    YAML_TIMESTAMP_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");
    timestampTag = defineScalarTag("tag:yaml.org,2002:timestamp", {
      implicit: true,
      implicitFirstChars: [..."0123456789"],
      resolve: resolveYamlTimestamp,
      identify: (object) => object instanceof Date,
      represent: (object) => object.toISOString()
    });
    seqTag = defineSequenceTag("tag:yaml.org,2002:seq", {
      create: () => [],
      addItem: (container, item) => {
        container.push(item);
      },
      identify: Array.isArray
    });
    omapTag = defineSequenceTag("tag:yaml.org,2002:omap", {
      create: () => ({
        list: [],
        seen: /* @__PURE__ */ new Set()
      }),
      addItem: (carrier, item) => {
        let key;
        if (item instanceof Map) {
          if (item.size !== 1) return "cannot resolve an ordered map item";
          key = item.keys().next().value;
        } else if (isPlainObject(item)) {
          const itemKeys = Object.keys(item);
          if (itemKeys.length !== 1) return "cannot resolve an ordered map item";
          key = itemKeys[0];
        } else return "cannot resolve an ordered map item";
        if (carrier.seen.has(key)) return "duplicate key in ordered map";
        carrier.seen.add(key);
        carrier.list.push(item);
        return "";
      },
      finalize: (carrier) => carrier.list,
      identify: () => false
    });
    pairsTag = defineSequenceTag("tag:yaml.org,2002:pairs", {
      create: () => [],
      addItem: (container, item) => {
        if (item instanceof Map) {
          if (item.size !== 1) return "cannot resolve a pairs item";
          container.push(item.entries().next().value);
          return "";
        }
        if (Object.prototype.toString.call(item) !== "[object Object]") return "cannot resolve a pairs item";
        const object = item;
        const keys = Object.keys(object);
        if (keys.length !== 1) return "cannot resolve a pairs item";
        container.push([keys[0], object[keys[0]]]);
        return "";
      },
      identify: () => false
    });
    mapTag = defineMappingTag("tag:yaml.org,2002:map", {
      create: () => ({}),
      identify: isPlainObject,
      represent: (o) => {
        const map = /* @__PURE__ */ new Map();
        for (const key of Object.keys(o)) map.set(key, o[key]);
        return map;
      },
      addPair: (container, key, value) => {
        if (key !== null && typeof key === "object") return "object-based map does not support complex keys";
        const normalizedKey = String(key);
        if (normalizedKey === "__proto__") Object.defineProperty(container, normalizedKey, {
          value,
          enumerable: true,
          configurable: true,
          writable: true
        });
        else container[normalizedKey] = value;
        return "";
      },
      has: (container, key) => {
        if (key !== null && typeof key === "object") return false;
        return Object.prototype.hasOwnProperty.call(container, String(key));
      },
      keys: (container) => Object.keys(container),
      get: (container, key) => {
        const normalizedKey = String(key);
        if (!Object.prototype.hasOwnProperty.call(container, normalizedKey)) return null;
        return container[normalizedKey];
      }
    });
    setTag = defineMappingTag("tag:yaml.org,2002:set", {
      create: () => /* @__PURE__ */ new Set(),
      identify: (data) => data instanceof Set,
      represent: (data) => {
        const map = /* @__PURE__ */ new Map();
        for (const key of data) map.set(key, null);
        return map;
      },
      addPair: (container, key, value) => {
        if (value !== null) return "cannot resolve a set item";
        container.add(key);
        return "";
      },
      has: (container, key) => container.has(key),
      keys: (container) => container.keys(),
      get: () => null
    });
    Schema = class Schema2 {
      tags;
      /** @internal */
      implicitScalarTags;
      /**
      * Dispatch implicit scalar resolvers by `source.charAt(0)`. Each bucket holds
      * the resolvers that may match that key, in schema order; a key absent from
      * the map uses
      * {@link Schema.implicitScalarAnyFirstChar}
      * (resolvers that declared no first-char constraint, so they apply to any
      * first character).
      */
      implicitScalarByFirstChar;
      implicitScalarAnyFirstChar;
      /**
      * The default scalar tag (`!!str`), resolved once so the composer's fallback
      * for unresolved plain scalars avoids a keyed lookup per scalar.
      *
      * @internal
      */
      defaultScalarTag;
      /**
      * The default container tags (`!!seq` / `!!map`), used by the dumper: when a
      * value is identified by its default tag, the tag is implicit and not
      * printed. Undefined if the schema does not define them (then such values
      * can't be dumped).
      *
      * @internal
      */
      defaultSequenceTag;
      /** @internal */
      defaultMappingTag;
      exact;
      prefix;
      constructor(tags) {
        const compiledTags = compileTags(tags);
        const implicitScalarTags = [];
        const exact = createTagDefinitionMap();
        const prefix = createTagDefinitionListMap();
        for (const tag of compiledTags) {
          if (tag.nodeKind === "scalar" && tag.implicit) {
            if (tag.matchByTagPrefix) throw new Error("Implicit scalar tags cannot match by tag prefix");
            implicitScalarTags.push(tag);
          }
          switch (tag.nodeKind) {
            case "scalar":
              if (tag.matchByTagPrefix) prefix.scalar.push(tag);
              else exact.scalar[tag.tagName] = tag;
              break;
            case "sequence":
              if (tag.matchByTagPrefix) prefix.sequence.push(tag);
              else exact.sequence[tag.tagName] = tag;
              break;
            case "mapping":
              if (tag.matchByTagPrefix) prefix.mapping.push(tag);
              else exact.mapping[tag.tagName] = tag;
          }
        }
        const implicitScalarAnyFirstChar = implicitScalarTags.filter((tag) => tag.implicitFirstChars === null);
        const keys = /* @__PURE__ */ new Set();
        for (const tag of implicitScalarTags) if (tag.implicitFirstChars !== null) for (const key of tag.implicitFirstChars) keys.add(key);
        const implicitScalarByFirstChar = /* @__PURE__ */ new Map();
        for (const key of keys) implicitScalarByFirstChar.set(key, implicitScalarTags.filter((tag) => tag.implicitFirstChars === null || tag.implicitFirstChars.indexOf(key) !== -1));
        const defaultScalarTag = exact.scalar["tag:yaml.org,2002:str"];
        if (!defaultScalarTag) throw new Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");
        this.tags = compiledTags;
        this.implicitScalarTags = implicitScalarTags;
        this.implicitScalarByFirstChar = implicitScalarByFirstChar;
        this.implicitScalarAnyFirstChar = implicitScalarAnyFirstChar;
        this.defaultScalarTag = defaultScalarTag;
        this.defaultSequenceTag = exact.sequence["tag:yaml.org,2002:seq"];
        this.defaultMappingTag = exact.mapping["tag:yaml.org,2002:map"];
        this.exact = exact;
        this.prefix = prefix;
      }
      /** @internal */
      lookupScalarTag(tagName) {
        const exactTag = this.exact.scalar[tagName];
        if (exactTag) return exactTag;
        for (const tag of this.prefix.scalar) if (tagName.startsWith(tag.tagName)) return tag;
      }
      /** @internal */
      lookupSequenceTag(tagName) {
        const exactTag = this.exact.sequence[tagName];
        if (exactTag) return exactTag;
        for (const tag of this.prefix.sequence) if (tagName.startsWith(tag.tagName)) return tag;
      }
      /** @internal */
      lookupMappingTag(tagName) {
        const exactTag = this.exact.mapping[tagName];
        if (exactTag) return exactTag;
        for (const tag of this.prefix.mapping) if (tagName.startsWith(tag.tagName)) return tag;
      }
      /** @internal */
      resolveImplicitScalarTag(source) {
        const candidates = this.implicitScalarByFirstChar.get(source.charAt(0)) ?? this.implicitScalarAnyFirstChar;
        for (const tag2 of candidates) {
          const value = tag2.resolve(source, false, tag2.tagName);
          if (value !== NOT_RESOLVED) return {
            value,
            tag: tag2
          };
        }
        const tag = this.defaultScalarTag;
        return {
          value: tag.resolve(source, false, tag.tagName),
          tag
        };
      }
      /**
      * Creates a new schema with the specified tags added. If a tag already
      * exists, it is replaced by the specified tag.
      *
      * @example
      *
      * ```javascript
      * import { CORE_SCHEMA, mergeTag, realMapTag } from 'js-yaml'
      *
      * const schema = CORE_SCHEMA.withTags(mergeTag, realMapTag)
      * ```
      */
      withTags(...tags) {
        let flatTags = [];
        for (const tag of tags) flatTags = flatTags.concat(tag);
        return new Schema2([...this.tags, ...flatTags]);
      }
    };
    FAILSAFE_SCHEMA = new Schema([
      strTag,
      seqTag,
      mapTag
    ]);
    JSON_SCHEMA = new Schema([
      ...FAILSAFE_SCHEMA.tags,
      nullJsonTag,
      boolJsonTag,
      intJsonTag,
      floatJsonTag
    ]);
    CORE_SCHEMA = new Schema([
      ...FAILSAFE_SCHEMA.tags,
      nullCoreTag,
      boolCoreTag,
      intCoreTag,
      floatCoreTag
    ]);
    YAML11_SCHEMA = new Schema([
      ...FAILSAFE_SCHEMA.tags,
      nullYaml11Tag,
      boolYaml11Tag,
      intYaml11Tag,
      floatYaml11Tag,
      timestampTag,
      mergeTag,
      binaryTag,
      omapTag,
      pairsTag,
      setTag
    ]);
    DUMP_SCHEMA = YAML11_SCHEMA.withTags({
      ...intYaml11Tag,
      resolve: (source, isExplicit, tagName) => {
        const result = intYaml11Tag.resolve(source, isExplicit, tagName);
        return result === NOT_RESOLVED ? intCoreTag.resolve(source, isExplicit, tagName) : result;
      }
    }, {
      ...floatYaml11Tag,
      resolve: (source, isExplicit, tagName) => {
        const result = floatYaml11Tag.resolve(source, isExplicit, tagName);
        return result === NOT_RESOLVED ? floatCoreTag.resolve(source, isExplicit, tagName) : result;
      }
    });
    realMapTag = defineMappingTag("tag:yaml.org,2002:map", {
      create: () => /* @__PURE__ */ new Map(),
      addPair: (container, key, value) => {
        container.set(key, value);
        return "";
      },
      has: (container, key) => container.has(key),
      keys: (container) => container.keys(),
      get: (container, key) => container.get(key),
      identify: (data) => data instanceof Map || isPlainObject(data),
      represent: (data) => {
        if (data instanceof Map) return data;
        const map = /* @__PURE__ */ new Map();
        const obj = data;
        for (const key of Object.keys(obj)) map.set(key, obj[key]);
        return map;
      }
    });
    legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
      create: () => ({}),
      identify: isPlainObject,
      represent: (o) => {
        const map = /* @__PURE__ */ new Map();
        for (const key of Object.keys(o)) map.set(key, o[key]);
        return map;
      },
      addPair: (container, key, value) => {
        const normalizedKey = normalizeKey(key);
        if (normalizedKey === null) return "nested arrays are not supported inside keys";
        if (normalizedKey === "__proto__") Object.defineProperty(container, normalizedKey, {
          value,
          enumerable: true,
          configurable: true,
          writable: true
        });
        else container[normalizedKey] = value;
        return "";
      },
      has: (container, key) => {
        const normalizedKey = normalizeKey(key);
        return normalizedKey !== null && Object.prototype.hasOwnProperty.call(container, normalizedKey);
      },
      keys: (container) => Object.keys(container),
      get: (container, key) => {
        const normalizedKey = String(key);
        if (!Object.prototype.hasOwnProperty.call(container, normalizedKey)) return null;
        return container[normalizedKey];
      }
    });
    DEFAULT_SNIPPET_OPTIONS = {
      maxLength: 79,
      indent: 1,
      linesBefore: 3,
      linesAfter: 2
    };
    YAMLException = class YAMLException2 extends Error {
      reason;
      mark;
      /**
      * Optional `mark` contains source snippet data. Usually, use
      * {@link YAMLException.throwAt} instead of passing it directly.
      */
      constructor(reason, mark) {
        super();
        this.name = "YAMLException";
        this.reason = reason;
        this.mark = mark;
        this.message = formatError(this, false);
        if (Error.captureStackTrace) Error.captureStackTrace(this, this.constructor);
      }
      /**
      * Returns the formatted error, omitting the source snippet in compact mode.
      */
      toString(compact) {
        return `${this.name}: ${formatError(this, compact)}`;
      }
      /**
      * Builds a YAMLException with a source snippet and throws it. `source` is
      * the raw input text; `position` is an offset into it.
      */
      static throwAt(source, position, message, filename = "") {
        let line = 0;
        let lineStart = 0;
        for (let index = 0; index < position; index++) {
          const ch = source.charCodeAt(index);
          if (ch === 10) {
            line++;
            lineStart = index + 1;
          } else if (ch === 13) {
            line++;
            if (source.charCodeAt(index + 1) === 10) index++;
            lineStart = index + 1;
          }
        }
        const mark = {
          name: filename,
          buffer: source,
          position,
          line,
          column: position - lineStart
        };
        mark.snippet = makeSnippet(mark);
        throw new YAMLException2(message, mark);
      }
    };
    EVENT_ID = {
      DOCUMENT: 1,
      SEQUENCE: 2,
      MAPPING: 3,
      SCALAR: 4,
      ALIAS: 5,
      POP: 6
    };
    SCALAR_STYLE = {
      PLAIN: 1,
      SINGLE_QUOTED: 2,
      DOUBLE_QUOTED: 3,
      LITERAL_BLOCK: 4,
      FOLDED_BLOCK: 5
    };
    COLLECTION_STYLE = {
      BLOCK: 1,
      FLOW: 2
    };
    CHOMPING_MODE = {
      CLIP: 1,
      STRIP: 2,
      KEEP: 3
    };
    NO_RANGE$3 = -1;
    simpleEscapeCheck = new Array(256);
    simpleEscapeMap = new Array(256);
    for (let i = 0; i < 256; i++) {
      simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
      simpleEscapeMap[i] = simpleEscapeSequence(i);
    }
    DEFAULT_TAG_HANDLERS = Object.assign(/* @__PURE__ */ Object.create(null), {
      "!": "!",
      "!!": "tag:yaml.org,2002:"
    });
    TAG_SUFFIX_CHARS = "-#;/?:@&=+$_.~*'()";
    TAG_URI_CHARS = TAG_SUFFIX_CHARS + "!,[]";
    HEX = "0123456789ABCDEF";
    NO_RANGE$2 = -1;
    MERGE_TAG_NAME = "tag:yaml.org,2002:merge";
    DEFAULT_CONSTRUCTOR_OPTIONS = {
      filename: "",
      schema: CORE_SCHEMA,
      json: false,
      maxTotalMergeKeys: 1e4,
      maxAliases: -1
    };
    NO_RANGE$1 = -1;
    HAS_OWN = Object.prototype.hasOwnProperty;
    CONTEXT_FLOW_IN = 1;
    CONTEXT_FLOW_OUT = 2;
    CONTEXT_BLOCK_IN = 3;
    CONTEXT_BLOCK_OUT = 4;
    PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
    PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
    PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
    NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
    NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
    PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
    PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
    PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
    DEFAULT_PARSER_OPTIONS = {
      filename: "",
      maxDepth: 100
    };
    DEFAULT_LOAD_OPTIONS = {
      ...DEFAULT_PARSER_OPTIONS,
      ...DEFAULT_CONSTRUCTOR_OPTIONS
    };
    INVALID = /* @__PURE__ */ Symbol("INVALID");
    VISIT_BREAK = /* @__PURE__ */ Symbol("visit:break");
    VISIT_SKIP = /* @__PURE__ */ Symbol("visit:skip");
    DEFAULT_SCALAR_STYLE_RULES = {
      applyQuoteFlowKeysOption,
      doubleQuoteForInvisibles,
      doubleQuoteWhitespaceOnly,
      applyForceQuotesOption,
      tryLongOrMultilineAsBlock,
      quoteInvalidPlain,
      fallbackToDoubleQuoted
    };
    SRC_C_PRINTABLE = "[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}]";
    SRC_B_CHAR = "[\\n\\r]";
    SRC_C_BYTE_ORDER_MARK = "\\uFEFF";
    SRC_S_WHITE = "[ \\t]";
    SRC_NB_CHAR = `(?:(?!(?:${SRC_B_CHAR}|${SRC_C_BYTE_ORDER_MARK}))${SRC_C_PRINTABLE})`;
    SRC_NS_CHAR = `(?:(?!${SRC_S_WHITE})${SRC_NB_CHAR})`;
    SRC_NB_JSON = "[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]";
    SRC_C_INDICATOR = "[-?:,\\[\\]{}#&*!|>'\"%@`]";
    SRC_C_FLOW_INDICATOR = "[,\\[\\]{}]";
    SRC_NS_PLAIN_SAFE_FLOW_OUT = SRC_NS_CHAR;
    SRC_NS_PLAIN_SAFE_FLOW_IN = `(?:(?!${SRC_C_FLOW_INDICATOR})${SRC_NS_CHAR})`;
    SRC_NS_PLAIN_FIRST_FLOW_OUT = `(?:(?:(?!${SRC_C_INDICATOR})${SRC_NS_CHAR})|[?:-](?=${SRC_NS_PLAIN_SAFE_FLOW_OUT}))`;
    SRC_NS_PLAIN_FIRST_FLOW_IN = `(?:(?:(?!${SRC_C_INDICATOR})${SRC_NS_CHAR})|[?:-](?=${SRC_NS_PLAIN_SAFE_FLOW_IN}))`;
    SRC_NS_PLAIN_CHAR_FLOW_OUT = `(?:(?:(?![:#])${SRC_NS_PLAIN_SAFE_FLOW_OUT})|:(?=${SRC_NS_PLAIN_SAFE_FLOW_OUT}))#*`;
    SRC_NS_PLAIN_CHAR_FLOW_IN = `(?:(?:(?![:#])${SRC_NS_PLAIN_SAFE_FLOW_IN})|:(?=${SRC_NS_PLAIN_SAFE_FLOW_IN}))#*`;
    SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT = `(?:${SRC_S_WHITE}*${SRC_NS_PLAIN_CHAR_FLOW_OUT})*`;
    SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN = `(?:${SRC_S_WHITE}*${SRC_NS_PLAIN_CHAR_FLOW_IN})*`;
    SRC_NS_PLAIN_ONE_LINE_FLOW_OUT = `${SRC_NS_PLAIN_FIRST_FLOW_OUT}#*${SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT}`;
    SRC_NS_PLAIN_ONE_LINE_FLOW_IN = `${SRC_NS_PLAIN_FIRST_FLOW_IN}#*${SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN}`;
    SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY = SRC_NS_PLAIN_ONE_LINE_FLOW_OUT;
    SRC_NS_PLAIN_ONE_LINE_FLOW_KEY = SRC_NS_PLAIN_ONE_LINE_FLOW_IN;
    SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT = `\\n+${SRC_NS_PLAIN_CHAR_FLOW_OUT}${SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT}`;
    SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN = `\\n+${SRC_NS_PLAIN_CHAR_FLOW_IN}${SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN}`;
    SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT = `${SRC_NS_PLAIN_ONE_LINE_FLOW_OUT}(?:${SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT})*`;
    SRC_NS_PLAIN_MULTI_LINE_FLOW_IN = `${SRC_NS_PLAIN_ONE_LINE_FLOW_IN}(?:${SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN})*`;
    NS_PLAIN_FLOW_OUT = new RegExp(`^(?:${SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT})$`, "u");
    NS_PLAIN_FLOW_IN = new RegExp(`^(?:${SRC_NS_PLAIN_MULTI_LINE_FLOW_IN})$`, "u");
    NS_PLAIN_BLOCK_KEY = new RegExp(`^(?:${SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY})$`, "u");
    NS_PLAIN_FLOW_KEY = new RegExp(`^(?:${SRC_NS_PLAIN_ONE_LINE_FLOW_KEY})$`, "u");
    NB_SINGLE_ONE_LINE = new RegExp(`^(?:${SRC_NB_JSON})*$`, "u");
    NB_SINGLE_MULTI_LINE = new RegExp(`^(?:${SRC_NB_JSON}|\\n)*$`, "u");
    BLOCK_SCALAR_CONTENT = new RegExp(`^(?:${SRC_NB_CHAR}|\\n)*$`, "u");
    C_FORBIDDEN_FIRST_LINE = /^(?:---|\.\.\.)(?=$|[ \t\n\r])/;
    C_FORBIDDEN_CONTENT = /^(?:---|\.\.\.)(?=$|[ \t\n\r])/m;
    CHARACTERS_TO_ESCAPE = /["\\\x00-\x1F\x7F-\xA0\u2028\u2029\uD800-\uDFFF\uFEFF\uFFFE\uFFFF]/gu;
    CHAR_LINE_FEED = 10;
    DEFAULT_PRESENTER_OPTIONS = {
      indent: 2,
      seqNoIndent: false,
      seqInlineFirst: true,
      lineWidth: 80,
      flowBracketPadding: false,
      flowSkipCommaSpace: false,
      flowSkipColonSpace: false,
      quoteFlowKeys: false,
      quoteStyle: "single",
      forceQuotes: false,
      scalarStyleRules: Object.keys(DEFAULT_SCALAR_STYLE_RULES).map((name) => Reflect.get(DEFAULT_SCALAR_STYLE_RULES, name)),
      tagBeforeAnchor: false
    };
    DEFAULT_DUMP_OPTIONS = {
      ...DEFAULT_PRESENTER_OPTIONS,
      schema: DUMP_SCHEMA,
      skipInvalid: false,
      noRefs: false,
      flowLevel: -1,
      sortKeys: false,
      transform: () => {
      }
    };
    NO_RANGE = -1;
    EVENT_DOCUMENT = EVENT_ID.DOCUMENT;
    EVENT_SEQUENCE = EVENT_ID.SEQUENCE;
    EVENT_MAPPING = EVENT_ID.MAPPING;
    EVENT_SCALAR = EVENT_ID.SCALAR;
    EVENT_ALIAS = EVENT_ID.ALIAS;
    EVENT_POP = EVENT_ID.POP;
    SCALAR_STYLE_PLAIN = SCALAR_STYLE.PLAIN;
    SCALAR_STYLE_SINGLE_QUOTED = SCALAR_STYLE.SINGLE_QUOTED;
    SCALAR_STYLE_DOUBLE_QUOTED = SCALAR_STYLE.DOUBLE_QUOTED;
    SCALAR_STYLE_LITERAL_BLOCK = SCALAR_STYLE.LITERAL_BLOCK;
    SCALAR_STYLE_FOLDED_BLOCK = SCALAR_STYLE.FOLDED_BLOCK;
    COLLECTION_STYLE_BLOCK = COLLECTION_STYLE.BLOCK;
    COLLECTION_STYLE_FLOW = COLLECTION_STYLE.FLOW;
    CHOMPING_CLIP = CHOMPING_MODE.CLIP;
    CHOMPING_STRIP = CHOMPING_MODE.STRIP;
    CHOMPING_KEEP = CHOMPING_MODE.KEEP;
  }
});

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

// ../../../eaglekit/src/engines/json-tree/strings.ts
var s2 = defineStrings("engines/json-tree", {
  noJson: "There is no JSON here yet.",
  invalidJson: "That is not valid JSON.",
  tooDeep: (limit) => `This JSON is nested more than ${limit} levels deep.`,
  tooDeepDetail: "Documents nested this deeply are almost always generated by mistake.",
  at: (line, column, reason) => `Line ${line}, column ${column}: ${reason}`,
  expectedValue: (found) => `expected a value, found ${found}`,
  expectedKey: (found) => `expected a property name in double quotes, found ${found}`,
  expectedColon: (found) => `expected ":" after the property name, found ${found}`,
  expectedObjectEnd: (found) => `expected "," or "}", found ${found}`,
  expectedArrayEnd: (found) => `expected "," or "]", found ${found}`,
  unclosedString: "this string is never closed",
  controlCharacter: "a string cannot contain a raw line break, tab or other control character",
  badEscape: "this string has an invalid escape sequence",
  badNumber: "this is not a valid JSON number",
  trailing: (found) => `unexpected ${found} after the end of the document`,
  endOfInput: "the end of the input",
  singleQuotes: "a single quote (JSON strings use double quotes)",
  quoted: (char) => `"${char}"`
});

// ../../../eaglekit/src/engines/json-tree/index.ts
var JsonNumber = class {
  constructor(raw) {
    this.raw = raw;
  }
  raw;
  /** The nearest double. Long or very precise numbers lose digits here. */
  get value() {
    return Number(this.raw);
  }
};
var MAX_DEPTH = 1e3;
function isJsonObject(value) {
  return value instanceof Map;
}
function isJsonArray(value) {
  return Array.isArray(value);
}
function locate(text, offset) {
  const end = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < end; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, column: Array.from(text.slice(lineStart, end)).length + 1 };
}
var NUMBER2 = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
var LITERALS = [
  ["true", true],
  ["false", false],
  ["null", null]
];
var CONTROL = /[\u0000-\u001f]/;
function parseJson(input) {
  const text = input.charCodeAt(0) === 65279 ? input.slice(1) : input;
  let pos = 0;
  let duplicateKeys = 0;
  let firstDuplicate;
  const fail = (at, reason) => {
    const { line, column } = locate(text, at);
    throw new ToolError(s2.invalidJson, { detail: s2.at(line, column, reason) });
  };
  const describe = (at) => {
    if (at >= text.length) return s2.endOfInput;
    const char = String.fromCodePoint(text.codePointAt(at) ?? 0);
    if (char === "'") return s2.singleQuotes;
    const word = /^[A-Za-z_$][\w$]*/.exec(text.slice(at, at + 40));
    return s2.quoted(word ? word[0] : char);
  };
  const skip = () => {
    for (; ; ) {
      const c = text.charCodeAt(pos);
      if (c === 32 || c === 9 || c === 10 || c === 13) pos++;
      else return;
    }
  };
  const readString = () => {
    const start = pos;
    let end = pos + 1;
    let escaped = false;
    for (; ; ) {
      const next = text.indexOf('"', end);
      if (next < 0) return fail(start, s2.unclosedString);
      let backslashes = 0;
      for (let i = next - 1; i > start && text.charCodeAt(i) === 92; i--) backslashes++;
      if (backslashes % 2 === 0) {
        end = next;
        break;
      }
      escaped = true;
      end = next + 1;
    }
    const body = text.slice(start + 1, end);
    const control = CONTROL.exec(body);
    if (control) fail(start + 1 + control.index, s2.controlCharacter);
    pos = end + 1;
    if (!escaped && !body.includes("\\")) return body;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      const bad = /\\(?:u(?![0-9a-fA-F]{4})|[^"\\/bfnrtu])/.exec(body);
      return fail(start + 1 + (bad?.index ?? 0), s2.badEscape);
    }
  };
  const readValue = (depth) => {
    skip();
    const c = text[pos];
    if (c === "{") return readObject(depth + 1);
    if (c === "[") return readArray(depth + 1);
    if (c === '"') return readString();
    if (c === "-" || c !== void 0 && c >= "0" && c <= "9") {
      NUMBER2.lastIndex = pos;
      const match = NUMBER2.exec(text);
      if (!match) return fail(pos, s2.badNumber);
      const after = text[pos + match[0].length];
      if (after !== void 0 && /[\d.eE+-]/.test(after)) return fail(pos, s2.badNumber);
      pos += match[0].length;
      return new JsonNumber(match[0]);
    }
    for (const [word, value2] of LITERALS) {
      if (text.startsWith(word, pos) && !/[\w$]/.test(text[pos + word.length] ?? "")) {
        pos += word.length;
        return value2;
      }
    }
    return fail(pos, s2.expectedValue(describe(pos)));
  };
  const tooDeep = (depth) => {
    if (depth > MAX_DEPTH) {
      throw new ToolError(s2.tooDeep(formatNumber(MAX_DEPTH)), { detail: s2.tooDeepDetail });
    }
  };
  const readObject = (depth) => {
    tooDeep(depth);
    pos++;
    const object = /* @__PURE__ */ new Map();
    skip();
    if (text[pos] === "}") {
      pos++;
      return object;
    }
    for (; ; ) {
      skip();
      if (text[pos] !== '"') return fail(pos, s2.expectedKey(describe(pos)));
      const keyAt = pos;
      const key = readString();
      skip();
      if (text[pos] !== ":") return fail(pos, s2.expectedColon(describe(pos)));
      pos++;
      const value2 = readValue(depth);
      if (object.has(key)) {
        duplicateKeys++;
        if (!firstDuplicate) firstDuplicate = { key, ...locate(text, keyAt) };
      }
      object.set(key, value2);
      skip();
      if (text[pos] === ",") {
        pos++;
        continue;
      }
      if (text[pos] === "}") {
        pos++;
        return object;
      }
      return fail(pos, s2.expectedObjectEnd(describe(pos)));
    }
  };
  const readArray = (depth) => {
    tooDeep(depth);
    pos++;
    const array = [];
    skip();
    if (text[pos] === "]") {
      pos++;
      return array;
    }
    for (; ; ) {
      array.push(readValue(depth));
      skip();
      if (text[pos] === ",") {
        pos++;
        continue;
      }
      if (text[pos] === "]") {
        pos++;
        return array;
      }
      return fail(pos, s2.expectedArrayEnd(describe(pos)));
    }
  };
  skip();
  if (pos >= text.length) throw new ToolError(s2.noJson);
  const value = readValue(0);
  skip();
  if (pos < text.length) fail(pos, s2.trailing(describe(pos)));
  return { value, duplicateKeys, ...firstDuplicate ? { firstDuplicate } : {} };
}
function stringifyJson(value, indent = "") {
  const parts = [];
  const colon = indent ? ": " : ":";
  const write = (node, pad) => {
    if (node === null) parts.push("null");
    else if (typeof node === "boolean") parts.push(node ? "true" : "false");
    else if (typeof node === "string") parts.push(JSON.stringify(node));
    else if (node instanceof JsonNumber) parts.push(node.raw);
    else if (Array.isArray(node)) {
      if (node.length === 0) return void parts.push("[]");
      const inner = pad + indent;
      parts.push("[");
      node.forEach((item, index) => {
        if (index > 0) parts.push(",");
        if (indent) parts.push("\n", inner);
        write(item, inner);
      });
      if (indent) parts.push("\n", pad);
      parts.push("]");
    } else {
      if (node.size === 0) return void parts.push("{}");
      const inner = pad + indent;
      parts.push("{");
      let first = true;
      for (const [key, item] of node) {
        if (!first) parts.push(",");
        first = false;
        if (indent) parts.push("\n", inner);
        parts.push(JSON.stringify(key), colon);
        write(item, inner);
      }
      if (indent) parts.push("\n", pad);
      parts.push("}");
    }
  };
  write(value, "");
  return parts.join("");
}
function jsonType(value) {
  if (value === null) return "null";
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "string") return "string";
  if (value instanceof JsonNumber) return "number";
  return Array.isArray(value) ? "array" : "object";
}

// ../../../eaglekit/src/tools/data/json-flatten/strings.ts
var s3 = defineStrings("data/json-flatten", {
  direction: "Direction",
  flatten: "Flatten",
  unflatten: "Unflatten",
  notation: "Paths",
  dotNotation: "Separator only",
  bracketNotation: "Brackets for arrays",
  notationHelp: "Separator only writes items.0.sku. Brackets writes items[0].sku and quotes keys that contain dots, so every path reads back exactly.",
  separator: "Separator",
  arrays: "Number segments make arrays",
  arraysHelp: 'When on, a path like tags.0 rebuilds an array; when off, "0" stays an object key.',
  inputLabel: "JSON",
  inputPlaceholder: "Paste nested JSON to flatten, or a flat object of paths to unflatten",
  outputLabel: "Result",
  flattened: (count) => `Flattened into ${pluralize(count, "path")}.`,
  unflattened: (count) => `Rebuilt from ${pluralize(count, "path")}.`,
  ambiguous: (count) => count === 1 ? `1 key contains the separator or is a whole number, so unflattening may not rebuild the same structure. Brackets for arrays avoids this.` : `${pluralize(count, "key")} contain the separator or are whole numbers, so unflattening may not rebuild the same structure. Brackets for arrays avoids this.`,
  collisions: (count) => `${pluralize(count, "path")} came out the same as an earlier one; only the last value was kept.`,
  holes: (count) => count === 1 ? "1 array item had no path of its own and was filled with null." : `${pluralize(count, "array item")} had no path of their own and were filled with null.`,
  notContainer: "Only an object or an array can be flattened.",
  notContainerDetail: "This JSON is a single value, so it has no paths.",
  notFlat: "To unflatten, provide a JSON object whose keys are paths.",
  notFlatDetail: (type) => `This JSON is ${type}.`,
  typeArray: "an array",
  typeValue: "a single value",
  badPath: (key) => `The key "${key}" is not a valid bracket path.`,
  badPathDetail: 'Write names with dots, indexes as [0], and keys with special characters as ["key"].',
  conflict: (key) => `The path "${key}" clashes with another path.`,
  conflictDetail: "One path puts a value where another needs an object or an array, or two paths set the same place.",
  hugeIndex: (key) => `The index in "${key}" is far larger than the number of paths.`,
  hugeIndexDetail: "It would create an array made almost entirely of empty slots.",
  tooDeep: (key) => `The path "${key}" is nested too deeply.`,
  sample: '{\n  "order": {\n    "id": "A-1042",\n    "customer": { "name": "S\xF8ren \xD8degaard", "email": "soren@example.com" },\n    "items": [\n      { "sku": "KB-104", "qty": 1, "price": 89.5 },\n      { "sku": "CBL-USBC", "qty": 2, "price": 12 }\n    ],\n    "tags": ["gift", "priority"],\n    "notes": null\n  }\n}'
});

// ../../../eaglekit/src/tools/data/json-flatten/logic.ts
var SEPARATORS2 = {
  dot: ".",
  slash: "/",
  underscore: "_",
  double: "__"
};
var IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
var INDEX = /^(?:0|[1-9]\d*)$/;
function writePath(segments, style) {
  if (style.notation === "dot") return segments.map(String).join(style.separator);
  let path = "";
  for (const segment of segments) {
    if (typeof segment === "number") path += `[${segment}]`;
    else if (IDENTIFIER.test(segment)) path += path ? `.${segment}` : segment;
    else path += `[${JSON.stringify(segment)}]`;
  }
  return path;
}
function readPath(path, style) {
  if (style.notation === "dot") {
    return path.split(style.separator).map((part) => style.arrays && INDEX.test(part) ? Number(part) : part);
  }
  const segments = [];
  let i = 0;
  let expectName = true;
  while (i < path.length) {
    const char = path[i];
    if (char === "[") {
      const close = path.indexOf("]", i);
      if (path[i + 1] === '"') {
        let end = i + 2;
        for (; ; ) {
          end = path.indexOf('"]', end);
          if (end < 0) return null;
          let backslashes = 0;
          for (let j = end - 1; path[j] === "\\"; j--) backslashes++;
          if (backslashes % 2 === 0) break;
          end++;
        }
        try {
          segments.push(JSON.parse(path.slice(i + 1, end + 1)));
        } catch {
          return null;
        }
        i = end + 2;
      } else {
        if (close < 0) return null;
        const digits = path.slice(i + 1, close);
        if (!INDEX.test(digits)) return null;
        segments.push(Number(digits));
        i = close + 1;
      }
      expectName = false;
    } else if (char === "." && !expectName) {
      i++;
      expectName = true;
      if (i >= path.length) return null;
    } else if (expectName) {
      let end = i;
      while (end < path.length && path[end] !== "." && path[end] !== "[") end++;
      if (end === i) return null;
      segments.push(path.slice(i, end));
      i = end;
      expectName = false;
    } else {
      return null;
    }
  }
  return segments.length > 0 ? segments : null;
}
function flatten(root, style) {
  if (!isJsonObject(root) && !isJsonArray(root)) {
    throw new ToolError(s3.notContainer, { detail: s3.notContainerDetail });
  }
  const value = /* @__PURE__ */ new Map();
  let ambiguous = 0;
  let collisions = 0;
  const segments = [];
  const visit2 = (node) => {
    const children2 = isJsonObject(node) ? node : isJsonArray(node) ? node.entries() : null;
    let empty = true;
    if (children2) {
      for (const [key, child] of children2) {
        empty = false;
        if (style.notation === "dot" && typeof key === "string" && (key.includes(style.separator) || INDEX.test(key))) {
          ambiguous++;
        }
        segments.push(key);
        visit2(child);
        segments.pop();
      }
    }
    if (empty && segments.length > 0) {
      const path = writePath(segments, style);
      if (value.has(path)) collisions++;
      value.set(path, node);
    }
  };
  visit2(root);
  return { value, paths: value.size, ambiguous, collisions };
}
function unflatten(flat, style) {
  if (!isJsonObject(flat)) {
    throw new ToolError(s3.notFlat, {
      detail: s3.notFlatDetail(isJsonArray(flat) ? s3.typeArray : s3.typeValue)
    });
  }
  if (flat.size === 0) return { value: /* @__PURE__ */ new Map(), paths: 0, holes: 0 };
  const maxIndex = flat.size * 10 + 1e3;
  const arrays = [];
  const parsed = [];
  for (const [key, value] of flat) {
    const segments = readPath(key, style);
    if (!segments) throw new ToolError(s3.badPath(key), { detail: s3.badPathDetail });
    if (segments.length > MAX_DEPTH) throw new ToolError(s3.tooDeep(key));
    if (segments.some((segment) => typeof segment === "number" && segment > maxIndex)) {
      throw new ToolError(s3.hugeIndex(key), { detail: s3.hugeIndexDetail });
    }
    parsed.push([key, segments, value]);
  }
  const first = parsed[0]?.[1][0];
  const make = (segment) => {
    if (typeof segment !== "number") return /* @__PURE__ */ new Map();
    const array = [];
    arrays.push(array);
    return array;
  };
  const root = make(first);
  const conflict = (key) => {
    throw new ToolError(s3.conflict(key), { detail: s3.conflictDetail });
  };
  const get = (container, segment, key) => {
    if (isJsonArray(container)) {
      if (typeof segment !== "number") return conflict(key);
      return segment in container ? container[segment] : void 0;
    }
    if (typeof segment === "number") return conflict(key);
    return container.get(segment);
  };
  const put2 = (container, segment, value) => {
    if (isJsonArray(container)) container[segment] = value;
    else container.set(segment, value);
  };
  for (const [key, segments, value] of parsed) {
    let container = root;
    for (let i = 0; i < segments.length - 1; i++) {
      const segment = segments[i];
      let child = get(container, segment, key);
      if (child === void 0) {
        child = make(segments[i + 1]);
        put2(container, segment, child);
      }
      if (!isJsonArray(child) && !isJsonObject(child)) return conflict(key);
      container = child;
    }
    const last = segments[segments.length - 1];
    if (get(container, last, key) !== void 0) conflict(key);
    put2(container, last, value);
  }
  let holes = 0;
  for (const array of arrays) {
    for (let i = 0; i < array.length; i++) {
      if (!(i in array)) {
        array[i] = null;
        holes++;
      }
    }
  }
  return { value: root, paths: parsed.length, holes };
}
function styleOf(options) {
  return options.notation === "bracket" ? { notation: "bracket" } : { notation: "dot", separator: SEPARATORS2[options.separator], arrays: options.arrays };
}
function convert(input, options) {
  const { value } = parseJson(input);
  const style = styleOf(options);
  const lines = [];
  let output;
  if (options.direction === "flatten") {
    const result = flatten(value, style);
    output = stringifyJson(result.value, "  ");
    lines.push(s3.flattened(result.paths));
    if (result.ambiguous > 0) lines.push(s3.ambiguous(result.ambiguous));
    if (result.collisions > 0) lines.push(s3.collisions(result.collisions));
  } else {
    const result = unflatten(value, style);
    output = stringifyJson(result.value, "  ");
    lines.push(s3.unflattened(result.paths));
    if (result.holes > 0) lines.push(s3.holes(result.holes));
  }
  return { output, notice: { tone: lines.length > 1 ? "warn" : "ok", text: lines.join(" ") } };
}

// ../../../eaglekit/src/tools/data/json-flatten/options.ts
var fields2 = {
  direction: field.segmented(
    s3.direction,
    { flatten: s3.flatten, unflatten: s3.unflatten },
    "flatten"
  ),
  notation: field.segmented(s3.notation, { dot: s3.dotNotation, bracket: s3.bracketNotation }, "dot", {
    help: s3.notationHelp
  }),
  separator: field.select(
    s3.separator,
    { dot: ".", slash: "/", underscore: "_", double: "__" },
    "dot",
    { when: (v) => v.notation === "dot" }
  ),
  arrays: field.toggle(s3.arrays, true, {
    help: s3.arraysHelp,
    when: (v) => v.direction === "unflatten" && v.notation === "dot"
  })
};

// ../../../eaglekit/src/tools/data/json-string-escape/strings.ts
var s4 = defineStrings("data/json-string-escape", {
  direction: "Direction",
  escape: "Text to JSON string",
  unescape: "JSON string to text",
  quotes: "Wrap in double quotes",
  ascii: "Escape non-ASCII characters",
  asciiHelp: "Writes \xE9 as \\u00e9 and emoji as two \\u escapes, for systems that accept only ASCII.",
  inputLabel: "Input",
  inputPlaceholder: "Text to turn into a JSON string, or a JSON string (with or without its quotes) to turn back into text",
  outputLabel: "Result",
  notAString: "That is not a valid JSON string.",
  at: (line, column, reason) => `Line ${line}, column ${column}: ${reason}`,
  strayQuote: 'a double quote inside the string must be written as \\"',
  rawControl: "a line break, tab or other control character must be escaped, for example as \\n or \\t",
  badEscape: (sequence) => `"${sequence}" is not an escape JSON knows; a backslash on its own is written \\\\`,
  badUnicode: "a \\u escape needs exactly four hexadecimal digits",
  trailingBackslash: "the string ends with a lone backslash",
  loneSurrogate: "The text contains half of an emoji or other character outside the Basic Multilingual Plane (a lone surrogate). It was kept as it is.",
  sample: 'Ana wrote: \\"Shipped!\\" \\u2014 see C:\\\\builds\\\\v2\\nNext: caf\\u00e9 \\ud83c\\udf89'
});

// ../../../eaglekit/src/tools/data/json-string-escape/logic.ts
var NON_ASCII = /[\u007f-￿]/g;
var HEX4 = /^[0-9a-fA-F]{4}$/;
function hasLoneSurrogate(text) {
  for (let i = 0; i < text.length; i++) {
    const code2 = text.charCodeAt(i);
    if (code2 < 55296 || code2 > 57343) continue;
    const next = text.charCodeAt(i + 1);
    if (code2 > 56319 || !(next >= 56320 && next <= 57343)) return true;
    i++;
  }
  return false;
}
function escapeJsonString(text, quotes, ascii) {
  let literal2 = JSON.stringify(text);
  if (ascii) {
    literal2 = literal2.replace(
      NON_ASCII,
      (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`
    );
  }
  return quotes ? literal2 : literal2.slice(1, -1);
}
function unescapeJsonString(input) {
  const trimmed = input.trim();
  let body;
  let offset;
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    body = trimmed.slice(1, -1);
    offset = input.indexOf('"') + 1;
  } else {
    body = input.replace(/^[\r\n]+/, "");
    offset = input.length - body.length;
    body = body.replace(/[\r\n]+$/, "");
  }
  const fail = (index, reason) => {
    const { line, column } = locate(input, offset + index);
    throw new ToolError(s4.notAString, { detail: s4.at(line, column, reason) });
  };
  for (let i = 0; i < body.length; i++) {
    const code2 = body.charCodeAt(i);
    if (code2 === 34) fail(i, s4.strayQuote);
    if (code2 < 32) fail(i, s4.rawControl);
    if (code2 !== 92) continue;
    const next = body[i + 1];
    if (next === void 0) fail(i, s4.trailingBackslash);
    if (next === "u") {
      if (!HEX4.test(body.slice(i + 2, i + 6))) fail(i, s4.badUnicode);
      i += 5;
    } else if (next !== void 0 && '"\\/bfnrt'.includes(next)) {
      i += 1;
    } else {
      fail(i, s4.badEscape(`\\${String.fromCodePoint(body.codePointAt(i + 1) ?? 0)}`));
    }
  }
  return JSON.parse(`"${body}"`);
}
function convert2(input, options) {
  if (options.direction === "escape") {
    return { output: escapeJsonString(input, options.quotes, options.ascii) };
  }
  const output = unescapeJsonString(input);
  return hasLoneSurrogate(output) ? { output, notice: { tone: "warn", text: s4.loneSurrogate } } : { output };
}

// ../../../eaglekit/src/tools/data/json-string-escape/options.ts
var fields3 = {
  direction: field.segmented(s4.direction, { escape: s4.escape, unescape: s4.unescape }, "escape"),
  quotes: field.toggle(s4.quotes, true, { when: (v) => v.direction === "escape" }),
  ascii: field.toggle(s4.ascii, false, {
    help: s4.asciiHelp,
    when: (v) => v.direction === "escape"
  })
};

// ../../../eaglekit/src/tools/data/json-to-sql/strings.ts
var s5 = defineStrings("data/json-to-sql", {
  table: "Table name",
  tableHelp: "A dot separates a schema from the table, as in sales.orders.",
  dialect: "SQL dialect",
  generic: "Standard SQL",
  postgres: "PostgreSQL",
  mysql: "MySQL or MariaDB",
  sqlite: "SQLite",
  sqlserver: "SQL Server",
  createTable: "Include CREATE TABLE",
  batch: "Rows per INSERT",
  oneRow: "One",
  hundred: "100",
  thousand: "1,000",
  inputLabel: "JSON",
  inputPlaceholder: "Paste an array of JSON objects, one per row",
  outputLabel: "SQL",
  summary: (rows, columns, statements) => `${pluralize(rows, "row")} and ${pluralize(columns, "column")} in ${pluralize(statements, "INSERT statement")}.`,
  noTable: "Enter a table name.",
  badTable: "Each part of the table name must have at least one character.",
  notRows: "Provide an array of objects, one object per row, or a single object.",
  notRowsDetail: (type) => `This JSON is ${type}.`,
  emptyArray: "The array is empty, so there are no rows to insert.",
  notAnObject: (row, type) => `Item ${row} of the array is ${type}, not an object.`,
  emptyKey: (row) => `Item ${row} has a key that is empty, which cannot be a column name.`,
  noColumns: "None of the objects has any keys, so there are no columns to insert.",
  typeArray: "an array",
  typeString: "a string",
  typeNumber: "a number",
  typeBoolean: "true or false",
  typeNull: "null",
  sample: `[
  { "id": 1, "name": "Ana Lima", "email": "ana@example.com", "active": true, "balance": 120.5, "tags": ["vip"] },
  { "id": 2, "name": "Bob O'Neil", "email": null, "active": false, "balance": 0 },
  { "id": 3, "name": "Chlo\xE9 Dubois", "email": "chloe@example.com", "active": true, "balance": 87.25, "tags": [] }
]`
});

// ../../../eaglekit/src/tools/data/json-to-sql/logic.ts
var TYPES = {
  generic: {
    integer: code`INTEGER`,
    bigint: code`BIGINT`,
    numeric: code`NUMERIC`,
    decimal: code`DOUBLE PRECISION`,
    boolean: code`BOOLEAN`,
    json: code`TEXT`,
    text: code`TEXT`
  },
  postgres: {
    integer: code`INTEGER`,
    bigint: code`BIGINT`,
    numeric: code`NUMERIC`,
    decimal: code`DOUBLE PRECISION`,
    boolean: code`BOOLEAN`,
    json: code`JSONB`,
    text: code`TEXT`
  },
  mysql: {
    integer: code`INT`,
    bigint: code`BIGINT`,
    numeric: code`DECIMAL(65, 0)`,
    decimal: code`DOUBLE`,
    boolean: code`BOOLEAN`,
    json: code`JSON`,
    text: code`TEXT`
  },
  sqlite: {
    integer: code`INTEGER`,
    bigint: code`INTEGER`,
    numeric: code`NUMERIC`,
    decimal: code`REAL`,
    boolean: code`INTEGER`,
    json: code`TEXT`,
    text: code`TEXT`
  },
  sqlserver: {
    integer: code`INT`,
    bigint: code`BIGINT`,
    numeric: code`DECIMAL(38, 0)`,
    decimal: code`FLOAT`,
    boolean: code`BIT`,
    json: code`NVARCHAR(MAX)`,
    text: code`NVARCHAR(MAX)`
  }
};
var INT32 = 2n ** 31n;
var INT64 = 2n ** 63n;
function quoteIdentifier(name, dialect) {
  if (dialect === "mysql") return `\`${name.replaceAll("`", "``")}\``;
  if (dialect === "sqlserver") return `[${name.replaceAll("]", "]]")}]`;
  return `"${name.replaceAll('"', '""')}"`;
}
function quoteString(text, dialect) {
  let body = text.replaceAll("'", "''");
  if (dialect === "mysql") body = body.replaceAll("\\", "\\\\").replaceAll("\0", "\\0");
  return dialect === "sqlserver" ? `N'${body}'` : `'${body}'`;
}
function kindOf(value) {
  if (value === null) return null;
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "string") return "text";
  if (value instanceof JsonNumber) {
    if (!/^-?\d+$/.test(value.raw)) return "decimal";
    const n = BigInt(value.raw);
    if (n >= -INT32 && n < INT32) return "integer";
    return n >= -INT64 && n < INT64 ? "bigint" : "numeric";
  }
  return "json";
}
var NUMERIC = ["integer", "bigint", "numeric", "decimal"];
function widen(a, b) {
  if (a === void 0 || a === b) return b;
  if (NUMERIC.includes(a) && NUMERIC.includes(b)) {
    return NUMERIC[Math.max(NUMERIC.indexOf(a), NUMERIC.indexOf(b))];
  }
  return "text";
}
function literal(value, kind, dialect) {
  if (value === void 0 || value === null) return code`NULL`;
  if (kind === "text" || kind === "json") {
    if (typeof value === "string") return quoteString(value, dialect);
    if (value instanceof JsonNumber) return quoteString(value.raw, dialect);
    return quoteString(stringifyJson(value), dialect);
  }
  if (typeof value === "boolean") {
    if (dialect === "sqlite" || dialect === "sqlserver") return value ? "1" : "0";
    return value ? code`TRUE` : code`FALSE`;
  }
  return value.raw;
}
function describeType(value) {
  const type = jsonType(value);
  if (type === "array") return s5.typeArray;
  if (type === "string") return s5.typeString;
  if (type === "number") return s5.typeNumber;
  if (type === "boolean") return s5.typeBoolean;
  return s5.typeNull;
}
function jsonToSql(value, options) {
  const parts = options.table.trim().split(".");
  if (!options.table.trim()) throw new ToolError(s5.noTable);
  if (parts.some((part) => part.trim() === "")) throw new ToolError(s5.badTable);
  const table = parts.map((part) => quoteIdentifier(part.trim(), options.dialect)).join(".");
  let rows;
  if (isJsonObject(value)) rows = [value];
  else if (isJsonArray(value)) {
    if (value.length === 0) throw new ToolError(s5.emptyArray);
    rows = value.map((item, index) => {
      if (!isJsonObject(item)) throw new ToolError(s5.notAnObject(index + 1, describeType(item)));
      return item;
    });
  } else {
    throw new ToolError(s5.notRows, { detail: s5.notRowsDetail(describeType(value)) });
  }
  const kinds = /* @__PURE__ */ new Map();
  rows.forEach((row, index) => {
    for (const [key, item] of row) {
      if (key === "") throw new ToolError(s5.emptyKey(index + 1));
      const kind = kindOf(item);
      const known = kinds.get(key);
      kinds.set(key, kind === null ? known : widen(known, kind));
    }
  });
  if (kinds.size === 0) throw new ToolError(s5.noColumns);
  const columns = [...kinds].map(([name, kind]) => ({ name, kind: kind ?? "text" }));
  const columnList = columns.map((column) => quoteIdentifier(column.name, options.dialect));
  const lines = [];
  if (options.createTable) {
    const definitions = columns.map(
      (column, index) => `  ${columnList[index]} ${TYPES[options.dialect][column.kind]}`
    );
    lines.push(code`CREATE TABLE ${table} (\n${definitions.join(",\n")}\n);`, "");
  }
  const head = code`INSERT INTO ${table} (${columnList.join(", ")}) VALUES`;
  const tuples = rows.map(
    (row) => `(${columns.map((column) => literal(row.get(column.name), column.kind, options.dialect)).join(", ")})`
  );
  const size = Number(options.batch);
  let statements = 0;
  for (let start = 0; start < tuples.length; start += size) {
    const batch = tuples.slice(start, start + size);
    statements++;
    lines.push(
      batch.length === 1 && size === 1 ? `${head} ${batch[0]};` : `${head}
  ${batch.join(",\n  ")};`
    );
  }
  return {
    output: `${lines.join("\n")}
`,
    rows: rows.length,
    columns: columns.length,
    statements
  };
}
function convert3(input, options) {
  const result = jsonToSql(parseJson(input).value, options);
  return {
    output: result.output,
    notice: { tone: "ok", text: s5.summary(result.rows, result.columns, result.statements) }
  };
}

// ../../../eaglekit/src/tools/data/json-to-sql/options.ts
var fields4 = {
  table: field.text(s5.table, code`items`, { mono: true, maxLength: 200, help: s5.tableHelp }),
  dialect: field.select(
    s5.dialect,
    {
      generic: s5.generic,
      postgres: s5.postgres,
      mysql: s5.mysql,
      sqlite: s5.sqlite,
      sqlserver: s5.sqlserver
    },
    "generic"
  ),
  createTable: field.toggle(s5.createTable, true),
  batch: field.segmented(s5.batch, { "1": s5.oneRow, "100": s5.hundred, "1000": s5.thousand }, "1")
};

// ../../../eaglekit/src/engines/json-source/index.ts
var LineIndex = class {
  starts = null;
  text;
  // Positions are asked for in increasing order, so the column count resumes from the last one
  // instead of rescanning a long (minified) line from its start each time.
  last = null;
  constructor(text) {
    this.text = text;
  }
  lineStarts() {
    if (this.starts) return this.starts;
    const starts = [0];
    const text = this.text;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c === 10) starts.push(i + 1);
      else if (c === 13) {
        if (text.charCodeAt(i + 1) === 10) i++;
        starts.push(i + 1);
      }
    }
    this.starts = starts;
    return starts;
  }
  position(offset) {
    const starts = this.lineStarts();
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = lo + hi + 1 >> 1;
      if ((starts[mid] ?? 0) <= offset) lo = mid;
      else hi = mid - 1;
    }
    const line = lo + 1;
    const last = this.last;
    let column;
    if (last && last.line === line && last.offset <= offset && !isLowSurrogate(this.text, last.offset)) {
      column = last.column + codePointsBetween(this.text, last.offset, offset);
    } else {
      column = codePointsBetween(this.text, starts[lo] ?? 0, offset) + 1;
    }
    this.last = { offset, line, column };
    return { offset, line, column };
  }
  /** The text of a 1-based line, without its line break. */
  lineText(line) {
    const starts = this.lineStarts();
    const start = starts[line - 1] ?? this.text.length;
    const next = starts[line];
    let end = next === void 0 ? this.text.length : next;
    while (end > start) {
      const c = this.text.charCodeAt(end - 1);
      if (c === 10 || c === 13) end--;
      else break;
    }
    return this.text.slice(start, end);
  }
};
function isLowSurrogate(text, offset) {
  const c = text.charCodeAt(offset);
  return c >= 56320 && c <= 57343;
}
function codePointsBetween(text, from, to) {
  let count = 0;
  for (let i = from; i < to; i++) {
    const c = text.charCodeAt(i);
    if (c >= 55296 && c <= 56319) {
      const next = text.charCodeAt(i + 1);
      if (next >= 56320 && next <= 57343 && i + 1 < to) i++;
    }
    count++;
  }
  return count;
}
function childPath(parent, key) {
  if (typeof key === "number") return `${parent}[${key}]`;
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}
function framePath(frame) {
  const parts = [];
  for (let f = frame; f?.parent; f = f.parent) parts.push(f.keyInParent);
  let path = "$";
  for (let k = parts.length - 1; k >= 0; k--) path = childPath(path, parts[k] ?? "");
  return path;
}
var NON_JSON_LITERALS = /* @__PURE__ */ new Set(["NaN", "Infinity", "undefined"]);
var WRONG_CASE_LITERALS = /* @__PURE__ */ new Set([
  "True",
  "TRUE",
  "False",
  "FALSE",
  "Null",
  "NULL",
  "None",
  "nil"
]);
var SMART_QUOTES = /* @__PURE__ */ new Set(["\u201C", "\u201D", "\u2018", "\u2019", "\xAB", "\xBB"]);
var Failure = class {
  error;
  constructor(error) {
    this.error = error;
  }
};
function isWhitespace(c) {
  return c === 32 || c === 9 || c === 10 || c === 13;
}
function isDigit(c) {
  return c >= 48 && c <= 57;
}
function isForeignSpace(c) {
  return c > 127 && (c === 8203 || c === 8288 || /\s/.test(String.fromCharCode(c)));
}
function isWordChar(c) {
  return c >= 65 && c <= 90 || c >= 97 && c <= 122 || isDigit(c) || c === 95 || c === 36 || c > 127 && !isForeignSpace(c);
}
function setKey(target, key, value) {
  if (key === "__proto__") {
    Object.defineProperty(target, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true
    });
  } else {
    target[key] = value;
  }
}
function parseJsonSource(text, options = {}) {
  const keepValue = options.keepValue ?? true;
  const maxWarnings = options.maxWarnings ?? 1e3;
  const lines = new LineIndex(text);
  const warnings = [];
  const warningCounts = {
    duplicateKey: 0,
    unsafeInteger: 0,
    numberOverflow: 0,
    loneSurrogate: 0
  };
  const warn = (code2, offset, value, path) => {
    warningCounts[code2]++;
    if (warnings.length < maxWarnings) {
      warnings.push({ code: code2, at: lines.position(offset), text: value, path });
    }
  };
  const stats = {
    root: "null",
    values: 0,
    objects: 0,
    arrays: 0,
    strings: 0,
    numbers: 0,
    booleans: 0,
    nulls: 0,
    keys: 0,
    maxDepth: 0
  };
  const n = text.length;
  let i = 0;
  const stack = [];
  let root = void 0;
  let rootDone = false;
  const skipWhitespace = () => {
    while (i < n && isWhitespace(text.charCodeAt(i))) i++;
  };
  const readWord = (from) => {
    let j = from;
    while (j < n && isWordChar(text.charCodeAt(j))) j++;
    return text.slice(from, j);
  };
  const charAt = (offset) => {
    const cp = text.codePointAt(offset);
    return cp === void 0 ? "" : String.fromCodePoint(cp);
  };
  const fail = (code2, offset, expected, extra = {}) => {
    throw new Failure({
      code: code2,
      offset,
      expected,
      found: extra.found ?? charAt(offset),
      ...extra.numberReason ? { numberReason: extra.numberReason } : {},
      ...extra.stringStartOffset !== void 0 ? { stringStartOffset: extra.stringStartOffset } : {},
      ...extra.opener ? { openerOffset: extra.opener.openOffset, openerChar: extra.opener.kind } : {}
    });
  };
  const top = () => stack[stack.length - 1];
  const currentPath = () => {
    const frame = top();
    if (!frame) return "$";
    return childPath(framePath(frame), frame.kind === "[" ? frame.count : frame.pendingKey);
  };
  const expectationHere = () => {
    const frame = top();
    if (!frame) return rootDone ? "end" : "value";
    if (frame.kind === "{") {
      if (frame.state === "start" || frame.state === "comma") return "key";
      if (frame.state === "key") return "colon";
      if (frame.state === "colon") return "value";
      return "commaOrCloseObject";
    }
    return frame.state === "value" ? "commaOrCloseArray" : "value";
  };
  const diagnose = (expected) => {
    if (i >= n) {
      const frame = top();
      if (!frame && !rootDone && text.trim() === "") fail("empty", i, expected, { found: "" });
      return fail("unexpectedEnd", i, expected, { found: "", ...frame ? { opener: frame } : {} });
    }
    const c = text.charCodeAt(i);
    const ch = charAt(i);
    if (c === 39) return fail("singleQuote", i, expected);
    if (SMART_QUOTES.has(ch)) return fail("smartQuote", i, expected);
    if (c === 47 && (text.charCodeAt(i + 1) === 47 || text.charCodeAt(i + 1) === 42)) {
      return fail("comment", i, expected, { found: text.slice(i, i + 2) });
    }
    if (c === 125 || c === 93) {
      const frame = top();
      if (frame && frame.kind !== (c === 125 ? "{" : "[")) {
        return fail("mismatchedBracket", i, expected, { opener: frame });
      }
      if (frame && expected === "value") return fail("missingValue", i, expected);
      return fail("unexpectedChar", i, expected);
    }
    if (c === 44 && (expected === "value" || expected === "key")) {
      return fail("missingValue", i, expected);
    }
    if (c === 43 || c === 46) {
      return fail("badNumber", i, expected, {
        numberReason: c === 43 ? "plusSign" : "leadingDot",
        found: readNumberish(i)
      });
    }
    if (isWordChar(c) && !isDigit(c)) {
      const word = readWord(i);
      if (expected === "key") return fail("unquotedKey", i, expected, { found: word });
      if (NON_JSON_LITERALS.has(word)) return fail("nonJsonLiteral", i, expected, { found: word });
      if (WRONG_CASE_LITERALS.has(word)) {
        return fail("wrongCaseLiteral", i, expected, { found: word });
      }
      return fail("unquotedString", i, expected, { found: word });
    }
    return fail("unexpectedChar", i, expected);
  };
  const readNumberish = (from) => {
    let j = from;
    while (j < n && /[0-9A-Za-z.+\-]/.test(text[j] ?? "")) j++;
    return text.slice(from, Math.max(j, from + 1));
  };
  const parseNumber2 = () => {
    const start = i;
    let j = i;
    if (text.charCodeAt(j) === 45) {
      j++;
      if (text.startsWith("Infinity", j)) {
        fail("nonJsonLiteral", start, "value", { found: text.slice(start, j + 8) });
      }
    }
    const intStart = j;
    if (text.charCodeAt(j) === 48) {
      j++;
      const next = text.charCodeAt(j);
      if (next === 120 || next === 88) {
        fail("badNumber", start, "value", { numberReason: "hex", found: readNumberish(start) });
      }
      if (isDigit(next)) {
        fail("badNumber", start, "value", {
          numberReason: "leadingZero",
          found: readNumberish(start)
        });
      }
    } else if (isDigit(text.charCodeAt(j))) {
      while (isDigit(text.charCodeAt(j))) j++;
    } else {
      const next = text.charCodeAt(j);
      fail("badNumber", start, "value", {
        numberReason: next === 46 ? "leadingDot" : "missingDigits",
        found: readNumberish(start)
      });
    }
    let integer = true;
    if (text.charCodeAt(j) === 46) {
      integer = false;
      j++;
      if (!isDigit(text.charCodeAt(j))) {
        fail("badNumber", start, "value", {
          numberReason: "missingDigits",
          found: readNumberish(start)
        });
      }
      while (isDigit(text.charCodeAt(j))) j++;
    }
    const e = text.charCodeAt(j);
    if (e === 101 || e === 69) {
      integer = false;
      j++;
      const sign = text.charCodeAt(j);
      if (sign === 43 || sign === 45) j++;
      if (!isDigit(text.charCodeAt(j))) {
        fail("badNumber", start, "value", {
          numberReason: "missingDigits",
          found: readNumberish(start)
        });
      }
      while (isDigit(text.charCodeAt(j))) j++;
    }
    const after = text.charCodeAt(j);
    if (after === 46 || j < n && isWordChar(after)) {
      fail("badNumber", start, "value", { numberReason: "malformed", found: readNumberish(start) });
    }
    const literal2 = text.slice(start, j);
    const value = Number(literal2);
    if (!Number.isFinite(value)) warn("numberOverflow", start, literal2, currentPath());
    else if (integer && j - intStart > 15 && BigInt(literal2) !== BigInt(value)) {
      warn("unsafeInteger", start, literal2, currentPath());
    }
    i = j;
    return value;
  };
  const parseString2 = (expected, path) => {
    const start = i;
    i++;
    let out = "";
    let chunkStart = i;
    let sawUnicodeEscape = false;
    for (; ; ) {
      if (i >= n) {
        fail("unterminatedString", start, expected, { found: '"', stringStartOffset: start });
      }
      const c = text.charCodeAt(i);
      if (c === 34) {
        out += text.slice(chunkStart, i);
        i++;
        break;
      }
      if (c === 92) {
        out += text.slice(chunkStart, i);
        const esc = text.charCodeAt(i + 1);
        switch (esc) {
          case 34:
            out += '"';
            break;
          case 92:
            out += "\\";
            break;
          case 47:
            out += "/";
            break;
          case 98:
            out += "\b";
            break;
          case 102:
            out += "\f";
            break;
          case 110:
            out += "\n";
            break;
          case 114:
            out += "\r";
            break;
          case 116:
            out += "	";
            break;
          case 117: {
            const hex = text.slice(i + 2, i + 6);
            if (!/^[0-9A-Fa-f]{4}$/.test(hex)) {
              fail("badUnicodeEscape", i, expected, {
                found: text.slice(i, Math.min(n, i + 6)),
                stringStartOffset: start
              });
            }
            out += String.fromCharCode(parseInt(hex, 16));
            sawUnicodeEscape = true;
            i += 4;
            break;
          }
          default:
            if (i + 1 >= n) {
              fail("unterminatedString", start, expected, {
                found: '"',
                stringStartOffset: start
              });
            }
            fail("badEscape", i, expected, {
              found: `\\${charAt(i + 1)}`,
              stringStartOffset: start
            });
        }
        i += 2;
        chunkStart = i;
        continue;
      }
      if (c < 32) {
        fail(c === 10 || c === 13 ? "newlineInString" : "controlChar", i, expected, {
          stringStartOffset: start
        });
      }
      i++;
    }
    if (sawUnicodeEscape && hasLoneSurrogate2(out)) {
      warn("loneSurrogate", start, text.slice(start, i), path());
    }
    return out;
  };
  const place = (value) => {
    const frame = top();
    if (!frame) {
      root = value;
      rootDone = true;
      return;
    }
    if (frame.kind === "[") {
      if (keepValue) frame.value.push(value);
    } else if (keepValue) {
      setKey(frame.value, frame.pendingKey, value);
    }
    frame.count++;
    frame.state = "value";
  };
  const countScalar = (type) => {
    stats.values++;
    if (type === "string") stats.strings++;
    else if (type === "number") stats.numbers++;
    else if (type === "boolean") stats.booleans++;
    else stats.nulls++;
    if (stack.length === 0) stats.root = type;
  };
  const startValue = () => {
    const expected = "value";
    if (i >= n) diagnose(expected);
    const c = text.charCodeAt(i);
    if (c === 123 || c === 91) {
      const parent = top();
      const kind = c === 123 ? "{" : "[";
      stats.values++;
      if (kind === "{") stats.objects++;
      else stats.arrays++;
      if (stack.length === 0) stats.root = kind === "{" ? "object" : "array";
      stack.push({
        kind,
        openOffset: i,
        state: "start",
        value: keepValue ? kind === "{" ? {} : [] : null,
        keys: kind === "{" ? /* @__PURE__ */ new Set() : null,
        pendingKey: "",
        commaOffset: -1,
        count: 0,
        parent,
        keyInParent: parent ? parent.kind === "[" ? parent.count : parent.pendingKey : ""
      });
      if (stack.length > stats.maxDepth) stats.maxDepth = stack.length;
      i++;
      return;
    }
    if (c === 34) {
      const value = parseString2(expected, currentPath);
      countScalar("string");
      place(value);
      return;
    }
    if (c === 45 || isDigit(c)) {
      const value = parseNumber2();
      countScalar("number");
      place(value);
      return;
    }
    for (const [word, value] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ]) {
      if (text.startsWith(word, i) && !isWordChar(text.charCodeAt(i + word.length))) {
        i += word.length;
        countScalar(value === null ? "null" : "boolean");
        place(value);
        return;
      }
    }
    diagnose(expected);
  };
  const close = (frame) => {
    stack.pop();
    i++;
    place(frame.value);
  };
  try {
    if (text.charCodeAt(0) === 65279) fail("byteOrderMark", 0, "value", { found: "\uFEFF" });
    skipWhitespace();
    startValue();
    for (; ; ) {
      skipWhitespace();
      const frame = top();
      if (!frame) break;
      const expected = expectationHere();
      if (i >= n) diagnose(expected);
      const c = text.charCodeAt(i);
      if (frame.kind === "[") {
        if (frame.state === "start" && c === 93) {
          close(frame);
        } else if (frame.state === "value") {
          if (c === 44) {
            frame.commaOffset = i;
            frame.state = "comma";
            i++;
          } else if (c === 93) close(frame);
          else afterValueProblem(frame, expected);
        } else if (frame.state === "comma" && c === 93) {
          fail("trailingComma", frame.commaOffset, expected, { found: "," });
        } else {
          startValue();
        }
        continue;
      }
      if (frame.state === "start" || frame.state === "comma") {
        if (c === 125) {
          if (frame.state === "comma") {
            fail("trailingComma", frame.commaOffset, expected, { found: "," });
          }
          close(frame);
        } else if (c === 34) {
          const keyOffset = i;
          const key = parseString2(expected, () => framePath(frame));
          stats.keys++;
          if (frame.keys?.has(key)) warn("duplicateKey", keyOffset, key, framePath(frame));
          else frame.keys?.add(key);
          frame.pendingKey = key;
          frame.state = "key";
        } else {
          diagnose(expected);
        }
      } else if (frame.state === "key") {
        if (c === 58) {
          frame.state = "colon";
          i++;
        } else {
          fail("missingColon", i, expected);
        }
      } else if (frame.state === "colon") {
        startValue();
      } else if (c === 44) {
        frame.commaOffset = i;
        frame.state = "comma";
        i++;
      } else if (c === 125) {
        close(frame);
      } else {
        afterValueProblem(frame, expected);
      }
    }
    skipWhitespace();
    if (i < n) {
      const c = text.charCodeAt(i);
      if (c === 47 && (text.charCodeAt(i + 1) === 47 || text.charCodeAt(i + 1) === 42)) {
        fail("comment", i, "end", { found: text.slice(i, i + 2) });
      }
      fail("extraContent", i, "end");
    }
  } catch (caught) {
    if (!(caught instanceof Failure)) throw caught;
    const { offset, openerOffset, openerChar, stringStartOffset, ...rest } = caught.error;
    const error = { ...rest, at: lines.position(offset) };
    if (openerOffset !== void 0 && openerChar) {
      error.opener = { char: openerChar, at: lines.position(openerOffset) };
    }
    if (stringStartOffset !== void 0) error.stringStart = lines.position(stringStartOffset);
    return { ok: false, error, warnings, warningCounts };
  }
  return { ok: true, value: keepValue ? root : void 0, stats, warnings, warningCounts };
  function afterValueProblem(frame, expected) {
    const c = text.charCodeAt(i);
    if (c === 125 || c === 93) return fail("mismatchedBracket", i, expected, { opener: frame });
    if (c === 47 && (text.charCodeAt(i + 1) === 47 || text.charCodeAt(i + 1) === 42)) {
      return fail("comment", i, expected, { found: text.slice(i, i + 2) });
    }
    if (c === 58 && frame.kind === "[") return fail("unexpectedChar", i, expected);
    if (c === 34 || c === 39 || c === 123 || c === 91 || c === 45 || isWordChar(c) || SMART_QUOTES.has(charAt(i))) {
      return fail("missingComma", i, expected);
    }
    return fail("unexpectedChar", i, expected);
  }
}
function hasLoneSurrogate2(value) {
  for (let k = 0; k < value.length; k++) {
    const c = value.charCodeAt(k);
    if (c >= 55296 && c <= 56319) {
      const next = value.charCodeAt(k + 1);
      if (next >= 56320 && next <= 57343) k++;
      else return true;
    } else if (c >= 56320 && c <= 57343) {
      return true;
    }
  }
  return false;
}

// ../../../eaglekit/src/engines/xml-markup/parse.ts
var MAX_DEPTH2 = 1e3;
var START = code`:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\u{10000}-\\u{EFFFF}`;
var REST = code`${START}\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040`;
var NAME = new RegExp(`[${START}][${REST}]*`, "uy");
var REFERENCE = new RegExp(`&(?:#([0-9]+)|#x([0-9a-fA-F]+)|([${START}][${REST}]*));`, "uy");
var PREDEFINED = /* @__PURE__ */ new Set(["amp", "lt", "gt", "quot", "apos"]);
var Failure2 = class {
  constructor(code2, offset, extra = {}) {
    this.code = code2;
    this.offset = offset;
    this.extra = extra;
  }
  code;
  offset;
  extra;
};
function isXmlChar(cp) {
  return cp === 9 || cp === 10 || cp === 13 || cp >= 32 && cp <= 55295 || cp >= 57344 && cp <= 65533 || cp >= 65536 && cp <= 1114111;
}
function positionOf(text, offset) {
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lineStart = i + 1;
    }
  }
  let column = 1;
  for (let i = lineStart; i < offset && i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit >= 55296 && unit <= 56319 && i + 1 < offset) i++;
    column++;
  }
  return { line, column };
}
function firstIllegalChar(text) {
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit >= 55296 && unit <= 56319) {
      const next = text.charCodeAt(i + 1);
      if (next >= 56320 && next <= 57343) {
        i++;
        continue;
      }
      return i;
    }
    if (!isXmlChar(unit)) return i;
  }
  return -1;
}
function isSpace(code2) {
  return code2 === 32 || code2 === 9 || code2 === 10 || code2 === 13;
}
function readName(text, at) {
  NAME.lastIndex = at;
  const match = NAME.exec(text);
  return match ? match[0] : null;
}
function parseXml(input) {
  try {
    return parse(input);
  } catch (error) {
    if (!(error instanceof Failure2)) throw error;
    const { line, column } = positionOf(input, error.offset);
    return {
      ok: false,
      problem: { code: error.code, line, column, offset: error.offset, ...error.extra }
    };
  }
}
function parse(text) {
  const length = text.length;
  if (text.trim() === "" || text.charCodeAt(0) === 65279 && text.slice(1).trim() === "") {
    throw new Failure2("empty", 0);
  }
  const illegal = firstIllegalChar(text);
  if (illegal >= 0) {
    const cp = text.codePointAt(illegal) ?? 0;
    throw new Failure2("illegalChar", illegal, {
      name: `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`
    });
  }
  const begin = text.charCodeAt(0) === 65279 ? 1 : 0;
  const nodes = [];
  const stack = [];
  const declared2 = /* @__PURE__ */ new Set();
  const names = /* @__PURE__ */ new Set();
  const stats = {
    root: "",
    elements: 0,
    attributes: 0,
    maxDepth: 0,
    distinctNames: 0,
    comments: 0,
    cdata: 0,
    processingInstructions: 0,
    namespaces: 0,
    doctype: false,
    version: null,
    encoding: null,
    entitiesUnchecked: false
  };
  let root = null;
  let rootClosed = false;
  let i = begin;
  let line = 1;
  let lineCountedTo = 0;
  const lineAt = (offset) => {
    for (let k = lineCountedTo; k < offset; k++) if (text.charCodeAt(k) === 10) line++;
    lineCountedTo = Math.max(lineCountedTo, offset);
    return line;
  };
  const append = (node) => {
    const top = stack[stack.length - 1];
    if (top) top.element.children.push(node);
    else nodes.push(node);
  };
  const checkReferences = (segment, offset) => {
    let at = segment.indexOf("&");
    while (at >= 0) {
      REFERENCE.lastIndex = at;
      const match = REFERENCE.exec(segment);
      if (!match) throw new Failure2("badEntity", offset + at);
      const [whole, decimal, hex, entity] = match;
      if (decimal !== void 0 || hex !== void 0) {
        const cp = decimal !== void 0 ? Number(decimal) : parseInt(hex ?? "", 16);
        if (!Number.isFinite(cp) || !isXmlChar(cp)) throw new Failure2("badCharRef", offset + at);
      } else if (entity !== void 0 && !PREDEFINED.has(entity) && !declared2.has(entity) && !stats.entitiesUnchecked) {
        throw new Failure2("undefinedEntity", offset + at, { name: entity });
      }
      at = segment.indexOf("&", at + whole.length);
    }
  };
  while (i < length) {
    if (text.charCodeAt(i) !== 60) {
      const next = text.indexOf("<", i);
      const end = next < 0 ? length : next;
      const raw = text.slice(i, end);
      if (stack.length === 0) {
        const firstContent = raw.search(/[^ \t\r\n]/);
        if (firstContent >= 0) throw new Failure2("textOutsideRoot", i + firstContent);
      } else {
        checkReferences(raw, i);
        const cdataEnd = raw.indexOf("]]>");
        if (cdataEnd >= 0) throw new Failure2("cdataEndInText", i + cdataEnd);
      }
      append({ kind: "text", raw });
      i = end;
      continue;
    }
    if (text.startsWith("<?", i)) {
      const close = text.indexOf("?>", i + 2);
      if (close < 0) throw new Failure2("unclosedPi", i);
      const target = readName(text, i + 2);
      if (target === null) throw new Failure2("badName", i + 2);
      const after = text.charCodeAt(i + 2 + target.length);
      if (!isSpace(after) && i + 2 + target.length !== close) throw new Failure2("badName", i + 2);
      const raw = text.slice(i, close + 2);
      if (target.toLowerCase() === "xml") {
        if (target !== "xml" || i !== begin) throw new Failure2("misplacedDeclaration", i);
        const version = /^<\?xml[ \t\r\n]+version[ \t\r\n]*=[ \t\r\n]*(["'])(1\.[0-9]+)\1/.exec(
          raw
        );
        if (!version) throw new Failure2("badDeclaration", i);
        stats.version = version[2] ?? null;
        const encoding = /[ \t\r\n]encoding[ \t\r\n]*=[ \t\r\n]*(["'])([A-Za-z][A-Za-z0-9._-]*)\1/.exec(raw);
        stats.encoding = encoding?.[2] ?? null;
        nodes.push({ kind: "declaration", raw });
      } else {
        stats.processingInstructions++;
        append({ kind: "pi", raw });
      }
      i = close + 2;
      continue;
    }
    if (text.startsWith("<!--", i)) {
      const close = text.indexOf("-->", i + 4);
      if (close < 0) throw new Failure2("unclosedComment", i);
      const body = text.slice(i + 4, close);
      const hyphens = body.indexOf("--");
      if (hyphens >= 0) throw new Failure2("doubleHyphen", i + 4 + hyphens);
      if (body.endsWith("-")) throw new Failure2("doubleHyphen", close - 1);
      stats.comments++;
      append({ kind: "comment", raw: text.slice(i, close + 3) });
      i = close + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", i)) {
      if (stack.length === 0) throw new Failure2("cdataOutsideRoot", i);
      const close = text.indexOf("]]>", i + 9);
      if (close < 0) throw new Failure2("unclosedCdata", i);
      stats.cdata++;
      append({ kind: "cdata", raw: text.slice(i, close + 3) });
      i = close + 3;
      continue;
    }
    if (text.startsWith("<!DOCTYPE", i)) {
      if (root !== null || stats.doctype) throw new Failure2("misplacedDoctype", i);
      const close = doctypeEnd(text, i + 9);
      if (close < 0) throw new Failure2("unclosedDoctype", i);
      const raw = text.slice(i, close + 1);
      stats.doctype = true;
      const open2 = raw.indexOf("[");
      const subset = open2 >= 0 ? raw.slice(open2) : "";
      const head = open2 >= 0 ? raw.slice(0, open2) : raw;
      if (/[ \t\r\n](SYSTEM|PUBLIC)[ \t\r\n]/.test(head) || subset.includes("%")) {
        stats.entitiesUnchecked = true;
      }
      for (const match of subset.matchAll(/<!ENTITY[ \t\r\n]+([^ \t\r\n%]+)/g)) {
        if (match[1] !== void 0) declared2.add(match[1]);
      }
      nodes.push({ kind: "doctype", raw });
      i = close + 1;
      continue;
    }
    if (text.startsWith("<!", i)) throw new Failure2("badMarkup", i);
    if (text.startsWith("</", i)) {
      const name2 = readName(text, i + 2);
      if (name2 === null) throw new Failure2("badName", i + 2);
      let at2 = i + 2 + name2.length;
      while (at2 < length && isSpace(text.charCodeAt(at2))) at2++;
      if (text.charCodeAt(at2) !== 62) throw new Failure2("badEndTag", at2, { name: name2 });
      const top = stack.pop();
      if (top === void 0) throw new Failure2("unexpectedEndTag", i, { name: name2 });
      if (top.element.name !== name2) {
        throw new Failure2("mismatchedTag", i, {
          name: name2,
          expected: top.element.name,
          openedLine: top.line
        });
      }
      top.element.end = at2 + 1;
      top.element.contentEnd = i;
      if (stack.length === 0) rootClosed = true;
      i = at2 + 1;
      continue;
    }
    const name = readName(text, i + 1);
    if (name === null) {
      const next = text.charCodeAt(i + 1);
      throw new Failure2(Number.isNaN(next) || isSpace(next) ? "strayLessThan" : "badName", i);
    }
    if (stack.length === 0 && root !== null) throw new Failure2("multipleRoots", i, { name });
    const element = {
      kind: "element",
      name,
      attributes: [],
      children: [],
      selfClosing: false,
      start: i,
      end: i,
      contentStart: i,
      contentEnd: i
    };
    const seen = /* @__PURE__ */ new Set();
    let at = i + 1 + name.length;
    let closed = false;
    while (at < length) {
      const before = at;
      while (at < length && isSpace(text.charCodeAt(at))) at++;
      if (text.startsWith("/>", at)) {
        element.selfClosing = true;
        at += 2;
        closed = true;
        break;
      }
      if (text.charCodeAt(at) === 62) {
        at += 1;
        closed = true;
        break;
      }
      if (at >= length) break;
      if (at === before) throw new Failure2("missingSpace", at);
      const attribute = readName(text, at);
      if (attribute === null) throw new Failure2("badAttribute", at);
      at += attribute.length;
      while (at < length && isSpace(text.charCodeAt(at))) at++;
      if (text.charCodeAt(at) !== 61) {
        throw new Failure2("attributeWithoutValue", at, { name: attribute });
      }
      at++;
      while (at < length && isSpace(text.charCodeAt(at))) at++;
      const quote = text[at];
      if (quote !== '"' && quote !== "'")
        throw new Failure2("unquotedAttribute", at, { name: attribute });
      const valueEnd = text.indexOf(quote, at + 1);
      if (valueEnd < 0) throw new Failure2("unfinishedTag", i, { name });
      const value = text.slice(at + 1, valueEnd);
      const lt = value.indexOf("<");
      if (lt >= 0) throw new Failure2("ltInAttribute", at + 1 + lt, { name: attribute });
      checkReferences(value, at + 1);
      if (seen.has(attribute)) throw new Failure2("duplicateAttribute", before, { name: attribute });
      seen.add(attribute);
      if (attribute === "xmlns" || attribute.startsWith("xmlns:")) stats.namespaces++;
      element.attributes.push({ name: attribute, value, quote });
      at = valueEnd + 1;
    }
    if (!closed) throw new Failure2("unfinishedTag", i, { name });
    element.contentStart = at;
    element.contentEnd = at;
    if (root === null) root = element;
    stats.elements++;
    stats.attributes += element.attributes.length;
    names.add(name);
    append(element);
    const depth = stack.length + 1;
    if (depth > MAX_DEPTH2) throw new Failure2("tooDeep", i);
    if (depth > stats.maxDepth) stats.maxDepth = depth;
    if (element.selfClosing) {
      element.end = at;
      if (stack.length === 0) rootClosed = true;
    } else {
      stack.push({ element, line: lineAt(i) });
    }
    i = at;
  }
  const open = stack[stack.length - 1];
  if (open) {
    throw new Failure2("unclosedTag", open.element.start, {
      name: open.element.name,
      openedLine: open.line
    });
  }
  if (root === null || !rootClosed) throw new Failure2("noRoot", length);
  stats.root = root.name;
  stats.distinctNames = names.size;
  return { ok: true, document: { nodes, root }, stats };
}
function doctypeEnd(text, from) {
  let inSubset = false;
  for (let k = from; k < text.length; k++) {
    const ch = text[k];
    if (ch === '"' || ch === "'") {
      const close = text.indexOf(ch, k + 1);
      if (close < 0) return -1;
      k = close;
    } else if (inSubset && text.startsWith("<!--", k)) {
      const close = text.indexOf("-->", k + 4);
      if (close < 0) return -1;
      k = close + 2;
    } else if (ch === "[") {
      inSubset = true;
    } else if (ch === "]") {
      inSubset = false;
    } else if (ch === ">" && !inSubset) {
      return k;
    }
  }
  return -1;
}

// ../../../eaglekit/src/engines/xml-markup/strings.ts
var s6 = defineStrings("engines/xml-markup", {
  empty: "There is no XML here yet.",
  noRoot: "The document has no root element.",
  multipleRoots: (name) => `A second top-level element <${name}> was found. An XML document has exactly one root element.`,
  textOutsideRoot: "Text was found outside the root element. Only comments and processing instructions may sit there.",
  unclosedTag: (name, line) => `The element <${name}> opened on line ${line} is never closed.`,
  unfinishedTag: (name) => `The tag <${name}> is not finished: its closing > is missing.`,
  mismatchedTag: (found, expected, line) => `Found </${found}> where </${expected}> was expected (it was opened on line ${line}).`,
  unexpectedEndTag: (name) => `Found </${name}> but no element is open to close.`,
  badEndTag: (name) => `The closing tag </${name}> has something other than > after its name.`,
  badName: "A tag or processing instruction has a missing or invalid name.",
  strayLessThan: "A < sign is not followed by a tag name. Write &lt; for a literal <.",
  badMarkup: "Unknown markup after <!. Expected a comment, a CDATA section or a DOCTYPE.",
  missingSpace: "Attributes must be separated from the tag name and from each other by a space.",
  badAttribute: "An attribute has an invalid name.",
  attributeWithoutValue: (name) => `The attribute ${name} has no value. In XML every attribute needs ="value".`,
  unquotedAttribute: (name) => `The value of the attribute ${name} must be in quotes.`,
  duplicateAttribute: (name) => `The attribute ${name} appears twice on the same element.`,
  ltInAttribute: (name) => `The value of the attribute ${name} contains <, which must be written &lt;.`,
  badEntity: "An & is not part of an entity reference. Write &amp; for a literal &.",
  undefinedEntity: (name) => `The entity &${name}; is not defined. XML predefines only &amp; &lt; &gt; &quot; and &apos;.`,
  badCharRef: "A character reference points to a character that XML does not allow.",
  illegalChar: (codePoint) => `The character ${codePoint} is not allowed in XML.`,
  unclosedComment: "A comment is opened with <!-- but never closed with -->.",
  doubleHyphen: "A comment contains -- or ends with -, which XML does not allow.",
  unclosedCdata: "A CDATA section is opened but never closed with ]]>.",
  cdataOutsideRoot: "A CDATA section was found outside the root element.",
  cdataEndInText: "The sequence ]]> appears in text. Write ]]&gt; instead.",
  unclosedPi: "A processing instruction is opened with <? but never closed with ?>.",
  misplacedDeclaration: "The XML declaration <?xml \u2026?> may only appear at the very start of the document.",
  badDeclaration: 'The XML declaration must start with a version, such as <?xml version="1.0"?>.',
  unclosedDoctype: "The DOCTYPE declaration is never closed.",
  misplacedDoctype: "A DOCTYPE may appear only once, before the root element.",
  tooDeep: (limit) => `Elements are nested more than ${limit} levels deep.`,
  position: (line, column) => `Line ${line}, column ${column}`
});

// ../../../eaglekit/src/engines/xml-markup/index.ts
function describeXmlProblem(problem) {
  const name = problem.name ?? "";
  switch (problem.code) {
    case "empty":
      return s6.empty;
    case "noRoot":
      return s6.noRoot;
    case "multipleRoots":
      return s6.multipleRoots(name);
    case "textOutsideRoot":
      return s6.textOutsideRoot;
    case "unclosedTag":
      return s6.unclosedTag(name, problem.openedLine ?? problem.line);
    case "unfinishedTag":
      return s6.unfinishedTag(name);
    case "mismatchedTag":
      return s6.mismatchedTag(name, problem.expected ?? "", problem.openedLine ?? problem.line);
    case "unexpectedEndTag":
      return s6.unexpectedEndTag(name);
    case "badEndTag":
      return s6.badEndTag(name);
    case "badName":
      return s6.badName;
    case "strayLessThan":
      return s6.strayLessThan;
    case "badMarkup":
      return s6.badMarkup;
    case "missingSpace":
      return s6.missingSpace;
    case "badAttribute":
      return s6.badAttribute;
    case "attributeWithoutValue":
      return s6.attributeWithoutValue(name);
    case "unquotedAttribute":
      return s6.unquotedAttribute(name);
    case "duplicateAttribute":
      return s6.duplicateAttribute(name);
    case "ltInAttribute":
      return s6.ltInAttribute(name);
    case "badEntity":
      return s6.badEntity;
    case "undefinedEntity":
      return s6.undefinedEntity(name);
    case "badCharRef":
      return s6.badCharRef;
    case "illegalChar":
      return s6.illegalChar(name);
    case "unclosedComment":
      return s6.unclosedComment;
    case "doubleHyphen":
      return s6.doubleHyphen;
    case "unclosedCdata":
      return s6.unclosedCdata;
    case "cdataOutsideRoot":
      return s6.cdataOutsideRoot;
    case "cdataEndInText":
      return s6.cdataEndInText;
    case "unclosedPi":
      return s6.unclosedPi;
    case "misplacedDeclaration":
      return s6.misplacedDeclaration;
    case "badDeclaration":
      return s6.badDeclaration;
    case "unclosedDoctype":
      return s6.unclosedDoctype;
    case "misplacedDoctype":
      return s6.misplacedDoctype;
    case "tooDeep":
      return s6.tooDeep(MAX_DEPTH2);
  }
}
function describeXmlPosition(problem) {
  return s6.position(problem.line, problem.column);
}

// ../../../eaglekit/src/engines/xml-json/strings.ts
var s7 = defineStrings("engines/xml-json", {
  tooDeep: (max) => `The JSON is nested more than ${max} levels deep, too deep to write as XML.`,
  badRoot: (name) => `\u201C${name}\u201D cannot be the name of an XML element.`,
  badRootDetail: "A name starts with a letter or an underscore and holds only letters, digits, hyphens, underscores and periods.",
  attributeNotScalar: (key) => `\u201C${key}\u201D would be an attribute, but it holds an object or a list. Attributes hold a single value.`,
  duplicateAttribute: (name, element) => `Two keys would both become the attribute \u201C${name}\u201D of \u201C${element}\u201D, and an element can have each attribute only once.`,
  attributeGroupNotObject: (key) => `\u201C${key}\u201D should hold an object of attribute names and values.`
});

// ../../../eaglekit/src/engines/xml-json/index.ts
var GROUP_KEY = "@attributes";
function bag() {
  return /* @__PURE__ */ Object.create(null);
}
function put(target, key, value, forceList) {
  if (!Object.prototype.hasOwnProperty.call(target, key)) {
    target[key] = forceList ? [value] : value;
    return;
  }
  const existing = target[key];
  if (Array.isArray(existing)) existing.push(value);
  else target[key] = [existing, value];
}
var PREDEFINED2 = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
var REFERENCE2 = /&(?:#(\d+)|#x([0-9a-fA-F]+)|([^\s&;]+));/g;
function decode(raw, counter) {
  return raw.replace(REFERENCE2, (whole, decimal, hex, name) => {
    if (decimal !== void 0) return String.fromCodePoint(Number.parseInt(decimal, 10));
    if (hex !== void 0) return String.fromCodePoint(Number.parseInt(hex, 16));
    const known = name === void 0 ? void 0 : PREDEFINED2[name];
    if (known !== void 0) return known;
    counter.custom++;
    return whole;
  });
}
var PLAIN_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d{1,3})?$/;
function typedValue(text) {
  if (text === "true") return true;
  if (text === "false") return false;
  if (!PLAIN_NUMBER.test(text) || text === "-0") return text;
  const digits = text.replace(/[eE].*$/, "").replace(/[-.]/g, "").replace(/^0+/, "");
  if (digits.length > 15) return text;
  const value = Number(text);
  if (value === 0 && digits !== "") return text;
  return Number.isFinite(value) ? value : text;
}
function convertElement(element, options, counter) {
  counter.elements++;
  const scalar = (text2) => options.detectTypes ? typedValue(text2) : text2;
  const out = bag();
  let hasKeys = false;
  if (options.attributes !== "drop" && element.attributes.length > 0) {
    const target = options.attributes === "group" ? bag() : out;
    for (const attribute of element.attributes) {
      const normalised = attribute.value.replace(/\r\n?/g, "\n").replace(/[\t\n]/g, " ");
      const name = options.attributes === "group" ? attribute.name : options.prefix + attribute.name;
      put(target, name, scalar(decode(normalised, counter)), false);
    }
    if (options.attributes === "group") out[GROUP_KEY] = target;
    hasKeys = true;
  }
  const texts = [];
  for (const child of element.children) {
    if (child.kind === "element") {
      put(out, child.name, convertElement(child, options, counter), options.arrays === "always");
      hasKeys = true;
    } else if (child.kind === "text") {
      texts.push(decode(child.raw.replace(/\r\n?/g, "\n"), counter));
    } else if (child.kind === "cdata") {
      texts.push(child.raw.slice("<![CDATA[".length, -"]]>".length).replace(/\r\n?/g, "\n"));
    }
  }
  const pieces = hasKeys ? texts.filter((text2) => /\S/.test(text2)) : texts;
  let text = options.trim ? pieces.map((piece) => piece.trim()).join(" ") : pieces.join("");
  if (options.trim) text = text.trim();
  if (!hasKeys && options.text === "compact") return scalar(text);
  if (text !== "" || !hasKeys && options.text === "always") {
    put(out, options.textKey, scalar(text), false);
  }
  return out;
}
function xmlToJson(xml, options) {
  const parsed = parseXml(xml);
  if (!parsed.ok) {
    throw new ToolError(describeXmlProblem(parsed.problem), {
      detail: describeXmlPosition(parsed.problem)
    });
  }
  const counter = { custom: 0, elements: 0 };
  const root = parsed.document.root;
  const value = bag();
  value[root.name] = convertElement(root, options, counter);
  return { value, elements: counter.elements, customEntities: counter.custom };
}
var NAME_START = /[A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�]/;
var NAME_REST = /[-.0-9A-Za-z_·À-ÖØ-öø-ͽͿ-῿‌-‍‿-⁀⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�]/;
function isXmlName(name) {
  if (name === "") return false;
  const chars = [...name];
  return chars.every((char, index) => {
    if (char === ":") return index > 0 && index < chars.length - 1;
    return index === 0 ? NAME_START.test(char) : NAME_REST.test(char);
  });
}
function toXmlName(name) {
  const chars = [...name].map((char) => NAME_REST.test(char) ? char : "_");
  const first = chars[0];
  if (first === void 0) return "_";
  if (!NAME_START.test(first)) chars.unshift("_");
  return chars.join("");
}
var NOT_XML_CHAR = /([\uD800-\uDBFF][\uDC00-\uDFFF])|[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF\uD800-\uDFFF]/g;
function clean(text, state) {
  return text.replace(NOT_XML_CHAR, (_match, pair) => {
    if (pair !== void 0) return pair;
    state.replaced++;
    return "\uFFFD";
  });
}
function escapeText(text, state) {
  return clean(text, state).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttribute(text, state) {
  return clean(text, state).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/\t/g, "&#9;").replace(/\n/g, "&#10;").replace(/\r/g, "&#13;");
}
function scalarText(value) {
  if (value === null || value === void 0) return "";
  return String(value);
}
function elementName(key, state) {
  if (isXmlName(key)) return key;
  state.renamed++;
  return toXmlName(key);
}
function isScalar(value) {
  return value === null || typeof value !== "object";
}
function writeElement(name, value, depth, state) {
  if (depth > MAX_DEPTH2) throw new ToolError(s7.tooDeep(MAX_DEPTH2));
  const { options } = state;
  const pad = options.indent.repeat(depth);
  state.elements++;
  if (Array.isArray(value)) {
    writeOpen(name, [], pad, state, value.length === 0);
    for (const item of value) writeElement(options.itemName, item, depth + 1, state);
    if (value.length > 0) state.lines.push(`${pad}</${name}>`);
    return;
  }
  if (isScalar(value)) {
    const text2 = scalarText(value);
    state.lines.push(
      text2 === "" ? `${pad}<${name}/>` : `${pad}<${name}>${escapeText(text2, state)}</${name}>`
    );
    return;
  }
  const attributes = [];
  const used = /* @__PURE__ */ new Set();
  const children2 = [];
  let text = null;
  for (const [key, child] of Object.entries(value)) {
    if (key === options.textKey && isScalar(child)) {
      text = (text ?? "") + scalarText(child);
    } else if (key === GROUP_KEY) {
      if (child === null || typeof child !== "object" || Array.isArray(child)) {
        throw new ToolError(s7.attributeGroupNotObject(key));
      }
      for (const [attribute, attributeValue] of Object.entries(child)) {
        if (!isScalar(attributeValue)) throw new ToolError(s7.attributeNotScalar(attribute));
        attributes.push(attributePair(name, attribute, attributeValue, state, used));
      }
    } else if (options.prefix !== "" && key.startsWith(options.prefix) && key.length > options.prefix.length) {
      if (!isScalar(child)) throw new ToolError(s7.attributeNotScalar(key));
      attributes.push(attributePair(name, key.slice(options.prefix.length), child, state, used));
    } else {
      children2.push([key, child]);
    }
  }
  if (children2.length === 0) {
    if (text === null || text === "") {
      writeOpen(name, attributes, pad, state, true);
    } else {
      state.lines.push(
        `${pad}<${name}${attributesText(attributes)}>${escapeText(text, state)}</${name}>`
      );
    }
    return;
  }
  writeOpen(name, attributes, pad, state, false);
  if (text !== null && text !== "")
    state.lines.push(`${pad}${options.indent}${escapeText(text, state)}`);
  for (const [key, child] of children2) {
    const childName = elementName(key, state);
    if (Array.isArray(child)) {
      for (const item of child) writeElement(childName, item, depth + 1, state);
    } else {
      writeElement(childName, child, depth + 1, state);
    }
  }
  state.lines.push(`${pad}</${name}>`);
}
function attributePair(element, key, value, state, used) {
  const name = elementName(key, state);
  if (used.has(name)) throw new ToolError(s7.duplicateAttribute(name, element));
  used.add(name);
  return `${name}="${escapeAttribute(scalarText(value), state)}"`;
}
function attributesText(attributes) {
  return attributes.length === 0 ? "" : ` ${attributes.join(" ")}`;
}
function writeOpen(name, attributes, pad, state, empty) {
  state.lines.push(`${pad}<${name}${attributesText(attributes)}${empty ? "/>" : ">"}`);
}
var DECLARATION = code`<?xml version="1.0" encoding="UTF-8"?>`;
function jsonToXml(value, options) {
  const state = { options, lines: [], elements: 0, renamed: 0, replaced: 0 };
  if (options.declaration) state.lines.push(DECLARATION);
  const entries = value !== null && typeof value === "object" && !Array.isArray(value) ? Object.entries(value) : [];
  const only = entries.length === 1 ? entries[0] : void 0;
  if (options.unwrap && only && !Array.isArray(only[1])) {
    writeElement(elementName(only[0], state), only[1], 0, state);
  } else {
    if (!isXmlName(options.root)) {
      throw new ToolError(s7.badRoot(options.root), { detail: s7.badRootDetail });
    }
    writeElement(options.root, value, 0, state);
  }
  const separator = options.indent === "" ? "" : "\n";
  return {
    xml: state.lines.join(separator) + separator,
    elements: state.elements,
    renamed: state.renamed,
    replacedCharacters: state.replaced
  };
}

// ../../../eaglekit/src/tools/data/json-to-xml/strings.ts
var s8 = defineStrings("data/json-to-xml", {
  root: "Root element",
  unwrap: "Use the only key as the root",
  unwrapHelp: "When the JSON is an object with one key, that key becomes the root element.",
  prefix: "Attribute prefix",
  prefixHelp: "Keys starting with this become attributes. Leave empty for none.",
  textKey: "Text key",
  textKeyHelp: "A key whose value becomes the element\u2019s own text.",
  itemName: "List item element",
  itemNameHelp: "Names the items of a list inside a list, or of a list at the top.",
  indent: "Indent",
  twoSpaces: "2 spaces",
  fourSpaces: "4 spaces",
  tab: "Tab",
  none: "None",
  declaration: "XML declaration",
  inputLabel: "JSON",
  inputPlaceholder: "Paste or type JSON, or open a .json file.",
  outputLabel: "XML",
  invalidJson: "That is not valid JSON.",
  position: (line, column) => `Line ${line}, column ${column}.`,
  badItemName: (name) => `\u201C${name}\u201D cannot be the name of an XML element.`,
  emptyTextKey: "The text key cannot be empty.",
  summary: (elements) => `Wrote ${pluralize(elements, "element")}.`,
  renamed: (count) => `${pluralize(count, "key was", "keys were")} not a valid XML name and ${count === 1 ? "was" : "were"} changed, such as \u201Cfirst name\u201D to first_name.`,
  replaced: (count) => `${pluralize(count, "character")} that XML cannot hold ${count === 1 ? "was" : "were"} replaced with \uFFFD.`,
  unsafeNumbers: (count) => `${pluralize(count, "number has", "numbers have")} more digits than JavaScript keeps exactly, so ${count === 1 ? "its" : "their"} last digits may differ. Quote long numbers in the JSON to keep them exact.`,
  sample: `{
  "order": {
    "@id": "A-1042",
    "@status": "shipped",
    "customer": {
      "name": "Zo\xEB Martin",
      "email": "zoe@example.com"
    },
    "item": [
      { "@sku": "TEA-01", "name": "Sencha green tea", "quantity": 2, "price": 7.5 },
      { "@sku": "CUP-03", "name": "Stoneware cup", "quantity": 1, "price": 14 }
    ],
    "note": "Leave at the door & ring twice",
    "gift": false
  }
}
`
});

// ../../../eaglekit/src/tools/data/json-to-xml/logic.ts
var INDENT = {
  "2": "  ",
  "4": "    ",
  tab: "	",
  none: ""
};
function convert4(input, options) {
  const parsed = parseJsonSource(input);
  if (!parsed.ok) {
    throw new ToolError(s8.invalidJson, {
      detail: s8.position(parsed.error.at.line, parsed.error.at.column)
    });
  }
  if (options.textKey === "") throw new ToolError(s8.emptyTextKey);
  if (!isXmlName(options.itemName)) throw new ToolError(s8.badItemName(options.itemName));
  const result = jsonToXml(parsed.value, {
    root: options.root.trim(),
    unwrap: options.unwrap,
    prefix: options.prefix,
    textKey: options.textKey,
    itemName: options.itemName,
    indent: INDENT[options.indent],
    declaration: options.declaration
  });
  const warnings = [];
  if (result.renamed > 0) warnings.push(s8.renamed(result.renamed));
  if (result.replacedCharacters > 0) warnings.push(s8.replaced(result.replacedCharacters));
  const unsafe = parsed.warningCounts.unsafeInteger + parsed.warningCounts.numberOverflow;
  if (unsafe > 0) warnings.push(s8.unsafeNumbers(unsafe));
  return { output: result.xml, summary: s8.summary(result.elements), warnings };
}

// ../../../eaglekit/src/tools/data/json-to-xml/options.ts
var fields5 = {
  root: field.text(s8.root, "root", { mono: true, maxLength: 64 }),
  unwrap: field.toggle(s8.unwrap, true, { help: s8.unwrapHelp }),
  prefix: field.text(s8.prefix, "@", { mono: true, maxLength: 16, help: s8.prefixHelp }),
  textKey: field.text(s8.textKey, "#text", { mono: true, maxLength: 32, help: s8.textKeyHelp }),
  itemName: field.text(s8.itemName, "item", { mono: true, maxLength: 64, help: s8.itemNameHelp }),
  indent: field.segmented(
    s8.indent,
    { "2": s8.twoSpaces, "4": s8.fourSpaces, tab: s8.tab, none: s8.none },
    "2"
  ),
  declaration: field.toggle(s8.declaration, true)
};

// ../../../eaglekit/src/tools/data/normal-distribution-calculator/strings.ts
var s9 = defineStrings("data/normal-distribution-calculator", {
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
  if (!Number.isFinite(mean)) throw new ToolError(s9.needMean);
  if (!Number.isFinite(sd)) throw new ToolError(s9.needSd);
  if (!(sd > 0)) throw new ToolError(s9.sdPositive);
}
function solve(inputs) {
  check(inputs);
  const { mean, sd, find } = inputs;
  const toZ = (x2) => (x2 - mean) / sd;
  if (find === "below" || find === "above") {
    if (!Number.isFinite(inputs.x)) throw new ToolError(s9.needX);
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
    if (!Number.isFinite(lower) || !Number.isFinite(upper)) throw new ToolError(s9.needBounds);
    if (lower > upper) throw new ToolError(s9.boundsOrder);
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
  if (!Number.isFinite(percent)) throw new ToolError(s9.needPercent);
  if (!(percent > 0 && percent < 100)) throw new ToolError(s9.percentRange);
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
  if (1 - p < 1e-4) return s9.oneMinus(tiny(1 - p));
  return formatNumber(p, 6);
}
function tiny(p) {
  const [mantissa = "0", exponent = "0"] = p.toExponential(4).split("e");
  return s9.scientific(mantissa, String(Number(exponent)));
}
function formatPercent(p) {
  if (p > 0 && p < 1e-6) return s9.percentTiny;
  if (p < 1 && p > 1 - 1e-6) return s9.percentNearlyAll;
  return s9.percentValue(formatNumber(p * 100, 4));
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
        text: s9.valueSummary(formatPercent(result.probability), formatValue(x))
      },
      sections: [
        {
          kind: "stats",
          stats: [
            { label: s9.valueAt, value: formatValue(x) },
            { label: s9.zScore, value: formatNumber(z, 4) }
          ]
        },
        {
          kind: "rows",
          title: s9.details,
          rows: [
            { label: s9.belowShare, value: formatPercent(result.probability), mono: true },
            { label: s9.aboveShare, value: formatPercent(result.complement), mono: true },
            {
              label: s9.topCut(formatPercent(result.probability)),
              value: formatValue(top),
              mono: true
            },
            {
              label: s9.middle(formatPercent(result.probability)),
              value: s9.range(formatValue(mean - half * sd), formatValue(mean + half * sd)),
              mono: true
            },
            {
              label: s9.formula,
              value: s9.valueFormula(meanText, formatNumber(z, 4), sdText),
              mono: true
            }
          ]
        }
      ]
    };
  }
  const zRows = result.z.length === 1 ? [zRow(s9.zScore, result.z[0] ?? 0)] : [zRow(s9.zLower, result.z[0] ?? 0), zRow(s9.zUpper, result.z[1] ?? 0)];
  const [a = 0, b = 0] = result.values;
  const question = result.find === "below" ? s9.qBelow(formatValue(a)) : result.find === "above" ? s9.qAbove(formatValue(a)) : result.find === "between" ? s9.qBetween(formatValue(a), formatValue(b)) : s9.qOutside(formatValue(a), formatValue(b));
  const complementLabel = result.find === "below" ? s9.qAbove(formatValue(a)) : result.find === "above" ? s9.qBelow(formatValue(a)) : result.find === "between" ? s9.qOutside(formatValue(a), formatValue(b)) : s9.qBetween(formatValue(a), formatValue(b));
  const rows = [{ label: complementLabel, value: q, mono: true }, ...zRows];
  if (result.find === "below" || result.find === "above") {
    rows.push({
      label: s9.percentile,
      value: formatPercent(standardCdf(result.z[0] ?? 0)),
      mono: true,
      hint: s9.percentileHint
    });
    rows.push({
      label: s9.density,
      value: formatNumber(standardPdf(result.z[0] ?? 0) / sd, 8),
      mono: true
    });
  }
  rows.push({
    label: s9.formula,
    value: result.values.length === 1 ? s9.zFormula(formatValue(a), meanText, sdText) : s9.zFormulaPair(formatValue(a), formatValue(b), meanText, sdText),
    mono: true
  });
  return {
    summary: {
      tone: "ok",
      text: s9.probabilitySummary(question, p, formatPercent(result.probability))
    },
    sections: [
      {
        kind: "stats",
        stats: [{ label: question, value: p, hint: formatPercent(result.probability) }]
      },
      { kind: "rows", title: s9.details, rows },
      { kind: "note", tone: "info", text: s9.continuousNote }
    ]
  };
}

// ../../../eaglekit/src/tools/data/normal-distribution-calculator/options.ts
var fields6 = {
  mean: field.number(s9.mean, 100, { help: s9.meanHelp }),
  sd: field.number(s9.sd, 15, { min: 0, help: s9.sdHelp }),
  find: field.select(
    s9.find,
    {
      below: s9.findBelow,
      above: s9.findAbove,
      between: s9.findBetween,
      outside: s9.findOutside,
      value: s9.findValue
    },
    "below"
  ),
  x: field.number(s9.x, 115, { when: (v) => v.find === "below" || v.find === "above" }),
  lower: field.number(s9.lower, 85, {
    when: (v) => v.find === "between" || v.find === "outside"
  }),
  upper: field.number(s9.upper, 115, {
    when: (v) => v.find === "between" || v.find === "outside"
  }),
  percent: field.number(s9.percent, 95, {
    min: 0,
    max: 100,
    unit: "%",
    help: s9.percentHelp,
    when: (v) => v.find === "value"
  })
};

// ../../../eaglekit/src/lib/lazy.ts
function lazyLib(load2) {
  let pending = null;
  return () => {
    if (!pending) {
      pending = load2().catch((error) => {
        pending = null;
        throw error;
      });
    }
    return pending;
  };
}

// ../../../eaglekit/src/tools/data/toml-json-converter/strings.ts
var s10 = defineStrings("data/toml-json-converter", {
  direction: "Convert",
  tomlToJson: "TOML to JSON",
  jsonToToml: "JSON to TOML",
  indent: "JSON indent",
  twoSpaces: "2 spaces",
  fourSpaces: "4 spaces",
  minified: "Minified",
  inputLabel: "Input",
  inputPlaceholder: "Paste TOML or JSON, or open a .toml or .json file.",
  outputLabel: "Result",
  invalidToml: "That is not valid TOML.",
  tomlProblem: (line, column, reason) => `Line ${line}, column ${column}: ${reason}.`,
  invalidJson: "That is not valid JSON.",
  jsonPosition: (line, column) => `Line ${line}, column ${column}.`,
  notATable: "A TOML document is a table of keys, so the JSON must be an object at the top level.",
  notATableDetail: 'Wrap a list or a value in an object, such as {"items": [...]}.',
  cannotWrite: "This JSON cannot be written as TOML.",
  tooDeep: "The data is nested more than 1,000 levels deep, too deep to convert.",
  toJsonSummary: (keys) => `Converted ${pluralize(keys, "key")} to JSON.`,
  toTomlSummary: (keys) => `Converted ${pluralize(keys, "key")} to TOML.`,
  nonFinite: (count) => `${pluralize(count, "value")} (nan or inf) ${count === 1 ? "has" : "have"} no JSON number and ${count === 1 ? "was" : "were"} written as text.`,
  datesAsText: (count) => `${pluralize(count, "date or time", "dates and times")} ${count === 1 ? "was" : "were"} written as ISO 8601 text, as JSON has no date type.`,
  nullsDropped: (count) => `${pluralize(count, "null value")} ${count === 1 ? "was" : "were"} left out, as TOML has no null.`,
  unsafeNumbers: (count) => `${pluralize(count, "number has", "numbers have")} more digits than JavaScript keeps exactly, so the last digits may differ. Quote long numbers to keep them exact.`,
  commentsLost: "Comments are not carried over: JSON has no comments.",
  sample: `# Settings for a small web service
title = "B\xFCcherei catalogue"
version = "2.4.1"
debug = false

[server]
host = "127.0.0.1"
port = 8080
timeout_seconds = 2.5
allowed_origins = ["https://example.com", "https://staging.example.com"]

[database]
url = "postgres://localhost/books"
pool_size = 12
started = 2026-03-14T09:30:00Z

[[workers]]
name = "indexer"
threads = 4

[[workers]]
name = "mailer"
threads = 1
`
});

// ../../../eaglekit/src/tools/data/toml-json-converter/logic.ts
var loadToml = lazyLib(() => Promise.resolve().then(() => (init_dist(), dist_exports)));
var MAX_DEPTH3 = 1e3;
function toJsonText(value, indent, counts, depth = 0) {
  if (depth > MAX_DEPTH3) throw new ToolError(s10.tooDeep);
  const pad = indent.repeat(depth + 1);
  const close = indent.repeat(depth);
  const newline = indent === "" ? "" : "\n";
  const colon = indent === "" ? ":" : ": ";
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number") {
    if (Number.isFinite(value)) return JSON.stringify(value);
    counts.nonFinite++;
    return JSON.stringify(Number.isNaN(value) ? "nan" : value > 0 ? "inf" : "-inf");
  }
  if (typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (value instanceof Date) {
    counts.dates++;
    return JSON.stringify(value.toISOString().replace(/\.000(?=$|[Z+-])/, ""));
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const items = value.map((item) => pad + toJsonText(item, indent, counts, depth + 1));
    return `[${newline}${items.join(`,${newline}`)}${newline}${close}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return "{}";
    counts.keys += entries.length;
    const items = entries.map(
      ([key, item]) => `${pad}${JSON.stringify(key)}${colon}${toJsonText(item, indent, counts, depth + 1)}`
    );
    return `{${newline}${items.join(`,${newline}`)}${newline}${close}}`;
  }
  return "null";
}
function isTomlError(error) {
  return error instanceof Error && typeof error.line === "number" && typeof error.column === "number";
}
function tomlReason(message) {
  const first = message.split("\n")[0] ?? message;
  return first.replace(/^Invalid TOML document:\s*/, "").replace(/\.$/, "");
}
var INDENT2 = { "2": "  ", "4": "    ", min: "" };
async function tomlToJson(input, options) {
  const { parse: parse3 } = await loadToml();
  let value;
  try {
    value = parse3(input, { integersAsBigInt: "asNeeded" });
  } catch (error) {
    if (!isTomlError(error)) throw error;
    throw new ToolError(s10.invalidToml, {
      detail: s10.tomlProblem(error.line, error.column, tomlReason(error.message))
    });
  }
  const counts = { keys: 0, nonFinite: 0, dates: 0 };
  const output = toJsonText(value, INDENT2[options.indent], counts);
  const warnings = [];
  if (counts.nonFinite > 0) warnings.push(s10.nonFinite(counts.nonFinite));
  if (counts.dates > 0) warnings.push(s10.datesAsText(counts.dates));
  if (/^[ \t]*#/m.test(input)) warnings.push(s10.commentsLost);
  return { output, summary: s10.toJsonSummary(counts.keys), warnings };
}
function withoutNulls(value, counts) {
  if (Array.isArray(value)) {
    const kept = [];
    for (const item of value) {
      if (item === null) counts.nulls++;
      else kept.push(withoutNulls(item, counts));
    }
    return kept;
  }
  if (value !== null && typeof value === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [key, item] of Object.entries(value)) {
      if (item === null) {
        counts.nulls++;
        continue;
      }
      counts.keys++;
      out[key] = withoutNulls(item, counts);
    }
    return out;
  }
  return value;
}
async function jsonToToml(input) {
  const parsed = parseJsonSource(input);
  if (!parsed.ok) {
    throw new ToolError(s10.invalidJson, {
      detail: s10.jsonPosition(parsed.error.at.line, parsed.error.at.column)
    });
  }
  if (parsed.value === null || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    throw new ToolError(s10.notATable, { detail: s10.notATableDetail });
  }
  if (parsed.stats.maxDepth > MAX_DEPTH3) throw new ToolError(s10.tooDeep);
  const counts = { nulls: 0, keys: 0 };
  const value = withoutNulls(parsed.value, counts);
  const { stringify: stringify2 } = await loadToml();
  let output;
  try {
    output = stringify2(value, { maxDepth: MAX_DEPTH3 + 1 });
  } catch (error) {
    if (error instanceof Error && /depth/i.test(error.message)) throw new ToolError(s10.tooDeep);
    throw new ToolError(s10.cannotWrite, { cause: error });
  }
  const warnings = [];
  if (counts.nulls > 0) warnings.push(s10.nullsDropped(counts.nulls));
  const unsafe = parsed.warningCounts.unsafeInteger + parsed.warningCounts.numberOverflow;
  if (unsafe > 0) warnings.push(s10.unsafeNumbers(unsafe));
  return {
    output: output.replace(/\n{3,}/g, "\n\n").replace(/\n+$/, "\n"),
    summary: s10.toTomlSummary(counts.keys),
    warnings
  };
}
function convert5(input, options) {
  return options.direction === "toml-to-json" ? tomlToJson(input, options) : jsonToToml(input);
}

// ../../../eaglekit/src/tools/data/toml-json-converter/options.ts
var fields7 = {
  direction: field.segmented(
    s10.direction,
    { "toml-to-json": s10.tomlToJson, "json-to-toml": s10.jsonToToml },
    "toml-to-json"
  ),
  indent: field.segmented(s10.indent, { "2": s10.twoSpaces, "4": s10.fourSpaces, min: s10.minified }, "2", {
    when: (values) => values.direction === "toml-to-json"
  })
};

// ../../../eaglekit/src/tools/data/weighted-average-calculator/strings.ts
var s11 = defineStrings("data/weighted-average-calculator", {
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
var fields8 = {
  pairs: field.text(s11.pairs, s11.sample, {
    multiline: true,
    mono: true,
    maxLength: MAX_CHARS2,
    placeholder: s11.pairsPlaceholder,
    help: s11.pairsHelp
  }),
  decimals: field.select(
    s11.decimals,
    {
      auto: s11.auto,
      "0": s11.places(0),
      "1": s11.places(1),
      "2": s11.places(2),
      "3": s11.places(3),
      "4": s11.places(4)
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
  const fields11 = delimiter === void 0 ? line.split(SPACES) : line.split(delimiter);
  return fields11.map((field2) => field2.trim()).filter((field2) => field2 !== "");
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
      throw new ToolError(s11.needsTwo(line), { detail: s11.needsTwoDetail });
    }
    const labelTokens = tokens.slice(0, -2);
    if (labelTokens.length > 0 && labelTokens.every((token) => readAmount(token) !== void 0)) {
      throw new ToolError(s11.tooManyNumbers(line), { detail: s11.tooManyNumbersDetail });
    }
    if (weight < 0) {
      throw new ToolError(s11.negativeWeight(line), { detail: s11.negativeWeightDetail });
    }
    if (items.length >= MAX_ITEMS) throw new ToolError(s11.tooMany(MAX_ITEMS));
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
  if (items.length === 0) throw new ToolError(s11.enterPairs, { detail: s11.enterPairsDetail });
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
    throw new ToolError(s11.tooLarge, { detail: s11.tooLargeDetail });
  }
  if (totalWeight === 0) throw new ToolError(s11.zeroWeight, { detail: s11.zeroWeightDetail });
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
        { label: s11.weightedMean, value: rounded(result.mean) },
        { label: s11.totalWeight, value: exact(result.totalWeight) },
        { label: s11.items, value: exact(result.count) },
        { label: s11.plainMean, value: rounded(result.plainMean), hint: s11.plainMeanHint }
      ]
    },
    {
      kind: "rows",
      title: s11.working,
      rows: [
        { label: s11.weightedSum, value: exact(result.weightedSum), mono: true },
        { label: s11.totalWeight, value: exact(result.totalWeight), mono: true },
        {
          label: s11.division,
          value: `${exact(result.weightedSum)} \xF7 ${exact(result.totalWeight)} = ${exact(result.mean)}`,
          mono: true,
          copy: true
        }
      ]
    },
    {
      kind: "table",
      title: s11.breakdown,
      columns: [s11.item, s11.value, s11.weight, s11.share],
      numeric: [1, 2, 3],
      rows: items.slice(0, ROWS_SHOWN).map((item) => [
        item.label || s11.unnamed(item.line),
        exact(item.value),
        exact(item.weight),
        s11.percent(formatDecimal(item.weight / result.totalWeight * 100, 1))
      ])
    }
  ];
  if (items.length > ROWS_SHOWN) {
    sections.push({ kind: "note", tone: "info", text: s11.moreRows(ROWS_SHOWN, items.length) });
  }
  if (inputs.pairs.length >= MAX_CHARS2) {
    sections.unshift({ kind: "note", tone: "warn", text: s11.truncated(MAX_CHARS2) });
  }
  return { sections };
}

// ../../../eaglekit/src/tools/data/xml-to-json/strings.ts
var s12 = defineStrings("data/xml-to-json", {
  attributes: "Attributes",
  prefixed: "Prefixed keys",
  grouped: "Grouped",
  dropped: "Left out",
  prefix: "Attribute prefix",
  prefixHelp: "Put before each attribute name. May be left empty.",
  textKey: "Text key",
  textKeyHelp: "Holds an element\u2019s text when it also has attributes or children.",
  text: "Text-only elements",
  asStrings: "Plain values",
  asObjects: "Objects",
  arrays: "Lists",
  repeated: "For repeats",
  always: "Always",
  arraysHelp: "Always makes every child element a list, so the shape does not depend on the data.",
  detectTypes: "Detect numbers and booleans",
  trim: "Trim whitespace",
  indent: "Indent",
  twoSpaces: "2 spaces",
  fourSpaces: "4 spaces",
  minified: "Minified",
  inputLabel: "XML",
  inputPlaceholder: "Paste or type XML, or open an .xml file.",
  outputLabel: "JSON",
  emptyTextKey: "The text key cannot be empty.",
  summary: (elements) => `Converted ${pluralize(elements, "element")}.`,
  customEntities: (count) => `${pluralize(count, "reference")} to entities the DOCTYPE defines ${count === 1 ? "was" : "were"} kept as written, such as &name;.`,
  sample: `<?xml version="1.0" encoding="UTF-8"?>
<library city="Lyon">
  <book id="b1" available="true">
    <title>Le Petit Prince</title>
    <author>Antoine de Saint-Exup\xE9ry</author>
    <year>1943</year>
    <tag>fable</tag>
    <tag>classic</tag>
  </book>
  <book id="b2" available="false">
    <title>Les Mis\xE9rables</title>
    <author>Victor Hugo</author>
    <year>1862</year>
    <price currency="EUR">12.90</price>
    <tag>novel</tag>
  </book>
</library>
`
});

// ../../../eaglekit/src/tools/data/xml-to-json/logic.ts
function convert6(input, options) {
  if (options.textKey === "") throw new ToolError(s12.emptyTextKey);
  const result = xmlToJson(input, {
    attributes: options.attributes,
    prefix: options.prefix,
    textKey: options.textKey,
    text: options.text,
    arrays: options.arrays,
    detectTypes: options.detectTypes,
    trim: options.trim
  });
  const indent = options.indent === "min" ? void 0 : Number(options.indent);
  const output = JSON.stringify(result.value, null, indent);
  const warnings = result.customEntities > 0 ? [s12.customEntities(result.customEntities)] : [];
  return { output, summary: s12.summary(result.elements), warnings };
}

// ../../../eaglekit/src/tools/data/xml-to-json/options.ts
var fields9 = {
  attributes: field.segmented(
    s12.attributes,
    { prefix: s12.prefixed, group: s12.grouped, drop: s12.dropped },
    "prefix"
  ),
  prefix: field.text(s12.prefix, "@", {
    mono: true,
    maxLength: 16,
    help: s12.prefixHelp,
    when: (values) => values.attributes === "prefix"
  }),
  textKey: field.text(s12.textKey, "#text", { mono: true, maxLength: 32, help: s12.textKeyHelp }),
  text: field.segmented(s12.text, { compact: s12.asStrings, always: s12.asObjects }, "compact"),
  arrays: field.segmented(s12.arrays, { repeated: s12.repeated, always: s12.always }, "repeated", {
    help: s12.arraysHelp
  }),
  detectTypes: field.toggle(s12.detectTypes, false),
  trim: field.toggle(s12.trim, true),
  indent: field.segmented(s12.indent, { "2": s12.twoSpaces, "4": s12.fourSpaces, min: s12.minified }, "2")
};

// ../../../eaglekit/src/tools/data/yaml-json-converter/strings.ts
var s13 = defineStrings("data/yaml-json-converter", {
  to: "Convert to",
  json: "JSON",
  yaml: "YAML",
  indent: "Indent",
  twoSpaces: "2 spaces",
  fourSpaces: "4 spaces",
  yamlStyle: "YAML style",
  clean: "Clean block style",
  keep: "Keep original style",
  yamlStyleHelp: "Keeping the style preserves quotes, flow collections like [a, b], block text and anchors.",
  sortKeys: "Sort keys A to Z",
  inputLabel: "YAML or JSON",
  inputPlaceholder: "Paste YAML or JSON here, or drop a .yaml or .json file",
  outputLabel: "Result",
  invalid: "This is not valid YAML or JSON.",
  invalidAt: (line, column) => `This is not valid YAML or JSON: the problem is on line ${line}, column ${column}.`,
  noDocuments: "There is no data here: the text holds only comments or empty documents.",
  cycle: "An anchor refers to itself, so the data never ends and cannot be converted.",
  tooLarge: (limit) => `Once its aliases are expanded, this data has more than ${limit} values, which is too much to convert safely.`,
  tooDeep: (limit) => `Once its aliases are expanded, this data is nested more than ${limit} levels deep, which is too deep to convert.`,
  converted: (documents, target) => `${pluralize(documents, "document")} converted to ${target}.`,
  multipleToArray: (documents) => `The YAML holds ${documents} documents, so the JSON is an array with one item per document.`,
  lossyNumbers: (count) => `${pluralize(count, "number")} cannot be represented exactly in JSON (.nan, .inf or an integer beyond 2^53) and ${count === 1 ? "was" : "were"} written as null or rounded.`,
  roundedIntegers: (count) => `${pluralize(count, "integer")} beyond 2^53 ${count === 1 ? "was" : "were"} rounded. Choose \u201CKeep original style\u201D to keep the digits exactly.`,
  commentsDropped: "If the input had comments, they are not carried over.",
  sample: `# Deployment settings for the reading-room service
service:
  name: reading-room
  replicas: 3
  public: true
  ports: [8080, 8443]
database:
  host: db.internal
  pool: { min: 2, max: 10 }
  password: null
features:
  - search
  - "offline: yes"
  - exports
motd: |
  Welcome back.
  Quiet hours start at 22:00.
`
});

// ../../../eaglekit/src/tools/data/yaml-json-converter/logic.ts
var MAX_VALUES2 = 1e6;
var MAX_PARSE_DEPTH = 500;
var MAX_HEIGHT = 1e3;
var loadYaml = lazyLib(() => Promise.resolve().then(() => (init_js_yaml(), js_yaml_exports)));
function isContainer(value) {
  return typeof value === "object" && value !== null;
}
function children(value) {
  return Array.isArray(value) ? value : Object.values(value);
}
function measure(roots) {
  const memo = /* @__PURE__ */ new Map();
  const active2 = /* @__PURE__ */ new Set();
  const total = { size: 0, height: 0, nonFinite: 0, unsafe: 0 };
  const leaf = (value) => ({
    size: 1,
    height: 1,
    nonFinite: typeof value === "number" && !Number.isFinite(value) ? 1 : 0,
    unsafe: typeof value === "number" && Number.isInteger(value) && !Number.isSafeInteger(value) ? 1 : 0
  });
  const add = (into, part) => {
    into.size += part.size;
    into.height = Math.max(into.height, part.height + 1);
    into.nonFinite += part.nonFinite;
    into.unsafe += part.unsafe;
    if (into.size > MAX_VALUES2) throw new ToolError(s13.tooLarge(formatNumber(MAX_VALUES2, 0)));
  };
  for (const root of roots) {
    if (!isContainer(root)) {
      add(total, leaf(root));
      continue;
    }
    const stack = [];
    const open = (node) => {
      if (active2.has(node)) throw new ToolError(s13.cycle);
      if (stack.length >= MAX_HEIGHT) throw new ToolError(s13.tooDeep(MAX_HEIGHT));
      active2.add(node);
      stack.push({
        node,
        kids: children(node),
        next: 0,
        m: { size: 1, height: 1, nonFinite: 0, unsafe: 0 }
      });
    };
    open(root);
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      if (top === void 0) break;
      if (top.next < top.kids.length) {
        const kid = top.kids[top.next++];
        if (!isContainer(kid)) add(top.m, leaf(kid));
        else {
          const known = memo.get(kid);
          if (known) add(top.m, known);
          else open(kid);
        }
        continue;
      }
      stack.pop();
      active2.delete(top.node);
      memo.set(top.node, top.m);
      const parent = stack[stack.length - 1];
      add(parent ? parent.m : total, top.m);
    }
  }
  return total;
}
function compareKeys(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function sortedCopy(value) {
  if (!isContainer(value)) return value;
  if (Array.isArray(value)) return value.map(sortedCopy);
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Object.keys(value).sort(compareKeys)) {
    Object.defineProperty(out, key, {
      value: sortedCopy(value[key]),
      enumerable: true,
      writable: true,
      configurable: true
    });
  }
  return out;
}
function parseError(error) {
  if (error instanceof ToolError) return error;
  const mark = error?.mark;
  const reason = error?.reason;
  const detail = typeof reason === "string" ? reason : void 0;
  if (mark && typeof mark.line === "number" && typeof mark.column === "number") {
    return new ToolError(s13.invalidAt(mark.line + 1, mark.column + 1), { detail, cause: error });
  }
  return new ToolError(s13.invalid, { detail, cause: error });
}
function sortAst(yaml, documents) {
  yaml.visit(documents, (node) => {
    if (node.kind === "mapping") {
      node.items.sort(
        (a, b) => compareKeys(
          a.key.kind === "scalar" ? a.key.value : "",
          b.key.kind === "scalar" ? b.key.value : ""
        )
      );
    }
  });
}
function mightHaveComments(text) {
  return /(^|[ \t])#/m.test(text);
}
async function convert7(input, options) {
  const yaml = await loadYaml();
  let documents;
  try {
    documents = yaml.loadAll(input, null, {
      maxDepth: MAX_PARSE_DEPTH,
      schema: yaml.CORE_SCHEMA.withTags(yaml.mergeTag)
    });
  } catch (error) {
    throw parseError(error);
  }
  if (documents.length === 0 || documents.every((document) => document === null)) {
    throw new ToolError(s13.noDocuments);
  }
  const size = measure(documents);
  const indent = options.indent === "4" ? 4 : 2;
  const warnings = [];
  let output;
  if (options.to === "json") {
    const value = documents.length === 1 ? documents[0] : documents;
    if (documents.length > 1) warnings.push(s13.multipleToArray(documents.length));
    output = `${JSON.stringify(options.sortKeys ? sortedCopy(value) : value, null, indent)}
`;
    if (size.nonFinite + size.unsafe > 0)
      warnings.push(s13.lossyNumbers(size.nonFinite + size.unsafe));
  } else if (options.yamlStyle === "keep") {
    let ast;
    try {
      ast = yaml.eventsToAst(yaml.parseEvents(input, { maxDepth: MAX_PARSE_DEPTH }), {
        source: input,
        schema: yaml.CORE_SCHEMA
      });
    } catch (error) {
      throw parseError(error);
    }
    if (options.sortKeys) sortAst(yaml, ast);
    output = yaml.present(ast, { schema: yaml.CORE_SCHEMA, indent, lineWidth: -1 });
  } else {
    output = documents.map(
      (document) => yaml.dump(document, {
        indent,
        lineWidth: -1,
        noRefs: true,
        ...options.sortKeys ? { transform: (ast) => sortAst(yaml, ast) } : {}
      })
    ).join("---\n");
    if (size.unsafe > 0) warnings.push(s13.roundedIntegers(size.unsafe));
  }
  if (mightHaveComments(input)) warnings.push(s13.commentsDropped);
  return {
    output,
    summary: s13.converted(documents.length, options.to === "json" ? s13.json : s13.yaml),
    warnings
  };
}

// ../../../eaglekit/src/tools/data/yaml-json-converter/options.ts
var fields10 = {
  to: field.segmented(s13.to, { json: s13.json, yaml: s13.yaml }, "json"),
  indent: field.segmented(s13.indent, { "2": s13.twoSpaces, "4": s13.fourSpaces }, "2"),
  yamlStyle: field.segmented(s13.yamlStyle, { clean: s13.clean, keep: s13.keep }, "clean", {
    when: (values) => values.to === "yaml",
    help: s13.yamlStyleHelp
  }),
  sortKeys: field.toggle(s13.sortKeys, false)
};

// ../../.jellykit-build/entry-data.mjs
var REG = {};
REG["average-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate(args), fields };
REG["json-flatten"] = { contract: "convert", io: "text", call: (args) => convert(args.text, args), fields: fields2 };
REG["json-string-escape"] = { contract: "convert", io: "text", call: (args) => convert2(args.text, args), fields: fields3 };
REG["json-to-sql"] = { contract: "convert", io: "text", call: (args) => convert3(args.text, args), fields: fields4 };
REG["json-to-xml"] = { contract: "convert", io: "text", call: (args) => convert4(args.text, args), fields: fields5 };
REG["normal-distribution-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate2(args), fields: fields6 };
REG["toml-json-converter"] = { contract: "convert", io: "text", call: (args) => convert5(args.text, args), fields: fields7 };
REG["weighted-average-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate3(args), fields: fields8 };
REG["xml-to-json"] = { contract: "convert", io: "text", call: (args) => convert6(args.text, args), fields: fields9 };
REG["yaml-json-converter"] = { contract: "convert", io: "text", call: (args) => convert7(args.text, args), fields: fields10 };
var TOOLS = REG;
export {
  TOOLS
};
