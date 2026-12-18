var __freeze = Object.freeze;
var __defProp = Object.defineProperty;
var __template = (cooked, raw) => __freeze(__defProp(cooked, "raw", { value: __freeze(raw || cooked.slice()) }));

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

// ../../../eaglekit/src/lib/text.ts
var encoder = new TextEncoder();
var CR = 13;
var LF = 10;
function isAscii(code2) {
  return code2 < 128;
}
var segmenter;
function clusters(text) {
  if (segmenter === void 0) {
    segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
  }
  if (!segmenter) return [...text].length;
  let count = 0;
  for (const _ of segmenter.segment(text)) count += 1;
  return count;
}
function charCount(text) {
  const length = text.length;
  let count = 0;
  let index = 0;
  while (index < length) {
    const code2 = text.charCodeAt(index);
    if (isAscii(code2)) {
      index += code2 === CR && text.charCodeAt(index + 1) === LF ? 2 : 1;
      count += 1;
      continue;
    }
    let start = index;
    const before = index > 0 ? text.charCodeAt(index - 1) : -1;
    if (before >= 0 && isAscii(before) && before !== CR && before !== LF) {
      start -= 1;
      count -= 1;
    }
    let end = index + 1;
    while (end < length) {
      const previous = text.charCodeAt(end - 1);
      const current = text.charCodeAt(end);
      if (isAscii(previous) && isAscii(current) && !(previous === CR && current === LF)) break;
      end += 1;
    }
    count += clusters(text.slice(start, end));
    index = end;
  }
  return count;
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
function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count, 0)} ${count === 1 ? singular : plural}`;
}

// ../../../eaglekit/src/tools/social/meta-tag-generator/strings.ts
var s = defineStrings("social/meta-tag-generator", {
  formTitle: "Page details",
  resultTitle: "Meta tags",
  title: "Page title",
  titleDefault: "Handmade Ceramic Mugs | Clay & Kiln Studio",
  description: "Description",
  descriptionDefault: "Wheel-thrown stoneware mugs glazed in small batches. Dishwasher safe, made to order and shipped in plastic-free packaging.",
  url: "Page address (canonical)",
  urlHelp: "The full address, starting with https://. Leave empty to skip it.",
  siteName: "Site name",
  siteNameDefault: "Clay & Kiln Studio",
  image: "Share image address",
  imageHelp: "A full address. About 1200 \xD7 630 pixels suits most link cards.",
  imageAlt: "Share image description",
  imageAltHelp: "Read aloud by screen readers when the card is shown.",
  ogType: "Open Graph type",
  website: "Website",
  article: "Article",
  profile: "Profile",
  locale: "Locale",
  localeHelp: "Language and region, such as en_US or fr_FR. Leave empty to skip it.",
  twitterCard: "Card size",
  summary: "Small image",
  largeImage: "Large image",
  twitterSite: "Site account",
  twitterCreator: "Author account",
  handleHelp: "An @handle, or leave empty.",
  robots: "Search engines",
  robotsIndex: "Index and follow links",
  robotsNoindex: "Do not index, follow links",
  robotsNofollow: "Index, do not follow links",
  robotsNone: "Do not index or follow",
  robotsOmit: "Leave out (same as index)",
  basics: "Include charset and viewport",
  repeatTwitter: "Repeat title, description and image as twitter: tags",
  repeatTwitterHelp: "Cards read the Open Graph tags when these are missing.",
  download: "Download",
  noTitle: "Enter a page title.",
  badUrl: (what) => `The ${what} must be a full address starting with http:// or https://.`,
  urlWhat: "page address",
  imageWhat: "image address",
  badHandle: (handle) => `"${handle}" is not an account handle. Use up to 15 letters, digits or underscores, with or without the @.`,
  badLocale: (locale) => `"${locale}" is not a locale. Write a language and region joined by an underscore, such as en_US.`,
  tagCount: (count) => `${pluralize(count, "tag")} ready to paste into the head`,
  titleLength: (count) => `The title is ${pluralize(count, "character")} long. Search results usually show around the first 60, so the end may be cut off.`,
  descriptionLong: (count) => `The description is ${pluralize(count, "character")} long. Search results usually show around 150 to 160, so the end may be cut off.`,
  descriptionShort: (count) => `The description is only ${pluralize(count, "character")} long. A sentence or two (70 to 160 characters) gives people more reason to click.`,
  noDescription: "There is no description, so search engines and link cards will pick text from the page themselves.",
  noImage: "There is no share image, so most link cards will show text only.",
  noAlt: "The share image has no description for people using screen readers.",
  smallCardImage: "The large image card needs a share image. Without one, it shows as a small text card.",
  titleChars: "Title characters",
  descriptionChars: "Description characters",
  html: "HTML"
});

