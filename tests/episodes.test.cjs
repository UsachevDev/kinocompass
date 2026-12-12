const test = require("node:test");
const assert = require("node:assert/strict");

require("../episode-snapshot.js");
require("../episodes.js");
const { summarize, nextRelease, forSeries, refresh, offline } = KinoEpisodes;
const now = Date.parse("2026-12-12T10:00:00Z");
const show = (episodes, seasons = []) => ({ id: 1, status: "Running", _embedded: { episodes, seasons } });
const first = { season: 1, number: 1, airdate: "2026-12-01" };
const second = { season: 1, number: 2, airdate: "2026-12-12", airtime: "22:00", airstamp: "2026-12-12T22:00:00Z" };
const third = { season: 1, number: 3, airdate: "2026-12-19", airtime: "", airstamp: "2026-12-19T12:00:00Z" };

test("the release instant moves a numbered episode from schedule to progress", () => {
  const rows = [third, first, second, first, { ...second, number: 0 },
    { ...second, type: "significant_special", number: 4 }, { season: 2, number: 1, airdate: "TBA" }];
  const before = summarize(show(rows), now);
  assert.deepEqual(before.released, [[1, [1]]]);
  assert.deepEqual(before.upcoming.map(e => e.number), [2, 3]);
  assert.equal(nextRelease(before, now).timed, true);
  const release = Date.parse(second.airstamp);
  assert.equal(nextRelease(before, release).number, 3);
  const after = summarize(show(rows), release);
  assert.deepEqual(after.released, [[1, [1, 2]]]);
  assert.equal(nextRelease(after, release).timed, false);
  assert.equal(nextRelease(after, Date.parse(third.airstamp)), undefined);
});

test("season announcements can precede episode listings or exact dates", () => {
  const pending = summarize(show([first], [{ number: 3 }, { number: 2 }]), now);
  assert.equal(pending.nextSeason, 2);
  assert.equal(nextRelease(pending, now), undefined);
  const seasons = [{ number: 2, premiereDate: "2027-01-15" }];
  const premiere = summarize(show([first], seasons), now);
  assert.equal(nextRelease(premiere, now).season, 2);
  assert.equal(nextRelease(premiere, now).day, "2027-01-15");
  assert.deepEqual(premiere.released, [[1, [1]]]);
  const listed = summarize(show([first, { ...second, season: 2, number: 1 }], seasons), now);
  assert.equal(listed.upcoming.length, 1);
  assert.equal(listed.upcoming[0].at, Date.parse(second.airstamp));
});

test("completed shows and in-progress shows with unknown dates stay distinct", () => {
  assert.equal(summarize({ ...show([first]), status: "Ended" }, now).ended, true);
  assert.equal(summarize(show([first]), now).ended, false);
});

test("concurrent lookups share a request and failures preserve the bundled data", async t => {
  const id = "tt11280740";
  const original = forSeries(id);
  assert.ok(original);
  const fetchMock = t.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  const pending = refresh(id);
  assert.equal(refresh(id), pending);
  await pending;
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.equal(offline(id), true);
  assert.equal(forSeries(id), original);
  assert.equal(refresh(""), null);
});
