(() => {
  "use strict";

  const snapshot = globalThis.KinoEpisodeSnapshot ?? { checked: "", shows: {} };
  const host = "https://api.tvmaze.com/";
  const refreshed = new Map();
  const pending = new Map();
  let nextRequest = 0;

  function dateKey(now = Date.now()) {
    const date = new Date(now);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function validNumber(value) {
    return Number.isSafeInteger(value) && value > 0;
  }

  function dateStart(day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN;
    const time = Date.parse(day + "T00:00:00");
    return dateKey(time) === day ? time : NaN;
  }

  function regular(row) {
    return (!row.type || row.type === "regular") && validNumber(row.season) && validNumber(row.number);
  }

  function airTime(row) {
    const time = Date.parse(row.airstamp);
    return Number.isFinite(time) ? time : dateStart(row.airdate);
  }

  function releasedSeasons(rows, now = Date.now()) {
    const seasons = new Map();
    for (const row of rows) {
      if (!regular(row) || !(airTime(row) <= now)) continue;
      const { season, number } = row;
      if (!seasons.has(season)) seasons.set(season, new Set());
      seasons.get(season).add(number);
    }

    return [...seasons].sort(([left], [right]) => left - right)
      .map(([season, numbers]) => [season, [...numbers].sort((a, b) => a - b)]);
  }

  function summarize(show, now = Date.now()) {
    const { episodes, seasons = [] } = show._embedded;
    const released = releasedSeasons(episodes, now);
    const lastSeason = released.at(-1)?.[0] ?? 0;
    const upcoming = [];
    for (const row of episodes) {
      const at = airTime(row);
      if (!regular(row) || !(at > now)) continue;
      // TVmaze can supply a placeholder timestamp when the time is unknown.
      const timed = Boolean(row.airtime && Number.isFinite(Date.parse(row.airstamp)));
      const day = timed || !Number.isFinite(dateStart(row.airdate)) ? dateKey(at) : row.airdate;
      upcoming.push({ season: row.season, number: row.number, at, day, timed });
    }

    // A season can be announced before there is an episode listing.
    const future = seasons.filter(s => validNumber(s.number) && s.number > lastSeason)
      .sort((a, b) => a.number - b.number);
    for (const { number, premiereDate } of future) {
      const at = dateStart(premiereDate);
      if (at > now && !upcoming.some(e => e.season === number && e.number === 1)) {
        upcoming.push({ season: number, number: 1, at, day: premiereDate, timed: false });
      }
    }
    upcoming.sort((a, b) => a.at - b.at || a.season - b.season || a.number - b.number);
    return {
      maze: show.id, released, ended: show.status === "Ended",
      nextSeason: future[0]?.number ?? null, upcoming
    };
  }

  function organize({ released, ended, nextSeason, upcoming }, checked) {
    const episodes = [];
    const seasons = released.map(([season, numbers]) => {
      const entries = numbers.map(number => {
        const episode = { season, number, index: episodes.length + 1 };
        episodes.push(episode);
        return episode;
      });
      return { season, entries };
    });
    return { seasons, episodes, checked, ended, nextSeason, upcoming };
  }

  const backups = new Map(Object.entries(snapshot.shows).map(([id, show]) => [
    id,
    { maze: show.maze, info: organize(show, snapshot.checked) }
  ]));

  function nextRelease(info, now = Date.now()) {
    return info?.upcoming.find(event => event.at > now && (event.timed || event.day >= dateKey(now)));
  }

  function forSeries(imdb) {
    return refreshed.get(imdb)?.info ?? backups.get(imdb)?.info ?? null;
  }

  async function get(path) {
    // Keep requests for a shelf of shows below TVmaze's burst limit.
    const start = Math.max(Date.now(), nextRequest);
    nextRequest = start + 600;
    if (start > Date.now()) await new Promise(resolve => setTimeout(resolve, start - Date.now()));
    const response = await fetch(host + path, {
      signal: AbortSignal.timeout(6000),
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    return response.ok ? response.json() : null;
  }

  async function load(imdb) {
    const backup = backups.get(imdb);
    const maze = backup?.maze ?? refreshed.get(imdb)?.maze ?? (await get("lookup/shows?imdb=" + imdb))?.id;
    if (!validNumber(maze)) return null;
    const show = await get("shows/" + maze + "?embed[]=episodes&embed[]=seasons");
    if (show?.id !== maze || !Array.isArray(show._embedded?.episodes)) return null;
    const now = Date.now();
    const data = summarize(show, now);
    if (!data.released.length && forSeries(imdb)?.episodes.length) return null;
    const info = organize(data, dateKey(now));
    const aired = new Map();
    for (const row of show._embedded.episodes) {
      const at = airTime(row);
      if (regular(row) && at <= now) aired.set(row.season + "/" + row.number, {
        at, runtime: validNumber(row.runtime) ? row.runtime : null
      });
    }
    for (const episode of info.episodes) {
      Object.assign(episode, aired.get(episode.season + "/" + episode.number));
    }
    info.verifiedAt = now;
    return { maze, info };
  }

  function refresh(imdb, force = false) {
    if (!/^tt\d{7,12}$/.test(imdb)) return null;
    if (pending.has(imdb)) return pending.get(imdb);
    const previous = refreshed.get(imdb);
    if (previous?.until > Date.now() && !force) return null;

    const request = load(imdb).catch(() => null).then(result => {
      const now = Date.now();
      const midnight = new Date(now).setHours(24, 0, 0, 0);
      const until = result ? Math.min(midnight, now + 30 * 60 * 1000, result.info.upcoming[0]?.at ?? Infinity)
        : now + 2 * 60 * 1000;
      refreshed.set(imdb, { ...(result ?? previous), until, offline: !result });
    }).finally(() => pending.delete(imdb));
    pending.set(imdb, request);
    return request;
  }

  function isLoading(imdb) {
    return pending.has(imdb);
  }

  function offline(imdb) {
    return refreshed.get(imdb)?.offline ?? false;
  }

  globalThis.KinoEpisodes = { releasedSeasons, summarize, nextRelease, dateKey, forSeries, refresh, isLoading, offline };
})();
