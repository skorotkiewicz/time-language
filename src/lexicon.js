const nouns = [
  ['ora', 'time'], ['esha', 'past'], ['avia', 'future'], ['enura', 'present'],
  ['linora', 'timeline'], ['mera', 'memory', 'memories'], ['hora', 'hour'],
  ['vora', 'moment'], ['mina', 'minute'], ['sek', 'second'], ['dai', 'day'],
  ['nox', 'night'], ['yera', 'year'], ['sela', 'word'], ['toma', 'book'],
  ['sira', 'letter'], ['kela', 'question'], ['nara', 'friend'], ['lina', 'child', 'children'],
  ['mara', 'mother'], ['pater', 'father'], ['sava', 'family', 'families'],
  ['doma', 'house'], ['urba', 'city', 'cities'], ['riva', 'river'],
  ['mana', 'hand'], ['kora', 'heart'], ['luma', 'light'], ['sola', 'sun'],
  ['muna', 'moon'], ['sidal', 'star'], ['aer', 'sky', 'skies'], ['vada', 'water'],
  ['tera', 'earth'], ['sova', 'world'], ['vaya', 'road'], ['porta', 'door'],
  ['fira', 'fire'], ['aura', 'wind'], ['lumaq', 'flash', 'flashes'],
  ['sena', 'story', 'stories'], ['del', 'dream'], ['veska', 'voice'],
  ['vendra', 'journey'], ['resh', 'change'], ['vela', 'wave'], ['dorin', 'clock'],
  ['talan', 'table'], ['mira', 'mirror'], ['arka', 'room'], ['lavi', 'life', 'lives'],
  ['zora', 'name'], ['lor', 'work'], ['mela', 'food'], ['vesta', 'key'],
].map(([time, english, plural = english + 's']) => ({ time, english, plural, type: 'Nouns' }))

const verbs = [
  ['vel', 'flow'], ['sir', 'see', 'saw', 'seeing', 'sees'],
  ['mer', 'remember'], ['lun', 'hear', 'heard'], ['fen', 'find', 'found'],
  ['tek', 'write', 'wrote', 'writing'], ['rik', 'run', 'ran', 'running'],
  ['ven', 'come', 'came', 'coming'], ['gan', 'go', 'went', 'going', 'goes'],
  ['sil', 'be'], ['hal', 'have', 'had', 'having', 'has'],
  ['len', 'learn', 'learned'], ['lex', 'read', 'read'], ['var', 'speak', 'spoke'],
  ['par', 'say', 'said'], ['renk', 'know', 'knew'], ['kel', 'ask'],
  ['sal', 'help'], ['vok', 'call'], ['fal', 'fall', 'fell'],
  ['lev', 'rise', 'rose', 'rising'], ['tir', 'move', 'moved', 'moving'],
  ['erl', 'begin', 'began', 'beginning'], ['fin', 'end'], ['tan', 'wait'],
  ['zor', 'change', 'changed', 'changing'], ['kar', 'make', 'made', 'making'],
  ['senk', 'send', 'sent'], ['ris', 'return'], ['eshk', 'forget', 'forgot', 'forgetting'],
  ['amor', 'love', 'loved', 'loving'], ['mav', 'want'], ['ner', 'need'],
  ['tav', 'take', 'took', 'taking'], ['don', 'give', 'gave', 'giving'],
  ['ret', 'keep', 'kept'], ['sav', 'save', 'saved', 'saving'], ['vor', 'live', 'lived', 'living'],
  ['dek', 'open'], ['shut', 'close', 'closed', 'closing'], ['zorv', 'turn'],
  ['dor', 'walk'], ['suv', 'sleep', 'slept'], ['mel', 'eat', 'ate'],
  ['vad', 'drink', 'drank'], ['pel', 'play'], ['tral', 'travel', 'traveled', 'traveling'],
].map(([time, english, past = english + 'ed', ongoing = english + 'ing', third = english + 's']) => ({
  time, english, past, ongoing, third, type: 'Verbs',
}))

