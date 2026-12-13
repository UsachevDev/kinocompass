(() => {
  "use strict";

  const { normalize } = globalThis.KinoModel;
  const imageBase = "https://images.metahub.space/";
  const catalogBase = "https://v3-cinemeta.strem.io/";
  const idPattern = /^tt\d{7,12}$/;
  const posterIds = {
    "dune-2": "tt15239678",
    "arrival": "tt2543164",
    "grand-budapest": "tt2278388",
    "interstellar": "tt0816692",
    "blade-runner-2049": "tt1856101",
    "past-lives": "tt13238346",
    "knives-out": "tt8946378",
    "spirited-away": "tt0245429",
    "master-commander": "tt0311113",
    "parasite": "tt6751668",
    "everything": "tt6710474",
    "whiplash": "tt2582802",
    "her": "tt1798709",
    "prestige": "tt0482571",
    "mad-max": "tt1392190",
    "your-name": "tt5311514",
    "poor-things": "tt14230458",
    "past-sun": "tt19770238",
    "portrait": "tt8613070",
    "the-father": "tt10272386",
    "triangle": "tt7322224",
    "burning": "tt7282468",
    "memories": "tt0353969",
    "zodiac": "tt0443706",
    "sicario": "tt3397884",
    "nightcrawler": "tt2872718",
    "ex-machina": "tt0470752",
    "moon": "tt1182345",
    "coherence": "tt2866360",
    "inception": "tt1375666",
    "edge-of-tomorrow": "tt1631867",
    "dune": "tt1160419",
    "the-martian": "tt3659388",
    "palm-springs": "tt9484998",
    "about-time": "tt2194499",
    "before-sunrise": "tt0112471",
    "amelie": "tt0211915",
    "little-miss": "tt0449059",
    "paddington-2": "tt4468740",
    "fantastic-fox": "tt0432283",
    "ratatouille": "tt0382932",
    "spiderverse": "tt4633694",
    "wolfwalkers": "tt5198068",
    "howl": "tt0347149",
    "kiki": "tt0097814",
    "the-lighthouse": "tt7984734",
    "get-out": "tt5052448",
    "the-others": "tt0230600",
    "the-thing": "tt0084787",
    "society-snow": "tt16277242",
    "perfect-days": "tt27503384",
    "anatomy": "tt17009710",
    "the-holdovers": "tt14849194",
    "substance": "tt17526714",
    "flow": "tt4772188",
    "free-solo": "tt7775622",
    "searching-sugar": "tt2125608",
    "the-rescue": "tt9098872",
    "severance": "tt11280740",
    "dark": "tt5753856",
    "the-bear": "tt14452776",
    "queens-gambit": "tt10048342",
    "chernobyl": "tt7366338",
    "fleabag": "tt5687612",
    "slow-horses": "tt5875444",
    "the-good-place": "tt4955642",
    "mindhunter": "tt5290382",
    "andor": "tt9253284",
    "silo": "tt14688458",
    "black-mirror": "tt2085059",
    "station-eleven": "tt10574236",
    "shogun": "tt2788316",
    "blue-eye-samurai": "tt13309742",
    "arcane": "tt11126994",
    "over-garden": "tt3718778",
    "dark-crystal": "tt6905542",
    "the-leftovers": "tt2699128",
    "true-detective": "tt2356777",
    "mare": "tt10155688",
    "only-murders": "tt11691774",
    "broadchurch": "tt2249364",
    "better-call-saul": "tt3032476",
    "breaking-bad": "tt0903747",
    "succession": "tt7660850",
    "hacks": "tt11815682",
    "ted-lasso": "tt10986410",
    "abbott": "tt14218830",
    "beef": "tt14403178",
    "derry": "tt7120662",
    "our-planet": "tt9253866",
    "last-dance": "tt8420184",
    "haunting": "tt6763664",
    "midnight-mass": "tt10574558",
    "what-we-do": "tt7908628",
    "normal-people": "tt9059760",
    "heartstopper": "tt10638036",
    "the-expanse": "tt3230854",
    "lost": "tt0411008",
    "a-man-on-the-inside": "tt26670955",
  };

  // These rows follow the order of the four-by-four cover sheets.
  const sheets = [
    [
      "parasite", "everything", "whiplash", "her",
      "prestige", "mad-max", "your-name", "poor-things",
      "past-sun", "portrait", "the-father", "triangle",
      "burning", "memories", "zodiac", "sicario"
    ],
    [
      "nightcrawler", "ex-machina", "moon", "coherence",
      "inception", "edge-of-tomorrow", "dune", "the-martian",
      "palm-springs", "about-time", "before-sunrise", "amelie",
      "little-miss", "paddington-2", "fantastic-fox", "ratatouille"
    ],
    [
      "spiderverse", "wolfwalkers", "howl", "kiki",
      "the-lighthouse", "get-out", "the-others", "the-thing",
      "society-snow", "perfect-days", "anatomy", "the-holdovers",
      "substance", "flow", "free-solo", "searching-sugar"
    ],
    [
      "the-rescue", "chernobyl", "fleabag", "slow-horses",
      "the-good-place", "mindhunter", "andor", "silo",
      "black-mirror", "station-eleven", "shogun", "blue-eye-samurai",
      "arcane", "over-garden", "dark-crystal", "the-leftovers"
    ],
    [
      "true-detective", "mare", "only-murders", "broadchurch",
      "better-call-saul", "breaking-bad", "succession", "hacks",
      "ted-lasso", "abbott", "beef", "derry",
      "our-planet", "last-dance", "haunting", "midnight-mass"
    ],
    [
      "what-we-do", "normal-people", "heartstopper", "the-expanse",
      "lost", "a-man-on-the-inside", "@cinema", "@scifi",
      "@mystery", "@drama", "@comedy", "@animation",
      "@fantasy", "@romance", "@outdoors", "@horror"
    ]
  ];

  const artworks = new Map(sheets.flatMap((sheet, sheetIndex) => sheet.map((id, tile) => [
    id, "art-sheet-" + (sheetIndex + 1) + " art-col-" + (tile % 4) + " art-row-" + Math.floor(tile / 4)
  ])));

  const personalArt = {
    scifi: "scifi",
    thriller: "mystery",
    drama: "drama",
    comedy: "comedy",
    mystery: "mystery",
    animation: "animation",
    fantasy: "fantasy",
    romance: "romance",
    adventure: "outdoors",
    crime: "mystery",
    action: "outdoors",
    horror: "horror",
    history: "fantasy",
    documentary: "outdoors"
  };

  function artworkFor(title) {
    if (title.art) return "art-" + title.art;
    const illustration = artworks.get(title.id);
    if (illustration) return illustration;

    const scene = personalArt[title.genres[0]] || "cinema";
    return "art-personal " + artworks.get("@" + scene);
  }

  function identifierFor(title, customId = "") {
    const id = title.custom ? customId || title.imdb : title.imdb || posterIds[title.id];
    return idPattern.test(id) ? id : "";
  }

  function imageFor(title, customId = "", kind = "poster") {
    const id = identifierFor(title, customId);
    return id ? imageBase + kind + "/medium/" + id + "/img" : "";
  }

  async function findPoster(title, query) {
    const link = /^(?:https?:\/\/(?:www\.|m\.)?imdb\.com\/title\/)?(tt\d{7,12})(?:[/?#].*)?$/i.exec(query);
    const requestedId = link?.[1].toLowerCase();
    const path = requestedId
      ? "meta/" + title.type + "/" + requestedId + ".json"
      : "catalog/" + title.type + "/top/search=" + encodeURIComponent(query) + ".json";
    const response = await fetch(catalogBase + path, {
      signal: AbortSignal.timeout(7000),
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    if (response.status === 404) return "";
    if (!response.ok) throw new Error("Poster lookup failed: " + response.status);

    const data = await response.json();
    const candidates = requestedId ? [data.meta] : (data.metas ?? []);
    const found = candidates.flatMap(movie => {
      const id = movie?.imdb_id ?? movie?.id;
      if (!idPattern.test(id) || movie.type !== title.type || !movie.poster) return [];
      if (requestedId) return id === requestedId ? [id] : [];
      const year = Number(/\d{4}/.exec(movie.releaseInfo ?? movie.year ?? "")?.[0]);
      const nameMatches = normalize(movie.name ?? "") === normalize(query);
      return nameMatches && (!title.year || title.year === year) ? [id] : [];
    });
    const unique = [...new Set(found)];
    return unique.length === 1 ? unique[0] : "";
  }

  function localPoster(title, customId = "") {
    if (!Number.isSafeInteger(title.kp) || title.kp <= 0 || (customId && customId !== title.imdb)) return "";
    return "https://st.kp.yandex.net/images/film_iphone/iphone360_" + title.kp + ".jpg";
  }

  globalThis.KinoCovers = { artworkFor, identifierFor, imageFor, localPoster, findPoster };
})();
