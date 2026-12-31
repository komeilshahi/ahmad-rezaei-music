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

        catalog.innerHTML = data.songs.map((song, index) => `
            <article class="track-card" data-track-index="${index}">
                <img src="${escapeHTML(song.cover || "./assets/images/covers/default.jpg")}"
                     alt="${escapeHTML(song.title)}" loading="lazy">
                <h3>${escapeHTML(song.title)}</h3>
                <p>${escapeHTML(song.artist || data.artist || "احمد رضایی")}</p>

                <button class="track-play-button" type="button"
                        aria-label="پخش آهنگ ${escapeHTML(song.title)}">
                    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" style="display:block;flex:none" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M8 5.5v13l10.5-6.5z"/></svg>
                    <span class="track-play-label">پخش آهنگ</span>
                </button>

                <audio controls preload="none"
                       src="${escapeHTML(song.audioUrl || "")}"
                       aria-label="پخش آهنگ ${escapeHTML(song.title)}">
                    مرورگر شما از پخش صوت پشتیبانی نمی‌کند.
                </audio>
            </article>
        `).join("");

        const audios = Array.from(catalog.querySelectorAll("audio"));
        const buttons = Array.from(catalog.querySelectorAll(".track-play-button"));

        audios.forEach((audio, index) => {
            const button = buttons[index];
            const label = button.querySelector(".track-play-label");
            const song = data.songs[index];

            button.addEventListener("click", async () => {
                if (!audio.paused && !audio.ended) {
                    audio.pause();
                    return;
                }

                label.textContent = "در حال پخش...";

                try {
                    await audio.play();
                } catch (error) {
                    label.textContent = "پخش نشد؛ دوباره تلاش کنید";
                    console.error("Play failed:", song.audioUrl, error);
                }
            });

            audio.addEventListener("play", () => {
                label.textContent = "توقف پخش";
                button.classList.add("is-playing");
                button.setAttribute("aria-label", "توقف پخش آهنگ " + song.title);

                audios.forEach((other, otherIndex) => {
                    if (otherIndex !== index) other.pause();
                });
            });

            audio.addEventListener("pause", () => {
                if (audio.ended) return;
                label.textContent = "پخش آهنگ";
                button.classList.remove("is-playing");
                button.setAttribute("aria-label", "پخش آهنگ " + song.title);
            });

            audio.addEventListener("ended", () => {
                label.textContent = "پخش آهنگ";
                button.classList.remove("is-playing");
                button.setAttribute("aria-label", "پخش آهنگ " + song.title);

                const next = audios[index + 1];
                if (next) {
                    next.play().catch(error =>
                        console.warn("پخش خودکار آهنگ بعدی انجام نشد:", error)
                    );
                }
            });

            audio.addEventListener("error", () => {
                label.textContent = "پخش نشد؛ تلاش دوباره";
                button.classList.remove("is-playing");
                console.error("خطا در دریافت فایل صوتی:", song.audioUrl, audio.error);
            });
        });

    } catch (error) {
        console.error("Music archive error:", error);
        catalog.textContent = "بارگذاری آرشیو موسیقی با خطا مواجه شد.";
    }
});