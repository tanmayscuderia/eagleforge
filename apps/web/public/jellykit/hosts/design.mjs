var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn5, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn5 && (res = (0, fn5[__getOwnPropNames(fn5)[0]])(fn5 = 0)), res;
  } catch (e4) {
    throw err = [e4], e4;
  }
};

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseNumber.js
var parseNumber, parseNumber_default;
var init_parseNumber = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseNumber.js"() {
    parseNumber = (color, len) => {
      if (typeof color !== "number") return;
      if (len === 3) {
        return {
          mode: "rgb",
          r: (color >> 8 & 15 | color >> 4 & 240) / 255,
          g: (color >> 4 & 15 | color & 240) / 255,
          b: (color & 15 | color << 4 & 240) / 255
        };
      }
      if (len === 4) {
        return {
          mode: "rgb",
          r: (color >> 12 & 15 | color >> 8 & 240) / 255,
          g: (color >> 8 & 15 | color >> 4 & 240) / 255,
          b: (color >> 4 & 15 | color & 240) / 255,
          alpha: (color & 15 | color << 4 & 240) / 255
        };
      }
      if (len === 6) {
        return {
          mode: "rgb",
          r: (color >> 16 & 255) / 255,
          g: (color >> 8 & 255) / 255,
          b: (color & 255) / 255
        };
      }
      if (len === 8) {
        return {
          mode: "rgb",
          r: (color >> 24 & 255) / 255,
          g: (color >> 16 & 255) / 255,
          b: (color >> 8 & 255) / 255,
          alpha: (color & 255) / 255
        };
      }
    };
    parseNumber_default = parseNumber;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/colors/named.js
var named, named_default;
var init_named = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/colors/named.js"() {
    named = {
      aliceblue: 15792383,
      antiquewhite: 16444375,
      aqua: 65535,
      aquamarine: 8388564,
      azure: 15794175,
      beige: 16119260,
      bisque: 16770244,
      black: 0,
      blanchedalmond: 16772045,
      blue: 255,
      blueviolet: 9055202,
      brown: 10824234,
      burlywood: 14596231,
      cadetblue: 6266528,
      chartreuse: 8388352,
      chocolate: 13789470,
      coral: 16744272,
      cornflowerblue: 6591981,
      cornsilk: 16775388,
      crimson: 14423100,
      cyan: 65535,
      darkblue: 139,
      darkcyan: 35723,
      darkgoldenrod: 12092939,
      darkgray: 11119017,
      darkgreen: 25600,
      darkgrey: 11119017,
      darkkhaki: 12433259,
      darkmagenta: 9109643,
      darkolivegreen: 5597999,
      darkorange: 16747520,
      darkorchid: 10040012,
      darkred: 9109504,
      darksalmon: 15308410,
      darkseagreen: 9419919,
      darkslateblue: 4734347,
      darkslategray: 3100495,
      darkslategrey: 3100495,
      darkturquoise: 52945,
      darkviolet: 9699539,
      deeppink: 16716947,
      deepskyblue: 49151,
      dimgray: 6908265,
      dimgrey: 6908265,
      dodgerblue: 2003199,
      firebrick: 11674146,
      floralwhite: 16775920,
      forestgreen: 2263842,
      fuchsia: 16711935,
      gainsboro: 14474460,
      ghostwhite: 16316671,
      gold: 16766720,
      goldenrod: 14329120,
      gray: 8421504,
      green: 32768,
      greenyellow: 11403055,
      grey: 8421504,
      honeydew: 15794160,
      hotpink: 16738740,
      indianred: 13458524,
      indigo: 4915330,
      ivory: 16777200,
      khaki: 15787660,
      lavender: 15132410,
      lavenderblush: 16773365,
      lawngreen: 8190976,
      lemonchiffon: 16775885,
      lightblue: 11393254,
      lightcoral: 15761536,
      lightcyan: 14745599,
      lightgoldenrodyellow: 16448210,
      lightgray: 13882323,
      lightgreen: 9498256,
      lightgrey: 13882323,
      lightpink: 16758465,
      lightsalmon: 16752762,
      lightseagreen: 2142890,
      lightskyblue: 8900346,
      lightslategray: 7833753,
      lightslategrey: 7833753,
      lightsteelblue: 11584734,
      lightyellow: 16777184,
      lime: 65280,
      limegreen: 3329330,
      linen: 16445670,
      magenta: 16711935,
      maroon: 8388608,
      mediumaquamarine: 6737322,
      mediumblue: 205,
      mediumorchid: 12211667,
      mediumpurple: 9662683,
      mediumseagreen: 3978097,
      mediumslateblue: 8087790,
      mediumspringgreen: 64154,
      mediumturquoise: 4772300,
      mediumvioletred: 13047173,
      midnightblue: 1644912,
      mintcream: 16121850,
      mistyrose: 16770273,
      moccasin: 16770229,
      navajowhite: 16768685,
      navy: 128,
      oldlace: 16643558,
      olive: 8421376,
      olivedrab: 7048739,
      orange: 16753920,
      orangered: 16729344,
      orchid: 14315734,
      palegoldenrod: 15657130,
      palegreen: 10025880,
      paleturquoise: 11529966,
      palevioletred: 14381203,
      papayawhip: 16773077,
      peachpuff: 16767673,
      peru: 13468991,
      pink: 16761035,
      plum: 14524637,
      powderblue: 11591910,
      purple: 8388736,
      // Added in CSS Colors Level 4:
      // https://drafts.csswg.org/css-color/#changes-from-3
      rebeccapurple: 6697881,
      red: 16711680,
      rosybrown: 12357519,
      royalblue: 4286945,
      saddlebrown: 9127187,
      salmon: 16416882,
      sandybrown: 16032864,
      seagreen: 3050327,
      seashell: 16774638,
      sienna: 10506797,
      silver: 12632256,
      skyblue: 8900331,
      slateblue: 6970061,
      slategray: 7372944,
      slategrey: 7372944,
      snow: 16775930,
      springgreen: 65407,
      steelblue: 4620980,
      tan: 13808780,
      teal: 32896,
      thistle: 14204888,
      tomato: 16737095,
      turquoise: 4251856,
      violet: 15631086,
      wheat: 16113331,
      white: 16777215,
      whitesmoke: 16119285,
      yellow: 16776960,
      yellowgreen: 10145074
    };
    named_default = named;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseNamed.js
var parseNamed, parseNamed_default;
var init_parseNamed = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseNamed.js"() {
    init_parseNumber();
    init_named();
    parseNamed = (color) => {
      return parseNumber_default(named_default[color.toLowerCase()], 6);
    };
    parseNamed_default = parseNamed;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseHex.js
var hex, parseHex, parseHex_default;
var init_parseHex = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseHex.js"() {
    init_parseNumber();
    hex = /^#?([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})$/i;
    parseHex = (color) => {
      let match;
      return (match = color.match(hex)) ? parseNumber_default(parseInt(match[1], 16), match[1].length) : void 0;
    };
    parseHex_default = parseHex;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/util/regex.js
var num, num_none, per, per_none, num_per, num_per_none, hue, hue_none, c, rx_num_per_none;
var init_regex = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/util/regex.js"() {
    num = "([+-]?\\d*\\.?\\d+(?:[eE][+-]?\\d+)?)";
    num_none = `(?:${num}|none)`;
    per = `${num}%`;
    per_none = `(?:${num}%|none)`;
    num_per = `(?:${num}%|${num})`;
    num_per_none = `(?:${num}%|${num}|none)`;
    hue = `(?:${num}(deg|grad|rad|turn)|${num})`;
    hue_none = `(?:${num}(deg|grad|rad|turn)|${num}|none)`;
    c = `\\s*,\\s*`;
    rx_num_per_none = new RegExp("^" + num_per_none + "$");
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseRgbLegacy.js
var rgb_num_old, rgb_per_old, parseRgbLegacy, parseRgbLegacy_default;
var init_parseRgbLegacy = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseRgbLegacy.js"() {
    init_regex();
    rgb_num_old = new RegExp(
      `^rgba?\\(\\s*${num}${c}${num}${c}${num}\\s*(?:,\\s*${num_per}\\s*)?\\)$`
    );
    rgb_per_old = new RegExp(
      `^rgba?\\(\\s*${per}${c}${per}${c}${per}\\s*(?:,\\s*${num_per}\\s*)?\\)$`
    );
    parseRgbLegacy = (color) => {
      let res = { mode: "rgb" };
      let match;
      if (match = color.match(rgb_num_old)) {
        if (match[1] !== void 0) {
          res.r = match[1] / 255;
        }
        if (match[2] !== void 0) {
          res.g = match[2] / 255;
        }
        if (match[3] !== void 0) {
          res.b = match[3] / 255;
        }
      } else if (match = color.match(rgb_per_old)) {
        if (match[1] !== void 0) {
          res.r = match[1] / 100;
        }
        if (match[2] !== void 0) {
          res.g = match[2] / 100;
        }
        if (match[3] !== void 0) {
          res.b = match[3] / 100;
        }
      } else {
        return void 0;
      }
      if (match[4] !== void 0) {
        res.alpha = Math.max(0, Math.min(1, match[4] / 100));
      } else if (match[5] !== void 0) {
        res.alpha = Math.max(0, Math.min(1, +match[5]));
      }
      return res;
    };
    parseRgbLegacy_default = parseRgbLegacy;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/_prepare.js
var prepare, prepare_default;
var init_prepare = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/_prepare.js"() {
    init_parse();
    prepare = (color, mode) => color === void 0 ? void 0 : typeof color !== "object" ? parse_default(color) : color.mode !== void 0 ? color : mode ? { ...color, mode } : void 0;
    prepare_default = prepare;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/converter.js
var converter, converter_default;
var init_converter = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/converter.js"() {
    init_modes();
    init_prepare();
    converter = (target_mode = "rgb") => (color) => (color = prepare_default(color, target_mode)) !== void 0 ? (
      // if the color's mode corresponds to our target mode
      color.mode === target_mode ? (
        // then just return the color
        color
      ) : (
        // otherwise check to see if we have a dedicated
        // converter for the target mode
        converters[color.mode][target_mode] ? (
          // and return its result...
          converters[color.mode][target_mode](color)
        ) : (
          // ...otherwise pass through RGB as an intermediary step.
          // if the target mode is RGB...
          target_mode === "rgb" ? (
            // just return the RGB
            converters[color.mode].rgb(color)
          ) : (
            // otherwise convert color.mode -> RGB -> target_mode
            converters.rgb[target_mode](converters[color.mode].rgb(color))
          )
        )
      )
    ) : void 0;
    converter_default = converter;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/modes.js