// ../../../eaglekit/src/tools/social/meta-tag-generator/logic.ts
var TITLE_SOFT_LIMIT = 60;
var DESCRIPTION_SOFT_MAX = 160;
var DESCRIPTION_SOFT_MIN = 70;
var ROBOTS = {
  index: code`index, follow`,
  noindex: code`noindex, follow`,
  nofollow: code`index, nofollow`,
  none: code`noindex, nofollow`
};
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function tidy(text) {
  return text.replace(/\s+/g, " ").trim();
}
function checkAbsoluteUrl(raw, what) {
  const text = raw.trim();
  let parsed;
  try {
    if (/\s/.test(text)) throw new TypeError();
    parsed = new URL(text);
  } catch {
    throw new ToolError(s.badUrl(what));
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ToolError(s.badUrl(what));
  }
  return text;
}
function normaliseHandle(raw) {
  const text = raw.trim();
  if (!text) return "";
  const bare = text.startsWith("@") ? text.slice(1) : text;
  if (!/^[A-Za-z0-9_]{1,15}$/.test(bare)) throw new ToolError(s.badHandle(text));
  return `@${bare}`;
}
function normaliseLocale(raw) {
  const text = raw.trim();
  if (!text) return "";
  if (!/^[a-z]{2,3}_[A-Z]{2}$/.test(text)) throw new ToolError(s.badLocale(text));
  return text;
}
var meta = (attribute, key, value) => code`<meta ${attribute}="${key}" content="${escapeHtml(value)}">`;
function buildMetaTags(input) {
  const title = tidy(input.title);
  if (!title) throw new ToolError(s.noTitle);
  const description = tidy(input.description);
  const url = input.url.trim() ? checkAbsoluteUrl(input.url, s.urlWhat) : "";
  const image = input.image.trim() ? checkAbsoluteUrl(input.image, s.imageWhat) : "";
  const imageAlt = tidy(input.imageAlt);
  const siteName = tidy(input.siteName);
  const locale = normaliseLocale(input.locale);
  const site = normaliseHandle(input.twitterSite);
  const creator = normaliseHandle(input.twitterCreator);
  const lines2 = [];
  if (input.basics) {
    lines2.push(code`<meta charset="utf-8">`);
    lines2.push(meta("name", "viewport", code`width=device-width, initial-scale=1`));
  }
  lines2.push(code`<title>${escapeHtml(title)}</title>`);
  if (description) lines2.push(meta("name", "description", description));
  if (input.robots !== "omit") lines2.push(meta("name", "robots", ROBOTS[input.robots]));
  if (url) lines2.push(code`<link rel="canonical" href="${escapeHtml(url)}">`);
  lines2.push(meta("property", "og:type", input.ogType));
  lines2.push(meta("property", "og:title", title));
  if (description) lines2.push(meta("property", "og:description", description));
  if (url) lines2.push(meta("property", "og:url", url));
  if (siteName) lines2.push(meta("property", "og:site_name", siteName));
  if (image) {
    lines2.push(meta("property", "og:image", image));
    if (imageAlt) lines2.push(meta("property", "og:image:alt", imageAlt));
  }
  if (locale) lines2.push(meta("property", "og:locale", locale));
  lines2.push(meta("name", "twitter:card", input.twitterCard));
  if (site) lines2.push(meta("name", "twitter:site", site));
  if (creator) lines2.push(meta("name", "twitter:creator", creator));
  if (input.repeatTwitter) {
    lines2.push(meta("name", "twitter:title", title));
    if (description) lines2.push(meta("name", "twitter:description", description));
    if (image) {
      lines2.push(meta("name", "twitter:image", image));
      if (imageAlt) lines2.push(meta("name", "twitter:image:alt", imageAlt));
    }
  }
  const titleChars = charCount(title);
  const descriptionChars = charCount(description);
  const warnings = [];
  if (titleChars > TITLE_SOFT_LIMIT) warnings.push(s.titleLength(titleChars));
  if (!description) warnings.push(s.noDescription);
  else if (descriptionChars > DESCRIPTION_SOFT_MAX)
    warnings.push(s.descriptionLong(descriptionChars));
  else if (descriptionChars < DESCRIPTION_SOFT_MIN)
    warnings.push(s.descriptionShort(descriptionChars));
  if (!image) {
    warnings.push(input.twitterCard === "summary_large_image" ? s.smallCardImage : s.noImage);
  } else if (!imageAlt) warnings.push(s.noAlt);
  return { html: lines2.join("\n"), tags: lines2.length, warnings, titleChars, descriptionChars };
}
function calculate(input) {
  const result = buildMetaTags(input);
  const sections = [
    {
      kind: "stats",
      stats: [
        { label: s.titleChars, value: String(result.titleChars) },
        { label: s.descriptionChars, value: String(result.descriptionChars) }
      ]
    },
    { kind: "code", title: s.html, text: result.html, wrap: true },
    ...result.warnings.map((text) => ({ kind: "note", tone: "warn", text }))
  ];
  return { summary: { tone: "ok", text: s.tagCount(result.tags) }, sections };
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

// ../../../eaglekit/src/tools/social/meta-tag-generator/options.ts
var fields = {
  title: field.text(s.title, s.titleDefault, { maxLength: 300 }),
  description: field.text(s.description, s.descriptionDefault, {
    multiline: true,
    maxLength: 2e3
  }),
  url: field.text(s.url, "https://example.com/mugs/", {
    mono: true,
    inputMode: "url",
    maxLength: 2048,
    help: s.urlHelp
  }),
  siteName: field.text(s.siteName, s.siteNameDefault, { maxLength: 200 }),
  image: field.text(s.image, "https://example.com/images/mugs-1200x630.jpg", {
    mono: true,
    inputMode: "url",
    maxLength: 2048,
    help: s.imageHelp
  }),
  imageAlt: field.text(s.imageAlt, "", { maxLength: 420, help: s.imageAltHelp }),
  ogType: field.select(
    s.ogType,
    { website: s.website, article: s.article, profile: s.profile },
    "website"
  ),
  locale: field.text(s.locale, "", { mono: true, maxLength: 20, help: s.localeHelp }),
  twitterCard: field.segmented(
    s.twitterCard,
    { summary_large_image: s.largeImage, summary: s.summary },
    "summary_large_image"
  ),
  twitterSite: field.text(s.twitterSite, "", { mono: true, maxLength: 40, help: s.handleHelp }),
  twitterCreator: field.text(s.twitterCreator, "", {
    mono: true,
    maxLength: 40,
    help: s.handleHelp
  }),
  robots: field.select(
    s.robots,
    {
      omit: s.robotsOmit,
      index: s.robotsIndex,
      noindex: s.robotsNoindex,
      nofollow: s.robotsNofollow,
      none: s.robotsNone
    },
    "omit"
  ),
  basics: field.toggle(s.basics, false),
  repeatTwitter: field.toggle(s.repeatTwitter, false, { help: s.repeatTwitterHelp })
};

// ../../../eaglekit/src/tools/social/schema-markup-generator/strings.ts
var s2 = defineStrings("social/schema-markup-generator", {
  formTitle: "Details",
  resultTitle: "JSON-LD",
  type: "Type",
  article: "Article",
  product: "Product",
  faq: "FAQ page",
  localBusiness: "Local business",
  event: "Event",
  recipe: "Recipe",
  name: "Name or headline",
  nameDefault: "Stoneware Mug, Sea Glaze",
  description: "Description",
  descriptionDefault: "A 350 ml wheel-thrown stoneware mug, dipped by hand in a blue-green glaze.",
  url: "Page address",
  image: "Image address",
  addressHelp: "A full address starting with https://.",
  articleType: "Kind of article",
  articlePlain: "Article",
  newsArticle: "News article",
  blogPosting: "Blog post",
  authorName: "Author",
  publisherName: "Publisher",
  datePublished: "Published",
  dateModified: "Last updated",
  dateHelp: "YYYY-MM-DD, or with a time such as 2026-12-01T19:30+01:00.",
  brand: "Brand",
  brandDefault: "Clay & Kiln Studio",
  hoursPlaceholder: "Mo-Fr 09:00-17:30",
  yieldPlaceholder: "4 servings",
  sku: "SKU",
  price: "Price",
  priceHelp: "Digits with a dot for decimals, such as 24.50.",
  currency: "Currency",
  currencyHelp: "Three-letter code, such as USD, EUR or GBP.",
  availability: "Availability",
  inStock: "In stock",
  outOfStock: "Out of stock",
  preOrder: "Pre-order",
  ratingValue: "Average rating",
  ratingHelp: "Out of 5. Leave empty if there are no reviews.",
  reviewCount: "Number of reviews",
  faqText: "Questions and answers",
  faqHelp: "Start each question with Q: and each answer with A:. Longer answers may run over several lines.",
  faqDefault: "Q: Are the mugs dishwasher safe?\nA: Yes. The glaze is fired at 1,240 \xB0C and stands up to everyday dishwasher use.\nQ: How long does an order take?\nA: Each mug is made to order, so allow about two weeks before it ships.",
  businessType: "Kind of business",
  businessPlain: "Local business",
  store: "Store",
  restaurant: "Restaurant",
  cafe: "Caf\xE9 or coffee shop",
  professionalService: "Professional service",
  telephone: "Telephone",
  street: "Street address",
  locality: "Town or city",
  region: "Region or state",
  postalCode: "Postal code",
  country: "Country",
  countryHelp: "Two-letter code, such as US, GB or DE.",
  priceRange: "Price range",
  openingHours: "Opening hours",
  openingHoursHelp: "One period per line, such as Mo-Fr 09:00-17:30 or Sa 10:00-14:00.",
  startDate: "Starts",
  endDate: "Ends",
  attendance: "Attendance",
  inPerson: "In person",
  online: "Online",
  mixed: "Both",
  locationName: "Venue",
  organizerName: "Organizer",
  prepMinutes: "Preparation time (minutes)",
  cookMinutes: "Cooking time (minutes)",
  recipeYield: "Yield",
  recipeCategory: "Course",
  recipeCuisine: "Cuisine",
  ingredients: "Ingredients",
  ingredientsHelp: "One per line.",
  instructions: "Steps",
  instructionsHelp: "One step per line.",
  wrap: "Wrap in a script tag",
  download: "Download",
  noName: "Enter a name or headline.",
  badUrl: (label) => `${label} must be a full address starting with http:// or https://.`,
  badDate: (label, text) => `${label}: "${text}" is not a date. Write it as YYYY-MM-DD, or with a time such as 2026-12-01T19:30+01:00.`,
  endBeforeStart: "The event ends before it starts.",
  badPrice: (text) => `"${text}" is not a price. Use digits with a dot for decimals, such as 24.50, and no currency sign.`,
  badCurrency: (text) => `"${text}" is not a currency code. Use three capital letters, such as EUR.`,
  noCurrency: "Enter the currency of the price.",
  badRating: (text) => `"${text}" is not a rating between 1 and 5.`,
  badCount: (text) => `"${text}" is not a whole number of reviews.`,
  ratingNeedsCount: "Enter both the average rating and the number of reviews, or neither.",
  badCountry: (text) => `"${text}" is not a two-letter country code.`,
  badHours: (line, text) => `Opening hours line ${line}: "${text}" is not in the form Mo-Fr 09:00-17:30.`,
  noFaq: "Add at least one question, starting with Q:, and its answer, starting with A:.",
  faqNoAnswer: (question) => `The question "${question}" has no answer. Add a line starting with A:.`,
  faqNoQuestion: (answer) => `The answer "${answer}" has no question. Write the question after Q:.`,
  faqStray: (line) => `FAQ line ${line} comes before any question. Start the first question with Q:.`,
  noStart: "Enter the date the event starts.",
  ready: (type) => `${type} markup ready`,
  noOffer: "There is no price, rating or review count. Search engines show product results only when at least one of these is present.",
  noImageRecipe: "Recipes need an image to appear as rich results.",
  noAddress: "Add at least the street and town so search engines can place the business.",
  noLocation: "An in-person event needs a venue or an address to appear in event results.",
  testIt: "Check the result with a structured data testing tool before publishing. Markup must describe what is visible on the page."
});

// ../../../eaglekit/src/tools/social/schema-markup-generator/logic.ts
var TYPE_LABEL = {
  article: s2.article,
  product: s2.product,
  faq: s2.faq,
  localBusiness: s2.localBusiness,
  event: s2.event,
  recipe: s2.recipe
};
var SCHEMA = code`https://schema.org`;
function tidy2(text) {
  return text.replace(/\s+/g, " ").trim();
}
function lines(text) {
  return text.split(/\r\n|\r|\n/).map((line) => line.trim()).filter(Boolean);
}
function put(target, key, value) {
  if (value === void 0 || value === "") return;
  if (Array.isArray(value) && value.length === 0) return;
  target[key] = value;
}
function checkUrl(raw, label) {
  const text = raw.trim();
  if (!text) return "";
  let url;
  try {
    if (/\s/.test(text)) throw new TypeError();
    url = new URL(text);
  } catch {
    throw new ToolError(s2.badUrl(label));
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new ToolError(s2.badUrl(label));
  return text;
}
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function checkDate(raw, label) {
  const text = raw.trim();
  if (!text) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-](\d{2}):(\d{2}))?)?$/.exec(
    text
  );
  const bad = () => new ToolError(s2.badDate(label, text));
  if (!match) throw bad();
  const [, y, mo, d, h, mi, sec, zh, zm] = match;
  const month = Number(mo);
  if (month < 1 || month > 12) throw bad();
  const day = Number(d);
  if (day < 1 || day > daysInMonth(Number(y), month)) throw bad();
  if (h !== void 0 && Number(h) > 23) throw bad();
  if (mi !== void 0 && Number(mi) > 59) throw bad();
  if (sec !== void 0 && Number(sec) > 59) throw bad();
  if (zh !== void 0 && Number(zh) > 23) throw bad();
  if (zm !== void 0 && Number(zm) > 59) throw bad();
  return text;
}
function isoDuration(minutes) {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (whole === 0) return code`PT0M`;
  return code`PT${hours ? `${hours}H` : ""}${rest ? `${rest}M` : ""}`;
}
function checkPrice(raw) {
  const text = raw.trim();
  if (!text) return "";
  if (!/^\d+(?:\.\d+)?$/.test(text)) throw new ToolError(s2.badPrice(text));
  return text;
}
function checkCurrency(raw, needed) {
  const text = raw.trim();
  if (!text) {
    if (needed) throw new ToolError(s2.noCurrency);
    return "";
  }
  if (!/^[A-Za-z]{3}$/.test(text)) throw new ToolError(s2.badCurrency(text));
  return text.toUpperCase();
}
function rating(input) {
  const value = input.ratingValue.trim();
  const count = input.reviewCount.trim();
  if (!value && !count) return void 0;
  if (!value || !count) throw new ToolError(s2.ratingNeedsCount);
  const number = Number(value);
  if (!/^\d+(?:\.\d+)?$/.test(value) || number < 1 || number > 5) {
    throw new ToolError(s2.badRating(value));
  }
  if (!/^\d+$/.test(count) || Number(count) < 1) throw new ToolError(s2.badCount(count));
  return {
    "@type": code`AggregateRating`,
    ratingValue: value,
    bestRating: "5",
    reviewCount: count
  };
}
function offer(input, url) {
  const price = checkPrice(input.price);
  if (!price) return void 0;
  const result = { "@type": code`Offer` };
  put(result, "price", price);
  put(result, "priceCurrency", checkCurrency(input.currency, true));
  put(result, "availability", `${SCHEMA}/${input.availability}`);
  put(result, "url", url);
  return result;
}
function postalAddress(input) {
  const country = input.country.trim();
  if (country && !/^[A-Za-z]{2}$/.test(country)) throw new ToolError(s2.badCountry(country));
  const address = { "@type": code`PostalAddress` };
  put(address, "streetAddress", tidy2(input.street));
  put(address, "addressLocality", tidy2(input.locality));
  put(address, "addressRegion", tidy2(input.region));
  put(address, "postalCode", tidy2(input.postalCode));
  put(address, "addressCountry", country.toUpperCase());
  return Object.keys(address).length > 1 ? address : void 0;
}
var DAY = code`(?:Mo|Tu|We|Th|Fr|Sa|Su)`;
var DAYS = `${DAY}(?:-${DAY})?(?:,${DAY}(?:-${DAY})?)*`;
var TIME = "(?:[01]\\d|2[0-3]):[0-5]\\d|24:00";
var HOURS = new RegExp(`^${DAYS} (?:${TIME})-(?:${TIME})$`);
function openingHours(text) {
  return lines(text).map((line, index) => {
    const tidied = line.replace(/\s+/g, " ");
    if (!HOURS.test(tidied)) throw new ToolError(s2.badHours(index + 1, line));
    return tidied;
  });
}
function faqPairs(text) {
  const pairs = [];
  let current = null;
  let into = "question";
  const all = text.split(/\r\n|\r|\n/);
  for (let index = 0; index < all.length; index += 1) {
    const line = (all[index] ?? "").trim();
    if (!line) continue;
    const q = /^q\s*[:.)]\s*/i.exec(line);
    const a = /^a\s*[:.)]\s*/i.exec(line);
    if (q) {
      if (current && !current.answer) throw new ToolError(s2.faqNoAnswer(current.question));
      current = { question: line.slice(q[0].length), answer: "" };
      pairs.push(current);
      into = "question";
    } else if (a) {
      if (!current) throw new ToolError(s2.faqStray(index + 1));
      current.answer = tidy2(`${current.answer} ${line.slice(a[0].length)}`);
      into = "answer";
    } else {
      if (!current) throw new ToolError(s2.faqStray(index + 1));
      current[into] = tidy2(`${current[into]} ${line}`);
    }
  }
  const unasked = pairs.find((pair) => !pair.question && pair.answer);
  if (unasked) throw new ToolError(s2.faqNoQuestion(unasked.answer));
  const last = pairs[pairs.length - 1];
  if (last && !last.answer) throw new ToolError(s2.faqNoAnswer(last.question));
  if (pairs.length === 0) throw new ToolError(s2.noFaq);
  return pairs;
}
function buildSchema(input) {
  const warnings = [];
  const url = checkUrl(input.url, s2.url);
  const data = { "@context": SCHEMA };
  if (input.type === "faq") {
    data["@type"] = code`FAQPage`;
    put(data, "url", url);
    data.mainEntity = faqPairs(input.faqText).map(({ question, answer }) => ({
      "@type": code`Question`,
      name: question,
      acceptedAnswer: { "@type": code`Answer`, text: answer }
    }));
    return { data, warnings };
  }
  const name = tidy2(input.name);
  if (!name) throw new ToolError(s2.noName);
  const description = tidy2(input.description);
  const image = checkUrl(input.image, s2.image);
  switch (input.type) {
    case "article": {
      data["@type"] = input.articleType;
      put(data, "headline", name);
      put(data, "description", description);
      put(data, "image", image);
      if (tidy2(input.authorName)) {
        data.author = { "@type": code`Person`, name: tidy2(input.authorName) };
      }
      if (tidy2(input.publisherName)) {
        data.publisher = { "@type": code`Organization`, name: tidy2(input.publisherName) };
      }
      put(data, "datePublished", checkDate(input.datePublished, s2.datePublished));
      put(data, "dateModified", checkDate(input.dateModified, s2.dateModified));
      put(data, "mainEntityOfPage", url);
      break;
    }
    case "product": {
      data["@type"] = code`Product`;
      put(data, "name", name);
      put(data, "description", description);
      put(data, "image", image);
      put(data, "sku", tidy2(input.sku));
      if (tidy2(input.brand)) data.brand = { "@type": code`Brand`, name: tidy2(input.brand) };
      put(data, "url", url);
      const offers = offer(input, url);
      const aggregate = rating(input);
      put(data, "offers", offers);
      put(data, "aggregateRating", aggregate);
      if (!offers && !aggregate) warnings.push(s2.noOffer);
      break;
    }
    case "localBusiness": {
      data["@type"] = input.businessType;
      put(data, "name", name);
      put(data, "description", description);
      put(data, "image", image);
      put(data, "url", url);
      put(data, "telephone", tidy2(input.telephone));
      const address = postalAddress(input);
      put(data, "address", address);
      put(data, "priceRange", tidy2(input.priceRange));
      put(data, "openingHours", openingHours(input.openingHours));
      put(data, "aggregateRating", rating(input));
      if (!address?.streetAddress || !address.addressLocality) warnings.push(s2.noAddress);
      break;
    }
    case "event": {
      data["@type"] = code`Event`;
      put(data, "name", name);
      put(data, "description", description);
      put(data, "image", image);
      const start = checkDate(input.startDate, s2.startDate);
      if (!start) throw new ToolError(s2.noStart);
      const end = checkDate(input.endDate, s2.endDate);
      if (end && end.slice(0, 10) < start.slice(0, 10)) throw new ToolError(s2.endBeforeStart);
      const zoned = (text) => /(?:Z|[+-]\d{2}:\d{2})$/.test(text);
      if (end.includes("T") && start.includes("T") && zoned(end) === zoned(start) && Date.parse(end) < Date.parse(start)) {
        throw new ToolError(s2.endBeforeStart);
      }
      put(data, "startDate", start);
      put(data, "endDate", end);
      const mode = { offline: code`Offline`, online: code`Online`, mixed: code`Mixed` }[input.attendance];
      data.eventAttendanceMode = `${SCHEMA}/${mode}EventAttendanceMode`;
      const places = [];
      if (input.attendance !== "online") {
        const place = { "@type": code`Place` };
        put(place, "name", tidy2(input.locationName));
        put(place, "address", postalAddress(input));
        if (Object.keys(place).length > 1) places.push(place);
        else warnings.push(s2.noLocation);
      }
      if (input.attendance !== "offline" && url) {
        places.push({ "@type": code`VirtualLocation`, url });
      }
      if (places.length === 1 && places[0]) data.location = places[0];
      else if (places.length > 1) data.location = places;
      if (tidy2(input.organizerName)) {
        data.organizer = { "@type": code`Organization`, name: tidy2(input.organizerName) };
      }
      put(data, "offers", offer(input, url));
      put(data, "url", url);
      break;
    }
    case "recipe": {
      data["@type"] = code`Recipe`;
      put(data, "name", name);
      put(data, "description", description);
      put(data, "image", image);
      if (!image) warnings.push(s2.noImageRecipe);
      if (tidy2(input.authorName)) {
        data.author = { "@type": code`Person`, name: tidy2(input.authorName) };
      }
      put(data, "datePublished", checkDate(input.datePublished, s2.datePublished));
      if (input.prepMinutes > 0) data.prepTime = isoDuration(input.prepMinutes);
      if (input.cookMinutes > 0) data.cookTime = isoDuration(input.cookMinutes);
      if (input.prepMinutes > 0 || input.cookMinutes > 0) {
        data.totalTime = isoDuration(input.prepMinutes + input.cookMinutes);
      }
      put(data, "recipeYield", tidy2(input.recipeYield));
      put(data, "recipeCategory", tidy2(input.recipeCategory));
      put(data, "recipeCuisine", tidy2(input.recipeCuisine));
      put(data, "recipeIngredient", lines(input.ingredients));
      put(
        data,
        "recipeInstructions",
        lines(input.instructions).map((text) => ({ "@type": code`HowToStep`, text }))
      );
      put(data, "aggregateRating", rating(input));
      put(data, "url", url);
      break;
    }
  }
  return { data, warnings };
}
var _a;
function render(data, wrap) {
  const json = JSON.stringify(data, null, 2);
  if (!wrap) return json;
  return [
    code`<script type="application/ld+json">`,
    json.replace(/</g, "\\u003c"),
    code(_a || (_a = __template(["<\/script>"])))
  ].join("\n");
}
function calculate2(input) {
  const { data, warnings } = buildSchema(input);
  const sections = [
    { kind: "code", title: s2.resultTitle, text: render(data, input.wrap) },
    ...warnings.map((text) => ({ kind: "note", tone: "warn", text })),
    { kind: "note", tone: "info", text: s2.testIt }
  ];
  return { summary: { tone: "ok", text: s2.ready(TYPE_LABEL[input.type]) }, sections };
}

