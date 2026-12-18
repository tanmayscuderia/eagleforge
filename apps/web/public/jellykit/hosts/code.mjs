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
function padStart(string, max2) {
  return " ".repeat(Math.max(max2 - string.length, 0)) + string;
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
function getScalarValue(input, scalar2) {
  if (scalar2.valueStart === NO_RANGE$3) return "";
  const { valueStart, valueEnd } = scalar2;
  if (scalar2.fast) return input.slice(valueStart, valueEnd);
  switch (scalar2.style) {
    case SCALAR_STYLE.SINGLE_QUOTED:
      return getSingleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.DOUBLE_QUOTED:
      return getDoubleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.LITERAL_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar2.indent, scalar2.chomping, false);
    case SCALAR_STYLE.FOLDED_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar2.indent, scalar2.chomping, true);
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
  let simple2 = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 39) {
      if (state.input.charCodeAt(state.position + 1) === 39) {
        simple2 = false;
        state.position += 2;
        continue;
      }
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.SINGLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple2);
      return true;
    }
    if (isEol(ch)) {
      simple2 = false;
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
  let simple2 = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 34) {
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.DOUBLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple2);
      return true;
    }
    if (ch === 92) {
      simple2 = false;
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
      simple2 = false;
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
  const map2 = tag.represent(object);
  const node = {
    kind: "mapping",
    tag: nodeTagName,
    tagged: !implicitTag,
    style: COLLECTION_STYLE.BLOCK,
    items: []
  };
  if (!state.noRefs) state.refs.set(object, node);
  for (const [objectKey, objectValue] of map2) {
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
    const next2 = string.indexOf("\n", position);
    if (next2 === -1) {
      line = string.slice(position);
      position = length;
    } else {
      line = string.slice(position, next2 + 1);
      position = next2 + 1;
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
  let next2 = 0;
  let result = "";
  while (match = breakRe.exec(line)) {
    next2 = match.index;
    if (next2 - start > width) {
      end = curr > start ? curr : next2;
      result += `
${line.slice(start, end)}`;
      start = end + 1;
    }
    curr = next2;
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
  let text2 = body;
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
    text2 = `${props.join(" ")}${sep}${body}`;
  }
  return {
    text: text2,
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
        const map2 = /* @__PURE__ */ new Map();
        for (const key of Object.keys(o)) map2.set(key, o[key]);
        return map2;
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
        const map2 = /* @__PURE__ */ new Map();
        for (const key of data) map2.set(key, null);
        return map2;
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
        const map2 = /* @__PURE__ */ new Map();
        const obj = data;
        for (const key of Object.keys(obj)) map2.set(key, obj[key]);
        return map2;
      }
    });
    legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
      create: () => ({}),
      identify: isPlainObject,
      represent: (o) => {
        const map2 = /* @__PURE__ */ new Map();
        for (const key of Object.keys(o)) map2.set(key, o[key]);
        return map2;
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
var PLURAL_RULES = /* @__PURE__ */ new Map();
function plural(count, forms, locale = active) {
  let rules = PLURAL_RULES.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale);
    PLURAL_RULES.set(locale, rules);
  }
  return forms[rules.select(count)] ?? forms.other;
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

// ../../../eaglekit/src/engines/byte-codec/strings.ts
var s = defineStrings("engines/byte-codec", {
  badToken: (token, radix) => `\u201C${token}\u201D is not a ${radix} number.`,
  byteTooLarge: (token) => `\u201C${token}\u201D is larger than one byte (255).`,
  codePointTooLarge: (token) => `\u201C${token}\u201D is beyond the last Unicode code point (10FFFF).`,
  surrogate: (token) => `\u201C${token}\u201D is a surrogate, which is half of a UTF-16 pair and not a character on its own.`,
  oddHex: (token) => `\u201C${token}\u201D has an odd number of hex digits, so a byte is incomplete.`,
  ragged: (token, width) => `\u201C${token}\u201D cannot be split into whole bytes of ${width} digits. Separate the numbers with spaces.`,
  hex: "hexadecimal",
  binary: "binary",
  octal: "octal",
  decimal: "decimal"
});

// ../../../eaglekit/src/engines/byte-codec/index.ts
var RADIX_BASE = { hex: 16, binary: 2, octal: 8, decimal: 10 };
var BYTE_WIDTH = { hex: 2, binary: 8, octal: 3, decimal: 1 };
var DIGITS = {
  hex: /^[0-9a-f]+$/i,
  binary: /^[01]+$/,
  octal: /^[0-7]+$/,
  decimal: /^[0-9]+$/
};
var PREFIXES = {
  hex: /0x|\\x|%/gi,
  binary: /0b/gi,
  octal: /0o|\\/gi,
  decimal: /&#/g
};
var SEPARATORS = /[\s,;:|[\](){}"'`-]+/;
function utf8Bytes(text2) {
  return new TextEncoder().encode(text2);
}
function formatNumbers(values, format) {
  const base = RADIX_BASE[format.radix];
  const prefix = format.prefix ?? "";
  const minDigits = format.minDigits ?? 1;
  const parts = [];
  for (const value of values) {
    let digits = value.toString(base).padStart(minDigits, "0");
    if (format.uppercase) digits = digits.toUpperCase();
    parts.push(prefix + digits);
  }
  return parts.join(format.separator);
}
function tokens(text2, radix) {
  return text2.replace(PREFIXES[radix], " ").split(SEPARATORS).filter((token) => token !== "");
}
function radixName(radix) {
  return s[radix];
}
function parseBytes(text2, radix) {
  const width = BYTE_WIDTH[radix];
  const values = [];
  for (const token of tokens(text2, radix)) {
    if (!DIGITS[radix].test(token)) throw new ToolError(s.badToken(token, radixName(radix)));
    let pieces;
    if (radix === "decimal" || token.length <= width) {
      pieces = [token];
    } else if (token.length % width === 0) {
      pieces = [];
      for (let at = 0; at < token.length; at += width) pieces.push(token.slice(at, at + width));
    } else {
      const trimmed = token.replace(/^0+(?=.)/, "");
      if (trimmed.length <= width) pieces = [trimmed];
      else if (radix === "hex") throw new ToolError(s.oddHex(token));
      else throw new ToolError(s.ragged(token, width));
    }
    for (const piece of pieces) {
      const digits = piece.replace(/^0+(?=.)/, "");
      const value = digits.length > 9 ? Infinity : Number.parseInt(digits, RADIX_BASE[radix]);
      if (value > 255) throw new ToolError(s.byteTooLarge(piece));
      values.push(value);
    }
  }
  return Uint8Array.from(values);
}
function decodeUtf8(bytes) {
  const text2 = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
  const invalid = [];
  let at = 0;
  while (at < bytes.length) {
    const lead = bytes[at] ?? 0;
    if (lead < 128) {
      at += 1;
      continue;
    }
    let need = 0;
    let lower = 128;
    let upper = 191;
    if (lead >= 194 && lead <= 223) need = 1;
    else if (lead === 224) [need, lower] = [2, 160];
    else if (lead === 237) [need, upper] = [2, 159];
    else if (lead >= 225 && lead <= 239) need = 2;
    else if (lead === 240) [need, lower] = [3, 144];
    else if (lead === 244) [need, upper] = [3, 143];
    else if (lead >= 241 && lead <= 243) need = 3;
    if (need === 0) {
      invalid.push(at);
      at += 1;
      continue;
    }
    let taken = 1;
    for (; taken <= need; taken += 1) {
      const next2 = bytes[at + taken];
      const low = taken === 1 ? lower : 128;
      const high = taken === 1 ? upper : 191;
      if (next2 === void 0 || next2 < low || next2 > high) break;
    }
    if (taken <= need) invalid.push(at);
    at += taken;
  }
  return { text: text2, invalid };
}

// ../../../eaglekit/src/lib/format.ts
var BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"];
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "\u2013";
  let value = bytes;
  let unit = 0;
  while (unit < BYTE_UNITS.length - 1 && Number(shown(value, unit)) >= 1024) {
    value /= 1024;
    unit += 1;
  }
  return `${trimZeros(shown(value, unit))} ${BYTE_UNITS[unit]}`;
}
function shown(value, unit) {
  if (unit === 0) return String(Math.round(value));
  return value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2);
}
function trimZeros(text2) {
  return text2.includes(".") ? text2.replace(/\.?0+$/, "") : text2;
}
function withoutNegativeZero(text2) {
  return /^-[0.,]+$/.test(text2) ? text2.slice(1) : text2;
}
function formatNumber(value, maximumFractionDigits = 2) {
  if (!Number.isFinite(value)) return "\u2013";
  return withoutNegativeZero(
    new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value)
  );
}
function pluralize(count, singular, plural2 = `${singular}s`) {
  return `${formatNumber(count, 0)} ${count === 1 ? singular : plural2}`;
}

// ../../../eaglekit/src/tools/code/base58-base85-codec/strings.ts
var s2 = defineStrings("code/base58-base85-codec", {
  direction: "Direction",
  encode: "Encode",
  decode: "Decode",
  encoding: "Encoding",
  base58: "Base58 (Bitcoin)",
  base62: "Base62",
  ascii85: "Ascii85",
  z85: "Z85 (ZeroMQ)",
  base58Name: "Base58",
  base62Name: "Base62",
  ascii85Name: "Ascii85",
  z85Name: "Z85",
  encodingHelp: "Base58 and Base62 suit short identifiers and keys. Ascii85 and Z85 pack four bytes into five characters.",
  base62Order: "Base62 alphabet",
  upperFirst: "0\u20139, A\u2013Z, a\u2013z",
  lowerFirst: "0\u20139, a\u2013z, A\u2013Z",
  base62OrderHelp: "Libraries disagree on whether capitals or small letters come first. Pick the one your system uses.",
  delimiters: "Wrap in <~ ~>",
  delimitersHelp: "Adobe\u2019s form of Ascii85, as found in PostScript and PDF files.",
  bytesAs: "Bytes as",
  text: "UTF-8 text",
  hex: "Hex",
  bytesAsHelp: "Hex lets you encode raw bytes, such as a key or a hash, or see decoded bytes exactly.",
  inputLabel: "Input",
  inputPlaceholder: "Text to encode, or encoded text to decode",
  outputLabel: "Result",
  sample: "Gr\xFC\xDFe from the codec: 4 bytes in, 5 characters out \u2713",
  notHex: "The input is not hex. Use pairs of digits 0\u20139 and a\u2013f, optionally separated by spaces.",
  badCharacterAt: (character, encoding, position) => `\u201C${character}\u201D at position ${position} is not in the ${encoding} alphabet.`,
  tooLong: (encoding, limit) => `${encoding} treats the whole input as one number, so this tool takes up to ${limit} for it. Use Ascii85 or Z85 for larger data.`,
  z85Length: (bytes) => plural(bytes, {
    one: "Z85 encodes whole blocks of 4 bytes, and this input is 1 byte. Add bytes to make a multiple of 4.",
    other: `Z85 encodes whole blocks of 4 bytes, and this input is ${bytes} bytes. Add bytes to make a multiple of 4.`
  }),
  z85DecodeLength: (characters) => plural(characters, {
    one: "Z85 text comes in blocks of 5 characters, and this is 1 character, so part of it is missing.",
    other: `Z85 text comes in blocks of 5 characters, and this is ${characters} characters, so part of it is missing.`
  }),
  overflow: (group2, encoding) => `The group \u201C${group2}\u201D is larger than four bytes can hold, so this is not valid ${encoding}.`,
  zInsideGroup: "In Ascii85, \u201Cz\u201D stands for four zero bytes and may not appear inside a group.",
  danglingCharacter: "The text ends with a single character after the last full group, which cannot hold a byte. Part of it is missing.",
  binaryNote: (bytes) => `This decodes to ${bytes} bytes that are not UTF-8 text, so they are shown as hex.`
});

