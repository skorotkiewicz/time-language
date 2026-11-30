export const examples = [
  'Time flows forward.',
  'I will see you.',
  'We remember the past.',
  'Did you hear me?',
  'The timeline is malleable.',
]

export const lessons = [
  {
    title: 'Read the script',
    intro: 'Read from left to right. Spaces separate words. Most glyphs write one letter, so you can switch between the script and Latin spelling as you practice.',
    notes: [
      'Vowels have steady sounds. Say a as in father, e as in bed, i as in machine, o as in go, and u as in rule.',
      'Say sh as in ship. In borrowed names, use the usual pronunciation of the name.',
    ],
    examples: [['ora', 'time'], ['sela', 'word'], ['sira', 'letter']],
    quiz: { prompt: 'In which direction do you read the script?', choices: ['Left to right', 'Right to left', 'From the center outward'], answer: 0 },
  },
  {
    title: 'Build a sentence',
    intro: 'Start with the subject, then the verb, then the object. The verb keeps the same form for every subject. The article li means “the” and en means “a” or “an.”',
    notes: [
      'mi means I or me. ti means you. ni means we or us.',
      'Use sil for “be,” including with descriptions and locations.',
    ],
    examples: [['mi sir ti.', 'I see you.'], ['ni mer li esha.', 'We remember the past.'], ['se sil vesa.', 'She is ready.']],
    quiz: { prompt: 'How do you write “I see you”?', choices: ['ti sir mi', 'mi sir ti', 'mi ti sir'], answer: 1 },
  },
  {
    title: 'Mark time with dots',
    intro: 'Put time at the beginning of a clause. Use esh for past, enu for explicit present, and avi for future. An unmarked clause also means present and is the translator’s default.',
    notes: [
      'The script writes each time marker as a ring with a row of dots. Count one for past, two for present, and three for future.',
      'Put dur immediately before the verb for an ongoing action.',
    ],
    examples: [['esh mi tek.', 'I wrote.'], ['enu mi tek.', 'I write.'], ['avi mi tek.', 'I will write.'], ['mi dur tek.', 'I am writing.']],
    quiz: { prompt: 'What does a time sign with three dots mean?', choices: ['Past', 'Present', 'Future'], answer: 2 },
  },
  {
    title: 'Ask and negate',
    intro: 'Put na before the verb to negate a clause. If you also use dur, put na first. End a yes/no question with ka.',
    notes: [
      'Use ma for “what,” kai for “where,” korae for “when,” sai for “how,” and vei for “why.” Put the question word at the end in place of ka.',
      'sha means “who.” When who or what asks about the subject, leave the subject slot empty.',
    ],
    examples: [['esh se na fen li toma.', 'She did not find the book.'], ['esh ti lun mi ka?', 'Did you hear me?'], ['ti dur gan kai?', 'Where are you going?']],
    quiz: { prompt: 'Which word ends a yes/no question?', choices: ['dur', 'ka', 'na'], answer: 1 },
  },
  {
    title: 'Describe people and things',
    intro: 'Add -i to a noun for plural. Put numbers before the noun and adjectives after it. Use a possessive pronoun with -s in the article slot.',
    notes: [
      'Place words such as in or kun (“with”) and their noun phrases after the main verb and its object.',
      'Write a name with za followed by its Latin spelling. In the English translator, prefix a single name with @.',
    ],
    examples: [['tri sela-i nova', 'Three new words'], ['mi-s doma', 'My house'], ['mi gan kun za alex.', 'I go with @Alex.']],
    quiz: { prompt: 'Where does nova (“new”) go in “three new words”?', choices: ['After the noun', 'Before the number', 'Between the number and the noun'], answer: 0 },
  },
  {
    title: 'Connect ideas',
    intro: 'Join complete clauses with an (and), dar (but), or (or), or zin (because). Each clause carries its own time and subject.',
    notes: [
      'Use English clauses with the same structure when you translate. Each clause needs its own subject and verb.',
      'You can look up single words and noun phrases in the translator, or browse all entries in the lexicon.',
    ],
    examples: [['esh mi sir li sola, an esh ti sir li muna.', 'I saw the sun, and you saw the moon.'], ['mi tan zin se dur tek.', 'I wait because she is writing.']],
    quiz: { prompt: 'Which word joins two clauses with the meaning “because”?', choices: ['dar', 'an', 'zin'], answer: 2 },
  },
]
