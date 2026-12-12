# Кинокомпас

Личный список фильмов и сериалов на русском языке. В стартовом каталоге 99 названий. Можно добавить свои.

## Запуск

Откройте `index.html` в браузере или раздайте каталог любым статическим HTTP-сервером. У приложения нет зависимостей времени выполнения, платных API и серверной базы данных.

Для публикации на [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) в публичном репозитории выберите **Settings → Pages → Deploy from a branch → main / (root)**.

## Подборка и коллекция

- В «Настроить вкус» можно выбрать жанры и оценить знакомые названия. Подборка повышает позиции похожих работ после высоких оценок и понижает их после низких. Для близких совпадений карточка показывает исходную оценённую работу или любимый жанр.
- Карточки поддерживают статусы «Хочу посмотреть», «Смотрю» и «Просмотрено», оценки от 1 до 10 и прогресс просмотра. Для сериалов можно выбрать сезон и последнюю просмотренную серию или отметить следующую одним нажатием. Оценки с прежней шкалы пересчитываются при открытии коллекции или загрузке старой резервной копии. Названия из коллекции и скрытые рекомендации исключаются из подборки.
- Поиск работает по русским, оригинальным названиям и годам. Для названий вне каталога есть ручное добавление.
- У всех названий в каталоге есть существующие постеры. Для добавленных вручную фильмов и сериалов постер можно найти в карточке по оригинальному названию или ссылке на IMDb.
- Данные остаются в текущем браузере. В «Мои данные» можно скачать резервную копию JSON и загрузить её в другом браузере. При импорте сохраняются уникальные записи обеих копий и более свежие версии совпадающих записей.

## Файлы

