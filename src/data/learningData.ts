/**
 * Static learning content for FunLearn Kids.
 *
 * Everything in this file is plain, serialisable data so it can be filtered,
 * shuffled and rendered by any screen. Content is grouped by domain and also
 * exported as flat lists plus lookup helpers.
 */

import type {
  AlphabetEntry,
  BodyPartEntry,
  GameLevel,
  LearningCategory,
  LearningCategoryMeta,
  NumberEntry,
  RhymeEntry,
  RhymeType,
  VocabularyCategory,
  VocabularyCategoryId,
  VocabularyItem,
} from '@/types/game';

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

/** Split a word into uppercase spelling letters, ignoring spaces/punctuation. */
export function spellWord(word: string): string[] {
  return word
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .split('');
}

/** URL-friendly id fragment. */
function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/* -------------------------------------------------------------------------- */
/*                                Categories                                  */
/* -------------------------------------------------------------------------- */

/** Presentation metadata for the five top-level learning areas. */
export const LEARNING_CATEGORIES: LearningCategoryMeta[] = [
  {
    id: 'alphabet',
    title: 'Alphabet',
    subtitle: 'Letters and phonics',
    description: 'Meet every letter from A to Z and learn the sound it makes.',
    emoji: '🔤',
    color: '#EF5350',
    accentColor: '#FFCDD2',
  },
  {
    id: 'numbers',
    title: 'Numbers',
    subtitle: 'Count to one hundred',
    description: 'Count, recognise and read numbers all the way to 100.',
    emoji: '🔢',
    color: '#FFA726',
    accentColor: '#FFE0B2',
  },
  {
    id: 'vocabulary',
    title: 'Words',
    subtitle: 'Fruits, animals and more',
    description: 'Build a vocabulary of everyday words grouped by theme.',
    emoji: '📚',
    color: '#66BB6A',
    accentColor: '#C8E6C9',
  },
  {
    id: 'body-parts',
    title: 'My Body',
    subtitle: 'Head, shoulders, knees and toes',
    description: 'Discover the parts of the body and what each one does.',
    emoji: '🧒',
    color: '#4DB6AC',
    accentColor: '#B2DFDB',
  },
  {
    id: 'rhymes',
    title: 'Rhymes',
    subtitle: 'Sing and count along',
    description: 'Enjoy classic nursery rhymes and counting songs together.',
    emoji: '🎵',
    color: '#42A5F5',
    accentColor: '#BBDEFB',
  },
];

/** Get the metadata for a top-level learning category. */
export function getLearningCategory(
  category: LearningCategory,
): LearningCategoryMeta | undefined {
  return LEARNING_CATEGORIES.find((entry) => entry.id === category);
}

/* -------------------------------------------------------------------------- */
/*                                 Alphabet                                   */
/* -------------------------------------------------------------------------- */

export const ALPHABET: AlphabetEntry[] = [
  {
    id: 'letter-a',
    letter: 'A',
    lowercase: 'a',
    word: 'Apple',
    emoji: '🍎',
    sound: 'ah',
    phonetic: 'AY',
    sentence: 'A is for Apple. An apple is sweet and red!',
  },
  {
    id: 'letter-b',
    letter: 'B',
    lowercase: 'b',
    word: 'Ball',
    emoji: '⚽',
    sound: 'buh',
    phonetic: 'BEE',
    sentence: 'B is for Ball. Bounce the ball!',
  },
  {
    id: 'letter-c',
    letter: 'C',
    lowercase: 'c',
    word: 'Cat',
    emoji: '🐱',
    sound: 'kuh',
    phonetic: 'SEE',
    sentence: 'C is for Cat. The cat says meow!',
  },
  {
    id: 'letter-d',
    letter: 'D',
    lowercase: 'd',
    word: 'Dog',
    emoji: '🐶',
    sound: 'duh',
    phonetic: 'DEE',
    sentence: 'D is for Dog. The dog says woof!',
  },
  {
    id: 'letter-e',
    letter: 'E',
    lowercase: 'e',
    word: 'Elephant',
    emoji: '🐘',
    sound: 'eh',
    phonetic: 'EE',
    sentence: 'E is for Elephant. Elephants have big ears!',
  },
  {
    id: 'letter-f',
    letter: 'F',
    lowercase: 'f',
    word: 'Fish',
    emoji: '🐟',
    sound: 'fff',
    phonetic: 'EFF',
    sentence: 'F is for Fish. Fish swim in the water.',
  },
  {
    id: 'letter-g',
    letter: 'G',
    lowercase: 'g',
    word: 'Goat',
    emoji: '🐐',
    sound: 'guh',
    phonetic: 'JEE',
    sentence: 'G is for Goat. The goat says maa!',
  },
  {
    id: 'letter-h',
    letter: 'H',
    lowercase: 'h',
    word: 'Hat',
    emoji: '🎩',
    sound: 'huh',
    phonetic: 'AYCH',
    sentence: 'H is for Hat. Wear a hat in the sun!',
  },
  {
    id: 'letter-i',
    letter: 'I',
    lowercase: 'i',
    word: 'Ice Cream',
    emoji: '🍦',
    sound: 'ih',
    phonetic: 'EYE',
    sentence: 'I is for Ice Cream. Ice cream is cold and sweet!',
  },
  {
    id: 'letter-j',
    letter: 'J',
    lowercase: 'j',
    word: 'Juice',
    emoji: '🧃',
    sound: 'juh',
    phonetic: 'JAY',
    sentence: 'J is for Juice. Drink your juice!',
  },
  {
    id: 'letter-k',
    letter: 'K',
    lowercase: 'k',
    word: 'Kite',
    emoji: '🪁',
    sound: 'kuh',
    phonetic: 'KAY',
    sentence: 'K is for Kite. The kite flies high!',
  },
  {
    id: 'letter-l',
    letter: 'L',
    lowercase: 'l',
    word: 'Lion',
    emoji: '🦁',
    sound: 'lll',
    phonetic: 'ELL',
    sentence: 'L is for Lion. The lion says roar!',
  },
  {
    id: 'letter-m',
    letter: 'M',
    lowercase: 'm',
    word: 'Monkey',
    emoji: '🐵',
    sound: 'mmm',
    phonetic: 'EM',
    sentence: 'M is for Monkey. Monkeys love bananas!',
  },
  {
    id: 'letter-n',
    letter: 'N',
    lowercase: 'n',
    word: 'Nest',
    emoji: '🪺',
    sound: 'nnn',
    phonetic: 'EN',
    sentence: 'N is for Nest. Baby birds sleep in a nest.',
  },
  {
    id: 'letter-o',
    letter: 'O',
    lowercase: 'o',
    word: 'Orange',
    emoji: '🍊',
    sound: 'oh',
    phonetic: 'OH',
    sentence: 'O is for Orange. Oranges are round and juicy!',
  },
  {
    id: 'letter-p',
    letter: 'P',
    lowercase: 'p',
    word: 'Penguin',
    emoji: '🐧',
    sound: 'puh',
    phonetic: 'PEE',
    sentence: 'P is for Penguin. Penguins walk on the cold ice!',
  },
  {
    id: 'letter-q',
    letter: 'Q',
    lowercase: 'q',
    word: 'Queen',
    emoji: '👑',
    sound: 'kwuh',
    phonetic: 'CUE',
    sentence: 'Q is for Queen. The queen wears a crown.',
  },
  {
    id: 'letter-r',
    letter: 'R',
    lowercase: 'r',
    word: 'Rainbow',
    emoji: '🌈',
    sound: 'rrr',
    phonetic: 'AR',
    sentence: 'R is for Rainbow. A rainbow has many colors!',
  },
  {
    id: 'letter-s',
    letter: 'S',
    lowercase: 's',
    word: 'Sun',
    emoji: '☀️',
    sound: 'sss',
    phonetic: 'ESS',
    sentence: 'S is for Sun. The sun keeps us warm.',
  },
  {
    id: 'letter-t',
    letter: 'T',
    lowercase: 't',
    word: 'Tiger',
    emoji: '🐯',
    sound: 'tuh',
    phonetic: 'TEE',
    sentence: 'T is for Tiger. Tigers have orange stripes!',
  },
  {
    id: 'letter-u',
    letter: 'U',
    lowercase: 'u',
    word: 'Umbrella',
    emoji: '☂️',
    sound: 'uh',
    phonetic: 'YOU',
    sentence: 'U is for Umbrella. An umbrella keeps you dry.',
  },
  {
    id: 'letter-v',
    letter: 'V',
    lowercase: 'v',
    word: 'Van',
    emoji: '🚐',
    sound: 'vvv',
    phonetic: 'VEE',
    sentence: 'V is for Van. The van drives down the road.',
  },
  {
    id: 'letter-w',
    letter: 'W',
    lowercase: 'w',
    word: 'Whale',
    emoji: '🐳',
    sound: 'wuh',
    phonetic: 'DOUBLE-YOU',
    sentence: 'W is for Whale. Whales live in the ocean.',
  },
  {
    id: 'letter-x',
    letter: 'X',
    lowercase: 'x',
    word: 'Xylophone',
    emoji: '🎼',
    sound: 'ks',
    phonetic: 'EX',
    sentence: 'X is for Xylophone. Tap the xylophone to make music!',
  },
  {
    id: 'letter-y',
    letter: 'Y',
    lowercase: 'y',
    word: 'Yo-yo',
    emoji: '🪀',
    sound: 'yuh',
    phonetic: 'WYE',
    sentence: 'Y is for Yo-yo. Make the yo-yo go up and down!',
  },
  {
    id: 'letter-z',
    letter: 'Z',
    lowercase: 'z',
    word: 'Zebra',
    emoji: '🦓',
    sound: 'zzz',
    phonetic: 'ZED',
    sentence: 'Z is for Zebra. Zebras have black and white stripes!',
  },
];