var converters, modes, parsers, colorProfiles, identity, useMode, getMode, useParser;
var init_modes = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/modes.js"() {
    init_converter();
    converters = {};
    modes = {};
    parsers = [];
    colorProfiles = {};
    identity = (v) => v;
    useMode = (definition18) => {
      converters[definition18.mode] = {
        ...converters[definition18.mode],
        ...definition18.toMode
      };
      Object.keys(definition18.fromMode || {}).forEach((k4) => {
        if (!converters[k4]) {
          converters[k4] = {};
        }
        converters[k4][definition18.mode] = definition18.fromMode[k4];
      });
      if (!definition18.ranges) {
        definition18.ranges = {};
      }
      if (!definition18.difference) {
        definition18.difference = {};
      }
      definition18.channels.forEach((channel) => {
        if (definition18.ranges[channel] === void 0) {
          definition18.ranges[channel] = [0, 1];
        }
        if (!definition18.interpolate[channel]) {
          throw new Error(`Missing interpolator for: ${channel}`);
        }
        if (typeof definition18.interpolate[channel] === "function") {
          definition18.interpolate[channel] = {
            use: definition18.interpolate[channel]
          };
        }
        if (!definition18.interpolate[channel].fixup) {
          definition18.interpolate[channel].fixup = identity;
        }
      });
      modes[definition18.mode] = definition18;
      (definition18.parse || []).forEach((parser) => {
        useParser(parser, definition18.mode);
      });
      return converter_default(definition18.mode);
    };
    getMode = (mode) => modes[mode];
    useParser = (parser, mode) => {
      if (typeof parser === "string") {
        if (!mode) {
          throw new Error(`'mode' required when 'parser' is a string`);
        }
        colorProfiles[parser] = mode;
      } else if (typeof parser === "function") {
        if (parsers.indexOf(parser) < 0) {
          parsers.push(parser);
        }
      }
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/parse.js
function is_num(chars) {
  let ch = chars[_i];
  let ch1 = chars[_i + 1];
  if (ch === "-" || ch === "+") {
    return /\d/.test(ch1) || ch1 === "." && /\d/.test(chars[_i + 2]);
  }
  if (ch === ".") {
    return /\d/.test(ch1);
  }
  return /\d/.test(ch);
}
function is_ident(chars) {
  if (_i >= chars.length) {
    return false;
  }
  let ch = chars[_i];
  if (IdentStartCodePoint.test(ch)) {
    return true;
  }
  if (ch === "-") {
    if (chars.length - _i < 2) {
      return false;
    }
    let ch1 = chars[_i + 1];
    if (ch1 === "-" || IdentStartCodePoint.test(ch1)) {
      return true;
    }
    return false;
  }
  return false;
}
function num2(chars) {
  let value = "";
  if (chars[_i] === "-" || chars[_i] === "+") {
    value += chars[_i++];
  }
  value += digits(chars);
  if (chars[_i] === "." && /\d/.test(chars[_i + 1])) {
    value += chars[_i++] + digits(chars);
  }
  if (chars[_i] === "e" || chars[_i] === "E") {
    if ((chars[_i + 1] === "-" || chars[_i + 1] === "+") && /\d/.test(chars[_i + 2])) {
      value += chars[_i++] + chars[_i++] + digits(chars);
    } else if (/\d/.test(chars[_i + 1])) {
      value += chars[_i++] + digits(chars);
    }
  }
  if (is_ident(chars)) {
    let id = ident(chars);
    if (id === "deg" || id === "rad" || id === "turn" || id === "grad") {
      return { type: Tok.Hue, value: value * huenits[id] };
    }
    return void 0;
  }
  if (chars[_i] === "%") {
    _i++;
    return { type: Tok.Percentage, value: +value };
  }
  return { type: Tok.Number, value: +value };
}
function digits(chars) {
  let v = "";
  while (/\d/.test(chars[_i])) {
    v += chars[_i++];
  }
  return v;
}
function ident(chars) {
  let v = "";
  while (_i < chars.length && IdentCodePoint.test(chars[_i])) {
    v += chars[_i++];
  }
  return v;
}
function identlike(chars) {
  let v = ident(chars);
  if (chars[_i] === "(") {
    _i++;
    return { type: Tok.Function, value: v };
  }
  if (v === "none") {
    return { type: Tok.None, value: void 0 };
  }
  return { type: Tok.Ident, value: v };
}
function tokenize(str = "") {
  let chars = str.trim();
  let tokens = [];
  let ch;
  _i = 0;
  while (_i < chars.length) {
    ch = chars[_i++];
    if (ch === "\n" || ch === "	" || ch === " ") {
      while (_i < chars.length && (chars[_i] === "\n" || chars[_i] === "	" || chars[_i] === " ")) {
        _i++;
      }
      continue;
    }
    if (ch === ",") {
      return void 0;
    }
    if (ch === ")") {
      tokens.push({ type: Tok.ParenClose });
      continue;
    }
    if (ch === "+") {
      _i--;
      if (is_num(chars)) {
        tokens.push(num2(chars));
        continue;
      }
      return void 0;
    }
    if (ch === "-") {
      _i--;
      if (is_num(chars)) {
        tokens.push(num2(chars));
        continue;
      }
      if (is_ident(chars)) {
        tokens.push({ type: Tok.Ident, value: ident(chars) });
        continue;
      }
      return void 0;
    }
    if (ch === ".") {
      _i--;
      if (is_num(chars)) {
        tokens.push(num2(chars));
        continue;
      }
      return void 0;
    }
    if (ch === "/") {
      while (_i < chars.length && (chars[_i] === "\n" || chars[_i] === "	" || chars[_i] === " ")) {
        _i++;
      }
      let alpha;
      if (is_num(chars)) {
        alpha = num2(chars);
        if (alpha.type !== Tok.Hue) {
          tokens.push({ type: Tok.Alpha, value: alpha });
          continue;
        }
      }
      if (is_ident(chars)) {
        if (ident(chars) === "none") {
          tokens.push({
            type: Tok.Alpha,
            value: { type: Tok.None, value: void 0 }
          });
          continue;
        }
      }
      return void 0;
    }
    if (/\d/.test(ch)) {
      _i--;
      tokens.push(num2(chars));
      continue;
    }
    if (IdentStartCodePoint.test(ch)) {
      _i--;
      tokens.push(identlike(chars));
      continue;
    }
    return void 0;
  }
  return tokens;
}
function parseColorSyntax(tokens) {
  tokens._i = 0;
  let token = tokens[tokens._i++];
  if (!token || token.type !== Tok.Function || token.value !== "color") {
    return void 0;
  }
  token = tokens[tokens._i++];
  if (token.type !== Tok.Ident) {
    return void 0;
  }
  const mode = colorProfiles[token.value];
  if (!mode) {
    return void 0;
  }
  const res = { mode };
  const coords = consumeCoords(tokens, false);
  if (!coords) {
    return void 0;
  }
  const channels = getMode(mode).channels;
  for (let ii = 0, c2, ch; ii < channels.length; ii++) {
    c2 = coords[ii];
    ch = channels[ii];
    if (c2.type !== Tok.None) {
      res[ch] = c2.type === Tok.Number ? c2.value : c2.value / 100;
      if (ch === "alpha") {
        res[ch] = Math.max(0, Math.min(1, res[ch]));
      }
    }
  }
  return res;
}
function consumeCoords(tokens, includeHue) {
  const coords = [];
  let token;
  while (tokens._i < tokens.length) {
    token = tokens[tokens._i++];
    if (token.type === Tok.None || token.type === Tok.Number || token.type === Tok.Alpha || token.type === Tok.Percentage || includeHue && token.type === Tok.Hue) {
      coords.push(token);
      continue;
    }
    if (token.type === Tok.ParenClose) {
      if (tokens._i < tokens.length) {
        return void 0;
      }
      continue;
    }
    return void 0;
  }
  if (coords.length < 3 || coords.length > 4) {
    return void 0;
  }
  if (coords.length === 4) {
    if (coords[3].type !== Tok.Alpha) {
      return void 0;
    }
    coords[3] = coords[3].value;
  }
  if (coords.length === 3) {
    coords.push({ type: Tok.None, value: void 0 });
  }
  return coords.every((c2) => c2.type !== Tok.Alpha) ? coords : void 0;
}
function parseModernSyntax(tokens, includeHue) {
  tokens._i = 0;
  let token = tokens[tokens._i++];
  if (!token || token.type !== Tok.Function) {
    return void 0;
  }
  let coords = consumeCoords(tokens, includeHue);
  if (!coords) {
    return void 0;
  }
  coords.unshift(token.value);
  return coords;
}
var IdentStartCodePoint, IdentCodePoint, Tok, _i, huenits, parse, parse_default;
var init_parse = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/parse.js"() {
    init_modes();
    IdentStartCodePoint = /[^\x00-\x7F]|[a-zA-Z_]/;
    IdentCodePoint = /[^\x00-\x7F]|[-\w]/;
    Tok = {
      Function: "function",
      Ident: "ident",
      Number: "number",
      Percentage: "percentage",
      ParenClose: ")",
      None: "none",
      Hue: "hue",
      Alpha: "alpha"
    };
    _i = 0;
    huenits = {
      deg: 1,
      rad: 180 / Math.PI,
      grad: 9 / 10,
      turn: 360
    };
    parse = (color) => {
      if (typeof color !== "string") {
        return void 0;
      }
      const tokens = tokenize(color);
      const parsed = tokens ? parseModernSyntax(tokens, true) : void 0;
      let result = void 0;
      let i = 0;
      let len = parsers.length;
      while (i < len) {
        if ((result = parsers[i++](color, parsed)) !== void 0) {
          return result;
        }
      }
      return tokens ? parseColorSyntax(tokens) : void 0;
    };
    parse_default = parse;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseRgb.js
function parseRgb(color, parsed) {
  if (!parsed || parsed[0] !== "rgb" && parsed[0] !== "rgba") {
    return void 0;
  }
  const res = { mode: "rgb" };
  const [, r2, g, b, alpha] = parsed;
  if (r2.type === Tok.Hue || g.type === Tok.Hue || b.type === Tok.Hue) {
    return void 0;
  }
  if (r2.type !== Tok.None) {
    res.r = r2.type === Tok.Number ? r2.value / 255 : r2.value / 100;
  }
  if (g.type !== Tok.None) {
    res.g = g.type === Tok.Number ? g.value / 255 : g.value / 100;
  }
  if (b.type !== Tok.None) {
    res.b = b.type === Tok.Number ? b.value / 255 : b.value / 100;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseRgb_default;
var init_parseRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseRgb.js"() {
    init_parse();
    parseRgb_default = parseRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseTransparent.js
var parseTransparent, parseTransparent_default;
var init_parseTransparent = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/parseTransparent.js"() {
    parseTransparent = (c2) => c2 === "transparent" ? { mode: "rgb", r: 0, g: 0, b: 0, alpha: 0 } : void 0;
    parseTransparent_default = parseTransparent;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/interpolate/lerp.js
var lerp;
var init_lerp = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/interpolate/lerp.js"() {
    lerp = (a, b, t) => a + t * (b - a);
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/interpolate/piecewise.js
var get_classes, interpolatorPiecewise;
var init_piecewise = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/interpolate/piecewise.js"() {
    get_classes = (arr) => {
      let classes = [];
      for (let i = 0; i < arr.length - 1; i++) {
        let a = arr[i];
        let b = arr[i + 1];
        if (a === void 0 && b === void 0) {
          classes.push(void 0);
        } else if (a !== void 0 && b !== void 0) {
          classes.push([a, b]);
        } else {
          classes.push(a !== void 0 ? [a, a] : [b, b]);
        }
      }
      return classes;
    };
    interpolatorPiecewise = (interpolator) => (arr) => {
      let classes = get_classes(arr);
      return (t) => {
        let cls = t * classes.length;
        let idx = t >= 1 ? classes.length - 1 : Math.max(Math.floor(cls), 0);
        let pair = classes[idx];
        return pair === void 0 ? void 0 : interpolator(pair[0], pair[1], cls - idx);
      };
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/interpolate/linear.js
var interpolatorLinear;
var init_linear = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/interpolate/linear.js"() {
    init_lerp();
    init_piecewise();
    interpolatorLinear = interpolatorPiecewise(lerp);
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/fixup/alpha.js
var fixupAlpha;
var init_alpha = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/fixup/alpha.js"() {
    fixupAlpha = (arr) => {
      let some_defined = false;
      let res = arr.map((v) => {
        if (v !== void 0) {
          some_defined = true;
          return v;
        }
        return 1;
      });
      return some_defined ? res : arr;
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/definition.js
var definition, definition_default;
var init_definition = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rgb/definition.js"() {
    init_parseNamed();
    init_parseHex();
    init_parseRgbLegacy();
    init_parseRgb();
    init_parseTransparent();
    init_linear();
    init_alpha();
    definition = {
      mode: "rgb",
      channels: ["r", "g", "b", "alpha"],
      parse: [
        parseRgb_default,
        parseHex_default,
        parseRgbLegacy_default,
        parseNamed_default,
        parseTransparent_default,
        "srgb"
      ],
      serialize: "srgb",
      interpolate: {
        r: interpolatorLinear,
        g: interpolatorLinear,
        b: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      },
      gamut: true,
      white: { r: 1, g: 1, b: 1 },
      black: { r: 0, g: 0, b: 0 }
    };
    definition_default = definition;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/a98/convertA98ToXyz65.js
var linearize, convertA98ToXyz65, convertA98ToXyz65_default;
var init_convertA98ToXyz65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/a98/convertA98ToXyz65.js"() {
    linearize = (v = 0) => Math.pow(Math.abs(v), 563 / 256) * Math.sign(v);
    convertA98ToXyz65 = (a982) => {
      let r2 = linearize(a982.r);
      let g = linearize(a982.g);
      let b = linearize(a982.b);
      let res = {
        mode: "xyz65",
        x: 0.5766690429101305 * r2 + 0.1855582379065463 * g + 0.1882286462349947 * b,
        y: 0.297344975250536 * r2 + 0.6273635662554661 * g + 0.0752914584939979 * b,
        z: 0.0270313613864123 * r2 + 0.0706888525358272 * g + 0.9913375368376386 * b
      };
      if (a982.alpha !== void 0) {
        res.alpha = a982.alpha;
      }
      return res;
    };
    convertA98ToXyz65_default = convertA98ToXyz65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/a98/convertXyz65ToA98.js
var gamma, convertXyz65ToA98, convertXyz65ToA98_default;
var init_convertXyz65ToA98 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/a98/convertXyz65ToA98.js"() {
    gamma = (v) => Math.pow(Math.abs(v), 256 / 563) * Math.sign(v);
    convertXyz65ToA98 = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = {
        mode: "a98",
        r: gamma(
          x * 2.0415879038107465 - y * 0.5650069742788597 - 0.3447313507783297 * z
        ),
        g: gamma(
          x * -0.9692436362808798 + y * 1.8759675015077206 + 0.0415550574071756 * z
        ),
        b: gamma(
          x * 0.0134442806320312 - y * 0.1183623922310184 + 1.0151749943912058 * z
        )
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz65ToA98_default = convertXyz65ToA98;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lrgb/convertRgbToLrgb.js
var fn, convertRgbToLrgb, convertRgbToLrgb_default;
var init_convertRgbToLrgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lrgb/convertRgbToLrgb.js"() {
    fn = (c2 = 0) => {
      const abs = Math.abs(c2);
      if (abs <= 0.04045) {
        return c2 / 12.92;
      }
      return (Math.sign(c2) || 1) * Math.pow((abs + 0.055) / 1.055, 2.4);
    };
    convertRgbToLrgb = ({ r: r2, g, b, alpha }) => {
      let res = {
        mode: "lrgb",
        r: fn(r2),
        g: fn(g),
        b: fn(b)
      };
      if (alpha !== void 0) res.alpha = alpha;
      return res;
    };
    convertRgbToLrgb_default = convertRgbToLrgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertRgbToXyz65.js
var convertRgbToXyz65, convertRgbToXyz65_default;
var init_convertRgbToXyz65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertRgbToXyz65.js"() {
    init_convertRgbToLrgb();
    convertRgbToXyz65 = (rgb3) => {
      let { r: r2, g, b, alpha } = convertRgbToLrgb_default(rgb3);
      let res = {
        mode: "xyz65",
        x: 0.4123907992659593 * r2 + 0.357584339383878 * g + 0.1804807884018343 * b,
        y: 0.2126390058715102 * r2 + 0.715168678767756 * g + 0.0721923153607337 * b,
        z: 0.0193308187155918 * r2 + 0.119194779794626 * g + 0.9505321522496607 * b
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertRgbToXyz65_default = convertRgbToXyz65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lrgb/convertLrgbToRgb.js
var fn2, convertLrgbToRgb, convertLrgbToRgb_default;
var init_convertLrgbToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lrgb/convertLrgbToRgb.js"() {
    fn2 = (c2 = 0) => {
      const abs = Math.abs(c2);
      if (abs > 31308e-7) {
        return (Math.sign(c2) || 1) * (1.055 * Math.pow(abs, 1 / 2.4) - 0.055);
      }
      return c2 * 12.92;
    };
    convertLrgbToRgb = ({ r: r2, g, b, alpha }, mode = "rgb") => {
      let res = {
        mode,
        r: fn2(r2),
        g: fn2(g),
        b: fn2(b)
      };
      if (alpha !== void 0) res.alpha = alpha;
      return res;
    };
    convertLrgbToRgb_default = convertLrgbToRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertXyz65ToRgb.js
var convertXyz65ToRgb, convertXyz65ToRgb_default;
var init_convertXyz65ToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertXyz65ToRgb.js"() {
    init_convertLrgbToRgb();
    convertXyz65ToRgb = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = convertLrgbToRgb_default({
        r: x * 3.2409699419045226 - y * 1.537383177570094 - 0.4986107602930034 * z,
        g: x * -0.9692436362808796 + y * 1.8759675015077204 + 0.0415550574071756 * z,
        b: x * 0.0556300796969936 - y * 0.2039769588889765 + 1.0569715142428784 * z
      });
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz65ToRgb_default = convertXyz65ToRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/a98/definition.js
var definition2, definition_default2;
var init_definition2 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/a98/definition.js"() {
    init_definition();
    init_convertA98ToXyz65();
    init_convertXyz65ToA98();
    init_convertRgbToXyz65();
    init_convertXyz65ToRgb();
    definition2 = {
      ...definition_default,
      mode: "a98",
      parse: ["a98-rgb"],
      serialize: "a98-rgb",
      fromMode: {
        rgb: (color) => convertXyz65ToA98_default(convertRgbToXyz65_default(color)),
        xyz65: convertXyz65ToA98_default
      },
      toMode: {
        rgb: (color) => convertXyz65ToRgb_default(convertA98ToXyz65_default(color)),
        xyz65: convertA98ToXyz65_default
      }
    };
    definition_default2 = definition2;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/util/normalizeHue.js
var normalizeHue, normalizeHue_default;
var init_normalizeHue = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/util/normalizeHue.js"() {
    normalizeHue = (hue3) => (hue3 = hue3 % 360) < 0 ? hue3 + 360 : hue3;
    normalizeHue_default = normalizeHue;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/fixup/hue.js
var hue2, fixupHueShorter;
var init_hue = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/fixup/hue.js"() {
    init_normalizeHue();
    hue2 = (hues, fn5) => {
      return hues.map((hue3, idx, arr) => {
        if (hue3 === void 0) {
          return hue3;
        }
        let normalized = normalizeHue_default(hue3);
        if (idx === 0 || hues[idx - 1] === void 0) {
          return normalized;
        }
        return fn5(normalized - normalizeHue_default(arr[idx - 1]));
      }).reduce((acc, curr) => {
        if (!acc.length || curr === void 0 || acc[acc.length - 1] === void 0) {
          acc.push(curr);
          return acc;
        }
        acc.push(curr + acc[acc.length - 1]);
        return acc;
      }, []);
    };
    fixupHueShorter = (arr) => hue2(arr, (d) => Math.abs(d) <= 180 ? d : d - 360 * Math.sign(d));
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/difference.js
var differenceHueSaturation, differenceHueNaive, differenceHueChroma;
var init_difference = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/difference.js"() {
    init_normalizeHue();
    differenceHueSaturation = (std, smp) => {
      if (std.h === void 0 || smp.h === void 0 || !std.s || !smp.s) {
        return 0;
      }
      let std_h = normalizeHue_default(std.h);
      let smp_h = normalizeHue_default(smp.h);
      let dH = Math.sin((smp_h - std_h + 360) / 2 * Math.PI / 180);
      return 2 * Math.sqrt(std.s * smp.s) * dH;
    };
    differenceHueNaive = (std, smp) => {
      if (std.h === void 0 || smp.h === void 0) {
        return 0;
      }
      let std_h = normalizeHue_default(std.h);
      let smp_h = normalizeHue_default(smp.h);
      if (Math.abs(smp_h - std_h) > 180) {
        return std_h - (smp_h - 360 * Math.sign(smp_h - std_h));
      }
      return smp_h - std_h;
    };
    differenceHueChroma = (std, smp) => {
      if (std.h === void 0 || smp.h === void 0 || !std.c || !smp.c) {
        return 0;
      }
      let std_h = normalizeHue_default(std.h);
      let smp_h = normalizeHue_default(smp.h);
      let dH = Math.sin((smp_h - std_h + 360) / 2 * Math.PI / 180);
      return 2 * Math.sqrt(std.c * smp.c) * dH;
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/average.js
var averageAngle;
var init_average = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/average.js"() {
    averageAngle = (val) => {
      let sum = val.reduce(
        (sum2, val2) => {
          if (val2 !== void 0) {
            let rad = val2 * Math.PI / 180;
            sum2.sin += Math.sin(rad);
            sum2.cos += Math.cos(rad);
          }
          return sum2;
        },
        { sin: 0, cos: 0 }
      );
      let angle = Math.atan2(sum.sin, sum.cos) * 180 / Math.PI;
      return angle < 0 ? 360 + angle : angle;
    };
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/convertLabToLch.js
var convertLabToLch, convertLabToLch_default;
var init_convertLabToLch = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/convertLabToLch.js"() {
    init_normalizeHue();
    convertLabToLch = ({ l, a, b, alpha }, mode = "lch") => {
      if (a === void 0) a = 0;
      if (b === void 0) b = 0;
      let c2 = Math.sqrt(a * a + b * b);
      let res = { mode, l, c: c2 };
      if (c2) res.h = normalizeHue_default(Math.atan2(b, a) * 180 / Math.PI);
      if (alpha !== void 0) res.alpha = alpha;
      return res;
    };
    convertLabToLch_default = convertLabToLch;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/convertLchToLab.js
var convertLchToLab, convertLchToLab_default;
var init_convertLchToLab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/convertLchToLab.js"() {
    convertLchToLab = ({ l, c: c2, h, alpha }, mode = "lab") => {
      if (h === void 0) h = 0;
      let res = {
        mode,
        l,
        a: c2 ? c2 * Math.cos(h / 180 * Math.PI) : 0,
        b: c2 ? c2 * Math.sin(h / 180 * Math.PI) : 0
      };
      if (alpha !== void 0) res.alpha = alpha;
      return res;
    };
    convertLchToLab_default = convertLchToLab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/constants.js
var k, e;
var init_constants = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/constants.js"() {
    k = Math.pow(29, 3) / Math.pow(3, 3);
    e = Math.pow(6, 3) / Math.pow(29, 3);
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/constants.js
var D50, D65, k2, e2;
var init_constants2 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/constants.js"() {
    D50 = {
      X: 0.3457 / 0.3585,
      Y: 1,
      Z: (1 - 0.3457 - 0.3585) / 0.3585
    };
    D65 = {
      X: 0.3127 / 0.329,
      Y: 1,
      Z: (1 - 0.3127 - 0.329) / 0.329
    };
    k2 = Math.pow(29, 3) / Math.pow(3, 3);
    e2 = Math.pow(6, 3) / Math.pow(29, 3);
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertLab65ToXyz65.js
var fn3, convertLab65ToXyz65, convertLab65ToXyz65_default;
var init_convertLab65ToXyz65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertLab65ToXyz65.js"() {
    init_constants();
    init_constants2();
    fn3 = (v) => Math.pow(v, 3) > e ? Math.pow(v, 3) : (116 * v - 16) / k;
    convertLab65ToXyz65 = ({ l, a, b, alpha }) => {
      if (l === void 0) l = 0;
      if (a === void 0) a = 0;
      if (b === void 0) b = 0;
      let fy = (l + 16) / 116;
      let fx = a / 500 + fy;
      let fz = fy - b / 200;
      let res = {
        mode: "xyz65",
        x: fn3(fx) * D65.X,
        y: fn3(fy) * D65.Y,
        z: fn3(fz) * D65.Z
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertLab65ToXyz65_default = convertLab65ToXyz65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertLab65ToRgb.js
var convertLab65ToRgb, convertLab65ToRgb_default;
var init_convertLab65ToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertLab65ToRgb.js"() {
    init_convertLab65ToXyz65();
    init_convertXyz65ToRgb();
    convertLab65ToRgb = (lab2) => convertXyz65ToRgb_default(convertLab65ToXyz65_default(lab2));
    convertLab65ToRgb_default = convertLab65ToRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertXyz65ToLab65.js
var f, convertXyz65ToLab65, convertXyz65ToLab65_default;
var init_convertXyz65ToLab65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertXyz65ToLab65.js"() {
    init_constants();
    init_constants2();
    f = (value) => value > e ? Math.cbrt(value) : (k * value + 16) / 116;
    convertXyz65ToLab65 = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let f0 = f(x / D65.X);
      let f1 = f(y / D65.Y);
      let f22 = f(z / D65.Z);
      let res = {
        mode: "lab65",
        l: 116 * f1 - 16,
        a: 500 * (f0 - f1),
        b: 200 * (f1 - f22)
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz65ToLab65_default = convertXyz65ToLab65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertRgbToLab65.js
var convertRgbToLab65, convertRgbToLab65_default;
var init_convertRgbToLab65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/convertRgbToLab65.js"() {
    init_convertRgbToXyz65();
    init_convertXyz65ToLab65();
    convertRgbToLab65 = (rgb3) => {
      let res = convertXyz65ToLab65_default(convertRgbToXyz65_default(rgb3));
      if (rgb3.r === rgb3.b && rgb3.b === rgb3.g) {
        res.a = res.b = 0;
      }
      return res;
    };
    convertRgbToLab65_default = convertRgbToLab65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/convertHslToRgb.js
function convertHslToRgb({ h, s: s2, l, alpha }) {
  h = normalizeHue_default(h !== void 0 ? h : 0);
  if (s2 === void 0) s2 = 0;
  if (l === void 0) l = 0;
  let m1 = l + s2 * (l < 0.5 ? l : 1 - l);
  let m2 = m1 - (m1 - l) * 2 * Math.abs(h / 60 % 2 - 1);
  let res;
  switch (Math.floor(h / 60)) {
    case 0:
      res = { r: m1, g: m2, b: 2 * l - m1 };
      break;
    case 1:
      res = { r: m2, g: m1, b: 2 * l - m1 };
      break;
    case 2:
      res = { r: 2 * l - m1, g: m1, b: m2 };
      break;
    case 3:
      res = { r: 2 * l - m1, g: m2, b: m1 };
      break;
    case 4:
      res = { r: m2, g: 2 * l - m1, b: m1 };
      break;
    case 5:
      res = { r: m1, g: 2 * l - m1, b: m2 };
      break;
    default:
      res = { r: 2 * l - m1, g: 2 * l - m1, b: 2 * l - m1 };
  }
  res.mode = "rgb";
  if (alpha !== void 0) res.alpha = alpha;
  return res;
}
var init_convertHslToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/convertHslToRgb.js"() {
    init_normalizeHue();
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/convertRgbToHsl.js
function convertRgbToHsl({ r: r2, g, b, alpha }) {
  if (r2 === void 0) r2 = 0;
  if (g === void 0) g = 0;
  if (b === void 0) b = 0;
  let M = Math.max(r2, g, b), m = Math.min(r2, g, b);
  let res = {
    mode: "hsl",
    s: M === m ? 0 : (M - m) / (1 - Math.abs(M + m - 1)),
    l: 0.5 * (M + m)
  };
  if (M - m !== 0)
    res.h = (M === r2 ? (g - b) / (M - m) + (g < b) * 6 : M === g ? (b - r2) / (M - m) + 2 : (r2 - g) / (M - m) + 4) * 60;
  if (alpha !== void 0) res.alpha = alpha;
  return res;
}
var init_convertRgbToHsl = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/convertRgbToHsl.js"() {
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/util/hue.js
var hueToDeg, hue_default;
var init_hue2 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/util/hue.js"() {
    hueToDeg = (val, unit) => {
      switch (unit) {
        case "deg":
          return +val;
        case "rad":
          return val / Math.PI * 180;
        case "grad":
          return val / 10 * 9;
        case "turn":
          return val * 360;
      }
    };
    hue_default = hueToDeg;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/parseHslLegacy.js
var hsl_old, parseHslLegacy, parseHslLegacy_default;
var init_parseHslLegacy = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/parseHslLegacy.js"() {
    init_hue2();
    init_regex();
    hsl_old = new RegExp(
      `^hsla?\\(\\s*${hue}${c}${per}${c}${per}\\s*(?:,\\s*${num_per}\\s*)?\\)$`
    );
    parseHslLegacy = (color) => {
      let match = color.match(hsl_old);
      if (!match) return;
      let res = { mode: "hsl" };
      if (match[3] !== void 0) {
        res.h = +match[3];
      } else if (match[1] !== void 0 && match[2] !== void 0) {
        res.h = hue_default(match[1], match[2]);
      }
      if (match[4] !== void 0) {
        res.s = Math.min(Math.max(0, match[4] / 100), 1);
      }
      if (match[5] !== void 0) {
        res.l = Math.min(Math.max(0, match[5] / 100), 1);
      }
      if (match[6] !== void 0) {
        res.alpha = Math.max(0, Math.min(1, match[6] / 100));
      } else if (match[7] !== void 0) {
        res.alpha = Math.max(0, Math.min(1, +match[7]));
      }
      return res;
    };
    parseHslLegacy_default = parseHslLegacy;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/parseHsl.js
function parseHsl(color, parsed) {
  if (!parsed || parsed[0] !== "hsl" && parsed[0] !== "hsla") {
    return void 0;
  }
  const res = { mode: "hsl" };
  const [, h, s2, l, alpha] = parsed;
  if (h.type !== Tok.None) {
    if (h.type === Tok.Percentage) {
      return void 0;
    }
    res.h = h.value;
  }
  if (s2.type !== Tok.None) {
    if (s2.type === Tok.Hue) {
      return void 0;
    }
    res.s = s2.value / 100;
  }
  if (l.type !== Tok.None) {
    if (l.type === Tok.Hue) {
      return void 0;
    }
    res.l = l.value / 100;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseHsl_default;
var init_parseHsl = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/parseHsl.js"() {
    init_parse();
    parseHsl_default = parseHsl;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/definition.js
var definition3, definition_default3;
var init_definition3 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsl/definition.js"() {
    init_convertHslToRgb();
    init_convertRgbToHsl();
    init_parseHslLegacy();
    init_parseHsl();
    init_hue();
    init_alpha();
    init_linear();
    init_difference();
    init_average();
    definition3 = {
      mode: "hsl",
      toMode: {
        rgb: convertHslToRgb
      },
      fromMode: {
        rgb: convertRgbToHsl
      },
      channels: ["h", "s", "l", "alpha"],
      ranges: {
        h: [0, 360]
      },
      gamut: "rgb",
      parse: [parseHsl_default, parseHslLegacy_default],
      serialize: (c2) => `hsl(${c2.h !== void 0 ? c2.h : "none"} ${c2.s !== void 0 ? c2.s * 100 + "%" : "none"} ${c2.l !== void 0 ? c2.l * 100 + "%" : "none"}${c2.alpha < 1 ? ` / ${c2.alpha}` : ""})`,
      interpolate: {
        h: { use: interpolatorLinear, fixup: fixupHueShorter },
        s: interpolatorLinear,
        l: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      },
      difference: {
        h: differenceHueSaturation
      },
      average: {
        h: averageAngle
      }
    };
    definition_default3 = definition3;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsv/convertHsvToRgb.js
function convertHsvToRgb({ h, s: s2, v, alpha }) {
  h = normalizeHue_default(h !== void 0 ? h : 0);
  if (s2 === void 0) s2 = 0;
  if (v === void 0) v = 0;
  let f3 = Math.abs(h / 60 % 2 - 1);
  let res;
  switch (Math.floor(h / 60)) {
    case 0:
      res = { r: v, g: v * (1 - s2 * f3), b: v * (1 - s2) };
      break;
    case 1:
      res = { r: v * (1 - s2 * f3), g: v, b: v * (1 - s2) };
      break;
    case 2:
      res = { r: v * (1 - s2), g: v, b: v * (1 - s2 * f3) };
      break;
    case 3:
      res = { r: v * (1 - s2), g: v * (1 - s2 * f3), b: v };
      break;
    case 4:
      res = { r: v * (1 - s2 * f3), g: v * (1 - s2), b: v };
      break;
    case 5:
      res = { r: v, g: v * (1 - s2), b: v * (1 - s2 * f3) };
      break;
    default:
      res = { r: v * (1 - s2), g: v * (1 - s2), b: v * (1 - s2) };
  }
  res.mode = "rgb";
  if (alpha !== void 0) res.alpha = alpha;
  return res;
}
var init_convertHsvToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsv/convertHsvToRgb.js"() {
    init_normalizeHue();
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsv/convertRgbToHsv.js
function convertRgbToHsv({ r: r2, g, b, alpha }) {
  if (r2 === void 0) r2 = 0;
  if (g === void 0) g = 0;
  if (b === void 0) b = 0;
  let M = Math.max(r2, g, b), m = Math.min(r2, g, b);
  let res = {
    mode: "hsv",
    s: M === 0 ? 0 : 1 - m / M,
    v: M
  };
  if (M - m !== 0)
    res.h = (M === r2 ? (g - b) / (M - m) + (g < b) * 6 : M === g ? (b - r2) / (M - m) + 2 : (r2 - g) / (M - m) + 4) * 60;
  if (alpha !== void 0) res.alpha = alpha;
  return res;
}
var init_convertRgbToHsv = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsv/convertRgbToHsv.js"() {
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsv/definition.js
var definition4, definition_default4;
var init_definition4 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hsv/definition.js"() {
    init_convertHsvToRgb();
    init_convertRgbToHsv();
    init_hue();
    init_alpha();
    init_linear();
    init_difference();
    init_average();
    definition4 = {
      mode: "hsv",
      toMode: {
        rgb: convertHsvToRgb
      },
      parse: ["--hsv"],
      serialize: "--hsv",
      fromMode: {
        rgb: convertRgbToHsv
      },
      channels: ["h", "s", "v", "alpha"],
      ranges: {
        h: [0, 360]
      },
      gamut: "rgb",
      interpolate: {
        h: { use: interpolatorLinear, fixup: fixupHueShorter },
        s: interpolatorLinear,
        v: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      },
      difference: {
        h: differenceHueSaturation
      },
      average: {
        h: averageAngle
      }
    };
    definition_default4 = definition4;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/convertHwbToRgb.js
function convertHwbToRgb({ h, w, b, alpha }) {
  if (w === void 0) w = 0;
  if (b === void 0) b = 0;
  if (w + b > 1) {
    let s2 = w + b;
    w /= s2;
    b /= s2;
  }
  return convertHsvToRgb({
    h,
    s: b === 1 ? 1 : 1 - w / (1 - b),
    v: 1 - b,
    alpha
  });
}
var init_convertHwbToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/convertHwbToRgb.js"() {
    init_convertHsvToRgb();
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/convertRgbToHwb.js
function convertRgbToHwb(rgba) {
  let hsv2 = convertRgbToHsv(rgba);
  if (hsv2 === void 0) return void 0;
  let s2 = hsv2.s !== void 0 ? hsv2.s : 0;
  let v = hsv2.v !== void 0 ? hsv2.v : 0;
  let res = {
    mode: "hwb",
    w: (1 - s2) * v,
    b: 1 - v
  };
  if (hsv2.h !== void 0) res.h = hsv2.h;
  if (hsv2.alpha !== void 0) res.alpha = hsv2.alpha;
  return res;
}
var init_convertRgbToHwb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/convertRgbToHwb.js"() {
    init_convertRgbToHsv();
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/parseHwb.js
function ParseHwb(color, parsed) {
  if (!parsed || parsed[0] !== "hwb") {
    return void 0;
  }
  const res = { mode: "hwb" };
  const [, h, w, b, alpha] = parsed;
  if (h.type !== Tok.None) {
    if (h.type === Tok.Percentage) {
      return void 0;
    }
    res.h = h.value;
  }
  if (w.type !== Tok.None) {
    if (w.type === Tok.Hue) {
      return void 0;
    }
    res.w = w.value / 100;
  }
  if (b.type !== Tok.None) {
    if (b.type === Tok.Hue) {
      return void 0;
    }
    res.b = b.value / 100;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseHwb_default;
var init_parseHwb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/parseHwb.js"() {
    init_parse();
    parseHwb_default = ParseHwb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/definition.js
var definition5, definition_default5;
var init_definition5 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/hwb/definition.js"() {
    init_convertHwbToRgb();
    init_convertRgbToHwb();
    init_parseHwb();
    init_hue();
    init_alpha();
    init_linear();
    init_difference();
    init_average();
    definition5 = {
      mode: "hwb",
      toMode: {
        rgb: convertHwbToRgb
      },
      fromMode: {
        rgb: convertRgbToHwb
      },
      channels: ["h", "w", "b", "alpha"],
      ranges: {
        h: [0, 360]
      },
      gamut: "rgb",
      parse: [parseHwb_default],
      serialize: (c2) => `hwb(${c2.h !== void 0 ? c2.h : "none"} ${c2.w !== void 0 ? c2.w * 100 + "%" : "none"} ${c2.b !== void 0 ? c2.b * 100 + "%" : "none"}${c2.alpha < 1 ? ` / ${c2.alpha}` : ""})`,
      interpolate: {
        h: { use: interpolatorLinear, fixup: fixupHueShorter },
        w: interpolatorLinear,
        b: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      },
      difference: {
        h: differenceHueNaive
      },
      average: {
        h: averageAngle
      }
    };
    definition_default5 = definition5;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/constants.js
var k3, e3;
var init_constants3 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/constants.js"() {
    k3 = Math.pow(29, 3) / Math.pow(3, 3);
    e3 = Math.pow(6, 3) / Math.pow(29, 3);
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertLabToXyz50.js
var fn4, convertLabToXyz50, convertLabToXyz50_default;
var init_convertLabToXyz50 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertLabToXyz50.js"() {
    init_constants3();
    init_constants2();
    fn4 = (v) => Math.pow(v, 3) > e3 ? Math.pow(v, 3) : (116 * v - 16) / k3;
    convertLabToXyz50 = ({ l, a, b, alpha }) => {
      if (l === void 0) l = 0;
      if (a === void 0) a = 0;
      if (b === void 0) b = 0;
      let fy = (l + 16) / 116;
      let fx = a / 500 + fy;
      let fz = fy - b / 200;
      let res = {
        mode: "xyz50",
        x: fn4(fx) * D50.X,
        y: fn4(fy) * D50.Y,
        z: fn4(fz) * D50.Z
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertLabToXyz50_default = convertLabToXyz50;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/convertXyz50ToRgb.js
var convertXyz50ToRgb, convertXyz50ToRgb_default;
var init_convertXyz50ToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/convertXyz50ToRgb.js"() {
    init_convertLrgbToRgb();
    convertXyz50ToRgb = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = convertLrgbToRgb_default({
        r: x * 3.1341359569958707 - y * 1.6173863321612538 - 0.4906619460083532 * z,
        g: x * -0.978795502912089 + y * 1.916254567259524 + 0.03344273116131949 * z,
        b: x * 0.07195537988411677 - y * 0.2289768264158322 + 1.405386058324125 * z
      });
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz50ToRgb_default = convertXyz50ToRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertLabToRgb.js
var convertLabToRgb, convertLabToRgb_default;
var init_convertLabToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertLabToRgb.js"() {
    init_convertLabToXyz50();
    init_convertXyz50ToRgb();
    convertLabToRgb = (lab2) => convertXyz50ToRgb_default(convertLabToXyz50_default(lab2));
    convertLabToRgb_default = convertLabToRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/convertRgbToXyz50.js
var convertRgbToXyz50, convertRgbToXyz50_default;
var init_convertRgbToXyz50 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/convertRgbToXyz50.js"() {
    init_convertRgbToLrgb();
    convertRgbToXyz50 = (rgb3) => {
      let { r: r2, g, b, alpha } = convertRgbToLrgb_default(rgb3);
      let res = {
        mode: "xyz50",
        x: 0.436065742824811 * r2 + 0.3851514688337912 * g + 0.14307845442264197 * b,
        y: 0.22249319175623702 * r2 + 0.7168870538238823 * g + 0.06061979053616537 * b,
        z: 0.013923904500943465 * r2 + 0.09708128566574634 * g + 0.7140993584005155 * b
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertRgbToXyz50_default = convertRgbToXyz50;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertXyz50ToLab.js
var f2, convertXyz50ToLab, convertXyz50ToLab_default;
var init_convertXyz50ToLab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertXyz50ToLab.js"() {
    init_constants3();
    init_constants2();
    f2 = (value) => value > e3 ? Math.cbrt(value) : (k3 * value + 16) / 116;
    convertXyz50ToLab = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let f0 = f2(x / D50.X);
      let f1 = f2(y / D50.Y);
      let f22 = f2(z / D50.Z);
      let res = {
        mode: "lab",
        l: 116 * f1 - 16,
        a: 500 * (f0 - f1),
        b: 200 * (f1 - f22)
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz50ToLab_default = convertXyz50ToLab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertRgbToLab.js
var convertRgbToLab, convertRgbToLab_default;
var init_convertRgbToLab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/convertRgbToLab.js"() {
    init_convertRgbToXyz50();
    init_convertXyz50ToLab();
    convertRgbToLab = (rgb3) => {
      let res = convertXyz50ToLab_default(convertRgbToXyz50_default(rgb3));
      if (rgb3.r === rgb3.b && rgb3.b === rgb3.g) {
        res.a = res.b = 0;
      }
      return res;
    };
    convertRgbToLab_default = convertRgbToLab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/parseLab.js
function parseLab(color, parsed) {
  if (!parsed || parsed[0] !== "lab") {
    return void 0;
  }
  const res = { mode: "lab" };
  const [, l, a, b, alpha] = parsed;
  if (l.type === Tok.Hue || a.type === Tok.Hue || b.type === Tok.Hue) {
    return void 0;
  }
  if (l.type !== Tok.None) {
    res.l = Math.min(Math.max(0, l.value), 100);
  }
  if (a.type !== Tok.None) {
    res.a = a.type === Tok.Number ? a.value : a.value * 125 / 100;
  }
  if (b.type !== Tok.None) {
    res.b = b.type === Tok.Number ? b.value : b.value * 125 / 100;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseLab_default;
var init_parseLab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/parseLab.js"() {
    init_parse();
    parseLab_default = parseLab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/definition.js
var definition6, definition_default6;
var init_definition6 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab/definition.js"() {
    init_convertLabToRgb();
    init_convertLabToXyz50();
    init_convertRgbToLab();
    init_convertXyz50ToLab();
    init_parseLab();
    init_linear();
    init_alpha();
    definition6 = {
      mode: "lab",
      toMode: {
        xyz50: convertLabToXyz50_default,
        rgb: convertLabToRgb_default
      },
      fromMode: {
        xyz50: convertXyz50ToLab_default,
        rgb: convertRgbToLab_default
      },
      channels: ["l", "a", "b", "alpha"],
      ranges: {
        l: [0, 100],
        a: [-125, 125],
        b: [-125, 125]
      },
      parse: [parseLab_default],
      serialize: (c2) => `lab(${c2.l !== void 0 ? c2.l : "none"} ${c2.a !== void 0 ? c2.a : "none"} ${c2.b !== void 0 ? c2.b : "none"}${c2.alpha < 1 ? ` / ${c2.alpha}` : ""})`,
      interpolate: {
        l: interpolatorLinear,
        a: interpolatorLinear,
        b: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      }
    };
    definition_default6 = definition6;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/definition.js
var definition7, definition_default7;
var init_definition7 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lab65/definition.js"() {
    init_convertLab65ToRgb();
    init_convertLab65ToXyz65();
    init_convertRgbToLab65();
    init_convertXyz65ToLab65();
    init_definition6();
    definition7 = {
      ...definition_default6,
      mode: "lab65",
      parse: ["--lab-d65"],
      serialize: "--lab-d65",
      toMode: {
        xyz65: convertLab65ToXyz65_default,
        rgb: convertLab65ToRgb_default
      },
      fromMode: {
        xyz65: convertXyz65ToLab65_default,
        rgb: convertRgbToLab65_default
      },
      ranges: {
        l: [0, 100],
        a: [-125, 125],
        b: [-125, 125]
      }
    };
    definition_default7 = definition7;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/parseLch.js
function parseLch(color, parsed) {
  if (!parsed || parsed[0] !== "lch") {
    return void 0;
  }
  const res = { mode: "lch" };
  const [, l, c2, h, alpha] = parsed;
  if (l.type !== Tok.None) {
    if (l.type === Tok.Hue) {
      return void 0;
    }
    res.l = Math.min(Math.max(0, l.value), 100);
  }
  if (c2.type !== Tok.None) {
    res.c = Math.max(
      0,
      c2.type === Tok.Number ? c2.value : c2.value * 150 / 100
    );
  }
  if (h.type !== Tok.None) {
    if (h.type === Tok.Percentage) {
      return void 0;
    }
    res.h = h.value;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseLch_default;
var init_parseLch = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/parseLch.js"() {
    init_parse();
    parseLch_default = parseLch;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/definition.js
var definition8, definition_default8;
var init_definition8 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch/definition.js"() {
    init_convertLabToLch();
    init_convertLchToLab();
    init_convertLabToRgb();
    init_convertRgbToLab();
    init_parseLch();
    init_hue();
    init_alpha();
    init_linear();
    init_difference();
    init_average();
    definition8 = {
      mode: "lch",
      toMode: {
        lab: convertLchToLab_default,
        rgb: (c2) => convertLabToRgb_default(convertLchToLab_default(c2))
      },
      fromMode: {
        rgb: (c2) => convertLabToLch_default(convertRgbToLab_default(c2)),
        lab: convertLabToLch_default
      },
      channels: ["l", "c", "h", "alpha"],
      ranges: {
        l: [0, 100],
        c: [0, 150],
        h: [0, 360]
      },
      parse: [parseLch_default],
      serialize: (c2) => `lch(${c2.l !== void 0 ? c2.l : "none"} ${c2.c !== void 0 ? c2.c : "none"} ${c2.h !== void 0 ? c2.h : "none"}${c2.alpha < 1 ? ` / ${c2.alpha}` : ""})`,
      interpolate: {
        h: { use: interpolatorLinear, fixup: fixupHueShorter },
        c: interpolatorLinear,
        l: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      },
      difference: {
        h: differenceHueChroma
      },
      average: {
        h: averageAngle
      }
    };
    definition_default8 = definition8;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch65/definition.js
var definition9, definition_default9;
var init_definition9 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lch65/definition.js"() {
    init_convertLabToLch();
    init_convertLchToLab();
    init_convertLab65ToRgb();
    init_convertRgbToLab65();
    init_definition8();
    definition9 = {
      ...definition_default8,
      mode: "lch65",
      parse: ["--lch-d65"],
      serialize: "--lch-d65",
      toMode: {
        lab65: (c2) => convertLchToLab_default(c2, "lab65"),
        rgb: (c2) => convertLab65ToRgb_default(convertLchToLab_default(c2, "lab65"))
      },
      fromMode: {
        rgb: (c2) => convertLabToLch_default(convertRgbToLab65_default(c2), "lch65"),
        lab65: (c2) => convertLabToLch_default(c2, "lch65")
      },
      ranges: {
        l: [0, 100],
        c: [0, 150],
        h: [0, 360]
      }
    };
    definition_default9 = definition9;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lrgb/definition.js
var definition10, definition_default10;
var init_definition10 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/lrgb/definition.js"() {
    init_definition();
    init_convertRgbToLrgb();
    init_convertLrgbToRgb();
    definition10 = {
      ...definition_default,
      mode: "lrgb",
      toMode: {
        rgb: convertLrgbToRgb_default
      },
      fromMode: {
        rgb: convertRgbToLrgb_default
      },
      parse: ["srgb-linear"],
      serialize: "srgb-linear"
    };
    definition_default10 = definition10;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertLrgbToOklab.js
var convertLrgbToOklab, convertLrgbToOklab_default;
var init_convertLrgbToOklab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertLrgbToOklab.js"() {
    convertLrgbToOklab = ({ r: r2, g, b, alpha }) => {
      if (r2 === void 0) r2 = 0;
      if (g === void 0) g = 0;
      if (b === void 0) b = 0;
      let L = Math.cbrt(
        0.412221469470763 * r2 + 0.5363325372617348 * g + 0.0514459932675022 * b
      );
      let M = Math.cbrt(
        0.2119034958178252 * r2 + 0.6806995506452344 * g + 0.1073969535369406 * b
      );
      let S = Math.cbrt(
        0.0883024591900564 * r2 + 0.2817188391361215 * g + 0.6299787016738222 * b
      );
      let res = {
        mode: "oklab",
        l: 0.210454268309314 * L + 0.7936177747023054 * M - 0.0040720430116193 * S,
        a: 1.9779985324311684 * L - 2.42859224204858 * M + 0.450593709617411 * S,
        b: 0.0259040424655478 * L + 0.7827717124575296 * M - 0.8086757549230774 * S
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertLrgbToOklab_default = convertLrgbToOklab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertRgbToOklab.js
var convertRgbToOklab, convertRgbToOklab_default;
var init_convertRgbToOklab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertRgbToOklab.js"() {
    init_convertRgbToLrgb();
    init_convertLrgbToOklab();
    convertRgbToOklab = (rgb3) => {
      let res = convertLrgbToOklab_default(convertRgbToLrgb_default(rgb3));
      if (rgb3.r === rgb3.b && rgb3.b === rgb3.g) {
        res.a = res.b = 0;
      }
      return res;
    };
    convertRgbToOklab_default = convertRgbToOklab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertOklabToLrgb.js
var convertOklabToLrgb, convertOklabToLrgb_default;
var init_convertOklabToLrgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertOklabToLrgb.js"() {
    convertOklabToLrgb = ({ l, a, b, alpha }) => {
      if (l === void 0) l = 0;
      if (a === void 0) a = 0;
      if (b === void 0) b = 0;
      let L = Math.pow(l + 0.3963377773761749 * a + 0.2158037573099136 * b, 3);
      let M = Math.pow(l - 0.1055613458156586 * a - 0.0638541728258133 * b, 3);
      let S = Math.pow(l - 0.0894841775298119 * a - 1.2914855480194092 * b, 3);
      let res = {
        mode: "lrgb",
        r: 4.076741636075957 * L - 3.3077115392580616 * M + 0.2309699031821044 * S,
        g: -1.2684379732850317 * L + 2.6097573492876887 * M - 0.3413193760026573 * S,
        b: -0.0041960761386756 * L - 0.7034186179359362 * M + 1.7076146940746117 * S
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertOklabToLrgb_default = convertOklabToLrgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertOklabToRgb.js
var convertOklabToRgb, convertOklabToRgb_default;
var init_convertOklabToRgb = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/convertOklabToRgb.js"() {
    init_convertLrgbToRgb();
    init_convertOklabToLrgb();
    convertOklabToRgb = (c2) => convertLrgbToRgb_default(convertOklabToLrgb_default(c2));
    convertOklabToRgb_default = convertOklabToRgb;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/parseOklab.js
function parseOklab(color, parsed) {
  if (!parsed || parsed[0] !== "oklab") {
    return void 0;
  }
  const res = { mode: "oklab" };
  const [, l, a, b, alpha] = parsed;
  if (l.type === Tok.Hue || a.type === Tok.Hue || b.type === Tok.Hue) {
    return void 0;
  }
  if (l.type !== Tok.None) {
    res.l = Math.min(
      Math.max(0, l.type === Tok.Number ? l.value : l.value / 100),
      1
    );
  }
  if (a.type !== Tok.None) {
    res.a = a.type === Tok.Number ? a.value : a.value * 0.4 / 100;
  }
  if (b.type !== Tok.None) {
    res.b = b.type === Tok.Number ? b.value : b.value * 0.4 / 100;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseOklab_default;
var init_parseOklab = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/parseOklab.js"() {
    init_parse();
    parseOklab_default = parseOklab;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/definition.js
var definition11, definition_default11;
var init_definition11 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklab/definition.js"() {
    init_convertOklabToLrgb();
    init_convertLrgbToOklab();
    init_convertRgbToOklab();
    init_convertOklabToRgb();
    init_parseOklab();
    init_definition6();
    definition11 = {
      ...definition_default6,
      mode: "oklab",
      toMode: {
        lrgb: convertOklabToLrgb_default,
        rgb: convertOklabToRgb_default
      },
      fromMode: {
        lrgb: convertLrgbToOklab_default,
        rgb: convertRgbToOklab_default
      },
      ranges: {
        l: [0, 1],
        a: [-0.4, 0.4],
        b: [-0.4, 0.4]
      },
      parse: [parseOklab_default],
      serialize: (c2) => `oklab(${c2.l !== void 0 ? c2.l : "none"} ${c2.a !== void 0 ? c2.a : "none"} ${c2.b !== void 0 ? c2.b : "none"}${c2.alpha < 1 ? ` / ${c2.alpha}` : ""})`
    };
    definition_default11 = definition11;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklch/parseOklch.js
function parseOklch(color, parsed) {
  if (!parsed || parsed[0] !== "oklch") {
    return void 0;
  }
  const res = { mode: "oklch" };
  const [, l, c2, h, alpha] = parsed;
  if (l.type !== Tok.None) {
    if (l.type === Tok.Hue) {
      return void 0;
    }
    res.l = Math.min(
      Math.max(0, l.type === Tok.Number ? l.value : l.value / 100),
      1
    );
  }
  if (c2.type !== Tok.None) {
    res.c = Math.max(
      0,
      c2.type === Tok.Number ? c2.value : c2.value * 0.4 / 100
    );
  }
  if (h.type !== Tok.None) {
    if (h.type === Tok.Percentage) {
      return void 0;
    }
    res.h = h.value;
  }
  if (alpha.type !== Tok.None) {
    res.alpha = Math.min(
      1,
      Math.max(
        0,
        alpha.type === Tok.Number ? alpha.value : alpha.value / 100
      )
    );
  }
  return res;
}
var parseOklch_default;
var init_parseOklch = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklch/parseOklch.js"() {
    init_parse();
    parseOklch_default = parseOklch;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklch/definition.js
var definition12, definition_default12;
var init_definition12 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/oklch/definition.js"() {
    init_definition8();
    init_convertLabToLch();
    init_convertLchToLab();
    init_convertOklabToRgb();
    init_convertRgbToOklab();
    init_parseOklch();
    definition12 = {
      ...definition_default8,
      mode: "oklch",
      toMode: {
        oklab: (c2) => convertLchToLab_default(c2, "oklab"),
        rgb: (c2) => convertOklabToRgb_default(convertLchToLab_default(c2, "oklab"))
      },
      fromMode: {
        rgb: (c2) => convertLabToLch_default(convertRgbToOklab_default(c2), "oklch"),
        oklab: (c2) => convertLabToLch_default(c2, "oklch")
      },
      parse: [parseOklch_default],
      serialize: (c2) => `oklch(${c2.l !== void 0 ? c2.l : "none"} ${c2.c !== void 0 ? c2.c : "none"} ${c2.h !== void 0 ? c2.h : "none"}${c2.alpha < 1 ? ` / ${c2.alpha}` : ""})`,
      ranges: {
        l: [0, 1],
        c: [0, 0.4],
        h: [0, 360]
      }
    };
    definition_default12 = definition12;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/p3/convertP3ToXyz65.js
var convertP3ToXyz65, convertP3ToXyz65_default;
var init_convertP3ToXyz65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/p3/convertP3ToXyz65.js"() {
    init_convertRgbToLrgb();
    convertP3ToXyz65 = (rgb3) => {
      let { r: r2, g, b, alpha } = convertRgbToLrgb_default(rgb3);
      let res = {
        mode: "xyz65",
        x: 0.486570948648216 * r2 + 0.265667693169093 * g + 0.1982172852343625 * b,
        y: 0.2289745640697487 * r2 + 0.6917385218365062 * g + 0.079286914093745 * b,
        z: 0 * r2 + 0.0451133818589026 * g + 1.043944368900976 * b
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertP3ToXyz65_default = convertP3ToXyz65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/p3/convertXyz65ToP3.js
var convertXyz65ToP3, convertXyz65ToP3_default;
var init_convertXyz65ToP3 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/p3/convertXyz65ToP3.js"() {
    init_convertLrgbToRgb();
    convertXyz65ToP3 = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = convertLrgbToRgb_default(
        {
          r: x * 2.4934969119414263 - y * 0.9313836179191242 - 0.402710784450717 * z,
          g: x * -0.8294889695615749 + y * 1.7626640603183465 + 0.0236246858419436 * z,
          b: x * 0.0358458302437845 - y * 0.0761723892680418 + 0.9568845240076871 * z
        },
        "p3"
      );
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz65ToP3_default = convertXyz65ToP3;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/p3/definition.js
var definition13, definition_default13;
var init_definition13 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/p3/definition.js"() {
    init_definition();
    init_convertP3ToXyz65();
    init_convertXyz65ToP3();
    init_convertRgbToXyz65();
    init_convertXyz65ToRgb();
    definition13 = {
      ...definition_default,
      mode: "p3",
      parse: ["display-p3"],
      serialize: "display-p3",
      fromMode: {
        rgb: (color) => convertXyz65ToP3_default(convertRgbToXyz65_default(color)),
        xyz65: convertXyz65ToP3_default
      },
      toMode: {
        rgb: (color) => convertXyz65ToRgb_default(convertP3ToXyz65_default(color)),
        xyz65: convertP3ToXyz65_default
      }
    };
    definition_default13 = definition13;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/prophoto/convertXyz50ToProphoto.js
var gamma2, convertXyz50ToProphoto, convertXyz50ToProphoto_default;
var init_convertXyz50ToProphoto = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/prophoto/convertXyz50ToProphoto.js"() {
    gamma2 = (v) => {
      let abs = Math.abs(v);
      if (abs >= 1 / 512) {
        return Math.sign(v) * Math.pow(abs, 1 / 1.8);
      }
      return 16 * v;
    };
    convertXyz50ToProphoto = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = {
        mode: "prophoto",
        r: gamma2(
          x * 1.3457868816471585 - y * 0.2555720873797946 - 0.0511018649755453 * z
        ),
        g: gamma2(
          x * -0.5446307051249019 + y * 1.5082477428451466 + 0.0205274474364214 * z
        ),
        b: gamma2(x * 0 + y * 0 + 1.2119675456389452 * z)
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz50ToProphoto_default = convertXyz50ToProphoto;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/prophoto/convertProphotoToXyz50.js
var linearize2, convertProphotoToXyz50, convertProphotoToXyz50_default;
var init_convertProphotoToXyz50 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/prophoto/convertProphotoToXyz50.js"() {
    linearize2 = (v = 0) => {
      let abs = Math.abs(v);
      if (abs >= 16 / 512) {
        return Math.sign(v) * Math.pow(abs, 1.8);
      }
      return v / 16;
    };
    convertProphotoToXyz50 = (prophoto2) => {
      let r2 = linearize2(prophoto2.r);
      let g = linearize2(prophoto2.g);
      let b = linearize2(prophoto2.b);
      let res = {
        mode: "xyz50",
        x: 0.7977666449006423 * r2 + 0.1351812974005331 * g + 0.0313477341283922 * b,
        y: 0.2880748288194013 * r2 + 0.7118352342418731 * g + 899369387256e-16 * b,
        z: 0 * r2 + 0 * g + 0.8251046025104602 * b
      };
      if (prophoto2.alpha !== void 0) {
        res.alpha = prophoto2.alpha;
      }
      return res;
    };
    convertProphotoToXyz50_default = convertProphotoToXyz50;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/prophoto/definition.js
var definition14, definition_default14;
var init_definition14 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/prophoto/definition.js"() {
    init_definition();
    init_convertXyz50ToProphoto();
    init_convertProphotoToXyz50();
    init_convertXyz50ToRgb();
    init_convertRgbToXyz50();
    definition14 = {
      ...definition_default,
      mode: "prophoto",
      parse: ["prophoto-rgb"],
      serialize: "prophoto-rgb",
      fromMode: {
        xyz50: convertXyz50ToProphoto_default,
        rgb: (color) => convertXyz50ToProphoto_default(convertRgbToXyz50_default(color))
      },
      toMode: {
        xyz50: convertProphotoToXyz50_default,
        rgb: (color) => convertXyz50ToRgb_default(convertProphotoToXyz50_default(color))
      }
    };
    definition_default14 = definition14;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rec2020/convertXyz65ToRec2020.js
var \u03B1, \u03B2, gamma3, convertXyz65ToRec2020, convertXyz65ToRec2020_default;
var init_convertXyz65ToRec2020 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rec2020/convertXyz65ToRec2020.js"() {
    \u03B1 = 1.09929682680944;
    \u03B2 = 0.018053968510807;
    gamma3 = (v) => {
      const abs = Math.abs(v);
      if (abs > \u03B2) {
        return (Math.sign(v) || 1) * (\u03B1 * Math.pow(abs, 0.45) - (\u03B1 - 1));
      }
      return 4.5 * v;
    };
    convertXyz65ToRec2020 = ({ x, y, z, alpha }) => {
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = {
        mode: "rec2020",
        r: gamma3(
          x * 1.7166511879712683 - y * 0.3556707837763925 - 0.2533662813736599 * z
        ),
        g: gamma3(
          x * -0.6666843518324893 + y * 1.6164812366349395 + 0.0157685458139111 * z
        ),
        b: gamma3(
          x * 0.0176398574453108 - y * 0.0427706132578085 + 0.9421031212354739 * z
        )
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz65ToRec2020_default = convertXyz65ToRec2020;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rec2020/convertRec2020ToXyz65.js
var \u03B12, \u03B22, linearize3, convertRec2020ToXyz65, convertRec2020ToXyz65_default;
var init_convertRec2020ToXyz65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rec2020/convertRec2020ToXyz65.js"() {
    \u03B12 = 1.09929682680944;
    \u03B22 = 0.018053968510807;
    linearize3 = (v = 0) => {
      let abs = Math.abs(v);
      if (abs < \u03B22 * 4.5) {
        return v / 4.5;
      }
      return (Math.sign(v) || 1) * Math.pow((abs + \u03B12 - 1) / \u03B12, 1 / 0.45);
    };
    convertRec2020ToXyz65 = (rec20202) => {
      let r2 = linearize3(rec20202.r);
      let g = linearize3(rec20202.g);
      let b = linearize3(rec20202.b);
      let res = {
        mode: "xyz65",
        x: 0.6369580483012911 * r2 + 0.1446169035862083 * g + 0.1688809751641721 * b,
        y: 0.262700212011267 * r2 + 0.6779980715188708 * g + 0.059301716469862 * b,
        z: 0 * r2 + 0.0280726930490874 * g + 1.0609850577107909 * b
      };
      if (rec20202.alpha !== void 0) {
        res.alpha = rec20202.alpha;
      }
      return res;
    };
    convertRec2020ToXyz65_default = convertRec2020ToXyz65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rec2020/definition.js
var definition15, definition_default15;
var init_definition15 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/rec2020/definition.js"() {
    init_definition();
    init_convertXyz65ToRec2020();
    init_convertRec2020ToXyz65();
    init_convertRgbToXyz65();
    init_convertXyz65ToRgb();
    definition15 = {
      ...definition_default,
      mode: "rec2020",
      fromMode: {
        xyz65: convertXyz65ToRec2020_default,
        rgb: (color) => convertXyz65ToRec2020_default(convertRgbToXyz65_default(color))
      },
      toMode: {
        xyz65: convertRec2020ToXyz65_default,
        rgb: (color) => convertXyz65ToRgb_default(convertRec2020ToXyz65_default(color))
      },
      parse: ["rec2020"],
      serialize: "rec2020"
    };
    definition_default15 = definition15;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/definition.js
var definition16, definition_default16;
var init_definition16 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz50/definition.js"() {
    init_convertXyz50ToRgb();
    init_convertXyz50ToLab();
    init_convertRgbToXyz50();
    init_convertLabToXyz50();
    init_linear();
    init_alpha();
    definition16 = {
      mode: "xyz50",
      parse: ["xyz-d50"],
      serialize: "xyz-d50",
      toMode: {
        rgb: convertXyz50ToRgb_default,
        lab: convertXyz50ToLab_default
      },
      fromMode: {
        rgb: convertRgbToXyz50_default,
        lab: convertLabToXyz50_default
      },
      channels: ["x", "y", "z", "alpha"],
      ranges: {
        x: [0, 0.964],
        y: [0, 0.999],
        z: [0, 0.825]
      },
      interpolate: {
        x: interpolatorLinear,
        y: interpolatorLinear,
        z: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      }
    };
    definition_default16 = definition16;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertXyz65ToXyz50.js
var convertXyz65ToXyz50, convertXyz65ToXyz50_default;
var init_convertXyz65ToXyz50 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertXyz65ToXyz50.js"() {
    convertXyz65ToXyz50 = (xyz652) => {
      let { x, y, z, alpha } = xyz652;
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = {
        mode: "xyz50",
        x: 1.0479298208405488 * x + 0.0229467933410191 * y - 0.0501922295431356 * z,
        y: 0.0296278156881593 * x + 0.990434484573249 * y - 0.0170738250293851 * z,
        z: -0.0092430581525912 * x + 0.0150551448965779 * y + 0.7518742899580008 * z
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz65ToXyz50_default = convertXyz65ToXyz50;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertXyz50ToXyz65.js
var convertXyz50ToXyz65, convertXyz50ToXyz65_default;
var init_convertXyz50ToXyz65 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/convertXyz50ToXyz65.js"() {
    convertXyz50ToXyz65 = (xyz502) => {
      let { x, y, z, alpha } = xyz502;
      if (x === void 0) x = 0;
      if (y === void 0) y = 0;
      if (z === void 0) z = 0;
      let res = {
        mode: "xyz65",
        x: 0.9554734527042182 * x - 0.0230985368742614 * y + 0.0632593086610217 * z,
        y: -0.0283697069632081 * x + 1.0099954580058226 * y + 0.021041398966943 * z,
        z: 0.0123140016883199 * x - 0.0205076964334779 * y + 1.3303659366080753 * z
      };
      if (alpha !== void 0) {
        res.alpha = alpha;
      }
      return res;
    };
    convertXyz50ToXyz65_default = convertXyz50ToXyz65;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/definition.js
var definition17, definition_default17;
var init_definition17 = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/xyz65/definition.js"() {
    init_convertXyz65ToRgb();
    init_convertRgbToXyz65();
    init_convertXyz65ToXyz50();
    init_convertXyz50ToXyz65();
    init_linear();
    init_alpha();
    definition17 = {
      mode: "xyz65",
      toMode: {
        rgb: convertXyz65ToRgb_default,
        xyz50: convertXyz65ToXyz50_default
      },
      fromMode: {
        rgb: convertRgbToXyz65_default,
        xyz50: convertXyz50ToXyz65_default
      },
      ranges: {
        x: [0, 0.95],
        y: [0, 1],
        z: [0, 1.088]
      },
      channels: ["x", "y", "z", "alpha"],
      parse: ["xyz", "xyz-d65"],
      serialize: "xyz-d65",
      interpolate: {
        x: interpolatorLinear,
        y: interpolatorLinear,
        z: interpolatorLinear,
        alpha: { use: interpolatorLinear, fixup: fixupAlpha }
      }
    };
    definition_default17 = definition17;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/round.js
var r, round, round_default;
var init_round = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/round.js"() {
    r = (value, precision) => Math.round(value * (precision = Math.pow(10, precision))) / precision;
    round = (precision = 4) => (value) => typeof value === "number" ? r(value, precision) : value;
    round_default = round;
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/formatter.js
var twoDecimals, clamp, fixup, rgb, hsl, serializeHex, formatHex;
var init_formatter = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/formatter.js"() {
    init_converter();
    init_round();
    twoDecimals = round_default(2);
    clamp = (value) => Math.max(0, Math.min(1, value || 0));
    fixup = (value) => Math.round(clamp(value) * 255);
    rgb = converter_default("rgb");
    hsl = converter_default("hsl");
    serializeHex = (color) => {
      if (color === void 0) {
        return void 0;
      }
      let r2 = fixup(color.r);
      let g = fixup(color.g);
      let b = fixup(color.b);
      return "#" + (1 << 24 | r2 << 16 | g << 8 | b).toString(16).slice(1);
    };
    formatHex = (c2) => serializeHex(rgb(c2));
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/index-fn.js
var init_index_fn = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/index-fn.js"() {
    init_formatter();
  }
});

// ../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/bootstrap/css.js
var a98, hsl2, hsv, hwb, lab, lab65, lch, lch65, lrgb, oklab, oklch, p3, prophoto, rec2020, rgb2, xyz50, xyz65;
var init_css = __esm({
  "../../../eaglekit/node_modules/.pnpm/culori@4.0.2/node_modules/culori/src/bootstrap/css.js"() {
    init_definition2();
    init_definition3();
    init_definition4();
    init_definition5();
    init_definition6();
    init_definition7();
    init_definition8();
    init_definition9();
    init_definition10();
    init_definition11();
    init_definition12();
    init_definition13();
    init_definition14();
    init_definition15();
    init_definition();
    init_definition16();
    init_definition17();
    init_modes();
    a98 = useMode(definition_default2);
    hsl2 = useMode(definition_default3);
    hsv = useMode(definition_default4);
    hwb = useMode(definition_default5);
    lab = useMode(definition_default6);
    lab65 = useMode(definition_default7);
    lch = useMode(definition_default8);
    lch65 = useMode(definition_default9);
    lrgb = useMode(definition_default10);
    oklab = useMode(definition_default11);
    oklch = useMode(definition_default12);
    p3 = useMode(definition_default13);
    prophoto = useMode(definition_default14);
    rec2020 = useMode(definition_default15);
    rgb2 = useMode(definition_default);
    xyz50 = useMode(definition_default16);
    xyz65 = useMode(definition_default17);
  }
});

// ../../../eaglekit/src/lib/strings.ts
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
var DEFAULT_LOCALE, NAMESPACE, translations, declared, namespaces, active;
var init_strings = __esm({
  "../../../eaglekit/src/lib/strings.ts"() {
    "use strict";
    DEFAULT_LOCALE = "en";
    NAMESPACE = /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/;
    translations = /* @__PURE__ */ new Map();
    declared = /* @__PURE__ */ new WeakMap();
    namespaces = /* @__PURE__ */ new Set();
    active = DEFAULT_LOCALE;
  }
});

// ../../../eaglekit/src/lib/errors.ts
var ToolError;
var init_errors = __esm({
  "../../../eaglekit/src/lib/errors.ts"() {
    "use strict";
    ToolError = class extends Error {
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
  }
});

// ../../../eaglekit/src/tools/design/color-temperature-converter/logic.ts
init_index_fn();
init_css();
init_errors();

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

// ../../../eaglekit/src/tools/design/color-temperature-converter/logic.ts
init_strings();

// ../../../eaglekit/src/tools/design/color-temperature-converter/strings.ts
init_strings();
var s = defineStrings("design/color-temperature-converter", {
  formTitle: "Temperature",
  resultTitle: "Color",
  kelvin: "Color temperature",
  kelvinUnit: "K",
  locus: "Light source",
  planck: "Black body",
  daylight: "Daylight",
  locusHelp: "Black body follows a glowing filament (1667 to 25000 K). Daylight follows the CIE D series, where 6504 K is the D65 white of sRGB (4000 to 25000 K).",
  enterKelvin: "Enter a temperature in kelvin.",
  outOfRangePlanck: (min, max) => `The black-body formula covers ${min} to ${max} K. Enter a temperature in that range.`,
  outOfRangeDaylight: (min, max) => `The daylight formula covers ${min} to ${max} K. Enter a temperature in that range, or switch to Black body for warmer light.`,
  hex: "HEX",
  rgb: "RGB",
  xy: "CIE 1931 x, y",
  xyValue: (x, y) => `${x}, ${y}`,
  mired: "Mired",
  miredHint: "One million divided by the temperature, used for lighting gels and filters.",
  summary: (kelvin, hex2, kind) => `${kelvin} K is about ${hex2}: ${kind}`,
  candle: "candle and fire light.",
  warm: "warm white, like household bulbs.",
  neutral: "neutral white, like halogen and office light.",
  daylightLike: "daylight white.",
  cool: "cool, bluish light, like shade or an overcast sky.",
  clipped: "This light is more saturated than sRGB can show, so the color shown is the nearest one sRGB can display.",
  brightnessNote: "The color is scaled so its strongest channel is full. A temperature fixes the tint of a light, not how bright it is.",
  swatch: "Swatch",
  swatchOf: (kelvin, hex2) => `Swatch of ${kelvin} K light, ${hex2}`,
  stripTitle: "Temperatures to compare",
  stripHint: "Choose one to use it.",
  stripItem: (kelvin) => `${kelvin} K`,
  stripItemHex: (hex2) => `, color ${hex2}`,
  current: "Current"
});

// ../../../eaglekit/src/tools/design/color-temperature-converter/logic.ts
var RANGE = {
  planck: { min: 1667, max: 25e3 },
  daylight: { min: 4e3, max: 25e3 }
};
function chromaticity(kelvin, locus) {
  const t = kelvin;
  const t2 = t * t;
  const t3 = t2 * t;
  if (locus === "daylight") {
    const x4 = t <= 7e3 ? -4607e6 / t3 + 2967800 / t2 + 99.11 / t + 0.244063 : -20064e5 / t3 + 1901800 / t2 + 247.48 / t + 0.23704;
    return { x: x4, y: -3 * x4 * x4 + 2.87 * x4 - 0.275 };
  }
  const x = t <= 4e3 ? -266123900 / t3 - 234358.9 / t2 + 877.6956 / t + 0.17991 : -3025846900 / t3 + 21070379e-1 / t2 + 222.6347 / t + 0.24039;
  const x2 = x * x;
  const x3 = x2 * x;
  const y = t <= 2222 ? -1.1063814 * x3 - 1.3481102 * x2 + 2.18555832 * x - 0.20219683 : t <= 4e3 ? -0.9549476 * x3 - 1.37418593 * x2 + 2.09137015 * x - 0.16748867 : 3.081758 * x3 - 5.8733867 * x2 + 3.75112997 * x - 0.37001483;
  return { x, y };
}
function temperatureToColor(kelvin, locus) {
  if (!Number.isFinite(kelvin)) throw new ToolError(s.enterKelvin);
  const range = RANGE[locus];
  if (kelvin < range.min || kelvin > range.max) {
    throw new ToolError(
      locus === "planck" ? s.outOfRangePlanck(range.min, range.max) : s.outOfRangeDaylight(range.min, range.max)
    );
  }
  const { x, y } = chromaticity(kelvin, locus);
  const linear = lrgb({ mode: "xyz65", x: x / y, y: 1, z: (1 - x - y) / y });
  const channels = [linear.r, linear.g, linear.b];
  const clipped = channels.some((v) => v < -1e-9);
  const positive = channels.map((v) => Math.max(0, v));
  const top = Math.max(...positive);
  const [r2, g, b] = positive.map((v) => v / top);
  const encoded = rgb2({ mode: "lrgb", r: r2, g, b });
  const to8 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  const rgb3 = [to8(encoded.r), to8(encoded.g), to8(encoded.b)];
  return {
    kelvin,
    x,
    y,
    rgb: rgb3,
    hex: formatHex({ mode: "rgb", r: rgb3[0] / 255, g: rgb3[1] / 255, b: rgb3[2] / 255 }),
    clipped
  };
}
function describe(kelvin) {
  if (kelvin < 2e3) return s.candle;
  if (kelvin < 3200) return s.warm;
  if (kelvin < 4500) return s.neutral;
  if (kelvin < 7e3) return s.daylightLike;
  return s.cool;
}
function calculate(inputs) {
  const light = temperatureToColor(inputs.kelvin, inputs.locus);
  const kelvin = formatNumber(inputs.kelvin, 0);
  const [r2, g, b] = light.rgb;
  return {
    summary: { tone: "neutral", text: s.summary(kelvin, light.hex, describe(inputs.kelvin)) },
    sections: [
      { kind: "stats", stats: [{ label: s.hex, value: light.hex, hint: describe(inputs.kelvin) }] },
      {
        kind: "rows",
        rows: [
          { label: s.hex, value: light.hex, mono: true, copy: true },
          { label: s.rgb, value: code`rgb(${r2} ${g} ${b})`, mono: true, copy: true },
          {
            label: s.xy,
            value: s.xyValue(formatNumber(light.x, 4), formatNumber(light.y, 4)),
            mono: true
          },
          {
            label: s.mired,
            value: formatNumber(1e6 / inputs.kelvin, 1),
            mono: true,
            hint: s.miredHint
          }
        ]
      },
      ...light.clipped ? [{ kind: "note", tone: "warn", text: s.clipped }] : [],
      { kind: "note", tone: "neutral", text: s.brightnessNote }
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

// ../../../eaglekit/src/tools/design/color-temperature-converter/options.ts
var fields = {
  kelvin: field.number(s.kelvin, 6500, { min: 1e3, max: 4e4, step: 100, unit: s.kelvinUnit }),
  locus: field.segmented(s.locus, { planck: s.planck, daylight: s.daylight }, "planck", {
    help: s.locusHelp
  })
};

// ../../.jellykit-build/entry-design.mjs
var REG = {};
REG["color-temperature-converter"] = { run: (input) => calculate(input), fields };
var TOOLS = REG;
var SLUGS = ["color-temperature-converter"];
export {
  SLUGS,
  TOOLS
};
