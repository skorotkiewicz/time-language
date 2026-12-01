"""Save a standalone Time Language checkpoint from a local Qwen base and LoRA adapter."""

import argparse
from pathlib import Path
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", type=Path, default=ROOT / "ml/data-3-0.6b")
    parser.add_argument("--adapter", type=Path, default=ROOT / "ml/time-language-lora/adapter")
    parser.add_argument("--output", type=Path, default=ROOT / "ml/time-language-merged")
    args = parser.parse_args()

    if args.output.exists() or args.output.is_symlink():
        parser.error(f"output already exists: {args.output}")
    for path in (args.base, args.adapter):
        if not path.is_dir():
            parser.error(f"model directory not found: {path}")

    import torch
    from peft import PeftModel
    from transformers import AutoModelForCausalLM, AutoTokenizer

    base = AutoModelForCausalLM.from_pretrained(
        args.base, dtype=torch.float16, local_files_only=True,
    )
    model = PeftModel.from_pretrained(base, args.adapter, local_files_only=True)
    with torch.inference_mode():
        merged = model.merge_and_unload(safe_merge=True)

    tokenizer = AutoTokenizer.from_pretrained(args.adapter, local_files_only=True)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=args.output.parent, prefix=".merge-") as directory:
        checkpoint = Path(directory) / "checkpoint"
        merged.save_pretrained(checkpoint, safe_serialization=True)
        tokenizer.save_pretrained(checkpoint)
        checkpoint.rename(args.output)

    print(f"Saved merged checkpoint to {args.output}")


if __name__ == "__main__":
    main()