/** Lookup by uppercase or lowercase letter. */
export const ALPHABET_BY_LETTER: Record<string, AlphabetEntry> = Object.fromEntries(
  ALPHABET.map((entry) => [entry.letter, entry]),
);

/** Get an alphabet entry by letter, case-insensitive. */
export function getAlphabetEntry(letter: string): AlphabetEntry | undefined {
  return ALPHABET_BY_LETTER[letter.toUpperCase()];
}

/** A contiguous slice of the alphabet, inclusive, e.g. `getAlphabetRange('A', 'F')`. */
export function getAlphabetRange(from: string, to: string): AlphabetEntry[] {
  const start = ALPHABET.findIndex((entry) => entry.letter === from.toUpperCase());
  const end = ALPHABET.findIndex((entry) => entry.letter === to.toUpperCase());
  if (start === -1 || end === -1 || end < start) {
    return [];
  }
  return ALPHABET.slice(start, end + 1);
}

/* -------------------------------------------------------------------------- */
/*                                  Numbers                                   */
/* -------------------------------------------------------------------------- */

const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
] as const;

const TENS_WORDS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
] as const;

const ORDINAL_WORDS: Record<string, string> = {
  one: 'first',
  two: 'second',
  three: 'third',
  four: 'fourth',
  five: 'fifth',
  six: 'sixth',
  seven: 'seventh',
  eight: 'eighth',
  nine: 'ninth',
  ten: 'tenth',
  eleven: 'eleventh',
  twelve: 'twelfth',
  thirteen: 'thirteenth',
  fourteen: 'fourteenth',
  fifteen: 'fifteenth',
  sixteen: 'sixteenth',
  seventeen: 'seventeenth',
  eighteen: 'eighteenth',
  nineteen: 'nineteenth',
  twenty: 'twentieth',
  thirty: 'thirtieth',
  forty: 'fortieth',
  fifty: 'fiftieth',
  sixty: 'sixtieth',
  seventy: 'seventieth',
  eighty: 'eightieth',
  ninety: 'ninetieth',
  hundred: 'hundredth',
};

/** Convert 1–100 into an English word, e.g. `21` → `twenty-one`. */
export function numberToWord(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    throw new RangeError(`numberToWord expects an integer from 1 to 100, received ${value}`);
  }
  if (value < 20) {
    return NUMBER_WORDS[value] as string;
  }
  if (value === 100) {
    return 'one hundred';
  }
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensWord = TENS_WORDS[tens] as string;
  return ones === 0 ? tensWord : `${tensWord}-${NUMBER_WORDS[ones]}`;
}

/** Convert a number word into its ordinal, e.g. `twenty-one` → `twenty-first`. */
export function numberToOrdinal(value: number): string {
  const word = numberToWord(value);
  const parts = word.split(/([-\s])/);
  const lastIndex = parts.length - 1;
  const last = parts[lastIndex] ?? '';
  parts[lastIndex] = ORDINAL_WORDS[last] ?? `${last}th`;
  return parts.join('');
}

const KEYCAP_NUMBERS = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

/**
 * Build a visual counting aid and a place-value description.
 * Up to 20 we show individual apples; larger numbers use ten-blocks and ones
 * so children can see the structure of the number.
 */
function buildCountingVisual(value: number): {
  countingEmoji: string;
  groupDescription: string;
} {
  if (value <= 20) {
    const apples = '🍎'.repeat(value);
    return {
      countingEmoji: apples,
      groupDescription:
        value === 1 ? '1 apple' : `${value} apples, counted one by one`,
    };
  }
  if (value === 100) {
    return {
      countingEmoji: '💯',
      groupDescription: '10 groups of ten make one hundred',
    };
  }
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensPart = '🔟'.repeat(tens);
  const onesPart = '•'.repeat(ones);
  const tensLabel = `${tens} ${tens === 1 ? 'ten' : 'tens'}`;
  const onesLabel =
    ones === 0 ? '' : ` and ${ones} ${ones === 1 ? 'one' : 'ones'}`;
  return {
    countingEmoji: `${tensPart}${onesPart}`,
    groupDescription: `${tensLabel}${onesLabel}`,
  };
}

/** All numbers from 1 to 100, with names, ordinals and counting visuals. */
export const NUMBERS: NumberEntry[] = Array.from({ length: 100 }, (_, index) => {
  const value = index + 1;
  const { countingEmoji, groupDescription } = buildCountingVisual(value);
  return {
    id: `number-${value}`,
    value,
    word: numberToWord(value),
    ordinal: numberToOrdinal(value),
    emoji: value <= 10 ? (KEYCAP_NUMBERS[value] as string) : '🔢',
    countingEmoji,
    groupDescription,
  } satisfies NumberEntry;
});

/** Lookup a number entry by value (1–100). */
export function getNumberEntry(value: number): NumberEntry | undefined {
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    return undefined;
  }
  return NUMBERS[value - 1];
}

/** A range of number entries, inclusive. */
export function getNumberRange(from: number, to: number): NumberEntry[] {
  return NUMBERS.filter((entry) => entry.value >= from && entry.value <= to);
}

