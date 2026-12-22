# Handoff: get YouTube transcripts locally

## Goal
Fetch the transcript of a YouTube video with a small Python script, run on my own computer.

## Why local
- The Claude cloud workspace blocks www.youtube.com (tested 2026-12-22: proxy returned 403).
- YouTube often blocks cloud server IPs (AWS, Vercel etc.). Home connections usually work.

## Approach
- Use the Python library `youtube-transcript-api`. No API key needed.
- Version 1.2.6 was the one pip installed on 2026-12-22.
- Use `YouTubeTranscriptApi().fetch(...)`. The old `YouTubeTranscriptApi.get_transcript()` no longer works.
- Pass the video ID, not the full URL.
- Language order: German, then English (an assumption, change if needed).

## Setup
    python -m venv .venv
    source .venv/bin/activate      # Windows: .venv\Scripts\activate
    pip install youtube-transcript-api

## Starter code (not yet tested against YouTube)
    from youtube_transcript_api import YouTubeTranscriptApi

    video_id = "VIDEO_ID"
    transcript = YouTubeTranscriptApi().fetch(video_id, languages=["de", "en"])
    print(" ".join(s.text for s in transcript))

## Tasks for the local session
1. Set up the environment and run the starter code with a real video ID.
2. Accept a full YouTube URL (watch, youtu.be, shorts) and extract the ID.
3. Save the result as a .txt file, with timestamps as an option.
4. Show clear errors for: no captions, video unavailable, IP blocked.

## Limits
- The library is unofficial: YouTube changes can break it, and it may conflict with YouTube's terms.
- The official Data API (`captions.download`) only works for videos I can edit. It costs 200 quota units per call, from a default 10,000 per day.
- Videos without captions need speech-to-text (e.g. Whisper), ideally only for videos I own or may use.

## If this moves to a server later
- Simplest: a hosted transcript API (e.g. Supadata, TranscriptAPI), called from a Cloudflare Worker.
- Store the API key as a Worker secret, never in code or chat.
- Alternative: the Python library with residential proxies.

## Open questions
- Which videos, and how many?
- Is plain text enough, or are timestamps or a summary needed?