// ../../../eaglekit/src/tools/social/schema-markup-generator/options.ts
var is = (...types) => (values) => types.includes(String(values.type));
var dateField = (label, types) => field.text(label, "", {
  mono: true,
  maxLength: 40,
  placeholder: "2026-12-01",
  help: s2.dateHelp,
  when: is(...types)
});
var fields2 = {
  type: field.select(
    s2.type,
    {
      article: s2.article,
      product: s2.product,
      faq: s2.faq,
      localBusiness: s2.localBusiness,
      event: s2.event,
      recipe: s2.recipe
    },
    "product"
  ),
  name: field.text(s2.name, s2.nameDefault, { maxLength: 300, when: (v) => v.type !== "faq" }),
  description: field.text(s2.description, s2.descriptionDefault, {
    multiline: true,
    maxLength: 5e3,
    when: (v) => v.type !== "faq"
  }),
  url: field.text(s2.url, "https://example.com/shop/sea-glaze-mug/", {
    mono: true,
    inputMode: "url",
    maxLength: 2048,
    help: s2.addressHelp
  }),
  image: field.text(s2.image, "https://example.com/images/sea-glaze-mug.jpg", {
    mono: true,
    inputMode: "url",
    maxLength: 2048,
    help: s2.addressHelp,
    when: (v) => v.type !== "faq"
  }),
  articleType: field.select(
    s2.articleType,
    { Article: s2.articlePlain, NewsArticle: s2.newsArticle, BlogPosting: s2.blogPosting },
    "Article",
    { when: is("article") }
  ),
  authorName: field.text(s2.authorName, "", { maxLength: 200, when: is("article", "recipe") }),
  publisherName: field.text(s2.publisherName, "", { maxLength: 200, when: is("article") }),
  datePublished: dateField(s2.datePublished, ["article", "recipe"]),
  dateModified: dateField(s2.dateModified, ["article"]),
  brand: field.text(s2.brand, s2.brandDefault, { maxLength: 200, when: is("product") }),
  sku: field.text(s2.sku, "MUG-SEA-350", { mono: true, maxLength: 100, when: is("product") }),
  price: field.text(s2.price, "32.00", {
    mono: true,
    inputMode: "decimal",
    maxLength: 20,
    help: s2.priceHelp,
    when: is("product", "event")
  }),
  currency: field.text(s2.currency, "USD", {
    mono: true,
    maxLength: 3,
    help: s2.currencyHelp,
    when: is("product", "event")
  }),
  availability: field.segmented(
    s2.availability,
    { InStock: s2.inStock, OutOfStock: s2.outOfStock, PreOrder: s2.preOrder },
    "InStock",
    { when: is("product", "event") }
  ),
  ratingValue: field.text(s2.ratingValue, "", {
    mono: true,
    inputMode: "decimal",
    maxLength: 10,
    help: s2.ratingHelp,
    when: is("product", "recipe", "localBusiness")
  }),
  reviewCount: field.text(s2.reviewCount, "", {
    mono: true,
    inputMode: "numeric",
    maxLength: 12,
    when: is("product", "recipe", "localBusiness")
  }),
  faqText: field.text(s2.faqText, s2.faqDefault, {
    multiline: true,
    maxLength: 5e4,
    help: s2.faqHelp,
    when: is("faq")
  }),
  businessType: field.select(
    s2.businessType,
    {
      LocalBusiness: s2.businessPlain,
      Store: s2.store,
      Restaurant: s2.restaurant,
      CafeOrCoffeeShop: s2.cafe,
      ProfessionalService: s2.professionalService
    },
    "LocalBusiness",
    { when: is("localBusiness") }
  ),
  telephone: field.text(s2.telephone, "", {
    mono: true,
    maxLength: 40,
    when: is("localBusiness")
  }),
  locationName: field.text(s2.locationName, "", { maxLength: 200, when: is("event") }),
  street: field.text(s2.street, "", { maxLength: 200, when: is("localBusiness", "event") }),
  locality: field.text(s2.locality, "", { maxLength: 100, when: is("localBusiness", "event") }),
  region: field.text(s2.region, "", { maxLength: 100, when: is("localBusiness", "event") }),
  postalCode: field.text(s2.postalCode, "", {
    mono: true,
    maxLength: 20,
    when: is("localBusiness", "event")
  }),
  country: field.text(s2.country, "", {
    mono: true,
    maxLength: 2,
    help: s2.countryHelp,
    when: is("localBusiness", "event")
  }),
  priceRange: field.text(s2.priceRange, "", {
    maxLength: 40,
    placeholder: "$$",
    when: is("localBusiness")
  }),
  openingHours: field.text(s2.openingHours, "", {
    multiline: true,
    mono: true,
    maxLength: 2e3,
    placeholder: s2.hoursPlaceholder,
    help: s2.openingHoursHelp,
    when: is("localBusiness")
  }),
  startDate: dateField(s2.startDate, ["event"]),
  endDate: dateField(s2.endDate, ["event"]),
  attendance: field.segmented(
    s2.attendance,
    { offline: s2.inPerson, online: s2.online, mixed: s2.mixed },
    "offline",
    { when: is("event") }
  ),
  organizerName: field.text(s2.organizerName, "", { maxLength: 200, when: is("event") }),
  prepMinutes: field.number(s2.prepMinutes, 0, {
    min: 0,
    max: 1e5,
    step: 5,
    when: is("recipe")
  }),
  cookMinutes: field.number(s2.cookMinutes, 0, {
    min: 0,
    max: 1e5,
    step: 5,
    when: is("recipe")
  }),
  recipeYield: field.text(s2.recipeYield, "", {
    maxLength: 100,
    placeholder: s2.yieldPlaceholder,
    when: is("recipe")
  }),
  recipeCategory: field.text(s2.recipeCategory, "", { maxLength: 100, when: is("recipe") }),
  recipeCuisine: field.text(s2.recipeCuisine, "", { maxLength: 100, when: is("recipe") }),
  ingredients: field.text(s2.ingredients, "", {
    multiline: true,
    maxLength: 2e4,
    help: s2.ingredientsHelp,
    when: is("recipe")
  }),
  instructions: field.text(s2.instructions, "", {
    multiline: true,
    maxLength: 5e4,
    help: s2.instructionsHelp,
    when: is("recipe")
  }),
  wrap: field.toggle(s2.wrap, true)
};