/* -------------------------------------------------------------------------- */
/*                                Vocabulary                                  */
/* -------------------------------------------------------------------------- */

function vocabularyItem(
  category: VocabularyCategoryId,
  name: string,
  emoji: string,
  funFact: string,
  extras: Pick<VocabularyItem, 'colorHex' | 'sound'> = {},
): VocabularyItem {
  return {
    id: `vocab-${category}-${slug(name)}`,
    name,
    emoji,
    category,
    spelling: spellWord(name),
    funFact,
    ...extras,
  };
}

const VEGETABLES: VocabularyItem[] = [
  vocabularyItem(
    'vegetables',
    'Carrot',
    '🥕',
    'Carrots are orange roots that grow under the ground. Rabbits love them!',
  ),
  vocabularyItem(
    'vegetables',
    'Broccoli',
    '🥦',
    'Broccoli looks like a tiny green tree. It is full of vitamins that keep you strong.',
  ),
  vocabularyItem(
    'vegetables',
    'Tomato',
    '🍅',
    'Tomatoes are juicy and red. They are a fruit that we eat like a vegetable.',
  ),
  vocabularyItem(
    'vegetables',
    'Potato',
    '🥔',
    'Potatoes grow underground. You can mash them, bake them or make chips!',
  ),
  vocabularyItem(
    'vegetables',
    'Onion',
    '🧅',
    'Onions have lots of layers. Cutting them can make grown-ups cry!',
  ),
  vocabularyItem(
    'vegetables',
    'Corn',
    '🌽',
    'Corn grows on a tall stalk. Every yellow kernel is a little seed.',
  ),
  vocabularyItem(
    'vegetables',
    'Peas',
    '🫛',
    'Peas sleep inside a green pod. Pop them out one by one!',
  ),
  vocabularyItem(
    'vegetables',
    'Pumpkin',
    '🎃',
    'Pumpkins are big and orange. Some are carved into lanterns at Halloween.',
  ),
  vocabularyItem(
    'vegetables',
    'Cucumber',
    '🥒',
    'Cucumbers are cool and crunchy. They are mostly water, which keeps you hydrated.',
  ),
  vocabularyItem(
    'vegetables',
    'Pepper',
    '🫑',
    'Bell peppers can be red, green or yellow. They are sweet, not spicy.',
  ),
  vocabularyItem(
    'vegetables',
    'Eggplant',
    '🍆',
    'Eggplants are shiny and purple. In some countries they are called aubergines.',
  ),
  vocabularyItem(
    'vegetables',
    'Lettuce',
    '🥬',
    'Lettuce has crunchy green leaves. It is a favorite in salads and sandwiches.',
  ),
];

const FRUITS: VocabularyItem[] = [
  vocabularyItem(
    'fruits',
    'Apple',
    '🍎',
    'Apples can be red, green or yellow. They grow on trees in orchards.',
  ),
  vocabularyItem(
    'fruits',
    'Banana',
    '🍌',
    'Bananas grow in big bunches and have a peel you can open. Monkeys love them!',
  ),
  vocabularyItem(
    'fruits',
    'Orange',
    '🍊',
    'Oranges are round and juicy. They are packed with vitamin C.',
  ),
  vocabularyItem(
    'fruits',
    'Grapes',
    '🍇',
    'Grapes grow in bunches. Each grape is a tiny juicy ball.',
  ),
  vocabularyItem(
    'fruits',
    'Strawberry',
    '🍓',
    'Strawberries have tiny seeds on the outside. They taste sweet and a little tangy.',
  ),
  vocabularyItem(
    'fruits',
    'Watermelon',
    '🍉',
    'Watermelons are green outside and red inside. They are full of water!',
  ),
  vocabularyItem(
    'fruits',
    'Pineapple',
    '🍍',
    'A pineapple is made of many little fruits joined together. It wears a spiky crown.',
  ),
  vocabularyItem(
    'fruits',
    'Mango',
    '🥭',
    'Mangoes are sweet and juicy. They grow in warm, sunny places.',
  ),
  vocabularyItem(
    'fruits',
    'Cherry',
    '🍒',
    'Cherries often come in pairs and have a little stone in the middle.',
  ),
  vocabularyItem(
    'fruits',
    'Peach',
    '🍑',
    'Peaches are soft and fuzzy. Their middle is called a stone.',
  ),
  vocabularyItem(
    'fruits',
    'Pear',
    '🍐',
    'Pears are sweet and shaped like a bell. They grow on trees.',
  ),
  vocabularyItem(
    'fruits',
    'Blueberry',
    '🫐',
    'Blueberries are tiny blue berries. Bears love to find them in the forest!',
  ),
];

const FLOWERS: VocabularyItem[] = [
  vocabularyItem(
    'flowers',
    'Rose',
    '🌹',
    'Roses have sweet perfume and soft petals. They grow on bushes with thorns!',
    { colorHex: '#E91E63' },
  ),
  vocabularyItem(
    'flowers',
    'Sunflower',
    '🌻',
    'Sunflowers are big and yellow. They turn their happy faces toward the sun!',
    { colorHex: '#FBC02D' },
  ),
  vocabularyItem(
    'flowers',
    'Tulip',
    '🌷',
    'Tulips look like colorful little cups that bloom in the springtime.',
    { colorHex: '#FF4081' },
  ),
  vocabularyItem(
    'flowers',
    'Daisy',
    '🌼',
    'Daisies have white petals surrounding a bright yellow center.',
    { colorHex: '#FFF59D' },
  ),
  vocabularyItem(
    'flowers',
    'Lotus',
    '🪷',
    'Lotus flowers float gracefully on clean pond water.',
    { colorHex: '#F48FB1' },
  ),
  vocabularyItem(
    'flowers',
    'Hibiscus',
    '🌺',
    'Hibiscus flowers have huge colorful petals that butterflies adore.',
    { colorHex: '#FF5252' },
  ),
  vocabularyItem(
    'flowers',
    'Lily',
    '💐',
    'Lilies are elegant fragrant flowers that come in white, orange and pink.',
    { colorHex: '#CE93D8' },
  ),
  vocabularyItem(
    'flowers',
    'Marigold',
    '🏵️',
    'Marigolds are vibrant orange and gold flowers that brighten every garden.',
    { colorHex: '#FFA000' },
  ),
];

const ANIMALS: VocabularyItem[] = [
  vocabularyItem('animals', 'Dog', '🐶', 'Dogs wag their tails when they are happy.', {
    sound: 'Woof!',
  }),
  vocabularyItem('animals', 'Cat', '🐱', 'Cats purr when they feel calm and safe.', {
    sound: 'Meow!',
  }),
  vocabularyItem('animals', 'Cow', '🐮', 'Cows eat grass and give us milk.', { sound: 'Moo!' }),
  vocabularyItem('animals', 'Horse', '🐴', 'Horses can sleep standing up!', {
    sound: 'Neigh!',
  }),
  vocabularyItem(
    'animals',
    'Elephant',
    '🐘',
    'Elephants use their trunks to drink, wash and say hello.',
    { sound: 'Trumpet!' },
  ),
  vocabularyItem('animals', 'Lion', '🦁', 'Lions live in family groups called prides.', {
    sound: 'Roar!',
  }),
  vocabularyItem('animals', 'Tiger', '🐯', 'Every tiger has its own stripe pattern, like a fingerprint.', {
    sound: 'Grrr!',
  }),
  vocabularyItem('animals', 'Monkey', '🐵', 'Monkeys use their tails to help them balance.', {
    sound: 'Ooh ooh ah ah!',
  }),
  vocabularyItem('animals', 'Rabbit', '🐰', 'Rabbits hop and have long ears that hear very well.'),
  vocabularyItem('animals', 'Pig', '🐷', 'Pigs are clever and love to roll in mud to stay cool.', {
    sound: 'Oink!',
  }),
  vocabularyItem('animals', 'Sheep', '🐑', 'Sheep have fluffy coats that are used to make warm sweaters.', {
    sound: 'Baa!',
  }),
  vocabularyItem('animals', 'Frog', '🐸', 'Frogs can jump many times their own body length.', {
    sound: 'Ribbit!',
  }),
];

