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
                <audio controls preload="none"
                       src="${escapeHTML(song.audioUrl || "")}"
                       aria-label="پخش آهنگ ${escapeHTML(song.title)}">
                    مرورگر شما از پخش صوت پشتیبانی نمی‌کند.
                </audio>
            </article>
        `).join("");

        const audios = Array.from(catalog.querySelectorAll("audio"));

        audios.forEach((audio, index) => {
            audio.addEventListener("play", () => {
                audios.forEach((other, otherIndex) => {
                    if (otherIndex !== index) other.pause();
                });
            });

            audio.addEventListener("ended", () => {
                const next = audios[index + 1];
                if (next) {
                    next.play().catch(error =>
                        console.warn("پخش خودکار آهنگ بعدی انجام نشد:", error)
                    );
                }
            });

            audio.addEventListener("error", () => {
                console.error("خطا در دریافت فایل صوتی:", data.songs[index]?.audioUrl,
                    audio.error);
            });
        });

    } catch (error) {
        console.error("Music archive error:", error);
        catalog.textContent = "بارگذاری آرشیو موسیقی با خطا مواجه شد.";
    }
});
