import dictionary from './dictionary.json';

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const definitionsByWord = new Map(dictionary.map(entry => [entry.word, entry]));

/**
 * Curated list of 500+ common, recognizable, distinct five-letter English words.
 * All words are uppercase, alphabetic, and free of archaic/offensive terms.
 */
export const WORD_LIST: readonly string[] = [
  'ABOUT', 'ABOVE', 'ABUSE', 'ACTOR', 'ACUTE', 'ADAPT', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER',
  'AGAIN', 'AGENT', 'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIEN', 'ALIGN', 'ALIKE',
  'ALIVE', 'ALLOW', 'ALONE', 'ALONG', 'ALTER', 'AMONG', 'ANGEL', 'ANGER', 'ANGLE', 'ANGRY',
  'APART', 'APPLE', 'APPLY', 'ARENA', 'ARGUE', 'ARISE', 'ARRAY', 'ARROW', 'ASIDE', 'ASSET',
  'AUDIO', 'AUDIT', 'AVOID', 'AWAIT', 'AWAKE', 'AWARD', 'AWARE', 'BADGE', 'BAKER', 'BASIC',
  'BASIS', 'BEACH', 'BEAST', 'BEGIN', 'BEING', 'BELOW', 'BENCH', 'BIRTH', 'BLACK', 'BLADE',
  'BLAME', 'BLANK', 'BLAST', 'BLAZE', 'BLESS', 'BLIND', 'BLOCK', 'BLOOD', 'BLOOM', 'BLOWN',
  'BOARD', 'BOAST', 'BOOST', 'BOUND', 'BRAIN', 'BRAND', 'BRAVE', 'BREAD', 'BREAK', 'BRICK',
  'BRIDE', 'BRIEF', 'BRING', 'BRISK', 'BROAD', 'BROWN', 'BRUSH', 'BUILD', 'BUILT', 'BUNCH',
  'BURST', 'CABIN', 'CABLE', 'CALIF', 'CAMEL', 'CANAL', 'CANDY', 'CARGO', 'CARRY', 'CARVE',
  'CATCH', 'CAUSE', 'CHAIN', 'CHAIR', 'CHALK', 'CHAMP', 'CHART', 'CHASE', 'CHEAP', 'CHECK',
  'CHEST', 'CHIEF', 'CHILD', 'CHILI', 'CHINA', 'CHOIR', 'CHORD', 'CIVIL', 'CLAIM', 'CLASH',
  'CLASS', 'CLEAN', 'CLEAR', 'CLERK', 'CLICK', 'CLIFF', 'CLIMB', 'CLOCK', 'CLOSE', 'CLOTH',
  'CLOUD', 'COACH', 'COAST', 'CORAL', 'COUNT', 'COURT', 'COVER', 'CRAFT', 'CRANE', 'CRASH',
  'CRAWL', 'CRAZY', 'CREAM', 'CREEK', 'CREST', 'CRIME', 'CRISP', 'CROSS', 'CROWD', 'CROWN',
  'CRUSH', 'CURVE', 'CYCLE', 'DAILY', 'DANCE', 'DEATH', 'DEBUT', 'DELAY', 'DELTA', 'DENSE',
  'DEPTH', 'DEVIL', 'DIARY', 'DIRTY', 'DISCO', 'DITCH', 'DIVER', 'DODGE', 'DOUBT', 'DOUGH',
  'DRAFT', 'DRAIN', 'DRAMA', 'DREAM', 'DRESS', 'DRIFT', 'DRILL', 'DRINK', 'DRIVE', 'DROWN',
  'EAGER', 'EAGLE', 'EARLY', 'EARTH', 'EIGHT', 'ELBOW', 'ELDER', 'ELECT', 'ELITE', 'EMPTY',
  'ENEMY', 'ENJOY', 'ENTER', 'ENTRY', 'EQUAL', 'EQUIP', 'ERROR', 'ESSAY', 'EVENT', 'EVERY',
  'EXACT', 'EXCEL', 'EXIST', 'EXTRA', 'FAINT', 'FAITH', 'FALSE', 'FANCY', 'FAULT', 'FAVOR',
  'FEAST', 'FIBER', 'FIELD', 'FIFTH', 'FIFTY', 'FIGHT', 'FINAL', 'FIRST', 'FLAME', 'FLASH',
  'FLEET', 'FLESH', 'FLIGHT', 'FLOAT', 'FLOCK', 'FLOOD', 'FLOOR', 'FLOUR', 'FLUTE', 'FOCUS',
  'FORCE', 'FORGE', 'FORTH', 'FORTY', 'FORUM', 'FOUND', 'FRAME', 'FRESH', 'FRONT', 'FROST',
  'FRUIT', 'GIANT', 'GIVEN', 'GLADE', 'GLASS', 'GLOBE', 'GLORY', 'GLOVE', 'GRACE', 'GRADE',
  'GRAIN', 'GRAND', 'GRAPE', 'GRAPH', 'GRASP', 'GRASS', 'GRAVE', 'GREAT', 'GREET', 'GRIEF',
  'GRILL', 'GRIND', 'GROSS', 'GROUP', 'GROVE', 'GUARD', 'GUESS', 'GUEST', 'GUIDE', 'HABIT',
  'HAPPY', 'HARSH', 'HAVEN', 'HEART', 'HEAVY', 'HEDGE', 'HELLO', 'HONEY', 'HONOR', 'HORSE',
  'HOTEL', 'HOUSE', 'HUMAN', 'HUMOR', 'HURRY', 'IMAGE', 'INDEX', 'INNER', 'INPUT', 'IRONY',
  'ISSUE', 'JEWEL', 'JOINT', 'JUDGE', 'JUICE', 'KNIFE', 'KNOCK', 'LABEL', 'LABOR', 'LARGE',
  'LASER', 'LATER', 'LAUGH', 'LAYER', 'LEARN', 'LEASE', 'LEAST', 'LEAVE', 'LEGAL', 'LEMON',
  'LEVEL', 'LIGHT', 'LIMIT', 'LINEN', 'LIVER', 'LOCAL', 'LODGE', 'LOGIC', 'LOVER', 'LOWER',
  'LOYAL', 'LUCKY', 'LUNCH', 'MAGIC', 'MAJOR', 'MAKER', 'MANGO', 'MAPLE', 'MARCH', 'MATCH',
  'MAYOR', 'MEDAL', 'MEDIA', 'MERIT', 'METAL', 'MICRO', 'MIDST', 'MIGHT', 'MINOR', 'MODEL',
  'MONEY', 'MONTH', 'MORAL', 'MOTOR', 'MOUNT', 'MOUSE', 'MOUTH', 'MOVIE', 'MUSIC', 'NAIVE',
  'NERVE', 'NIGHT', 'NOBLE', 'NOISE', 'NORTH', 'NOTED', 'NOVEL', 'NURSE', 'OASIS', 'OCEAN',
  'OFFER', 'OFTEN', 'OLIVE', 'ONSET', 'OPERA', 'ORBIT', 'ORDER', 'ORGAN', 'OTHER', 'OUGHT',
  'OUTER', 'OWNER', 'OXIDE', 'PAINT', 'PANEL', 'PANIC', 'PAPER', 'PARTY', 'PASTA', 'PATCH',
  'PAUSE', 'PEACE', 'PEACH', 'PEARL', 'PHASE', 'PIANO', 'PILOT', 'PINCH', 'PITCH', 'PIVOT',
  'PIZZA', 'PLACE', 'PLAIN', 'PLANE', 'PLANT', 'PLATE', 'PLAZA', 'POINT', 'POLAR', 'PORCH',
  'POUND', 'POWER', 'PRESS', 'PRICE', 'PRIDE', 'PRIME', 'PRINT', 'PRIZE', 'PROBE', 'PROUD',
  'PROVE', 'PULSE', 'PUPIL', 'QUEEN', 'QUEST', 'QUICK', 'QUIET', 'QUITE', 'RADAR', 'RADIO',
  'RAISE', 'RALLY', 'RANCH', 'RANGE', 'RAPID', 'RATIO', 'REACH', 'REACT', 'READY', 'REALM',
  'REBEL', 'RELAX', 'REPLY', 'RIDGE', 'RIGHT', 'RIVAL', 'RIVER', 'ROBIN', 'ROBOT', 'ROCKY',
  'ROUGH', 'ROUND', 'ROUTE', 'ROYAL', 'RULER', 'RURAL', 'SALAD', 'SAUCE', 'SCALE', 'SCENE',
  'SCENT', 'SCOPE', 'SCORE', 'SCOUT', 'SHADE', 'SHAFT', 'SHAKE', 'SHALL', 'SHAME', 'SHAPE',
  'SHARE', 'SHARP', 'SHIFT', 'SHINE', 'SHIRT', 'SHOCK', 'SHORE', 'SHORT', 'SHOUT', 'SIGHT',
  'SKILL', 'SKIRT', 'SKULL', 'SLATE', 'SLEEP', 'SLICE', 'SLIDE', 'SMART', 'SMELL', 'SMILE',
  'SMOKE', 'SNACK', 'SNAKE', 'SOLAR', 'SOLID', 'SOLVE', 'SOUND', 'SOUTH', 'SPACE', 'SPARK',
  'SPEAK', 'SPEAR', 'SPEED', 'SPELL', 'SPEND', 'SPICE', 'SPILL', 'SPINE', 'SPLIT', 'SPOKE',
  'SPORT', 'STAFF', 'STAGE', 'STAIN', 'STAIR', 'STAKE', 'STAND', 'STARE', 'START', 'STATE',
  'STEAM', 'STEEL', 'STEEP', 'STEER', 'STICK', 'STILL', 'STOCK', 'STONE', 'STORE', 'STORM',
  'STORY', 'STRAP', 'STRAW', 'STRIP', 'STUDY', 'STUFF', 'STYLE', 'SUGAR', 'SUITE', 'SUNNY',
  'SUPER', 'SURGE', 'SWEET', 'SWIFT', 'SWING', 'SWORD', 'TABLE', 'TASTE', 'TEACH', 'THEME',
  'THICK', 'THING', 'THINK', 'THIRD', 'THORN', 'TIGER', 'TITLE', 'TODAY', 'TOOTH', 'TOPIC',
  'TOTAL', 'TOUCH', 'TOUGH', 'TOWER', 'TRACE', 'TRACK', 'TRADE', 'TRAIL', 'TRAIN', 'TRAIT',
  'TREAT', 'TREND', 'TRIAL', 'TRIBE', 'TRICK', 'TROOP', 'TRUCK', 'TRULY', 'TRUNK', 'TRUST',
  'TRUTH', 'TULIP', 'TWICE', 'TWIST', 'UNCLE', 'UNDER', 'UNION', 'UNITE', 'UNITY', 'UPPER',
  'UPSET', 'URBAN', 'USAGE', 'VALID', 'VALUE', 'VALVE', 'VAPOR', 'VAULT', 'VENUE', 'VERSE',
  'VIDEO', 'VIGOR', 'VIRUS', 'VISIT', 'VITAL', 'VOICE', 'VOTER', 'WAGON', 'WASTE', 'WATCH',
  'WATER', 'WAVE', 'WHEAT', 'WHEEL', 'WHERE', 'WHICH', 'WHILE', 'WHITE', 'WHOLE', 'WIDOW',
  'WIDTH', 'WINDY', 'WOMAN', 'WORLD', 'WORRY', 'WORSE', 'WORTH', 'WOULD', 'WOUND', 'WRIST',
  'WRITE', 'WRONG', 'YACHT', 'YIELD', 'YOUNG', 'YOUTH', 'ZEBRA'
].filter(w => w.length === 5);

// Set for fast lookup of valid 5-letter words
export const VALID_WORD_SET: Set<string> = new Set(WORD_LIST);

/**
 * Deterministically check if a given word is a valid 5-letter alphabetic word.
 */
export function isValid5LetterWord(word: string): boolean {
  if (!word || typeof word !== 'string') return false;
  const upper = word.trim().toUpperCase();
  return upper.length === 5 && /^[A-Z]{5}$/.test(upper);
}

/**
 * Selects count unique words randomly from the curated word list.
 */
export function getRandomSolutionWords(count = 5, difficulty?: Difficulty): string[] {
  const pool = difficulty ? dictionary.filter(entry => entry.difficulty === difficulty.toLowerCase()).map(entry => entry.word) : WORD_LIST;
  if (count > pool.length) {
    throw new Error(`Cannot select ${count} words from a list of ${pool.length}`);
  }
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}
