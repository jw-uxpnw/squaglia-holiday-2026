(() => {
  const $ = (sel) => document.querySelector(sel);

  let helenData = null;
  let activeTrackId = null;
  let activeCategory = "All";
  let activePhotoIdx = 0;

  async function init() {
    const res = await fetch("content.json");
    const content = await res.json();

    renderHero(content);
    renderNote(content.hero);
    renderPizza(content.pizza);
    renderPlaylists(content.playlists || []);
    if (content.grandmaHelen) {
      helenData = content.grandmaHelen;
      renderGrandmaHelen(helenData);
    }
    wirePhotoModal();
    alignHashTarget();
  }

  function alignHashTarget() {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;

    let userScrolled = false;
    const cancel = () => { userScrolled = true; };
    window.addEventListener("wheel", cancel, { once: true, passive: true });
    window.addEventListener("touchstart", cancel, { once: true, passive: true });

    const scrollNow = () => {
      if (!userScrolled) {
        target.scrollIntoView({ behavior: "instant", block: "start" });
      }
    };
    requestAnimationFrame(() => requestAnimationFrame(scrollNow));
    window.addEventListener("load", () => setTimeout(scrollNow, 60), { once: true });
    setTimeout(scrollNow, 350);
  }

  function renderHero(content) {
    document.title = content.meta.siteTitle;
    $("#nav-edition").textContent = content.meta.edition;
    $("#footer-title").textContent = content.meta.edition;
    $("#hero-kicker").textContent = content.hero.kicker;
    $("#hero-headline").textContent = content.hero.headline;
    const sub = $("#hero-subline");
    if (sub) sub.textContent = content.hero.subline || "";

    const coupleWrap = $("#hero-couple-art");
    if (coupleWrap && Array.isArray(content.hero.portraits)) {
      coupleWrap.innerHTML = content.hero.portraits
        .map(
          (p) => `
            <div class="couple-frame">
              <img src="${escapeAttr(p.thumb)}" alt="Painted portrait of ${escapeAttr(p.name)}" loading="eager" />
              <span>${escapeHtml(p.name)}</span>
            </div>
          `
        )
        .join("");
    }
  }

  function renderNote(hero) {
    const greetEl = $("#note-greeting");
    if (greetEl) {
      greetEl.textContent = hero.noteGreeting || "";
      greetEl.classList.toggle("hidden", !hero.noteGreeting);
    }
    const badge = $("#note-draft-badge");
    if (badge) {
      badge.classList.toggle("hidden", !hero.noteIsPlaceholder);
    }
    $("#note-paragraphs").innerHTML = (hero.noteParagraphs || [])
      .map((t) => `<p>${escapeHtml(t)}</p>`)
      .join("");
    $("#note-signoff").textContent = hero.noteSignoff || "";
    const psEl = $("#note-ps");
    if (psEl) {
      psEl.textContent = hero.notePS || "";
      psEl.classList.toggle("hidden", !hero.notePS);
    }
  }

  function buildVideoHtml(url, title, posterUrl = "") {
    const posterAttr = posterUrl ? ` poster="${escapeAttr(posterUrl)}"` : "";
    return `<video controls playsinline preload="metadata"${posterAttr} src="${escapeAttr(url)}" title="${escapeAttr(title)}"></video>`;
  }

  function renderPizza(pizza) {
    $("#pizza-name").textContent = pizza.name;
    const mount = $("#pizza-video-mount");
    mount.classList.toggle("media-box-portrait", Boolean(pizza.video.portrait));
    mount.innerHTML = buildVideoHtml(
      pizza.video.streamUrl,
      pizza.name,
      pizza.video.posterUrl || ""
    );

    const actions = $("#pizza-video-actions");
    const dlUrl = pizza.video.downloadUrl || pizza.video.streamUrl;
    const dlName = pizza.video.downloadFilename || "Jesses-Famous-Cast-Iron-Pizza.mp4";
    actions.innerHTML = dlUrl
      ? `<a href="${escapeAttr(dlUrl)}" download="${escapeAttr(dlName)}" class="btn btn-secondary" style="width:100%">
           <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>
           Download Pizza Video
         </a>`
      : "";

    const pdfLink = $("#recipe-pdf-download");
    if (pizza.recipePdfUrl && pdfLink) pdfLink.href = pizza.recipePdfUrl;

    const recipes = pizza.recipes || [];
    const tabsEl = $("#recipe-tabs");
    const cardEl = $("#recipe-card");

    function showRecipe(idx) {
      const r = recipes[idx];
      if (!r) return;
      cardEl.classList.remove("accent-cranberry", "accent-spruce");
      cardEl.classList.add(r.accent === "spruce" ? "accent-spruce" : "accent-cranberry");
      $("#recipe-title").textContent = r.title;
      $("#recipe-stats").innerHTML = (r.stats || [])
        .map((s) => `<span>${escapeHtml(s)}</span>`)
        .join("");
      $("#recipe-ingredients").innerHTML = r.ingredients
        .map((ing) => `<li><label><input type="checkbox" /><span>${escapeHtml(ing)}</span></label></li>`)
        .join("");
      $("#recipe-steps").innerHTML = r.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join("");
      $("#recipe-footnote").textContent = r.footnote || "";
      tabsEl.querySelectorAll(".recipe-tab").forEach((btn, i) => {
        btn.classList.toggle("active", i === idx);
        btn.setAttribute("aria-selected", i === idx ? "true" : "false");
      });
    }

    tabsEl.innerHTML = "";
    recipes.forEach((r, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = `recipe-tab tab-${r.accent === "spruce" ? "spruce" : "cranberry"}`;
      btn.textContent = r.title;
      btn.addEventListener("click", () => showRecipe(idx));
      tabsEl.appendChild(btn);
    });
    if (recipes.length) showRecipe(0);
  }

  function spotifyToEmbed(url) {
    if (!url) return "";
    const m = url.match(/open\.spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/);
    if (!m) return "";
    return `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0`;
  }

  function renderPlaylists(playlists) {
    const grid = $("#playlists-grid");
    grid.innerHTML = playlists
      .map((pl) => {
        const embedUrl = spotifyToEmbed(pl.spotifyUrl);
        const altBtns = [
          pl.spotifyUrl && `<a class="btn btn-secondary btn-sm" href="${escapeAttr(pl.spotifyUrl)}" target="_blank" rel="noopener">Open in Spotify</a>`,
          pl.appleMusicUrl && `<a class="btn btn-outline btn-sm" href="${escapeAttr(pl.appleMusicUrl)}" target="_blank" rel="noopener">Apple Music</a>`,
          pl.youtubeMusicUrl && `<a class="btn btn-outline btn-sm" href="${escapeAttr(pl.youtubeMusicUrl)}" target="_blank" rel="noopener">YouTube Music</a>`,
          pl.universalUrl && `<a class="btn btn-outline btn-sm" href="${escapeAttr(pl.universalUrl)}" target="_blank" rel="noopener">Transfer Playlist</a>`,
        ].filter(Boolean);

        const renderTrack = (t) => {
          if (typeof t === "string") return `<li>${escapeHtml(t)}</li>`;
          const q = encodeURIComponent(`${t.title} ${t.artist}`);
          return `
            <li class="track-row">
              <span class="track-text"><strong>${escapeHtml(t.title)}</strong> <span class="track-artist">by ${escapeHtml(t.artist)}</span></span>
              <span class="track-links">
                <a href="https://music.apple.com/us/search?term=${q}" target="_blank" rel="noopener">Apple</a>
                <a href="https://music.youtube.com/search?q=${q}" target="_blank" rel="noopener">YT</a>
              </span>
            </li>
          `;
        };

        return `
          <article class="playlist-card">
            <div class="playlist-top">
              <h3>${escapeHtml(pl.title)}</h3>
            </div>
            ${pl.description ? `<p class="playlist-desc">${escapeHtml(pl.description)}</p>` : ""}
            ${
              embedUrl
                ? `<iframe class="spotify-embed" src="${embedUrl}" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="${escapeAttr(pl.title)}"></iframe>`
                : ""
            }
            ${altBtns.length ? `<div class="playlist-alt-links">${altBtns.join("")}</div>` : ""}
            ${
              pl.tracks && pl.tracks.length
                ? `
                  <details class="tracklist-details">
                    <summary>Tracklist (${pl.tracks.length} songs · Apple &amp; YouTube links)</summary>
                    <ol>${pl.tracks.map(renderTrack).join("")}</ol>
                  </details>
                `
                : ""
            }
          </article>
        `;
      })
      .join("");
  }

  /* ---------------- GRANDMA HELEN AUDIO ARCHIVE ---------------- */
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function renderGrandmaHelen(data) {
    $("#helen-eyebrow").textContent = data.eyebrow || "Bonus Vault · In Loving Memory";
    $("#helen-title").textContent = data.title || "Grandma Helen";
    $("#helen-subtitle").textContent = data.subtitle || "";

    const pq = data.pullQuote;
    const pqWrap = $("#helen-pullquote");
    if (pq && pq.text && pqWrap) {
      pqWrap.classList.remove("hidden");
      $("#helen-pullquote-text").textContent = `“${pq.text}”`;
      $("#helen-pullquote-cite").textContent = pq.attribution ? `— ${pq.attribution}` : "";
    }

    const zipBtn = $("#helen-zip-download");
    if (zipBtn && data.highlightsZip) {
      zipBtn.href = data.highlightsZip;
    }

    // Photos gallery (automatically displays once photos are added)
    const photosBlock = $("#helen-photos-block");
    const photosGrid = $("#helen-photos-grid");
    const photos = data.photos || [];
    if (photos.length) {
      photosBlock.classList.remove("hidden");
      photosGrid.classList.toggle("single-photo", photos.length === 1);
      photosGrid.innerHTML = "";
      photos.forEach((ph, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "helen-photo-frame";
        btn.innerHTML = `
          <img src="${escapeAttr(ph.thumb || ph.web)}" alt="${escapeAttr(ph.alt || ph.caption || "Grandma Helen")}" loading="lazy" />
          ${ph.caption ? `<span class="helen-photo-caption">${escapeHtml(ph.caption)}</span>` : ""}
        `;
        btn.addEventListener("click", () => openPhotoModal(idx));
        photosGrid.appendChild(btn);
      });
    } else {
      photosBlock.classList.add("hidden");
    }

    // Full session banner
    const full = data.fullSession;
    if (full) {
      $("#full-tape-title").textContent = full.title;
      $("#full-tape-duration").textContent = full.duration;
      $("#full-tape-desc").textContent = full.description;
      const fullArt = $("#full-tape-art-img");
      if (fullArt && (full.artThumb || full.art)) fullArt.src = full.artThumb || full.art;
      const dl = $("#full-tape-download-btn");
      dl.href = full.audioUrl;
      dl.download = full.downloadFilename;
      dl.textContent = `Download Full MP3 (${full.sizeLabel})`;
    }

    // Podcast feed links (Apple Podcasts on iPad)
    if (data.podcastFeedUrl) {
      const openBtn = $("#podcast-open-btn");
      if (openBtn) {
        openBtn.href = data.podcastFeedUrl.replace(/^https?:\/\//i, "podcast://");
      }
      const copyBtn = $("#podcast-copy-btn");
      if (copyBtn) {
        copyBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(data.podcastFeedUrl);
            copyBtn.textContent = "Copied!";
            setTimeout(() => (copyBtn.textContent = "Copy Feed Link"), 2200);
          } catch {
            window.prompt("Copy this podcast feed link for Apple Podcasts:", data.podcastFeedUrl);
          }
        });
      }
    }

    // Optional written tribute
    const trib = data.tribute;
    const tribEl = $("#helen-tribute-card");
    if (trib && trib.enabled && trib.paragraphs && trib.paragraphs.length) {
      tribEl.classList.remove("hidden");
      $("#tribute-eyebrow").textContent = trib.eyebrow || "Remembering Grandma Helen";
      $("#tribute-title").textContent = trib.title || "Grandma Helen";
      const epiEl = $("#tribute-epigraph");
      if (epiEl && trib.epigraph) {
        epiEl.textContent = trib.epigraph;
        epiEl.classList.remove("hidden");
      }
      $("#tribute-paragraphs").innerHTML = trib.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      $("#tribute-signoff").textContent = trib.signoff || "";
    }

    const audio = $("#helen-audio");
    const deck = $("#listening-deck");
    const playBtn = $("#deck-play-btn");
    const playIcon = $("#deck-play-icon");
    const pauseIcon = $("#deck-pause-icon");
    const statusLabel = $("#deck-status-label");
    const scrubber = $("#deck-scrubber");
    const curTimeEl = $("#deck-current-time");
    const totTimeEl = $("#deck-total-time");
    const autoplayEl = $("#deck-autoplay");

    const allPlayable = [...(data.tracks || [])];
    if (full) allPlayable.push(full);

    function findTrack(id) {
      return allPlayable.find((t) => t.id === id);
    }

    function updatePlayingUI() {
      const playing = !audio.paused && !audio.ended;
      deck.classList.toggle("is-playing", playing);
      playIcon.classList.toggle("hidden", playing);
      pauseIcon.classList.toggle("hidden", !playing);
      playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
      statusLabel.textContent = playing
        ? "Now Playing"
        : audio.currentTime > 0
        ? "Paused"
        : "Ready to Listen";

      // Update full tape banner active state
      const fullCard = $("#full-tape-card");
      const isFullActive = full && activeTrackId === full.id;
      fullCard.classList.toggle("is-active", Boolean(isFullActive));
      const fullBtnSpan = $("#full-tape-play-btn span");
      if (fullBtnSpan) {
        fullBtnSpan.textContent = isFullActive && playing ? "Pause Full Tape" : "Listen to Full Tape";
      }

      // Update highlight track cards
      document.querySelectorAll(".track-card").forEach((card) => {
        const isThis = card.dataset.trackId === activeTrackId;
        card.classList.toggle("is-active", isThis);
        card.classList.toggle("is-playing", isThis && playing);
        const iconSlot = card.querySelector(".track-play-overlay");
        if (iconSlot) {
          iconSlot.innerHTML =
            isThis && playing
              ? `<span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>`
              : `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`;
        }
      });

      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = playing ? "playing" : "paused";
      }
    }

    function updateMediaSession(track) {
      if (!("mediaSession" in navigator) || !track) return;
      try {
        const artSrc = new URL(track.art || track.artThumb || "assets/helen/art/full-session.jpg", window.location.href).href;
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: "Grandma Helen",
          album: "The Voice of Grandma Helen (1980)",
          artwork: [{ src: artSrc, sizes: "800x800", type: "image/jpeg" }],
        });
        navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
        navigator.mediaSession.setActionHandler("pause", () => audio.pause());
        navigator.mediaSession.setActionHandler("previoustrack", () => stepTrack(-1));
        navigator.mediaSession.setActionHandler("nexttrack", () => stepTrack(1));
        navigator.mediaSession.setActionHandler("seekbackward", () => {
          audio.currentTime = Math.max(0, (audio.currentTime || 0) - 15);
        });
        navigator.mediaSession.setActionHandler("seekforward", () => {
          const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
          audio.currentTime = dur ? Math.min(dur, (audio.currentTime || 0) + 15) : (audio.currentTime || 0) + 15;
        });
      } catch {}
    }

    function loadTrack(track, autoPlay = false) {
      if (!track) return;
      activeTrackId = track.id;
      $("#deck-title").textContent = track.title;
      $("#deck-desc").textContent = track.description || "";
      $("#deck-cat-pill").textContent = track.category || "Recording";
      const deckArt = $("#deck-art-img");
      if (deckArt && (track.art || track.artThumb)) {
        deckArt.src = track.art || track.artThumb;
        deckArt.alt = `Painted artwork for ${track.title}`;
      }
      const dlBtn = $("#deck-download-btn");
      dlBtn.href = track.audioUrl;
      dlBtn.download = track.downloadFilename || `${track.id}.mp3`;

      if (audio.getAttribute("src") !== track.audioUrl) {
        audio.src = track.audioUrl;
        audio.load();
      }
      curTimeEl.textContent = "0:00";
      totTimeEl.textContent = track.duration || "0:00";
      scrubber.value = 0;

      updateMediaSession(track);
      if (autoPlay) {
        audio.play().catch(() => {});
      }
      updatePlayingUI();
    }

    function toggleTrack(track) {
      if (activeTrackId === track.id) {
        if (audio.paused) {
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      } else {
        loadTrack(track, true);
      }
    }

    function stepTrack(delta) {
      const list = data.tracks || [];
      if (!list.length) return;
      const idx = list.findIndex((t) => t.id === activeTrackId);
      const nextIdx = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
      loadTrack(list[nextIdx], true);
    }

    playBtn.addEventListener("click", () => {
      if (!activeTrackId && data.tracks.length) {
        loadTrack(data.tracks[0], true);
        return;
      }
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
    });

    $("#deck-prev-btn").addEventListener("click", () => stepTrack(-1));
    $("#deck-next-btn").addEventListener("click", () => stepTrack(1));
    $("#deck-back15-btn").addEventListener("click", () => {
      audio.currentTime = Math.max(0, (audio.currentTime || 0) - 15);
    });
    $("#deck-fwd15-btn").addEventListener("click", () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      audio.currentTime = dur ? Math.min(dur, (audio.currentTime || 0) + 15) : (audio.currentTime || 0) + 15;
    });

    if (full) {
      $("#full-tape-play-btn").addEventListener("click", () => {
        toggleTrack(full);
        deck.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }

    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration)) {
        totTimeEl.textContent = formatTime(audio.duration);
      }
    });

    audio.addEventListener("timeupdate", () => {
      curTimeEl.textContent = formatTime(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        scrubber.value = (audio.currentTime / audio.duration) * 100;
      }
    });

    scrubber.addEventListener("input", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (parseFloat(scrubber.value) / 100) * audio.duration;
      }
    });

    audio.addEventListener("play", updatePlayingUI);
    audio.addEventListener("pause", updatePlayingUI);
    audio.addEventListener("ended", () => {
      updatePlayingUI();
      if (autoplayEl && autoplayEl.checked && (!full || activeTrackId !== full.id)) {
        const list = data.tracks || [];
        const idx = list.findIndex((t) => t.id === activeTrackId);
        if (idx !== -1 && idx + 1 < list.length) {
          loadTrack(list[idx + 1], true);
        }
      }
    });

    // Category filter pills + Track Cards
    const catsWrap = $("#helen-cats");
    const grid = $("#helen-tracks-grid");
    const countEl = $("#tracks-count");
    const categories = ["All", "At the Piano", "Stories & Banter"];

    function renderCategories() {
      catsWrap.innerHTML = "";
      categories.forEach((cat) => {
        const n = cat === "All" ? data.tracks.length : data.tracks.filter((t) => t.category === cat).length;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.role = "tab";
        btn.className = `cat-pill${cat === activeCategory ? " active" : ""}`;
        btn.textContent = `${cat} (${n})`;
        btn.addEventListener("click", () => {
          activeCategory = cat;
          renderCategories();
          renderTrackCards();
        });
        catsWrap.appendChild(btn);
      });
    }

    function renderTrackCards() {
      const filtered =
        activeCategory === "All"
          ? data.tracks
          : data.tracks.filter((t) => t.category === activeCategory);
      if (countEl) countEl.textContent = filtered.length;
      grid.innerHTML = "";

      filtered.forEach((t) => {
        const card = document.createElement("article");
        card.className = "track-card";
        card.dataset.trackId = t.id;
        card.tabIndex = 0;
        const isPiano = t.category === "At the Piano";
        card.innerHTML = `
          <button type="button" class="track-art-btn" aria-label="Play ${escapeAttr(t.title)}">
            <img src="${escapeAttr(t.artThumb || t.art || "assets/helen/art/full-session-thumb.jpg")}" alt="" loading="lazy" />
            <span class="track-play-overlay" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </span>
          </button>
          <div>
            <div class="track-card-top">
              <h4 class="track-card-title">${escapeHtml(t.title)}</h4>
              <span class="track-card-dur">${escapeHtml(t.duration)}</span>
            </div>
            <p class="track-card-desc">${escapeHtml(t.description)}</p>
            <div class="track-card-foot">
              <span class="track-cat-tag${isPiano ? " tag-piano" : ""}">${escapeHtml(t.category)}</span>
              <a class="track-dl-mini" href="${escapeAttr(t.audioUrl)}" download="${escapeAttr(t.downloadFilename)}">Download MP3 ↓</a>
            </div>
          </div>
        `;

        card.addEventListener("click", (e) => {
          if (e.target.closest(".track-dl-mini")) return;
          toggleTrack(t);
        });
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleTrack(t);
          }
        });

        grid.appendChild(card);
      });

      updatePlayingUI();
    }

    renderCategories();
    renderTrackCards();
    if (data.tracks && data.tracks.length) {
      loadTrack(data.tracks[0], false);
    }
  }

  /* ---------------- PHOTO LIGHTBOX MODAL ---------------- */
  function openPhotoModal(idx) {
    if (!helenData || !helenData.photos || !helenData.photos.length) return;
    const photos = helenData.photos;
    activePhotoIdx = ((idx % photos.length) + photos.length) % photos.length;
    const ph = photos[activePhotoIdx];
    $("#photo-modal-title").textContent = ph.title || "Grandma Helen";
    $("#photo-modal-caption").textContent = ph.caption || "";
    $("#photo-modal-img").src = ph.web || ph.thumb;
    $("#photo-modal-img").alt = ph.alt || ph.caption || "Grandma Helen";
    const dl = $("#photo-modal-download");
    dl.href = ph.full || ph.web || ph.thumb;
    dl.download = ph.downloadFilename || `Grandma-Helen-${activePhotoIdx + 1}.jpg`;
    const multi = photos.length > 1;
    $("#photo-modal-prev").classList.toggle("hidden", !multi);
    $("#photo-modal-next").classList.toggle("hidden", !multi);
    $("#photo-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closePhotoModal() {
    $("#photo-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function wirePhotoModal() {
    const closeBtn = $("#photo-modal-close");
    const backdrop = $("#photo-modal");
    if (closeBtn) closeBtn.addEventListener("click", closePhotoModal);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target.id === "photo-modal") closePhotoModal();
      });
    }
    const prevBtn = $("#photo-modal-prev");
    const nextBtn = $("#photo-modal-next");
    if (prevBtn) prevBtn.addEventListener("click", () => openPhotoModal(activePhotoIdx - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => openPhotoModal(activePhotoIdx + 1));
    window.addEventListener("keydown", (e) => {
      if (!backdrop || backdrop.classList.contains("hidden")) return;
      if (e.key === "Escape") closePhotoModal();
      if (e.key === "ArrowRight") openPhotoModal(activePhotoIdx + 1);
      if (e.key === "ArrowLeft") openPhotoModal(activePhotoIdx - 1);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }

  init().catch((err) => console.error("Failed to initialize Squaglia holiday page:", err));
})();
