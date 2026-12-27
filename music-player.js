document.addEventListener("DOMContentLoaded", async () => {
    const catalog = document.querySelector("#music-catalog");
    if (!catalog) return;

    const songsUrl = new URL("./data/songs.json", document.baseURI);
    songsUrl.searchParams.set("v", Date.now().toString());

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    })[c]);

    try {
        const response = await fetch(songsUrl, { cache: "no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);

        const data = await response.json();
        if (!Array.isArray(data.songs) || !data.songs.length) {
            catalog.textContent = "آرشیو موسیقی خالی است.";
            return;
        }

        catalog.innerHTML = data.songs.map((song, i) => `
            <article class="track-card" data-track-index="${i}">
                <img src="${escapeHTML(song.cover || "./assets/images/covers/default.jpg")}"
                     alt="${escapeHTML(song.title)}" loading="lazy">
                <h3>${escapeHTML(song.title)}</h3>
                <p>${escapeHTML(song.artist || "احمد رضایی")}</p>
                <button class="track-play-button" type="button"
                        data-play-index="${i}" aria-label="پخش ${escapeHTML(song.title)}">
                    <span>▶</span> پخش آهنگ
                </button>
                <audio preload="none" src="${escapeHTML(song.audioUrl || "")}"></audio>
            </article>
        `).join("");

        const tracks = data.songs;
        const audios = [...catalog.querySelectorAll("audio")];
        let current = -1;

        const controller = document.createElement("section");
        controller.className = "floating-music-player";
        controller.setAttribute("aria-label", "کنترلر موسیقی");

        controller.innerHTML = `
            <div class="fm-info">
                <img class="fm-cover" alt="جلد آهنگ">
                <div class="fm-text">
                    <strong class="fm-title">آهنگی انتخاب نشده</strong>
                    <small class="fm-artist">احمد رضایی</small>
                </div>
            </div>
            <div class="fm-main">
                <div class="fm-buttons">
                    <button class="fm-prev" aria-label="آهنگ قبلی">⏮</button>
                    <button class="fm-play" aria-label="پخش">▶</button>
                    <button class="fm-next" aria-label="آهنگ بعدی">⏭</button>
                </div>
                <div class="fm-timeline">
                    <span class="fm-current-time">0:00</span>
                    <input class="fm-seek" type="range" min="0" max="1000" value="0"
                           aria-label="موقعیت پخش آهنگ">
                    <span class="fm-duration">0:00</span>
                </div>
            </div>
            <button class="fm-close" aria-label="بستن کنترلر">×</button>
        `;

        document.body.appendChild(controller);

        const $ = selector => controller.querySelector(selector);
        const cover = $(".fm-cover");
        const title = $(".fm-title");
        const artist = $(".fm-artist");
        const playButton = $(".fm-play");
        const seek = $(".fm-seek");
        const currentTime = $(".fm-current-time");
        const duration = $(".fm-duration");

        const formatTime = seconds => {
            if (!Number.isFinite(seconds)) return "0:00";
            const min = Math.floor(seconds / 60);
            const sec = Math.floor(seconds % 60);
            return min + ":" + String(sec).padStart(2, "0");
        };

        function updateButtons() {
            const playing = current >= 0 && !audios[current].paused;
            playButton.textContent = playing ? "Ⅱ" : "▶";
            playButton.setAttribute("aria-label", playing ? "توقف موقت" : "پخش");
            audios.forEach((audio, i) => {
                const button = catalog.querySelector(`[data-play-index="${i}"]`);
                if (button) button.innerHTML = i === current && playing
                    ? "<span>Ⅱ</span> توقف موقت"
                    : "<span>▶</span> پخش آهنگ";
            });
        }

        function updateMediaSession() {
            if (!("mediaSession" in navigator) || current < 0) return;
            navigator.mediaSession.playbackState =
                audios[current].paused ? "paused" : "playing";
        }

        function updateProgress() {
            if (current < 0) return;
            const audio = audios[current];
            const d = Number.isFinite(audio.duration) ? audio.duration : 0;
            seek.value = d ? Math.round(audio.currentTime / d * 1000) : 0;
            currentTime.textContent = formatTime(audio.currentTime);
            duration.textContent = formatTime(d);
        }

        function selectTrack(index) {
            if (index < 0 || index >= tracks.length) return;
            current = index;
            const song = tracks[index];
            const audio = audios[index];

            cover.src = song.cover || "./assets/images/covers/default.jpg";
            title.textContent = song.title || "بدون عنوان";
            artist.textContent = song.artist || "احمد رضایی";
            controller.classList.add("is-visible");

            if ("mediaSession" in navigator) {
                try {
                    navigator.mediaSession.metadata = new MediaMetadata({
                        title: song.title || "بدون عنوان",
                        artist: song.artist || "احمد رضایی",
                        album: "آرشیو موسیقی احمد رضایی",
                        artwork: song.cover ? [
                            { src: new URL(song.cover, document.baseURI).href, sizes: "512x512" }
                        ] : []
                    });
                } catch (e) {
                    console.warn("Media metadata unavailable:", e);
                }
            }

            updateProgress();
            updateButtons();
        }

        async function playTrack(index) {
            selectTrack(index);
            audios.forEach((audio, i) => {
                if (i !== index) audio.pause();
            });

            try {
                await audios[index].play();
            } catch (error) {
                console.error("Playback failed:", error);
                title.textContent = "پخش ناموفق؛ فایل آهنگ را بررسی کنید";
            }
            updateButtons();
            updateMediaSession();
        }

        function togglePlay() {
            if (current < 0) return playTrack(0);
            if (audios[current].paused) {
                playTrack(current);
            } else {
                audios[current].pause();
            }
        }

        function nextTrack() {
            if (current < 0) return playTrack(0);
            playTrack((current + 1) % tracks.length);
        }

        function previousTrack() {
            if (current < 0) return playTrack(0);
            if (audios[current].currentTime > 3) {
                audios[current].currentTime = 0;
                return;
            }
            playTrack((current - 1 + tracks.length) % tracks.length);
        }

        catalog.addEventListener("click", event => {
            const button = event.target.closest("[data-play-index]");
            if (button) playTrack(Number(button.dataset.playIndex));
        });

        audios.forEach((audio, index) => {
            audio.addEventListener("play", () => {
                audios.forEach((other, i) => {
                    if (i !== index) other.pause();
                });
                selectTrack(index);
                updateButtons();
                updateMediaSession();
            });

            audio.addEventListener("pause", () => {
                if (current === index) {
                    updateButtons();
                    updateMediaSession();
                }
            });

            audio.addEventListener("timeupdate", () => {
                if (current === index) updateProgress();
            });

            audio.addEventListener("loadedmetadata", () => {
                if (current === index) updateProgress();
            });

            audio.addEventListener("ended", () => {
                if (current === index) nextTrack();
            });

            audio.addEventListener("error", () => {
                console.error("Audio file error:", tracks[index].audioUrl);
            });
        });

        $(".fm-play").addEventListener("click", togglePlay);
        $(".fm-next").addEventListener("click", nextTrack);
        $(".fm-prev").addEventListener("click", previousTrack);

        $(".fm-close").addEventListener("click", () => {
            if (current >= 0) audios[current].pause();
            controller.classList.remove("is-visible");
        });

        seek.addEventListener("input", () => {
            if (current < 0) return;
            const audio = audios[current];
            if (Number.isFinite(audio.duration)) {
                audio.currentTime = Number(seek.value) / 1000 * audio.duration;
            }
        });

        if ("mediaSession" in navigator) {
            const actions = {
                play: () => current < 0 ? playTrack(0) : playTrack(current),
                pause: () => { if (current >= 0) audios[current].pause(); },
                previoustrack: previousTrack,
                nexttrack: nextTrack,
                stop: () => {
                    if (current >= 0) {
                        audios[current].pause();
                        audios[current].currentTime = 0;
                    }
                },
                seekto: details => {
                    if (current >= 0 && Number.isFinite(details.seekTime)) {
                        audios[current].currentTime = details.seekTime;
                    }
                }
            };

            Object.entries(actions).forEach(([name, handler]) => {
                try {
                    navigator.mediaSession.setActionHandler(name, handler);
                } catch (_) {}
            });
        }

        updateButtons();

    } catch (error) {
        console.error("Music archive error:", error);
        catalog.textContent = "بارگذاری آرشیو موسیقی با خطا مواجه شد.";
    }
});