// ../../../eaglekit/src/tools/code/base58-base85-codec/logic.ts
var DIGITS2 = "0123456789";
var UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
var LOWER = "abcdefghijklmnopqrstuvwxyz";
var BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
var BASE62_ALPHABETS = {
  upperFirst: DIGITS2 + UPPER + LOWER,
  lowerFirst: DIGITS2 + LOWER + UPPER
};
var Z85_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#";
var MAX_RADIX_BYTES = 16 * 1024;
var MAX_RADIX_CHARACTERS = 24 * 1024;
var ENCODING_NAMES = {
  base58: s2.base58Name,
  base62: s2.base62Name,
  ascii85: s2.ascii85Name,
  z85: s2.z85Name
};
var HEX_BYTES = Array.from(
  { length: 256 },
  (_, i) => i.toString(16).padStart(2, "0")
);
var HEX_NIBBLE = new Int8Array(128).fill(-1);
for (let i = 0; i < 10; i += 1) HEX_NIBBLE[48 + i] = i;
for (let i = 0; i < 6; i += 1) {
  HEX_NIBBLE[65 + i] = 10 + i;
  HEX_NIBBLE[97 + i] = 10 + i;
}
var alphabetTables = /* @__PURE__ */ new Map();
function lookupTable(alphabet) {
  let table = alphabetTables.get(alphabet);
  if (!table) {
    table = new Int8Array(128).fill(-1);
    for (let i = 0; i < alphabet.length; i += 1) {
      const code2 = alphabet.charCodeAt(i);
      if (code2 < 128) table[code2] = i;
    }
    alphabetTables.set(alphabet, table);
  }
  return table;
}
var Z85_TABLE = lookupTable(Z85_ALPHABET);
function maxChunkDigits(radix) {
  let digits = 1;
  let base = radix;
  while (base * radix <= Number.MAX_SAFE_INTEGER) {
    base *= radix;
    digits += 1;
  }
  return { digits, base };
}
function bytesToBigInt(bytes, from) {
  const len = bytes.length - from;
  if (len <= 0) return 0n;
  const hex = new Array(len);
  for (let i = 0; i < len; i += 1) hex[i] = HEX_BYTES[bytes[from + i]];
  return BigInt("0x" + hex.join(""));
}
function bigIntToBytes(value, leadingZeros) {
  if (value === 0n) return new Uint8Array(leadingZeros);
  const hex = value.toString(16);
  const odd = hex.length & 1;
  const byteLen = hex.length + odd >> 1;
  const out = new Uint8Array(leadingZeros + byteLen);
  let h = 0;
  let o = leadingZeros;
  if (odd) {
    out[o++] = HEX_NIBBLE[hex.charCodeAt(0)];
    h = 1;
  }
  while (h < hex.length) {
    out[o++] = HEX_NIBBLE[hex.charCodeAt(h)] << 4 | HEX_NIBBLE[hex.charCodeAt(h + 1)];
    h += 2;
  }
  return out;
}
function encodeBigIntRadix(value, alphabet) {
  if (value === 0n) return "";
  const radix = alphabet.length;
  const { digits: chunkDigits, base: chunkBaseNum } = maxChunkDigits(radix);
  const chunkBase = BigInt(chunkBaseNum);
  const zeroChar = alphabet[0] ?? "";
  const powers = [chunkBase];
  while (powers[powers.length - 1] <= value) {
    const last = powers[powers.length - 1];
    powers.push(last * last);
  }
  const out = [];
  const buf = new Array(chunkDigits);
  const emit = (n, level, pad) => {
    if (level === 0) {
      let rest = Number(n);
      if (pad) {
        for (let i = chunkDigits - 1; i >= 0; i -= 1) {
          const next2 = Math.floor(rest / radix);
          buf[i] = alphabet[rest - next2 * radix];
          rest = next2;
        }
        out.push(buf.join(""));
      } else {
        if (rest === 0) return;
        let start = chunkDigits;
        while (rest > 0) {
          const next2 = Math.floor(rest / radix);
          buf[--start] = alphabet[rest - next2 * radix];
          rest = next2;
        }
        out.push(buf.slice(start).join(""));
      }
      return;
    }
    const divisor = powers[level - 1];
    const hi = n / divisor;
    const lo = n - hi * divisor;
    if (!pad && hi === 0n) {
      emit(lo, level - 1, false);
    } else {
      emit(hi, level - 1, pad);
      emit(lo, level - 1, true);
    }
  };
  emit(value, powers.length - 1, false);
  return out.length === 0 ? zeroChar : out.join("");
}
function digitsToBigInt(values, from, radix) {
  const count = values.length - from;
  if (count <= 0) return 0n;
  const { digits: chunkDigits, base: chunkBaseNum } = maxChunkDigits(radix);
  const chunks = [];
  const firstLen = count % chunkDigits || chunkDigits;
  let idx = from;
  let first = 0;
  for (let i = 0; i < firstLen; i += 1) first = first * radix + values[idx++];
  chunks.push(BigInt(first));
  while (idx < values.length) {
    let acc = 0;
    for (let i = 0; i < chunkDigits; i += 1) acc = acc * radix + values[idx++];
    chunks.push(BigInt(acc));
  }
  let layer = chunks;
  let base = BigInt(chunkBaseNum);
  while (layer.length > 1) {
    const len = layer.length;
    const next2 = [];
    let i = 0;
    if ((len & 1) === 1) {
      next2.push(layer[0]);
      i = 1;
    }
    for (; i < len; i += 2) {
      next2.push(layer[i] * base + layer[i + 1]);
    }
    layer = next2;
    base = base * base;
  }
  return layer[0];
}
function encodeRadix(bytes, alphabet, name) {
  if (bytes.length > MAX_RADIX_BYTES) {
    throw new ToolError(s2.tooLong(name, formatBytes(MAX_RADIX_BYTES)));
  }
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const zero = alphabet[0] ?? "";
  if (zeros === bytes.length) return zero.repeat(zeros);
  const value = bytesToBigInt(bytes, zeros);
  return zero.repeat(zeros) + encodeBigIntRadix(value, alphabet);
}
function decodeRadix(text2, alphabet, name) {
  const table = lookupTable(alphabet);
  const values = [];
  let position = 0;
  for (let i = 0; i < text2.length; i += 1) {
    position += 1;
    const code2 = text2.charCodeAt(i);
    if (code2 < 128) {
      if (code2 === 32 || code2 >= 9 && code2 <= 13) continue;
      const value2 = table[code2];
      if (value2 < 0) throw new ToolError(s2.badCharacterAt(text2[i], name, position));
      if (values.length >= MAX_RADIX_CHARACTERS) {
        throw new ToolError(s2.tooLong(name, formatBytes(MAX_RADIX_BYTES)));
      }
      values.push(value2);
    } else {
      const cp = text2.codePointAt(i);
      const ch = cp > 65535 ? text2.slice(i, i + 2) : text2[i];
      if (cp > 65535) i += 1;
      if (/\s/.test(ch)) continue;
      throw new ToolError(s2.badCharacterAt(ch, name, position));
    }
  }
  let zeros = 0;
  while (zeros < values.length && values[zeros] === 0) zeros += 1;
  if (zeros === values.length) return new Uint8Array(zeros);
  const value = digitsToBigInt(values, zeros, alphabet.length);
  return bigIntToBytes(value, zeros);
}
function groupValue(bytes, at) {
  return (bytes[at] ?? 0) * 16777216 + (bytes[at + 1] ?? 0) * 65536 + (bytes[at + 2] ?? 0) * 256 + (bytes[at + 3] ?? 0);
}
function fiveDigits(value, alphabet) {
  let out = "";
  let rest = value;
  for (let i = 0; i < 5; i += 1) {
    const next2 = Math.floor(rest / 85);
    out = alphabet(rest - next2 * 85) + out;
    rest = next2;
  }
  return out;
}
var ascii85Digit = (digit) => String.fromCharCode(33 + digit);
function encodeAscii85(bytes, delimiters = false) {
  const parts = [];
  for (let at = 0; at < bytes.length; at += 4) {
    const length = Math.min(4, bytes.length - at);
    const value = groupValue(bytes, at);
    if (length === 4 && value === 0) parts.push("z");
    else parts.push(fiveDigits(value, ascii85Digit).slice(0, length + 1));
  }
  const body = parts.join("");
  return delimiters ? `<~${body}~>` : body;
}
function writeGroup(out, value, count) {
  const group2 = [value >>> 24 & 255, value >>> 16 & 255, value >>> 8 & 255, value & 255];
  for (let i = 0; i < count; i += 1) out.push(group2[i] ?? 0);
}
function decodeAscii85(text2) {
  let body = text2.trim();
  let offset = text2.length - text2.trimStart().length;
  if (body.startsWith("<~")) {
    body = body.slice(2);
    offset += 2;
  }
  if (body.endsWith("~>")) body = body.slice(0, -2);
  const out = [];
  let group2 = [];
  let value = 0;
  const flush = (count) => {
    if (value > 4294967295) throw new ToolError(s2.overflow(group2.join(""), ENCODING_NAMES.ascii85));
    writeGroup(out, value, count);
  };
  let position = offset;
  for (let i = 0; i < body.length; i += 1) {
    position += 1;
    const code2 = body.charCodeAt(i);
    if (code2 < 128) {
      if (code2 === 32 || code2 >= 9 && code2 <= 13) continue;
      if (code2 === 122) {
        if (group2.length > 0) throw new ToolError(s2.zInsideGroup);
        out.push(0, 0, 0, 0);
        continue;
      }
      if (code2 < 33 || code2 > 117) {
        throw new ToolError(s2.badCharacterAt(body[i], ENCODING_NAMES.ascii85, position));
      }
      group2.push(body[i]);
      value = value * 85 + (code2 - 33);
      if (group2.length === 5) {
        flush(4);
        group2 = [];
        value = 0;
      }
    } else {
      const cp = body.codePointAt(i);
      const ch = cp > 65535 ? body.slice(i, i + 2) : body[i];
      if (cp > 65535) i += 1;
      if (/\s/.test(ch)) continue;
      throw new ToolError(s2.badCharacterAt(ch, ENCODING_NAMES.ascii85, position));
    }
  }
  if (group2.length === 1) throw new ToolError(s2.danglingCharacter);
  if (group2.length > 1) {
    const count = group2.length - 1;
    for (let i = group2.length; i < 5; i += 1) value = value * 85 + 84;
    flush(count);
  }
  return Uint8Array.from(out);
}
function encodeZ85(bytes) {
  if (bytes.length % 4 !== 0) throw new ToolError(s2.z85Length(bytes.length));
  const parts = [];
  const digit = (d) => Z85_ALPHABET[d] ?? "";
  for (let at = 0; at < bytes.length; at += 4) parts.push(fiveDigits(groupValue(bytes, at), digit));
  return parts.join("");
}
function decodeZ85(text2) {
  const values = [];
  const characters = [];
  let position = 0;
  for (let i = 0; i < text2.length; i += 1) {
    position += 1;
    const code2 = text2.charCodeAt(i);
    if (code2 < 128) {
      if (code2 === 32 || code2 >= 9 && code2 <= 13) continue;
      const value = Z85_TABLE[code2];
      if (value < 0) {
        throw new ToolError(s2.badCharacterAt(text2[i], ENCODING_NAMES.z85, position));
      }
      values.push(value);
      characters.push(text2[i]);
    } else {
      const cp = text2.codePointAt(i);
      const ch = cp > 65535 ? text2.slice(i, i + 2) : text2[i];
      if (cp > 65535) i += 1;
      if (/\s/.test(ch)) continue;
      throw new ToolError(s2.badCharacterAt(ch, ENCODING_NAMES.z85, position));
    }
  }
  if (values.length % 5 !== 0) throw new ToolError(s2.z85DecodeLength(values.length));
  const out = [];
  for (let at = 0; at < values.length; at += 5) {
    let value = 0;
    for (let i = 0; i < 5; i += 1) value = value * 85 + (values[at + i] ?? 0);
    if (value > 4294967295) {
      throw new ToolError(s2.overflow(characters.slice(at, at + 5).join(""), ENCODING_NAMES.z85));
    }
    writeGroup(out, value, 4);
  }
  return Uint8Array.from(out);
}
function encodeBytes(bytes, options) {
  switch (options.encoding) {
    case "base58":
      return encodeRadix(bytes, BASE58_ALPHABET, ENCODING_NAMES.base58);
    case "base62":
      return encodeRadix(bytes, BASE62_ALPHABETS[options.base62Order], ENCODING_NAMES.base62);
    case "ascii85":
      return encodeAscii85(bytes, options.delimiters);
    case "z85":
      return encodeZ85(bytes);
  }
}
function decodeText(text2, options) {
  switch (options.encoding) {
    case "base58":
      return decodeRadix(text2, BASE58_ALPHABET, ENCODING_NAMES.base58);
    case "base62":
      return decodeRadix(text2, BASE62_ALPHABETS[options.base62Order], ENCODING_NAMES.base62);
    case "ascii85":
      return decodeAscii85(text2);
    case "z85":
      return decodeZ85(text2);
  }
}
var toHex = (bytes) => formatNumbers(bytes, { radix: "hex", separator: " ", minDigits: 2 });
function convert(input, options) {
  if (options.mode === "encode") {
    let bytes2;
    if (options.bytesAs === "hex") {
      try {
        bytes2 = parseBytes(input, "hex");
      } catch {
        throw new ToolError(s2.notHex);
      }
    } else {
      bytes2 = utf8Bytes(input);
    }
    return { output: encodeBytes(bytes2, options) };
  }
  const bytes = decodeText(input, options);
  if (options.bytesAs === "hex") return { output: toHex(bytes) };
  const { text: text2, invalid } = decodeUtf8(bytes);
  if (invalid.length > 0) return { output: toHex(bytes), note: s2.binaryNote(bytes.length) };
  return { output: text2 };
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
      options: Object.entries(options).map(([value, text2]) => ({
        value,
        label: text2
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

// ../../../eaglekit/src/tools/code/base58-base85-codec/options.ts
var fields = {
  mode: field.segmented(s2.direction, { encode: s2.encode, decode: s2.decode }, "encode"),
  encoding: field.select(
    s2.encoding,
    { base58: s2.base58, base62: s2.base62, ascii85: s2.ascii85, z85: s2.z85 },
    "base58",
    { help: s2.encodingHelp }
  ),
  base62Order: field.segmented(
    s2.base62Order,
    { upperFirst: s2.upperFirst, lowerFirst: s2.lowerFirst },
    "upperFirst",
    { help: s2.base62OrderHelp, when: (values) => values.encoding === "base62" }
  ),
  delimiters: field.toggle(s2.delimiters, false, {
    help: s2.delimitersHelp,
    when: (values) => values.encoding === "ascii85" && values.mode === "encode"
  }),
  bytesAs: field.segmented(s2.bytesAs, { text: s2.text, hex: s2.hex }, "text", {
    help: s2.bytesAsHelp
  })
};

// ../../../eaglekit/src/tools/code/css-specificity-calculator/strings.ts
var s3 = defineStrings("code/css-specificity-calculator", {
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
  invalidNth: (text2) => `\u201C${text2}\u201D is not a valid An+B position.`,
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
function max(list2) {
  return list2.reduce((best, item) => compare(item, best) > 0 ? item : best, ZERO);
}
function formatSpecificity(value) {
  return `(${value[0]}, ${value[1]}, ${value[2]})`;
}
var MATCHES_ANY = /* @__PURE__ */ new Set(["is", "not", "has", "matches", "-webkit-any", "-moz-any"]);
var LEGACY_ELEMENTS = /* @__PURE__ */ new Set(["before", "after", "first-line", "first-letter"]);
var NTH_OF = /* @__PURE__ */ new Set(["nth-child", "nth-last-child"]);
var AN_PLUS_B = /^(?:odd|even|[+-]?\d*n(?:\s*[+-]\s*\d+)?|[+-]?\d+)$/i;
var Parser = class _Parser {
  constructor(text2, offset, depth) {
    this.text = text2;
    this.offset = offset;
    this.depth = depth;
    if (depth > MAX_DEPTH) throw new ToolError(s3.tooDeep);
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
    if (this.atEnd()) throw new ToolError(s3.unexpectedEnd);
    const char = String.fromCodePoint(this.text.codePointAt(this.pos) ?? 0);
    throw new ToolError(s3.unexpected(char, this.offset + this.pos + 1));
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
    throw new ToolError(s3.unclosed("("));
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
    throw new ToolError(s3.unclosed(quote));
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
    if (this.atEnd()) throw new ToolError(s3.unclosed("["));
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
      if (this.atEnd()) throw new ToolError(s3.unclosed("["));
      this.fail();
    }
    this.pos += 1;
  }
  /** Parses a selector list held in a function's argument and returns each selector's weight. */
  nested(inner, start, relative) {
    const parser = new _Parser(inner, this.offset + start, this.depth + 1);
    const list2 = parser.list(relative).map((item) => item.specificity);
    if (parser.nesting) this.nesting = true;
    return list2;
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
      if (!AN_PLUS_B.test(formula)) throw new ToolError(s3.invalidNth(formula));
      if (!split) return [0, 1, 0];
      const rest = split.index + split[0].length;
      return add([0, 1, 0], max(this.nested(inner.slice(rest), start + rest, false)));
    }
    if (name.startsWith("nth-")) {
      const formula = inner.trim();
      if (!AN_PLUS_B.test(formula)) throw new ToolError(s3.invalidNth(formula));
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
      if (afterCombinator) throw new ToolError(s3.danglingCombinator);
      throw new ToolError(s3.emptyPart(this.offset + this.pos + 1));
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
function measureList(text2) {
  const parser = new Parser(text2, 0, 0);
  return parser.list(false).map(({ specificity, start, end }) => {
    const selector = text2.slice(start, end).trim();
    return { selector, specificity, nesting: selector.includes("&") && parser.nesting };
  });
}
function measureLines(input) {
  const measured = [];
  const errors = [];
  input.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const text2 = raw.trim();
    if (!text2) return;
    try {
      measured.push(...measureList(text2));
    } catch (error) {
      if (!(error instanceof ToolError)) throw error;
      errors.push({ line: index + 1, text: text2, message: error.message });
    }
  });
  if (measured.length > MAX_SELECTORS) throw new ToolError(s3.tooMany(MAX_SELECTORS));
  return { measured, errors };
}
function calculate(inputs) {
  const { measured, errors } = measureLines(inputs.selectors);
  if (measured.length === 0 && errors.length === 0) {
    return { summary: { tone: "neutral", text: s3.empty }, sections: [] };
  }
  const first = errors[0];
  if (measured.length === 0 && first) {
    throw new ToolError(s3.lineError(first.line, first.text, first.message));
  }
  const ranked = inputs.order === "specificity" ? measured.map((item, order) => ({ item, order })).sort((a, b) => compare(b.item.specificity, a.item.specificity) || a.order - b.order).map(({ item }) => item) : measured;
  const top = max(measured.map((item) => item.specificity));
  const leaders = measured.filter((item) => compare(item.specificity, top) === 0);
  const leader = leaders[0];
  let summary;
  if (measured.length === 1 && leader) {
    summary = { tone: "neutral", text: s3.single(leader.selector, formatSpecificity(top)) };
  } else if (leaders.length > 1) {
    summary = { tone: "info", text: s3.tie(leaders.length, formatSpecificity(top)) };
  } else if (leader) {
    summary = { tone: "ok", text: s3.winner(leader.selector, formatSpecificity(top)) };
  }
  const sections = [
    {
      kind: "table",
      columns: [s3.selectorColumn, s3.idsColumn, s3.classesColumn, s3.typesColumn, s3.valueColumn],
      rows: ranked.map((item) => [
        item.selector,
        String(item.specificity[0]),
        String(item.specificity[1]),
        String(item.specificity[2]),
        formatSpecificity(item.specificity)
      ]),
      numeric: [1, 2, 3]
    },
    { kind: "note", tone: "info", text: s3.howToRead }
  ];
  if (measured.some((item) => item.nesting)) {
    sections.push({ kind: "note", tone: "warn", text: s3.nestingNote });
  }
  if (errors.length > 0) {
    sections.push(
      { kind: "note", tone: "danger", text: s3.invalidCount(errors.length) },
      {
        kind: "rows",
        title: s3.invalidTitle,
        rows: errors.map((error) => ({
          label: s3.lineLabel(error.line),
          value: s3.lineProblem(error.text, error.message),
          tone: "danger"
        }))
      }
    );
  }
  return { summary, sections };
}

// ../../../eaglekit/src/tools/code/css-specificity-calculator/options.ts
var fields2 = {
  selectors: field.text(s3.selectors, s3.sample, {
    multiline: true,
    mono: true,
    maxLength: 2e4,
    placeholder: s3.placeholder,
    help: s3.selectorsHelp
  }),
  order: field.segmented(
    s3.order,
    { specificity: s3.bySpecificity, input: s3.asWritten },
    "specificity"
  )
};

// ../../../eaglekit/src/engines/curl-command/model.ts
var MAX_WORDS = 2e4;

// ../../../eaglekit/src/engines/curl-command/strings.ts
var s4 = defineStrings("engines/curl-command", {
  notCurl: "This does not look like a curl command. It should start with the word curl.",
  unclosedSingle: "A single quote (') is opened but never closed.",
  unclosedDouble: 'A double quote (") is opened but never closed.',
  windowsCmd: 'This looks like a Windows Command Prompt command (it uses ^ escapes). Copy it as "cURL (bash)" instead.',
  noUrl: "The command has no URL.",
  unsupportedScheme: (scheme) => `Only http and https addresses can be converted, and this one uses ${scheme}.`,
  mixedBody: "The command mixes form fields (-F) with request data (-d), which curl itself refuses to send.",
  missingValue: (option) => `The option ${option} needs a value after it.`,
  badMethod: (method) => `"${method}" is not a valid HTTP method name.`,
  badTimeout: (value) => `"${value}" is not a number of seconds.`,
  tooLong: "This command has too many parts to convert."
});

// ../../../eaglekit/src/engines/curl-command/tokenize.ts
var SPACE = /* @__PURE__ */ new Set([" ", "	", "\n", "\r"]);
var OPERATORS = /* @__PURE__ */ new Set(["|", ";", "&", "<", ">"]);
var DOUBLE_QUOTE_ESCAPES = /* @__PURE__ */ new Set(['"', "\\", "$", "`"]);
var SIMPLE_ANSI = {
  a: 7,
  b: 8,
  e: 27,
  E: 27,
  f: 12,
  n: 10,
  r: 13,
  t: 9,
  v: 11,
  "\\": 92,
  "'": 39,
  '"': 34,
  "?": 63
};
var encoder = new TextEncoder();
function readDigits(text2, from, max2, pattern) {
  let digits = "";
  while (digits.length < max2 && pattern.test(text2[from + digits.length] ?? "")) {
    digits += text2[from + digits.length];
  }
  return digits;
}
function readAnsiC(text2, start) {
  const bytes = [];
  let index = start;
  while (index < text2.length) {
    const char = text2[index];
    if (char === "'") {
      return { value: new TextDecoder().decode(new Uint8Array(bytes)), end: index + 1 };
    }
    if (char !== "\\") {
      const codePoint = text2.codePointAt(index);
      const width = codePoint > 65535 ? 2 : 1;
      bytes.push(...encoder.encode(text2.slice(index, index + width)));
      index += width;
      continue;
    }
    const next2 = text2[index + 1] ?? "";
    const simple2 = SIMPLE_ANSI[next2];
    if (simple2 !== void 0) {
      bytes.push(simple2);
      index += 2;
    } else if (next2 === "x") {
      const hex = readDigits(text2, index + 2, 2, /[0-9a-fA-F]/);
      if (hex) bytes.push(parseInt(hex, 16));
      else bytes.push(92, 120);
      index += 2 + hex.length;
    } else if (next2 === "u" || next2 === "U") {
      const hex = readDigits(text2, index + 2, next2 === "u" ? 4 : 8, /[0-9a-fA-F]/);
      const codePoint = hex ? parseInt(hex, 16) : NaN;
      if (codePoint <= 1114111) bytes.push(...encoder.encode(String.fromCodePoint(codePoint)));
      else bytes.push(92, next2.charCodeAt(0));
      index += 2 + hex.length;
    } else if (/[0-7]/.test(next2)) {
      const octal = readDigits(text2, index + 1, 3, /[0-7]/);
      bytes.push(parseInt(octal, 8) & 255);
      index += 1 + octal.length;
    } else if (next2 === "c" && index + 2 < text2.length) {
      bytes.push(text2.charCodeAt(index + 2) & 31);
      index += 3;
    } else {
      bytes.push(92);
      index += 1;
    }
  }
  throw new ToolError(s4.unclosedSingle);
}
function splitCommand(text2) {
  const words2 = [];
  let current = "";
  let inWord = false;
  let index = 0;
  const push2 = () => {
    if (!inWord) return;
    if (words2.length >= MAX_WORDS) throw new ToolError(s4.tooLong);
    words2.push(current);
    current = "";
    inWord = false;
  };
  while (index < text2.length) {
    const char = text2[index];
    if (SPACE.has(char)) {
      push2();
      index += 1;
    } else if (char === "\\") {
      const next2 = text2[index + 1];
      if (next2 === "\n") index += 2;
      else if (next2 === "\r" && text2[index + 2] === "\n") index += 3;
      else if (next2 === void 0) index += 1;
      else {
        const width = text2.codePointAt(index + 1) > 65535 ? 2 : 1;
        current += text2.slice(index + 1, index + 1 + width);
        inWord = true;
        index += 1 + width;
      }
    } else if (char === "'") {
      const end = text2.indexOf("'", index + 1);
      if (end === -1) throw new ToolError(s4.unclosedSingle);
      current += text2.slice(index + 1, end);
      inWord = true;
      index = end + 1;
    } else if (char === "$" && text2[index + 1] === "'") {
      const { value, end } = readAnsiC(text2, index + 2);
      current += value;
      inWord = true;
      index = end;
    } else if (char === '"') {
      let cursor = index + 1;
      for (; ; ) {
        if (cursor >= text2.length) throw new ToolError(s4.unclosedDouble);
        const inner = text2[cursor];
        if (inner === '"') break;
        const next2 = text2[cursor + 1] ?? "";
        if (inner === "\\" && next2 === "\n") cursor += 2;
        else if (inner === "\\" && DOUBLE_QUOTE_ESCAPES.has(next2)) {
          current += next2;
          cursor += 2;
        } else {
          current += inner;
          cursor += 1;
        }
      }
      inWord = true;
      index = cursor + 1;
    } else if (char === "#" && !inWord) {
      const end = text2.indexOf("\n", index);
      index = end === -1 ? text2.length : end;
    } else if (OPERATORS.has(char)) {
      const redirect = char === "<" || char === ">";
      if (redirect && inWord && /^\d+$/.test(current)) {
        current = "";
        inWord = false;
      }
      push2();
      return { words: words2, truncated: !redirect && text2.slice(index + 1).trim() !== "" };
    } else {
      current += char;
      inWord = true;
      index += 1;
    }
  }
  push2();
  return { words: words2, truncated: false };
}

// ../../../eaglekit/src/engines/curl-command/quote.ts
var SHELL_SAFE = /^[A-Za-z0-9_@%+=:,./-]+$/;
function quoteShell(value) {
  if (SHELL_SAFE.test(value)) return value;
  return `'${value.replace(/'/g, "'\\''")}'`;
}

// ../../../eaglekit/src/tools/code/docker-run-to-compose/strings.ts
var s5 = defineStrings("code/docker-run-to-compose", {
  direction: "Direction",
  toCompose: "docker run \u2192 Compose",
  toRun: "Compose \u2192 docker run",
  inputLabel: "Input",
  inputPlaceholder: "Paste a docker run command, or a docker-compose.yml to turn back into commands",
  outputLabel: "Result",
  sample: `docker run -d --name web \\
  --restart unless-stopped \\
  -p 8080:80 -p 127.0.0.1:8443:443/tcp \\
  -e TZ=Europe/Berlin -e "GREETING=Hello, world" \\
  --env-file ./web.env \\
  -v site-data:/usr/share/nginx/html:ro \\
  -v ./nginx.conf:/etc/nginx/nginx.conf \\
  --network frontend \\
  --health-cmd "curl -f http://localhost/ || exit 1" --health-interval 30s \\
  --memory 512m --cpus 1.5 \\
  nginx:1.27-alpine nginx -g "daemon off;"`,
  notDockerRun: "This does not look like a docker run command. Start with docker run, then its options and an image.",
  noImage: "No image was found. docker run needs an image name after its options.",
  missingValue: (option) => `${option} needs a value after it.`,
  badMount: (value) => `\u201C${value}\u201D is not a --mount value this tool can read. Use key=value pairs such as type=bind,source=./data,target=/data.`,
  detachNote: "Left out -d: start the service in the background with docker compose up -d.",
  removeNote: "Left out --rm: docker compose down removes the containers it created.",
  unsupported: (option) => `${option} has no direct Compose equivalent here and was left out. Add it by hand if you need it.`,
  dollarNote: "A value contains $. Compose fills in $NAME from the environment when it starts; write $$ where you mean a literal dollar sign.",
  notYaml: "This is not valid YAML, so it could not be read as a Compose file.",
  atLine: (line, reason) => `Line ${line}: ${reason}`,
  noServices: "This YAML has no services section, so there is nothing to convert.",
  noImageFor: (service) => `The service \u201C${service}\u201D has no image. docker run needs one, and build: cannot be converted.`,
  unsupportedKey: (service, key) => `${key} in \u201C${service}\u201D has no docker run equivalent and was left out.`,
  durationNote: (service, value) => `stop_grace_period \u201C${value}\u201D in \u201C${service}\u201D is not a duration this tool can read, so it was left out.`
});

// ../../../eaglekit/src/tools/code/docker-run-to-compose/yaml.ts
var PLAIN = /^[A-Za-z0-9_./~+-][A-Za-z0-9_./~@%+=,:-]*$/;
var AMBIGUOUS = /^(?:y|n|yes|no|on|off|true|false|null|~|[-+]?(?:\d[\d_]*(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?|0x[0-9a-f]+|0o[0-7]+|\.inf|-\.inf|\.nan)$/i;
function scalar(value) {
  if (typeof value !== "string") return String(value);
  const colonRisk = value.includes(":") && (/^[\d+-]/.test(value) || value.endsWith(":"));
  if (PLAIN.test(value) && !AMBIGUOUS.test(value) && !colonRisk && value !== "-") return value;
  return JSON.stringify(value);
}
function isFlow(value) {
  return typeof value === "object" && !Array.isArray(value) && !(value instanceof Map);
}
function isEmpty(value) {
  if (Array.isArray(value)) return value.length === 0;
  return false;
}
function emitMap(map2, indent, out, firstPrefix) {
  let first = true;
  for (const [key, value] of map2) {
    if (isEmpty(value)) continue;
    const lead = first && firstPrefix !== void 0 ? firstPrefix : indent;
    first = false;
    const name = scalar(key);
    if (value instanceof Map) {
      if (value.size === 0) out.push(`${lead}${name}: {}`);
      else {
        out.push(`${lead}${name}:`);
        emitMap(value, `${indent}  `, out);
      }
    } else if (Array.isArray(value)) {
      out.push(`${lead}${name}:`);
      emitList(value, `${indent}  `, out);
    } else if (isFlow(value)) {
      out.push(`${lead}${name}: [${value.flow.map((item) => JSON.stringify(item)).join(", ")}]`);
    } else {
      out.push(`${lead}${name}: ${scalar(value)}`);
    }
  }
}
function emitList(list2, indent, out) {
  for (const item of list2) {
    if (item instanceof Map) emitMap(item, `${indent}  `, out, `${indent}- `);
    else if (Array.isArray(item) || isFlow(item)) continue;
    else out.push(`${indent}- ${scalar(item)}`);
  }
}
function toYaml(map2) {
  const out = [];
  emitMap(map2, "", out);
  return `${out.join("\n")}
`;
}

// ../../../eaglekit/src/tools/code/docker-run-to-compose/toCompose.ts
function list(service, key) {
  const existing = service.get(key);
  if (Array.isArray(existing)) return existing;
  const created = [];
  service.set(key, created);
  return created;
}
function map(parent, key) {
  const existing = parent.get(key);
  if (existing instanceof Map) return existing;
  const created = /* @__PURE__ */ new Map();
  parent.set(key, created);
  return created;
}
var push = (key) => ({ service }, value) => list(service, key).push(value);
var assign = (key) => ({ service }, value) => service.set(key, value);
var flag = (key) => ({ service }) => service.set(key, true);
var unsupported = ({ notes }, _value, option) => notes.push(s5.unsupported(option));
function isNamedVolume(source) {
  return source !== "" && !/^[./~$\\]/.test(source) && !/^[A-Za-z]:[\\/]/.test(source);
}
var volume = (context, value) => {
  list(context.service, code`volumes`).push(value);
  const source = /^[A-Za-z]:[\\/]/.test(value) ? value : value.split(":")[0] ?? "";
  if (value.includes(":") && isNamedVolume(source)) {
    map(context.volumes, source).set(code`name`, source);
  }
};
var MOUNT_KEYS = {
  type: code`type`,
  source: code`source`,
  src: code`source`,
  target: code`target`,
  destination: code`target`,
  dst: code`target`
};
var mount = (context, value) => {
  const entry = /* @__PURE__ */ new Map();
  for (const part of value.split(",")) {
    const [rawKey = "", ...rest] = part.split("=");
    const key = rawKey.trim().toLowerCase();
    const setting = rest.join("=");
    if (key === "readonly" || key === "ro") {
      if (setting === "" || setting === "true" || setting === "1") entry.set(code`read_only`, true);
    } else if (Object.hasOwn(MOUNT_KEYS, key) && setting !== "") {
      entry.set(MOUNT_KEYS[key] ?? key, setting);
    } else {
      throw new ToolError(s5.badMount(value));
    }
  }
  if (!entry.has(code`target`)) throw new ToolError(s5.badMount(value));
  if (!entry.has(code`type`)) entry.set(code`type`, code`volume`);
  const source = entry.get(code`source`);
  if (entry.get(code`type`) === code`volume` && typeof source === "string" && isNamedVolume(source)) {
    map(context.volumes, source).set(code`name`, source);
  }
  list(context.service, code`volumes`).push(entry);
};
var network = (context, value) => {
  const name = value.split(":")[0] ?? value;
  if (/^(host|none|bridge|default)$/.test(name) || name.startsWith("container:")) {
    context.service.set(code`network_mode`, value);
    return;
  }
  list(context.service, code`networks`).push(name);
  const declared2 = map(context.networks, name);
  declared2.set(code`name`, name);
  declared2.set(code`external`, true);
};
var health = (key, number = false) => ({ service }, value) => map(service, code`healthcheck`).set(key, number && /^\d+$/.test(value) ? Number(value) : value);
var keyValue = (key) => ({ service }, value) => {
  const [name = "", ...rest] = value.split("=");
  map(service, key).set(name, rest.join("="));
};
var ulimit = ({ service }, value) => {
  const [name = "", limits = ""] = value.split("=");
  const [soft = "", hard] = limits.split(":");
  const number = (text2) => /^-?\d+$/.test(text2) ? Number(text2) : text2;
  if (hard === void 0) {
    map(service, code`ulimits`).set(name, number(soft));
  } else {
    const entry = /* @__PURE__ */ new Map();
    entry.set(code`soft`, number(soft));
    entry.set(code`hard`, number(hard));
    map(service, code`ulimits`).set(name, entry);
  }
};
var spec = (names, value, handle) => ({
  names: names.split(" "),
  value,
  handle
});
var SPECS = [
  spec("-d --detach", false, ({ notes }) => notes.push(s5.detachNote)),
  spec("--rm", false, ({ notes }) => notes.push(s5.removeNote)),
  spec("-i --interactive", false, flag(code`stdin_open`)),
  spec("-t --tty", false, flag(code`tty`)),
  spec("--privileged", false, flag(code`privileged`)),
  spec("--read-only", false, flag(code`read_only`)),
  spec("--init", false, flag(code`init`)),
  spec("--oom-kill-disable", false, flag(code`oom_kill_disable`)),
  spec(
    "--no-healthcheck",
    false,
    ({ service }) => map(service, code`healthcheck`).set(code`disable`, true)
  ),
  spec(code`-P --publish-all --sig-proxy --disable-content-trust -q --quiet`, false, unsupported),
  spec("--name", true, (context, value) => context.service.set(code`container_name`, value)),
  spec("-p --publish", true, push(code`ports`)),
  spec("--expose", true, push(code`expose`)),
  spec("-e --env", true, push(code`environment`)),
  spec("--env-file", true, push(code`env_file`)),
  spec("-v --volume", true, volume),
  spec("--mount", true, mount),
  spec("--tmpfs", true, push(code`tmpfs`)),
  spec("-w --workdir", true, assign(code`working_dir`)),
  spec("-u --user", true, assign(code`user`)),
  spec("-h --hostname", true, assign(code`hostname`)),
  spec("--domainname", true, assign(code`domainname`)),
  spec(
    "--entrypoint",
    true,
    ({ service }, value) => service.set(code`entrypoint`, { flow: [value] })
  ),
  spec("--restart", true, assign(code`restart`)),
  spec("--network --net", true, network),
  spec("-l --label", true, push(code`labels`)),
  spec("--add-host", true, push(code`extra_hosts`)),
  spec("--dns", true, push(code`dns`)),
  spec("--dns-search", true, push(code`dns_search`)),
  spec("--dns-option --dns-opt", true, push(code`dns_opt`)),
  spec("--cap-add", true, push(code`cap_add`)),
  spec("--cap-drop", true, push(code`cap_drop`)),
  spec("--device", true, push(code`devices`)),
  spec("--security-opt", true, push(code`security_opt`)),
  spec("--group-add", true, push(code`group_add`)),
  spec("--link", true, push(code`links`)),
  spec("--volumes-from", true, push(code`volumes_from`)),
  spec("--sysctl", true, keyValue(code`sysctls`)),
  spec(
    "--log-driver",
    true,
    ({ service }, value) => map(service, code`logging`).set(code`driver`, value)
  ),
  spec("--log-opt", true, ({ service }, value) => {
    const [name = "", ...rest] = value.split("=");
    map(map(service, code`logging`), code`options`).set(name, rest.join("="));
  }),
  spec("--ulimit", true, ulimit),
  spec("-m --memory", true, assign(code`mem_limit`)),
  spec("--memory-reservation", true, assign(code`mem_reservation`)),
  spec("--memory-swap", true, assign(code`memswap_limit`)),
  spec("--cpus", true, assign(code`cpus`)),
  spec(
    "-c --cpu-shares",
    true,
    ({ service }, value) => service.set(code`cpu_shares`, /^\d+$/.test(value) ? Number(value) : value)
  ),
  spec("--cpuset-cpus", true, assign(code`cpuset`)),
  spec("--shm-size", true, assign(code`shm_size`)),
  spec(
    "--pids-limit",
    true,
    ({ service }, value) => service.set(code`pids_limit`, /^-?\d+$/.test(value) ? Number(value) : value)
  ),
  spec("--platform", true, assign(code`platform`)),
  spec("--pull", true, assign(code`pull_policy`)),
  spec("--stop-signal", true, assign(code`stop_signal`)),
  spec(
    "--stop-timeout",
    true,
    ({ service }, value) => service.set(code`stop_grace_period`, /^\d+$/.test(value) ? `${value}s` : value)
  ),
  spec(
    "--health-cmd",
    true,
    ({ service }, value) => map(service, code`healthcheck`).set(code`test`, { flow: [code`CMD-SHELL`, value] })
  ),
  spec("--health-interval", true, health(code`interval`)),
  spec("--health-timeout", true, health(code`timeout`)),
  spec("--health-retries", true, health(code`retries`, true)),
  spec("--health-start-period", true, health(code`start_period`)),
  spec("--health-start-interval", true, health(code`start_interval`)),
  spec("--ipc", true, assign(code`ipc`)),
  spec("--pid", true, assign(code`pid`)),
  spec("--userns", true, assign(code`userns_mode`)),
  spec("--uts", true, assign(code`uts`)),
  spec("--runtime", true, assign(code`runtime`)),
  spec("--mac-address", true, assign(code`mac_address`)),
  spec("--cgroup-parent", true, assign(code`cgroup_parent`)),
  spec("--cgroupns", true, assign(code`cgroup`)),
  spec("--isolation", true, assign(code`isolation`)),
  spec("--storage-opt", true, keyValue(code`storage_opt`)),
  spec("--network-alias --net-alias", true, unsupported),
  spec(
    "-a --attach --detach-keys --cidfile --gpus --ip --ip6 --link-local-ip --blkio-weight --blkio-weight-device --cpu-period --cpu-quota --cpu-rt-period --cpu-rt-runtime --cpuset-mems --device-cgroup-rule --device-read-bps --device-read-iops --device-write-bps --device-write-iops --kernel-memory --memory-swappiness --oom-score-adj --label-file --volume-driver --annotation",
    true,
    unsupported
  )
];
var BY_NAME = /* @__PURE__ */ new Map();
for (const entry of SPECS) for (const name of entry.names) BY_NAME.set(name, entry);
var SERVICE_ORDER = [
  "image",
  "container_name",
  "entrypoint",
  "command",
  "restart",
  "ports",
  "expose",
  "environment",
  "env_file",
  "volumes",
  "tmpfs",
  "network_mode",
  "networks"
];
function serviceName(containerName, image) {
  const base = containerName ?? image.split("@")[0]?.split("/").pop()?.split(":")[0] ?? "";
  const cleaned = base.toLowerCase().replace(/[^a-z0-9_.-]+/g, "-").replace(/^[^a-z0-9]+/, "");
  return cleaned === "" ? code`app` : cleaned;
}
function dockerRunToCompose(command) {
  const { words: words2 } = splitCommand(command);
  let index = 0;
  if (words2[index] === "sudo") index += 1;
  if (words2[index] !== "docker" && words2[index] !== "podman") throw new ToolError(s5.notDockerRun);
  index += 1;
  if (words2[index] === "container") index += 1;
  if (words2[index] !== "run") throw new ToolError(s5.notDockerRun);
  index += 1;
  const context = {
    service: /* @__PURE__ */ new Map(),
    volumes: /* @__PURE__ */ new Map(),
    networks: /* @__PURE__ */ new Map(),
    notes: []
  };
  let image;
  while (index < words2.length) {
    const word = words2[index] ?? "";
    index += 1;
    if (word === "--") {
      image = words2[index];
      index += 1;
      break;
    }
    if (!word.startsWith("-") || word === "-") {
      image = word;
      break;
    }
    if (word.startsWith("--")) {
      const equals = word.indexOf("=");
      const name2 = equals < 0 ? word : word.slice(0, equals);
      const entry = BY_NAME.get(name2);
      if (!entry) {
        context.notes.push(s5.unsupported(name2));
        continue;
      }
      if (entry.value) {
        const value = equals < 0 ? words2[index] : word.slice(equals + 1);
        if (equals < 0) index += 1;
        if (value === void 0) throw new ToolError(s5.missingValue(name2));
        entry.handle(context, value, name2);
      } else if (equals < 0 || !/^(false|0)$/i.test(word.slice(equals + 1))) {
        entry.handle(context, "", name2);
      }
      continue;
    }
    for (let at = 1; at < word.length; at += 1) {
      const name2 = `-${word[at] ?? ""}`;
      const entry = BY_NAME.get(name2);
      if (!entry) {
        context.notes.push(s5.unsupported(name2));
        continue;
      }
      if (!entry.value) {
        entry.handle(context, "", name2);
        continue;
      }
      let value = word.slice(at + 1);
      if (value.startsWith("=")) value = value.slice(1);
      if (value === "") {
        const next2 = words2[index];
        if (next2 === void 0) throw new ToolError(s5.missingValue(name2));
        value = next2;
        index += 1;
      }
      entry.handle(context, value, name2);
      break;
    }
  }
  if (!image) throw new ToolError(s5.noImage);
  const args = words2.slice(index);
  const { service } = context;
  service.set(code`image`, image);
  if (args.length > 0) service.set(code`command`, { flow: args });
  const ordered = /* @__PURE__ */ new Map();
  for (const key of SERVICE_ORDER) {
    const value = service.get(key);
    if (value !== void 0) ordered.set(key, value);
  }
  const rest = [...service.keys()].filter((key) => !ordered.has(key)).sort();
  for (const key of rest) ordered.set(key, service.get(key));
  const name = serviceName(
    typeof service.get(code`container_name`) === "string" ? service.get(code`container_name`) : void 0,
    image
  );
  const root = /* @__PURE__ */ new Map();
  root.set(code`services`, /* @__PURE__ */ new Map([[name, ordered]]));
  if (context.volumes.size > 0) root.set(code`volumes`, context.volumes);
  if (context.networks.size > 0) root.set(code`networks`, context.networks);
  if (words2.slice(2).some((word) => word.includes("$"))) context.notes.push(s5.dollarNote);
  return { output: toYaml(root), notes: [...new Set(context.notes)] };
}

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

// ../../../eaglekit/src/tools/code/docker-run-to-compose/toRun.ts
var loadYaml = lazyLib(() => Promise.resolve().then(() => (init_js_yaml(), js_yaml_exports)));
var MAX_YAML_DEPTH = 100;
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return void 0;
}
function texts(value) {
  if (Array.isArray(value)) return value.map(text).filter((item) => item !== void 0);
  const single = text(value);
  return single === void 0 ? [] : [single];
}
function pairs(value, separator) {
  if (isRecord(value)) {
    return Object.entries(value).map(
      ([key, item]) => item === null || item === void 0 ? key : `${key}${separator}${text(item) ?? ""}`
    );
  }
  return texts(value);
}
function portSpec(value) {
  if (!isRecord(value)) return text(value);
  const target = text(value.target);
  if (target === void 0) return void 0;
  const published = text(value.published);
  const host = text(value.host_ip);
  const protocol = text(value.protocol);
  let spec2 = target;
  if (published !== void 0) spec2 = `${published}:${spec2}`;
  if (host !== void 0) spec2 = `${host}:${published ?? ""}:${target}`;
  return protocol && protocol !== "tcp" ? `${spec2}/${protocol}` : spec2;
}
function mountSpec(value, volumeNames) {
  const parts = [];
  const type = text(value.type) ?? code`volume`;
  parts.push(code`type=${type}`);
  let source = text(value.source);
  if (source !== void 0 && type === "volume") source = volumeNames.get(source) ?? source;
  if (source !== void 0) parts.push(code`source=${source}`);
  const target = text(value.target);
  if (target !== void 0) parts.push(code`target=${target}`);
  if (value.read_only === true) parts.push(code`readonly`);
  return parts.join(",");
}
function volumeSpec(value, volumeNames) {
  const [source = "", ...rest] = value.split(":");
  const real = volumeNames.get(source);
  return real !== void 0 && rest.length > 0 ? [real, ...rest].join(":") : value;
}
function durationSeconds(value) {
  if (/^\d+$/.test(value)) return Number(value);
  const match = /^(?:(\d+)h)?(?:(\d+)m(?!s))?(?:(\d+)s)?$/.exec(value);
  if (!match || value === "") return void 0;
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}
function words(value) {
  if (Array.isArray(value)) return texts(value);
  const single = text(value);
  return single === void 0 ? [] : splitCommand(single).words;
}
var KNOWN = new Set(
  code`image container_name command entrypoint restart ports expose environment env_file volumes tmpfs working_dir user hostname domainname network_mode networks labels extra_hosts dns dns_search dns_opt cap_add cap_drop devices security_opt group_add links volumes_from sysctls logging ulimits mem_limit mem_reservation memswap_limit cpus cpu_shares cpuset shm_size pids_limit platform pull_policy stop_signal stop_grace_period healthcheck ipc pid userns_mode uts runtime mac_address cgroup_parent cgroup isolation storage_opt stdin_open tty privileged read_only init oom_kill_disable`.split(
    " "
  )
);
function serviceToRun(name, service, volumeNames, networkNames, notes) {
  const image = text(service.image);
  if (image === void 0) throw new ToolError(s5.noImageFor(name));
  const options = [[code`-d`]];
  const add2 = (option, value) => {
    const item = text(value);
    if (item !== void 0) options.push([option, item]);
  };
  const addAll = (option, values) => {
    for (const value of values) options.push([option, value]);
  };
  const flagIf = (option, value) => {
    if (value === true) options.push([option]);
  };
  add2(code`--name`, service.container_name);
  add2(code`--restart`, service.restart);
  addAll(
    code`-p`,
    (Array.isArray(service.ports) ? service.ports : []).map(portSpec).filter((p) => p !== void 0)
  );
  addAll(code`--expose`, texts(service.expose));
  addAll(code`-e`, pairs(service.environment, "="));
  addAll(
    code`--env-file`,
    (Array.isArray(service.env_file) ? service.env_file : [service.env_file]).map((item) => isRecord(item) ? text(item.path) : text(item)).filter((item) => item !== void 0)
  );
  for (const item of Array.isArray(service.volumes) ? service.volumes : []) {
    if (isRecord(item)) options.push([code`--mount`, mountSpec(item, volumeNames)]);
    else if (text(item) !== void 0)
      options.push([code`-v`, volumeSpec(text(item) ?? "", volumeNames)]);
  }
  addAll(code`--tmpfs`, texts(service.tmpfs));
  add2(code`-w`, service.working_dir);
  add2(code`-u`, service.user);
  add2(code`-h`, service.hostname);
  add2(code`--domainname`, service.domainname);
  add2(code`--network`, service.network_mode);
  const networks = Array.isArray(service.networks) ? texts(service.networks) : isRecord(service.networks) ? Object.keys(service.networks) : [];
  addAll(
    code`--network`,
    networks.map((network2) => networkNames.get(network2) ?? network2)
  );
  addAll(code`-l`, pairs(service.labels, "="));
  addAll(
    code`--add-host`,
    pairs(service.extra_hosts, ":").map((host) => host.replace("=", ":"))
  );
  addAll(code`--dns`, texts(service.dns));
  addAll(code`--dns-search`, texts(service.dns_search));
  addAll(code`--dns-option`, texts(service.dns_opt));
  addAll(code`--cap-add`, texts(service.cap_add));
  addAll(code`--cap-drop`, texts(service.cap_drop));
  addAll(code`--device`, texts(service.devices));
  addAll(code`--security-opt`, texts(service.security_opt));
  addAll(code`--group-add`, texts(service.group_add));
  addAll(code`--link`, texts(service.links));
  addAll(code`--volumes-from`, texts(service.volumes_from));
  addAll(code`--sysctl`, pairs(service.sysctls, "="));
  addAll(code`--storage-opt`, pairs(service.storage_opt, "="));
  if (isRecord(service.logging)) {
    add2(code`--log-driver`, service.logging.driver);
    addAll(code`--log-opt`, pairs(service.logging.options, "="));
  }
  if (isRecord(service.ulimits)) {
    for (const [limit, value] of Object.entries(service.ulimits)) {
      if (isRecord(value)) {
        options.push([
          code`--ulimit`,
          `${limit}=${text(value.soft) ?? ""}:${text(value.hard) ?? ""}`
        ]);
      } else if (text(value) !== void 0) {
        options.push([code`--ulimit`, `${limit}=${text(value) ?? ""}`]);
      }
    }
  }
  add2(code`-m`, service.mem_limit);
  add2(code`--memory-reservation`, service.mem_reservation);
  add2(code`--memory-swap`, service.memswap_limit);
  add2(code`--cpus`, service.cpus);
  add2(code`--cpu-shares`, service.cpu_shares);
  add2(code`--cpuset-cpus`, service.cpuset);
  add2(code`--shm-size`, service.shm_size);
  add2(code`--pids-limit`, service.pids_limit);
  add2(code`--platform`, service.platform);
  add2(code`--pull`, service.pull_policy);
  add2(code`--stop-signal`, service.stop_signal);
  const grace = text(service.stop_grace_period);
  if (grace !== void 0) {
    const seconds = durationSeconds(grace);
    if (seconds === void 0) notes.push(s5.durationNote(name, grace));
    else options.push([code`--stop-timeout`, String(seconds)]);
  }
  if (isRecord(service.healthcheck)) {
    const check = service.healthcheck;
    const test2 = check.test;
    if (check.disable === true || Array.isArray(test2) && test2[0] === "NONE") {
      options.push([code`--no-healthcheck`]);
    } else {
      if (Array.isArray(test2)) {
        const [kind, ...rest] = texts(test2);
        if (kind === "CMD-SHELL") add2(code`--health-cmd`, rest.join(" "));
        else if (kind === "CMD") add2(code`--health-cmd`, rest.map(quoteShell).join(" "));
      } else {
        add2(code`--health-cmd`, test2);
      }
      add2(code`--health-interval`, check.interval);
      add2(code`--health-timeout`, check.timeout);
      add2(code`--health-retries`, check.retries);
      add2(code`--health-start-period`, check.start_period);
      add2(code`--health-start-interval`, check.start_interval);
    }
  }
  add2(code`--ipc`, service.ipc);
  add2(code`--pid`, service.pid);
  add2(code`--userns`, service.userns_mode);
  add2(code`--uts`, service.uts);
  add2(code`--runtime`, service.runtime);
  add2(code`--mac-address`, service.mac_address);
  add2(code`--cgroup-parent`, service.cgroup_parent);
  add2(code`--cgroupns`, service.cgroup);
  add2(code`--isolation`, service.isolation);
  flagIf(code`-i`, service.stdin_open);
  flagIf(code`-t`, service.tty);
  flagIf(code`--privileged`, service.privileged);
  flagIf(code`--read-only`, service.read_only);
  flagIf(code`--init`, service.init);
  flagIf(code`--oom-kill-disable`, service.oom_kill_disable);
  const entrypoint = words(service.entrypoint);
  const [executable, ...entryArgs] = entrypoint;
  if (executable !== void 0) options.push([code`--entrypoint`, executable]);
  const args = [...entryArgs, ...words(service.command)];
  for (const key of Object.keys(service)) {
    if (!KNOWN.has(key) && !key.startsWith("x-")) notes.push(s5.unsupportedKey(name, key));
  }
  const lines = [code`docker run`];
  for (const [option, value] of options) {
    lines.push(value === void 0 ? option : `${option} ${quoteShell(value)}`);
  }
  lines.push([image, ...args].map(quoteShell).join(" "));
  return lines.join(" \\\n  ");
}
function nameMap(section) {
  const names = /* @__PURE__ */ new Map();
  if (!isRecord(section)) return names;
  for (const [key, value] of Object.entries(section)) {
    const real = isRecord(value) ? text(value.name) : void 0;
    if (real !== void 0) names.set(key, real);
  }
  return names;
}
async function composeToDockerRun(input) {
  const yaml = await loadYaml();
  let document;
  try {
    document = yaml.load(input, {
      maxDepth: MAX_YAML_DEPTH,
      schema: yaml.CORE_SCHEMA.withTags(yaml.mergeTag)
    });
  } catch (error) {
    const mark = error?.mark;
    const reason = error?.reason;
    const detail = typeof mark?.line === "number" && typeof reason === "string" ? s5.atLine(mark.line + 1, reason) : void 0;
    throw new ToolError(s5.notYaml, { detail, cause: error });
  }
  if (!isRecord(document) || !isRecord(document.services)) throw new ToolError(s5.noServices);
  const services = Object.entries(document.services).filter(([, value]) => isRecord(value));
  if (services.length === 0) throw new ToolError(s5.noServices);
  const volumeNames = nameMap(document.volumes);
  const networkNames = nameMap(document.networks);
  const notes = [];
  const commands = services.map(
    ([name, service]) => serviceToRun(name, service, volumeNames, networkNames, notes)
  );
  return { output: `${commands.join("\n\n")}
`, notes };
}

// ../../../eaglekit/src/tools/code/docker-run-to-compose/logic.ts
async function convert2(input, options) {
  if (input.trim() === "") return { output: "", notes: [] };
  return options.direction === "toRun" ? composeToDockerRun(input) : dockerRunToCompose(input);
}

// ../../../eaglekit/src/tools/code/docker-run-to-compose/options.ts
var fields3 = {
  direction: field.segmented(s5.direction, { toCompose: s5.toCompose, toRun: s5.toRun }, "toCompose")
};

// ../../../eaglekit/src/engines/http-request/strings.ts
var s6 = defineStrings("engines/http-request", {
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
function parseUrl(text2) {
  const trimmed = text2.trim();
  if (!trimmed) throw new ToolError(s6.noUrl);
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new ToolError(s6.badUrl, { detail: s6.badUrlDetail });
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ToolError(s6.badScheme(url.protocol.slice(0, -1)), { detail: s6.badUrlDetail });
  }
  return url.href;
}
function parseHeaders(text2) {
  const headers = [];
  text2.split(/\r\n|\r|\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const colon = line.indexOf(":");
    if (colon <= 0 || !line.slice(0, colon).trim()) {
      throw new ToolError(s6.badHeaderLine(index + 1), { detail: s6.headerFormat });
    }
    const name = line.slice(0, colon).trim();
    if (!TOKEN.test(name)) throw new ToolError(s6.badHeaderName(name), { detail: s6.headerNameRule });
    headers.push({ name, value: line.slice(colon + 1).trim() });
  });
  return headers;
}
function parseBody(kind, text2) {
  if (kind === "none" || !text2.trim()) return null;
  if (kind === "text") return { kind, text: text2 };
  if (kind === "form") {
    const fields12 = [];
    for (const line of text2.split(/\r\n|\r|\n/)) {
      if (!line.trim()) continue;
      const equals = line.indexOf("=");
      if (equals === 0) throw new ToolError(s6.badFormLine(line.trim()));
      if (equals < 0) fields12.push([line.trim(), ""]);
      else fields12.push([line.slice(0, equals).trim(), line.slice(equals + 1)]);
    }
    return { kind, fields: fields12 };
  }
  let value;
  try {
    value = JSON.parse(text2);
  } catch {
    throw new ToolError(s6.badJson);
  }
  if (jsonDepth(text2) > MAX_JSON_DEPTH) throw new ToolError(s6.tooDeep(MAX_JSON_DEPTH));
  return { kind, raw: text2, value };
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
  const tokens3 = [];
  TOKENS.lastIndex = 0;
  let match;
  while ((match = TOKENS.exec(raw)) !== null) {
    const text2 = match[0];
    const first = text2[0] ?? "";
    if (/\s/.test(first)) continue;
    if (first === '"') tokens3.push({ type: "string", text: text2 });
    else if (first === "-" || first >= "0" && first <= "9") tokens3.push({ type: "number", text: text2 });
    else if (/[a-z]/.test(first)) tokens3.push({ type: "literal", text: text2 });
    else tokens3.push({ type: "punct", text: text2 });
  }
  return tokens3;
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
  const tokens3 = tokenize(raw);
  let position = 0;
  const next2 = () => tokens3[position++] ?? { type: "punct", text: "" };
  function value(pad) {
    const token = next2();
    if (token.type === "string") return jsString(JSON.parse(token.text));
    if (token.type !== "punct") return token.text;
    const close = token.text === "{" ? "}" : "]";
    if (tokens3[position]?.text === close) {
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
var SHELL_SAFE2 = /^[A-Za-z0-9_\/.:@%+,^-][A-Za-z0-9_\/.:@%+=,^-]*$/;
function shellQuote(value) {
  if (SHELL_SAFE2.test(value)) return value;
  return `'${value.replace(/'/g, "'\\''")}'`;
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/strings.ts
var s7 = defineStrings("code/fetch-code-generator", {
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
function formData(fields12) {
  const names = fields12.map(([name]) => name);
  if (new Set(names).size === names.length) {
    const lines2 = fields12.map(([name, value]) => code`  ${jsKey(name)}: ${jsString(value)},`);
    return code`new URLSearchParams({\n${lines2.join("\n")}\n})`;
  }
  const lines = fields12.map(([name, value]) => code`  [${jsString(name)}, ${jsString(value)}],`);
  return code`new URLSearchParams([\n${lines.join("\n")}\n])`;
}
function dataExpression(body, headers, notes) {
  const hasType = Boolean(findHeader(headers, CONTENT_TYPE));
  if (body.kind === "form") return formData(body.fields);
  if (body.kind === "text") {
    if (!hasType) {
      headers.push({ name: CONTENT_TYPE, value: code`text/plain` });
      notes.push(s7.axiosTextContentType);
    }
    return jsString(body.text);
  }
  if (typeof body.value === "object" && body.value !== null && !hasUnsafeIntegers(body.raw)) {
    return jsonToJs(body.raw);
  }
  if (!hasType) headers.push({ name: CONTENT_TYPE, value: code`application/json` });
  notes.push(s7.axiosJsonAsText);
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
    notes.push(s7.axiosBodyOnGet(request.method));
  }
  const data = request.body ? dataExpression(request.body, headers, notes) : null;
  if (merged.length) notes.push(s7.merged(merged.join(LIST)));
  const forbidden = browserForbiddenHeaders(headers);
  if (forbidden.length) notes.push(s7.axiosForbidden(forbidden.join(LIST)));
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
      note: s7.httpieRawText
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
      note: s7.httpieRawForm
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
      note: s7.httpieRawJson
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
    notes.push(s7.httpieContentTypeAdded(body.contentType));
  }
  for (const header of headers) {
    if (header.value.includes("\\")) notes.push(s7.httpieBackslash(header.name));
  }
  const options = [];
  if (inputs.verbose) options.push(code`--verbose`);
  if (inputs.follow) options.push(code`--follow`);
  if (inputs.offline) options.push(code`--offline`);
  const words2 = [
    ...[...options, ...body.flags].map(shellQuote),
    request.method,
    shellQuote(request.url),
    ...headers.map((header) => shellQuote(headerItem(header))),
    ...body.items.map(shellQuote)
  ];
  const lines = [];
  for (let index = 0; index < words2.length; index++) {
    const word = words2[index] ?? "";
    if (word === "--raw") lines.push(code`${word} ${words2[++index] ?? ""}`);
    else lines.push(word);
  }
  const separator = inputs.multiline && lines.length > 2 ? " \\\n  " : " ";
  return { code: code`http ${lines.join(separator)}`, notes };
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/logic.ts
var LIST2 = ", ";
var CONTENT_TYPE3 = code`Content-Type`;
function formBody(fields12) {
  const names = fields12.map(([name]) => name);
  if (new Set(names).size === names.length) {
    const lines2 = fields12.map(([name, value]) => code`    ${jsKey(name)}: ${jsString(value)},`);
    return code`new URLSearchParams({\n${lines2.join("\n")}\n  })`;
  }
  const lines = fields12.map(([name, value]) => code`    [${jsString(name)}, ${jsString(value)}],`);
  return code`new URLSearchParams([\n${lines.join("\n")}\n  ])`;
}
function bodyExpression(body, notes) {
  if (body.kind === "text") return jsString(body.text);
  if (body.kind === "form") return formBody(body.fields);
  if (hasUnsafeIntegers(body.raw)) {
    notes.push(s7.unsafeIntegers);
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
    notes.push(s7.bodyDropped(request.method));
    body = null;
  }
  if (body?.kind === "json" && !findHeader(headers, CONTENT_TYPE3)) {
    headers.push({ name: CONTENT_TYPE3, value: code`application/json` });
    notes.push(s7.contentTypeAdded);
  }
  if (merged.length) notes.push(s7.merged(merged.join(LIST2)));
  const forbidden = browserForbiddenHeaders(headers);
  if (forbidden.length) notes.push(s7.forbidden(forbidden.join(LIST2)));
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
    notes.push(s7.headNoBody);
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
  const { code: text2, notes } = GENERATORS[inputs.target](inputs);
  return {
    sections: [
      { kind: "code", title: inputs.target === "httpie" ? s7.shellTitle : s7.codeTitle, text: text2 },
      ...notes.map((note) => ({ kind: "note", tone: "info", text: note }))
    ]
  };
}

// ../../../eaglekit/src/tools/code/fetch-code-generator/options.ts
var fields4 = {
  // What the request is written as. The Axios and HTTPie routes are this page opened on theirs.
  target: field.segmented(
    s7.target,
    { fetch: s7.targetFetch, axios: s7.targetAxios, httpie: s7.targetHttpie },
    "fetch"
  ),
  method: field.select(
    s7.method,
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
  url: field.text(s7.url, "https://api.example.com/v1/orders", {
    mono: true,
    inputMode: "url",
    placeholder: s7.urlPlaceholder,
    maxLength: 8192
  }),
  headers: field.text(s7.headers, code`Authorization: Bearer YOUR_TOKEN\nAccept: application/json`, {
    multiline: true,
    mono: true,
    maxLength: 2e4,
    help: s7.headersHelp
  }),
  bodyKind: field.segmented(
    s7.bodyKind,
    { none: s7.none, json: s7.json, form: s7.form, text: s7.text },
    "json"
  ),
  body: field.text(s7.body, '{\n  "item": "notebook",\n  "quantity": 2,\n  "gift": false\n}', {
    multiline: true,
    mono: true,
    maxLength: 2e5,
    help: s7.bodyHelp,
    when: (values) => values.bodyKind !== "none"
  }),
  // JavaScript: fetch() and Axios.
  call: field.segmented(s7.call, { shorthand: s7.shorthand, config: s7.config }, "shorthand", {
    when: (values) => values.target === "axios"
  }),
  style: field.segmented(s7.style, { async: s7.asyncAwait, then: s7.promises }, "async", {
    when: (values) => values.target !== "httpie"
  }),
  response: field.select(
    s7.responseAs,
    { json: s7.responseJson, text: s7.responseText, none: s7.responseNone },
    "json",
    { when: (values) => values.target === "fetch" }
  ),
  checkStatus: field.toggle(s7.checkStatus, true, {
    help: s7.checkStatusHelp,
    when: (values) => values.target === "fetch"
  }),
  loading: field.segmented(s7.loading, { import: s7.esImport, global: s7.scriptTag }, "import", {
    when: (values) => values.target === "axios"
  }),
  // The HTTPie command line.
  multiline: field.toggle(s7.multiline, true, { when: (values) => values.target === "httpie" }),
  verbose: field.toggle(s7.verbose, false, { when: (values) => values.target === "httpie" }),
  follow: field.toggle(s7.follow, false, { when: (values) => values.target === "httpie" }),
  offline: field.toggle(s7.offline, false, { when: (values) => values.target === "httpie" })
};

// ../../../eaglekit/src/engines/ip-address/strings.ts
var s8 = defineStrings("engines/ip-address", {
  emptyIpv4: "Enter an IPv4 address, such as 192.168.1.10.",
  notIpv4: (text2) => `\u201C${text2}\u201D is not an IPv4 address. Write it as four numbers from 0 to 255 separated by dots.`,
  octetTooLarge: (octet) => `${octet} is larger than 255, the most one part can hold.`,
  leadingZero: (octet) => `\u201C${octet}\u201D has a leading zero. Some systems read that as octal, so write it without the zero.`,
  emptyCidr: "Enter an address with a prefix length, such as 192.168.1.10/24.",
  missingPrefix: "Add a prefix length such as /24, or a netmask such as 255.255.255.0.",
  badPrefix: (text2) => `\u201C${text2}\u201D is not a prefix length. Use a whole number from 0 to 32.`,
  badMask: (text2) => `${text2} is not a valid netmask: its ones must all come before its zeros, as in 255.255.255.0.`,
  emptyIpv6: "Enter an IPv6 address, such as 2001:db8::1.",
  notIpv6: (text2) => `\u201C${text2}\u201D is not an IPv6 address.`,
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
function parseIpv4(text2) {
  const trimmed = text2.trim();
  if (trimmed === "") throw new ToolError(s8.emptyIpv4);
  const match = DOTTED.exec(trimmed);
  if (!match) throw new ToolError(s8.notIpv4(trimmed));
  let value = 0;
  for (const part of match.slice(1, 5)) {
    const octet = part ?? "";
    if (octet.length > 1 && octet.startsWith("0")) throw new ToolError(s8.leadingZero(octet));
    const number = Number(octet);
    if (octet.length > 3 || number > 255) throw new ToolError(s8.octetTooLarge(octet));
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
function parseIpv4Cidr(text2, fallbackPrefix) {
  const trimmed = text2.trim();
  if (trimmed === "") throw new ToolError(s8.emptyCidr);
  const parts = trimmed.split(/\s*\/\s*|\s+/);
  if (parts.length > 2) throw new ToolError(s8.notIpv4(trimmed));
  const address = parseIpv4(parts[0] ?? "");
  const suffix = parts[1];
  if (suffix === void 0 || suffix === "") {
    if (fallbackPrefix === void 0) throw new ToolError(s8.missingPrefix);
    return { address, prefix: fallbackPrefix };
  }
  if (suffix.includes(".")) {
    const mask = parseIpv4(suffix);
    const prefix = prefixFromMask(mask);
    if (prefix === null) throw new ToolError(s8.badMask(suffix));
    return { address, prefix };
  }
  if (!/^\d{1,2}$/.test(suffix) || Number(suffix) > 32) throw new ToolError(s8.badPrefix(suffix));
  return { address, prefix: Number(suffix) };
}
function ipv4Block(address, prefix) {
  const size = blockSize(prefix);
  const network2 = networkOf(address, prefix);
  const broadcast = network2 + size - 1;
  const mask = prefixMask(prefix);
  const pointToPoint = prefix >= 31;
  return {
    network: network2,
    broadcast,
    prefix,
    mask,
    wildcard: IPV4_SPACE - 1 - mask,
    size,
    firstHost: pointToPoint ? network2 : network2 + 1,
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
function splitIpv4(network2, prefix, newPrefix, limit) {
  const available = 2 ** (newPrefix - prefix);
  const size = blockSize(newPrefix);
  const base = networkOf(network2, prefix);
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
  thisNetwork: s8.typeThisNetwork,
  private: s8.typePrivate,
  shared: s8.typeShared,
  loopback: s8.typeLoopback,
  linkLocal: s8.typeLinkLocal,
  protocol: s8.typeProtocol,
  documentation: s8.typeDocumentation,
  benchmarking: s8.typeBenchmarking,
  multicast: s8.typeMulticast,
  broadcast: s8.typeBroadcast,
  reserved: s8.typeReserved,
  public: s8.typePublic
};
function ipv4KindLabel(kind) {
  return KIND_LABELS[kind];
}

// ../../../eaglekit/src/engines/ip-address/ipv6.ts
var IPV6_BITS = 128n;
var IPV6_MAX = (1n << IPV6_BITS) - 1n;
var HEX_GROUP = /^[0-9a-fA-F]{1,4}$/;
var ZONE = /^[0-9A-Za-z._~-]{1,64}$/;
function readGroups(text2) {
  if (text2 === "") return [];
  const parts = text2.split(":");
  const groups = [];
  parts.forEach((part, index) => {
    if (part.includes(".") && index === parts.length - 1) {
      const v4 = parseIpv4(part);
      groups.push(Math.floor(v4 / 65536), v4 % 65536);
      return;
    }
    if (!HEX_GROUP.test(part)) throw new ToolError(s8.badGroup(part));
    groups.push(parseInt(part, 16));
  });
  return groups;
}
function parseIpv6(text2) {
  let rest = text2.trim();
  if (rest === "") throw new ToolError(s8.emptyIpv6);
  if (rest.startsWith("[") && rest.endsWith("]")) rest = rest.slice(1, -1);
  let zone = null;
  const percent = rest.indexOf("%");
  if (percent !== -1) {
    zone = rest.slice(percent + 1);
    rest = rest.slice(0, percent);
    if (!ZONE.test(zone)) throw new ToolError(s8.badZone(zone));
  }
  if (!rest.includes(":")) throw new ToolError(s8.notIpv6(text2.trim()));
  const halves = rest.split("::");
  if (halves.length > 2) throw new ToolError(s8.doubleColonTwice);
  let groups;
  if (halves.length === 2) {
    const [head = "", tail = ""] = halves;
    if (head.startsWith(":") || tail.endsWith(":")) throw new ToolError(s8.strayColon);
    if (head.endsWith(":") || tail.startsWith(":")) throw new ToolError(s8.notIpv6(text2.trim()));
    if (head.includes(".")) throw new ToolError(s8.notIpv6(text2.trim()));
    const left = readGroups(head);
    const right = readGroups(tail);
    if (left.length + right.length > 7) throw new ToolError(s8.tooManyGroups);
    groups = [...left, ...new Array(8 - left.length - right.length).fill(0), ...right];
  } else {
    if (rest.startsWith(":") || rest.endsWith(":")) throw new ToolError(s8.strayColon);
    groups = readGroups(rest);
    if (groups.length > 8) throw new ToolError(s8.tooManyGroups);
    if (groups.length < 8) throw new ToolError(s8.tooFewGroups);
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
  const text2 = groups.map((group2) => group2.toString(16));
  if (bestLength < 2) return text2.join(":");
  const head = text2.slice(0, bestStart).join(":");
  const tail = text2.slice(bestStart + bestLength).join(":");
  return `${head}::${tail}`;
}
function ipv6ReverseName(value) {
  const nibbles = value.toString(16).padStart(32, "0").split("").reverse();
  return `${nibbles.join(".")}.ip6.arpa`;
}

// ../../../eaglekit/src/tools/code/ip-address-converter/strings.ts
var s9 = defineStrings("code/ip-address-converter", {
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
  unknown: (text2) => `\u201C${text2}\u201D is not a form this tool recognises. Try 192.168.0.1, 3232235521, 0xC0A80001, 32 binary digits or ::ffff:192.168.0.1.`,
  integerTooLarge: (text2) => `${text2} is larger than 4,294,967,295, the highest IPv4 address as an integer.`,
  hexTooLong: "A hexadecimal IPv4 address has at most eight digits.",
  binaryLength: (digits) => `A binary IPv4 address has 32 digits, or four groups of eight. This has ${digits}.`,
  notMapped: (text2) => `${text2} is an IPv6 address but not an IPv4-mapped one. Only addresses in ::ffff:0:0/96 hold an IPv4 address.`
});

// ../../../eaglekit/src/tools/code/ip-address-converter/logic.ts
var MAX = 2 ** 32 - 1;
function readAnyIpv4(text2) {
  const trimmed = text2.trim();
  if (trimmed === "") throw new ToolError(s9.empty);
  if (trimmed.includes(":")) {
    const { value } = parseIpv6(trimmed);
    if (!isIpv4Mapped(value)) throw new ToolError(s9.notMapped(trimmed));
    return { value: Number(value & 0xffffffffn), form: "mapped" };
  }
  const compact = trimmed.replace(/[\s_]/g, "");
  const binary = /^0b/i.test(compact) ? compact.slice(2) : compact;
  const binaryDigits = binary.replace(/\./g, "");
  const looksBinary = /^0b/i.test(compact) || /^[01]{8}(\.[01]{8}){3}$/.test(binary) || /^[01]+$/.test(binary) && binary.length > 10;
  if (looksBinary) {
    if (!/^[01]+$/.test(binaryDigits)) throw new ToolError(s9.unknown(trimmed));
    if (binaryDigits.length !== 32) throw new ToolError(s9.binaryLength(binaryDigits.length));
    return { value: parseInt(binaryDigits, 2), form: "binary" };
  }
  if (trimmed.includes(".")) return { value: parseIpv4(trimmed), form: "dotted" };
  if (/^0x[0-9a-f]+$/i.test(compact)) {
    const digits = compact.slice(2);
    if (digits.length > 8) throw new ToolError(s9.hexTooLong);
    return { value: parseInt(digits, 16), form: "hex" };
  }
  if (/^\d+$/.test(compact)) {
    const value = Number(compact);
    if (value > MAX) throw new ToolError(s9.integerTooLarge(compact));
    return { value, form: "integer" };
  }
  throw new ToolError(s9.unknown(trimmed));
}
var FORM_NAMES = {
  dotted: s9.formDotted,
  integer: s9.formInteger,
  hex: s9.formHex,
  binary: s9.formBinary,
  mapped: s9.formMapped
};
function calculate3(inputs) {
  const { value, form } = readAnyIpv4(inputs.address);
  const dotted = formatIpv4(value);
  const mapped = ipv4ToMapped(value);
  const type = ipv4KindLabel(classifyIpv4(value).kind);
  return {
    summary: { tone: "ok", text: s9.summary(dotted, type) },
    sections: [
      {
        kind: "rows",
        title: s9.forms,
        rows: [
          { label: s9.dotted, value: dotted, mono: true, copy: true },
          { label: s9.integer, value: String(value), mono: true, copy: true },
          { label: s9.hex, value: formatIpv4Hex(value), mono: true, copy: true },
          { label: s9.binary, value: formatIpv4Binary(value), mono: true, copy: true },
          { label: s9.mapped, value: formatIpv6(mapped), mono: true, copy: true },
          {
            label: s9.mappedHex,
            value: formatIpv6(mapped, { mixed: false }),
            mono: true,
            copy: true
          },
          { label: s9.mappedFull, value: formatIpv6Expanded(mapped), mono: true, copy: true },
          { label: s9.reverse, value: ipv4ReverseName(value), mono: true, copy: true },
          { label: s9.addressType, value: type }
        ]
      },
      { kind: "note", tone: "info", text: s9.readAs(FORM_NAMES[form]) }
    ]
  };
}

// ../../../eaglekit/src/tools/code/ip-address-converter/options.ts
var fields5 = {
  address: field.text(s9.address, "192.168.0.1", {
    placeholder: s9.addressPlaceholder,
    help: s9.addressHelp,
    mono: true,
    maxLength: 64
  })
};

// ../../../eaglekit/src/tools/code/ip-range-to-cidr/strings.ts
var s10 = defineStrings("code/ip-range-to-cidr", {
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
  if (end < start) throw new ToolError(s10.reversed);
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
      text: blocks.length === 1 && only ? s10.summaryOne(only.cidr) : s10.summary(blocks.length, total)
    },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s10.blocks, value: formatNumber(blocks.length, 0) },
          { label: s10.addresses, value: formatNumber(total, 0) }
        ]
      },
      { kind: "code", title: s10.list, text: blocks.map((block) => block.cidr).join("\n") },
      {
        kind: "table",
        title: s10.blocksTitle,
        columns: [s10.cidr, s10.first, s10.last, s10.addresses],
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
var fields6 = {
  start: field.text(s10.start, "192.168.1.10", {
    placeholder: s10.startPlaceholder,
    mono: true,
    maxLength: 32
  }),
  end: field.text(s10.end, "192.168.1.99", {
    placeholder: s10.endPlaceholder,
    help: s10.endHelp,
    mono: true,
    maxLength: 32
  })
};

// ../../../eaglekit/src/tools/code/ipv6-calculator/strings.ts
var s11 = defineStrings("code/ipv6-calculator", {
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
  hostBits: (network2) => `The address has bits set after the prefix; the network it belongs to is ${network2}.`,
  badPrefix: (text2) => `\u201C${text2}\u201D is not a prefix length. Use a whole number from 0 to 128.`,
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
  unspecified: s11.typeUnspecified,
  loopback: s11.typeLoopback,
  mapped: s11.typeMapped,
  nat64: s11.typeNat64,
  discard: s11.typeDiscard,
  teredo: s11.typeTeredo,
  documentation: s11.typeDocumentation,
  "6to4": s11.type6to4,
  uniqueLocal: s11.typeUniqueLocal,
  linkLocal: s11.typeLinkLocal,
  multicast: s11.typeMulticast,
  global: s11.typeGlobal,
  reserved: s11.typeReserved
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
  const network2 = value & prefixMask2(prefix);
  const size = 1n << IPV6_BITS - BigInt(prefix);
  return { network: network2, last: network2 + size - 1n, size };
}
function readPrefix(text2) {
  if (!/^\d{1,3}$/.test(text2) || Number(text2) > 128) throw new ToolError(s11.badPrefix(text2));
  return Number(text2);
}
var group = (value) => value.toLocaleString("en-US");
function calculate5(inputs) {
  const [addressText = "", prefixText, ...extra] = inputs.address.split("/");
  if (extra.length > 0) throw new ToolError(s11.badPrefix(extra.join("/")));
  const { value, zone } = parseIpv6(addressText);
  const prefix = prefixText === void 0 ? null : readPrefix(prefixText.trim());
  const compressed = formatIpv6(value);
  const type = LABELS[classifyIpv6(value)];
  const addressRows = [
    { label: s11.compressed, value: compressed, mono: true, copy: true },
    { label: s11.expanded, value: formatIpv6Expanded(value), mono: true, copy: true },
    ...zone ? [{ label: s11.zone, value: zone, mono: true }] : [],
    { label: s11.addressType, value: type },
    { label: s11.reverse, value: ipv6ReverseName(value), mono: true, copy: true },
    { label: s11.integer, value: value.toString(), mono: true, copy: true }
  ];
  const sections = [{ kind: "rows", title: s11.addressTitle, rows: addressRows }];
  if (prefix === null) {
    sections.push({ kind: "note", tone: "info", text: s11.noPrefix });
  } else {
    const range = ipv6Range(value, prefix);
    const network2 = `${formatIpv6(range.network, { mixed: false })}/${prefix}`;
    const prefixRows = [
      { label: s11.prefixLength, value: `/${prefix}`, mono: true },
      { label: s11.network, value: network2, mono: true, copy: true },
      {
        label: s11.first,
        value: formatIpv6(range.network, { mixed: false }),
        mono: true,
        copy: true
      },
      { label: s11.last, value: formatIpv6(range.last, { mixed: false }), mono: true, copy: true },
      { label: s11.addresses, value: s11.power(128 - prefix, group(range.size)), mono: true }
    ];
    if (prefix <= 64) {
      const subnets = 1n << BigInt(64 - prefix);
      prefixRows.push({
        label: s11.subnets64,
        value: s11.power(64 - prefix, group(subnets)),
        mono: true
      });
    }
    sections.push({ kind: "rows", title: s11.prefixTitle, rows: prefixRows });
    if (range.network !== value && prefix < 128) {
      sections.push({ kind: "note", tone: "info", text: s11.hostBits(network2) });
    }
  }
  return { summary: { tone: "ok", text: s11.summary(compressed, type) }, sections };
}

// ../../../eaglekit/src/tools/code/ipv6-calculator/options.ts
var fields7 = {
  address: field.text(s11.address, "2001:db8:85a3::8a2e:370:7334/64", {
    placeholder: s11.addressPlaceholder,
    help: s11.addressHelp,
    mono: true,
    maxLength: 128
  })
};

// ../../../eaglekit/src/tools/code/semver-calculator/strings.ts
var s12 = defineStrings("code/semver-calculator", {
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
  notAVersion: (text2) => `\u201C${text2}\u201D is not a valid semantic version.`,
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
var DIGITS3 = /^\d+$/;
function numberPart(text2, part, original) {
  if (!DIGITS3.test(text2)) throw invalidVersion(original);
  if (text2.length > 1 && text2.startsWith("0")) throw new ToolError(s12.leadingZero(part));
  const value = Number(text2);
  if (!Number.isSafeInteger(value)) throw new ToolError(s12.tooLarge(part));
  return value;
}
function invalidVersion(text2) {
  return new ToolError(s12.notAVersion(text2), { detail: s12.expectedShape });
}
function identifiers(text2, part) {
  const list2 = text2.split(".");
  for (const id of list2) {
    if (id === "") throw new ToolError(s12.emptyIdentifier(part));
    if (!ALNUM.test(id)) throw new ToolError(s12.badIdentifierChar(part, id));
  }
  return list2;
}
function prereleaseIdentifiers(text2) {
  return identifiers(text2, s12.partPrerelease).map((id) => {
    if (!DIGITS3.test(id)) return id;
    if (!NUMERIC.test(id)) throw new ToolError(s12.prereleaseLeadingZero(id));
    const value = Number(id);
    return Number.isSafeInteger(value) ? value : id;
  });
}
function stripPrefix(text2) {
  const trimmed = text2.trim();
  const match = /^(?:=\s*)?v?/i.exec(trimmed);
  const prefix = match ? match[0] : "";
  return { text: trimmed.slice(prefix.length), stripped: prefix.length > 0 };
}
function parseVersion(input) {
  const raw = input.trim();
  if (raw === "") throw new ToolError(s12.enterAVersion);
  if (raw.length > MAX_VERSION_LENGTH) throw new ToolError(s12.tooLong(MAX_VERSION_LENGTH));
  const { text: text2 } = stripPrefix(raw);
  const plus = text2.indexOf("+");
  const beforeBuild = plus === -1 ? text2 : text2.slice(0, plus);
  const buildText = plus === -1 ? null : text2.slice(plus + 1);
  const dash = beforeBuild.indexOf("-");
  const core = dash === -1 ? beforeBuild : beforeBuild.slice(0, dash);
  const preText = dash === -1 ? null : beforeBuild.slice(dash + 1);
  const parts = core.split(".");
  if (parts.length !== 3) throw invalidVersion(raw);
  const [majorText = "", minorText = "", patchText = ""] = parts;
  const major = numberPart(majorText, s12.partMajor, raw);
  const minor = numberPart(minorText, s12.partMinor, raw);
  const patch = numberPart(patchText, s12.partPatch, raw);
  const prerelease = preText === null ? [] : prereleaseIdentifiers(preText);
  const build2 = buildText === null ? [] : identifiers(buildText, s12.partBuild);
  return { major, minor, patch, prerelease, build: build2 };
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
  return typeof id === "number" || DIGITS3.test(id);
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
  const ok = parts.every((p) => ALNUM.test(p) && (!DIGITS3.test(p) || NUMERIC.test(p)));
  if (!ok) throw new ToolError(s12.badPreid(id));
  return id;
}
function bumpNumber(value, part) {
  const next2 = value + 1;
  if (!Number.isSafeInteger(next2)) throw new ToolError(s12.tooLarge(part));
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
    if (i >= 0) next2[i] = bumpNumber(next2[i], s12.partPrerelease);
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
      return { ...base, major: bumpNumber(major, s12.partMajor), minor: 0, patch: 0 };
    case "minor":
      if (hasPre && patch === 0) return base;
      return { ...base, minor: bumpNumber(minor, s12.partMinor), patch: 0 };
    case "patch":
      if (hasPre) return base;
      return { ...base, patch: bumpNumber(patch, s12.partPatch) };
    case "premajor":
      return {
        ...base,
        major: bumpNumber(major, s12.partMajor),
        minor: 0,
        patch: 0,
        prerelease: pre([])
      };
    case "preminor":
      return { ...base, minor: bumpNumber(minor, s12.partMinor), patch: 0, prerelease: pre([]) };
    case "prepatch":
      return { ...base, patch: bumpNumber(patch, s12.partPatch), prerelease: pre([]) };
    case "prerelease":
      if (!hasPre) return { ...base, patch: bumpNumber(patch, s12.partPatch), prerelease: pre([]) };
      return { ...base, prerelease: pre(prerelease) };
  }
}
var ANY = { operator: "any" };
var X = /^[xX*]$/;
function partialPart(text2, part, original) {
  if (text2 === void 0 || X.test(text2)) return null;
  if (!DIGITS3.test(text2)) throw rangeError(original);
  return numberPart(text2, part, original);
}
function rangeError(part) {
  return new ToolError(s12.notARange(part), { detail: s12.rangeShape });
}
function parsePartial(input) {
  const { text: text2 } = stripPrefix(input);
  if (text2 === "") throw rangeError(input);
  const plus = text2.indexOf("+");
  const noBuild = plus === -1 ? text2 : text2.slice(0, plus);
  if (plus !== -1) identifiers(text2.slice(plus + 1), s12.partBuild);
  const dash = noBuild.indexOf("-");
  const core = dash === -1 ? noBuild : noBuild.slice(0, dash);
  const preText = dash === -1 ? null : noBuild.slice(dash + 1);
  const parts = core.split(".");
  if (parts.length > 3) throw rangeError(input);
  const major = partialPart(parts[0], s12.partMajor, input);
  const minor = major === null ? null : partialPart(parts[1], s12.partMinor, input);
  const patch = minor === null ? null : partialPart(parts[2], s12.partPatch, input);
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
    return [cmp(">=", v(p.major, 0, 0)), cmp("<", v(next(p.major, s12.partMajor), 0, 0, ZERO_PRE))];
  if (p.patch === null)
    return [
      cmp(">=", v(p.major, p.minor, 0)),
      cmp("<", v(p.major, next(p.minor, s12.partMinor), 0, ZERO_PRE))
    ];
  return [cmp("=", v(p.major, p.minor, p.patch, p.prerelease))];
}
function full(p) {
  return v(p.major ?? 0, p.minor ?? 0, p.patch ?? 0, p.prerelease);
}
function tilde(p) {
  if (p.major === null) return [ANY];
  if (p.minor === null) return xRange(p);
  return [cmp(">=", full(p)), cmp("<", v(p.major, next(p.minor, s12.partMinor), 0, ZERO_PRE))];
}
function caret(p) {
  if (p.major === null) return [ANY];
  if (p.minor === null) return xRange(p);
  const low = cmp(">=", full(p));
  if (p.major !== 0) return [low, cmp("<", v(next(p.major, s12.partMajor), 0, 0, ZERO_PRE))];
  if (p.patch === null || p.minor !== 0)
    return [low, cmp("<", v(0, next(p.minor, s12.partMinor), 0, ZERO_PRE))];
  return [low, cmp("<", v(0, 0, next(p.patch, s12.partPatch), ZERO_PRE))];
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
          minor === null ? v(next(major, s12.partMajor), 0, 0) : v(major, next(minor, s12.partMinor), 0)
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
          minor === null ? v(next(major, s12.partMajor), 0, 0, ZERO_PRE) : v(major, next(minor, s12.partMinor), 0, ZERO_PRE)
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
  else if (to.minor === null) high = [cmp("<", v(next(to.major, s12.partMajor), 0, 0, ZERO_PRE))];
  else if (to.patch === null)
    high = [cmp("<", v(to.major, next(to.minor, s12.partMinor), 0, ZERO_PRE))];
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
function tokens2(text2) {
  const words2 = text2.split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < words2.length; i++) {
    const word = words2[i];
    if (/^(<=|>=|<|>|=|~>|~|\^)$/.test(word)) {
      const following = words2[i + 1];
      if (following === void 0) throw rangeError(word);
      out.push(word + following);
      i++;
    } else out.push(word);
  }
  return out;
}
function parseRange(input) {
  const text2 = input.trim();
  if (text2 === "") throw new ToolError(s12.enterARange);
  if (text2.length > MAX_RANGE_LENGTH) throw new ToolError(s12.rangeTooLong(MAX_RANGE_LENGTH));
  return text2.split("||").map((alternative) => {
    const part = alternative.trim();
    if (part === "") return [ANY];
    const hyphenMatch = /^(\S+)\s+-\s+(\S+)$/.exec(part);
    if (hyphenMatch) return hyphen(hyphenMatch[1], hyphenMatch[2]);
    const comparators = tokens2(part).flatMap(simple);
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
  major: s12.major,
  minor: s12.minor,
  patch: s12.patch,
  premajor: s12.premajor,
  preminor: s12.preminor,
  prepatch: s12.prepatch,
  prerelease: s12.prerelease
};
function releaseLabel(type) {
  return type === null ? s12.none : RELEASE_LABELS[type];
}
function compareReadout(firstText, secondText) {
  const a = parseVersion(firstText);
  const b = parseVersion(secondText);
  const order = compare2(a, b);
  const af = formatFull(a);
  const bf = formatFull(b);
  const summary = order < 0 ? s12.isLower(af, bf) : order > 0 ? s12.isHigher(af, bf) : s12.isEqual(af, bf);
  const [low, high] = order <= 0 ? [af, bf] : [bf, af];
  const sections = [
    {
      kind: "stats",
      stats: [
        { label: s12.order, value: order < 0 ? "<" : order > 0 ? ">" : "=" },
        { label: s12.changeType, value: releaseLabel(changeType(a, b)), hint: s12.changeTypeHint }
      ]
    },
    {
      kind: "rows",
      title: s12.sorted,
      rows: [
        { label: s12.lower, value: low, mono: true, copy: true },
        { label: s12.higher, value: high, mono: true, copy: true }
      ]
    }
  ];
  if (order === 0 && af !== bf) sections.push({ kind: "note", tone: "info", text: s12.buildIgnored });
  return { summary: { tone: "info", text: summary }, sections };
}
function bumpReadout(versionText, type, preid) {
  const version = parseVersion(versionText);
  const result = formatVersion(increment(version, type, preid));
  const from = formatFull(version);
  const sections = [
    { kind: "stats", stats: [{ label: s12.next, value: result }] },
    {
      kind: "table",
      title: s12.everyBump,
      columns: [s12.releaseTypeColumn, s12.resultColumn],
      rows: RELEASE_TYPES.map((t) => [
        RELEASE_LABELS[t],
        formatVersion(increment(version, t, preid))
      ])
    }
  ];
  if (version.build.length) sections.push({ kind: "note", tone: "info", text: s12.buildDropped });
  return {
    summary: { tone: "ok", text: s12.bumpedTo(from, result, RELEASE_LABELS[type]) },
    sections
  };
}
function rangeReadout(rangeText, versionsText) {
  const range = parseRange(rangeText);
  const lines = versionsText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > MAX_TEST_VERSIONS) throw new ToolError(s12.tooManyVersions(MAX_TEST_VERSIONS));
  const means = formatRange(range).map((alt) => alt === "*" ? s12.anyVersion : alt).join("\n");
  const sections = [];
  const rows = [];
  const matched = [];
  for (const line of lines) {
    let version;
    try {
      version = parseVersion(line);
    } catch (error) {
      if (!(error instanceof ToolError)) throw error;
      rows.push([line, s12.invalid(error.message)]);
      continue;
    }
    const ok = satisfies(version, range);
    if (ok) matched.push(version);
    rows.push([line, ok ? s12.yes : s12.no]);
  }
  matched.sort(compare2);
  const lowest = matched[0];
  const highest = matched[matched.length - 1];
  if (lines.length) {
    sections.push({
      kind: "stats",
      stats: [
        { label: s12.highestMatch, value: highest ? formatFull(highest) : s12.noMatch },
        { label: s12.lowestMatch, value: lowest ? formatFull(lowest) : s12.noMatch }
      ]
    });
  }
  sections.push({ kind: "code", title: s12.normalised, text: means, wrap: true });
  if (lines.length) {
    sections.push({
      kind: "table",
      columns: [s12.versionColumn, s12.satisfiesColumn],
      rows
    });
  } else {
    sections.push({ kind: "note", tone: "info", text: s12.enterVersionsToTest });
  }
  if (lines.some((line) => line.includes("-"))) {
    sections.push({ kind: "note", tone: "info", text: s12.prereleaseRule });
  }
  if (!lines.length) return { sections };
  return {
    summary: {
      tone: matched.length ? "ok" : "warn",
      text: s12.matchesSome(matched.length, lines.length)
    },
    sections
  };
}
function parseReadout(text2) {
  const version = parseVersion(text2);
  const { stripped } = stripPrefix(text2);
  const pre = version.prerelease;
  const rows = [
    { label: s12.normalisedVersion, value: formatFull(version), mono: true, copy: true },
    { label: s12.major, value: String(version.major), mono: true },
    { label: s12.minor, value: String(version.minor), mono: true },
    { label: s12.patch, value: String(version.patch), mono: true },
    { label: s12.prereleaseIds, value: pre.length ? pre.join(".") : s12.emptyPart, mono: true },
    {
      label: s12.buildMetadata,
      value: version.build.length ? version.build.join(".") : s12.emptyPart,
      mono: true
    },
    {
      label: s12.stability,
      value: pre.length ? s12.isPrerelease : version.major === 0 ? s12.initialDevelopment : s12.stable,
      tone: pre.length || version.major === 0 ? "warn" : "ok"
    }
  ];
  const sections = [{ kind: "rows", rows }];
  const ids = [
    ...pre.map((id) => [
      String(id),
      s12.prereleaseIds,
      typeof id === "number" || /^\d+$/.test(id) ? s12.numeric : s12.alphanumeric
    ]),
    ...version.build.map((id) => [
      id,
      s12.buildMetadata,
      /^\d+$/.test(id) ? s12.numeric : s12.alphanumeric
    ])
  ];
  if (ids.length) {
    sections.push({
      kind: "table",
      title: s12.identifiers,
      columns: [s12.identifierColumn, s12.partColumn, s12.kindColumn],
      rows: ids
    });
  }
  if (stripped) sections.push({ kind: "note", tone: "info", text: s12.prefixRemoved });
  return {
    summary: { tone: "ok", text: s12.validVersion(formatFull(version)) },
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
var fields8 = {
  mode: field.segmented(
    s12.task,
    { compare: s12.compare, bump: s12.bump, range: s12.range, parse: s12.parse },
    "compare"
  ),
  first: field.text(s12.firstVersion, "2.4.0-beta.3", { ...VERSION, ...when("compare") }),
  second: field.text(s12.secondVersion, "2.4.0", { ...VERSION, ...when("compare") }),
  bumpVersion: field.text(s12.version, "1.9.4", { ...VERSION, ...when("bump") }),
  release: field.select(
    s12.releaseType,
    {
      major: s12.major,
      minor: s12.minor,
      patch: s12.patch,
      premajor: s12.premajor,
      preminor: s12.preminor,
      prepatch: s12.prepatch,
      prerelease: s12.prerelease
    },
    "minor",
    when("bump")
  ),
  preid: field.text(s12.preid, "", {
    mono: true,
    maxLength: 64,
    placeholder: s12.preidPlaceholder,
    help: s12.preidHelp,
    ...when("bump")
  }),
  range: field.text(s12.rangeLabel, "^2.3.0 || >=3.1 <3.4", {
    mono: true,
    maxLength: 2048,
    help: s12.rangeHelp,
    ...when("range")
  }),
  versions: field.text(s12.versionsToTest, "2.2.9\n2.3.0\n2.9.1\n3.0.0\n3.2.0-rc.1\n3.3.5\n3.4.0", {
    mono: true,
    multiline: true,
    maxLength: 5e4,
    help: s12.versionsHelp,
    ...when("range")
  }),
  parseVersion: field.text(s12.version, "v3.0.0-rc.2+build.20261204", {
    ...VERSION,
    ...when("parse")
  })
};

// ../../../eaglekit/src/tools/code/subnet-calculator/strings.ts
var s13 = defineStrings("code/subnet-calculator", {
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
  if (prefix === 32) notes.push({ kind: "note", tone: "info", text: s13.singleHost });
  if (prefix === 31) notes.push({ kind: "note", tone: "info", text: s13.pointToPoint });
  if (prefix < 31 && address === block.network) {
    notes.push({ kind: "note", tone: "warn", text: s13.isNetwork });
  }
  if (prefix < 31 && address === block.broadcast) {
    notes.push({ kind: "note", tone: "warn", text: s13.isBroadcast });
  }
  if (type.block) {
    notes.push({
      kind: "note",
      tone: "info",
      text: s13.specialBlock(ipv4KindLabel(type.kind), type.block)
    });
  }
  return {
    summary: { tone: "ok", text: s13.summary(cidr, s13.hosts(block.usable)) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s13.usableHosts, value: formatNumber(block.usable, 0) },
          { label: s13.totalAddresses, value: formatNumber(block.size, 0) },
          { label: s13.prefixLength, value: `/${prefix}` }
        ]
      },
      {
        kind: "rows",
        title: s13.details,
        rows: [
          { label: s13.addressRow, value: formatIpv4(address), mono: true },
          { label: s13.networkAddress, value: cidr, mono: true, copy: true },
          { label: s13.broadcastAddress, value: formatIpv4(block.broadcast), mono: true, copy: true },
          { label: s13.netmask, value: formatIpv4(block.mask), mono: true, copy: true },
          { label: s13.wildcard, value: formatIpv4(block.wildcard), mono: true, copy: true },
          { label: s13.firstHost, value: formatIpv4(block.firstHost), mono: true, copy: true },
          { label: s13.lastHost, value: formatIpv4(block.lastHost), mono: true, copy: true },
          { label: s13.addressType, value: ipv4KindLabel(type.kind) },
          {
            label: s13.previousNetwork,
            value: previous >= 0 ? `${formatIpv4(previous)}/${prefix}` : s13.none,
            mono: previous >= 0
          },
          {
            label: s13.nextNetwork,
            value: next2 < IPV4_SPACE ? `${formatIpv4(next2)}/${prefix}` : s13.none,
            mono: next2 < IPV4_SPACE
          }
        ]
      },
      ...notes,
      {
        kind: "rows",
        title: s13.binary,
        rows: [
          { label: s13.addressRow, value: formatIpv4Binary(address), mono: true },
          { label: s13.netmask, value: formatIpv4Binary(block.mask), mono: true },
          { label: s13.networkAddress, value: formatIpv4Binary(block.network), mono: true }
        ]
      }
    ]
  };
}

// ../../../eaglekit/src/tools/code/subnet-calculator/options.ts
var fields9 = {
  address: field.text(s13.address, "192.168.10.37/24", {
    placeholder: s13.addressPlaceholder,
    help: s13.addressHelp,
    mono: true,
    maxLength: 64
  })
};

// ../../../eaglekit/src/tools/code/subnet-splitter/strings.ts
var s14 = defineStrings("code/subnet-splitter", {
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
  summary: (count, network2, prefix) => `${pluralize(count, "subnet")} of /${prefix} in ${network2}`,
  countTooSmall: "Ask for at least one subnet.",
  countNotWhole: "The number of subnets must be a whole number.",
  countTooLarge: (count, network2, most) => `${network2} cannot hold ${count} subnets: it has room for at most ${most}, one per address.`,
  prefixNotWhole: "The new prefix length must be a whole number from 0 to 32.",
  prefixTooShort: (prefix, network2) => `A /${prefix} is larger than ${network2}. Choose a longer prefix to split it.`,
  hostBitsSet: (typed, network2) => `${typed} has host bits set, so the split starts from its network, ${network2}.`,
  unusedSpace: (count, first) => count === 1 ? `Equal subnets come in powers of two. One more of the same size is left unallocated, at ${first}.` : `Equal subnets come in powers of two. ${pluralize(count, "more subnet")} of the same size are left unallocated, starting at ${first}.`,
  truncated: (shown2, total) => `Showing the first ${shown2} of ${total} subnets. The rest continue in the same steps.`
});

// ../../../eaglekit/src/tools/code/subnet-splitter/logic.ts
var LIST_LIMIT = 1024;
function chooseNewPrefix(inputs, prefix, network2) {
  if (inputs.by === "prefix") {
    const next2 = inputs.newPrefix;
    if (!Number.isInteger(next2) || next2 < 0 || next2 > 32) throw new ToolError(s14.prefixNotWhole);
    if (next2 < prefix) throw new ToolError(s14.prefixTooShort(next2, network2));
    return next2;
  }
  const count = inputs.count;
  if (!Number.isFinite(count)) throw new ToolError(s14.countNotWhole);
  if (count < 1) throw new ToolError(s14.countTooSmall);
  if (!Number.isInteger(count)) throw new ToolError(s14.countNotWhole);
  const most = blockSize(prefix);
  if (count > most) {
    throw new ToolError(s14.countTooLarge(formatNumber(count, 0), network2, formatNumber(most, 0)));
  }
  let bits = 0;
  while (2 ** bits < count) bits += 1;
  return prefix + bits;
}
function splitNetwork(inputs) {
  const { address, prefix } = parseIpv4Cidr(inputs.network);
  const base = networkOf(address, prefix);
  const network2 = `${formatIpv4(base)}/${prefix}`;
  const newPrefix = chooseNewPrefix(inputs, prefix, network2);
  const { available, networks } = splitIpv4(base, prefix, newPrefix, LIST_LIMIT);
  const count = inputs.by === "count" ? inputs.count : available;
  const unused = available - count;
  return {
    network: network2,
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
      text: s14.hostBitsSet(formatIpv4(address), split.network)
    });
  }
  if (split.unused > 0 && split.firstUnused) {
    notes.push({
      kind: "note",
      tone: "info",
      text: s14.unusedSpace(split.unused, split.firstUnused)
    });
  }
  if (split.subnets.length < split.count) {
    notes.push({
      kind: "note",
      tone: "warn",
      text: s14.truncated(formatNumber(split.subnets.length, 0), formatNumber(split.count, 0))
    });
  }
  return {
    summary: { tone: "ok", text: s14.summary(split.count, split.network, split.newPrefix) },
    sections: [
      {
        kind: "stats",
        stats: [
          { label: s14.subnets, value: formatNumber(split.count, 0) },
          { label: s14.eachPrefix, value: `/${split.newPrefix}` },
          { label: s14.addressesEach, value: formatNumber(sample.size, 0) },
          { label: s14.hostsEach, value: formatNumber(sample.usable, 0) }
        ]
      },
      ...notes,
      {
        kind: "table",
        title: s14.tableTitle,
        columns: [s14.number, s14.subnet, s14.hostRange, s14.broadcast],
        rows: split.subnets.map((subnet, index) => [
          String(index + 1),
          subnet.cidr,
          s14.range(subnet.first, subnet.last),
          subnet.broadcast || s14.none
        ]),
        numeric: [0]
      },
      {
        kind: "code",
        title: s14.listTitle,
        text: split.subnets.map((subnet) => subnet.cidr).join("\n")
      }
    ]
  };
}

// ../../../eaglekit/src/tools/code/subnet-splitter/options.ts
var fields10 = {
  network: field.text(s14.network, "10.20.0.0/16", {
    placeholder: s14.networkPlaceholder,
    help: s14.networkHelp,
    mono: true,
    maxLength: 64
  }),
  by: field.segmented(s14.splitBy, { count: s14.byCount, prefix: s14.byPrefix }, "count"),
  count: field.number(s14.count, 4, {
    min: 1,
    max: 2 ** 32,
    step: 1,
    help: s14.countHelp,
    when: (values) => values.by === "count"
  }),
  newPrefix: field.number(s14.newPrefix, 24, {
    min: 0,
    max: 32,
    step: 1,
    help: s14.newPrefixHelp,
    when: (values) => values.by === "prefix"
  })
};

// ../../../eaglekit/src/tools/code/url-encoder/strings.ts
var s15 = defineStrings("code/url-encoder", {
  direction: "Direction",
  encode: "Encode",
  decode: "Decode",
  scope: "Encode as",
  component: "Component",
  uri: "Full URI",
  form: "Form (+ for spaces)",
  scopeHelp: "A component escapes every reserved character; a full URI keeps : / ? # & = and the like.",
  plusAsSpace: "Read + as a space",
  plusAsSpaceHelp: "For query strings and form data, where + stands for a space.",
  inputLabel: "Input",
  inputPlaceholder: "Text to encode, or percent-encoded text to decode",
  resultLabel: "Result",
  encodeSample: "Caf\xE9 & cr\xE8me br\xFBl\xE9e? 50% off / today only \u2713",
  decodeSample: "q=caf%C3%A9+%26+cr%C3%A8me&tag=%F0%9F%8D%B0&path=%2Fmenu%2Fdesserts",
  componentDiff: (characters) => `Encoded as a component, so ${characters} are escaped as well. Choose Full URI to keep them, as encodeURI does.`,
  uriDiff: (characters) => `Encoded as a full URI, so ${characters} stay as they are. Choose Component to escape them inside a query value or path segment.`,
  loneSurrogate: (position) => `The text has half of an emoji or other paired character at position ${position}, which cannot be encoded.`,
  loneSurrogateDetail: "Copy the text again from its source; the pair was probably split.",
  malformed: (count, first, position) => count === 1 ? `${first} at character ${position} is not a valid encoded sequence, so it was left as it was.` : `${count} sequences are not valid encodings and were left as they were. The first is ${first} at character ${position}.`
});

// ../../../eaglekit/src/tools/code/url-encoder/logic.ts
var RESERVED = ";,/?:@&=+$#";
function characterPosition(text2, index) {
  return [...text2.slice(0, index)].length + 1;
}
function checkWellFormed(text2) {
  for (let index = 0; index < text2.length; index++) {
    const unit = text2.charCodeAt(index);
    if (unit < 55296 || unit > 57343) continue;
    const next2 = text2.charCodeAt(index + 1);
    if (unit <= 56319 && next2 >= 56320 && next2 <= 57343) {
      index++;
      continue;
    }
    throw new ToolError(s15.loneSurrogate(characterPosition(text2, index)), {
      detail: s15.loneSurrogateDetail
    });
  }
}
function encodeForm(text2) {
  return encodeURIComponent(text2).replace(/[!'()~]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`).replace(/%20/g, "+");
}
function encode(text2, scope) {
  checkWellFormed(text2);
  if (scope === "uri") return encodeURI(text2);
  if (scope === "form") return encodeForm(text2);
  return encodeURIComponent(text2);
}
function hexByte(text2, index) {
  if (text2[index] !== "%") return null;
  const hex = text2.slice(index + 1, index + 3);
  return /^[0-9A-Fa-f]{2}$/.test(hex) ? Number.parseInt(hex, 16) : null;
}
function sequenceLength(bytes, at) {
  const lead = bytes[at] ?? 0;
  const inRange = (offset, low = 128, high = 191) => {
    const byte = bytes[at + offset];
    return byte !== void 0 && byte >= low && byte <= high;
  };
  if (lead < 128) return 1;
  if (lead >= 194 && lead <= 223) return inRange(1) ? 2 : 0;
  if (lead >= 224 && lead <= 239) {
    const low = lead === 224 ? 160 : 128;
    const high = lead === 237 ? 159 : 191;
    return inRange(1, low, high) && inRange(2) ? 3 : 0;
  }
  if (lead >= 240 && lead <= 244) {
    const low = lead === 240 ? 144 : 128;
    const high = lead === 244 ? 143 : 191;
    return inRange(1, low, high) && inRange(2) && inRange(3) ? 4 : 0;
  }
  return 0;
}
var DECODER = new TextDecoder("utf-8");
function decode(text2, plusAsSpace) {
  let out = "";
  const malformed = [];
  let index = 0;
  while (index < text2.length) {
    const char = text2[index] ?? "";
    if (char === "+" && plusAsSpace) {
      out += " ";
      index++;
      continue;
    }
    if (char !== "%") {
      out += char;
      index++;
      continue;
    }
    const bytes = [];
    const starts = [];
    for (let byte = hexByte(text2, index); byte !== null; byte = hexByte(text2, index)) {
      bytes.push(byte);
      starts.push(index);
      index += 3;
    }
    if (bytes.length === 0) {
      malformed.push({ index, sequence: text2.slice(index, index + 3) });
      out += "%";
      index++;
      continue;
    }
    let at = 0;
    while (at < bytes.length) {
      const length = sequenceLength(bytes, at);
      const start = starts[at] ?? 0;
      if (length === 0) {
        malformed.push({ index: start, sequence: text2.slice(start, start + 3) });
        out += text2.slice(start, start + 3);
        at++;
      } else {
        out += DECODER.decode(new Uint8Array(bytes.slice(at, at + length)));
        at += length;
      }
    }
  }
  return { text: out, malformed };
}
function listCharacters(characters) {
  return characters.join(" ");
}
function convert3(input, options) {
  if (options.mode === "decode") {
    const { text: text2, malformed } = decode(input, options.plusAsSpace);
    const first = malformed[0];
    if (!first) return { output: text2 };
    return {
      output: text2,
      note: s15.malformed(malformed.length, first.sequence, characterPosition(input, first.index))
    };
  }
  const output = encode(input, options.scope);
  const present2 = [...RESERVED].filter((char) => input.includes(char));
  if (present2.length === 0 || options.scope === "form") return { output };
  return {
    output,
    note: options.scope === "component" ? s15.componentDiff(listCharacters(present2)) : s15.uriDiff(listCharacters(present2))
  };
}

// ../../../eaglekit/src/tools/code/url-encoder/options.ts
var fields11 = {
  mode: field.segmented(s15.direction, { encode: s15.encode, decode: s15.decode }, "encode"),
  scope: field.segmented(
    s15.scope,
    { component: s15.component, uri: s15.uri, form: s15.form },
    "component",
    {
      help: s15.scopeHelp,
      when: (values) => values.mode === "encode"
    }
  ),
  plusAsSpace: field.toggle(s15.plusAsSpace, false, {
    help: s15.plusAsSpaceHelp,
    when: (values) => values.mode === "decode"
  })
};

// ../../.jellykit-build/entry-code.mjs
var REG = {};
REG["base58-base85-codec"] = { contract: "convert", io: "text", call: (args) => convert(args.text, args), fields };
REG["css-specificity-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate(args), fields: fields2 };
REG["docker-run-to-compose"] = { contract: "convert", io: "text", call: (args) => convert2(args.text, args), fields: fields3 };
REG["fetch-code-generator"] = { contract: "calculate", io: "options", call: (args) => calculate2(args), fields: fields4 };
REG["ip-address-converter"] = { contract: "calculate", io: "options", call: (args) => calculate3(args), fields: fields5 };
REG["ip-range-to-cidr"] = { contract: "calculate", io: "options", call: (args) => calculate4(args), fields: fields6 };
REG["ipv6-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate5(args), fields: fields7 };
REG["semver-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate6(args), fields: fields8 };
REG["subnet-calculator"] = { contract: "calculate", io: "options", call: (args) => calculate7(args), fields: fields9 };
REG["subnet-splitter"] = { contract: "calculate", io: "options", call: (args) => calculate8(args), fields: fields10 };
REG["url-encoder"] = { contract: "convert", io: "text", call: (args) => convert3(args.text, args), fields: fields11 };
var TOOLS = REG;
export {
  TOOLS
};
