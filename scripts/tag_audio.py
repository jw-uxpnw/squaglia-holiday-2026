#!/usr/bin/env python3
"""
Embeds clean ID3v2.3 metadata (Title, Artist, Album, Year, Track #, and painted JPEG cover art)
into every Grandma Helen MP3 so they open cleanly in iTunes, Apple Music, iPad Files,
Spotify Local Files, and Sonos, then rebuilds the Highlights ZIP and Apple Podcasts RSS feed.
"""
import json, os, shutil, tempfile, zipfile
from email.utils import formatdate
from xml.sax.saxutils import escape
from PIL import Image
from mutagen.id3 import ID3, TIT2, TPE1, TPE2, TALB, TDRC, TRCK, TCON, APIC, ID3NoHeaderError
from mutagen.mp3 import MP3

PROJ = "/Users/jw/.gemini/antigravity/scratch/squaglia-holiday-2026"
SITE = os.path.join(PROJ, "site")


def make_cover_bytes(img_path, max_size=600):
    im = Image.open(img_path).convert("RGB")
    im.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
    from io import BytesIO
    buf = BytesIO()
    im.save(buf, format="JPEG", quality=86, optimize=True)
    return buf.getvalue()


def tag_mp3(mp3_path, title, track_num, total_tracks, album, cover_bytes):
    try:
        tags = ID3(mp3_path)
    except ID3NoHeaderError:
        tags = ID3()
    tags.delete(mp3_path)
    tags = ID3()
    tags.add(TIT2(encoding=3, text=title))
    tags.add(TPE1(encoding=3, text="Grandma Helen"))
    tags.add(TPE2(encoding=3, text="Grandma Helen"))
    tags.add(TALB(encoding=3, text=album))
    tags.add(TDRC(encoding=3, text="1980"))
    tags.add(TRCK(encoding=3, text=f"{track_num}/{total_tracks}"))
    tags.add(TCON(encoding=3, text="Family Keepsake"))
    if cover_bytes:
        tags.add(APIC(encoding=3, mime="image/jpeg", type=3, desc="Cover", data=cover_bytes))
    tags.save(mp3_path, v2_version=3)


def build_podcast_rss(content, base_url):
    gh = content["grandmaHelen"]
    cover_url = f"{base_url.rstrip('/')}/{gh['fullSession']['art']}"
    items = [gh["fullSession"]] + gh["tracks"]

    xml_items = []
    # Reverse pubDates slightly so Apple Podcasts displays Full Session + Track 1..11 in clean order
    base_ts = 1766678400  # Dec 25, 2026 UTC
    for idx, t in enumerate(items):
        mp3_abs = os.path.join(SITE, t["audioUrl"])
        size = os.path.getsize(mp3_abs)
        audio_url = f"{base_url.rstrip('/')}/{t['audioUrl']}"
        art_url = f"{base_url.rstrip('/')}/{t['art']}"
        pub = formatdate(base_ts - idx * 3600, usegmt=True)
        ep_num = idx + 1
        xml_items.append(f"""    <item>
      <title>{escape(t['title'])}</title>
      <description>{escape(t.get('description', ''))}</description>
      <guid isPermaLink="false">squaglia-grandma-helen-{escape(t['id'])}</guid>
      <pubDate>{pub}</pubDate>
      <enclosure url="{escape(audio_url)}" length="{size}" type="audio/mpeg" />
      <itunes:duration>{escape(t['duration'])}</itunes:duration>
      <itunes:episode>{ep_num}</itunes:episode>
      <itunes:image href="{escape(art_url)}" />
    </item>""")

    rss = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>The Voice of Grandma Helen (1980)</title>
    <link>{escape(base_url)}</link>
    <language>en-us</language>
    <description>{escape(gh.get('subtitle', 'Songs at the piano, stories, and a treasured 1980 recording session with Grandma Helen and Bob.'))}</description>
    <itunes:author>Grandma Helen · Squaglia Family Keepsake</itunes:author>
    <itunes:summary>{escape(gh.get('subtitle', ''))}</itunes:summary>
    <itunes:explicit>false</itunes:explicit>
    <itunes:image href="{escape(cover_url)}" />
    <image>
      <url>{escape(cover_url)}</url>
      <title>The Voice of Grandma Helen (1980)</title>
      <link>{escape(base_url)}</link>
    </image>
{chr(10).join(xml_items)}
  </channel>
</rss>
"""
    out = os.path.join(SITE, "podcast.xml")
    with open(out, "w", encoding="utf-8") as f:
        f.write(rss)
    print(f"Wrote {out} ({len(items)} episodes)")


def main():
    with open(os.path.join(SITE, "content.json")) as f:
        content = json.load(f)

    gh = content["grandmaHelen"]
    album = "The Voice of Grandma Helen (1980)"
    tracks = gh["tracks"]
    total = len(tracks) + 1

    # Tag all 11 highlights
    for i, t in enumerate(tracks, start=1):
        mp3_path = os.path.join(SITE, t["audioUrl"])
        art_path = os.path.join(SITE, t["art"])
        cover = make_cover_bytes(art_path) if os.path.exists(art_path) else None
        tag_mp3(mp3_path, t["title"], i, total, album, cover)
        print(f"Tagged {i:02d}/{total}: {t['title']}")

    # Tag full session
    full = gh["fullSession"]
    full_mp3 = os.path.join(SITE, full["audioUrl"])
    full_art = os.path.join(SITE, full["art"])
    full_cover = make_cover_bytes(full_art) if os.path.exists(full_art) else None
    tag_mp3(full_mp3, full["title"], total, total, album, full_cover)
    print(f"Tagged {total:02d}/{total}: {full['title']}")

    # Rebuild Highlights ZIP with the newly tagged MP3s organized into folders
    zip_out = os.path.join(SITE, "assets/downloads/Grandma-Helen-Audio-Highlights.zip")
    with zipfile.ZipFile(zip_out, "w", zipfile.ZIP_DEFLATED) as zf:
        for t in tracks:
            mp3_path = os.path.join(SITE, t["audioUrl"])
            subfolder = (
                "01 - Songs at the Piano"
                if t["category"] == "At the Piano"
                else "02 - Stories & Banter"
            )
            arcname = f"Grandma-Helen-Audio/{subfolder}/{t['downloadFilename']}"
            zf.write(mp3_path, arcname)
    print(f"Rebuilt {zip_out} ({os.path.getsize(zip_out)/(1024*1024):.1f} MB)")

    build_podcast_rss(content, content["meta"]["siteUrl"])


if __name__ == "__main__":
    main()