const BIRDS: VocabularyItem[] = [
  vocabularyItem('birds', 'Parrot', '🦜', 'Parrots can copy sounds and even words.', {
    sound: 'Squawk!',
  }),
  vocabularyItem('birds', 'Owl', '🦉', 'Owls can turn their heads far around to look for food.', {
    sound: 'Hoo hoo!',
  }),
  vocabularyItem('birds', 'Eagle', '🦅', 'Eagles have sharp eyes and can spot food from high in the sky.', {
    sound: 'Screech!',
  }),
  vocabularyItem('birds', 'Duck', '🦆', 'Ducks have webbed feet that help them paddle.', {
    sound: 'Quack!',
  }),
  vocabularyItem(
    'birds',
    'Penguin',
    '🐧',
    'Penguins cannot fly, but they are amazing swimmers.',
  ),
  vocabularyItem(
    'birds',
    'Peacock',
    '🦚',
    'Peacocks fan out their colorful tail feathers to show off.',
  ),
  vocabularyItem(
    'birds',
    'Flamingo',
    '🦩',
    'Flamingos are pink because of the tiny shrimp they eat.',
  ),
  vocabularyItem('birds', 'Chicken', '🐔', 'Chickens scratch the ground to look for seeds.', {
    sound: 'Cluck!',
  }),
  vocabularyItem('birds', 'Swan', '🦢', 'Swans have long necks and beautiful white feathers.'),
  vocabularyItem('birds', 'Dove', '🕊️', 'Doves are gentle birds and often symbolize peace.', {
    sound: 'Coo!',
  }),
];

const COLORS: VocabularyItem[] = [
  vocabularyItem('colors', 'Red', '🔴', 'Strawberries, fire trucks and stop signs are red.', {
    colorHex: '#E53935',
  }),
  vocabularyItem('colors', 'Orange', '🟠', 'Oranges and pumpkins are orange.', {
    colorHex: '#FB8C00',
  }),
  vocabularyItem('colors', 'Yellow', '🟡', 'The sun and bananas are yellow.', {
    colorHex: '#FDD835',
  }),
  vocabularyItem('colors', 'Green', '🟢', 'Grass, leaves and broccoli are green.', {
    colorHex: '#43A047',
  }),
  vocabularyItem('colors', 'Blue', '🔵', 'The sky and the sea look blue.', {
    colorHex: '#1E88E5',
  }),
  vocabularyItem('colors', 'Purple', '🟣', 'Grapes and eggplants can be purple.', {
    colorHex: '#8E24AA',
  }),
  vocabularyItem('colors', 'Pink', '🌸', 'Pink is a light red. Flamingos are pink!', {
    colorHex: '#EC407A',
  }),
  vocabularyItem('colors', 'Brown', '🟤', 'Chocolate and tree trunks are brown.', {
    colorHex: '#6D4C41',
  }),
  vocabularyItem('colors', 'Black', '⚫', 'The night sky is black, lit by stars.', {
    colorHex: '#212121',
  }),
  vocabularyItem('colors', 'White', '⚪', 'Clouds, milk and snow are white.', {
    colorHex: '#FAFAFA',
  }),
];

const EVERYDAY_OBJECTS: VocabularyItem[] = [
  vocabularyItem('everyday-objects', 'Chair', '🪑', 'We sit on a chair at the table.'),
  vocabularyItem('everyday-objects', 'Bed', '🛏️', 'We sleep in a cozy bed at night.'),
  vocabularyItem('everyday-objects', 'Door', '🚪', 'We open a door to go into a room.'),
  vocabularyItem('everyday-objects', 'Window', '🪟', 'Windows let sunlight into a room.'),
  vocabularyItem('everyday-objects', 'Spoon', '🥄', 'A spoon helps us eat soup and cereal.'),
  vocabularyItem('everyday-objects', 'Fork', '🍴', 'A fork helps us pick up food.'),
  vocabularyItem('everyday-objects', 'Cup', '☕', 'We drink water or milk from a cup.'),
  vocabularyItem('everyday-objects', 'Bag', '🎒', 'We carry our things in a bag.'),
  vocabularyItem('everyday-objects', 'Pencil', '✏️', 'A pencil writes and can be erased.'),
  vocabularyItem('everyday-objects', 'Book', '📚', 'Books are full of stories and pictures.'),
  vocabularyItem('everyday-objects', 'Clock', '🕰️', 'A clock tells us what time it is.'),
  vocabularyItem('everyday-objects', 'Key', '🔑', 'A key opens a lock.'),
];

/** Every vocabulary item, grouped by category. */
export const VOCABULARY_BY_CATEGORY: Record<VocabularyCategoryId, VocabularyItem[]> = {
  vegetables: VEGETABLES,
  fruits: FRUITS,
  flowers: FLOWERS,
  animals: ANIMALS,
  birds: BIRDS,
  colors: COLORS,
  'everyday-objects': EVERYDAY_OBJECTS,
};

/** Metadata for each vocabulary category. */
export const VOCABULARY_CATEGORIES: VocabularyCategory[] = [
  {
    id: 'vegetables',
    name: 'Vegetables',
    emoji: '🥕',
    description: 'Crunchy, colorful vegetables that help us grow.',
    color: '#43A047',
    itemIds: VEGETABLES.map((item) => item.id),
  },
  {
    id: 'fruits',
    name: 'Fruits',
    emoji: '🍎',
    description: 'Sweet and juicy fruits from trees and bushes.',
    color: '#E53935',
    itemIds: FRUITS.map((item) => item.id),
  },
  {
    id: 'flowers',
    name: 'Flowers',
    emoji: '🌸',
    description: 'Beautiful, fragrant blossoms from sunny gardens.',
    color: '#EC407A',
    itemIds: FLOWERS.map((item) => item.id),
  },
  {
    id: 'animals',
    name: 'Animals',
    emoji: '🦁',
    description: 'Furry, scaly and feathery animal friends.',
    color: '#FB8C00',
    itemIds: ANIMALS.map((item) => item.id),
  },
  {
    id: 'birds',
    name: 'Birds',
    emoji: '🦜',
    description: 'Birds that sing, fly and splash in the water.',
    color: '#1E88E5',
    itemIds: BIRDS.map((item) => item.id),
  },
  {
    id: 'colors',
    name: 'Colors',
    emoji: '🌈',
    description: 'Learn the colors all around us.',
    color: '#8E24AA',
    itemIds: COLORS.map((item) => item.id),
  },
  {
    id: 'everyday-objects',
    name: 'Everyday Objects',
    emoji: '🪑',
    description: 'Things we use at home and at school.',
    color: '#00897B',
    itemIds: EVERYDAY_OBJECTS.map((item) => item.id),
  },
];

/** Flat list of every vocabulary item. */
export const VOCABULARY: VocabularyItem[] = VOCABULARY_CATEGORIES.flatMap(
  (category) => VOCABULARY_BY_CATEGORY[category.id],
);

