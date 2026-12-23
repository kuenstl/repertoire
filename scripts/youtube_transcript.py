# /// script
# requires-python = ">=3.10"
# dependencies = ["youtube-transcript-api==1.2.6"]
# ///
"""Save YouTube transcripts as text files. Run locally: YouTube often blocks cloud IPs.

    uv run scripts/youtube_transcript.py [--timestamps] [--delay 4] [--lang de en] [--out transcripts] URL_OR_ID...
"""
import argparse
import re
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from youtube_transcript_api import (
    IpBlocked,
    NoTranscriptFound,
    RequestBlocked,
    TranscriptsDisabled,
    VideoUnavailable,
    VideoUnplayable,
    YouTubeTranscriptApi,
)

ID = re.compile(r"[A-Za-z0-9_-]{11}")


def video_id(value):
    if ID.fullmatch(value):
        return value
    url = urlparse(value if "://" in value else "https://" + value)
    host = (url.hostname or "").removeprefix("www.").removeprefix("m.").removeprefix("music.")
    parts = [p for p in url.path.split("/") if p]
    found = ""
    if host == "youtu.be" and parts:
        found = parts[0]
    elif host in ("youtube.com", "youtube-nocookie.com"):
        if parts == ["watch"]:
            found = parse_qs(url.query).get("v", [""])[0]
        elif len(parts) > 1 and parts[0] in ("shorts", "embed", "live"):
            found = parts[1]
    if not ID.fullmatch(found):
        raise ValueError("not a YouTube video URL or ID")
    return found


def stamp(seconds):
    s = int(seconds)
    return f"{s // 3600:02}:{s // 60 % 60:02}:{s % 60:02}"


def main():
    p = argparse.ArgumentParser(description="Save YouTube transcripts as .txt files.")
    p.add_argument("videos", nargs="+", metavar="URL_OR_ID")
    p.add_argument("--timestamps", action="store_true", help="also save a version with start times")
    p.add_argument("--delay", type=float, default=0, help="seconds to wait between videos")
    p.add_argument("--lang", nargs="+", default=["de", "en"], help="languages in order of preference")
    p.add_argument("--out", type=Path, default=Path("transcripts"))
    a = p.parse_args()

    api, failed, seen, asked = YouTubeTranscriptApi(), 0, set(), False
    for value in a.videos:
        try:
            vid = video_id(value)
            wanted = [a.out / f"{vid}.txt"] + ([a.out / f"{vid}.timestamps.txt"] if a.timestamps else [])
            if vid in seen or all(f.exists() for f in wanted):
                continue
            seen.add(vid)
            if asked:
                time.sleep(a.delay)
            asked = True
            t = api.fetch(vid, languages=a.lang)
        except (IpBlocked, RequestBlocked):
            sys.exit(f"{value}: YouTube is blocking this IP address; try later or from another connection")
        except TranscriptsDisabled:
            error = "this video has no captions"
        except NoTranscriptFound:
            error = f"no captions in: {', '.join(a.lang)} (choose others with --lang)"
        except VideoUnavailable:
            error = "video unavailable (deleted, private or wrong ID)"
        except VideoUnplayable as e:
            error = f"video cannot be played: {e.reason}"
        except Exception as e:
            error = f"{type(e).__name__}: {str(e).strip()}"
        else:
            lines = [(s.start, " ".join(s.text.split())) for s in t]
            text = " ".join(x for _, x in lines)
            a.out.mkdir(parents=True, exist_ok=True)
            wanted[0].write_text(text + "\n", encoding="utf-8")
            if a.timestamps:
                wanted[1].write_text("".join(f"[{stamp(at)}] {x}\n" for at, x in lines), encoding="utf-8")
            kind = "auto-generated" if t.is_generated else "manual"
            print(f"{wanted[0]}  {t.language_code}, {kind}, {len(text.split())} words", flush=True)
            continue
        failed += 1
        print(f"{value}: {error}", file=sys.stderr, flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
