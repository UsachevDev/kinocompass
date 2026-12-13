(() => {
  "use strict";

  const { titles, genres, tones } = globalThis.KinoCatalog;
  const builtIn = new Map(titles.map((title) => [title.id, title]));
  const statuses = { watchlist: "Хочу посмотреть", watching: "Смотрю", watched: "Просмотрено" };
  const entryDefaults = { status: "", rating: 0, progress: 0, hidden: false, posterId: "", updated: 0,
    alerts: "all", note: "", favorite: false, pendingCompletion: 0 };
  const dataVersion = 2;
  const maxRating = 10;
  const storageKey = "kinocompass:v" + dataVersion;
  const legacyStorageKey = "kinocompass:v1";
  const customId = /^custom-[a-z0-9-]{8,75}$/;

  function blank() {
    return { version: dataVersion, genres: [], tasteUpdated: 0, entries: Object.create(null), custom: [] };
  }

  function boundedInt(value, minimum, maximum, fallback = minimum) {
    return Number.isInteger(value) ? Math.min(maximum, Math.max(minimum, value)) : fallback;
  }

  function cleanText(value, limit) {
    return typeof value === "string" ? value.trim().slice(0, limit) : "";
  }

  function cleanCustom(raw) {
    if (!raw || typeof raw.id !== "string" || !customId.test(raw.id)) return null;
    const type = raw.type === "series" ? "series" : "movie";
    const title = cleanText(raw.title, 120);
    if (!title) return null;
    const imdb = /^custom-imdb-(tt\d{7,12})$/.exec(raw.id)?.[1];
    return {
      id: raw.id,
      ...(imdb ? {
        imdb, kp: boundedInt(raw.kp, 0, 9999999999), minutes: boundedInt(raw.minutes, 0, 9999),
        score: Number.isFinite(raw.score) && raw.score >= 0 && raw.score <= 10 ? raw.score : 0
      } : {}),
      title,
      original: cleanText(raw.original, 120),
      year: raw.year ? boundedInt(raw.year, 1870, 2100, 0) : 0,
      type,
      genres: Array.isArray(raw.genres) ? [...new Set(raw.genres.filter((genre) => Object.hasOwn(genres, genre)))].slice(0, 3) : [],
      summary: cleanText(raw.summary, 500),
      art: "",
      episodes: type === "series" ? boundedInt(raw.episodes, 0, Number.MAX_SAFE_INTEGER) : 0,
      tones: [],
      aliases: "",
      priority: 0,
      custom: true
    };
  }

  function validate(raw) {
    if (!raw || (raw.version !== dataVersion && raw.version !== 1) || !Array.isArray(raw.genres) ||
        !Array.isArray(raw.custom) || !raw.entries || typeof raw.entries !== "object" || Array.isArray(raw.entries)) {
      throw new Error("Это не резервная копия Кинокомпаса.");
    }

    const legacy = raw.version === 1;
    const library = blank();
    library.genres = [...new Set(raw.genres.filter((genre) => Object.hasOwn(genres, genre)))];
    library.tasteUpdated = boundedInt(raw.tasteUpdated, 0, Number.MAX_SAFE_INTEGER);
    const custom = new Map();
    for (const rawTitle of raw.custom.slice(0, 2000)) {
      const title = cleanCustom(rawTitle);
      if (title) custom.set(title.id, title);
    }
    library.custom = [...custom.values()];

    for (const [id, rawEntry] of Object.entries(raw.entries)) {
      const title = builtIn.get(id) ?? custom.get(id);
      if (!title || !rawEntry || typeof rawEntry !== "object") continue;
      let status = Object.hasOwn(statuses, rawEntry.status) ? rawEntry.status : "";
      const rating = legacy ? boundedInt(rawEntry.rating, 0, 5) * 2 : boundedInt(rawEntry.rating, 0, maxRating);
      const progress = title.type === "series" ? boundedInt(rawEntry.progress, 0, Number.MAX_SAFE_INTEGER) : 0;
      const pendingCompletion = title.type === "series" && status === "watched"
        ? boundedInt(rawEntry.pendingCompletion, 0, Number.MAX_SAFE_INTEGER) : 0;
      // Older versions marked a series complete on rating alone. Don't invent a viewing history.
      if (title.type === "series" && !title.custom && status === "watched" && !progress && !pendingCompletion) {
        status = "";
      }
      const hidden = rawEntry.hidden === true;
      const posterId = title.custom && typeof rawEntry.posterId === "string" && /^tt\d{7,12}$/.test(rawEntry.posterId) ? rawEntry.posterId : "";
      const updated = boundedInt(rawEntry.updated, 0, Number.MAX_SAFE_INTEGER);
      const alerts = ["seasons", "off"].includes(rawEntry.alerts) ? rawEntry.alerts : "all";
      const note = cleanText(rawEntry.note, 1000);
      const favorite = rawEntry.favorite === true;
      library.entries[id] = { status, rating, progress, hidden, posterId, updated, alerts, note, favorite, pendingCompletion };
    }
    return library;
  }

  function merge(current, imported, combineGenres = false) {
    const merged = blank();
    const newestTaste = current.tasteUpdated >= imported.tasteUpdated ? current : imported;
    merged.genres = combineGenres ? [...new Set([...current.genres, ...imported.genres])] : newestTaste.genres;
    merged.tasteUpdated = combineGenres ? Date.now() : newestTaste.tasteUpdated;
    merged.custom = [...new Map([...current.custom, ...imported.custom].map((title) => [title.id, title])).values()];
    Object.assign(merged.entries, current.entries);
    for (const [id, entry] of Object.entries(imported.entries)) {
      if (!Object.hasOwn(merged.entries, id) || entry.updated > merged.entries[id].updated) {
        merged.entries[id] = entry;
      }
    }
    return merged;
  }

  function update(library, id, fields) {
    library.entries[id] = { ...entryDefaults, ...library.entries[id], ...fields, updated: Date.now() };
    return library.entries[id];
  }

  function rate(library, title, rating) {
    if (!title || !Number.isInteger(rating) || rating < 0 || rating > maxRating) return;
    const item = library.entries[title.id] ?? entryDefaults;
    if (item.rating === rating) return;
    const fields = { rating };
    if (title.type === "movie" && rating && !item.status) fields.status = "watched";
    return update(library, title.id, fields);
  }

  function setStatus(library, title, status, info, now = Date.now()) {
    if (!title || (status !== "" && !Object.hasOwn(statuses, status))) return;
    const fields = { status, pendingCompletion: 0 };
    if (title.type === "series" && status === "watched") {
      if (info && !info.episodes.length) return;
      if (info) fields.progress = info.episodes.length;
      // When the schedule is loading, remember the user's explicit cutoff, independently of edits to ratings.
      if (!info?.verifiedAt || info.upcoming.some(e => e.at <= now)) fields.pendingCompletion = now;
    }
    return update(library, title.id, fields);
  }

  function resolveCompletion(library, title, info) {
    const item = library.entries[title.id];
    if (!item?.pendingCompletion || item.status !== "watched" || !info?.verifiedAt ||
        info.verifiedAt < item.pendingCompletion || !info.episodes.length) return;
    const progress = info.episodes.filter(e => e.at <= item.pendingCompletion).length;
    return update(library, title.id, { progress, status: progress ? "watched" : "", pendingCompletion: 0 });
  }

  function setProgress(library, title, value, info) {
    if (!title || title.type !== "series" || !Number.isSafeInteger(value) || value < 0) return;
    const total = info?.episodes.length;
    if (total !== undefined && value > total) return;
    const finished = total && value === total && info.ended && !info.upcoming.some(e => e.at > Date.now());
    const status = finished ? "watched" : "watching";
    const item = library.entries[title.id] ?? entryDefaults;
    if (value === item.progress && status === item.status && !item.pendingCompletion) return;
    return update(library, title.id, { progress: value, status, pendingCompletion: 0 });
  }

  function normalize(value) {
    return value.toLocaleLowerCase("ru").replace(/ё/g, "е").normalize("NFD")
      .replace(/([a-z])\p{M}+/gu, "$1").normalize("NFC")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  const searchKeys = new WeakMap();
  function search(candidates, query) {
    const normalized = normalize(query);
    if (!normalized) return candidates;
    const words = normalized.split(" ");
    return candidates.map((title) => {
      if (!searchKeys.has(title)) {
        const names = [title.title, title.original, title.aliases, title.imdb || ""].map(normalize);
        searchKeys.set(title, { names, searchable: [...names, title.year || ""].join(" ") });
      }
      const { names, searchable } = searchKeys.get(title);
      if (!words.every((word) => searchable.includes(word))) return null;
      const score = names.includes(normalized) ? 2 : Number(names.some((name) => name.startsWith(normalized)));
      return { title, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).map(({ title }) => title);
  }

  function overlap(left, right) {
    if (!left.length || !right.length) return 0;
    const common = left.filter((value) => right.includes(value)).length;
    return common / Math.sqrt(left.length * right.length);
  }

  function similarity(left, right) {
    const commonGenres = overlap(left.genres, right.genres);
    const commonTones = overlap(left.tones, right.tones);
    return commonGenres * 0.53 + commonTones * 0.47 * (commonGenres ? 1 : 0.3);
  }

  function ratingWeight(rating) {
    // Keep the neutral point of the original 3/5 rating at 6/10.
    return rating ? (rating - 6) / 2 : 0;
  }

  function recommendations(candidates, library) {
    const custom = new Map(library.custom.map((title) => [title.id, title]));
    const seeds = Object.entries(library.entries).flatMap(([id, entry]) => {
      const title = builtIn.get(id) || custom.get(id);
      const weight = entry.rating ? ratingWeight(entry.rating) : entry.hidden ? -0.9 : 0;
      return title && weight ? [{ title, weight }] : [];
    });

    // Imported titles without tone annotations share all taste signals for the same genres.
    const shared = new Map();
    return candidates.filter((title) => {
      const entry = library.entries[title.id] ?? entryDefaults;
      return !title.custom && !entry.hidden && !entry.status && !entry.rating && !entry.favorite;
    }).map((title) => {
      const key = !title.tones.length && title.genres.join(",");
      const prior = title.priority * (seeds.length || library.genres.length ? 0.58 : 2);
      if (key && shared.has(key)) {
        const { boost, reason } = shared.get(key);
        return { title, score: prior + boost, reason };
      }
      const preferred = title.genres.filter((genre) => library.genres.includes(genre));
      const signals = seeds.map((seed) => ({
        title: seed.title,
        strength: Math.pow(similarity(title, seed.title), 1.65) * seed.weight
      }));
      const positives = signals.filter(({ strength }) => strength > 0).sort((a, b) => b.strength - a.strength);
      const strongest = positives[0];
      const positive = positives.slice(0, 4).reduce((sum, signal, index) => sum + signal.strength / (index + 1), 0);
      const negative = signals.filter(({ strength }) => strength < 0).sort((a, b) => a.strength - b.strength)
        .slice(0, 4).reduce((sum, signal, index) => sum + signal.strength / (index + 1), 0);
      const boost = Math.sqrt(preferred.length) * 1.48 + positive * 3.8 + negative * 4.1;
      const score = prior + boost;

      let reason = "";
      if (strongest?.strength >= 0.26 && positive + negative > 0.06) {
        const sharedTone = title.tones.find((tone) => strongest.title.tones.includes(tone));
        reason = "Похоже на «" + strongest.title.title + "»" + (sharedTone ? " · " + tones[sharedTone] : "");
      } else if (preferred.length && score > prior) {
        reason = "Жанр из вашего профиля · " + genres[preferred[0]];
      }
      if (key) shared.set(key, { boost, reason });
      return { title, score, reason };
    }).sort((a, b) => b.score - a.score || a.title.title.localeCompare(b.title.title, "ru"));
  }

  globalThis.KinoModel = {
    blank, validate, merge, update, entryDefaults, statuses, storageKey, legacyStorageKey, maxRating,
    cleanCustom, boundedInt, normalize, search, recommendations, ratingWeight,
    rate, setStatus, resolveCompletion, setProgress
  };
})();
