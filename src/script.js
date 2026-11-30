export const alphabet = 'abcdefghijklmnopqrstuvwxyz'
export const timeSigns = [
  { word: 'esh', label: 'Past', dots: 1 },
  { word: 'enu', label: 'Present', dots: 2 },
  { word: 'avi', label: 'Future', dots: 3 },
]

const firstLetter = 0xe000
const firstSign = 0xe020
const signByWord = new Map(timeSigns.map(({ word }, i) => [word, String.fromCharCode(firstSign + i)]))
const wordBySign = new Map(Array.from(signByWord, ([word, sign]) => [sign, word]))

function encodeLetters(text) {
  return text.replace(/[a-z]/g, (letter) =>
    String.fromCharCode(firstLetter + alphabet.indexOf(letter)),
  )
}

export function toScript(text) {
  return text.replace(/(\bza\s+)?([a-z]+)/gi, (segment, nameMarker, word) =>
    (!nameMarker && signByWord.get(word)) || encodeLetters(segment),
  )
}

export function fromScript(text) {
  return text.replace(/[\uE000-\uE019\uE020-\uE022]/g, (char) =>
    wordBySign.get(char) ?? alphabet[char.charCodeAt(0) - firstLetter],
  )
}
