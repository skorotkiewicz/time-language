# Time Language

Time Language is an original constructed language for recording events and talking about them. The Preact app includes a two-way translator, six lessons with quizzes, a searchable lexicon, and a script key.

Run `bun install` and `bun run dev` to open the app locally. Use `bun run test` for the translation tests and `bun run build` for a static build. Translation runs in the browser. The app stores lesson progress in that browser.

## Read and write

Read from left to right with spaces between words. The script uses an original glyph for each Latin letter and a single dotted glyph for each time marker. Digits and punctuation use their usual forms. You can paste script text into the translator or enter it with the glyph keyboard. Latin spelling is the portable form because the glyphs need the bundled Time Script font to display.

| Time | Marker | Dots | Example |
| --- | --- | --- | --- |
| Past | `esh` | 1 | `esh mi tek.` · I wrote. |
| Present | `enu` | 2 | `enu mi tek.` · I write. |
| Future | `avi` | 3 | `avi mi tek.` · I will write. |

The dots sit on the right of the ring. Their count marks tense. The present marker is optional. The translator leaves it out when translating English into Time Language.

## Compose a sentence

Follow this order when the clause uses all its parts.

```text
[time] subject [na] [dur] verb [object or description] [modifiers] [question]
```

- A verb keeps the same form for every subject and tense. `sil` means “be.” `dur` marks ongoing action and `na` marks negation. `esh mi na dur tek.` means “I was not writing.”
- Use `li` for “the,” `en` for “a” or “an,” and `-i` for plural. Numbers go before nouns and adjectives follow them. `tri sela-i nova` means “three new words.”
- The pronouns `mi ti sa se lo ni ve` mean I, you, he, she, it, we, and they. The same words can be objects. Add `-s` for a possessive, as in `ni-s doma` for “our house.”
- Mark names with `za`, as in `za alex`. In English input, write a single name as `@Alex`.
- Adverbs and prepositional phrases follow the verb and its object. `mi sal ti in li arka.` means “I help you in the room.”
- End yes/no questions with `ka`. Use `ma` for “what,” `kai` for “where,” `korae` for “when,” `sai` for “how,” `vei` for “why,” and `sha` for “who.” Leave the subject slot empty when asking who or what did something.
- Join complete clauses with `an` (and), `dar` (but), `or` (or), or `zin` (because). Each clause carries its own tense and subject.

The translator covers this grammar and the built-in lexicon. It returns an error for unsupported vocabulary and sentence patterns. Try **The timeline is malleable.**, which translates as `li linora sil fexa.`.

## Where the dots came from

The two reference images show repeated circles, ticks, and other geometric shapes, with dots both inside and beside them. Cisco's in-story decipherment in “The Flash Reborn” yields a line of English. Sherloque reads another line in “What's Past Is Prologue.” The available references give too few reliable symbol-to-text pairs for a verified glyph key. A dot stack between two shapes could separate them or belong to one of them. The screenshots alone leave that question open. A fan discussion suggested that dots might mark tense. The one-, two-, and three-dot assignments in this app are original. [The Flash Reborn transcript](https://www.springfieldspringfield.co.uk/view_episode_scripts.php?episode=s04e01&tv-show=the-flash-2014) · [What's Past Is Prologue recap](https://comicbook.com/dc/news/the-flash-episode-100-whats-past-is-prologue-ending-thawne-nora/) · [Fan discussion](https://www.reddit.com/r/FlashTV/comments/bqf2ra/speed_force_runes_language/)

The script font can be rebuilt with `python scripts/build-script-font.py` using FontTools with WOFF2 support.
