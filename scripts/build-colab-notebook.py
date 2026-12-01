"""Build the self-contained Time Language training notebook."""

import base64
import json
from pathlib import Path
from textwrap import dedent

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'ml' / 'time-language-lora.ipynb'
RUNTIME_PATHS = ('ml/prepare-dataset.mjs', 'src/language.js', 'src/lexicon.js', 'src/script.js')

cells = []


def add(kind, id, source, tags=None):
    text = dedent(source).strip('\n')
    cell = {
        'cell_type': kind,
        'id': id,
        'metadata': {'tags': tags} if tags else {},
        'source': text.splitlines(keepends=True),
    }
    if kind == 'code':
        cell.update(execution_count=None, outputs=[])
    cells.append(cell)


def md(id, source):
    add('markdown', id, source)


def code(id, source, tags=None):
    add('code', id, source, tags)


md('intro', '''
# Fine-tune a semantic translator for Time Language

This notebook teaches a small model to rewrite natural English as English the Time Language translator can parse. The original grammar engine produces the final Time Language. For example, “Yesterday, we recalled the past” becomes “We remembered the past yesterday,” then `esh ni mer li esha eshi.`

Strict examples teach the model to preserve meaning. Gist examples teach it to use familiar words for the main idea when a close translation is unavailable. The same adapter handles both tasks through separate prompts. The exact shopping example is held out for evaluation.

Upload this file to Colab, select a GPU runtime, and run the cells in order. The dataset cells can also run on a CPU. Training starts with pretrained Qwen weights and a fresh LoRA adapter. The last cell downloads the adapter, tokenizer, prepared data, grammar engine, and evaluation results in a ZIP file.

The model can still produce a valid sentence with the wrong meaning. The grammar checker catches unsupported wording, and the evaluation checks how often a prediction matches a held-out reference. The data is synthetic with a small set of handwritten examples. The scores describe this benchmark.

[Colab FAQ](https://research.google.com/colaboratory/faq.html) · [Qwen3 model card](https://huggingface.co/Qwen/Qwen3-0.6B) · [LoRA documentation](https://huggingface.co/docs/peft/package_reference/lora)
''')

code('settings', '''
from pathlib import Path

MODEL_ID = "Qwen/Qwen3-0.6B"
# Smaller comparison: "Qwen/Qwen2.5-0.5B-Instruct"
MODEL_REVISION = "main"  # Resolved to an exact checkpoint commit before loading.
SEED = 42
EPOCHS = 2
TRAIN_BATCH_SIZE = 2
GRADIENT_ACCUMULATION = 8
EVAL_GENERATED = 48
QUICK_RUN = False  # True runs a small training smoke test, useful for checking the runtime.
WORK = Path("time-language-run").resolve()
''')

md('data-intro', '''
## 1. Prepare the data

The generator uses the same lexicon and grammar as the app. It creates strict and gist examples, including inputs the model should decline. It checks every successful target against the grammar. A reference Time Language sentence cannot appear in two splits.
''')

