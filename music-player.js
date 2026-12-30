(() => {
    "use strict";

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    async function initAhmadMusicPlayer() {
        const catalog = document.querySelector("#music-catalog");
        if (!catalog || catalog.dataset.playerInitialized === "true") return;
        catalog.dataset.playerInitialized = "true";

        const songsUrl = new URL("./data/songs.json", document.baseURI);
        songsUrl.searchParams.set("v", String(Date.now()));

        try {
            const response = await fetch(songsUrl.href, { cache: "no-store" });
            if (!response.ok) throw new Error("songs.json HTTP " + response.status);

            const data = await response.json();
            if (!Array.isArray(data.songs) || data.songs.length === 0) {
                catalog.textContent = "آرشیو موسیقی خالی است.";
                return;
            }

            catalog.innerHTML = data.songs.map((song, index) => {
                const audioUrl = new URL(song.audioUrl || "", document.baseURI).href;
                const coverUrl = new URL(song.cover || "./assets/images/covers/default.jpg", document.baseURI).href;

                return `
                    <article class="track-card" data-track-index="${index}">
                        <img src="${escapeHTML(coverUrl)}"
                             alt="${escapeHTML(song.title)}" loading="lazy">
                        <h3>${escapeHTML(song.title)}</h3>
                        <p>${escapeHTML(song.artist || data.artist || "احمد رضایی")}</p>
                        <button class="track-play-button" type="button"
                                aria-label="پخش آهنگ ${escapeHTML(song.title)}">
                            <span aria-hidden="true">▶</span>
                            <span class="track-play-label">پخش آهنگ</span>
                        </button>
                        <audio controls preload="metadata"
                               src="${escapeHTML(audioUrl)}"
                               aria-label="پخش آهنگ ${escapeHTML(song.title)}"></audio>
                    </article>
                `;
            }).join("");

            const cards = Array.from(catalog.querySelectorAll(".track-card"));
            const audios = cards.map(card => card.querySelector("audio"));

            function updateButton(index, playing, message) {
                const button = cards[index]?.querySelector(".track-play-button");
                const label = button?.querySelector(".track-play-label");
                if (!button || !label) return;
                label.textContent = message || (playing ? "توقف پخش" : "پخش آهنگ");
                button.classList.toggle("is-playing", playing);
                button.setAttribute("aria-label",
                    (playing ? "توقف پخش آهنگ " : "پخش آهنگ ") + (data.songs[index]?.title || ""));
            }

            catalog.addEventListener("click", async event => {
                const button = event.target instanceof Element
                    ? event.target.closest(".track-play-button")
                    : null;
                if (!button || !catalog.contains(button)) return;

                event.preventDefault();
                const card = button.closest(".track-card");
                const index = Number(card?.dataset.trackIndex);
                const audio = audios[index];
                if (!audio || !Number.isInteger(index)) {
                    const label = button.querySelector(".track-play-label");
                    if (label) label.textContent = "فایل پخش پیدا نشد";
                    return;
                }

                if (!audio.paused && !audio.ended) {
                    audio.pause();
                    return;
                }

                audios.forEach((other, otherIndex) => {
                    if (other !== audio && !other.paused) {
                        other.pause();
                        updateButton(otherIndex, false);
                    }
                });

                if (audio.ended) audio.currentTime = 0;
                updateButton(index, false, "در حال بارگذاری صدا...");

                try {
                    if (!audio.src) {
                        audio.src = new URL(data.songs[index].audioUrl, document.baseURI).href;
                        audio.load();
                    }
                    await audio.play();
                } catch (error) {
                    updateButton(index, false, "پخش ناموفق؛ کنترل صوتی را امتحان کنید");
                    console.error("AHMAD MUSIC PLAY ERROR:", {
                        title: data.songs[index]?.title,
                        source: audio.currentSrc || audio.src,
                        error
                    });
                }
            });

            audios.forEach((audio, index) => {
                audio.addEventListener("play", () => {
                    updateButton(index, true);
                    audios.forEach((other, otherIndex) => {
                        if (other !== audio && !other.paused) {
                            other.pause();
                            updateButton(otherIndex, false);
                        }
                    });
                });

                audio.addEventListener("pause", () => {
                    if (!audio.ended) updateButton(index, false);
                });

                audio.addEventListener("ended", () => {
                    updateButton(index, false);
                    const next = audios[index + 1];
                    if (next) {
                        next.play().catch(error =>
                            console.warn("پخش خودکار آهنگ بعدی انجام نشد:", error)
                        );
                    }
                });

                audio.addEventListener("error", () => {
                    updateButton(index, false, "خطا در فایل صوتی");
                    console.error("AHMAD AUDIO FILE ERROR:", {
                        title: data.songs[index]?.title,
                        source: audio.currentSrc || audio.src,
                        mediaError: audio.error
                    });
                });
            });
        } catch (error) {
            console.error("AHMAD MUSIC ARCHIVE INIT ERROR:", error);
            catalog.textContent = "بارگذاری آرشیو موسیقی با خطا مواجه شد.";
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initAhmadMusicPlayer, { once: true });
    } else {
        initAhmadMusicPlayer();
    }
})();
