const test = require("node:test");
const assert = require("node:assert/strict");
require("../catalog.js");
require("../model.js");
require("../episode-snapshot.js");
require("../episodes.js");

const model = KinoModel;
const find = id => KinoCatalog.titles.find(title => title.id === id);
const series = find("severance");
const dark = find("dark");
const movie = find("interstellar");
const ongoing = KinoEpisodes.forSeries("tt11280740");
const finished = KinoEpisodes.forSeries("tt5753856");
const roundTrip = lib => model.validate(JSON.parse(JSON.stringify(lib)));

test("rating a series, changing the rating and removing it do not imply any watched episodes", () => {
  const lib = model.blank();
  for (const rating of [8, 10, 1, 0]) {
    model.rate(lib, series, rating);
    const item = roundTrip(lib).entries[series.id];
    assert.equal(item.rating, rating);
    assert.equal(item.progress, 0);
    assert.equal(item.status, "");
  }
});

test("ratings preserve existing status, progress, notes and notification preferences", () => {
  for (const [status, progress] of [["watchlist", 0], ["watching", 17], ["watched", 19], ["", 6]]) {
    const lib = model.blank();
    model.update(lib, series.id, { status, progress, alerts: "seasons", note: "Финал", favorite: true });
    for (const rating of [9, model.maxRating, 0]) {
      model.rate(lib, series, rating);
      const current = roundTrip(lib).entries[series.id];
      assert.deepEqual([current.rating, current.status, current.progress, current.note, current.alerts, current.favorite],
        [rating, status, progress, "Финал", "seasons", true]);
    }
  }
});

test("episode changes and completion never change the grade or include scheduled episodes", () => {
  const lib = model.blank();
  model.rate(lib, series, 7);
  const released = ongoing.episodes.length;
  for (const number of [3, 17, released, 1, 0]) {
    const item = model.setProgress(lib, series, number, ongoing);
    assert.equal(item.rating, 7);
    assert.equal(item.progress, number);
    assert.equal(item.status, "watching");
  }
  assert.equal(model.setProgress(lib, series, released + 1, ongoing), undefined);
  const item = model.setStatus(lib, series, "watched", ongoing);
  assert.equal(item.rating, 7);
  assert.equal(item.progress, released);
  assert.equal(item.status, "watched");
  assert.equal(model.setStatus(lib, series, "watched", { episodes: [] }), undefined);
});

test("a completed show returns to watching when its finale is unmarked, keeping its rating", () => {
  const lib = model.blank();
  model.rate(lib, dark, 9);
  const total = finished.episodes.length;
  assert.equal(model.setProgress(lib, dark, total, finished).status, "watched");
  assert.equal(model.setProgress(lib, dark, total - 1, finished).status, "watching");
  assert.equal(roundTrip(lib).entries[dark.id].rating, 9);
});

test("old rating-only records are repaired without inventing progress or clearing real viewing history", () => {
  const lib = model.blank();
  model.update(lib, dark.id, { status: "watched", progress: 0, rating: 8 });
  model.update(lib, series.id, { status: "watching", progress: 17, rating: 9 });
  model.update(lib, movie.id, { status: "watched", rating: 6 });
  const repaired = roundTrip(lib);
  assert.equal(repaired.entries[dark.id].status, "");
  assert.equal(repaired.entries[dark.id].progress, 0);
  assert.equal(repaired.entries[dark.id].rating, 8);
  assert.deepEqual(repaired.entries[series.id], lib.entries[series.id]);
  assert.deepEqual(repaired.entries[movie.id], lib.entries[movie.id]);
  assert.deepEqual(roundTrip(repaired), repaired);
});

test("delayed series lookup respects the original completion date, independent of later ratings", () => {
  const lib = model.blank();
  const title = model.cleanCustom({ id: "custom-abcdefgh", type: "series", title: "Тест" });
  lib.custom.push(title);
  model.setStatus(lib, title, "watched", null, 150);
  const loaded = roundTrip(lib);
  model.rate(loaded, title, 8);
  const info = { verifiedAt: 300, episodes: [{ at: 90 }, { at: 150 }, { at: 250 }] };
  assert.equal(model.resolveCompletion(loaded, title, { ...info, verifiedAt: 95 }), undefined);
  const item = model.resolveCompletion(loaded, title, info);
  assert.equal(item.progress, 2);
  assert.equal(item.rating, 8);
  assert.equal(item.pendingCompletion, 0);
  assert.equal(model.resolveCompletion(loaded, title, info), undefined);
});

test("a late response cannot overwrite a subsequent manual episode edit", () => {
  const lib = model.blank();
  model.setStatus(lib, series, "watched", ongoing, 150);
  model.setProgress(lib, series, 2, ongoing);
  assert.equal(model.resolveCompletion(lib, series, { verifiedAt: 200, episodes: [{ at: 100 }] }), undefined);
  assert.equal(lib.entries[series.id].progress, 2);
});

test("film ratings keep the existing automatic watched behavior", () => {
  const lib = model.blank();
  assert.equal(model.rate(lib, movie, 8).status, "watched");
  assert.equal(model.rate(lib, movie, 0).status, "watched");
  model.setStatus(lib, movie, "watchlist");
  assert.equal(model.rate(lib, movie, 7).status, "watchlist");
  assert.equal(model.setProgress(lib, movie, 1, ongoing), undefined);
});
