(() => {
  "use strict";

  const { titles, genres } = globalThis.KinoCatalog;
  const { artworkFor, identifierFor, imageFor, localPoster, findPoster } = globalThis.KinoCovers;
  const episodeData = globalThis.KinoEpisodes;
  const releases = globalThis.KinoReleases;
  const model = globalThis.KinoModel;
  const { statuses, maxRating } = model;
  const ratingValues = Array.from({ length: maxRating }, (_, index) => index + 1);
  const episodeDates = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium" });
  const releaseDates = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
  const releaseTimes = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const pages = {
    discover: "Что посмотреть?",
    catalog: "Каталог",
    watchlist: "Хочу посмотреть",
    watching: "Смотрю",
    watched: "Просмотрено",
    releases: "Премьеры",
    favorites: "Избранное",
    ratings: "Мои оценки"
  };
  const formats = { all: "Всё", movie: "Фильмы", series: "Сериалы" };
  const statusIcons = { watchlist: "bookmark", watching: "play", watched: "seen" };
  const catalogAPI = globalThis.KinoLibrary;
  const byId = new Map(titles.map(t => [t.id, t]));
  const lists = ["watchlist", "watching", "watched", "favorites", "ratings"];
  const pageSize = 30;
  const defaultFilters = { period: "", country: "", minimum: "", order: "popular" };
  const quickPicks = [
    "interstellar", "dark", "the-bear", "spirited-away", "grand-budapest", "past-lives",
    "knives-out", "chernobyl", "parasite", "arcane", "mad-max", "the-good-place"
  ];

  const main = document.querySelector("#main");
  const modal = document.querySelector("#modal");
  const modalContent = document.querySelector("#modal-content");
  const searchInput = document.querySelector("#search-input");
  const importFile = document.querySelector("#import-file");

  let library = model.blank();
  let view = getRoute() || "discover";
  let format = "all";
  let genre = "all";
  let query = "";
  let filters = { ...defaultFilters };
  let filtersOpen = false;
  let limit = pageSize;
  let slide = 0;
  let features = [];
  let online = [];
  let onlineStatus = "";
  let onlineRequest;
  let sort = "recent";
  let lastPick = "";
  let undo = null;
  const checks = new Map();
  let lastChecked = 0;
  let checkTimer;
  let activeModal = "";
  let detailId = "";
  let detailSeason = 0;
  let returnFocus = null;
  let draftGenres = new Set();
  let draftStars = new Set();
  let toastTimer;
  let searchTimer;

  try {
    library = readStoredLibrary();
  } catch {
    announce("Сохранённый список недоступен. Можно восстановить его из резервной копии.");
  }

  function getRoute() {
    const key = location.hash.slice(1);
    return Object.hasOwn(pages, key) ? key : "";
  }

  function allTitles() {
    return [...titles, ...library.custom];
  }

  function findTitle(id) {
    return byId.get(id) || library.custom.find(t => t.id === id) || online.find(t => t.id === id);
  }

  function entry(id) {
    return library.entries[id] ?? model.entryDefaults;
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function icon(name, classes = "") {
    return '<svg class="icon ' + classes + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }

  function plural(amount, one, few, many) {
    const last = amount % 10;
    const tail = amount % 100;
    return amount + " " + (last === 1 && tail !== 11 ? one : last >= 2 && last <= 4 && (tail < 12 || tail > 14) ? few : many);
  }

  function pronounceTitle(title) {
    return title.type === "series" ? "Сериал" : "Фильм";
  }

  function metadata(title, includeFormat = true) {
    return [includeFormat ? pronounceTitle(title) : "", title.year, genres[title.genres[0]]].filter(Boolean).join(" · ");
  }

  function episodeId(title) {
    return title.type === "series" ? identifierFor(title, entry(title.id).posterId) : "";
  }

  function watchedEpisodes(title, item, total) {
    if (item.progress <= total) return item.progress;
    // Older catalogs could count both parts of a double episode separately.
    if (total && !title.custom && item.status === "watched" && item.progress === title.episodes) return total;
    return null;
  }

  function episodeCardText(title, item) {
    if (title.type !== "series") return "";
    if (item.status === "watched" && !item.progress) return "Прогресс не указан";
    const info = episodeData.forSeries(episodeId(title));
    if (!info) return item.progress ? plural(item.progress, "серия", "серии", "серий") : "";
    const total = info.episodes.length;
    const watched = watchedEpisodes(title, item, total);
    if (watched === null) return "Уточнить прогресс";
    return watched ? watched + " из " + total + " серий" : total ? plural(total, "серия", "серии", "серий") : "Серии ещё не вышли";
  }

  function releaseDate(event, compact) {
    const today = episodeData.dateKey();
    const day = event.timed ? episodeData.dateKey(event.at) : event.day;
    const date = new Date(day + "T00:00:00");
    const days = (Date.parse(day) - Date.parse(today)) / 86400000;
    const relative = days === 0 ? "Сегодня" : days === 1 ? "Завтра" :
      days > 1 && days <= 7 ? "Через " + plural(days, "день", "дня", "дней") : "";
    const year = day.slice(0, 4) === today.slice(0, 4) ? "" : " " + day.slice(0, 4);
    const time = event.timed ? ", " + releaseTimes.format(event.at) : "";
    const datetime = event.timed ? new Date(event.at).toISOString() : day;
    const hint = !compact && relative ? ' <span class="release-relative">' + relative + '</span>' : "";
    return '<time datetime="' + datetime + '">' + releaseDates.format(date) + year + time + '</time>' + hint;
  }

  function schedule(title, compact = false) {
    const imdb = episodeId(title);
    const info = episodeData.forSeries(imdb);
    const next = episodeData.nextRelease(info);
    let label = "";
    let detail = "";
    if (next) {
      label = next.number === 1 ? "Премьера " + next.season + "-го сезона" :
        "Сезон " + next.season + " · серия " + next.number;
      detail = releaseDate(next, compact);
    } else if (info?.ended) {
      label = "Сериал завершён";
    } else if (info?.upcoming.length) {
      label = "Расписание требует обновления";
    } else if (info?.nextSeason) {
      label = "Сезон " + info.nextSeason;
      detail = "Дата премьеры пока неизвестна";
    } else if (info) {
      label = "Дата следующей серии пока неизвестна";
    } else if (episodeData.isLoading(imdb)) {
      label = "Проверяем расписание…";
    } else {
      label = "Расписание недоступно";
    }
    return '<div class="release' + (next ? ' release-dated' : '') + '">' +
      icon(info?.ended && !next ? "seen" : "calendar") + '<div class="release-copy"><span class="release-title">' +
      label + '</span>' + (detail ? '<span class="release-detail">' + detail + '</span>' : '') + '</div></div>';
  }

  function seriesNote(title) {
    const item = entry(title.id);
    const note = episodeCardText(title, item);
    const tracked = item.status === "watching" || item.status === "watched";
    return (note ? '<div class="card-note">' + escapeHtml(note) + "</div>" : "") +
      (tracked ? schedule(title, true) : "");
  }

  function refreshCard(node) {
    const title = findTitle(node.dataset.series);
    if (!node.isConnected || !title) return;
    const imdb = episodeId(title);
    const request = episodeData.refresh(imdb);
    const update = () => {
      if (node.isConnected) node.innerHTML = seriesNote(title);
    };
    if (request && !episodeData.forSeries(imdb)) update();
    if (request || entry(title.id).pendingCompletion) Promise.resolve(request).then(() => {
      resolveCompletion(title, imdb);
      update();
    });
  }

  const visibleSeries = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) {
        visibleSeries.delete(target);
      } else {
        visibleSeries.add(target);
        refreshCard(target);
      }
    }
  });

  function art(title, classes = "", kind = "poster") {
    const artwork = artworkFor(title);
    const caption = artwork.startsWith("art-personal ")
      ? '<span class="cover-title">' + escapeHtml(title.title) + "</span>"
      : "";
    const customId = entry(title.id).posterId;
    const source = imageFor(title, customId, kind);
    const local = kind === "poster" && localPoster(title, customId);
    const src = local || source;
    const heroArt = classes.startsWith("hero-scene");
    const loading = heroArt || classes === "detail-art" ? "eager" : "lazy";
    const picture = src ? '<img class="cover-photo" alt="" decoding="async" referrerpolicy="no-referrer" loading="' + loading +
      '"' + (heroArt ? ' fetchpriority="high"' : "") + (local && source ? ' data-fallback="' + source + '"' : "") + ' src="' + src + '">' : "";
    return '<div class="art ' + artwork + ' ' + classes + '" aria-hidden="true">' + caption + picture + "</div>";
  }

  function announce(message) {
    const toast = document.querySelector("#toast");
    clearTimeout(toastTimer);
    toast.textContent = message;
    toastTimer = setTimeout(() => { toast.textContent = ""; }, 4200);
  }

  function readStoredLibrary() {
    const saved = localStorage.getItem(model.storageKey) ?? localStorage.getItem(model.legacyStorageKey);
    return saved ? model.validate(JSON.parse(saved)) : model.blank();
  }

  function persist(message = "") {
    // Network matches stay transient until the viewer actually makes a change.
    for (const title of online) {
      if (title.custom && library.entries[title.id] && !library.custom.some(t => t.id === title.id)) library.custom.push(title);
    }
    try {
      try {
        library = model.merge(library, readStoredLibrary());
      } catch {
        // A new collection can still be saved when the old record is unreadable.
      }
      localStorage.setItem(model.storageKey, JSON.stringify(library));
      if (message) announce(message);
    } catch {
      announce("Браузер не смог сохранить изменения. Их можно выгрузить в разделе «Мои данные».");
    }
  }

  function navigate(next, { keepQuery = false, focus = false } = {}) {
    clearTimeout(searchTimer);
    if (!keepQuery) {
      cancelLookup();
      query = "";
      searchInput.value = "";
    }
    if (next !== view || !keepQuery) {
      sort = "recent";
      genre = "all";
      format = "all";
      filtersOpen = false;
      filters = { ...defaultFilters };
      limit = pageSize;
      slide = 0;
    }
    view = next;
    if (getRoute() !== next) history.pushState(null, "", "#" + next);
    render();
    window.scrollTo(0, 0);
    if (focus) main.focus({ preventScroll: true });
  }

  function formatSwitch() {
    return '<div class="segments" role="group" aria-label="Формат">' +
      Object.entries(formats).map(([key, label]) =>
        '<button type="button" class="segment" data-format="' + key + '" aria-pressed="' + (key === format) + '">' + label + "</button>"
      ).join("") + "</div>";
  }

  function selectFilter(name, label, entries, value) {
    return '<div class="select-wrap"><select data-filter="' + name + '" aria-label="' + label + '">' +
      entries.map(([key, text]) => '<option value="' + escapeHtml(key) + '"' +
        (key === value ? " selected" : "") + '>' + escapeHtml(text) + "</option>").join("") + "</select></div>";
  }

  function browseFilters() {
    const years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));
    const decades = ["2020", "2010", "2000", "1990", "1980", "1970", "1960"];
    const dirty = genre !== "all" || format !== "all" || Object.keys(filters).some(k => filters[k] !== defaultFilters[k]);
    const count = [genre !== "all", filters.country, filters.period, filters.minimum].filter(Boolean).length;
    return '<div class="browse-filters" data-open="' + filtersOpen + '">' +
      '<button class="filter-toggle button button-outline" data-action="filters" aria-expanded="' + filtersOpen + '">' +
      icon("tune") + 'Фильтры' + (count ? " · " + count : "") + '</button>' +
      selectFilter("genre", "Жанр", [["all", "Все жанры"], ...Object.entries(genres).sort((a,b) => a[1].localeCompare(b[1], "ru"))], genre) +
      selectFilter("period", "Год выхода", [["", "Все годы"], ...years.map(y => [y, y]),
        ...decades.map(y => [y + "s", y + "-е"]), ["older", "До 1960"]], filters.period) +
      selectFilter("country", "Страна", [["", "Все страны"], ...catalogAPI.places.map(c => [c,c])], filters.country) +
      selectFilter("minimum", "Рейтинг IMDb", [["", "Любой рейтинг"], ...["9","8","7","6","5"].map(n => [n, "IMDb от " + n])], filters.minimum) +
      (dirty ? '<button class="text-button" data-action="reset-filters">' + icon("close") + "Сбросить</button>" : "") +
      selectFilter("order", "Сортировка", [["popular","Рекомендуем"],["year","Сначала новые"],["score","Рейтинг IMDb"],["name","По названию"]], filters.order) + "</div>";
  }

  function heading(title, description, controls = "") {
    return '<div class="page-heading"><div><h1>' + title + "</h1><p>" + description +
      '</p></div><div class="page-controls">' + controls + "</div></div>";
  }

  function addButton() {
    return '<button class="button button-outline" type="button" data-action="custom">' + icon("plus") + "Добавить название</button>";
  }

  function bookmark(title) {
    const status = entry(title.id).status;
    const name = status === "watchlist" ? "Убрать из списка" : status ? statuses[status] : "В список";
    return '<button class="card-save icon-button" type="button" data-action="bookmark" data-id="' + title.id +
      '" aria-pressed="' + Boolean(status) + '" aria-label="' + escapeHtml(name + " · " + title.title) +
      '" title="' + escapeHtml(name) + '">' + icon(status === "watchlist" || !status ? "bookmark" : statusIcons[status]) + "</button>";
  }

  function card(title, reason = "") {
    const item = entry(title.id);
    const tracked = item.status === "watching" || item.status === "watched";
    const note = view === "catalog" || (!tracked && !reason) ? "" : reason ? '<div class="card-note">' + escapeHtml(reason) + '</div>' :
      title.type === "series" ? '<div data-series="' + title.id + '"' + (tracked ? " data-tracked" : "") + '>' +
      seriesNote(title) + '</div>' : "";
    return '<article class="card"><div class="card-image"><button class="poster-button" type="button" data-action="detail" data-id="' +
      title.id + '" aria-label="Подробнее · ' + escapeHtml(title.title) + '" tabindex="-1">' + art(title) + "</button>" + scoreTag(title) + bookmark(title) + "</div>" +
      '<h3><button class="title-button" title="' + escapeHtml(title.title) + '" type="button" data-action="detail" data-id="' + title.id + '">' +
      escapeHtml(title.title) + '</button></h3><div class="card-meta"><span>' + (item.rating ? [pronounceTitle(title), title.year].filter(Boolean).join(" · ") : metadata(title)) +
      "</span>" + (item.rating ? '<span class="card-rating" title="Ваша оценка" aria-label="Ваша оценка ' + item.rating + ' из ' + maxRating + '">' +
        icon("star") + item.rating + "/" + maxRating + "</span>" : "") +
      '</div>' + note + "</article>";
  }

  function grid(items) {
    return '<div class="card-grid">' + items.map(({ title, reason }) => card(title, reason)).join("") + "</div>";
  }

  function scoreTag(title, full = false) {
    if (!title.score) return "";
    const score = title.score.toFixed(1);
    return '<span class="score' + (full ? " score-full" : "") + '" title="Рейтинг IMDb" aria-label="IMDb ' +
      score + '">' + icon("star") + (full ? "IMDb " : "") + score + "</span>";
  }

  function facts(title, detail = false) {
    const duration = title.minutes && title.type === "movie" ?
      [title.minutes >= 60 ? Math.floor(title.minutes / 60) + " ч" : "", title.minutes % 60 ? title.minutes % 60 + " мин" : ""].filter(Boolean).join(" ") : "";
    return scoreTag(title, true) + '<span>' +
      [title.year, !detail && title.type === "series" ? "Сериал" : "", detail ? "" : genres[title.genres[0]], duration].filter(Boolean).join(" · ") + "</span>";
  }

  function arrows(action, label) {
    return '<div class="arrows">' + [-1, 1].map(n =>
      '<button data-action="' + action + '" data-direction="' + n + '" aria-label="' +
      (n === 1 ? "Вперёд" : "Назад") + ' · ' + label + '">' + icon("arrow") + "</button>").join("") + "</div>";
  }

  function hero() {
    const { title } = features[slide];
    return '<section class="hero" aria-label="Выбор на вечер">' + art(title, "hero-scene", "background") +
      '<div class="hero-copy"><div class="eyebrow">' + icon("spark") + 'Выбор на вечер</div>' +
      '<h1>' + escapeHtml(title.title) + '</h1><div class="facts">' + facts(title) + '</div>' +
      '<p class="synopsis">' + escapeHtml(title.summary) + '</p>' +
      '<div class="hero-actions"><button class="button button-primary" data-action="bookmark" data-id="' + title.id + '">' +
      icon("plus") + 'В список</button><button class="button button-glass" data-action="detail" data-id="' +
      title.id + '">Подробнее</button></div></div>' +
      (features.length > 1 ? '<div class="slider-controls"><div class="dots">' +
        features.map(({title: t}, i) => '<button data-action="feature" data-slide="' + i + '" aria-label="' +
          escapeHtml(t.title) + '" aria-pressed="' + (i === slide) + '"></button>').join("") +
        '</div>' + arrows("feature", "Выбор на вечер") + '</div>' : "") + "</section>";
  }

  function empty(iconName, title, description, controls = "") {
    return '<div class="empty">' + icon(iconName, "empty-icon") + "<h2>" + title + "</h2><p>" +
      description + '</p><div class="empty-actions">' + controls + "</div></div>";
  }

  function matches(title) {
    return (format === "all" || title.type === format) && (genre === "all" || title.genres.includes(genre));
  }

  function shelf(label, items, renderItem = ({ title, reason }) => card(title, reason)) {
    if (!items.length) return "";
    return '<section class="shelf"><div class="section-heading"><h2>' + label + "</h2>" +
      (items.length > 1 ? arrows("scroll", label) : "") + '</div><div class="rail">' +
      items.map(renderItem).join("") + "</div></section>";
  }

  function continueCard(title) {
    const item = entry(title.id);
    const info = episodeData.forSeries(episodeId(title));
    const total = info?.episodes.length;
    const episode = info?.episodes[item.progress];
    const label = episode ? "Сезон " + episode.season + " · Серия " + episode.number :
      (episodeCardText(title, item) || "Смотрю");
    return '<button class="continue-card" data-action="detail" data-id="' + title.id + '">' + art(title) +
      '<span><strong>' + escapeHtml(title.title) + '</strong><small>' + label + '</small>' +
      (total ? '<progress class="episode-meter" value="' + item.progress + '" max="' + total + '" aria-label="Прогресс просмотра"></progress>' : "") +
      '</span>' + icon("arrow") + "</button>";
  }

  function discover() {
    const ranked = model.recommendations(titles, library);
    features = ranked.filter(x => x.title.summary).slice(0, 5);
    if (slide >= features.length) slide = 0;
    const used = new Set(features.map(x => x.title.id));
    const take = test => {
      const result = [];
      for (const pair of ranked) {
        if (used.has(pair.title.id) || !test(pair.title)) continue;
        used.add(pair.title.id);
        result.push(pair);
        if (result.length === 14) break;
      }
      return result;
    };
    const recent = allTitles().filter(t => entry(t.id).status === "watching")
      .sort((a, b) => entry(b.id).updated - entry(a.id).updated);
    const top = take(() => true);
    const newFilms = take(t => t.type === "movie" && t.year >= new Date().getFullYear() - 1 && t.score);
    const tv = take(t => t.type === "series" && t.score >= 8);
    const domestic = take(t => t.country === "Россия" || t.country === "СССР");
    const high = take(t => t.type === "movie" && t.score >= 8.5);
    return (features.length ? hero() : '<h1>Подборка</h1>') +
      (recent.length === 1 ? '<section class="continue-single"><h2>Продолжить просмотр</h2>' +
        continueCard(recent[0]) + '</section>' : shelf("Продолжить просмотр", recent, continueCard)) +
      shelf("Для вас", top) + shelf("Новинки кино", newFilms) +
      shelf("Сериалы с рейтингом от 8", tv) + shelf("Российское и советское кино", domestic) +
      shelf("Высоко оценены на IMDb", high) +
      '<div class="more"><a class="button button-outline" href="#catalog" data-view="catalog">Весь каталог' + icon("arrow") + "</a></div>";
  }

  function cancelLookup() {
    onlineRequest?.abort();
    onlineRequest = null;
    online = [];
    onlineStatus = "";
  }

  async function lookup() {
    const term = query.trim();
    if (!term || onlineStatus === "loading") return;
    cancelLookup();
    const request = new AbortController();
    onlineRequest = request;
    onlineStatus = "loading";
    render();
    try {
      const result = await catalogAPI.lookup(term, AbortSignal.any([request.signal, AbortSignal.timeout(11500)]));
      if (request.signal.aborted) return;
      const saved = new Set(library.custom.map(t => t.imdb || entry(t.id).posterId));
      const local = new Set(model.search(titles, term).map(t => t.imdb));
      online = result.filter(t => !saved.has(t.imdb) && !local.has(t.imdb));
      onlineStatus = online.length ? "found" : "none";
    } catch {
      if (request.signal.aborted) return;
      onlineStatus = "error";
    }
    render();
  }

  function catalog() {
    const sorters = {
      popular: (a, b) => b.priority - a.priority,
      year: (a, b) => b.year - a.year || b.priority - a.priority,
      score: (a, b) => (b.score || 0) - (a.score || 0) || b.priority - a.priority,
      name: (a, b) => a.title.localeCompare(b.title, "ru")
    };
    const accepted = title => matches(title) && catalogAPI.matches(title, filters);
    const network = online.filter(accepted).map(t => findTitle(t.id));
    const ids = new Set(network.map(t => t.id));
    const local = model.search(allTitles().filter(t => accepted(t) && !ids.has(t.id)), query);
    const order = sorters[filters.order];
    const found = query.trim() && filters.order === "popular" ? [...local, ...network] : [...local, ...network].sort(order);
    const notice = { loading: "Ищем в Cinemeta…", error: "Поиск в сети недоступен. Попробуйте ещё раз.",
      none: "Дополнительных совпадений в сети нет", found: "Дополнительно найдено в сети · " + network.length };
    const controls = query.trim() ? '<div class="network" role="status">' + (notice[onlineStatus] || "") +
      (!onlineStatus || onlineStatus === "error" ? '<button class="text-button" data-action="lookup">' + icon("search") +
        (onlineStatus ? "Повторить поиск" : "Искать ещё в сети") + '</button>' : "") + '</div>' : "";
    return '<div class="catalog-head"><h1>Каталог <span aria-live="polite">' +
      found.length.toLocaleString("ru-RU") + '</span></h1>' + formatSwitch() + addButton() + '</div>' +
      browseFilters() + controls +
      (found.length ? grid(found.slice(0, limit).map(title => ({ title }))) +
      (limit < found.length ? '<div class="more"><button class="button button-outline" data-action="more">Показать ещё</button></div>' : "") :
      empty("search", "Ничего не нашлось", "Попробуйте другое название или измените фильтры.",
        '<button class="button button-outline" data-action="clear-search">Сбросить поиск</button>' + addButton()));
  }

  function collection() {
    const entries = Object.values(library.entries);
    const tabs = '<nav class="list-tabs" aria-label="Моя коллекция">' + lists.map(key => {
      const count = entries.filter(e => key === "ratings" ? e.rating : key === "favorites" ? e.favorite : e.status === key).length;
      return '<a data-view="' + key + '" href="#' + key + '"' + (view === key ? ' aria-current="page"' : "") + '>' +
        pages[key] + (count ? '<small>' + count + '</small>' : "") + '</a>';
    }).join("") + '</nav>';
    const saved = allTitles().filter(inCollection);
    saved.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title, "ru");
      if (sort === "rating") return entry(b.id).rating - entry(a.id).rating;
      if (sort === "year") return b.year - a.year;
      return entry(b.id).updated - entry(a.id).updated;
    });
    const filtered = saved.filter(matches);
    const descriptions = {
      watchlist: "Ваши фильмы и сериалы на будущее.",
      watching: "Здесь видны ваш прогресс и даты ближайших премьер.",
      watched: "Оценки отсюда помогают уточнить подборку.",
      ratings: "Все ваши оценки, включая сериалы, которые вы ещё смотрите.",
      favorites: "Любимые фильмы и сериалы из всех списков."
    };
    const extra = view === "watching" ? '<a href="#releases" data-view="releases" class="button button-outline">' + icon("calendar") + 'Премьеры и новые серии</a>' :
      view === "watched" || view === "ratings" ? (view === "watched" ?
        '<a href="#ratings" class="button button-outline" data-view="ratings">' + icon("star") + 'Мои оценки</a>' :
        '<a href="#watched" class="button button-outline" data-view="watched">' + icon("seen") + 'Просмотрено</a>') +
        '<button class="button button-outline" data-action="stats">Статистика</button>' :
      filtered.length ? '<button class="button button-outline" data-action="random">' + icon("shuffle") + 'Выбрать за меня</button>' : "";
    const sorting = '<div class="select-wrap"><select id="sort" aria-label="Сортировка">' +
      Object.entries({ recent: "Сначала недавние", title: "По названию", rating: "По моей оценке", year: "По году выхода" })
        .map(([key, name]) => '<option value="' + key + '"' + (sort === key ? " selected" : "") + ">" + name + "</option>").join("") + "</select></div>";
    return tabs + heading(pages[view], descriptions[view], '<div class="row-actions">' + extra + (["favorites", "ratings"].includes(view) ? "" : addButton()) + '</div>') +
      (saved.length ? '<section class="shelf catalog-shelf" aria-label="Фильмы и сериалы"><div class="catalog-controls">' +
        formatSwitch() + sorting + '</div><p class="result-count">' + plural(filtered.length, "название", "названия", "названий") + "</p>" +
        (filtered.length ? grid(filtered.map((title) => ({ title }))) : empty("film", "Пока пусто", "В этом формате у вас ещё нет записей.")) + "</section>"
      : empty(statusIcons[view] || (view === "ratings" ? "star" : "heart"), "Здесь пока пусто",
        view === "ratings" ? "Поставьте оценку в карточке фильма или сериала." :
        view === "favorites" ? "Нажмите на сердце в карточке фильма или сериала." :
          view === "watchlist" ? "Нажмите «В список» в подборке или добавьте своё название." : "Откройте карточку фильма или сериала и выберите нужный статус.",
        '<a class="button button-primary" href="#discover" data-view="discover">' + icon("compass") + "Открыть подборку</a>"));
  }

  function inCollection(title) {
    if (view === "ratings") return entry(title.id).rating > 0;
    return view === "favorites" ? entry(title.id).favorite : entry(title.id).status === view;
  }

  function watching() {
    return allTitles().filter(title => title.type === "series" && entry(title.id).status === "watching");
  }

  function badge() {
    const count = releases.group(releases.read().events.filter(e => !e.read)).length;
    const node = document.querySelector("#unread");
    node.hidden = !count;
    node.textContent = count > 99 ? "99+" : String(count);
    node.parentElement.setAttribute("aria-label", "Премьеры и уведомления" + (count ? " · новых " + count : ""));
  }

  function refreshPremieres() {
    badge();
    if (view !== "releases") return;
    const key = main.contains(document.activeElement) && document.activeElement.dataset.focusKey;
    main.innerHTML = premieres();
    if (key) main.querySelector('[data-focus-key="' + CSS.escape(key) + '"]')?.focus({ preventScroll: true });
  }

  async function checkShow(title, imdb, request) {
    await request;
    const info = episodeData.forSeries(imdb);
    if (!info?.verifiedAt || episodeData.offline(imdb)) return;
    const capture = () => releases.record(title.id, imdb, info, entry(title.id).progress);
    const fresh = navigator.locks ? await navigator.locks.request("kinocompass-releases", capture) : capture();
    if (fresh.length) {
      const groups = releases.group(fresh);
      const text = groups.length === 1 ? releases.describe(groups[0]) :
        "Вышли новые серии · " + fresh.length;
      announce(title.title + " · " + text);
      releases.notify(title.title, text, fresh.at(-1).uid).catch(() =>
        announce("Браузер не показал уведомление. Выпуск сохранён в «Премьерах»."));
    }
    lastChecked = Math.max(lastChecked, info.verifiedAt);
  }

  function checkReleases(force = false) {
    const shows = watching();
    releases.synchronize(shows.map(title => ({
      id: title.id, imdb: episodeId(title), alerts: entry(title.id).alerts
    })));
    badge();
    for (const title of shows) {
      const imdb = episodeId(title);
      if (!imdb || checks.has(imdb)) continue;
      const request = episodeData.refresh(imdb, force);
      if (!request) continue;
      const task = checkShow(title, imdb, request).catch(() => {
        announce("Не удалось обновить уведомления. Проверим ещё раз позже.");
      }).finally(() => {
        checks.delete(imdb);
        const card = main.querySelector('[data-series="' + title.id + '"]');
        if (card && entry(title.id).status === "watching") card.innerHTML = seriesNote(title);
        if (detailId === title.id && modal.open && episodeId(title) === imdb) {
          const panel = modal.querySelector("#episode-progress");
          if (panel) updateEpisodePanel(panel, title);
        }
        clearTimeout(checkTimer);
        checkTimer = setTimeout(refreshPremieres, 120);
      });
      checks.set(imdb, task);
    }
  }

  function upcoming(shows = watching()) {
    const now = Date.now();
    const entries = [];
    for (const title of shows) {
      const imdb = episodeId(title);
      const info = episodeData.forSeries(imdb);
      for (const event of info?.upcoming ?? []) {
        if (event.at <= now || (!event.timed && event.day < episodeData.dateKey(now))) continue;
        entries.push({ ...event, imdb, id: title.id, title: title.title });
      }
    }
    return entries.sort((a, b) => a.at - b.at || a.number - b.number);
  }

  function releaseRow(title, info, action = "", style = "") {
    return '<div class="premiere-row ' + style + '"><button type="button" class="premiere-title" data-action="detail" data-id="' +
      title.id + '">' + art(title, "mini-poster") + '<span>' + escapeHtml(title.title) + '</span></button>' +
      '<div class="premiere-info">' + info + '</div>' + action + '</div>';
  }

  function releaseSection(name, rows, action = "") {
    return rows ? '<section class="premiere-section"><div class="section-heading"><h2>' + name + '</h2>' +
      action + '</div><div class="premiere-list">' + rows + '</div></section>' : "";
  }

  function premieres() {
    const shows = watching();
    const state = releases.read();
    const history = releases.group(state.events);
    const unread = history.filter(group => group.some(e => !e.read));
    const events = upcoming(shows);
    const failures = shows.filter(t => episodeData.offline(episodeId(t))).length;
    const followed = shows.filter(t => state.tracking[t.id]).length;
    const controls = '<div class="row-actions"><button class="button button-outline" data-action="check-now" data-focus-key="refresh"' +
      (checks.size ? " disabled" : "") + '>' + (checks.size ? "Проверяем…" : "Обновить") + '</button>' +
      '<button class="button button-primary" data-action="alerts" data-focus-key="alerts">' + icon("bell") + 'Уведомления</button></div>';
    const head = heading("Премьеры", "Новые серии и расписание из списка «Смотрю».", controls);
    const undoLink = undo ? '<div class="undo-row">Серия отмечена · ' + escapeHtml(undo.name) +
      '<button class="text-button" data-action="undo-quick">Отменить</button></div>' : "";
    if (!shows.length) return head + undoLink + empty("calendar", "Добавьте сериал в «Смотрю»",
      "Здесь появятся ближайшие премьеры и новые выпуски без спойлеров.",
      '<a class="button button-primary" href="#catalog" data-view="catalog">Открыть каталог</a>');

    const inbox = history.map(group => {
      const first = group[0];
      const title = findTitle(first.id);
      if (!title) return "";
      const isNew = group.some(e => !e.read);
      return releaseRow(title, '<strong>' + escapeHtml(releases.describe(group)) + '</strong><small>' +
        episodeDates.format(first.at) + '</small>', isNew ?
        '<button class="text-button" data-action="read" data-id="' + title.id + '" data-at="' + Number(first.at) +
        '">Прочитано</button>' : '<small>Прочитано</small>', isNew ? "fresh" : "");
    }).join("");
    const available = [];
    const undated = [];
    let remaining = 0;
    for (const title of shows) {
      const item = entry(title.id);
      const info = episodeData.forSeries(episodeId(title));
      const total = info?.episodes.length ?? 0;
      const next = info?.episodes[item.progress];
      if (next) {
        const count = total - item.progress;
        remaining += count;
        const label = "Сезон " + next.season + " · серия " + next.number;
        const meta = plural(count, "серия", "серии", "серий") + " в запасе";
        available.push(releaseRow(title, '<strong>' + label + (next.runtime ? " · " + next.runtime + " мин" : "") +
          '</strong><small>' + meta + '</small><progress class="episode-meter" aria-label="Прогресс просмотра" value="' +
          item.progress + '" max="' + total + '"></progress>',
          '<button class="button button-outline" data-action="quick" data-id="' + title.id + '" data-index="' + next.index +
          '" data-focus-key="quick-' + title.id + '" aria-label="Отметить · ' + escapeHtml(title.title + " · " + label) + '">' +
          icon("check") + 'Отметить</button>'));
      }
      if (!episodeData.nextRelease(info) && !info?.ended) {
        undated.push(releaseRow(title, schedule(title, true), alertSelect(title)));
      }
    }
    const calendar = releases.group(events).map(group => {
      const e = group[0];
      const title = findTitle(e.id);
      const label = e.number === 1 ? "Премьера " + e.season + "-го сезона" :
        "Сезон " + e.season + " · " + (group.length > 1 ? "серии " + group.map(x => x.number).join(", ") : "серия " + e.number);
      return releaseRow(title, '<strong>' + label + '</strong><div class="calendar-date">' + releaseDate(e, false) + '</div>',
        '<button class="text-button" data-action="calendar" data-id="' + title.id + '" data-at="' + e.at +
        '" aria-label="В календарь · ' + escapeHtml(title.title + " · " + label) + '">' + icon("calendar") + "В календарь</button>");
    }).join("");
    const status = checks.size ? "Проверяем расписание…" : failures ? "Недоступны данные для " +
      plural(failures, "сериала", "сериалов", "сериалов") : lastChecked ? "Проверено в " + releaseTimes.format(lastChecked) : "Ждём данных";
    const summary = '<div class="premiere-summary"><span>' + icon("bell") + 'Отслеживается ' + followed + ' из ' +
      shows.length + '</span><span>' + status + '</span></div>';
    const mark = unread.length ? '<button class="text-button" data-action="read">Прочитать все</button>' : "";
    const exportAll = '<button class="text-button" data-action="calendar">' + icon("download") + 'Скачать .ics</button>';
    return head + summary + releaseSection("Новые выпуски", inbox, mark) + undoLink +
      releaseSection("Можно смотреть · " + remaining, available.join("")) +
      releaseSection("Календарь премьер", calendar, exportAll) +
      (calendar ? '<p class="field-help calendar-help">Файл .ics содержит текущие даты и напоминания. Если время неизвестно, напоминание назначено на 10 утра. При переносе премьеры скачайте файл заново.</p>' : "") +
      releaseSection("Ждём дату", undated.join("")) +
      (!available.length && !calendar && !undated.length ? empty("seen", "Всё просмотрено", "Новых выпусков пока нет.") : "");
  }

  function render() {
    document.title = view === "discover" ? "Кинокомпас" : pages[view] + " · Кинокомпас";
    const section = lists.includes(view) ? "watchlist" : view;
    document.querySelectorAll(".nav-link").forEach(link => {
      if (link.dataset.view === section) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const positions = view === "discover" ? [...main.querySelectorAll(".rail")].map(r => r.scrollLeft) : [];
    observer.disconnect();
    visibleSeries.clear();
    checkReleases();
    main.innerHTML = view === "discover" ? discover() : view === "catalog" ? catalog() :
      view === "releases" ? premieres() : collection();
    main.dataset.page = view;
    main.querySelectorAll(".rail").forEach((rail, i) => { rail.scrollLeft = positions[i] || 0; });
    main.querySelector(".list-tabs a[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    main.querySelectorAll("[data-tracked]").forEach(node => observer.observe(node));
  }

  function openModal(kind, contents) {
    const previouslyOpen = modal.open;
    const sameKind = previouslyOpen && kind === activeModal;
    const focusKey = sameKind ? document.activeElement?.dataset.focusKey : "";
    const scrollPosition = sameKind ? modal.scrollTop : 0;
    if (!previouslyOpen) returnFocus = document.activeElement;
    activeModal = kind;
    modal.dataset.kind = kind;
    modalContent.innerHTML = '<button class="icon-button modal-close" type="button" data-action="close" aria-label="Закрыть">' +
      icon("close") + "</button>" + contents;
    if (!previouslyOpen) modal.showModal();
    const target = focusKey
      ? modal.querySelector('[data-focus-key="' + CSS.escape(focusKey) + '"]:not(:disabled)')
      : !sameKind && modal.querySelector("#modal-title");
    if (target) target.focus({ preventScroll: true });
    modal.scrollTop = scrollPosition;
  }

  function fillTastePicks() {
    const searchField = modal.querySelector("#taste-search");
    const sample = quickPicks.map(findTitle);
    const candidates = searchField.value.trim() ? model.search(allTitles(), searchField.value) : sample;
    const container = modal.querySelector("#taste-picks");
    container.innerHTML = candidates.length ? candidates.slice(0, 9).map((title) => {
      const current = entry(title.id).rating === maxRating;
      const selected = current || draftStars.has(title.id);
      return '<button class="taste-pick" type="button" data-seed="' + title.id + '" aria-pressed="' + selected + '"' +
        (current ? ' disabled title="Уже оценено на ' + maxRating + '"' : "") + ">" + icon(selected ? "check" : "plus") +
        '<span>' + escapeHtml(title.title) + '<small>' + [title.year, pronounceTitle(title)].filter(Boolean).join(" · ") +
        "</small></span></button>";
    }).join("") : '<p class="field-help">Ничего не нашлось. Попробуйте другое название.</p>';
    modal.querySelector("#taste-count").textContent = draftStars.size ? "Выбрано " + draftStars.size : "";
  }

  function openTaste() {
    draftGenres = new Set(library.genres);
    draftStars = new Set();
    openModal("taste", '<div class="modal-body"><div class="dialog-symbol">' + icon("tune") + '</div>' +
      '<h2 id="modal-title" tabindex="-1">Ваш вкус</h2><p class="modal-lead">Выберите любимые жанры и несколько знакомых названий, которые вам понравились.</p>' +
      '<fieldset class="taste-genres"><legend>Любимые жанры</legend><div class="taste-chips">' +
      Object.entries(genres).map(([key, label]) =>
        '<button class="chip" type="button" data-taste-genre="' + key + '" aria-pressed="' + draftGenres.has(key) + '">' + label + "</button>"
      ).join("") + '</div></fieldset><fieldset class="taste-titles"><legend>Что вам понравилось</legend>' +
      '<p class="field-help">У выбранных названий появится оценка ' + maxRating + " из " + maxRating + '. Прогресс сериалов сохранится.</p><label class="dialog-search">' + icon("search") +
      '<input id="taste-search" type="search" placeholder="Найти по названию" aria-label="Найти любимый фильм или сериал" autocomplete="off"></label>' +
      '<div id="taste-picks" class="taste-picks"></div></fieldset><div class="dialog-footer">' +
      '<span id="taste-count" class="field-help" role="status"></span>' +
      '<button class="button button-primary" type="button" data-action="save-taste">' + icon("check") + "Обновить подборку</button></div></div>");
    fillTastePicks();
  }

  function undoEpisode(position, label = "Снять последнюю отметку") {
    return '<button class="text-button" type="button" data-episode-position="' + position +
      '" data-focus-key="undo-episode">' + label + "</button>";
  }

  function episodeProgressContent(title, item) {
    const imdb = episodeId(title);
    const info = episodeData.forSeries(imdb);
    const header = '<div class="episode-heading"><h3>Серии</h3>';
    if (!info) {
      const count = item.progress ? '<span class="episode-count">Просмотрено ' + item.progress + '</span>' : "";
      if (episodeData.isLoading(imdb)) return header + count + '</div><p class="field-help">Сверяем список вышедших серий…</p>';
      return header + count + '</div><p class="field-help">Точное число вышедших серий пока неизвестно.</p>' +
        '<p class="field-help">' + (imdb ? "Расписание временно недоступно." : "Найдите постер по ссылке на IMDb, чтобы подключить расписание.") + '</p>' +
        '<div class="episode-actions"><button class="button button-outline" type="button" data-focus-key="next-episode" data-episode-position="' +
        (item.progress + 1) + '">' + icon("check") + "Отметить серию</button>" +
        (item.progress ? undoEpisode(item.progress - 1) : "") + "</div>";
    }

    const total = info.episodes.length;
    const dated = episodeData.nextRelease(info)?.timed;
    const date = '<p class="episode-date field-help">' +
      (episodeData.offline(imdb) ? 'Не удалось обновить расписание. ' : '') +
      'Данные на ' + episodeDates.format(new Date(info.checked + "T00:00:00")) +
      (dated ? " · Время указано для вашего часового пояса" : "") + "</p>";
    if (!total) return header + '</div><p class="field-help">Серии ещё не вышли.</p>' + schedule(title) + date;

    const watched = watchedEpisodes(title, item, total);
    const last = info.episodes[(watched ?? 0) - 1];
    const season = info.seasons.find(group => group.season === (detailSeason || last?.season)) ?? info.seasons[0];
    const next = watched === null ? null : info.episodes[watched];
    const selected = last?.season === season.season ? last.index : 0;
    const choices = season.entries.map(episode => '<option value="' + episode.index + '"' +
      (episode.index === selected ? " selected" : "") + '>Серия ' + episode.number + "</option>").join("");
    const seasons = info.seasons.map(group => '<option value="' + group.season + '"' +
      (group.season === season.season ? " selected" : "") + ">" + group.season + " · " +
      plural(group.entries.length, "серия", "серии", "серий") + "</option>").join("");
    const summary = item.status === "watched" && !item.progress ? "Прогресс не указан" :
      watched === null ? plural(total, "вышедшая серия", "вышедшие серии", "вышедших серий") : watched + " из " + total + " просмотрено";
    return header + '<span class="episode-count">' + summary + "</span></div>" +
      (watched === null ? '<p class="field-help">Старая отметка превышает число вышедших серий. Выберите последнюю просмотренную.</p>' :
        '<progress class="episode-meter" aria-label="Прогресс просмотра" value="' + watched + '" max="' + total + '"></progress>') +
      schedule(title) +
      '<div class="episode-picker"><div><label for="episode-season">Сезон</label><div class="select-wrap"><select id="episode-season" data-focus-key="episode-season">' +
      seasons + '</select></div></div><div><label for="episode-choice">Последняя просмотренная серия</label><div class="select-wrap"><select id="episode-choice" data-focus-key="episode-choice">' +
      '<option value="" disabled' + (!selected ? " selected" : "") + ">Выберите серию</option>" + choices + "</select></div></div></div>" +
      '<div class="episode-actions">' + (next ? '<button class="button button-outline" type="button" data-episode-position="' + next.index +
      '" data-focus-key="next-episode" aria-label="Отметить следующую серию · сезон ' + next.season + ', серия ' + next.number + '">' + icon("check") +
      'Отметить следующую <span class="episode-button-note">Сезон ' + next.season + ' · серия ' + next.number + "</span></button>" : "") +
      (watched === null ? undoEpisode(0, "Сбросить старую отметку") : watched ? undoEpisode(watched - 1) : "") + "</div>" + date;
  }

  function updateEpisodePanel(panel, title) {
    const focus = panel.contains(document.activeElement) ? document.activeElement.dataset.focusKey : "";
    panel.innerHTML = episodeProgressContent(title, entry(title.id));
    if (focus) panel.querySelector('[data-focus-key="' + CSS.escape(focus) + '"]')?.focus({ preventScroll: true });
  }

  function refreshDetail(title) {
    const panel = modal.querySelector("#episode-progress");
    if (!panel) return;
    const imdb = episodeId(title);
    const request = episodeData.refresh(imdb);
    if (request || entry(title.id).pendingCompletion) Promise.resolve(request).then(() => {
      if (episodeId(title) !== imdb) return;
      resolveCompletion(title, imdb);
      const card = main.querySelector('[data-series="' + title.id + '"]');
      if (card) card.innerHTML = seriesNote(title);
      if (modal.open && panel.isConnected && detailId === title.id) updateEpisodePanel(panel, title);
    });
    if (request && (!episodeData.forSeries(imdb) || panel.querySelector("time"))) updateEpisodePanel(panel, title);
  }

  function openDetail(id) {
    const title = findTitle(id);
    if (!title) return;
    if (detailId !== id) detailSeason = 0;
    detailId = id;
    const item = entry(id);
    const options = Object.entries(statuses).map(([status, label]) =>
      '<button class="status-button" type="button" data-status="' + status + '" data-focus-key="' + status +
      '" aria-pressed="' + (item.status === status) + '">' + icon(statusIcons[status]) + label + "</button>"
    ).join("");
    const rating = ratingValues.map((value) =>
      '<button type="button" class="rating-choice" data-rate="' + value + '" data-focus-key="rate-' + value +
      '" aria-pressed="' + (value === item.rating) + '" aria-label="' + value + " из " + maxRating + '">' + value + "</button>"
    ).join("");
    const reason = model.recommendations([title], library)[0]?.reason;
    const imdb = identifierFor(title, item.posterId);
    const destination = title.kp ? "https://www.kinopoisk.ru/" + (title.type === "series" ? "series" : "film") + "/" + title.kp + "/" :
      imdb ? "https://www.imdb.com/title/" + imdb + "/" : "";
    const link = destination ? '<a class="detail-link" target="_blank" rel="noopener noreferrer" href="' + destination + '">' +
      (title.kp ? "Кинопоиск" : "IMDb") + " ↗</a>" : "";
    openModal("detail", '<header class="detail-heading">' +
      (imdb ? art(title, "detail-scene", "background") : "") + art(title, "detail-art") +
      '<div class="detail-info"><p class="detail-format">' + [pronounceTitle(title), title.country].filter(Boolean).join(" · ") +
      '</p><h2 id="modal-title" tabindex="-1">' + escapeHtml(title.title) + "</h2>" +
      (title.original && title.original !== title.title ? '<p class="original-title">' + escapeHtml(title.original) + "</p>" : "") +
      '<div class="facts">' + facts(title, true) + '</div></div></header>' +
      '<div class="modal-body detail-body">' +
      '<div class="tag-list">' + title.genres.map((current) => '<span class="genre-tag">' + genres[current] + "</span>").join("") + link + "</div>" +
      '<p class="credits"></p><details class="plot" hidden><summary>Описание от Cinemeta</summary><p></p></details>' +
      (title.summary ? '<p class="detail-summary">' + escapeHtml(title.summary) + "</p>" : "") +
      (reason ? '<p class="detail-reason">' + icon("spark") + escapeHtml(reason) + "</p>" : "") +
      '<section class="modal-section"><div class="status-heading"><h3>Статус просмотра</h3><button class="text-button fav" data-action="favorite" data-focus-key="favorite" aria-pressed="' +
      item.favorite + '">' + icon("heart") + (item.favorite ? "В избранном" : "В избранное") + '</button></div><div class="status-choices" role="group" aria-label="Статус просмотра">' +
      options + "</div></section>" +
      (title.type === "series" ? '<section class="modal-section" id="episode-progress" aria-label="Прогресс по сериям">' + episodeProgressContent(title, item) + "</section>" : "") +
      (title.type === "series" && item.status === "watching" ? '<div class="show-alerts"><span>' + icon("bell") + 'Уведомления</span>' + alertSelect(title) + '</div>' : "") +
      '<section class="modal-section"><div class="rating-heading"><h3>Ваша оценка</h3>' +
      (item.rating ? '<span class="rating-value">' + item.rating + ' <span>/ ' + maxRating + '</span></span>' : "") +
      '</div><div class="rating-options" role="group" aria-label="Оценка от 1 до ' + maxRating + '">' + rating + "</div>" +
      (title.type === "series" && item.rating && !item.progress && !item.status ?
        '<p class="field-help calendar-help">Оценка сохранена. Если вы посмотрели все вышедшие серии, выберите «Просмотрено».</p>' : "") +
      (item.rating ? '<div class="rating-reset"><button class="text-button" type="button" data-rate="0">Снять оценку</button></div>' : "") +
      "</section>" +
      '<details class="personal-note"' + (item.note ? ' open' : '') + '><summary>Моя заметка</summary><textarea maxlength="1000" id="personal-note" aria-label="Моя заметка" placeholder="Что запомнилось или почему стоит посмотреть">' +
      escapeHtml(item.note) + '</textarea><p class="field-help">Сохраняется автоматически в этом браузере.</p></details>' +
      (title.custom && !title.imdb ? customPosterForm(title, item) : "") +
      '<div class="detail-footer">' +
      (item.status ? '<button class="text-button" type="button" data-status="">Убрать из коллекции</button>' : "") +
      (title.custom ? "" : '<button class="text-button" type="button" data-action="hide">' +
        icon("hide") + (item.hidden ? "Вернуть в подборку" : "Скрыть из подборки") + "</button>") + "</div></div>");
    const credits = modal.querySelector(".credits");
    if (!title.summary && title.imdb) catalogAPI.credits(title).then(info => {
      if (!credits.isConnected || !info) return;
      credits.textContent = info.names;
      if (info.plot) {
        const plot = modal.querySelector(".plot");
        plot.hidden = false;
        plot.querySelector("p").textContent = info.plot;
        if (!/[а-яё]/i.test(info.plot)) plot.querySelector("summary").textContent = "Описание на английском";
      }
      modal.querySelector(".facts").innerHTML = facts({
        ...title, score: title.score || info.score, minutes: title.minutes || info.minutes
      }, true);
    }).catch(() => {});
    refreshDetail(title);
  }

  function customPosterForm(title, item) {
    const query = item.posterId ? "https://www.imdb.com/title/" + item.posterId + "/" : title.original || title.title;
    return '<section class="modal-section"><h3>Постер</h3><form id="poster-form">' +
      '<label class="field-help" for="poster-query">Оригинальное название или ссылка на IMDb</label>' +
      '<div class="poster-form-row"><input id="poster-query" autocomplete="off" type="text" maxlength="180" required value="' +
      escapeHtml(query) + '"><button class="button button-outline" data-focus-key="find-poster" type="submit">' +
      icon("search") + 'Найти постер</button></div><p class="field-help poster-feedback" role="status"></p></form></section>';
  }

  async function savePoster(form) {
    const title = findTitle(detailId);
    if (!title?.custom) return;
    const input = form.querySelector("#poster-query");
    const submit = form.querySelector('button[type="submit"]');
    const feedback = form.querySelector(".poster-feedback");
    const query = input.value.trim();
    if (!query) {
      feedback.textContent = "Введите оригинальное название или ссылку на IMDb.";
      return;
    }
    submit.disabled = true;
    input.readOnly = true;
    feedback.textContent = "Ищем постер…";
    try {
      const posterId = await findPoster(title, query);
      if (!form.isConnected) return;
      if (!posterId) {
        feedback.textContent = "Точного совпадения нет. Проверьте название или укажите ссылку на IMDb.";
        return;
      }
      model.update(library, title.id, { posterId });
      persist("Постер обновлён");
      render();
      openDetail(title.id);
    } catch {
      feedback.textContent = "Поиск постеров временно недоступен. Попробуйте ещё раз.";
    } finally {
      submit.disabled = false;
      input.readOnly = false;
    }
  }

  function openCustom() {
    const type = format === "series" ? "series" : "movie";
    openModal("custom", '<div class="modal-body"><div class="dialog-symbol">' + icon("film") +
      '</div><h2 id="modal-title" tabindex="-1">Добавить название</h2><p class="modal-lead">Новый фильм или сериал появится в вашей коллекции.</p>' +
      '<form id="custom-form" class="custom-form"><label>Название<input name="title" maxlength="120" required></label>' +
      '<div class="form-pair"><label>Формат<div class="select-wrap"><select name="type"><option value="movie">Фильм</option>' +
      '<option value="series"' + (type === "series" ? " selected" : "") + '>Сериал</option></select></div></label>' +
      '<label>Год<input name="year" type="number" min="1870" max="2100" placeholder="Например, 2024"></label></div>' +
      '<div class="form-pair"><label>Жанр<div class="select-wrap"><select name="genre"><option value="">Не выбран</option>' +
      Object.entries(genres).map(([key, name]) => '<option value="' + key + '">' + name + "</option>").join("") +
      '</select></div></label><label>Статус<div class="select-wrap"><select name="status">' +
      Object.entries(statuses).map(([key, name]) => '<option value="' + key + '"' + (key === view ? " selected" : "") + ">" + name + "</option>").join("") +
      '</select></div></label></div><p class="field-error" id="custom-error" role="status"></p>' +
      '<div class="dialog-footer"><button class="button button-primary" type="submit">' + icon("plus") + "Добавить в коллекцию</button></div></form></div>");
    modal.querySelector('[name="title"]').focus();
  }

  function openSettings() {
    const hidden = titles.filter((title) => entry(title.id).hidden);
    openModal("settings", '<div class="modal-body"><div class="dialog-symbol">' + icon("lock") +
      '</div><h2 id="modal-title" tabindex="-1">Мои данные</h2><p class="modal-lead">Коллекция и оценки хранятся в этом браузере. Резервную копию можно перенести на другое устройство.</p>' +
      '<div class="settings-buttons"><button class="button button-outline" type="button" data-action="export">' + icon("download") +
      'Скачать JSON</button><button class="button button-outline" type="button" data-action="import">' + icon("upload") +
      'Загрузить JSON</button><button class="button button-outline" data-action="stats">' + icon("star") + 'Статистика</button></div>' + (hidden.length ? '<section class="modal-section"><h3>Скрытые из подборки</h3>' +
      '<ul class="hidden-list">' + hidden.map((title) => '<li><span>' + escapeHtml(title.title) +
        '</span><button type="button" class="text-button" data-restore="' + title.id + '" aria-label="Вернуть · ' + escapeHtml(title.title) +
        '">Вернуть</button></li>').join("") + "</ul></section>" : "") +
      '<p class="settings-source">Названия и идентификаторы <a href="https://www.wikidata.org/" target="_blank" rel="noopener noreferrer">Wikidata</a> · ' +
      'Постеры <a href="https://www.kinopoisk.ru/" target="_blank" rel="noopener noreferrer">Кинопоиск</a> · ' +
      'Поиск, метаданные и изображения <a href="https://stremio.github.io/stremio-addon-guide/step3" target="_blank" rel="noopener noreferrer">MetaHub / Cinemeta</a> · ' +
      'Серии и расписание <a href="https://www.tvmaze.com/api" target="_blank" rel="noopener noreferrer">TVmaze</a></p></div>');
  }

  function alertSelect(title) {
    const options = { all: "Все выпуски", seasons: "Только сезоны", off: "Выключены" };
    return '<div class="select-wrap"><select data-alerts="' + title.id + '" data-focus-key="alerts-' + title.id +
      '" aria-label="Уведомления · ' + escapeHtml(title.title) + '">' + Object.entries(options).map(([key, text]) =>
        '<option value="' + key + '"' + (entry(title.id).alerts === key ? " selected" : "") + '>' + text + '</option>').join("") + '</select></div>';
  }

  function openAlerts() {
    const permission = releases.permission();
    const enabled = permission === "granted" && releases.read().desktop;
    const supported = permission === "granted" || permission === "default";
    const text = permission === "unavailable" ? "Этот браузер не поддерживает системные уведомления. Оповещения останутся в разделе «Премьеры»." :
      permission === "denied" ? "Уведомления заблокированы. Разрешите их для этого сайта в настройках браузера." :
      "Пока вкладка открыта, браузер может показывать уведомления на устройстве. После перерыва новые выпуски появятся при следующем открытии.";
    const rows = watching().map(title => '<li><span>' + escapeHtml(title.title) +
      (episodeId(title) ? '' : '<small>Привяжите постер через IMDb</small>') + '</span>' + alertSelect(title) + '</li>').join("");
    openModal("alerts", '<div class="modal-body"><div class="dialog-symbol">' + icon("bell") +
      '</div><h2 id="modal-title" tabindex="-1">Уведомления</h2><p class="modal-lead">Колокольчик собирает новые выпуски из «Смотрю». Без спойлеров и повторов.</p>' +
      '<section class="modal-section"><h3>На этом устройстве</h3><p class="field-help">' + text + '</p>' +
      (supported ? '<div class="row-actions desktop-alerts"><button class="button ' + (enabled ? "button-outline" : "button-primary") +
      '" data-action="desktop" data-focus-key="desktop">' + (enabled ? "Выключить в браузере" : "Включить в браузере") + '</button>' +
      (enabled ? '<button class="button button-outline" data-action="test-alert">Проверить</button>' : '') + '</div>' : "") +
      '<p class="field-help" id="alert-result" role="status"></p></section><section class="modal-section"><h3>Мои сериалы</h3>' +
      (rows ? '<ul class="alert-list">' + rows + '</ul>' : '<p class="field-help">Сначала добавьте сериал в «Смотрю».</p>') +
      '</section><div class="dialog-footer"><button class="button button-outline" data-action="close">Готово</button></div></div>');
  }

  function openStats() {
    const libraryTitles = allTitles();
    const watched = libraryTitles.filter(t => entry(t.id).status === "watched");
    const ratings = libraryTitles.map(t => entry(t.id).rating).filter(Boolean);
    const episodes = libraryTitles.reduce((n, title) => {
      if (title.type !== "series" || !entry(title.id).status) return n;
      const info = episodeData.forSeries(episodeId(title));
      return n + (info ? watchedEpisodes(title, entry(title.id), info.episodes.length) ?? 0 : 0);
    }, 0);
    const values = [
      ["Фильмы просмотрены", watched.filter(t => t.type === "movie").length],
      ["Сериалы просмотрены", watched.filter(t => t.type === "series").length],
      ["Серии отмечены", episodes],
      ["Средняя оценка", ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " / 10" : "—"]
    ];
    const top = Object.entries(genres).map(([key, label]) => [label, watched.filter(t => t.genres.includes(key)).length])
      .filter(([, count]) => count).sort((a, b) => b[1] - a[1]).slice(0, 3);
    openModal("stats", '<div class="modal-body"><h2 id="modal-title" tabindex="-1">Статистика</h2><div class="stat-grid">' +
      values.map(([label, count]) => '<div><strong>' + count + '</strong>' + label + '</div>').join("") + '</div>' +
      (top.length ? '<section class="modal-section"><h3>Чаще всего смотрите</h3>' +
        top.map(([label, count]) => '<p class="stat-genre"><span>' + label + '</span><b>' + count + '</b></p>').join("") + '</section>' : "") +
      '<p class="field-help calendar-help">В счётчик серий входят отметки с подтверждённой нумерацией.</p></div>');
  }

  function changeStatus(title, status) {
    const info = episodeData.forSeries(episodeId(title));
    if (!model.setStatus(library, title, status, info)) {
      announce("Серии ещё не вышли");
      return;
    }
    if (detailId === title.id) detailSeason = 0;
    if (undo?.id === title.id) undo = null;
    persist(status ? "Статус обновлён · " + statuses[status] : "Убрано из коллекции");
    render();
  }

  function resolveCompletion(title, imdb) {
    if (episodeId(title) !== imdb || episodeData.offline(imdb)) return;
    const item = model.resolveCompletion(library, title, episodeData.forSeries(imdb));
    if (!item) return;
    persist();
    if (detailId === title.id) detailSeason = 0;
    if (item.status !== "watched") {
      render();
      if (modal.open && detailId === title.id) openDetail(title.id);
    }
  }

  function changeProgress(title, value, quick = false) {
    if (!title || title.type !== "series") return;
    const info = episodeData.forSeries(episodeId(title));
    const prior = entry(title.id);
    const item = model.setProgress(library, title, value, info);
    if (!item) return;
    undo = quick ? { name: title.title, id: title.id, progress: prior.progress, status: prior.status, value, after: item.status } : null;
    detailSeason = info?.episodes[value - 1]?.season ?? 0;
    releases.markRead(title.id, value);
    persist("Прогресс сохранён");
    render();
    if (!quick) openDetail(title.id);
  }

  function download(payload, name) {
    const url = URL.createObjectURL(payload);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function exportData() {
    download(new Blob([JSON.stringify(library, null, 2)], { type: "application/json" }), "kinocompass-backup.json");
  }

  function focusAfterRender(selector, fallback = ".page-heading h1") {
    const target = main.querySelector(selector) || main.querySelector(fallback);
    if (target?.matches("h1, h2")) target.tabIndex = -1;
    target?.focus({ preventScroll: true });
  }

  const actions = {
    stats: openStats,
    alerts: openAlerts,
    "check-now": () => { checkReleases(true); refreshPremieres(); },
    desktop: async button => {
      button.disabled = true;
      const output = modal.querySelector("#alert-result");
      const waiting = releases.permission() === "default";
      if (waiting) output.textContent = "Ждём разрешения браузера. Выберите «Разрешить», если появился запрос.";
      const fallback = setTimeout(() => {
        if (!button.isConnected) return;
        output.textContent = "Браузер не ответил. Проверьте разрешения сайта или повторите попытку. Новые выпуски по-прежнему видны в «Премьерах».";
        button.disabled = false;
      }, 12000);
      try {
        const wanted = !(releases.read().desktop && releases.permission() === "granted");
        const enabled = await releases.desktop(wanted);
        if (!button.isConnected) return;
        openAlerts();
        modal.querySelector("#alert-result").textContent = enabled ? "Уведомления браузера включены." :
          wanted ? "Разрешение не получено." : "Уведомления браузера выключены.";
      } catch {
        button.disabled = false;
        if (button.isConnected) output.textContent = "Не удалось изменить настройку. Проверьте разрешения браузера.";
      } finally {
        clearTimeout(fallback);
      }
    },
    "test-alert": async () => {
      const output = modal.querySelector("#alert-result");
      try {
        await releases.notify("Кинокомпас", "Так выглядит уведомление о выходе серии.", "test");
        output.textContent = "Тестовое уведомление отправлено.";
      } catch { output.textContent = "Не удалось показать уведомление на этом устройстве."; }
    },
    read: button => {
      releases.markRead(button.dataset.id, Infinity, Number(button.dataset.at));
      refreshPremieres();
    },
    calendar: button => {
      const { id, at } = button.dataset;
      const events = upcoming().filter(e => !id || (e.id === id && e.at === Number(at)));
      if (!events.length) return announce("Список дат изменился. Обновите расписание.");
      download(new Blob([releases.calendar(events)], { type: "text/calendar;charset=utf-8" }), "kinocompass.ics");
    },
    quick: button => {
      const title = findTitle(button.dataset.id);
      const index = Number(button.dataset.index);
      if (title && index === entry(title.id).progress + 1) changeProgress(title, index, true);
    },
    "undo-quick": () => {
      if (!undo || entry(undo.id).progress !== undo.value || entry(undo.id).status !== undo.after) {
        undo = null;
        refreshPremieres();
        return announce("Прогресс уже изменился");
      }
      model.update(library, undo.id, { status: undo.status, progress: undo.progress });
      undo = null;
      persist("Отметка отменена");
      render();
    },
    favorite: () => {
      const favorite = !entry(detailId).favorite;
      model.update(library, detailId, { favorite });
      persist(favorite ? "Добавлено в избранное" : "Убрано из избранного");
      render();
      openDetail(detailId);
    },
    random: () => {
      const pool = allTitles().filter(t => inCollection(t) && matches(t));
      const choices = pool.length > 1 ? pool.filter(t => t.id !== lastPick) : pool;
      if (!choices.length) return;
      lastPick = choices[Math.floor(Math.random() * choices.length)].id;
      openDetail(lastPick);
    },
    taste: openTaste,
    detail: (button) => openDetail(button.dataset.id),
    custom: openCustom,
    settings: openSettings,
    close: () => modal.close(),
    export: exportData,
    import: () => importFile.click(),
    bookmark: (button) => {
      const id = button.dataset.id;
      const title = findTitle(id);
      const item = entry(id);
      if (item.status && item.status !== "watchlist") {
        openDetail(id);
        return;
      }
      changeStatus(title, item.status ? "" : "watchlist");
      focusAfterRender('.card-save[data-id="' + id + '"]', ".hero-actions .button");
    },
    hide: () => {
      const hidden = !entry(detailId).hidden;
      model.update(library, detailId, { hidden });
      persist(hidden ? "Скрыто из подборки" : "Возвращено в подборку");
      render();
      openDetail(detailId);
    },
    "save-taste": () => {
      library.genres = [...draftGenres];
      library.tasteUpdated = Date.now();
      for (const id of draftStars) {
        model.rate(library, findTitle(id), maxRating);
      }
      persist("Подборка обновлена");
      modal.close();
      navigate("discover", { focus: true });
    },
    "clear-search": () => navigate("catalog", { focus: true }),
    lookup,
    filters: button => {
      filtersOpen = !filtersOpen;
      button.setAttribute("aria-expanded", filtersOpen);
      button.parentElement.dataset.open = filtersOpen;
    },
    "reset-filters": () => {
      filters = { ...defaultFilters };
      genre = format = "all";
      limit = pageSize;
      render();
      focusAfterRender('[data-filter="genre"]');
    },
    feature: button => {
      const { direction, slide: index } = button.dataset;
      slide = direction ? (slide + Number(direction) + features.length) % features.length : Number(index);
      main.querySelector(".hero").outerHTML = hero();
      focusAfterRender(direction ? '.hero [data-direction="' + direction + '"]' : '.hero [data-slide="' + slide + '"]');
    },
    scroll: button => {
      const rail = button.closest(".shelf").querySelector(".rail");
      const direction = Number(button.dataset.direction);
      const end = rail.scrollWidth - rail.clientWidth;
      const next = direction > 0 && rail.scrollLeft >= end - 2 ? 0 : direction < 0 && rail.scrollLeft <= 2 ?
        end : rail.scrollLeft + direction * rail.clientWidth;
      rail.scrollTo({ left: next, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    },
    more: () => {
      const first = limit + 1;
      limit += pageSize;
      render();
      focusAfterRender(".card:nth-child(" + first + ") .title-button");
    }
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-view]");
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      navigate(link.dataset.view, { focus: true });
      return;
    }

    const button = event.target.closest("button");
    if (!button) return;
    const action = actions[button.dataset.action];
    if (typeof action === "function") {
      action(button);
      return;
    }

    const data = button.dataset;
    if (data.format || data.genre) {
      if (data.format) format = data.format;
      if (data.genre) genre = data.genre;
      limit = pageSize;
      render();
      focusAfterRender(data.format ? '[data-format="' + format + '"]' : '[data-genre="' + genre + '"]');
    } else if (data.tasteGenre || data.seed) {
      const choices = data.tasteGenre ? draftGenres : draftStars;
      const id = data.tasteGenre || data.seed;
      if (choices.has(id)) choices.delete(id);
      else choices.add(id);
      if (data.seed) {
        fillTastePicks();
        modal.querySelector('[data-seed="' + id + '"]')?.focus({ preventScroll: true });
      } else {
        button.setAttribute("aria-pressed", choices.has(id));
      }
    } else if (data.status !== undefined) {
      changeStatus(findTitle(detailId), data.status);
      openDetail(detailId);
    } else if (data.rate !== undefined) {
      const rating = Number(data.rate);
      model.rate(library, findTitle(detailId), rating);
      persist(rating ? "Сохранена оценка " + rating + " из " + maxRating : "Оценка снята");
      render();
      openDetail(detailId);
      if (!rating) modal.querySelector('[data-rate="1"]').focus({ preventScroll: true });
    } else if (data.episodePosition !== undefined) {
      changeProgress(findTitle(detailId), Number(data.episodePosition));
    } else if (data.restore) {
      model.update(library, data.restore, { hidden: false });
      persist("Возвращено в подборку");
      render();
      openSettings();
    }
  });

  searchInput.addEventListener("input", () => {
    cancelLookup();
    limit = pageSize;
    query = searchInput.value.slice(0, 120);
    window.scrollTo(0, 0);
    clearTimeout(searchTimer);
    if (view !== "catalog") navigate("catalog", { keepQuery: true });
    else searchTimer = setTimeout(render, 110);
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "taste-search") fillTastePicks();
    if (event.target.id === "personal-note" && detailId) {
      model.update(library, detailId, { note: event.target.value.slice(0, 1000) });
      persist();
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "sort") {
      sort = event.target.value;
      render();
      focusAfterRender("#sort");
    }
    if (event.target.dataset.alerts) {
      const id = event.target.dataset.alerts;
      model.update(library, id, { alerts: event.target.value });
      persist("Настройки уведомлений сохранены");
      render();
      if (!modal.open) focusAfterRender('[data-alerts="' + id + '"]');
    }
    const key = event.target.dataset.filter;
    if (key) {
      if (key === "genre") genre = event.target.value;
      else filters[key] = event.target.value;
      limit = pageSize;
      render();
      focusAfterRender('[data-filter="' + key + '"]');
    }
    if (event.target.id === "episode-season") {
      detailSeason = Number(event.target.value);
      updateEpisodePanel(document.querySelector("#episode-progress"), findTitle(detailId));
    }
    if (event.target.id === "episode-choice" && event.target.value) {
      changeProgress(findTitle(detailId), Number(event.target.value));
    }
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "poster-form") {
      event.preventDefault();
      void savePoster(event.target);
      return;
    }
    if (event.target.id === "search-form") {
      event.preventDefault();
      navigate("catalog", { keepQuery: true, focus: true });
    }
    if (event.target.id !== "custom-form") return;
    event.preventDefault();
    const fields = new FormData(event.target);
    const key = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
    const title = model.cleanCustom({
      id: "custom-" + key,
      title: fields.get("title"),
      type: fields.get("type"),
      year: Number(fields.get("year")),
      genres: [fields.get("genre")]
    });
    if (!title) {
      modal.querySelector("#custom-error").textContent = "Введите название.";
      return;
    }
    const status = fields.get("status");
    if (library.custom.length >= 2000) {
      modal.querySelector("#custom-error").textContent = "В коллекции достигнут лимит собственных названий.";
      return;
    }
    const existing = allTitles().find((item) => item.type === title.type &&
      (!item.year || !title.year || item.year === title.year) && (
        model.normalize(item.title) === model.normalize(title.title) ||
        model.normalize(item.original) === model.normalize(title.title) ||
        model.normalize(item.aliases) === model.normalize(title.title)
      ));
    if (existing) {
      if (!entry(existing.id).status) changeStatus(existing, status);
      else announce("Это название уже в вашей коллекции");
      openDetail(existing.id);
      return;
    }
    library.custom.push(title);
    changeStatus(title, status);
    modal.close();
    navigate(status, { focus: true });
  });

  importFile.addEventListener("change", async () => {
    const [file] = importFile.files;
    importFile.value = "";
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error("Слишком большой файл.");
      const imported = model.validate(JSON.parse(await file.text()));
      const merged = model.merge(library, imported, true);
      if (merged.custom.length > 2000) throw new Error("Слишком много названий.");
      library = merged;
      persist("Резервная копия загружена");
      render();
      if (activeModal === "settings") openSettings();
    } catch {
      announce("Не удалось загрузить копию. Выберите JSON, скачанный в Кинокомпасе.");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (modal.open || event.target.closest("input, textarea, select, [contenteditable]")) return;
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      searchInput.focus();
    }
  });

  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener("close", () => {
    activeModal = "";
    detailId = "";
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    else if (!main.contains(document.activeElement) && document.activeElement === document.body) main.focus({ preventScroll: true });
    returnFocus = null;
  });

  window.addEventListener("hashchange", () => {
    const next = getRoute();
    if (next && next !== view) navigate(next, { focus: true });
  });

  window.addEventListener("storage", (event) => {
    if (event.key === releases.key) { refreshPremieres(); return; }
    if (event.key !== model.storageKey || !event.newValue) return;
    try {
      const progress = entry(detailId).progress;
      library = model.merge(library, model.validate(JSON.parse(event.newValue)));
      if (progress !== entry(detailId).progress) detailSeason = 0;
      render();
      if (activeModal === "detail") openDetail(detailId);
      if (activeModal === "settings") openSettings();
    } catch {
      announce("Не удалось обновить список из другой вкладки.");
    }
  });

  function loadedPhoto(event) {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains("cover-photo")) return;
    if (event.type === "load" && img.naturalWidth >= 100) {
      img.classList.add("is-loaded");
    } else if (img.dataset.fallback) {
      img.src = img.dataset.fallback;
      delete img.dataset.fallback;
    } else img.remove();
  }
  document.addEventListener("load", loadedPhoto, true);
  document.addEventListener("error", loadedPhoto, true);

  function refreshSchedules() {
    checkReleases();
    if (document.hidden) return;
    if (modal.open && activeModal === "detail") {
      const title = findTitle(detailId);
      if (title) refreshDetail(title);
    }
    visibleSeries.forEach(refreshCard);
  }

  document.addEventListener("visibilitychange", refreshSchedules);
  window.addEventListener("online", refreshSchedules);
  setInterval(refreshSchedules, 60_000);
  render();
})();
