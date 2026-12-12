(() => {
  "use strict";

  const snapshot = globalThis.KinoEpisodeSnapshot ?? { checked: "", shows: {} };
  const host = "https://api.tvmaze.com/";
  const refreshed = new Map();
  const pending = new Map();

  function dateKey(now = Date.now()) {
    const date = new Date(now);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function releasedSeasons(rows, now = Date.now()) {
    const localDate = dateKey(now);
    const seasons = new Map();
    for (const { season, number, type, airdate, airstamp } of rows) {
      if ((type && type !== "regular") || !Number.isSafeInteger(season) || season < 1 ||
          !Number.isSafeInteger(number) || number < 1) continue;
      const timestamp = Date.parse(airstamp);
      const aired = Number.isFinite(timestamp) ? timestamp <= now : /^\d{4}-\d{2}-\d{2}$/.test(airdate) && airdate <= localDate;
      if (!aired) continue;
      if (!seasons.has(season)) seasons.set(season, new Set());
      seasons.get(season).add(number);
    }

    return [...seasons].sort(([left], [right]) => left - right)
      .map(([season, numbers]) => [season, [...numbers].sort((a, b) => a - b)]);
  }

  function organize(rows, checked) {
    const episodes = [];
    const seasons = rows.map(([season, numbers]) => {
      const entries = numbers.map(number => {
        const episode = { season, number, index: episodes.length + 1 };
        episodes.push(episode);
        return episode;
      });
      return { season, entries };
    });
    return { seasons, episodes, checked };
  }

  const backups = new Map(Object.entries(snapshot.shows).map(([id, [maze, seasons]]) => [
    id,
    { maze, info: organize(seasons, snapshot.checked) }
  ]));

  function forSeries(imdb) {
    return refreshed.get(imdb)?.info ?? backups.get(imdb)?.info ?? null;
  }

  async function get(path) {
    const response = await fetch(host + path, {
      signal: AbortSignal.timeout(6000),
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    return response.ok ? response.json() : null;
  }

  async function load(imdb) {
    const backup = backups.get(imdb);
    const maze = backup?.maze ?? (await get("lookup/shows?imdb=" + imdb))?.id;
    if (!Number.isSafeInteger(maze) || maze < 1) return null;
    const episodes = await get("shows/" + maze + "/episodes");
    if (!Array.isArray(episodes)) return null;
    const now = Date.now();
    const seasons = releasedSeasons(episodes, now);
    if (!seasons.length && backup?.info.episodes.length) return null;
    return organize(seasons, dateKey(now));
  }

  function refresh(imdb) {
    if (!/^tt\d{7,12}$/.test(imdb)) return null;
    if (pending.has(imdb)) return pending.get(imdb);
    const previous = refreshed.get(imdb);
    if (previous?.until > Date.now()) return null;

    const request = load(imdb).catch(() => null).then(info => {
      const lifetime = info ? 30 * 60 * 1000 : 2 * 60 * 1000;
      refreshed.set(imdb, { info: info ?? previous?.info, until: Date.now() + lifetime });
    }).finally(() => pending.delete(imdb));
    pending.set(imdb, request);
    return request;
  }

  function isLoading(imdb) {
    return pending.has(imdb);
  }

  globalThis.KinoEpisodes = { releasedSeasons, forSeries, refresh, isLoading };
})();