const VOCABULARY_BY_ID: Record<string, VocabularyItem> = Object.fromEntries(
  VOCABULARY.map((item) => [item.id, item]),
);

/** Get all items in a vocabulary category. */
export function getVocabularyByCategory(category: VocabularyCategoryId): VocabularyItem[] {
  return VOCABULARY_BY_CATEGORY[category];
}

/** Get a single vocabulary item by id. */
export function getVocabularyItem(id: string): VocabularyItem | undefined {
  return VOCABULARY_BY_ID[id];
}

/** Get the metadata for a vocabulary category. */
export function getVocabularyCategory(
  category: VocabularyCategoryId,
): VocabularyCategory | undefined {
  return VOCABULARY_CATEGORIES.find((entry) => entry.id === category);
}

/* -------------------------------------------------------------------------- */
/*                                 Body parts                                 */
/* -------------------------------------------------------------------------- */

export const BODY_PARTS: BodyPartEntry[] = [
  {
    id: 'body-head',
    name: 'Head',
    emoji: '🙂',
    spelling: spellWord('Head'),
    definition: 'The top part of your body. It holds your brain, which helps you think.',
    funFact: 'Your brain uses about one fifth of all the energy your body makes.',
  },
  {
    id: 'body-hair',
    name: 'Hair',
    emoji: '💇',
    spelling: spellWord('Hair'),
    definition: 'Hair grows on your head and helps keep it warm.',
    funFact: 'Most people have around 100,000 hairs on their head.',
  },
  {
    id: 'body-eyes',
    name: 'Eyes',
    emoji: '👀',
    spelling: spellWord('Eyes'),
    definition: 'Your eyes help you see colors, shapes and the people you love.',
    funFact: 'You blink about 15 times every minute without even thinking about it.',
  },
  {
    id: 'body-ears',
    name: 'Ears',
    emoji: '👂',
    spelling: spellWord('Ears'),
    definition: 'Your ears help you hear sounds and keep your balance.',
    funFact: 'Your ears keep hearing even while you are fast asleep.',
  },
  {
    id: 'body-nose',
    name: 'Nose',
    emoji: '👃',
    spelling: spellWord('Nose'),
    definition: 'Your nose helps you smell things and breathe air.',
    funFact: 'You can remember thousands of different smells.',
  },
  {
    id: 'body-mouth',
    name: 'Mouth',
    emoji: '👄',
    spelling: spellWord('Mouth'),
    definition: 'Your mouth helps you eat, drink, smile and talk.',
    funFact: 'Your mouth makes saliva, which starts breaking down your food.',
  },
  {
    id: 'body-teeth',
    name: 'Teeth',
    emoji: '🦷',
    spelling: spellWord('Teeth'),
    definition: 'Your teeth chew food and help you smile a big smile.',
    funFact: 'Baby teeth start to appear when you are about six months old.',
  },
  {
    id: 'body-tongue',
    name: 'Tongue',
    emoji: '👅',
    spelling: spellWord('Tongue'),
    definition: 'Your tongue helps you taste food and make sounds.',
    funFact: 'Your tongue has thousands of tiny taste buds.',
  },
  {
    id: 'body-hands',
    name: 'Hands',
    emoji: '🤲',
    spelling: spellWord('Hands'),
    definition: 'Your hands help you hold, clap, wave and draw.',
    funFact: 'Your hands have more nerve endings than almost anywhere else on your body.',
  },
  {
    id: 'body-fingers',
    name: 'Fingers',
    emoji: '🖐️',
    spelling: spellWord('Fingers'),
    definition: 'You have five fingers on each hand for grabbing and pointing.',
    funFact: 'Your fingerprints are unique — nobody else has the same ones.',
  },
  {
    id: 'body-arms',
    name: 'Arms',
    emoji: '💪',
    spelling: spellWord('Arms'),
    definition: 'Your arms connect your shoulders to your hands so you can reach and hug.',
    funFact: 'Each arm has three bones: the humerus, radius and ulna.',
  },
  {
    id: 'body-legs',
    name: 'Legs',
    emoji: '🧍',
    spelling: spellWord('Legs'),
    definition: 'Your legs help you stand, walk, run and jump.',
    funFact: 'The thigh bone is the longest bone in your whole body.',
  },
  {
    id: 'body-knees',
    name: 'Knees',
    emoji: '🦵',
    spelling: spellWord('Knees'),
    definition: 'Your knees are the joints in the middle of your legs. They help you bend.',
    funFact: 'Your kneecap has a special name: the patella.',
  },
  {
    id: 'body-feet',
    name: 'Feet',
    emoji: '🦶',
    spelling: spellWord('Feet'),
    definition: 'Your feet carry you around and help you keep your balance.',
    funFact: 'Each foot has 26 bones — that is a quarter of all the bones in your body!',
  },
];

const BODY_PARTS_BY_ID: Record<string, BodyPartEntry> = Object.fromEntries(
  BODY_PARTS.map((part) => [part.id, part]),
);

/** Get a body part by id. */
export function getBodyPart(id: string): BodyPartEntry | undefined {
  return BODY_PARTS_BY_ID[id];
}

/* -------------------------------------------------------------------------- */
/*                                  Rhymes                                    */
/* -------------------------------------------------------------------------- */

