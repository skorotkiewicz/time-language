"""Load a reusable local Time Language rewriter."""

import json
from pathlib import Path
import shutil
import subprocess


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_BASE = ROOT / "ml/data-3-0.6b"
DEFAULT_RUN = ROOT / "ml/time-language-lora"
MAX_INPUT_LENGTH = 1000


def translate_with_rewriter(english, rewrite, validate, *, strict=False):
    sentence = rewrite(english, "strict")
    result = validate(sentence)
    if strict or result["status"] == "ok":
        return "strict", sentence, result

    sentence = rewrite(english, "gist")
    return "gist", sentence, validate(sentence)


class LocalTranslator:
    def __init__(self, base=DEFAULT_BASE, run=DEFAULT_RUN):
        self.node = shutil.which("node")
        if not self.node:
            raise RuntimeError("Node.js is required to run the Time Language grammar engine.")
        self.grammar = run / "runtime/ml/prepare-dataset.mjs"
        if not self.grammar.is_file():
            raise FileNotFoundError(f"Grammar engine missing from the training bundle: {self.grammar}")
        data = run / "dataset"
        gist = data / "gist-prompt.txt"
        self.prompts = {
            "strict": (data / "system-prompt.txt").read_text(encoding="utf-8"),
            "gist": gist.read_text(encoding="utf-8") if gist.is_file() else subprocess.check_output(
                [self.node, str(ROOT / "ml/prepare-dataset.mjs"), "--gist-prompt"], encoding="utf-8",
            ),
        }

        import torch
        from peft import PeftModel
        from transformers import AutoModelForCausalLM, AutoTokenizer, GenerationConfig

        adapter = run / "adapter"
        self.torch = torch
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        dtype = torch.float16 if self.device == "cuda" else torch.bfloat16
        self.tokenizer = AutoTokenizer.from_pretrained(adapter, local_files_only=True)
        model = AutoModelForCausalLM.from_pretrained(base, dtype=dtype, local_files_only=True)
        model.generation_config = GenerationConfig(
            do_sample=False,
            max_new_tokens=64,
            use_cache=True,
            eos_token_id=self.tokenizer.eos_token_id,
            pad_token_id=self.tokenizer.pad_token_id,
        )
        self.model = PeftModel.from_pretrained(model, adapter, local_files_only=True).to(self.device).eval()

    def rewrite(self, english, mode):
        # Keep delimiter handling in sync with the notebook.
        sentence = english.strip().replace("<|", "‹|").replace("|>", "|›")
        messages = [
            {"role": "system", "content": self.prompts[mode]},
            {"role": "user", "content": sentence},
        ]
        inputs = self.tokenizer.apply_chat_template(
            messages, tokenize=True, add_generation_prompt=True, enable_thinking=False,
            return_dict=True, return_tensors="pt",
        ).to(self.device)
        with self.torch.inference_mode():
            output = self.model.generate(
                input_ids=inputs["input_ids"], attention_mask=inputs["attention_mask"],
            )
        return self.tokenizer.decode(
            output[0, inputs["input_ids"].shape[1]:], skip_special_tokens=True,
        ).strip()

    def validate(self, sentence):
        result = subprocess.run(
            [self.node, str(self.grammar), "--translate"],
            input=json.dumps([sentence]), capture_output=True, text=True, encoding="utf-8", check=True,
        )
        return json.loads(result.stdout)[0]

    def translate(self, english, *, strict=False):
        return translate_with_rewriter(english, self.rewrite, self.validate, strict=strict)