// ../../../eaglekit/src/tools/social/serp-snippet-preview/strings.ts
var s3 = defineStrings("social/serp-snippet-preview", {
  formTitle: "Snippet",
  resultTitle: "Preview",
  title: "Title",
  titleDefault: "Handmade Ceramic Mugs, Glazed in Small Batches | Clay & Kiln Studio",
  description: "Description",
  descriptionDefault: "Wheel-thrown stoneware mugs in six glazes, each one dipped by hand. Dishwasher and microwave safe, made to order in about two weeks and shipped in plastic-free packaging.",
  url: "Page address",
  titleWidth: "Title width limit",
  descriptionWidth: "Description width limit",
  widthHelp: "A commonly used estimate. Change it if you work to a different figure.",
  px: "px",
  ellipsis: " ...",
  previewLabel: (title) => `Search result preview: ${title}`,
  noTitle: "Enter a title to preview.",
  noMeasure: "This browser cannot measure text, so the widths cannot be worked out.",
  titleStat: "Title width",
  descriptionStat: "Description width",
  ofLimit: (width, limit) => `${width} of ${limit} px`,
  chars: (count) => pluralize(count, "character"),
  fits: "The title and description fit within their limits.",
  cutSummary: "Part of the snippet is likely to be cut off.",
  titleCut: (shown, total) => `The title is likely to be cut off: about ${shown} of its ${pluralize(total, "character")} fit.`,
  descriptionCut: (shown, total) => `The description is likely to be cut off: about ${shown} of its ${pluralize(total, "character")} fit.`,
  noDescription: "There is no description, so a search engine will choose text from the page to show here.",
  fontNote: "Widths are measured with Arial (or the closest font this device has) at 20 px for the title and 14 px for the description. Search engines change their layouts and may rewrite a title or description, so treat this as a guide.",
  example: "example.com"
});