const modifiers = [
  ['sen', 'old'], ['nova', 'new'], ['shen', 'quiet'], ['vesa', 'ready'],
  ['fel', 'happy'], ['leno', 'slow'], ['rapi', 'fast'], ['sovi', 'small'],
  ['gron', 'big'], ['nela', 'near'], ['terael', 'far'], ['sura', 'good'],
  ['dura', 'bad'], ['difi', 'different'], ['sami', 'same'], ['lumin', 'bright'],
  ['omra', 'dark'], ['terafo', 'possible'], ['fexa', 'malleable'], ['fera', 'free'],
  ['tava', 'tired'], ['shal', 'safe'], ['velaen', 'strong'],
].map(([time, english]) => ({ time, english, type: 'Adjectives' }))

export const pronouns = [
  ['mi', 'I', 'me', 'my', 'am', 'was'], ['ti', 'you', 'you', 'your', 'are', 'were'],
  ['sa', 'he', 'him', 'his', 'is', 'was'], ['se', 'she', 'her', 'her', 'is', 'was'],
  ['lo', 'it', 'it', 'its', 'is', 'was'], ['ni', 'we', 'us', 'our', 'are', 'were'],
  ['ve', 'they', 'them', 'their', 'are', 'were'],
].map(([time, english, object, possessive, presentBe, pastBe]) => ({
  time, english, object, possessive, presentBe, pastBe, type: 'Pronouns',
}))

const smallWords = [
  ['esh', 'past tense', 'Grammar'], ['enu', 'present tense', 'Grammar'],
  ['avi', 'future tense', 'Grammar'], ['dur', 'ongoing action', 'Grammar'],
  ['na', 'not', 'Grammar'], ['li', 'the', 'Grammar'], ['en', 'a / an', 'Grammar'],
  ['di', 'this', 'Grammar'], ['da', 'that', 'Grammar'], ['za', 'name marker', 'Grammar'],
  ['ka', 'yes/no question', 'Questions'], ['ma', 'what', 'Questions'],
  ['kai', 'where', 'Questions'], ['korae', 'when', 'Questions'], ['sai', 'how', 'Questions'],
  ['vei', 'why', 'Questions'], ['sha', 'who', 'Questions'],
  ['ren', 'forward', 'Adverbs'], ['rev', 'backward', 'Adverbs'], ['noi', 'now', 'Adverbs'],
  ['eshi', 'yesterday', 'Adverbs'], ['avii', 'tomorrow', 'Adverbs'],
  ['enui', 'today', 'Adverbs'], ['heri', 'here', 'Adverbs'], ['thar', 'there', 'Adverbs'],
  ['domi', 'home', 'Adverbs'], ['sorin', 'soon', 'Adverbs'], ['alom', 'always', 'Adverbs'],
  ['rapin', 'quickly', 'Adverbs'], ['lenon', 'slowly', 'Adverbs'], ['eta', 'again', 'Adverbs'],
  ['in', 'in', 'Prepositions'], ['to', 'to', 'Prepositions'], ['av', 'from', 'Prepositions'],
  ['kun', 'with', 'Prepositions'], ['at', 'at', 'Prepositions'], ['sur', 'on', 'Prepositions'],
  ['per', 'for', 'Prepositions'], ['eshan', 'before', 'Prepositions'], ['vian', 'after', 'Prepositions'],
  ['an', 'and', 'Conjunctions'], ['dar', 'but', 'Conjunctions'],
  ['or', 'or', 'Conjunctions'], ['zin', 'because', 'Conjunctions'],
  ['un', 'one', 'Numbers'], ['du', 'two', 'Numbers'], ['tri', 'three', 'Numbers'],
  ['kat', 'four', 'Numbers'], ['pen', 'five', 'Numbers'], ['ses', 'six', 'Numbers'],
  ['sep', 'seven', 'Numbers'], ['okt', 'eight', 'Numbers'], ['nev', 'nine', 'Numbers'],
  ['dekai', 'ten', 'Numbers'], ['nul', 'zero', 'Numbers'],
  ['selae', 'hello', 'Greetings'], ['lirai', 'goodbye', 'Greetings'],
  ['vesai', 'thank you', 'Greetings'], ['ena', 'yes', 'Greetings'], ['nava', 'no', 'Greetings'],
].map(([time, english, type]) => ({ time, english, type }))

export const lexicon = [...nouns, ...verbs, ...modifiers, ...pronouns, ...smallWords]
export const verbByTime = new Map(verbs.map((verb) => [verb.time, verb]))
export const nounByTime = new Map(nouns.map((noun) => [noun.time, noun]))
