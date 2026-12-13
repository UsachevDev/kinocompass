const test = require("node:test");
const assert = require("node:assert/strict");
require("../catalog.js");
const curated = [...KinoCatalog.titles];
require("../library-data.js");
require("../library.js");
require("../model.js");
require("../covers.js");

const { titles, genres } = KinoCatalog;
const index = KinoLibrary.byIMDb;
const model = KinoModel;

test("expanded library retains the existing IDs and one record per IMDb ID", () => {
  assert.ok(titles.length > 11000);
  assert.ok(titles.filter(t => t.type === "series").length > 3000);
  assert.ok(titles.filter(t => t.kp).length > 10000);
  assert.equal(new Set(titles.map(t => t.id)).size, titles.length);
  assert.equal(index.size, titles.length);
  for (const t of curated) assert.equal(index.get(t.imdb), t);
  for (const t of titles) {
    assert.match(KinoCovers.identifierFor(t), /^tt\d{7,12}$/);
    assert.ok(t.title && t.year >= 1880 && t.genres.every(g => genres[g]));
    assert.ok(t.score >= 0 && t.score <= 10);
    assert.ok(KinoCovers.imageFor(t).startsWith("https://images.metahub.space/poster/"));
  }
});

test("Russian, original and IMDb searches resolve the same movie and localized poster", () => {
  const film = index.get("tt0133093");
  for (const q of ["Матрица", "the matrix 1999", film.imdb]) assert.equal(model.search(titles, q)[0], film);
  assert.ok(KinoCovers.localPoster(film).endsWith("_301.jpg"));
  assert.equal(KinoCovers.localPoster({ kp: "301.jpg" }), "");
  assert.equal(KinoCovers.localPoster({}), "");
  assert.match(KinoCovers.imageFor(film, "", "background"), /background\/medium\/tt0133093/);
});

test("catalog filters include exact years, decades, countries, and IMDb thresholds", () => {
  const movie = index.get("tt0133093");
  assert.ok(KinoLibrary.matches(movie, { country: "США", minimum: "8", period: "1990s" }));
  assert.ok(KinoLibrary.matches(movie, { period: "1999" }));
  assert.ok(!KinoLibrary.matches(movie, { minimum: "9" }));
  assert.ok(!KinoLibrary.matches(movie, { period: "2000s" }));
  assert.ok(!KinoLibrary.matches(movie, { country: "Россия" }));
  assert.ok(!KinoLibrary.matches({ year: 0 }, { period: "older" }));
  assert.ok(!KinoLibrary.matches({}, { minimum: "7" }));
  assert.ok(titles.some(t => t.title === "Кухня" && t.type === "series" && t.country === "Россия"));
});

test("previous progress and expanded titles survive import with ratings independent of episodes", () => {
  const lib = model.blank();
  for (const series of [index.get("tt11280740"), index.get("tt0944947")]) {
    model.setProgress(lib, series, 4);
    model.rate(lib, series, 9);
  }
  const recovered = model.validate(JSON.parse(JSON.stringify(lib)));
  assert.equal(recovered.entries.severance.progress, 4);
  for (const item of Object.values(recovered.entries)) {
    assert.equal(item.rating, 9);
    assert.equal(item.progress, 4);
    assert.equal(item.status, "watching");
  }
  assert.equal(Object.keys(recovered.entries).length, 2);
});

test("online matches deduplicate, localize, reject unrelated hits and survive backup", async t => {
  const sample = { type: "series", name: "Library test", imdb_id: "tt999999999", poster: true,
    releaseInfo: "2023–", genres: ["Sci-Fi"], imdbRating: "8.5" };
  assert.equal(KinoLibrary.fromMeta({ ...sample, imdb_id: "../../test" }), null);
  const savedFetch = global.fetch;
  t.after(() => { global.fetch = savedFetch; });
  global.fetch = async url => {
    const data = url.includes("wikidata.org") ?
      { results: { bindings: [{ id: {value: sample.imdb_id}, kp: {value: "888"}, name: {value: "Проверка"} }] } } :
      { metas: [sample, sample, { ...sample, imdb_id: "tt888888888", name: "Unrelated" }] };
    return { ok: true, json: async () => data };
  };
  const result = await KinoLibrary.lookup("Проверка", new AbortController().signal);
  assert.equal(result.length, 1);
  const lib = model.blank();
  lib.custom = result;
  model.setProgress(lib, result[0], 3);
  const recovered = model.validate(JSON.parse(JSON.stringify(lib)));
  const title = recovered.custom[0];
  assert.equal(title.original, sample.name);
  assert.equal(title.title, "Проверка");
  assert.equal(KinoCovers.identifierFor(title), sample.imdb_id);
  assert.match(KinoCovers.localPoster(title), /_888\.jpg$/);
  assert.equal(recovered.entries[title.id].progress, 3);
  assert.equal(title.score, 8.5);
  assert.deepEqual(title.genres, ["scifi"]);
});

test("batched genre recommendations give the same order and reasons as individual scores", () => {
  const lib = model.blank();
  model.rate(lib, index.get("tt0133093"), 10);
  lib.genres.push("drama");
  const sample = titles.slice(100, 450);
  const ranked = model.recommendations(sample, lib);
  for (const pair of ranked) {
    const single = model.recommendations([pair.title], lib)[0];
    assert.deepEqual(pair, single);
  }
});