- `index.html` и `style.css` содержат интерфейс.
- `app.js` связывает интерфейс с локальной коллекцией.
- `catalog.js` содержит стартовые названия и оригинальные краткие описания. Сведения о ключевых названиях сверены со страницами [Apple TV](https://www.apple.com/tv-pr/news/2022/02/apple-tv-presents-lineup-of-new-series-from-the-worlds-greatest-storytellers-set-to-debut-globally-in-2022/), [FX](https://www.fxnetworks.com/shows/the-bear) и [Netflix](https://www.netflix.com/title/80100172).
- `covers.js` связывает названия с постерами, ищет постеры для пользовательских названий и выбирает резервную иллюстрацию.
- `model.js` обрабатывает поиск, подборку и резервные копии.
- `episodes.js` обновляет список нумерованных вышедших серий при открытии карточки. `episode-snapshot.js` содержит резервный список для 41 сериала по состоянию на 11 декабря 2026 года. Даты и нумерация берутся из [TVmaze](https://www.tvmaze.com/api#licensing), данные резервного списка доступны по [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Иллюстрации и шрифт

Постеры загружаются из [MetaHub](https://stremio.github.io/stremio-addon-guide/step3). Сопоставление названий и поиск постеров используют [Cinemeta](https://stremio.github.io/stremio-addon-guide/sdk-guide/step3).

`assets/severance.jpg`, `assets/covers.jpg`, `assets/covers-2.jpg` и шесть файлов `assets/cover-sheet-*.jpg` используются как резервные иллюстрации. Они созданы встроенным ImageGen для Кинокомпаса. Manrope предоставлен по SIL Open Font License. Текст лицензии находится в `assets/MANROPE-OFL.txt`.

<details>
<summary>Промпты для иллюстраций</summary>

- `assets/severance.jpg` — Use case: stylized-concept. A single extremely polished photographic wide cinematic banner (wide landscape, ideally 2.8:1) for a Russian film-discovery web app, an original editorial take on the premise of an eerie memory-splitting office sci-fi story. Frame an anonymous office worker holding a slim case, in a graphite suit seen from behind in the RIGHT third, walking into a vast retro-futuristic corporate corridor. Extremely precise 1970s modernist architecture, polished graphite black floors whose reflected fluorescent lights make magnificent converging perspective lines, cool mint-green fluorescent drop ceiling with alternating strips, muted petrol teal and dusty turquoise at right, hard cinematic lighting, foreboding silence, believable feature-film photography. Scale the small restrained figure to about 45% of height with some space above and below, around x=73%. Leftmost 44% should be genuinely dark near-black blue-green and compositionally empty so white HTML text can overlay it. The art should have an expressive glow, purposeful stillness and deep shadows with rich teal at right. No text, no marks, no brand imagery, no stylized borders, no likeness of existing actors, no recreation of any existing movie shot. The illustration fills the full canvas.
- `assets/covers.jpg` — Use case: stylized-concept. A single square sprite atlas of six original, unrelated editorial cinematic poster thumbnails, strictly arranged in a perfectly equal 3 columns by 2 rows contact sheet with absolutely no gaps, grid lines, gutters, frames or margins (each image exactly one third canvas width and one half canvas height, visual boundaries on those divisions). Artwork, no typography or logos anywhere. Top left: vast apricot orange desert of asymmetric rippled dunes, towers of blowing dust and an anonymous distant traveler in a black cloak, evocative epic space opera. Top middle: moody pitch-black damp German pine forest, mist with a single anonymous backlit figure in a mustard yellow raincoat by a rocky hollow. Top right: the dark velvet spotlight of a cramped urban professional kitchen with smoke catching pale ice-blue light, a young anonymous chef in whites seen in profile with a tired posture, warm steel reflections. Bottom left: enormous flat dark oval extraterrestrial form suspended in soft fog above a green blue valley with an anonymous tiny person looking up, quiet gray-blue awe. Bottom middle: black and cream chessboard, a dark closeup of a chess knight in front and red-haired anonymous woman ruminating in a rich dark carmine and gold mid-century room. Bottom right: a delightful meticulously arranged Old Europe pink and cream hotel rising on a snowy blue-violet alpine ridge, symmetrical with tiny lit amber window lights. Fresh art governed by photography, tactile subtle film grain, contrast, striking visual diversity across panels, rich shadows and instantly legible subjects at tiny thumbnail size. Entirely original compositions with generic subjects. Strict equal 3x2 nonoverlapping panels. Absolutely no text anywhere.
- `assets/covers-2.jpg` — Use case: stylized-concept. A single square sprite atlas of six original unrelated editorial movie-poster subjects, perfectly equal 3 columns by 2 rows with absolutely no gutters or margins (each panel precisely one third width, one half height). No letters, text, marks, logos, collage overlaps or framing. Top left: small lone space explorer with large dark ringed planet above a blazing white-blue horizon and vast deep blue cosmos. Top middle: a pastoral rural cottage glowing warmly at sunset, tall grass and fireflies, gentle whimsical hand-painted aesthetic. Top right: lonely detective silhouette in a rust orange futuristic neon rain-soaked metropolis, highly atmospheric with flickering amber neon reflections, unnamed and original. Bottom left: two anonymous figures standing together near a late-night pastel Seoul streetfront, richly warm reflected orange streetlamps, poignant quiet contemporary romance. Bottom middle: a vividly dramatic deep blue ocean scene with a period ship caught mid-swell under stormy clouds, aged wood and flapping canvas. Bottom right: an anonymous detective carrying a hand lantern in a dim decaying mansion, striking amber beam, burgundy geometry, elegant cozy mystery. Carefully composed readable subjects at tiny thumbnail size, tactile film grain and feature-film lighting, palette distinct across each frame. Strict equally sized seamless 3x2 grid, no captions.

</details>

<details>
<summary>Промпты для наборов обложек</summary>

Каждый промпт составлен из общего начала, строк соответствующего набора и общего завершения. Изображения созданы встроенным ImageGen.

### Общее начало

```text
Use case: stylized-concept. Produce ONE high-resolution PORTRAIT 2:3 cinematic poster sprite sheet, a rigid contact sheet with exactly four columns and four rows of total 16 unrelated original photographic or painterly poster backgrounds. The cell cuts sit at exactly 25%, 50%, and 75% of each axis. Each cell is another 2:3 portrait image. Fill the image to the exact edges, without any padding, margins, gridlines, separators, framing, caption bars or gutters. Keep each image distinct and within its own rectangle. No blending, framing, cut-off tiles, labels, letters, digits, logos or words on any tile, even in the depicted street. Place one clear expressive subject in the center of each rectangle, lit to read at thumbnail scale, with tactile film grain, a deliberate cinematic palette, believable style and original generic anonymous people. Do not recreate any movie still or original poster. The row-by-row specification is binding.
```

### `assets/cover-sheet-1.jpg`

```text
Row 1, left to right: (1) modern Korean hillside house from the bottom of its dark concrete stair beside a rain-soaked garden, amber interiors against moss green | (2) startling fractured mirrors and sparkling washing machines in a laundromat, anonymous woman surrounded by different colorful silhouettes | (3) silhouette of an intense jazz drummer framed by an upright cymbal in a tiny dark crimson rehearsal room, hard amber spotlight | (4) pensive solitary writer in burnt-red coat at a window, hazy peach city high-rises and small illuminated earpiece.
Row 2, left to right: (1) a floating plain black top hat doubled by a mirror on an abandoned stage, muted mahogany and theatrical violet haze | (2) long desert road, tiny improvised vehicles trailing huge arcs of dust, late-sun red and cobalt epic wasteland | (3) two tiny anonymous figures on separate ridgelines with a comet tracing blue and coral over a town, inspired contemporary painted animation | (4) surreal pastel Victorian staircase and a distant woman in a turquoise puffed-sleeve outfit, fisheye whimsy and otherworldly skies.
Row 3, left to right: (1) a sun-bleached holiday pool, two anonymous figures standing at opposite ends, cool cyan shadows and nostalgic golden tile | (2) two anonymous women in 18th-century dark wool and deep red fabric on a windswept Breton coast, golden ember light and cold slate sea | (3) an empty armchair seen through two incompatible open doors to a green-gray apartment, traces of afternoon amber sun | (4) small luxury yacht tilting off the horizon under violent violet clouds, exquisitely pressed white linen and a glass in the foreground.
Row 4, left to right: (1) lonely silhouette by a distant greenhouse against blood-orange sunset over Korean fields, patient still photography | (2) shadows of two investigators in a huge green harvested field flanking a concrete drainage ditch, streaks of monsoon rain | (3) an unoccupied 1970s newsroom desk with notes turned face down, old typewriter, green banker lamp and red pinboard lines | (4) high aerial view of a winding group of dark vehicles amid a dusty border-city street plan, ochre haze and slate shadow.
```

### `assets/cover-sheet-2.jpg`

```text
Row 1, left to right: (1) a small camcorder near the windshield of an old parked car overlooking a Los Angeles freeway of luminous midnight traffic, purple and icy blue | (2) a faceless translucent humanoid shape seen through tall amber glass doors in a geometric modernist mountain laboratory | (3) a single anonymous astronaut sitting outside a little industrial lunar station beneath a towering crater ridge, silver graphite and rust-orange glow | (4) two suspiciously identical suburban homes facing each other beneath a sharp lime-green comet, softly glowing dark-red windows.
Row 2, left to right: (1) folded city streets forming a right angle over an anonymous often-tiny pedestrian, cinematic slate and silver daylight | (2) silent distant sci-fi figures in industrial suits against a mirrored perspective of repeated foggy coast, stormy pale mint and steel | (3) enormous dark geometric spacecraft hovering above warm terracotta sand, an anonymous heir walking toward it in pale daylight | (4) an anonymous astronaut and little glowing greenhouse beneath the huge curve of a red Martian hillside, rich umber and amber.
Row 3, left to right: (1) two pool floats in a pink-blue wedding resort swimming pool with waving palms and sunrise, playful coral vintage palette | (2) a warm red umbrella held by distant lovers beside a London street at dusk, reflections form a subtle visual echo of the street | (3) two people in a soft midnight violet Vienna tram seen from outside, warm amber light glints off the rails and empty wet street | (4) Paris cafe window, ruby curtains, little photo prints turned face-down and a small tin treasure box, vintage emerald and red tones.
Row 4, left to right: (1) a tiny old yellow minibus heading down a sun-baked American desert road and distant pastel mountains, warm photographic grain | (2) charming open pop-up book of London townhouses sitting in a cosy shop window beside a parcel, soft teal and cinnamon | (3) clay-like original foxy woodland animals near a golden fruit orchard, mostly silhouette with large moon and autumn copper tones | (4) tiny curious gray rat on a dark Paris kitchen windowsill near fragrant herbs, copper pans and blue city rooftops.
```

### `assets/cover-sheet-3.jpg`

```text
Row 1, left to right: (1) tiny original costumed acrobat falling upward through layered geometric city balconies and neon purple and blue comic ink, no recognizable costume or emblem | (2) an original drawn silhouette of a girl at the edge of a verdant Irish forest with a white-silver wolf nearby, textured storybook gold and green | (3) a wild observatory-shaped cottage tottering on independent curved bronze legs in a grassy mountain pass, pastel story-book style | (4) tiny witch courier silhouette passing above a dreamy Mediterranean port at dusk with red roof tiles, sunflower sky and painted waves.
Row 2, left to right: (1) an austere black-and-white lighthouse on high fractured cliffs in breaking storm waves and heavy coastal fog | (2) solitary empty wood chair on a lawn facing formal upstate manor hedges, front-lit with unnerving golden twilight | (3) candle-lit shadow amid dark curtains and silhouettes of two bedroom windows in a secluded Victorian manor, muted slate blue | (4) isolated polar research outpost in pitch-black whiteout, eerie blue ice and a single amber lit door, no creature.
Row 3, left to right: (1) distant battered aircraft fuselage with tiny silhouetted people against immense Andes peaks, brilliant sunlit icy whites and cold blue | (2) Tokyo commuter standing under a leafy tree with sunlit green shadows, an anonymous figure at ease in the warm city | (3) cold Alpine chalet centered in a snowfield and one small trace of dark footprints, asymmetrical winter composition and soft charcoal sky | (4) lonely companions in softly lit boarding-school windows under falling snow, warm sepia interiors and rich pine green exterior.
Row 4, left to right: (1) two distant woman-shaped reflections splitting across enormous mirror panels, abstract sterile beauty clinic in acid chartreuse and magenta | (2) curious black cat on the bow of a little wooden sailboat threading a bright flooded forest, cinematic painted golden-green haze | (3) tiny climber in rust jacket scaling a massive vertical sunlit granite face, dizzying scale and ultramarine skies | (4) warm record shop on a dim city evening with a lone guitar reflected in glass, old unlettered records, copper and midnight blue.
```

### `assets/cover-sheet-4.jpg`

```text
Row 1, left to right: (1) an isolated diver light hovering in the deep blue of a submerged limestone cave, strong amber highlights and silent huge stalactites | (2) dark industrial plant and tall chimney from an empty wet street seen beyond a small hazmat silhouette, quiet ochre-blue dusk | (3) small 21st-century London cafe illuminated through rain-specked glass, anonymous woman looking up from an espresso, saturated amber and muted navy | (4) anonymous weary figure in long coat waiting beneath damp London brick arches near the train tracks, deep petrol and red accents.
Row 2, left to right: (1) bright meticulously tidy pastel village green, whimsical houses among sculpted trees, perfectly sunny lemon and mint | (2) unoccupied austere interview room seen through green observation glass, an old unlabelled tape recorder isolated on the foreground table | (3) many tiny anonymous commuters crossing an industrial spaceport bridge with monumental rusted columns and white lights, cold dusty daylight | (4) enormous underground circular concrete staircase spiraling into central darkness, little amber door lights and petrol shadows.
Row 3, left to right: (1) a high-contrast dark human silhouette fractured by cold black glass, electric indigo and a single neon magenta reflection | (2) tiny traveling theater camp and orchestra under a cream tent along an overgrown highway, radiant late-orange sun and long shadows | (3) a Japanese feudal castle with cedar forests behind rising mist and a small sail ship and flag, painterly red sunrise | (4) an anonymous masked woman in an indigo kimono in stylized white snowfall with an unmarked scabbard, graceful calligraphic motion.
Row 4, left to right: (1) two unnamed sisters silhouetted on a narrow bridge high above a neon jade Victorian undercity, original quasi-painted copper and turquoise shapes | (2) two tiny bundled children carrying a single lantern through tangled gold and russet woods, extraordinary vintage fairy-tale autumn | (3) anonymous fantastical tiny woodland figures at the base of a luminous cracked lavender geode in an ancient gorge, lush deep greens | (4) an empty wooden pew angled by a foggy lake in a huge evening landscape, pale warm white fabric caught in the wind.
```

### `assets/cover-sheet-5.jpg`

```text
Row 1, left to right: (1) a narrow road spiralling off toward a foggy Southern bayou, lone silhouette beside headlights and distant gas flares, olive noir | (2) solitary anonymous detective on a dark blue rowhouse street in winter Pennsylvania, tiny warm porch lights, cinematic early morning | (3) dramatic red brick Manhattan courtyard with a softly illuminated apartment window holding three anonymous silhouettes and microphone shapes, playful teal | (4) huge chalk cliffs beside a lonely windswept British beach, calm eerie slate water and golden rim light.
Row 2, left to right: (1) a tiny anonymous suited lawyer in a tan desert parking lot, tall washed-out sun, bright yellow-turquoise color blocking and intriguing shadows | (2) an unbranded battered white old camper parked on a huge New Mexico desert plateau in copper twilight, green-blue shadows | (3) Manhattan corporate tower boardroom of white marble and dark suits seen only from behind, blue-gray skyline reflected in windows | (4) an empty microphone with rich rose-gold spotlights on a vast dark Vegas theater stage, sparkling fabrics at the edge and magenta glow.
Row 3, left to right: (1) two small people quietly chatting on a dark green football training pitch under glowing old stadium lights, cinematic cerulean twilight | (2) warmly lit Philadelphia school hallway and a teacher silhouette beside a doorway, colorful unlettered paper shapes and amber windows | (3) two unbranded cars stopped at opposite sides of a sunburnt intersection, careful arrangement of hot red asphalt shadows and purple sky | (4) four friends in plaid skirts crossing wet Northern Irish rowhouse steps, soft lavender and warm yellow nineties film snapshot, anonymous faces.
Row 4, left to right: (1) majestic whale gliding above a pale blue seabed with kelp and light rays, real natural texture in luminous teal water | (2) unbranded basketball suspended in a dusty gym spotlight, vintage empty Chicago arena and timeless amber-purple grain | (3) Gothic mansion in quiet green fog seen through thorny ivy, dim sepia-gold windows and an ambiguous shadow | (4) tiny illuminated wooden church on a weather-beaten isolated island under purple dusk, red horizon and blue ocean.
```

### `assets/cover-sheet-6.jpg`

```text
Row 1, left to right: (1) three mysterious silhouettes sitting very formally in a cluttered Staten Island Gothic parlor, darkly comic candlelit burgundy and violet | (2) two small figures walking apart in lush windy Irish hills with a stone fence, melancholy lichen-green and honey light | (3) two anonymous figures walking side by side under warm leafy trees in a British neighborhood, soft hand-painted peach and mint blooms | (4) three small figures on a mining-station observation deck with copper spacecraft and a blue ringed planet beyond huge windows.
Row 2, left to right: (1) abandoned white airplane fuselage partly hidden in exuberant tropical forest by an unpopulated inlet, dramatic teal mist | (2) anonymous gray-haired retiree with a pocket notebook, seen from behind in an inviting vintage mint-and-amber lobby | (3) a decorative cinema backdrop: dark red velvet auditorium seating, a diagonal golden projector beam and grand burgundy curtains | (4) a decorative science-fiction backdrop: violet silhouette of an orbiting observatory against an electric indigo ringed world.
Row 3, left to right: (1) a decorative mystery backdrop: a magnifying glass and plain closed envelope on a desk facing a rain-coated window, copper and brown | (2) a decorative drama backdrop: an empty soft-focus urban apartment stairwell with a single rust lamp and beautiful terracotta tones | (3) a decorative comedy backdrop: playful retro turquoise and citrus diner interior with deep amber light and colorful curved vinyl seating | (4) an illustrated backdrop: a luminous terracotta hot-air balloon over a whimsically geometric hillside city, subtle cobalt and peach.
Row 4, left to right: (1) a decorative fantasy backdrop: mysterious ancient towers protruding from drifting midnight blue clouds and jade lights | (2) a decorative romance backdrop: warm sunset over tiny string lights on a seaside promenade, dusty rose and amber reflections | (3) a decorative adventure backdrop: radiant alpine dusk with layers of basalt mountains and pine across a crisp cyan lake | (4) a decorative horror backdrop: heavy black teal forest under low fog with single distant ruby glow, textured cinematic night.
```

### Общее завершение

```text
All 16 tiles must be present in their exact positions.
```

</details>
