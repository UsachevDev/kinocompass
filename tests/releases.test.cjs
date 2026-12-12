const test = require("node:test");
const assert = require("node:assert/strict");
require("../catalog.js");
require("../model.js");
require("../releases.js");
const data = new Map();
globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
const api = KinoReleases;
const id = "severance", imdb = "tt11280740";
const watch = (alerts = "all", now = 100) => api.synchronize([{ id, imdb, alerts }], now);
const info = { verifiedAt: 250, episodes: [
  { index: 1, season: 1, number: 1, at: 90 },
  { index: 2, season: 2, number: 1, at: 140 },
  { index: 3, season: 2, number: 2, at: 140 },
  { index: 4, season: 2, number: 3, at: 220 },
  { index: 5, season: 2, number: 4, at: 260 }
] };
test.beforeEach(() => data.clear());
test("ignore back catalogue, future releases, offline snapshots and repeated checks", () => {
  watch();
  assert.deepEqual(api.record(id, imdb, {}, 0), []);
  const found = api.record(id, imdb, info, 0);
  assert.deepEqual(found.map(e => e.index), [2,3,4]);
  assert.equal(api.group(found).length, 2);
  assert.match(api.describe(api.group(found)[0]), /2-й сезон/);
  watch("all", 300);
  assert.deepEqual(api.record(id, imdb, info, 0), []);
  api.markRead(id, Infinity, 220);
  assert.equal(api.read().events.filter(e => !e.read).length, 2);
  api.markRead();
  assert.ok(api.read().events.every(e => e.read));
});
test("season-only mode, opt out and re-subscribe never backfill muted episodes", () => {
  watch("seasons");
  assert.deepEqual(api.record(id, imdb, info, 0).map(e => e.number), [1]);
  watch("off");
  assert.equal(api.read().events.length, 0);
  assert.deepEqual(api.record(id, imdb, info, 0), []);
  watch("all", 215);
  assert.deepEqual(api.record(id, imdb, info, 0).map(e => e.number), [3]);
  api.synchronize([]);
  assert.equal(api.read().events.length, 0);
});
test("skip watched releases and responses for another series", () => {
  watch();
  assert.deepEqual(api.record(id, "tt1234567", info, 0), []);
  assert.deepEqual(api.record(id, imdb, info, 3).map(e => e.number), [3]);
});
test("calendar dates, time zone, alarms, escaping and UTF-8 folding", () => {
  const row = { imdb, season: 1, number: 1, title: "Тест, проверка;\n" + "Я".repeat(90) };
  const ics = api.calendar([{ ...row, timed: true, at: Date.parse("2027-01-15T21:30:00+03:00") },
    { ...row, number: 2, timed: false, day: "2027-01-17" }]);
  assert.ok(ics.includes("DTSTART:20270115T183000Z\r\n"));
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20270117\r\n"));
  assert.ok(ics.includes("TRIGGER:PT10H"));
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 2);
  assert.ok(ics.includes("Тест\\, проверка\\;\\n"));
  assert.ok(ics.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
});
test("personal notes, favorites and alert settings survive a backup round trip", () => {
  const lib = KinoModel.blank();
  KinoModel.update(lib, id, { status: "watching", note: "Вернуться", favorite: true, alerts: "seasons", progress: 5 });
  const loaded = KinoModel.validate(JSON.parse(JSON.stringify(lib)));
  assert.deepEqual(loaded.entries[id], lib.entries[id]);
  assert.equal(KinoModel.validate({ ...lib, entries: { [id]: { progress: 5 } } }).entries[id].alerts, "all");
});
test("system alerts require consent and honor disable", async () => {
  const sent = [];
  globalThis.isSecureContext = true;
  globalThis.location = { href: "https://example.org/kinocompass/" };
  globalThis.Notification = class {
    static permission = "default";
    static async requestPermission() { this.permission = "granted"; }
    constructor(name, options) { sent.push({ name, options }); }
  };
  await api.notify("Test", "Episode", "one");
  assert.equal(sent.length, 0);
  assert.equal(await api.desktop(true), true);
  await api.notify("Test", "Episode", "one");
  assert.equal(sent[0].options.tag, "kinocompass-one");
  await api.desktop(false);
  await api.notify("Test", "Episode", "two");
  assert.equal(sent.length, 1);
});