export const RHYMES: RhymeEntry[] = [
  {
    id: 'rhyme-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    emoji: '⭐',
    type: 'classic',
    lines: [
      'Twinkle, twinkle, little star,',
      'How I wonder what you are!',
      'Up above the world so high,',
      'Like a diamond in the sky.',
      'Twinkle, twinkle, little star,',
      'How I wonder what you are!',
    ],
    actions: [
      'Open and close your fists like twinkling stars.',
      'Point up to the sky on "up above".',
      'Make a diamond shape with your fingers.',
    ],
    durationSeconds: 35,
  },
  {
    id: 'rhyme-itsy-bitsy-spider',
    title: 'Itsy Bitsy Spider',
    emoji: '🕷️',
    type: 'action',
    lines: [
      'The itsy bitsy spider climbed up the waterspout.',
      'Down came the rain and washed the spider out.',
      'Out came the sun and dried up all the rain,',
      'And the itsy bitsy spider climbed up the spout again.',
    ],
    actions: [
      'Walk your fingers up like a spider.',
      'Wiggle your fingers down like falling rain.',
      'Make a big circle with your arms for the sun.',
      'Climb your fingers up again.',
    ],
    durationSeconds: 30,
  },
  {
    id: 'rhyme-humpty-dumpty',
    title: 'Humpty Dumpty',
    emoji: '🥚',
    type: 'classic',
    lines: [
      'Humpty Dumpty sat on a wall,',
      'Humpty Dumpty had a great fall.',
      "All the king's horses and all the king's men",
      "Couldn't put Humpty together again.",
    ],
    actions: [
      'Sit up tall like an egg on a wall.',
      'Gently tip over on "great fall".',
      'Shake your head on "couldn\'t put Humpty together".',
    ],
    durationSeconds: 25,
  },
  {
    id: 'rhyme-baa-baa-black-sheep',
    title: 'Baa, Baa, Black Sheep',
    emoji: '🐑',
    type: 'classic',
    lines: [
      'Baa, baa, black sheep,',
      'Have you any wool?',
      'Yes sir, yes sir,',
      'Three bags full.',
      'One for the master,',
      'One for the dame,',
      'And one for the little boy',
      'Who lives down the lane.',
    ],
    actions: [
      'Wave hello like a sheep with your hand.',
      'Count to three on your fingers for the bags.',
      'Point to imaginary friends for each bag.',
    ],
    durationSeconds: 35,
  },
  {
    id: 'rhyme-old-macdonald',
    title: 'Old MacDonald Had a Farm',
    emoji: '🚜',
    type: 'action',
    lines: [
      'Old MacDonald had a farm, E-I-E-I-O.',
      'And on his farm he had a cow, E-I-E-I-O.',
      'With a moo moo here and a moo moo there,',
      'Here a moo, there a moo, everywhere a moo moo.',
      'Old MacDonald had a farm, E-I-E-I-O.',
      'And on his farm he had a duck, E-I-E-I-O.',
      'With a quack quack here and a quack quack there,',
      'Here a quack, there a quack, everywhere a quack quack.',
      'Old MacDonald had a farm, E-I-E-I-O.',
    ],
    actions: [
      'Make cow horns with your fingers.',
      'Flap your arms like duck wings.',
      'Make each animal sound nice and loud!',
    ],
    durationSeconds: 55,
  },
  {
    id: 'rhyme-five-little-ducks',
    title: 'Five Little Ducks',
    emoji: '🦆',
    type: 'counting',
    lines: [
      'Five little ducks went swimming one day,',
      'Over the hills and far away.',
      'Mother duck said, "Quack, quack, quack, quack,"',
      'But only four little ducks came back.',
      'Four little ducks went swimming one day,',
      'Over the hills and far away.',
      'Mother duck said, "Quack, quack, quack, quack,"',
      'But only three little ducks came back.',
      'Three little ducks went swimming one day,',
      'Over the hills and far away.',
      'Mother duck said, "Quack, quack, quack, quack,"',
      'But only two little ducks came back.',
      'Two little ducks went swimming one day,',
      'Over the hills and far away.',
      'Mother duck said, "Quack, quack, quack, quack,"',
      'But only one little duck came back.',
      'One little duck went swimming one day,',
      'Over the hills and far away.',
      'Mother duck said, "Quack, quack, quack, quack,"',
      'But none of the little ducks came back.',
      'Sad mother duck went out one day,',
      'Over the hills and far away.',
      'Mother duck said, "Quack, quack, quack, quack,"',
      'And all five little ducks came back!',
    ],
    actions: [
      'Hold up the right number of fingers for each verse.',
      'Make a duck beak with your hand.',
      'Give a big cheer when all five ducks come back.',
    ],
    durationSeconds: 75,
  },
  {
    id: 'rhyme-one-two-buckle-my-shoe',
    title: 'One, Two, Buckle My Shoe',
    emoji: '👟',
    type: 'counting',
    lines: [
      'One, two, buckle my shoe.',
      'Three, four, knock at the door.',
      'Five, six, pick up sticks.',
      'Seven, eight, lay them straight.',
      'Nine, ten, a big fat hen.',
    ],
    actions: [
      'Bend down and pretend to buckle your shoe.',
      'Knock on an imaginary door.',
      'Hold up ten fingers at the end.',
    ],
    durationSeconds: 25,
  },
  {
    id: 'rhyme-ten-in-the-bed',
    title: 'Ten in the Bed',
    emoji: '🛏️',
    type: 'counting',
    lines: [
      'There were ten in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were nine in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were eight in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were seven in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were six in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were five in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were four in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were three in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There were two in the bed and the little one said,',
      '"Roll over, roll over!"',
      'So they all rolled over and one fell out.',
      'There was one in the bed and the little one said,',
      '"Good night!"',
    ],
    actions: [
      'Roll your hands around each other on "roll over".',
      'Count down on your fingers.',
      'Yawn and wave good night at the end.',
    ],
    durationSeconds: 80,
  },
  {
    id: 'rhyme-wheels-on-the-bus',
    title: 'The Wheels on the Bus',
    emoji: '🚌',
    type: 'action',
    lines: [
      'The wheels on the bus go round and round,',
      'Round and round, round and round.',
      'The wheels on the bus go round and round,',
      'All through the town.',
      'The wipers on the bus go swish, swish, swish,',
      'Swish, swish, swish, swish, swish, swish.',
      'The wipers on the bus go swish, swish, swish,',
      'All through the town.',
      'The horn on the bus goes beep, beep, beep,',
      'Beep, beep, beep, beep, beep, beep.',
      'The horn on the bus goes beep, beep, beep,',
      'All through the town.',
      'The doors on the bus go open and shut,',
      'Open and shut, open and shut.',
      'The doors on the bus go open and shut,',
      'All through the town.',
    ],
    actions: [
      'Roll your arms around like wheels.',
      'Swipe your hands side to side like wipers.',
      'Press an imaginary horn on each "beep".',
      'Open and close your hands like doors.',
    ],
    durationSeconds: 60,
  },
  {
    id: 'rhyme-head-shoulders-knees-toes',
    title: 'Head, Shoulders, Knees and Toes',
    emoji: '🧒',
    type: 'action',
    lines: [
      'Head, shoulders, knees and toes,',
      'Knees and toes.',
      'Head, shoulders, knees and toes,',
      'Knees and toes.',
      'Eyes and ears and mouth and nose.',
      'Head, shoulders, knees and toes,',
      'Knees and toes.',
    ],
    actions: [
      'Touch each body part as you sing it.',
      'Start slowly, then sing it faster and faster!',
      'Point to your eyes, ears, mouth and nose.',
    ],
    durationSeconds: 30,
  },
  {
    id: 'rhyme-if-youre-happy',
    title: "If You're Happy and You Know It",
    emoji: '😊',
    type: 'action',
    lines: [
      "If you're happy and you know it, clap your hands.",
      "If you're happy and you know it, clap your hands.",
      "If you're happy and you know it, then your face will surely show it.",
      "If you're happy and you know it, clap your hands.",
      "If you're happy and you know it, stomp your feet.",
      "If you're happy and you know it, stomp your feet.",
      "If you're happy and you know it, then your face will surely show it.",
      "If you're happy and you know it, stomp your feet.",
      "If you're happy and you know it, shout hooray!",
      "If you're happy and you know it, shout hooray!",
      "If you're happy and you know it, then your face will surely show it.",
      "If you're happy and you know it, shout hooray!",
    ],
    actions: [
      'Clap, stomp and cheer along.',
      'Make a big happy smile.',
      'Shout "hooray!" as loud as you like.',
    ],
    durationSeconds: 50,
  },
  {
    id: 'rhyme-row-your-boat',
    title: 'Row, Row, Row Your Boat',
    emoji: '🚣',
    type: 'classic',
    lines: [
      'Row, row, row your boat,',
      'Gently down the stream.',
      'Merrily, merrily, merrily, merrily,',
      'Life is but a dream.',
    ],
    actions: [
      'Hold hands with a grown-up and rock back and forth.',
      'Row with imaginary oars.',
      'Rock gently like a boat on the water.',
    ],
    durationSeconds: 25,
  },
  {
    id: 'rhyme-five-little-monkeys',
    title: 'Five Little Monkeys',
    emoji: '🐵',
    type: 'counting',
    lines: [
      'Five little monkeys jumping on the bed.',
      'One fell off and bumped his head.',
      'Mama called the doctor and the doctor said,',
      '"No more monkeys jumping on the bed!"',
      'Four little monkeys jumping on the bed.',
      'One fell off and bumped his head.',
      'Mama called the doctor and the doctor said,',
      '"No more monkeys jumping on the bed!"',
      'Three little monkeys jumping on the bed.',
      'One fell off and bumped his head.',
      'Mama called the doctor and the doctor said,',
      '"No more monkeys jumping on the bed!"',
      'Two little monkeys jumping on the bed.',
      'One fell off and bumped his head.',
      'Mama called the doctor and the doctor said,',
      '"No more monkeys jumping on the bed!"',
      'One little monkey jumping on the bed.',
      'He fell off and bumped his head.',
      'Mama called the doctor and the doctor said,',
      '"Put those monkeys right to bed!"',
    ],
    actions: [
      'Bounce your fingers on your palm like jumping monkeys.',
      'Gently tap your head on "bumped his head".',
      'Shake your finger on "no more monkeys".',
    ],
    durationSeconds: 70,
  },
  {
    id: 'rhyme-abc-song',
    title: 'The ABC Song',
    emoji: '🔤',
    type: 'alphabet',
    lines: [
      'A, B, C, D, E, F, G,',
      'H, I, J, K, L, M, N, O, P,',
      'Q, R, S, T, U, V,',
      'W, X, Y and Z.',
      'Now I know my ABCs,',
      "Next time won't you sing with me?",
    ],
    actions: [
      'Clap once for each letter.',
      'Point to letters around the room.',
      'Sing it again, a little faster!',
    ],
    durationSeconds: 35,
  },
  {
    id: 'rhyme-mary-had-a-little-lamb',
    title: 'Mary Had a Little Lamb',
    emoji: '🐏',
    type: 'classic',
    lines: [
      'Mary had a little lamb,',
      'Its fleece was white as snow.',
      'And everywhere that Mary went,',
      'The lamb was sure to go.',
      'It followed her to school one day,',
      'Which was against the rule.',
      'It made the children laugh and play,',
      'To see a lamb at school.',
    ],
    actions: [
      'Pretend to pat a fluffy lamb.',
      'Walk your fingers along like the lamb following Mary.',
      'Laugh together on "laugh and play".',
    ],
    durationSeconds: 40,
  },
  {
    id: 'rhyme-ants-go-marching',
    title: 'The Ants Go Marching',
    emoji: '🐜',
    type: 'counting',
    lines: [
      'The ants go marching one by one, hurrah, hurrah!',
      'The ants go marching one by one, hurrah, hurrah!',
      'The ants go marching one by one,',
      'The little one stops to suck his thumb,',
      'And they all go marching down, to the ground, to get out of the rain.',
      'Boom, boom, boom, boom!',
      'The ants go marching two by two, hurrah, hurrah!',
      'The ants go marching two by two, hurrah, hurrah!',
      'The ants go marching two by two,',
      'The little one stops to tie his shoe,',
      'And they all go marching down, to the ground, to get out of the rain.',
      'Boom, boom, boom, boom!',
      'The ants go marching three by three, hurrah, hurrah!',
      'The ants go marching three by three, hurrah, hurrah!',
      'The ants go marching three by three,',
      'The little one stops to climb a tree,',
      'And they all go marching down, to the ground, to get out of the rain.',
      'Boom, boom, boom, boom!',
    ],
    actions: [
      'March your fingers along your arm.',
      'Hold up one, two and three fingers for each verse.',
      'Stamp your feet on each "boom".',
    ],
    durationSeconds: 60,
  },
  {
    id: 'rhyme-jack-and-jill',
    title: 'Jack and Jill',
    emoji: '⛰️',
    type: 'classic',
    lines: [
      'Jack and Jill went up the hill',
      'To fetch a pail of water.',
      'Jack fell down and broke his crown,',
      'And Jill came tumbling after.',
      'Up Jack got and home did trot',
      'As fast as he could caper.',
      'He went to bed to mend his head',
      'With vinegar and brown paper.',
    ],
    actions: [
      'Walk two fingers up an imaginary hill.',
      'Gently tip your hand over on "fell down".',
      'Rub your head and laugh together.',
    ],
    durationSeconds: 35,
  },
];

