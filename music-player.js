document.addEventListener("DOMContentLoaded", async () => {
    const catalog = document.querySelector("#music-catalog");
    if (!catalog) return;

    try {
        // Use a versioned URL and bypass browser/CDN cache so new tracks appear.
        const songsUrl = new URL("./data/songs.json", document.baseURI);
        songsUrl.searchParams.set("v", "20261227-archive-refresh-2");

        const response = await fetch(songsUrl.toString(), {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`دریافت فهرست آهنگ‌ها ناموفق بود (HTTP ${response.status})`);
        }

        const data = await response.json();

        if (!Array.isArray(data.songs) || data.songs.length === 0) {
            catalog.innerHTML = '<p class="empty-message">آرشیو موسیقی به‌زودی تکمیل می‌شود.</p>';
            return;
        }

        catalog.innerHTML = data.songs.map(song => `
            <article class="track-card">
                <img
                    src="${song.cover || "./assets/images/covers/default.jpg"}"
                    alt="جلد آهنگ ${song.title}"
                    loading="lazy"
                >
                <h3>${song.title}</h3>
                ${song.releaseYear ? `<p>${song.releaseYear}</p>` : ""}
                ${song.audioUrl
                    ? `<audio controls preload="none" src="${song.audioUrl}"></audio>`
                    : "<p>فایل صوتی هنوز اضافه نشده است.</p>"
                }
            </article>
        `).join("");

        const audioPlayers = Array.from(catalog.querySelectorAll("audio"));

        audioPlayers.forEach((player, index) => {
            player.addEventListener("play", () => {
                audioPlayers.forEach(other => {
                    if (other !== player) other.pause();
                });
            });

            player.addEventListener("ended", async () => {
                if (!audioPlayers.length) return;

                const nextPlayer = audioPlayers[(index + 1) % audioPlayers.length];
                try {
                    nextPlayer.currentTime = 0;
                    await nextPlayer.play();
                } catch (playError) {
                    console.warn("Auto-next playback blocked:", playError);
                    let notice = catalog.querySelector(".autoplay-notice");
                    if (!notice) {
                        notice = document.createElement("p");
                        notice.className = "autoplay-notice";
                        notice.setAttribute("role", "status");
                        catalog.prepend(notice);
                    }
                    notice.textContent = "برای ادامه پخش، دکمه پخش آهنگ بعدی را لمس کنید.";
                }
            });
        });
    } catch (error) {
        console.error("Music archive error:", error);
        catalog.textContent = "دریافت آرشیو موسیقی با خطا مواجه شد. صفحه را تازه‌سازی کنید.";
    }
});
