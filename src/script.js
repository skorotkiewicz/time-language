export const alphabet = 'abcdefghijklmnopqrstuvwxyz'
export const digits = '0123456789'
export const repeatMark = '\uE023'
export const numberWords = ['nul', 'un', 'du', 'tri', 'kat', 'pen', 'ses', 'sep', 'okt', 'nev', 'dekai']
export const timeSigns = [
  { word: 'esh', label: 'Past', dots: 1 },
  { word: 'enu', label: 'Present', dots: 2 },
  { word: 'avi', label: 'Future', dots: 3 },
]

const firstLetter = 0xe000
const firstSign = 0xe020
const firstDigit = 0xe030
const signByWord = new Map(timeSigns.map(({ word }, i) => [word, String.fromCharCode(firstSign + i)]))
const wordBySign = new Map(Array.from(signByWord, ([word, sign]) => [sign, word]))
const numberByWord = new Map(numberWords.map((word, value) => [word, String(value)]))

function encodeLetters(text) {
  return text.replace(/([a-z])\1*/g, (letters, letter) =>
    String.fromCharCode(firstLetter + alphabet.indexOf(letter)) + repeatMark.repeat(letters.length - 1),
  )
}

function encodeDigits(text) {
  return text.replace(/[0-9]/g, (digit) => String.fromCharCode(firstDigit + Number(digit)))
}

export function toScript(text) {
  return text.replace(/(\bza\s+)?([a-z]+)|([0-9]+)/gi, (segment, nameMarker, word, numeral) => {
    if (numeral) return encodeDigits(numeral)
    if (nameMarker) return encodeLetters(segment)
    const value = numberByWord.get(word)
    if (value !== undefined) return encodeDigits(value)
    return signByWord.get(word) ?? encodeLetters(segment)
  })
}

export function fromScript(text) {
  return text.replace(/([\uE000-\uE019])(\uE023*)|[\uE020-\uE022\uE030-\uE039]/g, (segment, letter, ticks) => {
    if (letter) return alphabet[letter.charCodeAt(0) - firstLetter].repeat(1 + ticks.length)
    return wordBySign.get(segment) ?? digits[segment.charCodeAt(0) - firstDigit]
  })
}