const RHYMES_BY_ID: Record<string, RhymeEntry> = Object.fromEntries(
  RHYMES.map((rhyme) => [rhyme.id, rhyme]),
);

/** Get a rhyme by id. */
export function getRhyme(id: string): RhymeEntry | undefined {
  return RHYMES_BY_ID[id];
}

/** Get all rhymes of a given type. */
export function getRhymesByType(type: RhymeType): RhymeEntry[] {
  return RHYMES.filter((rhyme) => rhyme.type === type);
}

/* -------------------------------------------------------------------------- */
/*                                  Levels                                    */
/* -------------------------------------------------------------------------- */

/**
 * The playable level map. Levels chain within their category: the first level
 * of each category is always available, later ones unlock when the previous
 * level is completed.
 */
export const GAME_LEVELS: GameLevel[] = [
  {
    id: 'level-1',
    category: 'alphabet',
    title: 'Alphabet Learning',
    subtitle: 'Learn A to Z & Pick Letters',
    description:
      'Round 1: Learn each letter with examples like A a for Apple. Round 2: Identify and pick letters from A to Z.',
    icon: '🫧',
    color: '#FF4081',
    accentColor: '#FFD1DC',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 1,
    levelNumber: 1,
    activities: ['flashcards', 'listen', 'quiz'],
    itemCount: 26,
    estimatedMinutes: 5,
    contentKey: 'alphabet:bubble-pop',
  },
  {
    id: 'level-2',
    category: 'alphabet',
    title: 'Alphabet Practice',
    subtitle: 'Fill in Blanks & Match Letters',
    description:
      'Alphabet-only practice: fill in missing letters in sequences, and match letters with corresponding partners.',
    icon: '🧩',
    color: '#4DB8FF',
    accentColor: '#D0EFFF',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 2,
    levelNumber: 2,
    prerequisiteLevelId: 'level-1',
    activities: ['quiz', 'match'],
    itemCount: 16,
    estimatedMinutes: 5,
    contentKey: 'alphabet:practice',
  },
  {
    id: 'level-3',
    category: 'vocabulary',
    title: 'Learn New Words',
    subtitle: 'Veggies, Fruits, Flowers, Animals & Birds',
    description:
      'Discover everyday words across vegetables, fruits, flowers, animals, birds and more with speech and facts.',
    icon: '📚',
    color: '#66BB6A',
    accentColor: '#C8E6C9',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 3,
    levelNumber: 3,
    prerequisiteLevelId: 'level-2',
    activities: ['flashcards', 'listen', 'quiz'],
    itemCount: 30,
    estimatedMinutes: 6,
    contentKey: 'vocabulary:dictionary',
  },
  {
    id: 'level-4',
    category: 'vocabulary',
    title: 'Matching & Odd One Out',
    subtitle: 'Category Matching & Odd One Out',
    description:
      'Round 1: Match category pairs & letters to words. Round 2: Spot the odd one out in letters and words.',
    icon: '🔍',
    color: '#AB47BC',
    accentColor: '#F3E5F5',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 4,
    levelNumber: 4,
    prerequisiteLevelId: 'level-3',
    activities: ['match', 'quiz'],
    itemCount: 16,
    estimatedMinutes: 6,
    contentKey: 'matching:odd-one-out',
  },
  {
    id: 'level-5',
    category: 'numbers',
    title: 'Number Adventure',
    subtitle: 'Numbers 1 to 100 & counting',
    description:
      'Count objects, pop number bubbles, and explore numbers all the way from 1 to 100!',
    icon: '🔢',
    color: '#FF9800',
    accentColor: '#FFE0B2',
    difficulty: 'medium',
    ageRange: [3, 6],
    order: 5,
    levelNumber: 5,
    prerequisiteLevelId: 'level-4',
    activities: ['count', 'listen', 'quiz'],
    itemCount: 20,
    estimatedMinutes: 6,
    contentKey: 'numbers:1-100',
  },
  {
    id: 'level-6',
    category: 'vocabulary',
    title: 'Circle the Odd One Out',
    subtitle: 'Spot the item that does not belong',
    description:
      'Find the different object among fruits, shapes, numbers and animals with a fun ring circle!',
    icon: '🔍',
    color: '#00BCD4',
    accentColor: '#E0F7FA',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 6,
    levelNumber: 6,
    prerequisiteLevelId: 'level-5',
    activities: ['quiz', 'listen'],
    itemCount: 5,
    estimatedMinutes: 5,
    contentKey: 'logic:odd-one-out',
  },
  {
    id: 'level-7',
    category: 'vocabulary',
    title: 'Animal & Bird Safari Sounds',
    subtitle: 'Listen, discover & sound quiz',
    description:
      'Meet 10 animal and bird friends, hear their calls, and play the Guess Who Said That quiz!',
    icon: '🦁',
    color: '#4CAF50',
    accentColor: '#E8F5E9',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 7,
    levelNumber: 7,
    prerequisiteLevelId: 'level-6',
    activities: ['listen', 'quiz'],
    itemCount: 10,
    estimatedMinutes: 6,
    contentKey: 'safari:sounds',
  },
  {
    id: 'level-8',
    category: 'vocabulary',
    title: 'Picture Dictionary',
    subtitle: 'Learn new words & spelling',
    description:
      'Browse vocabulary cards across 7 themes and practice spelling with toddler letter tiles!',
    icon: '📚',
    color: '#E91E63',
    accentColor: '#FCE4EC',
    difficulty: 'medium',
    ageRange: [4, 6],
    order: 8,
    levelNumber: 8,
    prerequisiteLevelId: 'level-7',
    activities: ['flashcards', 'spell', 'quiz'],
    itemCount: 28,
    estimatedMinutes: 7,
    contentKey: 'vocabulary:dictionary',
  },
  {
    id: 'level-9',
    category: 'rhymes',
    title: 'Count, Write and Sing',
    subtitle: 'Keypad counting, tracing & rhymes',
    description:
      'Count objects on a toddler keypad, trace letters & numbers, and sing along to classic rhymes!',
    icon: '🎵',
    color: '#3F51B5',
    accentColor: '#E8EAF6',
    difficulty: 'medium',
    ageRange: [3, 6],
    order: 9,
    levelNumber: 9,
    prerequisiteLevelId: 'level-8',
    activities: ['count', 'trace', 'sing'],
    itemCount: 12,
    estimatedMinutes: 8,
    contentKey: 'rhymes:karaoke',
  },
  {
    id: 'level-10',
    category: 'body-parts',
    title: 'Body Parts',
    subtitle: 'Learn, read & spelling puzzle',
    description:
      'Interactive body anatomy character: tap head, eyes, nose, knees, and solve spelling puzzles!',
    icon: '🧍',
    color: '#009688',
    accentColor: '#E0F2F1',
    difficulty: 'easy',
    ageRange: [3, 6],
    order: 10,
    levelNumber: 10,
    prerequisiteLevelId: 'level-9',
    activities: ['flashcards', 'quiz', 'spell'],
    itemCount: 14,
    estimatedMinutes: 6,
    contentKey: 'body-parts:anatomy',
  },
];

