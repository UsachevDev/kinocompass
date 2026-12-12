(() => {
  "use strict";

  const { titles, genres } = globalThis.KinoCatalog;
  const { artworkFor, identifierFor, imageFor, findPoster } = globalThis.KinoCovers;
  const episodeData = globalThis.KinoEpisodes;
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
    watched: "Просмотрено"
  };
  const formats = { all: "Всё", movie: "Фильмы", series: "Сериалы" };
  const statusIcons = { watchlist: "bookmark", watching: "play", watched: "seen" };
  const featuredGenres = ["scifi", "thriller", "drama", "comedy", "mystery", "animation"];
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
  let showAll = false;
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
    return titles.find((title) => title.id === id) || library.custom.find((title) => title.id === id);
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
    request?.then(update);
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
    const src = imageFor(title, entry(title.id).posterId, kind);
    const heroArt = classes.startsWith("hero-scene");
    const loading = heroArt || classes === "detail-art" ? "eager" : "lazy";
    const picture = src ? '<img class="cover-photo" alt="" decoding="async" referrerpolicy="no-referrer" loading="' + loading +
      '"' + (heroArt ? ' fetchpriority="high"' : "") + ' src="' + src + '">' : "";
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
      query = "";
      searchInput.value = "";
    }
    if (next !== view || !keepQuery) {
      genre = "all";
      format = "all";
      showAll = false;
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

  function genreFilters() {
    const otherGenres = Object.entries(genres).filter(([key]) => !featuredGenres.includes(key));
    const selected = otherGenres.some(([key]) => key === genre) ? genre : "";
    const chips = [["all", "Все жанры"], ...featuredGenres.map((key) => [key, genres[key]])];
    return '<div class="genre-filters" role="group" aria-label="Жанры">' +
      chips.map(([key, label]) => '<button type="button" class="chip" data-genre="' + key +
        '" aria-pressed="' + (key === genre) + '">' + label + "</button>").join("") +
      '<div class="select-wrap extra-genres"><select id="genre-select" aria-label="Другие жанры">' +
      '<option value=""' + (!selected ? " selected" : "") + '>Ещё жанры</option>' +
      otherGenres.map(([key, label]) => '<option value="' + key + '"' + (selected === key ? " selected" : "") + ">" + label + "</option>").join("") +
      "</select></div></div>";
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
    const note = reason ? '<div class="card-note">' + escapeHtml(reason) + '</div>' :
      title.type === "series" ? '<div data-series="' + title.id + '"' + (tracked ? " data-tracked" : "") + '>' +
      seriesNote(title) + '</div>' : "";
    return '<article class="card"><div class="card-image"><button class="poster-button" type="button" data-action="detail" data-id="' +
      title.id + '" aria-label="Подробнее · ' + escapeHtml(title.title) + '" tabindex="-1">' + art(title) + "</button>" + bookmark(title) + "</div>" +
      '<h3 id="name-' + title.id + '"><button class="title-button" type="button" data-action="detail" data-id="' + title.id + '">' +
      escapeHtml(title.title) + '</button></h3><div class="card-meta"><span>' + metadata(title) +
      "</span>" + (item.rating ? '<span class="card-rating" aria-label="Оценка ' + item.rating + ' из ' + maxRating + '">' +
        icon("star") + item.rating + "/" + maxRating + "</span>" : "") +
      '</div>' + note + "</article>";
  }

  function grid(items) {
    return '<div class="card-grid">' + items.map(({ title, reason }) => card(title, reason)).join("") + "</div>";
  }

  function hero({ title, reason }) {
    const isWide = title.art === "severance";
    const sceneType = isWide ? "hero-scene hero-scene-wide" : "hero-scene hero-scene-poster";
    const detailsLabel = title.type === "series" ? "О сериале" : "О фильме";
    return '<section class="hero" aria-label="Выбор на вечер">' + art(title, sceneType, isWide ? "background" : "poster") +
      '<div class="hero-shade"></div><div class="hero-content"><div class="hero-kicker">' + icon("spark") +
      '<span>Выбор на вечер</span></div><h2>' + escapeHtml(title.title) +
      '</h2><p class="hero-meta">' + metadata(title) + '</p><p class="hero-description">' +
      escapeHtml(title.summary) + "</p>" + (reason ? '<p class="hero-reason">' + escapeHtml(reason) + "</p>" : "") +
      '<div class="hero-actions"><button class="button button-primary" type="button" data-action="bookmark" data-id="' + title.id + '">' +
      icon("plus") + 'В список</button><button class="button button-glass" type="button" data-action="detail" data-id="' +
      title.id + '">' + detailsLabel + "</button></div></div></section>";
  }

  function empty(iconName, title, description, controls = "") {
    return '<div class="empty">' + icon(iconName, "empty-icon") + "<h2>" + title + "</h2><p>" +
      description + '</p><div class="empty-actions">' + controls + "</div></div>";
  }

  function matches(title) {
    return (format === "all" || title.type === format) && (genre === "all" || title.genres.includes(genre));
  }

  function discover() {
    const available = titles.filter(matches);
    const ranked = model.recommendations(available, library);
    const defaultGenre = genre === "all";
    const heroPick = defaultGenre ? ranked[0] : null;
    const picks = heroPick ? ranked.slice(1) : ranked;
    const signals = library.genres.length || Object.values(library.entries).some((item) => model.ratingWeight(item.rating));
    const description = signals
      ? "Подборка по вашим жанрам и оценкам."
      : "Подборка станет точнее, когда вы отметите любимые фильмы и сериалы.";
    const browse = '<a class="quiet-link" href="#catalog" data-view="catalog">Весь каталог</a>';
    let results = empty("compass", "Подборка закончилась", "Выберите другой жанр или загляните в каталог.", browse);
    if (picks.length) {
      results = grid(showAll ? picks : picks.slice(0, 12));
      if (!showAll && picks.length > 12) {
        results += '<div class="more"><button class="button button-outline" type="button" data-action="more">Показать ещё</button></div>';
      }
    }
    return heading(pages.discover, description, formatSwitch()) + (heroPick ? hero(heroPick) : "") +
      '<section class="shelf" aria-labelledby="shelf-title"><div class="section-heading"><h2 id="shelf-title">Может понравиться</h2>' +
      browse + "</div>" + genreFilters() + (heroPick && !picks.length ? "" : results) + "</section>";
  }

  function catalog() {
    const found = model.search(allTitles().filter(matches).sort((a, b) => b.priority - a.priority || a.title.localeCompare(b.title, "ru")), query);
    const description = query.trim()
      ? "Поиск по названию, оригинальному названию или году."
      : "Найдите знакомый фильм, оцените его или добавьте в коллекцию.";
    return heading(pages.catalog, description, addButton()) +
      '<section class="shelf catalog-shelf" aria-label="Результаты каталога"><div class="catalog-controls">' + genreFilters() + formatSwitch() +
      '</div><p class="result-count" aria-live="polite">' + plural(found.length, "название", "названия", "названий") + "</p>" +
      (found.length ? grid(found.map((title) => ({ title }))) : empty("search", "Ничего не нашлось",
        "Попробуйте другое название, сбросьте фильтры или добавьте фильм вручную.",
        '<button class="button button-outline" type="button" data-action="clear-search">Сбросить поиск</button>' + addButton())) + "</section>";
  }

  function collection() {
    const saved = allTitles().filter((title) => entry(title.id).status === view);
    saved.sort((a, b) => entry(b.id).updated - entry(a.id).updated);
    const filtered = saved.filter(matches);
    const descriptions = {
      watchlist: "Ваши фильмы и сериалы на будущее.",
      watching: "Здесь видны ваш прогресс и даты ближайших премьер.",
      watched: "Оценки отсюда помогают уточнить подборку."
    };
    return heading(pages[view], descriptions[view], addButton()) +
      (saved.length ? '<section class="shelf catalog-shelf" aria-label="Фильмы и сериалы"><div class="catalog-controls">' +
        formatSwitch() + '</div><p class="result-count">' + plural(filtered.length, "название", "названия", "названий") + "</p>" +
        (filtered.length ? grid(filtered.map((title) => ({ title }))) : empty("film", "Пока пусто", "В этом формате у вас ещё нет записей.")) + "</section>"
      : empty(statusIcons[view], "Здесь пока пусто",
        view === "watchlist" ? "Нажмите «В список» в подборке или добавьте своё название." : "Откройте карточку фильма или сериала и выберите нужный статус.",
        '<a class="button button-primary" href="#discover" data-view="discover">' + icon("compass") + "Открыть подборку</a>"));
  }

  function render() {
    document.title = view === "discover" ? "Кинокомпас" : pages[view] + " · Кинокомпас";
    document.querySelectorAll(".nav-link").forEach((link) => {
      if (link.dataset.view === view) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const counts = Object.values(library.entries).reduce((totals, item) => {
      if (item.status) totals[item.status] = (totals[item.status] || 0) + 1;
      return totals;
    }, {});
    document.querySelectorAll("[data-count]").forEach((node) => { node.textContent = counts[node.dataset.count] || ""; });
    observer.disconnect();
    visibleSeries.clear();
    main.innerHTML = view === "discover" ? discover() : view === "catalog" ? catalog() : collection();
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
      '<p class="field-help">У выбранных названий появится оценка ' + maxRating + " из " + maxRating + '.</p><label class="dialog-search">' + icon("search") +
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
    const summary = watched === null ? plural(total, "вышедшая серия", "вышедшие серии", "вышедших серий") : watched + " из " + total + " просмотрено";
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
    request?.then(() => {
      if (episodeId(title) !== imdb) return;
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
    openModal("detail", '<header class="detail-heading">' + art(title, "detail-art") +
      '<div><p class="detail-format">' + [pronounceTitle(title), title.year].filter(Boolean).join(" · ") +
      '</p><h2 id="modal-title" tabindex="-1">' + escapeHtml(title.title) + "</h2>" +
      (title.original ? '<p class="original-title">' + escapeHtml(title.original) + "</p>" : "") + "</div></header>" +
      '<div class="modal-body detail-body">' +
      '<div class="tag-list">' + title.genres.map((current) => '<span class="genre-tag">' + genres[current] + "</span>").join("") + "</div>" +
      (title.summary ? '<p class="detail-summary">' + escapeHtml(title.summary) + "</p>" : "") +
      (reason ? '<p class="detail-reason">' + icon("spark") + escapeHtml(reason) + "</p>" : "") +
      '<section class="modal-section"><h3>Статус просмотра</h3><div class="status-choices" role="group" aria-label="Статус просмотра">' +
      options + "</div></section>" +
      (title.type === "series" ? '<section class="modal-section" id="episode-progress" aria-label="Прогресс по сериям">' + episodeProgressContent(title, item) + "</section>" : "") +
      '<section class="modal-section"><div class="rating-heading"><h3>Ваша оценка</h3>' +
      (item.rating ? '<span class="rating-value">' + item.rating + ' <span>/ ' + maxRating + '</span></span>' : "") +
      '</div><div class="rating-options" role="group" aria-label="Оценка от 1 до ' + maxRating + '">' + rating + "</div>" +
      (item.rating ? '<div class="rating-reset"><button class="text-button" type="button" data-rate="0">Снять оценку</button></div>' : "") +
      "</section>" +
      (title.custom ? customPosterForm(title, item) : "") +
      '<div class="detail-footer">' +
      (item.status ? '<button class="text-button" type="button" data-status="">Убрать из коллекции</button>' : "") +
      (title.custom ? "" : '<button class="text-button" type="button" data-action="hide">' +
        icon("hide") + (item.hidden ? "Вернуть в подборку" : "Скрыть из подборки") + "</button>") + "</div></div>");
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
      'Загрузить JSON</button></div>' + (hidden.length ? '<section class="modal-section"><h3>Скрытые из подборки</h3>' +
      '<ul class="hidden-list">' + hidden.map((title) => '<li><span>' + escapeHtml(title.title) +
        '</span><button type="button" class="text-button" data-restore="' + title.id + '" aria-label="Вернуть · ' + escapeHtml(title.title) +
        '">Вернуть</button></li>').join("") + "</ul></section>" : "") +
      '<p class="settings-source">Постеры <a href="https://stremio.github.io/stremio-addon-guide/step3" target="_blank" rel="noopener noreferrer">MetaHub / Cinemeta</a> · ' +
      'Серии и расписание <a href="https://www.tvmaze.com/api" target="_blank" rel="noopener noreferrer">TVmaze</a></p></div>');
  }

  function changeStatus(title, status) {
    const item = entry(title.id);
    const total = episodeData.forSeries(episodeId(title))?.episodes.length;
    const progress = status === "watched" && total ? total : item.progress;
    model.update(library, title.id, { status, progress });
    persist(status ? "Статус обновлён · " + statuses[status] : "Убрано из коллекции");
    render();
  }

  function changeProgress(title, value) {
    if (!title || title.type !== "series") return;
    const info = episodeData.forSeries(episodeId(title));
    const total = info?.episodes.length;
    if (!Number.isSafeInteger(value) || value < 0 || (total !== undefined && value > total) || value === entry(title.id).progress) return;
    const finished = value === total && info?.ended && !episodeData.nextRelease(info);
    const status = finished ? "watched" : "watching";
    detailSeason = info?.episodes[value - 1]?.season ?? 0;
    model.update(library, title.id, { progress: value, status });
    persist("Прогресс сохранён");
    render();
    openDetail(title.id);
  }

  function exportData() {
    const payload = new Blob([JSON.stringify(library, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(payload);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kinocompass-backup.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function focusAfterRender(selector, fallback = ".page-heading h1") {
    const target = main.querySelector(selector) || main.querySelector(fallback);
    if (target?.matches("h1, h2")) target.tabIndex = -1;
    target?.focus({ preventScroll: true });
  }

  const actions = {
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
      focusAfterRender('.card-save[data-id="' + id + '"]', "#shelf-title");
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
        model.update(library, id, { rating: maxRating, status: entry(id).status || "watched" });
      }
      persist("Подборка обновлена");
      modal.close();
      navigate("discover", { focus: true });
    },
    "clear-search": () => navigate("catalog", { focus: true }),
    more: () => {
      showAll = true;
      render();
      focusAfterRender(".card:nth-child(13) .title-button", "#shelf-title");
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
      showAll = false;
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
      model.update(library, detailId, { rating, status: entry(detailId).status || (rating ? "watched" : "") });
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
    query = searchInput.value.slice(0, 120);
    clearTimeout(searchTimer);
    if (view !== "catalog") navigate("catalog", { keepQuery: true });
    else searchTimer = setTimeout(render, 110);
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "taste-search") fillTastePicks();
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "genre-select") {
      genre = event.target.value || "all";
      showAll = false;
      render();
      document.querySelector("#genre-select")?.focus({ preventScroll: true });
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
    if (event.key !== model.storageKey || !event.newValue) return;
    try {
      library = model.merge(library, model.validate(JSON.parse(event.newValue)));
      render();
      if (activeModal === "detail") openDetail(detailId);
      if (activeModal === "settings") openSettings();
    } catch {
      announce("Не удалось обновить список из другой вкладки.");
    }
  });

  document.addEventListener("load", (event) => {
    if (event.target instanceof HTMLImageElement && event.target.classList.contains("cover-photo")) {
      event.target.classList.add("is-loaded");
    }
  }, true);

  function refreshSchedules() {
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