// ../../../eaglekit/src/tools/social/serp-snippet-preview/logic.ts
var FONT_FAMILY = code`Arial, Helvetica, sans-serif`;
var TITLE_FONT = code`20px ${FONT_FAMILY}`;
var DESCRIPTION_FONT = code`14px ${FONT_FAMILY}`;
var segmenter2;
function graphemes(text) {
  if (segmenter2 === void 0) {
    segmenter2 = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
  }
  if (!segmenter2) return Array.from(text);
  return Array.from(segmenter2.segment(text), (part) => part.segment);
}
function fitText(text, limit, font, measure) {
  const width = measure(text, font);
  const parts = graphemes(text);
  const totalChars = parts.length;
  if (width <= limit) return { shown: text, cut: false, width, shownChars: totalChars, totalChars };
  const withEllipsis = (count) => parts.slice(0, count).join("").trimEnd() + s3.ellipsis;
  let low = 0;
  let high = parts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (measure(withEllipsis(middle), font) <= limit) low = middle;
    else high = middle - 1;
  }
  let prefix = parts.slice(0, low).join("");
  const space = prefix.lastIndexOf(" ");
  if (space > 0 && space >= prefix.length * 0.6) prefix = prefix.slice(0, space);
  prefix = prefix.trimEnd();
  return {
    shown: prefix ? prefix + s3.ellipsis : s3.ellipsis.trim(),
    cut: true,
    width,
    shownChars: graphemes(prefix).length,
    totalChars
  };
}
function breadcrumb(raw) {
  const text = raw.trim();
  if (!text) return s3.example;
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return text;
  }
  const segments = url.pathname.split("/").filter(Boolean).map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
  return [url.host, ...segments].join(code` › `);
}
function tidy3(text) {
  return text.replace(/\s+/g, " ").trim();
}
function snippet(input, measure) {
  const title = tidy3(input.title);
  if (!title) throw new ToolError(s3.noTitle);
  const description = tidy3(input.description);
  return {
    crumb: breadcrumb(input.url),
    title: fitText(title, input.titleWidth, TITLE_FONT, measure),
    description: description ? fitText(description, input.descriptionWidth, DESCRIPTION_FONT, measure) : null
  };
}
function calculate3(input, measure) {
  const result = snippet(input, measure);
  const { title, description } = result;
  const stats = [
    {
      label: s3.titleStat,
      value: s3.ofLimit(Math.round(title.width), input.titleWidth),
      hint: s3.chars(title.totalChars)
    }
  ];
  if (description) {
    stats.push({
      label: s3.descriptionStat,
      value: s3.ofLimit(Math.round(description.width), input.descriptionWidth),
      hint: s3.chars(description.totalChars)
    });
  }
  const notes = [];
  if (title.cut) {
    notes.push({
      kind: "note",
      tone: "warn",
      text: s3.titleCut(title.shownChars, title.totalChars)
    });
  }
  if (!description) notes.push({ kind: "note", tone: "info", text: s3.noDescription });
  else if (description.cut) {
    notes.push({
      kind: "note",
      tone: "warn",
      text: s3.descriptionCut(description.shownChars, description.totalChars)
    });
  }
  const anyCut = title.cut || Boolean(description?.cut);
  return {
    summary: anyCut ? { tone: "warn", text: s3.cutSummary } : { tone: "ok", text: s3.fits },
    sections: [
      { kind: "stats", stats },
      ...notes,
      { kind: "note", tone: "neutral", text: s3.fontNote }
    ]
  };
}