def runtime_snapshot():
    sources = {path: (ROOT / path).read_text(encoding='utf-8') for path in RUNTIME_PATHS}
    payload = json.dumps(sources, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    encoded = base64.b64encode(payload).decode('ascii')
    return '\n'.join([
        '# Embedded dataset builder and grammar engine from this repository.',
        '# Regenerate with python scripts/build-colab-notebook.py.',
        'RUNTIME_SOURCES = (',
        *(f'    "{encoded[i:i + 100]}"' for i in range(0, len(encoded), 100)),
        ')',
    ])


code('snapshot', runtime_snapshot(), tags=['runtime-snapshot'])

code('prepare-data', r'''
import base64
import hashlib
import json
import shutil
import subprocess
import sys
import sysconfig

node = shutil.which("node")
if not node or int(subprocess.check_output([node, "--version"], text=True).split(".")[0][1:]) < 18:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "nodejs-wheel==22.17.0"])
    node = str(Path(sysconfig.get_path("scripts")) / "node")

runtime = WORK / "runtime"
data_dir = WORK / "dataset"
data_dir.mkdir(parents=True, exist_ok=True)
snapshot = base64.b64decode(RUNTIME_SOURCES, validate=True)
for path, source in json.loads(snapshot).items():
    destination = runtime / path
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(source, encoding="utf-8")
(runtime / "package.json").write_text('{"type":"module"}\n', encoding="utf-8")
generator = runtime / "ml" / "prepare-dataset.mjs"
dataset = json.loads(subprocess.check_output([node, str(generator)], text=True, encoding="utf-8"))
splits = dataset["splits"]
PROMPTS = {"strict": dataset["prompt"], "gist": dataset["gist_prompt"]}

for split, rows in splits.items():
    with (data_dir / f"{split}.jsonl").open("w", encoding="utf-8") as file:
        for row in rows:
            file.write(json.dumps(row, ensure_ascii=False) + "\n")
    unsupported_count = sum(row["time"] is None for row in rows)
    gist_count = sum(row["mode"] == "gist" for row in rows)
    print(f"{split:12} {len(rows):4} examples, {gist_count:3} gist, {unsupported_count:3} unsupported")

(data_dir / "system-prompt.txt").write_text(PROMPTS["strict"], encoding="utf-8")
(data_dir / "gist-prompt.txt").write_text(PROMPTS["gist"], encoding="utf-8")
snapshot_sha = hashlib.sha256(snapshot).hexdigest()
print(next(row for row in splits["test"] if row["input"] == "Yesterday, we recalled the past."))


def translate_batch(inputs):
    result = subprocess.run(
        [node, str(generator), "--translate"],
        input=json.dumps(inputs, ensure_ascii=False),
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(result.stdout)
''')

code('download-data', '''
DOWNLOAD_DATASET_ONLY = False
if DOWNLOAD_DATASET_ONLY:
    from google.colab import files

    data_zip = shutil.make_archive(str(WORK / "time-language-dataset"), "zip", root_dir=data_dir)
    files.download(data_zip)
''')

md('train-intro', '''
## 2. Install training dependencies and load Qwen

The base model stays frozen. LoRA trains small weight updates for the attention layers. The model learns only from the desired answers. System and user prompt tokens are masked from the training loss.
''')

code('dependencies', '''
TRAIN_PACKAGES = ["transformers==4.57.5", "peft==0.18.1", "accelerate==1.12.0"]
subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *TRAIN_PACKAGES])
''')

code('model', '''
import torch
from huggingface_hub import model_info
from peft import LoraConfig, TaskType, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer, Trainer, TrainingArguments, set_seed

if not torch.cuda.is_available():
    raise RuntimeError("Training needs a CUDA GPU. Select a GPU runtime in Colab and rerun the notebook.")

set_seed(SEED)
device = torch.device("cuda")
use_bf16 = torch.cuda.get_device_capability()[0] >= 8 and torch.cuda.is_bf16_supported()
weight_dtype = torch.bfloat16 if use_bf16 else torch.float16
resolved_revision = model_info(MODEL_ID, revision=MODEL_REVISION).sha
print(f"{torch.cuda.get_device_name()} | {MODEL_ID} at {resolved_revision} | {weight_dtype}")

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=resolved_revision)
tokenizer.padding_side = "left"  # Generation batches contain prompts of different lengths.
eos_id = tokenizer.convert_tokens_to_ids("<|im_end|>")
if eos_id != tokenizer.eos_token_id or tokenizer.pad_token_id is None:
    raise ValueError("This notebook expects a Qwen checkpoint with the standard chat tokens.")

base_model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    revision=resolved_revision,
    dtype=weight_dtype,
    attn_implementation="sdpa",
)
base_model.config.use_cache = False

lora = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    task_type=TaskType.CAUSAL_LM,
    revision=resolved_revision,
)
model = get_peft_model(base_model, lora, autocast_adapter_dtype=True).to(device)
model.print_trainable_parameters()
''')

code('tokenize', r'''
from random import Random

MAX_SEQUENCE_TOKENS = 768
MAX_ANSWER_TOKENS = 64


def render_prompt(text, mode):
    # Escape model delimiter syntax inside the sentence being translated.
    sentence = text.strip().replace("<|", "‹|").replace("|>", "|›")
    return tokenizer.apply_chat_template(
        [{"role": "system", "content": PROMPTS[mode]}, {"role": "user", "content": sentence}],
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=False,
    )


def tokenize_example(row):
    prompt = tokenizer.encode(render_prompt(row["input"], row["mode"]), add_special_tokens=False)
    answer = tokenizer.encode(row["target"], add_special_tokens=False) + [eos_id]
    if len(prompt) + len(answer) > MAX_SEQUENCE_TOKENS or len(answer) > MAX_ANSWER_TOKENS:
        raise ValueError(f"Training example exceeds the token limits: {row['input']}")
    return {"input_ids": prompt + answer, "labels": [-100] * len(prompt) + answer}


def collate(examples):
    width = max(len(row["input_ids"]) for row in examples)
    input_ids, labels, attention = [], [], []
    for row in examples:
        length = len(row["input_ids"])
        padding = width - length
        input_ids.append(row["input_ids"] + [tokenizer.pad_token_id] * padding)
        labels.append(row["labels"] + [-100] * padding)
        attention.append([1] * length + [0] * padding)
    return {
        "input_ids": torch.tensor(input_ids, dtype=torch.long),
        "labels": torch.tensor(labels, dtype=torch.long),
        "attention_mask": torch.tensor(attention, dtype=torch.long),
    }


def training_rows(split, quick_limit):
    rows = splits[split]
    if QUICK_RUN:
        rng = Random(SEED)
        rows = [
            row for mode in PROMPTS
            for row in rng.sample([entry for entry in rows if entry["mode"] == mode], quick_limit // 2)
        ]
    return [tokenize_example(row) for row in rows]


train_set = training_rows("train", 32)
validation_set = training_rows("validation", 12)
sampled_labels = collate(train_set[:2])["labels"]
assert (sampled_labels == -100).any() and (sampled_labels != -100).any()
print(f"Longest training example: {max(len(row['input_ids']) for row in train_set)} tokens")
''')

code('training', '''
from datetime import datetime, timezone

run_id = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S-%f")
arguments = TrainingArguments(
    output_dir=str(WORK / "checkpoints" / run_id),
    seed=SEED,
    data_seed=SEED,
    num_train_epochs=1 if QUICK_RUN else EPOCHS,
    per_device_train_batch_size=TRAIN_BATCH_SIZE,
    per_device_eval_batch_size=TRAIN_BATCH_SIZE,
    gradient_accumulation_steps=GRADIENT_ACCUMULATION,
    learning_rate=2e-4,
    warmup_ratio=0.05,
    optim="adamw_torch",
    bf16=use_bf16,
    fp16=not use_bf16,
    eval_strategy="epoch",
    save_strategy="epoch",
    save_total_limit=2,
    load_best_model_at_end=True,
    metric_for_best_model="eval_loss",
    greater_is_better=False,
    logging_steps=10,
    prediction_loss_only=True,
    report_to="none",
)
trainer = Trainer(
    model=model,
    args=arguments,
    train_dataset=train_set,
    eval_dataset=validation_set,
    data_collator=collate,
    processing_class=tokenizer,
)
training = trainer.train()
model.eval()
''')

md('eval-intro', '''
## 3. Compare the three approaches

The notebook reports strict and gist scores separately. Each uses every handwritten example and a seeded sample of generated examples, including unsupported ones. Exact Time Language match is a strict benchmark. A different valid rendering can still preserve the meaning. The bundle includes each prediction for inspection.
''')

code('inference', r'''
from transformers import GenerationConfig


model.get_base_model().generation_config = GenerationConfig(
    do_sample=False,
    max_new_tokens=MAX_ANSWER_TOKENS,
    use_cache=True,
    eos_token_id=eos_id,
    pad_token_id=tokenizer.pad_token_id,
)


@torch.inference_mode()
def rewrite_batch(inputs, mode="strict", batch_size=4):
    result = []
    for start in range(0, len(inputs), batch_size):
        prompts = [render_prompt(text, mode) for text in inputs[start : start + batch_size]]
        encoded = tokenizer(
            prompts, padding=True, return_tensors="pt", add_special_tokens=False, return_token_type_ids=False,
        ).to(device)
        if encoded["input_ids"].shape[1] > MAX_SEQUENCE_TOKENS - MAX_ANSWER_TOKENS:
            raise ValueError("The input is too long. Try one short sentence.")
        output = model.generate(**encoded)
        answers = tokenizer.batch_decode(output[:, encoded["input_ids"].shape[1] :], skip_special_tokens=True)
        result.extend(answer.strip() for answer in answers)
    return result
''')

code('evaluation', '''
def test_examples(mode):
    examples = [row for row in splits["test"] if row["mode"] == mode]
    handwritten = [row for row in examples if row["kind"] == "authored"]
    generated = [row for row in examples if row["kind"] == "generated"]
    unsupported = [row for row in generated if row["time"] is None]
    supported = [row for row in generated if row["time"] is not None]
    rng = Random(SEED)
    if QUICK_RUN:
        if mode == "gist":
            return handwritten[:1] + handwritten[-1:] + rng.sample(supported, 2)
        unchanged = next(row for row in handwritten if row["input"] == row["target"])
        return handwritten[:2] + [unchanged] + handwritten[-2:] + rng.sample(supported, 3)
    negative_count = min(len(unsupported), EVAL_GENERATED // 4)
    return (
        handwritten
        + rng.sample(unsupported, negative_count)
        + rng.sample(supported, min(len(supported), EVAL_GENERATED - negative_count))
    )


def score(records, method):
    positive = [record for record in records if record["reference"]["time"] is not None]
    negative = [record for record in records if record["reference"]["time"] is None]
    direct = [record for record in positive if record["rules"]["time"] == record["reference"]["time"]]
    rewrite = [record for record in positive if record["rules"]["time"] != record["reference"]["time"]]

    def exact(rows):
        return [sum(record[method]["time"] == record["reference"]["time"] for record in rows), len(rows)]

    valid = sum(record[method]["status"] == "ok" for record in positive)
    abstained = sum(record[method]["status"] != "ok" for record in negative)
    explicit = sum(record[method]["status"] == "unsupported" for record in negative)
    return {
        "exact_supported": exact(positive),
        "exact_already_valid": exact(direct),
        "exact_needs_rewrite": exact(rewrite),
        "valid_supported": [valid, len(positive)],
        "abstained_unsupported": [abstained, len(negative)],
        "explicit_unsupported": [explicit, len(negative)],
    }


def evaluate_mode(mode):
    rows = test_examples(mode)
    inputs = [row["input"] for row in rows]
    rules = translate_batch(inputs)
    with model.disable_adapter():
        untuned_rewrites = rewrite_batch(inputs, mode)
    tuned_rewrites = rewrite_batch(inputs, mode)
    return [
        {
            "reference": row,
            "rules": rule_result,
            "untuned": {"rewrite": untuned, **untuned_result},
            "tuned": {"rewrite": tuned, **tuned_result},
        }
        for row, rule_result, untuned, untuned_result, tuned, tuned_result in zip(
            rows, rules, untuned_rewrites, translate_batch(untuned_rewrites),
            tuned_rewrites, translate_batch(tuned_rewrites), strict=True,
        )
    ]


records = []
metrics = {}
for mode in PROMPTS:
    predictions = evaluate_mode(mode)
    records.extend(predictions)
    metrics[mode] = {method: score(predictions, method) for method in ("rules", "untuned", "tuned")}
    for method, scores in metrics[mode].items():
        print(mode, method, "  ".join(f"{key}={value[0]}/{value[1]}" for key, value in scores.items()))
''')

md('try-intro', '''
## 4. Try a sentence

The demo tries strict rewriting and asks for a gist if the grammar engine rejects the first rewrite. Gist translations are approximate.
''')

code('demo', '''
ENGLISH = "I think we need to go shoping"

rewritten = rewrite_batch([ENGLISH], "strict")[0]
result = translate_batch([rewritten])[0]
print("Original:", ENGLISH)
print("Strict rewrite:", rewritten)
if result["status"] != "ok":
    rewritten = rewrite_batch([ENGLISH], "gist")[0]
    result = translate_batch([rewritten])[0]
    print("Approximate rewrite:", rewritten)
print("Time Language:", result["time"] or result["status"])
''')

md('export-intro', '''
## 5. Download the training bundle

The ZIP includes the LoRA adapter, tokenizer, JSONL splits, both prompts, JavaScript grammar, and evaluation. To reuse the adapter, load the recorded base model and revision with Transformers and attach the `adapter` directory with `PeftModel.from_pretrained`. Use the saved prompts with the same chat template. The bundle records the exact model and runtime snapshot used.
''')

code('export', r'''
from tempfile import TemporaryDirectory
from importlib.metadata import version

export_name = WORK / f"time-language-lora-{run_id}"
with TemporaryDirectory(dir=WORK) as temporary:
    staging = Path(temporary)
    adapter = staging / "adapter"
    trainer.model.save_pretrained(adapter, safe_serialization=True)
    tokenizer.save_pretrained(adapter)
    shutil.copytree(data_dir, staging / "dataset")
    shutil.copytree(runtime, staging / "runtime")
    evaluation = {"metrics": metrics, "predictions": records}
    (staging / "evaluation.json").write_text(
        json.dumps(evaluation, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    metadata = {
        "base_model": MODEL_ID,
        "base_revision": resolved_revision,
        "torch_dtype": str(weight_dtype),
        "seed": SEED,
        "quick_run": QUICK_RUN,
        "training_metrics": training.metrics,
        "dataset_sizes": {key: len(rows) for key, rows in splits.items()},
        "runtime_sha256": snapshot_sha,
        "packages": {name: version(name) for name in ("torch", "transformers", "peft", "accelerate")},
    }
    (staging / "run.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    (staging / "README.txt").write_text(
        "Load base_model at base_revision from run.json with AutoModelForCausalLM.\n"
        "Attach adapter/ with PeftModel.from_pretrained. Load its tokenizer from adapter/.\n"
        "Use dataset/system-prompt.txt for strict or dataset/gist-prompt.txt for approximate rewriting.\n"
        "Set enable_thinking=False in the Qwen3 chat template.\n"
        "Pass an array of rewritten strings as JSON on stdin to:\n"
        "  node runtime/ml/prepare-dataset.mjs --translate\n",
        encoding="utf-8",
    )
    archive = shutil.make_archive(str(export_name), "zip", root_dir=staging)

print(f"Saved {Path(archive).name} ({Path(archive).stat().st_size / 2**20:.1f} MiB)")
try:
    from google.colab import files
except ImportError:
    print(archive)
else:
    files.download(archive)
''')

notebook = {
    'cells': cells,
    'metadata': {
        'accelerator': 'GPU',
        'colab': {'provenance': []},
        'kernelspec': {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'},
        'language_info': {'name': 'python'},
    },
    'nbformat': 4,
    'nbformat_minor': 5,
}

OUTPUT.write_text(json.dumps(notebook, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'Generated {OUTPUT.relative_to(ROOT)}')
