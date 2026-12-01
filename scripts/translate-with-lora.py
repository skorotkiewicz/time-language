"""Translate English with a local Qwen base model and a Time Language adapter."""

import argparse
from pathlib import Path

from time_language_model import DEFAULT_BASE, DEFAULT_RUN, LocalTranslator


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("english", help="English sentence to translate")
    parser.add_argument("--base", type=Path, default=DEFAULT_BASE)
    parser.add_argument("--run", type=Path, default=DEFAULT_RUN)
    parser.add_argument("--strict", action="store_true", help="skip the approximate gist retry")
    args = parser.parse_args()

    translator = LocalTranslator(args.base, args.run)
    mode, sentence, translation = translator.translate(args.english, strict=args.strict)
    label = "Rewrite" if mode == "strict" else "Approximate rewrite"
    print(f"{label}: {sentence}")
    if translation["status"] == "ok":
        print(f"Time Language: {translation['time']}")
        return 0
    print(f"Translation status: {translation['status']}")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