// ../../../eaglekit/src/tools/social/serp-snippet-preview/options.ts
var fields3 = {
  title: field.text(s3.title, s3.titleDefault, { maxLength: 300 }),
  description: field.text(s3.description, s3.descriptionDefault, {
    multiline: true,
    maxLength: 1e3
  }),
  url: field.text(s3.url, "https://example.com/shop/mugs/", {
    mono: true,
    inputMode: "url",
    maxLength: 2048
  }),
  titleWidth: field.number(s3.titleWidth, 600, {
    min: 200,
    max: 1200,
    step: 10,
    unit: s3.px,
    help: s3.widthHelp
  }),
  descriptionWidth: field.number(s3.descriptionWidth, 920, {
    min: 200,
    max: 2e3,
    step: 10,
    unit: s3.px
  })
};

// ../../../eaglekit/src/tools/social/social-image-size-guide/strings.ts
var s4 = defineStrings("social/social-image-size-guide", {
  formTitle: "Filter",
  resultTitle: "Sizes",
  platform: "Platform",
  allPlatforms: "All platforms",
  use: "Show",
  allUses: "Everything",
  posts: "Posts",
  vertical: "Stories and video",
  profile: "Profiles and covers",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  tiktok: "TikTok",
  pinterest: "Pinterest",
  colPlatform: "Platform",
  colImage: "Image",
  colSize: "Size",
  colRatio: "Ratio",
  colTip: "Tip",
  pixels: (width, height) => `${width} \xD7 ${height} px`,
  showing: (count) => `${pluralize(count, "size")} listed.`,
  reviewed: "Sizes were last reviewed in 2026. Platforms change them without notice, so check the platform\u2019s own help page before a large print or ad run.",
  templateTitle: "Download a template",
  templateIntro: "A blank PNG at the exact size, with the safe area or the circle crop marked where the platform has one. Open it in your editor and design on top.",
  templateFor: "Template",
  downloadTemplate: "Download PNG",
  safeArea: "Safe area",
  circleCrop: "Circle crop",
  templateCaption: (platform, name) => `${platform}: ${name}`,
  noneMatch: "No sizes match this filter.",
  "ig-square": "Square post",
  "ig-portrait": "Portrait post",
  "ig-grid": "Post as seen on the profile grid",
  "ig-landscape": "Landscape post",
  "ig-story": "Story",
  "ig-reel": "Reel",
  "ig-profile": "Profile photo",
  "fb-feed": "Feed post",
  "fb-link": "Link preview image",
  "fb-story": "Story or reel",
  "fb-cover": "Page or profile cover",
  "fb-profile": "Profile photo",
  "x-post": "Post image",
  "x-card": "Link card image",
  "x-header": "Header",
  "x-profile": "Profile photo",
  "li-square": "Square post",
  "li-landscape": "Landscape post or link image",
  "li-banner": "Personal profile banner",
  "li-company": "Company page cover",
  "li-profile": "Profile or logo",
  "yt-thumb": "Video thumbnail",
  "yt-video": "Video",
  "yt-short": "Short",
  "yt-banner": "Channel banner",
  "yt-profile": "Channel picture",
  "tt-video": "Video",
  "tt-profile": "Profile photo",
  "pin-standard": "Standard pin",
  "pin-video": "Video pin",
  tipSquare: "Works on every platform; a safe choice when one image goes everywhere.",
  tipFeedMost: "Takes the most room in the feed.",
  tipGrid: "The profile grid shows posts cropped to 3:4, so keep the subject in the middle.",
  tipLandscape: "Shows smaller in the feed than square or portrait.",
  tipStory: "Keep text out of the top and bottom 250 px, where the app draws its controls.",
  tipReel: "The grid shows the middle 3:4 of the cover.",
  tipCircle: "Shown in a circle; keep the face or logo in the middle.",
  tipLink: "Used when a link is shared; set it as the page\u2019s og:image.",
  tipCover: "Phones crop the sides; keep the important part in the middle 560 px.",
  tipXPost: "Single images in a post are shown at 16:9 in the timeline.",
  tipXHeader: "The profile photo covers part of the lower left.",
  tipLiBanner: "The profile photo covers part of the lower left, more so on phones.",
  tipLiCompany: "The logo covers part of the lower left.",
  tipThumb: "At least 640 px wide; keep the file under 2 MB.",
  tipVideo: "The standard size for a full HD upload.",
  tipShort: "Captions and buttons cover the bottom and the right edge.",
  tipYtBanner: "Only the middle 1546 \xD7 423 px shows on every device; televisions show the whole image.",
  tipTikTok: "Buttons and the caption cover the right edge and the bottom fifth.",
  tipPin: "Taller pins are cut off in the feed."
});

