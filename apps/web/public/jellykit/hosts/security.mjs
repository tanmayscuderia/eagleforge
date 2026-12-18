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

// ../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/_u64.js
function fromBig(n, le = false) {
  if (le)
    return { h: Number(n & U32_MASK64), l: Number(n >> _32n & U32_MASK64) };
  return { h: Number(n >> _32n & U32_MASK64) | 0, l: Number(n & U32_MASK64) | 0 };
}
function split(lst, le = false) {
  const len = lst.length;
  let Ah = new Uint32Array(len);
  let Al = new Uint32Array(len);
  for (let i = 0; i < len; i++) {
    const { h, l } = fromBig(lst[i], le);
    [Ah[i], Al[i]] = [h, l];
  }
  return [Ah, Al];
}
function setU64FromNum(view2, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view2.setUint32(byteOffset, isLE ? l : h, isLE);
  view2.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}
function add(Ah, Al, Bh, Bl) {
  const l = (Al >>> 0) + (Bl >>> 0);
  return { h: Ah + Bh + (l / 2 ** 32 | 0) | 0, l: l | 0 };
}
var U32_MASK64, _32n, fromNumH, fromNumL, shrSH, shrSL, rotrSH, rotrSL, rotrBH, rotrBL, add3L, add3H, add4L, add4H, add5L, add5H;
var init_u64 = __esm({
  "../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/_u64.js"() {
    U32_MASK64 = /* @__PURE__ */ (() => BigInt(2 ** 32 - 1))();
    _32n = /* @__PURE__ */ BigInt(32);
    fromNumH = (n) => n / 2 ** 32 | 0;
    fromNumL = (n) => n >>> 0;
    shrSH = (h, _l, s7) => h >>> s7;
    shrSL = (h, l, s7) => h << 32 - s7 | l >>> s7;
    rotrSH = (h, l, s7) => h >>> s7 | l << 32 - s7;
    rotrSL = (h, l, s7) => h << 32 - s7 | l >>> s7;
    rotrBH = (h, l, s7) => h << 64 - s7 | l >>> s7 - 32;
    rotrBL = (h, l, s7) => h >>> s7 - 32 | l << 64 - s7;
    add3L = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
    add3H = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
    add4L = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
    add4H = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
    add5L = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
    add5H = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;
  }
});

// ../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
function checkOpts(defaults, opts, title = "opts") {
  aopts(defaults, "defaults");
  if (opts !== void 0)
    aopts(opts, title);
  const merged = Object.assign(/* @__PURE__ */ Object.create(null), defaults, opts);
  return merged;
}
function createHasher(hashCons, info = {}) {
  if (typeof hashCons !== "function")
    throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
  info = checkOpts({}, info, "info");
  const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
var atitle, aobject, aopts, oidNist;
var init_utils = __esm({
  "../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/utils.js"() {
    atitle = (title) => title ? `"${title}" ` : "";
    aobject = (value, label) => {
      if (value === null || typeof value !== "object" || Array.isArray(value))
        throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
    };
    aopts = (value, label) => {
      aobject(value, label);
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null)
        throw new TypeError(`"${label}" expected plain object`);
      if (Object.hasOwn(value, "__proto__"))
        throw new TypeError(`"${label}.__proto__" is not allowed`);
    };
    oidNist = (suffix) => ({
      // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
      // Larger suffix values would need base-128 OID encoding and a different length byte.
      oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
    });
  }
});

// ../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/_md.js
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD, SHA256_IV, SHA224_IV, SHA384_IV, SHA512_IV;
var init_md = __esm({
  "../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/_md.js"() {
    init_u64();
    init_utils();
    HashMD = class {
      blockLen;
      outputLen;
      canXOF = false;
      padOffset;
      isLE;
      // For partial updates less than block size
      buffer;
      view;
      finished = false;
      length = 0;
      pos = 0;
      destroyed = false;
      constructor(blockLen, outputLen, padOffset, isLE) {
        this.blockLen = blockLen;
        this.outputLen = outputLen;
        this.padOffset = padOffset;
        this.isLE = isLE;
        this.buffer = new Uint8Array(blockLen);
        this.view = createView(this.buffer);
      }
      update(data) {
        aexists(this);
        abytes(data);
        const { view: view2, buffer, blockLen } = this;
        const len = data.length;
        let processed = false;
        for (let pos = 0; pos < len; ) {
          const take = Math.min(blockLen - this.pos, len - pos);
          if (take === blockLen) {
            const dataView = createView(data);
            for (; blockLen <= len - pos; pos += blockLen)
              this.process(dataView, pos);
            processed = true;
            continue;
          }
          buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
          this.pos += take;
          pos += take;
          if (this.pos === blockLen) {
            this.process(view2, 0);
            this.pos = 0;
            processed = true;
          }
        }
        this.length += data.length;
        if (processed)
          this.roundClean();
        return this;
      }
      digestInto(out) {
        aexists(this);
        aoutput(out, this);
        this.finished = true;
        const { buffer, view: view2, blockLen, isLE } = this;
        let { pos } = this;
        buffer[pos++] = 128;
        buffer.fill(0, pos);
        if (this.padOffset > blockLen - pos) {
          this.process(view2, 0);
          buffer.fill(0);
        }
        setU64FromNum(view2, blockLen - 8, this.length * 8, isLE);
        this.process(view2, 0);
        this.roundClean();
        const oview = out === buffer ? view2 : createView(out);
        const len = this.outputLen;
        const outLen = len / 4;
        const state = this.get();
        if (len % 4 || outLen > state.length)
          throw new Error("invalid outputLen");
        for (let i = 0; i < outLen; i++)
          oview.setUint32(4 * i, state[i], isLE);
      }
      digest() {
        const { buffer, outputLen } = this;
        this.digestInto(buffer);
        const res = buffer.slice(0, outputLen);
        this.destroy();
        return res;
      }
      _cloneIntoMeta(to) {
        const { buffer, length, finished, destroyed, pos } = this;
        to.destroyed = destroyed;
        to.finished = finished;
        to.length = length;
        to.pos = pos;
        if (pos)
          to.buffer.set(buffer);
        return to;
      }
      clone() {
        return this._cloneInto();
      }
    };
    SHA256_IV = /* @__PURE__ */ Uint32Array.from([
      1779033703,
      3144134277,
      1013904242,
      2773480762,
      1359893119,
      2600822924,
      528734635,
      1541459225
    ]);
    SHA224_IV = /* @__PURE__ */ Uint32Array.from([
      3238371032,
      914150663,
      812702999,
      4144912697,
      4290775857,
      1750603025,
      1694076839,
      3204075428
    ]);
    SHA384_IV = /* @__PURE__ */ Uint32Array.from([
      3418070365,
      3238371032,
      1654270250,
      914150663,
      2438529370,
      812702999,
      355462360,
      4144912697,
      1731405415,
      4290775857,
      2394180231,
      1750603025,
      3675008525,
      1694076839,
      1203062813,
      3204075428
    ]);
    SHA512_IV = /* @__PURE__ */ Uint32Array.from([
      1779033703,
      4089235720,
      3144134277,
      2227873595,
      1013904242,
      4271175723,
      2773480762,
      1595750129,
      1359893119,
      2917565137,
      2600822924,
      725511199,
      528734635,
      4215389547,
      1541459225,
      327033209
    ]);
  }
});

