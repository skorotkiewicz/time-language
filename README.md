# Time Language

Time Language is an original constructed language for recording events and talking about them. The Preact app includes a two-way translator, six lessons with quizzes, a searchable lexicon, and a script key.

Run `bun install` and `bun run dev` to open the app locally. Use `bun run test` for the translation tests and `bun run build` for a static build. Translation runs in the browser. The app stores lesson progress in that browser.

## Read and write

Read from left to right with spaces between words. The script uses an original glyph for each Latin letter and a single dotted glyph for each time marker. Add one repeat tick per extra copy of a letter. For example, `avii` ends with the glyph for `i` and one tick. The translator also reads the older spelling with both `i` glyphs.

The script has ten decimal numeral glyphs. Zero is a diamond. An upright stroke adds one and a second horizontal bar adds five, a pattern inspired by the additive use of five in Toki Pona. A number word such as `tri` (three) and the digit `3` share a glyph. Translating from glyphs renders the quantity as digits. Punctuation and decimal points keep their usual forms. [Toki Pona on numbers](https://tokipona.org/clarifying)

You can paste script text into the translator or enter it with the glyph keyboard. Latin spelling is the portable form because the glyphs need the bundled Time Script font to display.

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

## Train a semantic translator

Open the [checked-in notebook](ml/time-language-lora.ipynb) in Colab and select a GPU runtime. To regenerate it, run `python scripts/build-colab-notebook.py` from the repository root. The notebook starts from pretrained Qwen3-0.6B weights and trains a fresh LoRA adapter. For a smaller comparison, it also supports Qwen2.5-0.5B-Instruct.

The model rewrites English into wording the current translator supports. For example, “Yesterday, we recalled the past” becomes “We remembered the past yesterday.” The existing translator then produces `esh ni mer li esha eshi.` The model can also return `UNSUPPORTED` when the vocabulary or grammar cannot express the source meaning.

The notebook trains strict and gist rewriting with separate prompts and reports scores for each. Gist mode allows approximate wording when the grammar cannot express all the details. The local CLI retries with the gist prompt when a strict rewrite fails and labels approximate results. Use `--strict` to skip that retry.

The notebook builds train, validation, and test JSONL files, compares the rules and both model versions on held-out examples, and downloads a ZIP with the adapter, tokenizer, both prompts, data, and scores. The prepared data can also be downloaded before training.

The generator embeds the current grammar, lexicon, and [dataset generator](ml/prepare-dataset.mjs), so the notebook runs as a single file. Rerun the same command after changing those sources. To inspect the generated data locally, run `node ml/prepare-dataset.mjs > time-language-data.json`.

## Use the local model in the web app

In the Python environment used for the LoRA CLI, install `fastapi` and `uvicorn` if needed. Start the server from the repo root.

```sh
python scripts/serve-api.py
```

In another terminal, run `bun run dev` and open the URL Vite prints. The web app tries its grammar first. For English it cannot parse, it checks the local API and shows a model translation if one is available. The grammar handles both directions when the model server is offline. Gist translations are labeled approximate.

The server loads the base from `ml/data-3-0.6b` and the extracted training bundle from `ml/time-language-lora`. Use `--base` and `--run` for other locations. The default API base URL is `http://127.0.0.1:8000/v1` and the model ID is `time-language`. It supports model discovery and non-streaming text chat completions. A completion translates the latest user message into Time Language.

```sh
curl http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{"model":"time-language","messages":[{"role":"user","content":"I think we need to go shoping"}]}'
```

If you change the API port with `--port`, set `TIME_LANGUAGE_API_URL` to the corresponding server origin when launching Vite.

## Where the dots came from

The two reference images show repeated circles, ticks, and other geometric shapes, with dots both inside and beside them. Cisco's in-story decipherment in “The Flash Reborn” yields a line of English. Sherloque reads another line in “What's Past Is Prologue.” The available references give too few reliable symbol-to-text pairs for a verified glyph key. A dot stack between two shapes could separate them or belong to one of them. The screenshots alone leave that question open. A fan discussion suggested that dots might mark tense. The one-, two-, and three-dot assignments in this app are original. [The Flash Reborn transcript](https://www.springfieldspringfield.co.uk/view_episode_scripts.php?episode=s04e01&tv-show=the-flash-2014) · [What's Past Is Prologue recap](https://comicbook.com/dc/news/the-flash-episode-100-whats-past-is-prologue-ending-thawne-nora/) · [Fan discussion](https://www.reddit.com/r/FlashTV/comments/bqf2ra/speed_force_runes_language/)

The script font can be rebuilt with `python scripts/build-script-font.py` using FontTools with WOFF2 support.

```sh
python -m venv .venv
source .venv/bin/activate
pip install torch transformers fastapi uvicorn pydantic peft --extra-index-url https://download.pytorch.org/whl/cpu
python scripts/translate-with-lora.py "Yesterday, we recalled the past."

python scripts/serve-api.py --host 0.0.0.0 --port 8080
TIME_LANGUAGE_API_URL=http://127.0.0.1:8080 bun run dev
```