// ../../../eaglekit/src/tools/social/social-image-size-guide/logic.ts
var STORY_SAFE = { x: 0, y: 250, width: 1080, height: 1420 };
var REEL_GRID = { x: 0, y: 240, width: 1080, height: 1440 };
var SIZES = [
  {
    id: "ig-square",
    platform: "instagram",
    use: "post",
    width: 1080,
    height: 1080,
    ratio: code`1:1`,
    tip: "tipSquare"
  },
  {
    id: "ig-portrait",
    platform: "instagram",
    use: "post",
    width: 1080,
    height: 1350,
    ratio: code`4:5`,
    tip: "tipFeedMost"
  },
  {
    id: "ig-grid",
    platform: "instagram",
    use: "post",
    width: 1080,
    height: 1440,
    ratio: code`3:4`,
    tip: "tipGrid"
  },
  {
    id: "ig-landscape",
    platform: "instagram",
    use: "post",
    width: 1080,
    height: 566,
    ratio: code`1.91:1`,
    tip: "tipLandscape"
  },
  {
    id: "ig-story",
    platform: "instagram",
    use: "vertical",
    width: 1080,
    height: 1920,
    ratio: code`9:16`,
    tip: "tipStory",
    safe: STORY_SAFE
  },
  {
    id: "ig-reel",
    platform: "instagram",
    use: "vertical",
    width: 1080,
    height: 1920,
    ratio: code`9:16`,
    tip: "tipReel",
    safe: REEL_GRID
  },
  {
    id: "ig-profile",
    platform: "instagram",
    use: "profile",
    width: 320,
    height: 320,
    ratio: code`1:1`,
    tip: "tipCircle",
    circle: true
  },
  {
    id: "fb-feed",
    platform: "facebook",
    use: "post",
    width: 1080,
    height: 1350,
    ratio: code`4:5`,
    tip: "tipFeedMost"
  },
  {
    id: "fb-link",
    platform: "facebook",
    use: "post",
    width: 1200,
    height: 630,
    ratio: code`1.91:1`,
    tip: "tipLink"
  },
  {
    id: "fb-story",
    platform: "facebook",
    use: "vertical",
    width: 1080,
    height: 1920,
    ratio: code`9:16`,
    tip: "tipStory",
    safe: STORY_SAFE
  },
  {
    id: "fb-cover",
    platform: "facebook",
    use: "profile",
    width: 851,
    height: 315,
    ratio: code`2.7:1`,
    tip: "tipCover",
    safe: { x: 146, y: 0, width: 560, height: 315 }
  },
  {
    id: "fb-profile",
    platform: "facebook",
    use: "profile",
    width: 320,
    height: 320,
    ratio: code`1:1`,
    tip: "tipCircle",
    circle: true
  },
  {
    id: "x-post",
    platform: "x",
    use: "post",
    width: 1600,
    height: 900,
    ratio: code`16:9`,
    tip: "tipXPost"
  },
  {
    id: "x-card",
    platform: "x",
    use: "post",
    width: 1200,
    height: 628,
    ratio: code`1.91:1`,
    tip: "tipLink"
  },
  {
    id: "x-header",
    platform: "x",
    use: "profile",
    width: 1500,
    height: 500,
    ratio: code`3:1`,
    tip: "tipXHeader"
  },
  {
    id: "x-profile",
    platform: "x",
    use: "profile",
    width: 400,
    height: 400,
    ratio: code`1:1`,
    tip: "tipCircle",
    circle: true
  },
  {
    id: "li-square",
    platform: "linkedin",
    use: "post",
    width: 1200,
    height: 1200,
    ratio: code`1:1`,
    tip: "tipFeedMost"
  },
  {
    id: "li-landscape",
    platform: "linkedin",
    use: "post",
    width: 1200,
    height: 627,
    ratio: code`1.91:1`,
    tip: "tipLink"
  },
  {
    id: "li-banner",
    platform: "linkedin",
    use: "profile",
    width: 1584,
    height: 396,
    ratio: code`4:1`,
    tip: "tipLiBanner"
  },
  {
    id: "li-company",
    platform: "linkedin",
    use: "profile",
    width: 1128,
    height: 191,
    ratio: code`5.9:1`,
    tip: "tipLiCompany"
  },
  {
    id: "li-profile",
    platform: "linkedin",
    use: "profile",
    width: 400,
    height: 400,
    ratio: code`1:1`,
    tip: "tipCircle",
    circle: true
  },
  {
    id: "yt-thumb",
    platform: "youtube",
    use: "post",
    width: 1280,
    height: 720,
    ratio: code`16:9`,
    tip: "tipThumb"
  },
  {
    id: "yt-video",
    platform: "youtube",
    use: "vertical",
    width: 1920,
    height: 1080,
    ratio: code`16:9`,
    tip: "tipVideo"
  },
  {
    id: "yt-short",
    platform: "youtube",
    use: "vertical",
    width: 1080,
    height: 1920,
    ratio: code`9:16`,
    tip: "tipShort"
  },
  {
    id: "yt-banner",
    platform: "youtube",
    use: "profile",
    width: 2560,
    height: 1440,
    ratio: code`16:9`,
    tip: "tipYtBanner",
    safe: { x: 507, y: 508, width: 1546, height: 423 }
  },
  {
    id: "yt-profile",
    platform: "youtube",
    use: "profile",
    width: 800,
    height: 800,
    ratio: code`1:1`,
    tip: "tipCircle",
    circle: true
  },
  {
    id: "tt-video",
    platform: "tiktok",
    use: "vertical",
    width: 1080,
    height: 1920,
    ratio: code`9:16`,
    tip: "tipTikTok"
  },
  {
    id: "tt-profile",
    platform: "tiktok",
    use: "profile",
    width: 200,
    height: 200,
    ratio: code`1:1`,
    tip: "tipCircle",
    circle: true
  },
  {
    id: "pin-standard",
    platform: "pinterest",
    use: "post",
    width: 1e3,
    height: 1500,
    ratio: code`2:3`,
    tip: "tipPin"
  },
  {
    id: "pin-video",
    platform: "pinterest",
    use: "vertical",
    width: 1080,
    height: 1920,
    ratio: code`9:16`,
    tip: "tipShort"
  }
];
function filterSizes(values) {
  return SIZES.filter(
    (entry) => (values.platform === "all" || entry.platform === values.platform) && (values.use === "all" || entry.use === values.use)
  );
}
var platformName = (id) => s4[id];
var sizeName = (id) => s4[id];
function calculate4(values) {
  const entries = filterSizes(values);
  if (entries.length === 0) {
    return { summary: { tone: "info", text: s4.noneMatch }, sections: [] };
  }
  return {
    summary: { tone: "info", text: s4.showing(entries.length) },
    sections: [
      {
        kind: "table",
        columns: [s4.colPlatform, s4.colImage, s4.colSize, s4.colRatio, s4.colTip],
        rows: entries.map((entry) => [
          platformName(entry.platform),
          sizeName(entry.id),
          s4.pixels(entry.width, entry.height),
          entry.ratio,
          s4[entry.tip]
        ])
      },
      { kind: "note", tone: "neutral", text: s4.reviewed }
    ]
  };
}

// ../../../eaglekit/src/tools/social/social-image-size-guide/options.ts
var fields4 = {
  platform: field.select(
    s4.platform,
    {
      all: s4.allPlatforms,
      instagram: s4.instagram,
      facebook: s4.facebook,
      x: s4.x,
      linkedin: s4.linkedin,
      youtube: s4.youtube,
      tiktok: s4.tiktok,
      pinterest: s4.pinterest
    },
    "all"
  ),
  use: field.select(
    s4.use,
    { all: s4.allUses, post: s4.posts, vertical: s4.vertical, profile: s4.profile },
    "all"
  )
};

// ../../.jellykit-build/entry-social.mjs
var REG = {};
REG["meta-tag-generator"] = { contract: "calculate", io: "options", call: (args) => calculate(args), fields };
REG["schema-markup-generator"] = { contract: "calculate", io: "options", call: (args) => calculate2(args), fields: fields2 };
REG["serp-snippet-preview"] = { contract: "calculate", io: "options", call: (args) => calculate3(args), fields: fields3 };
REG["social-image-size-guide"] = { contract: "calculate", io: "options", call: (args) => calculate4(args), fields: fields4 };
var TOOLS = REG;
export {
  TOOLS
};
