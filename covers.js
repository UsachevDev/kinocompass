(() => {
  "use strict";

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

  globalThis.KinoCovers = { artworkFor };
})();
