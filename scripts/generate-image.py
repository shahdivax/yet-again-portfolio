#!/usr/bin/env python3
"""Generate or edit images through the Vercel AI Gateway (OpenAI-compatible Images API).

Reads AI_GATEWAY_API_KEY from the environment or from .env.local at the repo root.

Examples:
  python3 scripts/generate-image.py "a cat inside a cardboard box" --size 1024x1024
  python3 scripts/generate-image.py "..." --size 1536x1024 --out public/site/art/day.png
  python3 scripts/generate-image.py "same scene, at night" --ref public/site/art/day.png --out public/site/art/night.png
"""

import argparse
import base64
import json
import mimetypes
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://ai-gateway.vercel.sh/v1"
DEFAULT_MODEL = "openai/gpt-image-2.6-flare"
DEFAULT_OUT_DIR = ROOT / "public" / "generated"


def load_api_key() -> str:
    key = os.environ.get("AI_GATEWAY_API_KEY")
    env_file = ROOT / ".env.local"
    if not key and env_file.exists():
        for line in env_file.read_text().splitlines():
            if line.startswith("AI_GATEWAY_API_KEY="):
                key = line.split("=", 1)[1].strip().strip('"').strip("'")
    if not key:
        sys.exit("AI_GATEWAY_API_KEY is not set. Add it to .env.local.")
    return key


def data_url(path: str) -> str:
    if re.match(r"^https?://", path):
        return path
    p = Path(path)
    mime = mimetypes.guess_type(p.name)[0] or "image/png"
    return f"data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}"


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:48] or "image"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("prompt", help="Prompt text, or @path/to/file.txt to read it from a file")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--size", default="1024x1024", help="1024x1024, 1536x1024, 1024x1536 or auto")
    parser.add_argument("--quality", default="high", help="low, medium, high or auto")
    parser.add_argument("--background", help="transparent, opaque or auto")
    parser.add_argument("--ref", action="append", default=[], help="Reference image path or URL; switches to the edits endpoint (repeatable)")
    parser.add_argument("--out", help="Output file. Defaults to public/generated/<slug>-<time>.png")
    args = parser.parse_args()

    prompt = Path(args.prompt[1:]).read_text().strip() if args.prompt.startswith("@") else args.prompt
    payload: dict = {"model": args.model, "prompt": prompt, "n": 1, "size": args.size, "quality": args.quality}
    if args.background:
        payload["background"] = args.background
    endpoint = "/images/generations"
    if args.ref:
        endpoint = "/images/edits"
        payload["images"] = [{"image_url": data_url(r)} for r in args.ref]

    request = urllib.request.Request(
        BASE + endpoint,
        data=json.dumps(payload).encode(),
        headers={"Authorization": f"Bearer {load_api_key()}", "Content-Type": "application/json"},
    )
    started = time.time()
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            result = json.load(response)
    except urllib.error.HTTPError as error:
        sys.exit(f"AI Gateway returned {error.code}: {error.read().decode(errors='replace')[:1500]}")

    images = result.get("data") or []
    if not images:
        sys.exit(f"No image in response: {json.dumps(result)[:1000]}")

    out = Path(args.out) if args.out else DEFAULT_OUT_DIR / f"{slugify(prompt)}-{int(time.time())}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    image = images[0]
    if image.get("b64_json"):
        out.write_bytes(base64.b64decode(image["b64_json"]))
    elif image.get("url"):
        urllib.request.urlretrieve(image["url"], out)
    print(out)
    print(f"{time.time() - started:.0f}s", file=sys.stderr)


if __name__ == "__main__":
    main()