const GAME_LEVELS_BY_ID: Record<string, GameLevel> = Object.fromEntries(
  GAME_LEVELS.map((level) => [level.id, level]),
);

/** Get a level by id. */
export function getLevelById(id: string): GameLevel | undefined {
  return GAME_LEVELS_BY_ID[id];
}

/** Get every level in a category, in play order. */
export function getLevelsByCategory(category: GameLevel['category']): GameLevel[] {
  return GAME_LEVELS.filter((level) => level.category === category).sort(
    (a, b) => a.order - b.order,
  );
}

/** All level ids, in the order they are presented in the app. */
export const LEVEL_IDS: string[] = GAME_LEVELS.map((level) => level.id);

/** The level that starts each category (always unlocked). */
export const STARTING_LEVEL_IDS: string[] = GAME_LEVELS.filter(
  (level) => !level.prerequisiteLevelId,
).map((level) => level.id);

/* -------------------------------------------------------------------------- */
/*                            Level content resolver                          */
/* -------------------------------------------------------------------------- */

/** The items a level should display, discriminated by content type. */
export type LevelContent =
  | { type: 'alphabet'; entries: AlphabetEntry[] }
  | { type: 'numbers'; entries: NumberEntry[] }
  | { type: 'vocabulary'; category: VocabularyCategory; items: VocabularyItem[] }
  | { type: 'body-parts'; parts: BodyPartEntry[] }
  | { type: 'rhymes'; rhymes: RhymeEntry[] };

function bodyPartsByIds(ids: string[]): BodyPartEntry[] {
  return ids
    .map((id) => BODY_PARTS_BY_ID[id])
    .filter((part): part is BodyPartEntry => part !== undefined);
}

/** Body-part groupings used by the two body levels. */
export const BODY_PART_GROUPS: Record<'face' | 'body', BodyPartEntry[]> = {
  face: bodyPartsByIds([
    'body-head',
    'body-hair',
    'body-eyes',
    'body-ears',
    'body-nose',
    'body-mouth',
    'body-teeth',
    'body-tongue',
  ]),
  body: bodyPartsByIds([
    'body-hands',
    'body-fingers',
    'body-arms',
    'body-legs',
    'body-knees',
    'body-feet',
  ]),
};

/**
 * Resolve a level (or a raw content key such as `numbers:1-10`) into the actual
 * learning items it contains. Returns `null` for an unknown key.
 */
export function getLevelContent(level: GameLevel | string): LevelContent | null {
  const contentKey = typeof level === 'string' ? level : level.contentKey;
  const [kind, value = ''] = contentKey.split(':');

  switch (kind) {
    case 'alphabet': {
      const [from = '', to = ''] = value.split('-');
      const entries = getAlphabetRange(from, to);
      return entries.length > 0 ? { type: 'alphabet', entries } : null;
    }
    case 'numbers': {
      const [from, to] = value.split('-').map(Number);
      if (!Number.isFinite(from) || !Number.isFinite(to)) {
        return null;
      }
      const entries = getNumberRange(from as number, to as number);
      return entries.length > 0 ? { type: 'numbers', entries } : null;
    }
    case 'vocabulary': {
      const category = getVocabularyCategory(value as VocabularyCategoryId);
      if (!category) {
        return null;
      }
      return {
        type: 'vocabulary',
        category,
        items: getVocabularyByCategory(category.id),
      };
    }
    case 'body-parts': {
      const parts = value === 'face' || value === 'body' ? BODY_PART_GROUPS[value] : undefined;
      return parts ? { type: 'body-parts', parts } : null;
    }
    case 'rhymes': {
      const rhymes = getRhymesByType(value as RhymeType);
      return rhymes.length > 0 ? { type: 'rhymes', rhymes } : null;
    }
    default:
      return null;
  }
}

/** Resolve a level id into its content. */
export function getLevelContentById(levelId: string): LevelContent | null {
  const level = getLevelById(levelId);
  return level ? getLevelContent(level) : null;
}
