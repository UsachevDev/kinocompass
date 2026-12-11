(() => {
  "use strict";

  const genres = {
    scifi: "Фантастика",
    thriller: "Триллер",
    drama: "Драма",
    comedy: "Комедия",
    mystery: "Детектив",
    animation: "Анимация",
    fantasy: "Фэнтези",
    romance: "Романтика",
    adventure: "Приключения",
    crime: "Криминал",
    action: "Боевик",
    horror: "Хоррор",
    history: "История",
    documentary: "Документальное"
  };

  const tones = {
    enigmatic: "много загадок",
    cerebral: "идея для размышлений",
    atmospheric: "атмосферная история",
    warm: "тёплая история",
    tense: "напряжённый сюжет",
    epic: "большой масштаб",
    funny: "много юмора",
    moving: "эмоциональная история",
    quiet: "неспешный темп",
    dark: "мрачная атмосфера",
    elegant: "выразительный стиль",
    absurd: "абсурдный юмор",
    witty: "остроумные диалоги",
    strange: "необычный мир",
    gritty: "приземлённый тон"
  };

  // Each artwork key selects an original illustration. Entries without an illustration use a genre background.
  const movies = [
    ["dune-2", "Дюна: Часть вторая", "Dune: Part Two", 2024, "scifi adventure action", "epic atmospheric tense", "Пол Атрейдес находит союзников среди фрименов и выбирает, каким будет его место в судьбе Арракиса.", "dune"],
    ["arrival", "Прибытие", "Arrival", 2016, "scifi drama mystery", "cerebral quiet moving", "Лингвист Луиза Бэнкс пытается понять язык внеземных гостей, пока терпение правительств подходит к концу.", "arrival"],
    ["grand-budapest", "Отель «Гранд Будапешт»", "The Grand Budapest Hotel", 2014, "comedy adventure crime", "elegant witty absurd", "Легендарный консьерж и его юный помощник оказываются в центре охоты за картиной и огромным наследством.", "hotel"],
    ["interstellar", "Интерстеллар", "Interstellar", 2014, "scifi adventure drama", "epic cerebral moving", "Группа исследователей отправляется сквозь червоточину искать новый дом для людей. На Земле остаётся дочь одного из пилотов.", "space"],
    ["blade-runner-2049", "Бегущий по лезвию 2049", "Blade Runner 2049", 2017, "scifi thriller mystery", "atmospheric quiet cerebral dark", "Полицейский Кей раскрывает тайну, способную изменить порядок в мире людей и репликантов.", "neon"],
    ["past-lives", "Прошлые жизни", "Past Lives", 2023, "romance drama", "moving quiet warm", "Друзья детства встречаются спустя много лет и пытаются понять, кем могли бы стать друг для друга.", "past"],
    ["knives-out", "Достать ножи", "Knives Out", 2019, "mystery comedy crime", "witty enigmatic elegant", "Детектив Бенуа Блан распутывает дело о гибели автора детективов. Его родные охотно обвиняют друг друга.", "knives"],
    ["spirited-away", "Унесённые призраками", "Spirited Away", 2001, "animation fantasy adventure", "warm strange moving elegant", "Тихиро попадает в мир духов и устраивается работать в купальню, чтобы спасти родителей.", "cottage"],
    ["master-commander", "Хозяин морей: На краю Земли", "Master and Commander: The Far Side of the World", 2003, "adventure history drama", "epic gritty tense", "Капитан британского фрегата преследует французский корабль у берегов Южной Америки.", "ship"],
    ["parasite", "Паразиты", "Parasite", 2019, "thriller drama comedy", "tense dark witty", "Семья Кимов находит способ устроиться на работу к богатым Пакам, и тщательно спланированная афера начинает идти своим путём."],
    ["everything", "Всё везде и сразу", "Everything Everywhere All at Once", 2022, "scifi comedy action", "absurd strange moving", "Хозяйка прачечной учится пользоваться талантами своих версий из других вселенных и заново знакомится с собственной семьёй."],
    ["whiplash", "Одержимость", "Whiplash", 2014, "drama", "tense gritty moving", "Молодой барабанщик попадает в класс прославленного преподавателя с разрушительными методами."],
    ["her", "Она", "Her", 2013, "scifi romance drama", "quiet moving cerebral", "Одинокий автор писем влюбляется в голос новой операционной системы и меняет представление о близости."],
    ["prestige", "Престиж", "The Prestige", 2006, "mystery thriller scifi", "enigmatic cerebral dark", "Два фокусника в викторианском Лондоне готовы пожертвовать всем ради трюка, который затмит соперника."],
    ["mad-max", "Безумный Макс: Дорога ярости", "Mad Max: Fury Road", 2015, "action adventure scifi", "epic tense strange", "Фуриоса бросает вызов правителю пустоши, а Макс оказывается попутчиком в погоне через пустыню."],
    ["your-name", "Твоё имя", "Your Name", 2016, "animation romance fantasy", "moving warm enigmatic", "Токийский школьник и девушка из провинции обнаруживают, что временами меняются телами."],
    ["poor-things", "Бедные-несчастные", "Poor Things", 2023, "fantasy comedy drama", "strange absurd elegant", "Белла Бакстер отправляется в путешествие и знакомится с обществом, которое заранее придумало для неё правила."],
    ["past-sun", "Солнце моё", "Aftersun", 2022, "drama", "quiet moving warm", "Софи вспоминает отпуск с отцом и пытается разглядеть во фрагментах памяти то, что ускользало от неё в детстве."],
    ["portrait", "Портрет девушки в огне", "Portrait of a Lady on Fire", 2019, "romance drama history", "quiet moving elegant", "Художница приезжает на остров в Бретани, чтобы тайно написать портрет будущей невесты."],
    ["the-father", "Отец", "The Father", 2020, "drama", "moving enigmatic quiet", "Пожилой мужчина пытается удержать привычный порядок, пока его квартира, люди и воспоминания словно меняются местами."],
    ["triangle", "Треугольник печали", "Triangle of Sadness", 2022, "comedy drama", "absurd dark witty", "Роскошный круиз сталкивает модели, миллиардеров и обслуживающий персонал. Одна буря меняет их роли."],
    ["burning", "Пылающий", "Burning", 2018, "thriller mystery drama", "quiet dark enigmatic", "Молодой писатель узнаёт о странном увлечении нового знакомого, а затем теряет связь с давней подругой."],
    ["memories", "Воспоминания об убийстве", "Memories of Murder", 2003, "crime mystery thriller", "dark gritty enigmatic", "Провинциальные полицейские и детектив из Сеула спорят о методах, пока ведут одно и то же дело."],
    ["zodiac", "Зодиак", "Zodiac", 2007, "mystery crime thriller", "gritty cerebral dark", "Газетный карикатурист втягивается в многолетнее расследование из-за писем с шифрами."],
    ["sicario", "Убийца", "Sicario", 2015, "crime thriller action", "tense gritty dark", "Агент ФБР присоединяется к секретной операции на границе и постепенно выясняет, кто ставит ей задачи."],
    ["nightcrawler", "Стрингер", "Nightcrawler", 2014, "thriller crime drama", "dark gritty tense", "Начинающий оператор ночных происшествий обнаруживает, что самые жуткие кадры приносят лучшие гонорары."],
    ["ex-machina", "Из машины", "Ex Machina", 2014, "scifi thriller drama", "cerebral tense enigmatic", "Программист гостит у эксцентричного работодателя и проводит серию разговоров с андроидом Авой."],
    ["moon", "Луна 2112", "Moon", 2009, "scifi mystery drama", "quiet cerebral enigmatic", "Сотрудник лунной станции заканчивает одиночную вахту, когда авария заставляет его усомниться в своей биографии."],
    ["coherence", "Связь", "Coherence", 2013, "scifi mystery thriller", "enigmatic strange cerebral", "Комета проходит над пригородом, и ужин друзей превращается в головоломку из одинаковых на вид домов."],
    ["inception", "Начало", "Inception", 2010, "scifi action thriller", "cerebral epic enigmatic", "Специалист по проникновению в сны получает шанс вернуться домой, если сможет внедрить в чужое сознание идею."],
    ["edge-of-tomorrow", "Грань будущего", "Edge of Tomorrow", 2014, "scifi action adventure", "tense witty epic", "Офицер снова и снова проживает один бой и учится менять его исход вместе с опытной напарницей."],
    ["dune", "Дюна", "Dune", 2021, "scifi adventure drama", "epic atmospheric strange", "Дом Атрейдесов получает власть над пустынной планетой, а у наследника Пола появляются видения о её будущем."],
    ["the-martian", "Марсианин", "The Martian", 2015, "scifi adventure drama", "witty warm cerebral", "Астронавт остаётся на Марсе и превращает жилой модуль в огород, пока Земля готовит спасательную операцию."],
    ["palm-springs", "Зависнуть в Палм-Спрингс", "Palm Springs", 2020, "comedy romance scifi", "witty absurd warm", "Двое гостей свадьбы застревают в одном дне и начинают проверять, что в нём можно изменить."],
    ["about-time", "Бойфренд из будущего", "About Time", 2013, "romance comedy fantasy", "warm moving witty", "Тим узнаёт, что мужчины в его семье умеют возвращаться к прожитым дням, и пробует исправить неловкие знакомства."],
    ["before-sunrise", "Перед рассветом", "Before Sunrise", 1995, "romance drama", "quiet warm witty", "Два попутчика выходят из поезда в Вене и проводят ночь за прогулкой и разговором."],
    ["amelie", "Амели", "Amélie", 2001, "romance comedy", "warm elegant strange", "Парижская официантка незаметно устраивает маленькие чудеса для соседей и находит загадочный фотоальбом."],
    ["little-miss", "Маленькая мисс Счастье", "Little Miss Sunshine", 2006, "comedy drama", "warm funny moving", "Несговорчивая семья едет через несколько штатов, чтобы девочка Олив успела на детский конкурс."],
    ["paddington-2", "Приключения Паддингтона 2", "Paddington 2", 2017, "comedy adventure", "warm funny elegant", "Медвежонок откладывает деньги на подарок тёте, пока редкую книгу из магазина не похищает ловкий вор."],
    ["fantastic-fox", "Бесподобный мистер Фокс", "Fantastic Mr. Fox", 2009, "animation comedy adventure", "warm witty elegant", "Лис отказывается расстаться со старым ремеслом и навлекает на соседей гнев трёх фермеров."],
    ["ratatouille", "Рататуй", "Ratatouille", 2007, "animation comedy", "warm funny moving", "Крыс Реми с безупречным вкусом находит неожиданного помощника на кухне парижского ресторана."],
    ["spiderverse", "Человек-паук: Через вселенные", "Spider-Man: Into the Spider-Verse", 2018, "animation scifi action", "epic funny moving", "Майлз Моралес знакомится с героями из параллельных миров, когда сам ещё только привыкает к своим силам."],
    ["wolfwalkers", "Легенда о волках", "Wolfwalkers", 2020, "animation fantasy adventure", "warm moving elegant", "Дочь охотника отправляется в лес недалеко от ирландского города и знакомится с девочкой, умеющей становиться волком."],
    ["howl", "Ходячий замок", "Howl's Moving Castle", 2004, "animation fantasy romance", "strange warm elegant", "После проклятия Софи ищет помощи у чародея Хаула и его шагающего дома."],
    ["kiki", "Ведьмина служба доставки", "Kiki's Delivery Service", 1989, "animation fantasy adventure", "quiet warm moving", "Юная ведьма Кики переезжает в приморский город и открывает службу доставки на метле."],
    ["the-lighthouse", "Маяк", "The Lighthouse", 2019, "horror thriller drama", "dark strange atmospheric", "Два смотрителя на изолированном острове ждут смену, пока шторм и одиночество разрушают их договорённости."],
    ["get-out", "Прочь", "Get Out", 2017, "horror thriller mystery", "tense enigmatic witty", "Фотограф приезжает на выходные к семье своей девушки и замечает странности в поведении гостей и работников дома."],
    ["the-others", "Другие", "The Others", 2001, "horror mystery thriller", "atmospheric enigmatic dark", "Мать двоих детей поддерживает в доме строгие правила, когда после войны появляются новые слуги."],
    ["the-thing", "Нечто", "The Thing", 1982, "horror scifi mystery", "tense dark enigmatic", "Исследователи на антарктической станции сталкиваются с существом, которое умеет принимать облик любого из них."],
    ["society-snow", "Общество снега", "Society of the Snow", 2023, "drama adventure history", "tense moving gritty", "После авиакатастрофы в Андах пассажиры решают, как выжить в горной долине, которую спасатели не видят с воздуха."],
    ["perfect-days", "Идеальные дни", "Perfect Days", 2023, "drama", "quiet warm atmospheric", "Работа, кассеты, книги и фотографии деревьев задают ритм жизни токийца Хираямы, пока несколько встреч не сбивают этот ритм."],
    ["anatomy", "Анатомия падения", "Anatomy of a Fall", 2023, "drama mystery thriller", "enigmatic cerebral gritty", "После гибели мужа писательница оказывается в суде, а привычная жизнь её семьи становится предметом чужих интерпретаций."],
    ["the-holdovers", "Оставленные", "The Holdovers", 2023, "comedy drama", "warm moving witty", "В рождественские каникулы угрюмый учитель, повариха и студент остаются почти одни в школе-интернате."],
    ["substance", "Субстанция", "The Substance", 2024, "horror scifi drama", "strange dark tense", "Телезвезда пробует средство, которое создаёт её более молодую версию. Обе должны строго делить время между собой."],
    ["flow", "Поток", "Flow", 2024, "animation adventure fantasy", "quiet moving atmospheric", "После наводнения кот встречает на лодке других животных. Путешествие обходится без человеческой речи."],
    ["free-solo", "Фри-соло", "Free Solo", 2018, "documentary adventure", "tense gritty epic", "Съёмочная группа наблюдает за попыткой скалолаза Алекса Хоннольда подняться на Эль-Капитан без страховки."],
    ["searching-sugar", "В поисках Сахарного Человека", "Searching for Sugar Man", 2012, "documentary mystery", "warm moving enigmatic", "Южноафриканские поклонники музыканта Родригеса пытаются выяснить, куда он исчез после выхода двух альбомов."],
    ["the-rescue", "Спасение", "The Rescue", 2021, "documentary adventure", "tense moving gritty", "Дайверы и спасатели пытаются вывести детскую футбольную команду из затопленной пещеры в Таиланде."]
  ];

  const series = [
    ["severance", "Разделение", "Severance", 2022, "scifi thriller mystery", "enigmatic cerebral atmospheric strange", "Сотрудники тайного отдела делят память на рабочую и личную. Однажды Марк начинает сомневаться в правилах своей компании.", "severance"],
    ["dark", "Тьма", "Dark", 2017, "mystery scifi thriller", "enigmatic dark cerebral atmospheric", "Исчезновение ребёнка заставляет четыре семьи маленького немецкого города столкнуться с тайной, которая пережила несколько поколений.", "dark", 26],
    ["the-bear", "Медведь", "The Bear", 2022, "drama comedy", "gritty tense moving", "Молодой шеф возвращается в Чикаго, чтобы возглавить семейную закусочную с упрямой командой и растущими долгами.", "bear"],
    ["queens-gambit", "Ход королевы", "The Queen's Gambit", 2020, "drama history", "elegant tense moving", "Юная Бет Хармон выходит из сиротского приюта в большой шахматный мир и учится справляться с давлением за пределами турниров.", "chess", 7, "Ферзевый гамбит"],
    ["chernobyl", "Чернобыль", "Chernobyl", 2019, "drama history thriller", "gritty tense dark", "Учёные, ликвидаторы и чиновники ищут способ остановить последствия аварии на советской атомной станции.", "", 5],
    ["fleabag", "Дрянь", "Fleabag", 2016, "comedy drama", "witty absurd moving", "Лондонка шутит напрямую со зрителем, пока пытается удержать кафе, семью и собственную жизнь в порядке.", "", 12],
    ["slow-horses", "Медленные лошади", "Slow Horses", 2022, "thriller crime comedy", "witty gritty tense", "Сосланные на скучную работу британские агенты снова попадают в настоящее дело под руководством Джексона Лэмба."],
    ["the-good-place", "В лучшем мире", "The Good Place", 2016, "comedy fantasy", "warm funny cerebral", "Элеанор после смерти попадает в образцовый посёлок и подозревает, что её перепутали с другой женщиной.", "", 53],
    ["mindhunter", "Охотник за разумом", "Mindhunter", 2017, "crime mystery thriller", "cerebral gritty dark", "Двое агентов ФБР собирают интервью с заключёнными, чтобы лучше понимать мотивы преступников.", "", 19],
    ["andor", "Андор", "Andor", 2022, "scifi drama adventure", "gritty tense epic", "Вор Кассиан Андор оказывается среди людей, которые учатся организованно сопротивляться Империи.", "", 24],
    ["silo", "Укрытие", "Silo", 2023, "scifi mystery drama", "enigmatic atmospheric gritty", "В огромном подземном убежище инженер Джульетта берётся разобраться в гибели близкого человека и прошлом своего дома."],
    ["black-mirror", "Чёрное зеркало", "Black Mirror", 2011, "scifi thriller drama", "dark cerebral strange", "Отдельные истории о людях, чьи привычки и отношения неожиданно меняются из-за новых технологий."],
    ["station-eleven", "Станция одиннадцать", "Station Eleven", 2021, "scifi drama adventure", "moving quiet atmospheric", "Странствующая театральная труппа играет Шекспира для небольших общин, переживших пандемию.", "", 10],
    ["shogun", "Сёгун", "Shōgun", 2024, "history drama adventure", "epic tense elegant", "Английский моряк оказывается в Японии в момент, когда князь Торанага пытается выстоять в столкновении с соперниками."],
    ["blue-eye-samurai", "Голубоглазый самурай", "Blue Eye Samurai", 2023, "animation action drama", "epic gritty tense", "Мечница Мидзу путешествует по Японии эпохи Эдо под чужим именем и ищет людей, связанных с её прошлым."],
    ["arcane", "Аркейн", "Arcane", 2021, "animation fantasy action", "epic moving elegant", "Две сестры из подземного города оказываются по разные стороны конфликта за технологии и власть.", "", 18],
    ["over-garden", "По ту сторону изгороди", "Over the Garden Wall", 2014, "animation fantasy adventure", "atmospheric warm strange", "Два брата пытаются выбраться из осеннего леса, где каждая деревушка живёт по собственным правилам.", "", 10],
    ["dark-crystal", "Тёмный кристалл: Эпоха сопротивления", "The Dark Crystal: Age of Resistance", 2019, "fantasy adventure drama", "strange epic atmospheric", "Трое гелфлингов узнают, почему их мир теряет силы, и пытаются предупредить остальные кланы.", "", 10],
    ["the-leftovers", "Оставленные", "The Leftovers", 2014, "drama mystery fantasy", "moving cerebral atmospheric", "Прошло несколько лет с исчезновения части населения, а полиция, семьи и новые общины всё ещё ищут ответ.", "", 28],
    ["true-detective", "Настоящий детектив", "True Detective", 2014, "mystery crime thriller", "atmospheric dark gritty", "Каждый сезон посвящён отдельному делу. Первое приводит двух детективов к давнему преступлению в Луизиане."],
    ["mare", "Мейр из Исттауна", "Mare of Easttown", 2021, "crime mystery drama", "gritty moving enigmatic", "Детектив маленького города расследует убийство и вновь обращается к знакомым, которые знают всю её семью.", "", 7],
    ["only-murders", "Убийства в одном здании", "Only Murders in the Building", 2021, "mystery comedy crime", "witty warm enigmatic", "Трое соседей с общей любовью к криминальным подкастам записывают собственное расследование."],
    ["broadchurch", "Убийство на пляже", "Broadchurch", 2013, "mystery crime drama", "quiet gritty moving", "Гибель мальчика приводит двух детективов в приморский город, где все знают друг друга.", "", 24],
    ["better-call-saul", "Лучше звоните Солу", "Better Call Saul", 2015, "crime drama", "witty gritty cerebral", "Изобретательный адвокат Джимми Макгилл пытается удержаться на плаву, лавируя между правилами и старыми знакомыми.", "", 63],
    ["breaking-bad", "Во все тяжкие", "Breaking Bad", 2008, "crime thriller drama", "tense gritty dark", "Учитель химии после диагноза объединяется с бывшим учеником и втягивает семью в последствия своего решения.", "", 62],
    ["succession", "Наследники", "Succession", 2018, "drama comedy", "witty dark tense", "Взрослые дети медиамагната пытаются понять, кто получит власть в семье и компании.", "", 39],
    ["hacks", "Хитрости", "Hacks", 2021, "comedy drama", "witty funny moving", "Комедиантка из Лас-Вегаса берёт в соавторы молодую сценаристку, чьё чувство юмора часто выводит её из себя."],
    ["ted-lasso", "Тед Лассо", "Ted Lasso", 2020, "comedy drama", "warm funny moving", "Тренер из Канзаса приезжает в Англию руководить футбольным клубом и знакомится с игроками, которые в него не верят."],
    ["abbott", "Начальная школа «Эбботт»", "Abbott Elementary", 2021, "comedy", "warm funny witty", "Учителя школы в Филадельфии ищут способы помогать детям, когда ресурсов и терпения на всех не хватает."],
    ["beef", "Грызня", "Beef", 2023, "comedy drama thriller", "dark absurd tense", "Взаимная обида после случайного инцидента на дороге начинает определять жизнь двух незнакомых людей."],
    ["derry", "Девчонки из Дерри", "Derry Girls", 2018, "comedy history", "warm funny witty", "Компания школьниц и их английский приятель взрослеют в Северной Ирландии девяностых.", "", 19],
    ["our-planet", "Наша планета", "Our Planet", 2019, "documentary", "epic quiet atmospheric", "Камера наблюдает за природными сообществами от открытых океанов до джунглей и полярного льда."],
    ["last-dance", "Последний танец", "The Last Dance", 2020, "documentary history", "tense epic gritty", "Архив и интервью восстанавливают последний чемпионский сезон Майкла Джордана в «Чикаго Буллз».", "", 10],
    ["haunting", "Призраки дома на холме", "The Haunting of Hill House", 2018, "horror mystery drama", "dark moving atmospheric", "Взрослые братья и сёстры вспоминают лето в старом доме и события, из-за которых семье пришлось уехать.", "", 10],
    ["midnight-mass", "Полуночная месса", "Midnight Mass", 2021, "horror drama mystery", "quiet dark cerebral", "Возвращение одного жителя и приезд нового священника переворачивают жизнь небольшого острова.", "", 7],
    ["what-we-do", "Чем мы заняты в тени", "What We Do in the Shadows", 2019, "comedy fantasy horror", "absurd funny witty", "Документалисты снимают повседневность вампиров, которые делят дом на Статен-Айленде.", "", 61],
    ["normal-people", "Нормальные люди", "Normal People", 2020, "romance drama", "quiet moving warm", "Марианна и Коннелл сближаются в ирландской школе, а затем пытаются понять свои отношения в университете.", "", 12],
    ["heartstopper", "Трепет сердца", "Heartstopper", 2022, "romance drama comedy", "warm moving funny", "Двое британских школьников становятся друзьями, когда их сажают рядом, и постепенно говорят друг другу больше."],
    ["the-expanse", "Пространство", "The Expanse", 2015, "scifi adventure mystery", "epic cerebral tense", "След исчезнувшей девушки связывает экипаж корабля, детектива и конфликт между Землёй, Марсом и Поясом.", "", 62, "Экспансия"],
    ["lost", "Остаться в живых", "Lost", 2004, "mystery adventure scifi", "enigmatic strange tense", "Пассажиры разбившегося самолёта собирают лагерь и обнаруживают, что на острове уже кто-то был.", "", 121],
    ["a-man-on-the-inside", "Шпион на пенсии", "A Man on the Inside", 2024, "comedy mystery", "warm funny moving", "Вдовец отвечает на объявление частного детектива и внедряется в дом для пожилых людей, чтобы найти пропавшее украшение."]
  ];

  const opening = [
    "severance", "dune-2", "dark", "the-bear", "arrival", "queens-gambit", "grand-budapest",
    "interstellar", "blade-runner-2049", "past-lives", "knives-out", "spirited-away", "master-commander"
  ];

  const makeTitle = (type) => ([id, title, original, year, genreList, toneList, summary, art = "", episodes = 0, aliases = ""]) => ({
    id, title, original, year, type, summary, art, episodes, aliases,
    genres: genreList.split(" "),
    tones: toneList.split(" ")
  });

  const titles = [...movies.map(makeTitle("movie")), ...series.map(makeTitle("series"))];
  const ordered = new Map(opening.map((id, index) => [id, 1 - index * 0.045]));
  titles.forEach((title) => {
    title.priority = ordered.get(title.id) ?? 0.28;
  });

  globalThis.KinoCatalog = { titles, genres, tones };
})();
