import type { Words } from './words';

/**
 * The game in Bulgarian. It speaks to the player as "ти" and never guesses whether that is a man or a woman.
 * Names of cups, tracks and teaspoons are in the form that fits into the sentences below.
 */
const words: Words = {
  // The page
  'Crumb Rally: a free toy car racing game in your browser': 'Crumb Rally: безплатна игра с колички в браузъра',
  'Race toy cars across the breakfast table, through the garden, round the bath and along the workshop bench. Free, in your browser, with nothing to install.': 'Рали с колички играчки: през масата за закуска, из градината, по ръба на ваната и по тезгяха в работилницата. Безплатно, в браузъра, без инсталиране.',
  'Toy car racing, from breakfast to bedtime. Free, in your browser.': 'Рали с колички играчки, от закуска до лягане. Безплатно, в браузъра.',
  'A hedgehog, a frog, a mole and a ladybird race toy cars across a tablecloth': 'Таралеж, жаба, къртица и калинка се състезават с колички върху покривка за маса',
  'The race': 'Състезанието',
  'Clearing the breakfast table': 'Разчистваме масата за закуска',
  'Crumb Rally is a game and needs JavaScript. Please switch it on for this page.': 'Crumb Rally е игра и има нужда от JavaScript. Включи го за тази страница.',
  'This game needs 3D graphics (WebGL), and this browser has them switched off. Try another browser, or switch on hardware acceleration in its settings.': 'Играта има нужда от триизмерна графика (WebGL), а в този браузър тя е изключена. Опитай с друг браузър или включи хардуерното ускорение в настройките му.',

  // The title
  'Toy car racing, from breakfast to bedtime': 'Рали с колички играчки, от закуска до лягане',
  Race: 'Състезание', 'One track, seven rivals': 'Една писта, седем съперници',
  Cup: 'Купа', 'Four or seven tracks, points for every place': 'Четири или седем писти, точки за всяко място',
  'Time trial': 'Срещу часовника', 'Beat the champion for a teaspoon': 'Мини по-бързо от шампиона и вземи лъжичката му',
  Settings: 'Настройки',

  // Choosing a car
  'Pick a car': 'Избери кола', '{0}, in the {1}': '{0}, кара „{1}“',
  'Top speed': 'Скорост', 'Pick-up': 'Ускорение', Turning: 'Завиване', Weight: 'Тегло', '{0} of 5': '{0} от 5',
  'Choose a speed': 'Избери купа', 'Choose a track': 'Избери писта', Back: 'Назад',
  Pim: 'Мишо', Mouse: 'Мишле', 'Matchbox Mk 2': 'Кибрит 2.0',
  Dot: 'Точка', Ladybird: 'Калинка', 'Teacup Turbo': 'Чаша Турбо',
  Olive: 'Маслинка', Frog: 'Жаба', 'Soap Dish GT': 'Сапунерка GT',
  Bramble: 'Къпинчо', Hedgehog: 'Таралеж', 'Sardine Special': 'Сардина Спорт',
  Juno: 'Жужа', Bee: 'Пчела', 'Cotton Reel': 'Макара',
  Tuck: 'Бръмчо', Beetle: 'Бръмбар', 'Brick Buggy': 'Бъги Тухла',
  Moss: 'Охльо', Snail: 'Охлюв', 'Walnut Whizz': 'Орех Експрес',
  Fig: 'Копчо', Mole: 'Къртица', 'Old Boot': 'Стара обувка',

  // Choosing a track, a cup and a speed
  'Pick a track': 'Избери писта', 'Pick a cup': 'Избери купа', Speed: 'Скорост', Start: 'Старт', 'Start the cup': 'Към старта',
  'Breakfast Table': 'Масата за закуска', 'Wide and friendly. Jump off the toast and mind the orange.': 'Широка и лесна. Скачай от препечената филийка и внимавай с портокала.',
  'Back Garden': 'Градината', 'Up and down, over the pond on a plank, and through the sprinkler.': 'Нагоре-надолу, по дъска над езерцето и право през пръскачката.',
  'Bath Time': 'Банята', 'Foam banks, slippery soap and a long drop off the bath rack.': 'Преспи от пяна, хлъзгав сапун и голям скок от поставката над ваната.',
  'Sewing Table at Night': 'Нощно шиене', 'Lamplight, a ribbon in the air and a sewing machine that never stops.': 'Светлина от лампа, панделка във въздуха и шевна машина, която не спира.',
  'Picnic Beach': 'Плажът', 'Over the sandcastle wall, along the tide line and out on the jetty.': 'През стената на пясъчния замък, покрай вълните и чак до края на кея.',
  'Workshop Bench': 'Тезгяхът', 'Hammers, a glue spill and sanding belts that pull both ways.': 'Чукове, разлято лепило и шлайфащи ленти, които теглят ту напред, ту назад.',
  'Under the Tree': 'Под елхата', 'Once round the Christmas tree and over the presents. Give way to the train.': 'Около елхата и през подаръците. Дай път на влакчето.',
  'Crumb Cup': 'Купата на трохите', 'Four tracks round the house': 'Четири писти из къщата',
  'Grand Tour': 'Голямата купа', 'All seven, for the big prize': 'Всичките седем, за голямата награда',
  Stroll: 'Разходка', 'Slow cars and kind rivals': 'Бавни коли и добродушни съперници',
  Dash: 'Спринт', 'The proper race': 'Истинското състезание',
  Rocket: 'Ракета', 'Fast cars, sharp rivals': 'Бързи коли, сериозни съперници',
  golden: 'златната', silver: 'сребърната', copper: 'медната', '{0} teaspoon': '{0} лъжичка',
  '1st': 'първо', '2nd': 'второ', '3rd': 'трето', '4th': 'четвърто', '5th': 'пето', '6th': 'шесто', '7th': 'седмо', '8th': 'осмо',
  'Your best in the {0} at {1}: the {2} teaspoon.': '{0} на „{1}“: {2} лъжичка вече е твоя.',
  'Your best in the {0} at {1}: {2}.': '{0} на „{1}“: най-доброто ти място е {2}.',
  'The first three win a teaspoon: golden, silver or copper.': 'Първите трима печелят лъжичка: златна, сребърна или медна.',
  'Your best is {0}, with {1}.': 'Рекордът ти е {0}, с {1}.',
  'The golden teaspoon is yours. Now beat yourself.': 'Златната лъжичка е твоя. Сега подобри собствения си рекорд.',
  '{0} holds the {1} teaspoon with {2}. Beat that and it is yours.': '{0} държи {1} лъжичка с {2}. Мини по-бързо и е твоя.',
  'Your best at {0} is {1}.': 'На „{0}“ най-доброто ти място е {1}.',

  // While the next track is laid out
  'Steer into a drift for bigger sparks and a longer boost.': 'В дрифт завивай навътре: искрите растат и ускорението е по-дълго.',
  'Stay close behind another car and it pulls you along.': 'Карай плътно зад друга кола и тя ще те тегли.',
  'Jam behind you stops a marble.': 'Сладкото зад теб спира топчетата.',
  'Hold look back and use a marble to roll it behind you.': 'Погледни назад и пусни топче: търкулва се зад теб.',
  'Tap drift as you leave a ramp for a trick.': 'Натисни дрифт, щом излетиш от рампата, и правиш трик.',
  'Crumbs make you faster. A crash costs you three.': 'С трохи колата върви по-бързо. При удар губиш три.',
  'Let go of the gas in a tight bend. It costs less than the edge.': 'В острите завои пусни газта. Ударът в ръба излиза по-скъпо.',
  'A bubble takes the next hit for you.': 'Сапуненият мехур поема следващия удар вместо теб.',

  // In the race
  'Use item': 'Пусни изненадата', 'A wasp is chasing you': 'Гони те оса', 'best {0}': 'рекорд {0}',
  'Lap {0} of {1}': 'Обиколка {0} от {1}', 'Lap {0}': 'Обиколка {0}', 'Last lap!': 'Последна обиколка!',
  'Go!': 'Газ!', 'Flying start!': 'Летящ старт!', 'Too early!': 'Избърза!', 'Wrong way': 'Грешна посока',
  Drift: 'Дрифт', Brake: 'Стоп', Space: 'Интервал',
  'Slide your thumb to steer': 'Плъзгай палец, за да завиваш', 'Hold an arrow to steer': 'Задръж стрелка, за да завиеш', 'Turn the phone to steer': 'Върти телефона като волан',
  'Drive with {0} {1} {2} or {3} {4} {5}': 'Карай с {0} {1} {2} или {3} {4} {5}',
  'Tap the sweet to use it': 'Докосни изненадата и я пусни', 'Press {0} to use the sweet': 'Пусни изненадата с {0}',
  'Hold Drift in a bend for a boost': 'Задръж „Дрифт“ в завоя за скорост', 'Hold {0} in a bend for a boost': 'Задръж {0} в завоя за скорост',
  'Crumbs make you faster': 'С трохи колата върви по-бързо',
  'Tap Drift on a ramp for a trick': '„Дрифт“ на рампата прави трик', 'Tap {0} on a ramp for a trick': '{0} на рампата прави трик',

  // Pause and results
  Pause: 'Пауза', Paused: 'Пауза', 'Keep driving': 'Карай нататък', 'Start this race again': 'Започни отначало', 'Leave the cup': 'Напусни купата', 'Leave the race': 'Напусни състезанието',
  'New best!': 'Нов рекорд!', 'On the board!': 'Първо време!', 'Not this time': 'Не и този път',
  '{0} seconds faster than before': '{0} секунди по-бързо отпреди', '{0} seconds slower than your best': '{0} секунди зад рекорда ти',
  'The {0} teaspoon is yours!': '{0} лъжичка е твоя!', '{0} seconds short of {1} and the {2} teaspoon': 'Не достигат {0} секунди за {2} лъжичка на {1}',
  'Try again': 'Опитай пак', 'Another track': 'Друга писта', 'Main menu': 'Начало', 'Race again': 'Още веднъж',
  'You won!': 'Победа!', '{0}, well driven': '{0} място!', 'You came {0}': '{0} място',
  'See the points': 'Виж точките', 'Final points': 'Крайно класиране', 'After {0} of {1}': 'След {0} от {1} писти', 'To the prizes': 'Към наградите', 'Next: {0}': 'Следва: {0}',
  'Whoever came last starts in front.': 'Последният тръгва пръв.',
  'The {0}': '{0}', 'You won the {0}!': 'Печелиш {0}!', '{0} wins the {1}': '{0} печели {1}',
  'The {0} teaspoon is yours, with {1} points at {2}.': '{0} лъжичка е твоя, с {1} точки на „{2}“.',
  'You came {0} with {1} points. The first three win a teaspoon.': '{0} място с {1} точки. Първите трима печелят лъжичка.',
  'Another cup': 'Друга купа',

  // Settings
  Done: 'Готово', Sounds: 'Звуци', Music: 'Музика',
  'Steering help': 'Помощ при завиване',
  Lots: 'Много', 'Follows the bends. You move left and right across the road.': 'Колата сама следва завоите. Ти я местиш наляво и надясно.',
  Some: 'Малко', 'Only turns you away from the edge of the road.': 'Само те връща, когато наближиш ръба.',
  Off: 'Без', 'You do all of the steering.': 'Воланът е изцяло твой.',
  'Steer with': 'Завиване с',
  Arrows: 'Стрелки', 'One under each thumb, with Drift between them.': 'По една под всеки палец, а „Дрифт“ е между тях.',
  Thumb: 'Палец', 'Slide anywhere on the screen.': 'Плъзгаш където и да е по екрана.',
  Tilt: 'Накланяне', 'Turn the phone like a wheel. Your thumb still works too.': 'Въртиш телефона като волан. Палецът също работи.',
  'This phone does not say how it is held. Your thumb still works.': 'Този телефон не съобщава как го държиш. Завивай с палец.',
  'Calm camera': 'Спокойна камера', 'No shaking, tilting or rushing': 'Без тресене, накланяне и втурване',
  Buzz: 'Вибрация', 'A short shake for sparks and bumps': 'Кратко потрепване при искри и удари',
  Picture: 'Картина', Auto: 'Авто', Best: 'Отлична', Good: 'Добра', Fast: 'Бърза',
  'Drive and brake': 'Газ и спирачка', '↑ ↓ or W S': '↑ ↓ или W S', Steer: 'Завиване', '← → or A D': '← → или A D',
  'Hop and drift': 'Подскок и дрифт', 'Space or Shift': 'Интервал или Shift', 'Use a sweet': 'Изненада', 'E or Enter': 'E или Enter',
  'Look back': 'Поглед назад', Drive: 'Газ', 'By itself': 'Колата кара сама', 'Hold Drift': 'Задръж „Дрифт“', 'Tap it': 'Докосни я',
  Gamepad: 'Геймпад', 'A drive, B brake, bumpers drift, X sweet': 'A газ, B спирачка, LB и RB дрифт, X изненада',
  'Sugar cube': 'Бучка захар', 'One burst of speed': 'Едно рязко ускорение',
  Marble: 'Топче', 'Rolls ahead, bounces off the edges and spins the first car it meets': 'Търкаля се напред, отскача от ръба и завърта първата кола, която срещне',
  'Clockwork wasp': 'Оса с пружина', 'Chases the car in front of you': 'Гони колата пред теб',
  Jam: 'Сладко', 'A sticky patch behind you': 'Лепкава локва зад теб',
  Bubble: 'Сапунен мехур', 'Takes the next hit for you': 'Поема следващия удар вместо теб',
  Pepper: 'Черен пипер', 'Makes everyone in front of you sneeze and slow down': 'Всички пред теб кихат и намаляват',
  'Fizzy cork': 'Тапа от лимонада', 'Fires you up the road, for those far behind': 'Изстрелва те напред, ако изоставаш много',
};
export default words;
