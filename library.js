(() => {
  "use strict";
  const { titles, genres } = globalThis.KinoCatalog;
  const { countries, tags, rows } = globalThis.KinoIndex;
  Object.assign(genres, {
    family: "Семейное", biography: "Биография", music: "Музыка", war: "Военное",
    sport: "Спорт", western: "Вестерн", short: "Короткий метр", reality: "Реалити-шоу"
  });
  const aliases = {
    "sci-fi": "scifi", "science fiction": "scifi", "sci-fi & fantasy": "scifi",
    "action & adventure": "action", "war & politics": "war", "film-noir": "crime",
    "reality-tv": "reality", musical: "music"
  };

  function genreKeys(names) {
    const keys = names.map(name => String(name).toLowerCase()).map(name => aliases[name] || name);
    return [...new Set(keys.filter(key => Object.hasOwn(genres, key)))];
  }

  const original = new Map(titles.map(title => [title.id, title]));
  const byIMDb = new Map();
  for (const [imdb, local, international, year, codes, rating, minutes, kp, place, key] of rows) {
    const title = original.get(key) || {
      id: "imdb-" + imdb, title: local || international,
      original: local === international ? "" : international, year: Math.abs(year),
      type: year < 0 ? "series" : "movie", genres: genreKeys([...codes].map(c => tags[c.charCodeAt(0) - 65])),
      summary: "", aliases: "", art: "", episodes: 0, tones: [],
      priority: (rating / 100) ** 3 * 0.6 + (local ? 0.08 : 0) + 0.1 / (1 + byIMDb.size / 1500)
    };
    Object.assign(title, { imdb, kp, country: countries[place], score: rating / 10, minutes });
    byIMDb.set(imdb, title);
    if (!key) titles.push(title);
  }
  delete globalThis.KinoIndex;
  const collator = new Intl.Collator("ru");
  const places = countries.filter(Boolean).sort(collator.compare);
  const api = "https://v3-cinemeta.strem.io/";
  const idPattern = /^tt\d{7,12}$/;

  async function get(url, signal) {
    const response = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (response.status === 404) return {};
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  function fromMeta(meta) {
    const imdb = meta?.imdb_id ?? meta?.id;
    if (!idPattern.test(imdb) || !["movie", "series"].includes(meta.type) || !meta.poster ||
        !meta.name || !Array.isArray(meta.genres ?? []) || meta.genres?.includes("Adult")) return null;
    const title = KinoModel.cleanCustom({
      id: "custom-imdb-" + imdb, type: meta.type, title: String(meta.name),
      year: parseInt(meta.releaseInfo || meta.year, 10), genres: genreKeys(meta.genres || []),
      score: Math.round(Number(meta.imdbRating) * 10) / 10, minutes: parseInt(meta.runtime, 10)
    });
    return title;
  }

  async function lookup(query, signal) {
    const byId = idPattern.test(query);
    const results = await Promise.allSettled(["movie", "series"].map(async type => {
      const path = byId ? "meta/" + type + "/" + query : "catalog/" + type + "/top/search=" + encodeURIComponent(query);
      const data = await get(api + path + ".json", signal);
      return byId ? [data.meta] : data.metas || [];
    }));
    if (results.every(r => r.status === "rejected")) throw new Error("Search unavailable");
    const unique = new Map();
    for (const meta of results.flatMap(r => r.value || [])) {
      const title = fromMeta(meta);
      if (title) unique.set(title.imdb, byIMDb.get(title.imdb) || title);
    }
    const matches = [...unique.values()].slice(0, 40);
    if (!matches.some(t => t.custom)) return matches;
    // Localize by exact ID. The search string is never included in the Wikidata request.
    const ids = matches.filter(t => t.custom).map(t => '"' + t.imdb + '"').join(" ");
    const sparql = 'SELECT ?id ?name ?kp WHERE { VALUES ?id { ' + ids +
      ' } ?item wdt:P345 ?id . OPTIONAL { ?item wdt:P2603 ?kp } OPTIONAL { ?item rdfs:label ?name . FILTER(lang(?name)="ru") } }';
    try {
      const data = await get("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(sparql),
        AbortSignal.any([signal, AbortSignal.timeout(2400)]));
      for (const row of data.results.bindings) {
        const title = unique.get(row.id.value);
        if (!title?.custom) continue;
        const name = row.name?.value?.trim().slice(0, 120);
        if (name && name !== title.title) {
          title.original = title.title;
          title.title = name;
        }
        if (/^\d{1,10}$/.test(row.kp?.value)) title.kp = Number(row.kp.value);
      }
    } catch { /* International names and artwork are always usable without localization. */ }
    // The provider may also return unrelated fuzzy matches in other languages.
    const exactWords = KinoModel.search(matches, query);
    return exactWords.length ? exactWords : matches;
  }

  const creditsCache = new Map();
  async function credits(title) {
    if (!idPattern.test(title.imdb)) return null;
    if (!creditsCache.has(title.imdb)) {
      const { meta } = await get(api + "meta/" + title.type + "/" + title.imdb + ".json", AbortSignal.timeout(6000));
      const names = [meta?.director, meta?.cast].map(list => Array.isArray(list) ? list.slice(0, 3).join(", ") : "");
      const score = Number(meta?.imdbRating);
      const minutes = parseInt(meta?.runtime, 10);
      creditsCache.set(title.imdb, {
        names: names.filter(Boolean).join("  ·  ").slice(0, 175),
        plot: typeof meta?.description === "string" ? meta.description.trim().slice(0, 1600) : "",
        score: score > 0 && score <= 10 ? score : 0,
        minutes: minutes > 0 && minutes < 10000 ? minutes : 0
      });
    }
    return creditsCache.get(title.imdb);
  }

  function matches(title, filters) {
    const { period, country, minimum } = filters;
    return (!period || (period === "older" ? title.year > 0 && title.year < 1960 :
      period.endsWith("s") ? Math.floor(title.year / 10) === parseInt(period, 10) / 10 : title.year === Number(period))) &&
      (!country || title.country === country) && (!minimum || title.score >= Number(minimum));
  }

  globalThis.KinoLibrary = { byIMDb, places, lookup, credits, matches, fromMeta };
})();