// ../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/sha2.js
var sha2_exports = {};
__export(sha2_exports, {
  _SHA224: () => _SHA224,
  _SHA256: () => _SHA256,
  _SHA384: () => _SHA384,
  _SHA512: () => _SHA512,
  _SHA512_224: () => _SHA512_224,
  _SHA512_256: () => _SHA512_256,
  sha224: () => sha224,
  sha256: () => sha256,
  sha384: () => sha384,
  sha512: () => sha512,
  sha512_224: () => sha512_224,
  sha512_256: () => sha512_256
});
var SHA256_K, SHA256_W, SHA2_32B, _SHA256, _SHA224, K512, SHA512_Kh, SHA512_Kl, SHA512_W_H, SHA512_W_L, SHA2_64B, _SHA512, _SHA384, T224_IV, T256_IV, _SHA512_224, _SHA512_256, sha256, sha224, sha512, sha384, sha512_256, sha512_224;
var init_sha2 = __esm({
  "../../../eaglekit/node_modules/.pnpm/@noble+hashes@2.4.0/node_modules/@noble/hashes/sha2.js"() {
    init_md();
    init_u64();
    init_utils();
    SHA256_K = /* @__PURE__ */ Uint32Array.from([
      1116352408,
      1899447441,
      3049323471,
      3921009573,
      961987163,
      1508970993,
      2453635748,
      2870763221,
      3624381080,
      310598401,
      607225278,
      1426881987,
      1925078388,
      2162078206,
      2614888103,
      3248222580,
      3835390401,
      4022224774,
      264347078,
      604807628,
      770255983,
      1249150122,
      1555081692,
      1996064986,
      2554220882,
      2821834349,
      2952996808,
      3210313671,
      3336571891,
      3584528711,
      113926993,
      338241895,
      666307205,
      773529912,
      1294757372,
      1396182291,
      1695183700,
      1986661051,
      2177026350,
      2456956037,
      2730485921,
      2820302411,
      3259730800,
      3345764771,
      3516065817,
      3600352804,
      4094571909,
      275423344,
      430227734,
      506948616,
      659060556,
      883997877,
      958139571,
      1322822218,
      1537002063,
      1747873779,
      1955562222,
      2024104815,
      2227730452,
      2361852424,
      2428436474,
      2756734187,
      3204031479,
      3329325298
    ]);
    SHA256_W = /* @__PURE__ */ new Uint32Array(64);
    SHA2_32B = class extends HashMD {
      // We cannot use array here since array allows indexing by variable
      // which means optimizer/compiler cannot use registers.
      // Numeric initializers matter: starting the fields as `undefined` changes
      // V8's field representation and makes sha256 3x slower (measured).
      A = 0;
      B = 0;
      C = 0;
      D = 0;
      E = 0;
      F = 0;
      G = 0;
      H = 0;
      constructor(outputLen, IV) {
        super(64, outputLen, 8, false);
        this.A = IV[0] | 0;
        this.B = IV[1] | 0;
        this.C = IV[2] | 0;
        this.D = IV[3] | 0;
        this.E = IV[4] | 0;
        this.F = IV[5] | 0;
        this.G = IV[6] | 0;
        this.H = IV[7] | 0;
      }
      get() {
        const { A, B, C, D, E, F, G, H } = this;
        return [A, B, C, D, E, F, G, H];
      }
      // prettier-ignore
      set(A, B, C, D, E, F, G, H) {
        this.A = A | 0;
        this.B = B | 0;
        this.C = C | 0;
        this.D = D | 0;
        this.E = E | 0;
        this.F = F | 0;
        this.G = G | 0;
        this.H = H | 0;
      }
      _cloneInto(to) {
        (to ||= new this.constructor()).set(...this.get());
        return this._cloneIntoMeta(to);
      }
      process(view2, offset) {
        for (let i = 0; i < 16; i++, offset += 4)
          SHA256_W[i] = view2.getUint32(offset, false);
        for (let i = 16; i < 64; i++) {
          const W15 = SHA256_W[i - 15];
          const W2 = SHA256_W[i - 2];
          const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
          const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
          SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
        }
        let { A, B, C, D, E, F, G, H } = this;
        for (let i = 0; i < 64; i++) {
          const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
          const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
          const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
          const T2 = sigma0 + Maj(A, B, C) | 0;
          H = G;
          G = F;
          F = E;
          E = D + T1 | 0;
          D = C;
          C = B;
          B = A;
          A = T1 + T2 | 0;
        }
        A = A + this.A | 0;
        B = B + this.B | 0;
        C = C + this.C | 0;
        D = D + this.D | 0;
        E = E + this.E | 0;
        F = F + this.F | 0;
        G = G + this.G | 0;
        H = H + this.H | 0;
        this.set(A, B, C, D, E, F, G, H);
      }
      roundClean() {
        clean(SHA256_W);
      }
      destroy() {
        this.destroyed = true;
        this.set(0, 0, 0, 0, 0, 0, 0, 0);
        clean(this.buffer);
      }
    };
    _SHA256 = class extends SHA2_32B {
      constructor() {
        super(32, SHA256_IV);
      }
    };
    _SHA224 = class extends SHA2_32B {
      constructor() {
        super(28, SHA224_IV);
      }
    };
    K512 = /* @__PURE__ */ (() => split([
      "0x428a2f98d728ae22",
      "0x7137449123ef65cd",
      "0xb5c0fbcfec4d3b2f",
      "0xe9b5dba58189dbbc",
      "0x3956c25bf348b538",
      "0x59f111f1b605d019",
      "0x923f82a4af194f9b",
      "0xab1c5ed5da6d8118",
      "0xd807aa98a3030242",
      "0x12835b0145706fbe",
      "0x243185be4ee4b28c",
      "0x550c7dc3d5ffb4e2",
      "0x72be5d74f27b896f",
      "0x80deb1fe3b1696b1",
      "0x9bdc06a725c71235",
      "0xc19bf174cf692694",
      "0xe49b69c19ef14ad2",
      "0xefbe4786384f25e3",
      "0x0fc19dc68b8cd5b5",
      "0x240ca1cc77ac9c65",
      "0x2de92c6f592b0275",
      "0x4a7484aa6ea6e483",
      "0x5cb0a9dcbd41fbd4",
      "0x76f988da831153b5",
      "0x983e5152ee66dfab",
      "0xa831c66d2db43210",
      "0xb00327c898fb213f",
      "0xbf597fc7beef0ee4",
      "0xc6e00bf33da88fc2",
      "0xd5a79147930aa725",
      "0x06ca6351e003826f",
      "0x142929670a0e6e70",
      "0x27b70a8546d22ffc",
      "0x2e1b21385c26c926",
      "0x4d2c6dfc5ac42aed",
      "0x53380d139d95b3df",
      "0x650a73548baf63de",
      "0x766a0abb3c77b2a8",
      "0x81c2c92e47edaee6",
      "0x92722c851482353b",
      "0xa2bfe8a14cf10364",
      "0xa81a664bbc423001",
      "0xc24b8b70d0f89791",
      "0xc76c51a30654be30",
      "0xd192e819d6ef5218",
      "0xd69906245565a910",
      "0xf40e35855771202a",
      "0x106aa07032bbd1b8",
      "0x19a4c116b8d2d0c8",
      "0x1e376c085141ab53",
      "0x2748774cdf8eeb99",
      "0x34b0bcb5e19b48a8",
      "0x391c0cb3c5c95a63",
      "0x4ed8aa4ae3418acb",
      "0x5b9cca4f7763e373",
      "0x682e6ff3d6b2b8a3",
      "0x748f82ee5defb2fc",
      "0x78a5636f43172f60",
      "0x84c87814a1f0ab72",
      "0x8cc702081a6439ec",
      "0x90befffa23631e28",
      "0xa4506cebde82bde9",
      "0xbef9a3f7b2c67915",
      "0xc67178f2e372532b",
      "0xca273eceea26619c",
      "0xd186b8c721c0c207",
      "0xeada7dd6cde0eb1e",
      "0xf57d4f7fee6ed178",
      "0x06f067aa72176fba",
      "0x0a637dc5a2c898a6",
      "0x113f9804bef90dae",
      "0x1b710b35131c471b",
      "0x28db77f523047d84",
      "0x32caab7b40c72493",
      "0x3c9ebe0a15c9bebc",
      "0x431d67c49c100d4c",
      "0x4cc5d4becb3e42b6",
      "0x597f299cfc657e2a",
      "0x5fcb6fab3ad6faec",
      "0x6c44198c4a475817"
    ].map((n) => BigInt(n))))();
    SHA512_Kh = /* @__PURE__ */ (() => K512[0])();
    SHA512_Kl = /* @__PURE__ */ (() => K512[1])();
    SHA512_W_H = /* @__PURE__ */ new Uint32Array(80);
    SHA512_W_L = /* @__PURE__ */ new Uint32Array(80);
    SHA2_64B = class extends HashMD {
      // We cannot use array here since array allows indexing by variable
      // which means optimizer/compiler cannot use registers.
      // h -- high 32 bits, l -- low 32 bits
      // Numeric initializers matter: starting the fields as `undefined` changes
      // V8's field representation and slows hashing down (measured on sha256).
      Ah = 0;
      Al = 0;
      Bh = 0;
      Bl = 0;
      Ch = 0;
      Cl = 0;
      Dh = 0;
      Dl = 0;
      Eh = 0;
      El = 0;
      Fh = 0;
      Fl = 0;
      Gh = 0;
      Gl = 0;
      Hh = 0;
      Hl = 0;
      constructor(outputLen, IV) {
        super(128, outputLen, 16, false);
        this.Ah = IV[0] | 0;
        this.Al = IV[1] | 0;
        this.Bh = IV[2] | 0;
        this.Bl = IV[3] | 0;
        this.Ch = IV[4] | 0;
        this.Cl = IV[5] | 0;
        this.Dh = IV[6] | 0;
        this.Dl = IV[7] | 0;
        this.Eh = IV[8] | 0;
        this.El = IV[9] | 0;
        this.Fh = IV[10] | 0;
        this.Fl = IV[11] | 0;
        this.Gh = IV[12] | 0;
        this.Gl = IV[13] | 0;
        this.Hh = IV[14] | 0;
        this.Hl = IV[15] | 0;
      }
      // prettier-ignore
      get() {
        const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
        return [Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl];
      }
      // prettier-ignore
      set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
        this.Ah = Ah | 0;
        this.Al = Al | 0;
        this.Bh = Bh | 0;
        this.Bl = Bl | 0;
        this.Ch = Ch | 0;
        this.Cl = Cl | 0;
        this.Dh = Dh | 0;
        this.Dl = Dl | 0;
        this.Eh = Eh | 0;
        this.El = El | 0;
        this.Fh = Fh | 0;
        this.Fl = Fl | 0;
        this.Gh = Gh | 0;
        this.Gl = Gl | 0;
        this.Hh = Hh | 0;
        this.Hl = Hl | 0;
      }
      _cloneInto(to) {
        (to ||= new this.constructor()).set(...this.get());
        return this._cloneIntoMeta(to);
      }
      process(view2, offset) {
        for (let i = 0; i < 16; i++, offset += 4) {
          SHA512_W_H[i] = view2.getUint32(offset);
          SHA512_W_L[i] = view2.getUint32(offset += 4);
        }
        for (let i = 16; i < 80; i++) {
          const W15h = SHA512_W_H[i - 15] | 0;
          const W15l = SHA512_W_L[i - 15] | 0;
          const s0h = rotrSH(W15h, W15l, 1) ^ rotrSH(W15h, W15l, 8) ^ shrSH(W15h, W15l, 7);
          const s0l = rotrSL(W15h, W15l, 1) ^ rotrSL(W15h, W15l, 8) ^ shrSL(W15h, W15l, 7);
          const W2h = SHA512_W_H[i - 2] | 0;
          const W2l = SHA512_W_L[i - 2] | 0;
          const s1h = rotrSH(W2h, W2l, 19) ^ rotrBH(W2h, W2l, 61) ^ shrSH(W2h, W2l, 6);
          const s1l = rotrSL(W2h, W2l, 19) ^ rotrBL(W2h, W2l, 61) ^ shrSL(W2h, W2l, 6);
          const SUMl = add4L(s0l, s1l, SHA512_W_L[i - 7], SHA512_W_L[i - 16]);
          const SUMh = add4H(SUMl, s0h, s1h, SHA512_W_H[i - 7], SHA512_W_H[i - 16]);
          SHA512_W_H[i] = SUMh | 0;
          SHA512_W_L[i] = SUMl | 0;
        }
        let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
        for (let i = 0; i < 80; i++) {
          const sigma1h = rotrSH(Eh, El, 14) ^ rotrSH(Eh, El, 18) ^ rotrBH(Eh, El, 41);
          const sigma1l = rotrSL(Eh, El, 14) ^ rotrSL(Eh, El, 18) ^ rotrBL(Eh, El, 41);
          const CHIh = Eh & Fh ^ ~Eh & Gh;
          const CHIl = El & Fl ^ ~El & Gl;
          const T1ll = add5L(Hl, sigma1l, CHIl, SHA512_Kl[i], SHA512_W_L[i]);
          const T1h = add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh[i], SHA512_W_H[i]);
          const T1l = T1ll | 0;
          const sigma0h = rotrSH(Ah, Al, 28) ^ rotrBH(Ah, Al, 34) ^ rotrBH(Ah, Al, 39);
          const sigma0l = rotrSL(Ah, Al, 28) ^ rotrBL(Ah, Al, 34) ^ rotrBL(Ah, Al, 39);
          const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
          const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
          Hh = Gh | 0;
          Hl = Gl | 0;
          Gh = Fh | 0;
          Gl = Fl | 0;
          Fh = Eh | 0;
          Fl = El | 0;
          ({ h: Eh, l: El } = add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
          Dh = Ch | 0;
          Dl = Cl | 0;
          Ch = Bh | 0;
          Cl = Bl | 0;
          Bh = Ah | 0;
          Bl = Al | 0;
          const All = add3L(T1l, sigma0l, MAJl);
          Ah = add3H(All, T1h, sigma0h, MAJh);
          Al = All | 0;
        }
        ({ h: Ah, l: Al } = add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
        ({ h: Bh, l: Bl } = add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
        ({ h: Ch, l: Cl } = add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
        ({ h: Dh, l: Dl } = add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
        ({ h: Eh, l: El } = add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
        ({ h: Fh, l: Fl } = add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
        ({ h: Gh, l: Gl } = add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
        ({ h: Hh, l: Hl } = add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
        this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
      }
      roundClean() {
        clean(SHA512_W_H, SHA512_W_L);
      }
      destroy() {
        this.destroyed = true;
        clean(this.buffer);
        this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
    };
    _SHA512 = class extends SHA2_64B {
      constructor() {
        super(64, SHA512_IV);
      }
    };
    _SHA384 = class extends SHA2_64B {
      constructor() {
        super(48, SHA384_IV);
      }
    };
    T224_IV = /* @__PURE__ */ Uint32Array.from([
      2352822216,
      424955298,
      1944164710,
      2312950998,
      502970286,
      855612546,
      1738396948,
      1479516111,
      258812777,
      2077511080,
      2011393907,
      79989058,
      1067287976,
      1780299464,
      286451373,
      2446758561
    ]);
    T256_IV = /* @__PURE__ */ Uint32Array.from([
      573645204,
      4230739756,
      2673172387,
      3360449730,
      596883563,
      1867755857,
      2520282905,
      1497426621,
      2519219938,
      2827943907,
      3193839141,
      1401305490,
      721525244,
      746961066,
      246885852,
      2177182882
    ]);
    _SHA512_224 = class extends SHA2_64B {
      constructor() {
        super(28, T224_IV);
      }
    };
    _SHA512_256 = class extends SHA2_64B {
      constructor() {
        super(32, T256_IV);
      }
    };
    sha256 = /* @__PURE__ */ createHasher(
      () => new _SHA256(),
      /* @__PURE__ */ oidNist(1)
    );
    sha224 = /* @__PURE__ */ createHasher(
      () => new _SHA224(),
      /* @__PURE__ */ oidNist(4)
    );
    sha512 = /* @__PURE__ */ createHasher(
      () => new _SHA512(),
      /* @__PURE__ */ oidNist(3)
    );
    sha384 = /* @__PURE__ */ createHasher(
      () => new _SHA384(),
      /* @__PURE__ */ oidNist(2)
    );
    sha512_256 = /* @__PURE__ */ createHasher(
      () => new _SHA512_256(),
      /* @__PURE__ */ oidNist(6)
    );
    sha512_224 = /* @__PURE__ */ createHasher(
      () => new _SHA512_224(),
      /* @__PURE__ */ oidNist(5)
    );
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
function code(parts, ...values) {
  let out = parts[0] ?? "";
  for (let index = 0; index < values.length; index += 1) {
    out += String(values[index]) + (parts[index + 1] ?? "");
  }
  return out;
}

// ../../../eaglekit/src/strings/errors.ts
var s = defineStrings("lib/errors", {
  cancelled: "Cancelled",
  unexpected: "Something went wrong while processing that."
});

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
function abortError(message = s.cancelled) {
  return new DOMException(message, "AbortError");
}
function throwIfAborted(signal) {
  if (signal?.aborted) throw abortError();
}

// ../../../eaglekit/src/engines/base64/strings.ts
var s2 = defineStrings("engines/base64", {
  invalid: "That is not valid Base64.",
  badCharacter: (character) => `The character "${character}" is not part of the Base64 alphabet.`,
  misplacedPadding: 'Padding ("=") may only appear at the very end.',
  badLength: "The length is off by one character, so part of the data is missing."
});

// ../../../eaglekit/src/engines/base64/index.ts
var CHUNK = 32768;
function bytesToBase64(bytes, urlSafe = false) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK));
  }
  const standard = btoa(binary);
  return urlSafe ? standard.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : standard;
}
function base64ToBytes(text) {
  const compact = text.replace(/\s+/g, "");
  const invalid = /[^A-Za-z0-9+/\-_=]/.exec(compact);
  if (invalid) throw new ToolError(s2.invalid, { detail: s2.badCharacter(invalid[0]) });
  const unpadded = compact.replace(/=+$/, "");
  if (unpadded.includes("=")) throw new ToolError(s2.invalid, { detail: s2.misplacedPadding });
  if (unpadded.length % 4 === 1) throw new ToolError(s2.invalid, { detail: s2.badLength });
  const standard = unpadded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = standard + "=".repeat((4 - standard.length % 4) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

// ../../../eaglekit/src/engines/password-encryption/strings.ts
var s3 = defineStrings("engines/password-encryption", {
  noPassword: "Enter a password.",
  notEncrypted: "This was not made by this site\u2019s password encryption.",
  notEncryptedDetail: "Its first bytes are not the header that the encryption tools write.",
  tooShort: "This is too short to be encrypted data: part of it is missing.",
  unsupportedVersion: (version) => `This was written in format version ${version}, which this tool cannot read.`,
  unsupportedKdf: "This uses a key derivation method this tool does not know.",
  damagedHeader: "The header of this encrypted data is damaged.",
  wrongPassword: "The password is wrong, or the encrypted data has been changed.",
  wrongPasswordDetail: "Check the password, including capital letters and spaces. Encrypted data cannot be opened without the exact password.",
  damaged: "Part of the encrypted data has been changed or damaged, so it cannot be trusted.",
  truncated: "The encrypted data ends too early: part of it is missing.",
  trailing: "There is extra data after the end of the encrypted content.",
  badMetadata: "The description stored inside this encrypted data is not readable.",
  tooLarge: "This is too large to encrypt in one piece.",
  noWebCrypto: "This browser does not offer Web Crypto here, so encryption and decryption are unavailable. Open the page over HTTPS in a current browser."
});

// ../../../eaglekit/src/engines/password-encryption/index.ts
var FORMAT_VERSION = 1;
var KDF_PBKDF2_SHA256 = 1;
var DEFAULT_ITERATIONS = 6e5;
var DEFAULT_CHUNK_SIZE = 1024 * 1024;
var HEADER_BYTES = 38;
var SALT_BYTES = 16;
var TAG_BYTES = 16;
var MAGIC = Uint8Array.of(137, 69, 78, 67);
var MIN_ITERATIONS = 1e3;
var MAX_ITERATIONS = 1e7;
var MIN_CHUNK_SIZE = 1024;
var MAX_CHUNK_SIZE = 64 * 1024 * 1024;
var MAX_META_BYTES = 64 * 1024;
var MAX_RECORDS = 4294967295;
var secureRandomBytes = (length) => {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
};
function bytesSource(bytes) {
  return {
    size: bytes.length,
    read: async (offset, length) => bytes.slice(offset, offset + length)
  };
}
function blobSource(blob) {
  return {
    size: blob.size,
    read: async (offset, length) => new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer())
  };
}
function preparePassword(password) {
  if (password.length === 0) throw new ToolError(s3.noPassword);
  return new TextEncoder().encode(password.normalize("NFC"));
}
function subtle() {
  const candidate = globalThis.crypto?.subtle;
  if (!candidate) throw new ToolError(s3.noWebCrypto);
  return candidate;
}
async function deriveKeyBytes(password, salt, iterations) {
  const api = subtle();
  const material = await api.importKey("raw", preparePassword(password), "PBKDF2", false, [
    "deriveBits"
  ]);
  const bits = await api.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    256
  );
  return new Uint8Array(bits);
}
async function deriveKey(password, salt, iterations) {
  const api = subtle();
  const raw = await deriveKeyBytes(password, salt, iterations);
  try {
    return await api.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  } finally {
    raw.fill(0);
  }
}
function u32(value) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
}
function readU32(bytes, offset) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset);
}
function concat(parts) {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
function iv(prefix, index) {
  return concat([prefix, u32(index)]);
}
function aad(header, last) {
  return concat([header, Uint8Array.of(last ? 1 : 0)]);
}
function encodeMeta(meta) {
  return new TextEncoder().encode(JSON.stringify(meta));
}
function decodeMeta(bytes) {
  let parsed;
  try {
    parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new ToolError(s3.badMetadata);
  }
  if (typeof parsed !== "object" || parsed === null) throw new ToolError(s3.badMetadata);
  const record = parsed;
  if (record.kind === "text") return { kind: "text" };
  if (record.kind === "file" && typeof record.name === "string" && typeof record.type === "string") {
    return { kind: "file", name: record.name, type: record.type };
  }
  throw new ToolError(s3.badMetadata);
}
function buildHeader(iterations, salt, chunkSize, noncePrefix) {
  return concat([
    MAGIC,
    Uint8Array.of(FORMAT_VERSION, KDF_PBKDF2_SHA256),
    u32(iterations),
    salt,
    u32(chunkSize),
    noncePrefix
  ]);
}
function looksEncrypted(start) {
  return start.length >= MAGIC.length && MAGIC.every((byte, index) => start[index] === byte);
}
async function encrypt(source, password, meta, options = {}) {
  const { signal, onProgress } = options;
  const api = subtle();
  const iterations = options.iterations ?? DEFAULT_ITERATIONS;
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const random = options.random ?? secureRandomBytes;
  if (Math.ceil(source.size / chunkSize) + 1 > MAX_RECORDS) throw new ToolError(s3.tooLarge);
  const derived = options.keys ? options.keys.forEncrypt(password, iterations, random) : (() => {
    preparePassword(password);
    const salt = random(SALT_BYTES);
    return { salt, iterations, key: deriveKey(password, salt, iterations) };
  })();
  const noncePrefix = random(8);
  const header = buildHeader(iterations, derived.salt, chunkSize, noncePrefix);
  const key = await derived.key;
  throwIfAborted(signal);
  const parts = [];
  const emit = (part) => options.onPart ? options.onPart(part) : parts.push(part);
  emit(header);
  const seal = async (index2, plain, last) => {
    const sealed = new Uint8Array(
      await api.encrypt(
        { name: "AES-GCM", iv: iv(noncePrefix, index2), additionalData: aad(header, last) },
        key,
        plain
      )
    );
    emit(u32(sealed.length));
    emit(sealed);
  };
  await seal(0, encodeMeta(meta), false);
  let index = 1;
  let offset = 0;
  do {
    const length = Math.min(chunkSize, source.size - offset);
    const plain = await source.read(offset, length);
    offset += length;
    await seal(index, plain, offset >= source.size);
    index += 1;
    throwIfAborted(signal);
    onProgress?.(source.size === 0 ? 1 : offset / source.size);
  } while (offset < source.size);
  return parts;
}
async function decrypt(source, password, options = {}) {
  const { signal, onProgress } = options;
  preparePassword(password);
  const api = subtle();
  const header = await source.read(0, Math.min(HEADER_BYTES, source.size));
  if (!looksEncrypted(header)) {
    throw new ToolError(s3.notEncrypted, { detail: s3.notEncryptedDetail });
  }
  if (header.length < HEADER_BYTES) throw new ToolError(s3.tooShort);
  const version = header[4] ?? 0;
  if (version !== FORMAT_VERSION) throw new ToolError(s3.unsupportedVersion(version));
  if (header[5] !== KDF_PBKDF2_SHA256) throw new ToolError(s3.unsupportedKdf);
  const iterations = readU32(header, 6);
  const salt = header.slice(10, 26);
  const chunkSize = readU32(header, 26);
  const noncePrefix = header.slice(30, 38);
  if (iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS || chunkSize < MIN_CHUNK_SIZE || chunkSize > MAX_CHUNK_SIZE) {
    throw new ToolError(s3.damagedHeader);
  }
  const derived = options.keys ? options.keys.forDecrypt(password, salt, iterations) : { key: deriveKey(password, salt, iterations) };
  const key = await derived.key;
  throwIfAborted(signal);
  let offset = HEADER_BYTES;
  let index = 0;
  let meta = null;
  const parts = [];
  for (; ; ) {
    if (offset === source.size) throw new ToolError(index === 0 ? s3.tooShort : s3.truncated);
    if (offset + 4 > source.size) throw new ToolError(s3.truncated);
    const length = readU32(await source.read(offset, 4), 0);
    const limit = (index === 0 ? MAX_META_BYTES : chunkSize) + TAG_BYTES;
    if (length < TAG_BYTES || length > limit) {
      throw new ToolError(index === 0 ? s3.wrongPassword : s3.damaged);
    }
    if (offset + 4 + length > source.size) throw new ToolError(s3.truncated);
    const sealed = await source.read(offset + 4, length);
    offset += 4 + length;
    const atEnd = offset === source.size;
    const last = index > 0 && atEnd;
    let plain;
    try {
      plain = new Uint8Array(
        await api.decrypt(
          { name: "AES-GCM", iv: iv(noncePrefix, index), additionalData: aad(header, last) },
          key,
          sealed
        )
      );
    } catch {
      if (index === 0) {
        throw new ToolError(s3.wrongPassword, { detail: s3.wrongPasswordDetail });
      }
      const otherwise = await api.decrypt(
        { name: "AES-GCM", iv: iv(noncePrefix, index), additionalData: aad(header, !last) },
        key,
        sealed
      ).then(
        () => true,
        () => false
      );
      throw new ToolError(otherwise ? last ? s3.truncated : s3.trailing : s3.damaged);
    }
    throwIfAborted(signal);
    if (index === 0) {
      if (atEnd) throw new ToolError(s3.truncated);
      meta = decodeMeta(plain);
    } else {
      if (options.onPart) options.onPart(plain);
      else parts.push(plain);
    }
    onProgress?.(offset / source.size);
    index += 1;
    if (atEnd && index > 1 && meta) return { meta, parts };
  }
}

// ../../../eaglekit/src/lib/files-basic.ts
function extensionOf(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : "";
}
function baseName(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}
var MIME_BY_EXTENSION = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  ico: "image/x-icon",
  pdf: "application/pdf",
  zip: "application/zip",
  json: "application/json",
  csv: "text/csv",
  txt: "text/plain",
  md: "text/markdown",
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  xml: "application/xml",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  flac: "audio/flac",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime"
};
function mimeFromName(name) {
  return MIME_BY_EXTENSION[extensionOf(name)] ?? "application/octet-stream";
}
function fileNameOf(path) {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

// ../../../eaglekit/src/tools/security/encrypt-file/strings.ts
var s4 = defineStrings("security/encrypt-file", {
  direction: "Direction",
  encrypt: "Encrypt",
  decrypt: "Decrypt",
  password: "Password",
  passwordPlaceholder: "The password that locks the files",
  passwordHelp: "Shown as you type so you can check it. Without it the files cannot be opened again by anyone.",
  action: "Encrypt or decrypt",
  dropTitle: "Drop files to encrypt or decrypt",
  dropHint: "Any type. Encrypted files end in .enc.",
  zipName: "files.zip",
  derivingKey: "Preparing the key",
  progress: (percent) => `${percent}%`,
  decryptedName: "decrypted",
  decryptedText: "decrypted.txt"
});

// ../../../eaglekit/src/tools/security/encrypt-file/logic.ts
var ENCRYPTED_EXTENSION = "enc";
var ENCRYPTED_TYPE = "application/x-encrypted-file";
var MAX_TEXT_BLOCK_BYTES = 8 * 1024 * 1024;
var FLUSH_BYTES = 32 * 1024 * 1024;
function createBlobCollector(type, flushBytes = FLUSH_BYTES) {
  let blob = new Blob([], { type });
  let pending = [];
  let pendingBytes = 0;
  const flush = () => {
    if (pending.length === 0) return;
    blob = new Blob([blob, ...pending], { type });
    pending = [];
    pendingBytes = 0;
  };
  return {
    add(part) {
      pending.push(part);
      pendingBytes += part.length;
      if (pendingBytes >= flushBytes) flush();
    },
    finish(finalType = type) {
      flush();
      return finalType === type ? blob : new Blob([blob], { type: finalType });
    }
  };
}
function encryptedName(name) {
  return code`${name || s4.decryptedName}.${ENCRYPTED_EXTENSION}`;
}
function safeName(stored, fallback) {
  const cleaned = fileNameOf(stored).replace(/[‎‏‪-‮⁦-⁩]/g, "").replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "_").trim().slice(0, 200);
  return cleaned === "" || /^\.+$/.test(cleaned) ? fallback : cleaned;
}
function safeType(stored, name) {
  const type = stored.trim().toLowerCase() || mimeFromName(name);
  const valid = /^[a-z]+\/[a-z0-9.+-]+$/.test(type);
  const active2 = /html|xml|svg|javascript|ecmascript/.test(type);
  return valid && !active2 ? type : code`application/octet-stream`;
}
function fallbackName(inputName) {
  const name = extensionOf(inputName) === ENCRYPTED_EXTENSION ? baseName(inputName) : inputName;
  return safeName(name, s4.decryptedName);
}
async function encryptFile(file, password, run = {}) {
  const out = createBlobCollector(ENCRYPTED_TYPE);
  await encrypt(
    blobSource(file),
    password,
    { kind: "file", name: file.name, type: file.type },
    { ...run, onPart: out.add }
  );
  return { name: encryptedName(file.name), blob: out.finish() };
}
async function textBlockSource(file) {
  if (file.size > MAX_TEXT_BLOCK_BYTES) return null;
  const text = await file.text();
  if (!/^[A-Za-z0-9+/=\s]+$/.test(text)) return null;
  try {
    const bytes = base64ToBytes(text);
    return looksEncrypted(bytes) ? bytesSource(bytes) : null;
  } catch (error) {
    if (isToolError(error)) return null;
    throw error;
  }
}
async function decryptFile(file, password, run = {}) {
  const start = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const source = (!looksEncrypted(start) ? await textBlockSource(file) : null) ?? blobSource(file);
  const out = createBlobCollector("");
  const { meta } = await decrypt(source, password, { ...run, onPart: out.add });
  if (meta.kind === "text") {
    return { name: s4.decryptedText, blob: out.finish("text/plain;charset=utf-8") };
  }
  const name = safeName(meta.name, fallbackName(file.name));
  return { name, blob: out.finish(safeType(meta.type, name)) };
}
function convert(file, options, run = {}) {
  return options.direction === "decrypt" ? decryptFile(file, options.password, run) : encryptFile(file, options.password, run);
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

// ../../../eaglekit/src/tools/security/encrypt-file/options.ts
var fields = {
  direction: field.segmented(s4.direction, { encrypt: s4.encrypt, decrypt: s4.decrypt }, "encrypt"),
  password: field.text(s4.password, "", {
    mono: true,
    placeholder: s4.passwordPlaceholder,
    help: s4.passwordHelp
  })
};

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
function trimZeros(text) {
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}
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

// ../../../eaglekit/src/tools/security/jwk-pem-converter/strings.ts
var s5 = defineStrings("security/jwk-pem-converter", {
  inputLabel: "JWK or PEM",
  inputPlaceholder: "Paste a JWK, a JWK Set, or a PEM key or certificate",
  resultLabel: "Converted",
  sample: '{\n  "kty": "EC",\n  "crv": "P-256",\n  "x": "gRNGaauyML2Fbh-Wlg3TrEuqXgnd7JjLI2fby6bgLSU",\n  "y": "v7kxXeuzdT_r1jAwNrny2b7focm8XUyyCEpgCeqpoqM",\n  "kid": "sample-signing-key"\n}',
  style: "PEM style",
  stylePkcs8: "PKCS #8 / SPKI",
  styleTraditional: "PKCS #1 / SEC 1",
  styleHelp: "When writing PEM. PKCS #8 suits most software; the older forms are for OpenSSL 1.0-era tools.",
  publicOnly: "Public key only",
  publicOnlyHelp: "Leave out the private part, to share a key safely.",
  kid: "Add key ID",
  kidHelp: "When writing JWK: sets kid to the RFC 7638 thumbprint.",
  toPem: (count) => `Converted ${pluralize(count, "JWK")} to PEM.`,
  toJwk: (count) => `Converted ${pluralize(count, "PEM key")} to JWK.`,
  privateWarning: "This output contains a private key. Keep it secret.",
  unrecognised: "Paste a JWK (JSON that starts with \u201C{\u201D) or a PEM block that starts with \u201C-----BEGIN\u201D.",
  badJson: "That looks like JSON, but it does not parse. Check for a missing quote or comma.",
  notAJwk: 'That JSON is not a key: a JWK is an object with a "kty" member.',
  emptySet: "The JWK Set has no keys in it.",
  symmetric: "This is a symmetric (oct) key. PEM has no standard form for it, so it cannot be converted.",
  unknownKty: (kty) => `\u201C${kty}\u201D is not a key type this tool converts. It handles RSA, EC and OKP.`,
  unknownCurve: (crv) => `The curve \u201C${crv}\u201D is not supported. Use P-256, P-384, P-521, secp256k1, Ed25519, X25519, Ed448 or X448.`,
  missingMember: (name) => `The JWK has no \u201C${name}\u201D member, which this key type requires.`,
  badMember: (name) => `The \u201C${name}\u201D member is not Base64url text.`,
  wrongSize: (name) => `The \u201C${name}\u201D member is the wrong length for this curve.`,
  rsaNeedsPrimes: "This private RSA key has no primes (p, q, dp, dq, qi). PEM needs them; turn on \u201CPublic key only\u201D to write the public key.",
  noPrivatePart: "This key has no private part.",
  noPublicPart: "This key has no public part (x).",
  noPem: "No PEM block found. A PEM key starts with a line like \u201C-----BEGIN PUBLIC KEY-----\u201D.",
  tooManyBlocks: (max) => `Too many PEM blocks: this tool converts up to ${max} at once.`,
  badPemBody: (label) => `The Base64 inside the ${label} block is damaged.`,
  badDer: "The key data is damaged or is not a key structure this tool recognises.",
  encrypted: "This key is protected by a passphrase. Decrypt it first, for example with: openssl pkey -in key.pem -out plain.pem",
  unsupportedLabel: (label) => `A \u201C${label}\u201D block is not a key this tool converts.`,
  unsupportedAlgorithm: (oid2) => `The key algorithm ${oid2} is not supported.`,
  compressedPoint: "This EC key uses a compressed point, which this tool cannot expand.",
  cannotDeriveCurve: (crv) => `This ${crv} private key is stored without its public half, and browsers cannot compute it for this curve. Export the key with its public part.`,
  cannotDerive: (crv) => `This ${crv} private key is stored without its public half, and this browser cannot compute it. Try another browser, or export the key with its public part.`
});

// ../../../eaglekit/src/tools/security/jwk-pem-converter/der.ts
var TAG = {
  integer: 2,
  bitString: 3,
  octetString: 4,
  null: 5,
  oid: 6,
  sequence: 48,
  context0: 160,
  context1: 161
};
function readElement(bytes, offset = 0) {
  const tag = bytes[offset];
  const first = bytes[offset + 1];
  if (tag === void 0 || first === void 0) throw new ToolError(s5.badDer);
  if ((tag & 31) === 31) throw new ToolError(s5.badDer);
  let length = first;
  let start = offset + 2;
  if (first & 128) {
    const count = first & 127;
    if (count === 0 || count > 4) throw new ToolError(s5.badDer);
    length = 0;
    for (let index = 0; index < count; index += 1) {
      const byte = bytes[start + index];
      if (byte === void 0) throw new ToolError(s5.badDer);
      length = length * 256 + byte;
    }
    start += count;
  }
  const end = start + length;
  if (end > bytes.length) throw new ToolError(s5.badDer);
  return { element: { tag, content: bytes.subarray(start, end) }, end };
}
function readOne(bytes) {
  const { element, end } = readElement(bytes);
  if (end !== bytes.length) throw new ToolError(s5.badDer);
  return element;
}
function children(element) {
  const out = [];
  let offset = 0;
  while (offset < element.content.length) {
    const { element: child, end } = readElement(element.content, offset);
    out.push(child);
    offset = end;
  }
  return out;
}
function expectTag(element, tag) {
  if (!element || element.tag !== tag) throw new ToolError(s5.badDer);
  return element;
}
function readUnsigned(element) {
  const { content: content2 } = expectTag(element, TAG.integer);
  if (content2.length === 0) throw new ToolError(s5.badDer);
  if ((content2[0] ?? 0) & 128) throw new ToolError(s5.badDer);
  let start = 0;
  while (start < content2.length - 1 && content2[start] === 0) start += 1;
  return content2.subarray(start);
}
function readSmall(element) {
  const bytes = readUnsigned(element);
  if (bytes.length > 4) throw new ToolError(s5.badDer);
  return bytes.reduce((value, byte) => value * 256 + byte, 0);
}
function readOid(element) {
  const { content: content2 } = expectTag(element, TAG.oid);
  if (content2.length === 0) throw new ToolError(s5.badDer);
  const parts = [];
  let value = 0;
  for (const byte of content2) {
    value = value * 128 + (byte & 127);
    if (value > Number.MAX_SAFE_INTEGER / 128) throw new ToolError(s5.badDer);
    if (!(byte & 128)) {
      parts.push(value);
      value = 0;
    }
  }
  if ((content2[content2.length - 1] ?? 0) & 128) throw new ToolError(s5.badDer);
  const [head = 0, ...rest] = parts;
  const first = head < 80 ? Math.floor(head / 40) : 2;
  return [first, head - first * 40, ...rest].join(".");
}
function readBitString(element) {
  const { content: content2 } = expectTag(element, TAG.bitString);
  if (content2[0] !== 0) throw new ToolError(s5.badDer);
  return content2.subarray(1);
}
function concat2(parts) {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
function encodeLength(length) {
  if (length < 128) return Uint8Array.of(length);
  const bytes = [];
  for (let rest = length; rest > 0; rest = Math.floor(rest / 256)) bytes.unshift(rest & 255);
  return Uint8Array.of(128 | bytes.length, ...bytes);
}
function tlv(tag, ...content2) {
  const body = concat2(content2);
  return concat2([Uint8Array.of(tag), encodeLength(body.length), body]);
}
var sequence = (...items) => tlv(TAG.sequence, ...items);
var octetString = (bytes) => tlv(TAG.octetString, bytes);
var bitString = (bytes) => tlv(TAG.bitString, Uint8Array.of(0), bytes);
var derNull = () => tlv(TAG.null);
function unsigned(bytes) {
  let start = 0;
  while (start < bytes.length - 1 && bytes[start] === 0) start += 1;
  const trimmed = bytes.length === 0 ? Uint8Array.of(0) : bytes.subarray(start);
  const pad = (trimmed[0] ?? 0) & 128 ? Uint8Array.of(0) : new Uint8Array(0);
  return tlv(TAG.integer, pad, trimmed);
}
var small = (value) => unsigned(Uint8Array.of(value));
function oid(dotted) {
  const [first = 0, second = 0, ...rest] = dotted.split(".").map(Number);
  const bytes = [];
  for (const value of [first * 40 + second, ...rest]) {
    const group = [value & 127];
    for (let v = Math.floor(value / 128); v > 0; v = Math.floor(v / 128)) {
      group.unshift(v & 127 | 128);
    }
    bytes.push(...group);
  }
  return tlv(TAG.oid, Uint8Array.from(bytes));
}

// ../../../eaglekit/src/tools/security/jwk-pem-converter/logic.ts
var OID_RSA = "1.2.840.113549.1.1.1";
var OID_EC = "1.2.840.10045.2.1";
var EC_CURVES = [
  { crv: "P-256", oid: "1.2.840.10045.3.1.7", size: 32 },
  { crv: "P-384", oid: "1.3.132.0.34", size: 48 },
  { crv: "P-521", oid: "1.3.132.0.35", size: 66 },
  { crv: "secp256k1", oid: "1.3.132.0.10", size: 32 }
];
var OKP_CURVES = [
  { crv: code`Ed25519`, oid: "1.3.101.112", size: 32 },
  { crv: "X25519", oid: "1.3.101.110", size: 32 },
  { crv: code`Ed448`, oid: "1.3.101.113", size: 57 },
  { crv: "X448", oid: "1.3.101.111", size: 56 }
];
var b64url = (bytes) => bytesToBase64(bytes, true);
function member(jwk, name, required) {
  const value = Object.hasOwn(jwk, name) ? jwk[name] : void 0;
  if (value === void 0) {
    if (required) throw new ToolError(s5.missingMember(name));
    return void 0;
  }
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new ToolError(s5.badMember(name));
  }
  return base64ToBytes(value);
}
function fixed(bytes, size, name) {
  if (bytes === void 0) return void 0;
  if (bytes.length > size) throw new ToolError(s5.wrongSize(name));
  const out = new Uint8Array(size);
  out.set(bytes, size - bytes.length);
  return out;
}
function keyFromJwk(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ToolError(s5.notAJwk);
  }
  const jwk = value;
  const kty = Object.hasOwn(jwk, "kty") ? jwk.kty : void 0;
  if (kty === "RSA") {
    const key = { kty, n: member(jwk, "n", true), e: member(jwk, "e", true) };
    for (const name of ["d", "p", "q", "dp", "dq", "qi"]) {
      const part = member(jwk, name, false);
      if (part) key[name] = part;
    }
    return key;
  }
  const crv = Object.hasOwn(jwk, "crv") ? jwk.crv : void 0;
  if (kty === "EC") {
    const curve = EC_CURVES.find((c) => c.crv === crv);
    if (!curve) throw new ToolError(s5.unknownCurve(String(crv)));
    const x = fixed(member(jwk, "x", true), curve.size, "x");
    const y = fixed(member(jwk, "y", true), curve.size, "y");
    const d = fixed(member(jwk, "d", false), curve.size, "d");
    if (!x || !y) throw new ToolError(s5.notAJwk);
    return d ? { kty, crv: curve.crv, x, y, d } : { kty, crv: curve.crv, x, y };
  }
  if (kty === "OKP") {
    const curve = OKP_CURVES.find((c) => c.crv === crv);
    if (!curve) throw new ToolError(s5.unknownCurve(String(crv)));
    const x = member(jwk, "x", true);
    const d = member(jwk, "d", false);
    if (x.length !== curve.size || d && d.length !== curve.size) {
      throw new ToolError(s5.wrongSize(d && d.length !== curve.size ? "d" : "x"));
    }
    return d ? { kty, crv: curve.crv, x, d } : { kty, crv: curve.crv, x };
  }
  if (kty === "oct") throw new ToolError(s5.symmetric);
  if (typeof kty !== "string") throw new ToolError(s5.notAJwk);
  throw new ToolError(s5.unknownKty(kty));
}
function keysFromJson(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ToolError(s5.badJson);
  }
  if (typeof value === "object" && value !== null && Object.hasOwn(value, "keys")) {
    const keys = value.keys;
    if (!Array.isArray(keys) || keys.length === 0) throw new ToolError(s5.emptySet);
    return keys.map(keyFromJwk);
  }
  return [keyFromJwk(value)];
}
function ecPoint(key) {
  const point = new Uint8Array(1 + key.x.length + key.y.length);
  point[0] = 4;
  point.set(key.x, 1);
  point.set(key.y, 1 + key.x.length);
  return point;
}
function curveOid(key) {
  const curve = [...EC_CURVES, ...OKP_CURVES].find((c) => c.crv === key.crv);
  if (!curve) throw new ToolError(s5.unknownCurve(key.crv));
  return curve.oid;
}
function rsaPublic(key) {
  return sequence(unsigned(key.n), unsigned(key.e));
}
function rsaPrivate(key) {
  const { d, p, q, dp, dq, qi } = key;
  if (!d || !p || !q || !dp || !dq || !qi) throw new ToolError(s5.rsaNeedsPrimes);
  return sequence(small(0), ...[key.n, key.e, d, p, q, dp, dq, qi].map((part) => unsigned(part)));
}
function spki(key) {
  if (key.kty === "RSA")
    return sequence(sequence(oid(OID_RSA), derNull()), bitString(rsaPublic(key)));
  if (key.kty === "EC") {
    return sequence(sequence(oid(OID_EC), oid(curveOid(key))), bitString(ecPoint(key)));
  }
  if (!key.x) throw new ToolError(s5.noPublicPart);
  return sequence(sequence(oid(curveOid(key))), bitString(key.x));
}
function sec1(key, withCurve) {
  if (!key.d) throw new ToolError(s5.noPrivatePart);
  return sequence(
    small(1),
    octetString(key.d),
    ...withCurve ? [tlv(TAG.context0, oid(curveOid(key)))] : [],
    tlv(TAG.context1, bitString(ecPoint(key)))
  );
}
function pkcs8(key) {
  if (key.kty === "RSA") {
    return sequence(small(0), sequence(oid(OID_RSA), derNull()), octetString(rsaPrivate(key)));
  }
  if (key.kty === "EC") {
    return sequence(
      small(0),
      sequence(oid(OID_EC), oid(curveOid(key))),
      octetString(sec1(key, false))
    );
  }
  if (!key.d) throw new ToolError(s5.noPrivatePart);
  return sequence(small(0), sequence(oid(curveOid(key))), octetString(octetString(key.d)));
}
function armor(label, der) {
  const body = bytesToBase64(der).match(/.{1,64}/g) ?? [];
  return [code`-----BEGIN ${label}-----`, ...body, code`-----END ${label}-----`].join("\n");
}
function isPrivate(key) {
  return key.d !== void 0;
}
function keyToPem(key, style, publicOnly) {
  const traditional = style === "traditional";
  if (publicOnly || !isPrivate(key)) {
    if (key.kty === "RSA" && traditional) return armor("RSA PUBLIC KEY", rsaPublic(key));
    return armor("PUBLIC KEY", spki(key));
  }
  if (traditional && key.kty === "RSA") return armor("RSA PRIVATE KEY", rsaPrivate(key));
  if (traditional && key.kty === "EC") return armor("EC PRIVATE KEY", sec1(key, true));
  return armor("PRIVATE KEY", pkcs8(key));
}
var MAX_BLOCKS = 100;
var BEGIN_PREFIX = "-----BEGIN ";
var END_PREFIX = "-----END ";
var BEGIN_HEAD = /^-----BEGIN ([A-Z0-9 ]{1,64})-----/;
var HEAD_SPAN = 84;
function readPemBlocks(text) {
  const blocks = [];
  let cursor = 0;
  for (; ; ) {
    const begin = text.indexOf(BEGIN_PREFIX, cursor);
    if (begin === -1) break;
    const head = BEGIN_HEAD.exec(text.slice(begin, begin + HEAD_SPAN));
    if (!head) {
      cursor = begin + BEGIN_PREFIX.length;
      continue;
    }
    const label = head[1] ?? "";
    const bodyStart = begin + head[0].length;
    const nextBegin = text.indexOf(BEGIN_PREFIX, bodyStart);
    const limit = nextBegin === -1 ? text.length : nextBegin;
    const segment = text.slice(bodyStart, limit);
    const endMarker = `${END_PREFIX}${label}-----`;
    const relEnd = segment.indexOf(endMarker);
    if (relEnd === -1) {
      if (nextBegin === -1) break;
      cursor = nextBegin;
      continue;
    }
    if (blocks.length >= MAX_BLOCKS) throw new ToolError(s5.tooManyBlocks(MAX_BLOCKS));
    let body = segment.slice(0, relEnd);
    const encrypted = /Proc-Type:\s*4,\s*ENCRYPTED/i.test(body);
    if (/^[^\S\n]*[A-Za-z-]+:/m.test(body))
      body = body.split(/\r?\n\s*\r?\n/).slice(1).join("");
    let der;
    try {
      der = base64ToBytes(body);
    } catch {
      throw new ToolError(s5.badPemBody(label));
    }
    blocks.push({ label, der, encrypted });
    cursor = bodyStart + relEnd + endMarker.length;
  }
  if (blocks.length === 0) throw new ToolError(s5.noPem);
  return blocks;
}
function fromPoint(point, crv) {
  const curve = EC_CURVES.find((c) => c.crv === crv);
  if (!curve) throw new ToolError(s5.unknownCurve(crv));
  if (point[0] === 2 || point[0] === 3) throw new ToolError(s5.compressedPoint);
  if (point[0] !== 4 || point.length !== 1 + 2 * curve.size) throw new ToolError(s5.badDer);
  return { x: point.slice(1, 1 + curve.size), y: point.slice(1 + curve.size) };
}
function ecCurveFromOid(dotted) {
  const curve = EC_CURVES.find((c) => c.oid === dotted);
  if (!curve) throw new ToolError(s5.unsupportedAlgorithm(dotted));
  return curve.crv;
}
function rsaFromPublic(der) {
  const [n, e] = children(expectTag(der, TAG.sequence));
  return { kty: "RSA", n: readUnsigned(n), e: readUnsigned(e) };
}
function rsaFromPrivate(der) {
  const parts = children(expectTag(der, TAG.sequence));
  if (parts.length < 9 || readSmall(parts[0]) > 1) throw new ToolError(s5.badDer);
  const [n, e, d, p, q, dp, dq, qi] = parts.slice(1, 9).map(readUnsigned);
  if (!n || !e || !d || !p || !q || !dp || !dq || !qi) throw new ToolError(s5.badDer);
  return { kty: "RSA", n, e, d, p, q, dp, dq, qi };
}
function ecFromSec1(der, outerCrv) {
  const parts = children(expectTag(der, TAG.sequence));
  if (readSmall(parts[0]) !== 1) throw new ToolError(s5.badDer);
  const d = expectTag(parts[1], TAG.octetString).content;
  let crv = outerCrv;
  let point;
  for (const part of parts.slice(2)) {
    if (part.tag === TAG.context0) crv = ecCurveFromOid(readOid(children(part)[0]));
    if (part.tag === TAG.context1) point = readBitString(children(part)[0]);
  }
  if (!crv) throw new ToolError(s5.badDer);
  const size = EC_CURVES.find((c) => c.crv === crv)?.size ?? d.length;
  return { crv, d: fixed(d, size, "d") ?? d, point };
}
function okpCurve(dotted) {
  return OKP_CURVES.find((c) => c.oid === dotted);
}
function keyFromSpki(der) {
  const [algorithm, publicKey] = children(expectTag(der, TAG.sequence));
  const [algorithmOid, parameters] = children(expectTag(algorithm, TAG.sequence));
  const dotted = readOid(algorithmOid);
  const bits = readBitString(publicKey);
  if (dotted === OID_RSA) return rsaFromPublic(readOne(bits));
  if (dotted === OID_EC) {
    const crv = ecCurveFromOid(readOid(parameters));
    return { kty: "EC", crv, ...fromPoint(bits, crv) };
  }
  const okp = okpCurve(dotted);
  if (!okp) throw new ToolError(s5.unsupportedAlgorithm(dotted));
  if (bits.length !== okp.size) throw new ToolError(s5.badDer);
  return { kty: "OKP", crv: okp.crv, x: bits.slice() };
}
function keyFromPkcs8(der) {
  const parts = children(expectTag(der, TAG.sequence));
  const [version, algorithm, privateKey] = parts;
  if (readSmall(version) > 1) throw new ToolError(s5.badDer);
  const [algorithmOid, parameters] = children(expectTag(algorithm, TAG.sequence));
  const dotted = readOid(algorithmOid);
  const inner = expectTag(privateKey, TAG.octetString).content;
  if (dotted === OID_RSA) return rsaFromPrivate(readOne(inner));
  if (dotted === OID_EC) {
    const outer = ecCurveFromOid(readOid(parameters));
    const { crv, d: d2, point } = ecFromSec1(readOne(inner), outer);
    if (!point) return { kty: "EC", crv, d: d2, x: new Uint8Array(0), y: new Uint8Array(0) };
    return { kty: "EC", crv, d: d2, ...fromPoint(point, crv) };
  }
  const okp = okpCurve(dotted);
  if (!okp) throw new ToolError(s5.unsupportedAlgorithm(dotted));
  const d = expectTag(readOne(inner), TAG.octetString).content.slice();
  if (d.length !== okp.size) throw new ToolError(s5.badDer);
  const publicPart = parts.slice(3).find((part) => part.tag === 129);
  const x = publicPart ? publicPart.content.slice(1) : void 0;
  return x && x.length === okp.size ? { kty: "OKP", crv: okp.crv, d, x } : { kty: "OKP", crv: okp.crv, d };
}
function keyFromCertificate(der) {
  const [tbs] = children(expectTag(der, TAG.sequence));
  const fields4 = children(expectTag(tbs, TAG.sequence));
  const offset = fields4[0]?.tag === TAG.context0 ? 1 : 0;
  return keyFromSpki(expectTag(fields4[offset + 5], TAG.sequence));
}
function needsPublicPart(key) {
  return key.kty !== "RSA" && (key.x === void 0 || key.x.length === 0);
}
function keyFromBlock(block) {
  if (block.encrypted || block.label === "ENCRYPTED PRIVATE KEY") throw new ToolError(s5.encrypted);
  const der = readOne(block.der);
  switch (block.label) {
    case "PUBLIC KEY":
      return keyFromSpki(der);
    case "PRIVATE KEY":
      return keyFromPkcs8(der);
    case "RSA PUBLIC KEY":
      return rsaFromPublic(der);
    case "RSA PRIVATE KEY":
      return rsaFromPrivate(der);
    case "EC PRIVATE KEY": {
      const { crv, d, point } = ecFromSec1(der);
      if (!point) return { kty: "EC", crv, d, x: new Uint8Array(0), y: new Uint8Array(0) };
      return { kty: "EC", crv, d, ...fromPoint(point, crv) };
    }
    case "CERTIFICATE":
      return keyFromCertificate(der);
    // openssl ecparam -genkey writes the curve before the key; the key names it too.
    case "EC PARAMETERS":
      return null;
    default:
      throw new ToolError(s5.unsupportedLabel(block.label));
  }
}
var WEBCRYPTO_ALGORITHMS = {
  "P-256": {
    algorithm: { name: "ECDSA", namedCurve: "P-256" },
    usage: "sign"
  },
  "P-384": {
    algorithm: { name: "ECDSA", namedCurve: "P-384" },
    usage: "sign"
  },
  "P-521": {
    algorithm: { name: "ECDSA", namedCurve: "P-521" },
    usage: "sign"
  },
  Ed25519: { algorithm: { name: "Ed25519" }, usage: "sign" },
  X25519: { algorithm: { name: "X25519" }, usage: "deriveBits" }
};
async function completePublicPart(key) {
  if (!needsPublicPart(key) || key.kty === "RSA") return key;
  const known = Object.hasOwn(WEBCRYPTO_ALGORITHMS, key.crv) ? WEBCRYPTO_ALGORITHMS[key.crv] : void 0;
  const subtle2 = globalThis.crypto?.subtle;
  if (!known) throw new ToolError(s5.cannotDeriveCurve(key.crv));
  if (!subtle2) throw new ToolError(s5.cannotDerive(key.crv));
  const der = key.kty === "EC" ? sequence(
    small(0),
    sequence(oid(OID_EC), oid(curveOid(key))),
    octetString(sequence(small(1), octetString(key.d ?? new Uint8Array(0))))
  ) : pkcs8(key);
  let exported;
  try {
    const imported = await subtle2.importKey("pkcs8", der.slice().buffer, known.algorithm, true, [
      known.usage
    ]);
    exported = await subtle2.exportKey("jwk", imported);
  } catch {
    throw new ToolError(s5.cannotDerive(key.crv));
  }
  if (!exported.x) throw new ToolError(s5.cannotDerive(key.crv));
  const x = base64ToBytes(exported.x);
  if (key.kty === "EC") {
    if (!exported.y) throw new ToolError(s5.cannotDerive(key.crv));
    return { ...key, x, y: base64ToBytes(exported.y) };
  }
  return { ...key, x };
}
function jwkMembers(key, publicOnly) {
  const withPrivate = !publicOnly && isPrivate(key);
  if (key.kty === "RSA") {
    const out2 = { kty: "RSA", n: b64url(key.n), e: b64url(key.e) };
    if (withPrivate) {
      for (const name of ["d", "p", "q", "dp", "dq", "qi"]) {
        const part = key[name];
        if (part) out2[name] = b64url(part);
      }
    }
    return out2;
  }
  if (key.kty === "EC") {
    const out2 = {
      kty: "EC",
      crv: key.crv,
      x: b64url(key.x),
      y: b64url(key.y)
    };
    if (withPrivate && key.d) out2.d = b64url(key.d);
    return out2;
  }
  const out = {
    kty: "OKP",
    crv: key.crv,
    x: b64url(key.x ?? new Uint8Array(0))
  };
  if (withPrivate && key.d) out.d = b64url(key.d);
  return out;
}
async function thumbprint(key) {
  const members = jwkMembers(key, true);
  const required = key.kty === "RSA" ? ["e", "kty", "n"] : key.kty === "EC" ? ["crv", "kty", "x", "y"] : ["crv", "kty", "x"];
  const canonical = `{${required.map((name) => `${JSON.stringify(name)}:${JSON.stringify(members[name])}`).join(",")}}`;
  const bytes = new TextEncoder().encode(canonical);
  const subtle2 = globalThis.crypto?.subtle;
  const digest = subtle2 ? new Uint8Array(await subtle2.digest("SHA-256", bytes)) : (await Promise.resolve().then(() => (init_sha2(), sha2_exports))).sha256(bytes);
  return b64url(digest);
}
function detectDirection(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) return "jwk-to-pem";
  if (trimmed.includes("-----BEGIN ")) return "pem-to-jwk";
  throw new ToolError(s5.unrecognised);
}
async function convert2(text, options) {
  const direction = detectDirection(text);
  if (direction === "jwk-to-pem") {
    const keys2 = keysFromJson(text);
    const output = keys2.map((key) => keyToPem(key, options.style, options.publicOnly)).join("\n\n");
    return {
      output: `${output}
`,
      direction,
      count: keys2.length,
      private: !options.publicOnly && keys2.some(isPrivate)
    };
  }
  const keys = [];
  for (const block of readPemBlocks(text)) {
    const key = keyFromBlock(block);
    if (key) keys.push(await completePublicPart(key));
  }
  if (keys.length === 0) throw new ToolError(s5.noPem);
  const jwks = [];
  for (const key of keys) {
    const members = jwkMembers(key, options.publicOnly);
    jwks.push(options.kid ? { ...members, kid: await thumbprint(key) } : members);
  }
  const value = jwks.length === 1 ? jwks[0] : { keys: jwks };
  return {
    output: `${JSON.stringify(value, null, 2)}
`,
    direction,
    count: keys.length,
    private: !options.publicOnly && keys.some(isPrivate)
  };
}

// ../../../eaglekit/src/tools/security/jwk-pem-converter/options.ts
var fields2 = {
  style: field.segmented(
    s5.style,
    { pkcs8: s5.stylePkcs8, traditional: s5.styleTraditional },
    "pkcs8",
    { help: s5.styleHelp }
  ),
  publicOnly: field.toggle(s5.publicOnly, false, { help: s5.publicOnlyHelp }),
  kid: field.toggle(s5.kid, false, { help: s5.kidHelp })
};

// ../../../eaglekit/src/tools/security/pem-der-converter/asn1.ts
var MAX_DEPTH = 32;
var DerError = class extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
  reason;
};
var TAG2 = {
  integer: 2,
  bitString: 3,
  octetString: 4,
  null: 5,
  oid: 6,
  utcTime: 23,
  generalizedTime: 24,
  sequence: 48,
  set: 49,
  context0: 160,
  context1: 161
};
function readNode(data, offset, limit, depth) {
  if (depth > MAX_DEPTH) throw new DerError("deep");
  let at = offset;
  if (at >= limit) throw new DerError("malformed");
  const tag = data[at] ?? 0;
  at += 1;
  if ((tag & 31) === 31) {
    let guard = 0;
    while (at < limit && ((data[at] ?? 0) & 128) !== 0) {
      at += 1;
      guard += 1;
      if (guard > 4) throw new DerError("malformed");
    }
    at += 1;
  }
  if (at >= limit) throw new DerError("malformed");
  const first = data[at] ?? 0;
  at += 1;
  let length = first;
  if (first & 128) {
    const count = first & 127;
    if (count === 0 || count > 4) throw new DerError("malformed");
    length = 0;
    for (let index = 0; index < count; index += 1) {
      if (at >= limit) throw new DerError("malformed");
      length = length * 256 + (data[at] ?? 0);
      at += 1;
    }
  }
  const end = at + length;
  if (end > limit) throw new DerError("malformed");
  const constructed = (tag & 32) !== 0;
  const children2 = [];
  if (constructed) {
    let child = at;
    while (child < end) {
      const node = readNode(data, child, end, depth + 1);
      children2.push(node);
      child = node.end;
    }
  }
  return { tag, constructed, start: at, end, children: children2 };
}
function readDer(data) {
  return readNode(data, 0, data.length, 0);
}
function content(data, node) {
  return data.subarray(node.start, node.end);
}
function oidOf(data, node) {
  if (!node || node.tag !== TAG2.oid) return null;
  const bytes = content(data, node);
  if (bytes.length === 0 || bytes.length > 64) return null;
  const parts = [];
  let value = 0;
  for (const byte of bytes) {
    value = value * 128 + (byte & 127);
    if (!(byte & 128)) {
      parts.push(value);
      value = 0;
    }
  }
  const [head = 0, ...rest] = parts;
  const first = head < 40 ? 0 : head < 80 ? 1 : 2;
  return [first, head - first * 40, ...rest].join(".");
}
function integerBits(data, node) {
  if (!node || node.tag !== TAG2.integer) return 0;
  const bytes = content(data, node);
  let start = 0;
  while (start < bytes.length && bytes[start] === 0) start += 1;
  if (start === bytes.length) return 0;
  return (bytes.length - start - 1) * 8 + (32 - Math.clz32(bytes[start] ?? 0));
}
function smallInteger(data, node) {
  if (!node || node.tag !== TAG2.integer) return null;
  const bytes = content(data, node);
  if (bytes.length === 0 || bytes.length > 4) return null;
  let value = 0;
  for (const byte of bytes) value = value * 256 + byte;
  return value;
}
function nested(data, node) {
  if (!node) return null;
  if (node.tag === TAG2.bitString) return data.subarray(node.start + 1, node.end);
  if (node.tag === TAG2.octetString) return content(data, node);
  return null;
}

// ../../../eaglekit/src/tools/security/pem-der-converter/strings.ts
var s6 = defineStrings("security/pem-der-converter", {
  pemLabel: "PEM label",
  automatic: "Automatic",
  pemLabelHelp: "Used when writing PEM. Automatic takes it from the input or from what the data is.",
  input: "Input",
  inputLabel: "PEM, Base64 or hexadecimal DER",
  inputPlaceholder: "Paste a PEM block (-----BEGIN CERTIFICATE----- \u2026), Base64 DER, or open a .pem, .crt, .cer, .der or .key file",
  openFile: "Open a file",
  dropHint: "PEM or DER: certificates, keys, requests",
  loadSample: "Load a sample certificate",
  // A self-signed Ed25519 certificate for "example.test", made for this tool.
  sample: code`-----BEGIN CERTIFICATE-----
MIIBITCB1KADAgECAhRTAJKV5V7jv8K6zShs3ESWRzfkFDAFBgMrZXAwFzEVMBMG
A1UEAwwMZXhhbXBsZS50ZXN0MB4XDTI2MTIwNTE1Mjc0OFoXDTM2MTIwMjE1Mjc0
OFowFzEVMBMGA1UEAwwMZXhhbXBsZS50ZXN0MCowBQYDK2VwAyEAn5GbDRG9fjaY
EyegYjd7EuoHzxyz6WjEV3Ylay4qluOjMjAwMB0GA1UdDgQWBBR/ZsCRFP8rzAS/
3dbMd0MX+NNcYDAPBgNVHRMBAf8EBTADAQH/MAUGAytlcANBAFvBqRUzErAuX/gF
JR2TG0+T2G7jD/WMZ8OfS51sDnvKcdDWIyOcXNAc1k9lqhkp3qRuLPTi9hbVFCbq
OdRmlQg=
-----END CERTIFICATE-----
`,
  clear: "Clear the input",
  results: "Converted",
  nothingYet: "Nothing to convert yet",
  nothingYetHint: "Paste PEM or Base64, or open a certificate or key file. Each block is identified and converted both ways.",
  blockTitle: (index, kind) => `Block ${index}: ${kind}`,
  loadedFile: (name, size) => `Opened ${name} (${formatBytes(size)}).`,
  kind: "Contents",
  label: "PEM label",
  keyAlgorithm: "Key algorithm",
  keySize: "Key size",
  bits: (bits) => `${bits} bits`,
  curve: "Curve",
  signatureAlgorithm: "Signature algorithm",
  encryption: "Protected with",
  derSize: "DER size",
  bytes: (count) => `${formatBytes(count)} (${formatNumber(count, 0)} bytes)`,
  pem: "PEM",
  base64: "Base64 DER (one line)",
  downloadDer: "Download DER",
  downloadPem: "Download PEM",
  summary: (count, kinds) => count === 1 ? `Found ${kinds}.` : `Found ${count} blocks: ${kinds}.`,
  certificate: "X.509 certificate",
  csr: "Certificate signing request (PKCS #10)",
  crl: "Certificate revocation list",
  publicKey: "Public key (SubjectPublicKeyInfo)",
  privateKey: "Private key (PKCS #8)",
  encryptedPrivateKey: "Encrypted private key (PKCS #8)",
  rsaPrivateKey: "RSA private key (PKCS #1)",
  rsaPublicKey: "RSA public key (PKCS #1)",
  ecPrivateKey: "EC private key (SEC 1)",
  dsaPrivateKey: "DSA private key",
  ecParameters: "EC parameters",
  dhParameters: "Diffie-Hellman parameters",
  pkcs7: "PKCS #7 / CMS structure",
  pkcs12: "PKCS #12 bundle",
  unknown: "Unrecognised ASN.1 data",
  privateWarning: "This is a private key. Keep it secret: anyone with it can act as its owner. It has not left your device.",
  pkcs12Note: "PKCS #12 bundles have no standard PEM form and are usually kept as binary .p12 or .pfx files. The PEM below uses a label of your choice.",
  labelMismatch: (given, found) => `The input was labelled ${given}, but the data is a ${found}. The PEM output uses the label that matches the data unless you choose one.`,
  unknownNote: "The data is valid DER but not a structure this tool recognises. It can still be converted; choose a PEM label for the output.",
  notPem: "No PEM block, Base64 or hexadecimal data was found.",
  unclosed: (label) => `The PEM block \u201C${label}\u201D has no matching END line.`,
  legacyEncrypted: "This private key is encrypted in the old OpenSSL way (a Proc-Type: 4,ENCRYPTED header). Its contents are not DER until decrypted, so it cannot be converted here. Decrypt it first, for example with openssl pkey.",
  badBase64: (index) => `Block ${index} is not valid Base64.`,
  notDer: (index) => `Block ${index} is not DER-encoded data. DER starts with a type byte and a length that must add up exactly.`,
  trailing: (index, extra) => `Block ${index} has ${extra} extra bytes after the end of its DER structure.`,
  tooDeep: "The structure is nested too deeply to be a certificate or key.",
  needLabel: "Choose a PEM label: the data is not a structure this tool recognises, and the input carried no label.",
  tooManyBlocks: (max) => `Only the first ${max} blocks are shown.`,
  unreadableFile: "That file is neither PEM text nor DER data."
});

// ../../../eaglekit/src/tools/security/pem-der-converter/logic.ts
var MAX_BLOCKS2 = 50;
var PEM_LABEL = {
  certificate: "CERTIFICATE",
  csr: "CERTIFICATE REQUEST",
  crl: "X509 CRL",
  "public-key": "PUBLIC KEY",
  "private-key": "PRIVATE KEY",
  "encrypted-private-key": "ENCRYPTED PRIVATE KEY",
  "rsa-private-key": "RSA PRIVATE KEY",
  "rsa-public-key": "RSA PUBLIC KEY",
  "ec-private-key": "EC PRIVATE KEY",
  "dsa-private-key": "DSA PRIVATE KEY",
  "ec-parameters": "EC PARAMETERS",
  "dh-parameters": "DH PARAMETERS",
  pkcs7: "PKCS7"
};
var KIND_NAME = {
  certificate: s6.certificate,
  csr: s6.csr,
  crl: s6.crl,
  "public-key": s6.publicKey,
  "private-key": s6.privateKey,
  "encrypted-private-key": s6.encryptedPrivateKey,
  "rsa-private-key": s6.rsaPrivateKey,
  "rsa-public-key": s6.rsaPublicKey,
  "ec-private-key": s6.ecPrivateKey,
  "dsa-private-key": s6.dsaPrivateKey,
  "ec-parameters": s6.ecParameters,
  "dh-parameters": s6.dhParameters,
  pkcs7: s6.pkcs7,
  pkcs12: s6.pkcs12,
  unknown: s6.unknown
};
var PRIVATE = /* @__PURE__ */ new Set([
  "private-key",
  "encrypted-private-key",
  "rsa-private-key",
  "ec-private-key",
  "dsa-private-key",
  "pkcs12"
]);
var KEY_ALGORITHMS = {
  "1.2.840.113549.1.1.1": "RSA",
  "1.2.840.113549.1.1.10": "RSA-PSS",
  "1.2.840.10045.2.1": "EC",
  "1.2.840.10040.4.1": "DSA",
  "1.2.840.113549.1.3.1": "DH",
  "1.3.101.110": "X25519",
  "1.3.101.111": "X448",
  "1.3.101.112": code`Ed25519`,
  "1.3.101.113": code`Ed448`
};
var CURVES = {
  "1.2.840.10045.3.1.7": { name: "P-256", bits: 256 },
  "1.3.132.0.34": { name: "P-384", bits: 384 },
  "1.3.132.0.35": { name: "P-521", bits: 521 },
  "1.3.132.0.10": { name: "secp256k1", bits: 256 },
  "1.3.36.3.3.2.8.1.1.7": { name: "brainpoolP256r1", bits: 256 },
  "1.3.36.3.3.2.8.1.1.11": { name: "brainpoolP384r1", bits: 384 },
  "1.3.36.3.3.2.8.1.1.13": { name: "brainpoolP512r1", bits: 512 }
};
var SIGNATURES = {
  "1.2.840.113549.1.1.4": "md5WithRSAEncryption",
  "1.2.840.113549.1.1.5": "sha1WithRSAEncryption",
  "1.2.840.113549.1.1.10": "RSASSA-PSS",
  "1.2.840.113549.1.1.11": "sha256WithRSAEncryption",
  "1.2.840.113549.1.1.12": "sha384WithRSAEncryption",
  "1.2.840.113549.1.1.13": "sha512WithRSAEncryption",
  "1.2.840.10045.4.1": "ecdsa-with-SHA1",
  "1.2.840.10045.4.3.2": "ecdsa-with-SHA256",
  "1.2.840.10045.4.3.3": "ecdsa-with-SHA384",
  "1.2.840.10045.4.3.4": "ecdsa-with-SHA512",
  "1.2.840.10040.4.3": "dsa-with-SHA1",
  "2.16.840.1.101.3.4.3.2": "dsa-with-SHA256",
  "1.3.101.112": code`Ed25519`,
  "1.3.101.113": code`Ed448`
};
var ENCRYPTIONS = {
  "1.2.840.113549.1.5.13": "PBES2",
  "1.2.840.113549.1.5.3": "PBE-MD5-DES",
  "1.2.840.113549.1.5.10": "PBE-SHA1-DES",
  "1.2.840.113549.1.12.1.3": "PBE-SHA1-3DES",
  "1.2.840.113549.1.12.1.6": "PBE-SHA1-RC2-40"
};
var OID_PKCS7_DATA = "1.2.840.113549.1.7.1";
var OID_PKCS7_PREFIX = "1.2.840.113549.1.7.";
var isTime = (node) => node?.tag === TAG2.utcTime || node?.tag === TAG2.generalizedTime;
var isSequence = (node) => node?.tag === TAG2.sequence;
function algorithmName(table, oid2) {
  if (!oid2) return void 0;
  return table[oid2] ?? oid2;
}
function describeSpki(data, spki2) {
  const [algorithm, key] = spki2?.children ?? [];
  const oid2 = oidOf(data, algorithm?.children[0]);
  const name = algorithmName(KEY_ALGORITHMS, oid2);
  const params = algorithm?.children[1];
  const result = { keyAlgorithm: name };
  if (name === "RSA" || name === "RSA-PSS") {
    const inner = nested(data, key);
    if (inner) {
      try {
        result.bits = integerBits(inner, readDer(inner).children[0]);
      } catch {
      }
    }
  } else if (name === "EC") {
    const curve = CURVES[oidOf(data, params) ?? ""];
    if (curve) Object.assign(result, { curve: curve.name, bits: curve.bits });
  } else if (name === "DSA" || name === "DH") {
    result.bits = integerBits(data, params?.children[0]) || void 0;
  }
  return result;
}
function describePkcs8(data, nodes) {
  const [, algorithm, privateKey] = nodes;
  const oid2 = oidOf(data, algorithm?.children[0]);
  const name = algorithmName(KEY_ALGORITHMS, oid2);
  const result = { keyAlgorithm: name };
  if (name === "RSA" || name === "RSA-PSS") {
    const inner = nested(data, privateKey);
    if (inner) {
      try {
        result.bits = integerBits(inner, readDer(inner).children[1]);
      } catch {
      }
    }
  } else if (name === "EC") {
    const curve = CURVES[oidOf(data, algorithm?.children[1]) ?? ""];
    if (curve) Object.assign(result, { curve: curve.name, bits: curve.bits });
  } else if (name === "DSA" || name === "DH") {
    result.bits = integerBits(data, algorithm?.children[1]?.children[0]) || void 0;
  }
  return result;
}
function identify(data, root, hint = null) {
  if (root.tag === TAG2.oid) {
    const curve = CURVES[oidOf(data, root) ?? ""];
    return curve ? { kind: "ec-parameters", curve: curve.name, bits: curve.bits } : { kind: "unknown" };
  }
  if (!isSequence(root)) return { kind: "unknown" };
  const c = root.children;
  const [first, second, third] = c;
  if (c.length === 3 && isSequence(first) && isSequence(second) && third?.tag === TAG2.bitString) {
    const signatureAlgorithm = algorithmName(SIGNATURES, oidOf(data, second?.children[0]));
    const tbs = first?.children ?? [];
    if (tbs.some(isTime)) return { kind: "crl", signatureAlgorithm };
    const validity = tbs.findIndex(
      (node) => isSequence(node) && node.children.length === 2 && node.children.every(isTime)
    );
    if (validity >= 0) {
      return { kind: "certificate", signatureAlgorithm, ...describeSpki(data, tbs[validity + 2]) };
    }
    if (smallInteger(data, tbs[0]) === 0 && isSequence(tbs[1]) && isSequence(tbs[2])) {
      return { kind: "csr", signatureAlgorithm, ...describeSpki(data, tbs[2]) };
    }
  }
  if (c.length === 2 && isSequence(first) && first?.children[0]?.tag === TAG2.oid && second?.tag === TAG2.bitString) {
    return { kind: "public-key", ...describeSpki(data, root) };
  }
  if (c.length === 2 && isSequence(first) && first?.children[0]?.tag === TAG2.oid && second?.tag === TAG2.octetString) {
    const oid2 = oidOf(data, first.children[0]);
    return { kind: "encrypted-private-key", encryption: algorithmName(ENCRYPTIONS, oid2) };
  }
  const version = smallInteger(data, first);
  if ((version === 0 || version === 1) && isSequence(second) && second?.children[0]?.tag === TAG2.oid && third?.tag === TAG2.octetString) {
    return { kind: "private-key", ...describePkcs8(data, c) };
  }
  if (version === 1 && second?.tag === TAG2.octetString && c.length <= 4) {
    const parameters = c.find((node) => node.tag === TAG2.context0);
    const curve = CURVES[oidOf(data, parameters?.children[0]) ?? ""];
    return {
      kind: "ec-private-key",
      keyAlgorithm: "EC",
      ...curve ? { curve: curve.name, bits: curve.bits } : {}
    };
  }
  const allIntegers = c.length > 0 && c.every((node) => node.tag === TAG2.integer);
  if (allIntegers && version === 0 && c.length === 9) {
    return { kind: "rsa-private-key", keyAlgorithm: "RSA", bits: integerBits(data, second) };
  }
  if (allIntegers && version === 0 && c.length === 6) {
    return { kind: "dsa-private-key", keyAlgorithm: "DSA", bits: integerBits(data, second) };
  }
  if (allIntegers && (c.length === 2 || c.length === 3)) {
    const generator = smallInteger(data, second);
    const dh = hint === PEM_LABEL["dh-parameters"] || hint !== PEM_LABEL["rsa-public-key"] && (c.length === 3 || generator === 2 || generator === 5);
    return dh ? { kind: "dh-parameters", keyAlgorithm: "DH", bits: integerBits(data, first) } : { kind: "rsa-public-key", keyAlgorithm: "RSA", bits: integerBits(data, first) };
  }
  const contentType = oidOf(data, first);
  if (contentType?.startsWith(OID_PKCS7_PREFIX)) return { kind: "pkcs7" };
  if (version === 3 && isSequence(second) && oidOf(data, second?.children[0]) === OID_PKCS7_DATA) {
    return { kind: "pkcs12" };
  }
  return { kind: "unknown" };
}
var BEGIN_HEAD2 = /^-----BEGIN ([A-Z0-9 #/_-]{1,64})-----/;
var END_HEAD = /^-----END ([A-Z0-9 #/_-]{1,64})-----/;
var HEAD_SPAN2 = 80;
function* pemBlocks(text) {
  let cursor = 0;
  for (; ; ) {
    const begin = text.indexOf("-----BEGIN ", cursor);
    if (begin === -1) return;
    const head = BEGIN_HEAD2.exec(text.slice(begin, begin + HEAD_SPAN2));
    if (!head) {
      cursor = begin + 1;
      continue;
    }
    const bodyStart = begin + head[0].length;
    let search = bodyStart;
    for (; ; ) {
      const end = text.indexOf("-----END ", search);
      if (end === -1) return;
      const tail = END_HEAD.exec(text.slice(end, end + HEAD_SPAN2));
      if (tail) {
        yield [head[1] ?? "", text.slice(bodyStart, end), tail[1] ?? ""];
        cursor = end + tail[0].length;
        break;
      }
      search = end + 1;
    }
  }
}
var BEGIN_LINE = /-----BEGIN ([^-\n]{1,64})-----/;
var HEX_ONLY = /^(?:[0-9a-fA-F]{2}[\s:]*)+$/;
function hexToBytes(text) {
  const digits = text.replace(/[\s:]/g, "");
  const out = new Uint8Array(digits.length / 2);
  for (let index = 0; index < out.length; index += 1) {
    out[index] = parseInt(digits.slice(index * 2, index * 2 + 2), 16);
  }
  return out;
}
function readInput(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.includes("-----BEGIN ")) {
    const blocks = [];
    let index = 0;
    for (const [label, body, endLabel] of pemBlocks(trimmed)) {
      index += 1;
      if (label !== endLabel) throw new ToolError(s6.unclosed(label));
      const lines = body.split(/\r?\n/).map((line) => line.trim());
      if (lines.some((line) => /^Proc-Type:\s*4,\s*ENCRYPTED/i.test(line))) {
        throw new ToolError(s6.legacyEncrypted);
      }
      const data = lines.filter((line) => line && !/^[A-Za-z-]+:/.test(line)).join("");
      try {
        blocks.push({ label, der: base64ToBytes(data) });
      } catch {
        throw new ToolError(s6.badBase64(index));
      }
    }
    if (blocks.length === 0) {
      const begin = BEGIN_LINE.exec(trimmed);
      throw new ToolError(s6.unclosed(begin?.[1] ?? ""));
    }
    return blocks;
  }
  if (/^30/.test(trimmed) && HEX_ONLY.test(trimmed))
    return [{ label: null, der: hexToBytes(trimmed) }];
  try {
    return [{ label: null, der: base64ToBytes(trimmed) }];
  } catch {
    throw new ToolError(s6.notPem);
  }
}
function toPem(der, label) {
  const base64 = bytesToBase64(der);
  const lines = base64.match(/.{1,64}/g) ?? [];
  return [`-----BEGIN ${label}-----`, ...lines, `-----END ${label}-----`, ""].join("\n");
}
var LABEL_CHOICES = {
  auto: "",
  certificate: PEM_LABEL.certificate,
  csr: PEM_LABEL.csr,
  crl: PEM_LABEL.crl,
  "public-key": PEM_LABEL["public-key"],
  "private-key": PEM_LABEL["private-key"],
  "encrypted-private-key": PEM_LABEL["encrypted-private-key"],
  "rsa-private-key": PEM_LABEL["rsa-private-key"],
  "rsa-public-key": PEM_LABEL["rsa-public-key"],
  "ec-private-key": PEM_LABEL["ec-private-key"],
  pkcs7: PEM_LABEL.pkcs7
};
function convertBlock(block, index, options) {
  let root;
  try {
    root = readDer(block.der);
  } catch (error) {
    if (error instanceof DerError && error.reason === "deep") throw new ToolError(s6.tooDeep);
    throw new ToolError(s6.notDer(index));
  }
  if (root.end !== block.der.length) {
    throw new ToolError(s6.trailing(index, block.der.length - root.end));
  }
  const identity = identify(block.der, root, block.label);
  const kindName = KIND_NAME[identity.kind];
  const natural = identity.kind === "unknown" || identity.kind === "pkcs12" ? null : PEM_LABEL[identity.kind];
  const chosen = LABEL_CHOICES[options.label] || null;
  const pemLabel = chosen ?? natural ?? block.label;
  const pem = pemLabel ? toPem(block.der, pemLabel) : null;
  const base64 = bytesToBase64(block.der);
  const rows = [{ label: s6.kind, value: kindName }];
  if (identity.keyAlgorithm) rows.push({ label: s6.keyAlgorithm, value: identity.keyAlgorithm });
  if (identity.bits) rows.push({ label: s6.keySize, value: s6.bits(identity.bits) });
  if (identity.curve) rows.push({ label: s6.curve, value: identity.curve, mono: true });
  if (identity.signatureAlgorithm) {
    rows.push({ label: s6.signatureAlgorithm, value: identity.signatureAlgorithm, mono: true });
  }
  if (identity.encryption)
    rows.push({ label: s6.encryption, value: identity.encryption, mono: true });
  if (pemLabel) rows.push({ label: s6.label, value: pemLabel, mono: true });
  rows.push({ label: s6.derSize, value: s6.bytes(block.der.length) });
  const sections = [{ kind: "rows", rows }];
  if (PRIVATE.has(identity.kind))
    sections.push({ kind: "note", tone: "warn", text: s6.privateWarning });
  if (identity.kind === "pkcs12") sections.push({ kind: "note", tone: "info", text: s6.pkcs12Note });
  if (identity.kind === "unknown")
    sections.push({ kind: "note", tone: "info", text: s6.unknownNote });
  if (block.label && natural && block.label !== natural && !chosen) {
    sections.push({ kind: "note", tone: "warn", text: s6.labelMismatch(block.label, natural) });
  }
  if (pem) sections.push({ kind: "code", title: s6.pem, text: pem });
  else sections.push({ kind: "note", tone: "warn", text: s6.needLabel });
  sections.push({ kind: "code", title: s6.base64, text: base64, wrap: true });
  return {
    index,
    identity,
    kindName,
    pemLabel,
    pem,
    base64,
    der: block.der,
    readout: { sections }
  };
}
function convert3(text, options) {
  const blocks = readInput(text);
  if (blocks.length === 0) return { blocks: [], total: 0 };
  return {
    blocks: blocks.slice(0, MAX_BLOCKS2).map((block, index) => convertBlock(block, index + 1, options)),
    total: blocks.length
  };
}

// ../../../eaglekit/src/tools/security/pem-der-converter/options.ts
var fields3 = {
  label: field.select(
    s6.pemLabel,
    {
      auto: s6.automatic,
      certificate: code`CERTIFICATE`,
      csr: code`CERTIFICATE REQUEST`,
      crl: code`X509 CRL`,
      "public-key": code`PUBLIC KEY`,
      "private-key": code`PRIVATE KEY`,
      "encrypted-private-key": code`ENCRYPTED PRIVATE KEY`,
      "rsa-private-key": code`RSA PRIVATE KEY`,
      "rsa-public-key": code`RSA PUBLIC KEY`,
      "ec-private-key": code`EC PRIVATE KEY`,
      pkcs7: code`PKCS7`
    },
    "auto",
    { help: s6.pemLabelHelp }
  )
};

// ../../.jellykit-build/entry-security.mjs
var REG = {};
REG["encrypt-file"] = { contract: "convert", io: "file", call: (args, ctx) => convert(args.file, args, { signal: ctx.signal }), fields };
REG["jwk-pem-converter"] = { contract: "convert", io: "text", call: (args) => convert2(args.text, args), fields: fields2 };
REG["pem-der-converter"] = { contract: "convert", io: "text", call: (args) => convert3(args.text, args), fields: fields3 };
var TOOLS = REG;
export {
  TOOLS
};
