# Кинокомпас

Личный список фильмов и сериалов на русском языке. В стартовом каталоге 99 названий. Можно добавить свои.

## Запуск

Откройте `index.html` в браузере или раздайте каталог любым статическим HTTP-сервером. У приложения нет зависимостей времени выполнения, платных API и серверной базы данных.

Для публикации на [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) в публичном репозитории выберите **Settings → Pages → Deploy from a branch → main / (root)**.

## Подборка и коллекция

- В «Настроить вкус» можно выбрать жанры и оценить знакомые названия. Подборка повышает позиции похожих работ после высоких оценок и понижает их после низких. Для близких совпадений карточка показывает исходную оценённую работу или любимый жанр.
- Карточки поддерживают статусы «Хочу посмотреть», «Смотрю» и «Просмотрено», оценки от 1 до 10 и счётчик просмотренных серий. Оценки с прежней шкалы пересчитываются при открытии коллекции или загрузке старой резервной копии. Названия из коллекции и скрытые рекомендации исключаются из подборки.
- Поиск работает по русским, оригинальным названиям и годам. Для названий вне каталога есть ручное добавление.
- Данные остаются в текущем браузере. В «Мои данные» можно скачать резервную копию JSON и загрузить её в другом браузере. При импорте сохраняются уникальные записи обеих копий и более свежие версии совпадающих записей.

## Файлы

- `index.html` и `style.css` содержат интерфейс.
- `app.js` связывает интерфейс с локальной коллекцией.
- `catalog.js` содержит стартовые названия и оригинальные краткие описания. Сведения о ключевых названиях сверены со страницами [Apple TV](https://www.apple.com/tv-pr/news/2022/02/apple-tv-presents-lineup-of-new-series-from-the-worlds-greatest-storytellers-set-to-debut-globally-in-2022/), [FX](https://www.fxnetworks.com/shows/the-bear) и [Netflix](https://www.netflix.com/title/80100172).
- `model.js` обрабатывает поиск, подборку и резервные копии.

## Иллюстрации и шрифт

`assets/severance.jpg`, `assets/covers.jpg` и `assets/covers-2.jpg` — оригинальные редакционные иллюстрации, созданные встроенным ImageGen для Кинокомпаса. Manrope предоставлен по SIL Open Font License. Текст лицензии находится в `assets/MANROPE-OFL.txt`.

<details>
<summary>Промпты для иллюстраций</summary>

- `assets/severance.jpg` — Use case: stylized-concept. A single extremely polished photographic wide cinematic banner (wide landscape, ideally 2.8:1) for a Russian film-discovery web app, an original editorial take on the premise of an eerie memory-splitting office sci-fi story. Frame an anonymous office worker holding a slim case, in a graphite suit seen from behind in the RIGHT third, walking into a vast retro-futuristic corporate corridor. Extremely precise 1970s modernist architecture, polished graphite black floors whose reflected fluorescent lights make magnificent converging perspective lines, cool mint-green fluorescent drop ceiling with alternating strips, muted petrol teal and dusty turquoise at right, hard cinematic lighting, foreboding silence, believable feature-film photography. Scale the small restrained figure to about 45% of height with some space above and below, around x=73%. Leftmost 44% should be genuinely dark near-black blue-green and compositionally empty so white HTML text can overlay it. The art should have an expressive glow, purposeful stillness and deep shadows with rich teal at right. No text, no marks, no brand imagery, no stylized borders, no likeness of existing actors, no recreation of any existing movie shot. The illustration fills the full canvas.
- `assets/covers.jpg` — Use case: stylized-concept. A single square sprite atlas of six original, unrelated editorial cinematic poster thumbnails, strictly arranged in a perfectly equal 3 columns by 2 rows contact sheet with absolutely no gaps, grid lines, gutters, frames or margins (each image exactly one third canvas width and one half canvas height, visual boundaries on those divisions). Artwork, no typography or logos anywhere. Top left: vast apricot orange desert of asymmetric rippled dunes, towers of blowing dust and an anonymous distant traveler in a black cloak, evocative epic space opera. Top middle: moody pitch-black damp German pine forest, mist with a single anonymous backlit figure in a mustard yellow raincoat by a rocky hollow. Top right: the dark velvet spotlight of a cramped urban professional kitchen with smoke catching pale ice-blue light, a young anonymous chef in whites seen in profile with a tired posture, warm steel reflections. Bottom left: enormous flat dark oval extraterrestrial form suspended in soft fog above a green blue valley with an anonymous tiny person looking up, quiet gray-blue awe. Bottom middle: black and cream chessboard, a dark closeup of a chess knight in front and red-haired anonymous woman ruminating in a rich dark carmine and gold mid-century room. Bottom right: a delightful meticulously arranged Old Europe pink and cream hotel rising on a snowy blue-violet alpine ridge, symmetrical with tiny lit amber window lights. Fresh art governed by photography, tactile subtle film grain, contrast, striking visual diversity across panels, rich shadows and instantly legible subjects at tiny thumbnail size. Entirely original compositions with generic subjects. Strict equal 3x2 nonoverlapping panels. Absolutely no text anywhere.
- `assets/covers-2.jpg` — Use case: stylized-concept. A single square sprite atlas of six original unrelated editorial movie-poster subjects, perfectly equal 3 columns by 2 rows with absolutely no gutters or margins (each panel precisely one third width, one half height). No letters, text, marks, logos, collage overlaps or framing. Top left: small lone space explorer with large dark ringed planet above a blazing white-blue horizon and vast deep blue cosmos. Top middle: a pastoral rural cottage glowing warmly at sunset, tall grass and fireflies, gentle whimsical hand-painted aesthetic. Top right: lonely detective silhouette in a rust orange futuristic neon rain-soaked metropolis, highly atmospheric with flickering amber neon reflections, unnamed and original. Bottom left: two anonymous figures standing together near a late-night pastel Seoul streetfront, richly warm reflected orange streetlamps, poignant quiet contemporary romance. Bottom middle: a vividly dramatic deep blue ocean scene with a period ship caught mid-swell under stormy clouds, aged wood and flapping canvas. Bottom right: an anonymous detective carrying a hand lantern in a dim decaying mansion, striking amber beam, burgundy geometry, elegant cozy mystery. Carefully composed readable subjects at tiny thumbnail size, tactile film grain and feature-film lighting, palette distinct across each frame. Strict equally sized seamless 3x2 grid, no captions.

</details>
