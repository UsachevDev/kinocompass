(() => {
  "use strict";
  const key = "kinocompass:releases:1";
  let memory;

  function read() {
    if (memory) return memory;
    try {
      const state = JSON.parse(localStorage.getItem(key));
      if (state?.tracking && Array.isArray(state.events)) return state;
    } catch { /* Continue without persistent storage. */ }
    return { tracking: {}, events: [], desktop: false };
  }

  function save(state) {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      memory = null;
      return true;
    } catch { memory = state; return false; }
  }

  // Start at the time of subscription. Never announce the entire back catalogue.
  function synchronize(shows, now = Date.now()) {
    const state = read();
    const tracking = {};
    for (const { id, imdb, alerts } of shows) {
      if (!imdb || alerts === "off") continue;
      const previous = state.tracking[id];
      tracking[id] = previous?.imdb === imdb && previous.alerts === alerts
        ? previous : { imdb, alerts, since: now, seen: [] };
    }
    if (JSON.stringify(state.tracking) !== JSON.stringify(tracking)) {
      state.tracking = tracking;
      state.events = state.events.filter(e => tracking[e.id]?.imdb === e.imdb &&
        (tracking[e.id].alerts !== "seasons" || e.number === 1));
      save(state);
    }
  }

  function record(id, imdb, info, progress) {
    const state = read();
    const sub = state.tracking[id];
    if (!sub || sub.imdb !== imdb || !info?.verifiedAt || info.verifiedAt <= sub.since) return [];
    const fresh = [];
    const seen = new Set(sub.seen);
    for (const { season, number, index, at } of info.episodes) {
      if (!(at > sub.since && at <= info.verifiedAt) || index <= progress) continue;
      if (sub.alerts === "seasons" && number !== 1) continue;
      const uid = imdb + "-" + season + "-" + number;
      if (seen.has(uid) || state.events.some(e => e.uid === uid)) continue;
      seen.add(uid);
      const event = { uid, id, imdb, season, number, index, at, read: false };
      state.events.push(event);
      fresh.push(event);
    }
    // Keep the original subscription time for listings that arrive late.
    if (fresh.length) {
      sub.seen = [...seen];
      state.events.sort((a, b) => b.at - a.at || b.number - a.number);
      state.events.length = Math.min(300, state.events.length);
      save(state);
    }
    return fresh;
  }

  function markRead(id, progress = Infinity, at = null) {
    const state = read();
    for (const event of state.events) {
      if ((!id || event.id === id) && event.index <= progress && (!at || event.at === at)) event.read = true;
    }
    save(state);
  }

  function group(events) {
    const groups = new Map();
    for (const event of events) {
      const groupKey = event.imdb + "-" + event.season + "-" + event.at;
      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey).push(event);
    }
    return [...groups.values()].map(list => list.sort((a, b) => a.number - b.number));
  }

  function describe(list) {
    const { season, number } = list[0];
    if (number === 1) return "Вышел " + season + "-й сезон" +
      (list.length > 1 ? " · серий в день премьеры — " + list.length : "");
    if (list.length === 1) return "Вышла серия " + number + " · сезон " + season;
    return "Новые серии " + list.map(e => e.number).join(", ") + " · сезон " + season;
  }

  function permission() {
    return globalThis.isSecureContext && "Notification" in globalThis ? Notification.permission : "unavailable";
  }

  async function desktop(on) {
    if (on && permission() === "default") await Notification.requestPermission();
    const state = read();
    state.desktop = Boolean(on && permission() === "granted");
    if (!save(state)) throw new Error("storage");
    return state.desktop;
  }

  async function notify(title, body, tag) {
    if (!read().desktop || permission() !== "granted") return;
    const options = { body, tag: "kinocompass-" + tag, icon: new URL("./assets/compass.svg", location.href).href };
    if ("serviceWorker" in navigator) {
      try {
        await navigator.serviceWorker.register("./notifications-sw.js", { scope: "./" });
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(title, options);
        return;
      } catch { /* Desktop browsers can also use the window API. */ }
    }
    const notice = new Notification(title, options);
    notice.onclick = () => { window.focus(); location.hash = "releases"; notice.close(); };
  }

  const utc = ms => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const escape = s => String(s).replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/[;,]/g, "\\$&");
  function fold(line) {
    const encoder = new TextEncoder();
    let result = "", width = 0;
    for (const char of line) {
      const bytes = encoder.encode(char).length;
      if (width + bytes > 75) { result += "\r\n "; width = 1; }
      result += char;
      width += bytes;
    }
    return result;
  }

  function calendar(events, now = Date.now()) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kinocompass//Premieres//RU", "CALSCALE:GREGORIAN"];
    for (const { imdb, title, season, number, timed, at, day } of events) {
      const text = escape(title + " · сезон " + season + " · серия " + number);
      const date = timed ? utc(at) : day.replace(/-/g, "");
      lines.push("BEGIN:VEVENT", "UID:" + imdb + "-" + season + "-" + number + "@kinocompass",
        "DTSTAMP:" + utc(now), (timed ? "DTSTART:" : "DTSTART;VALUE=DATE:") + date,
        "SUMMARY:" + text, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY",
        "TRIGGER:" + (timed ? "PT0S" : "PT10H"), "DESCRIPTION:" + text, "END:VALARM", "END:VEVENT");
    }
    return lines.map(fold).join("\r\n") + "\r\nEND:VCALENDAR\r\n";
  }

  globalThis.KinoReleases = { key, read, synchronize, record, markRead, group, describe, permission, desktop, notify, calendar };
})();
