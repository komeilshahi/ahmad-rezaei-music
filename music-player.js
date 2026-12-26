document.addEventListener("DOMContentLoaded", async () => {
    const catalog = document.querySelector("#music-catalog");

    if (!catalog) return;

    try {
        const response = await fetch("./data/songs.json");

        if (!response.ok) {
            throw new Error("خطا در دریافت اطلاعات آهنگ‌ها");
        }

        const data = await response.json();

        if (!Array.isArray(data.songs) || data.songs.length === 0) {
            catalog.innerHTML = `
                <p class="empty-message">
                    آرشیو موسیقی به‌زودی تکمیل می‌شود.
                </p>
            `;
            return;
        }

        catalog.innerHTML = data.songs.map(song => `
            <article class="track-card">
                <img
                    src="${song.cover || "./assets/images/covers/default.jpg"}"
                    alt="جلد آهنگ ${song.title}"
                >

                <h3>${song.title}</h3>
                ${song.releaseYear ? `<p>${song.releaseYear}</p>` : ""}

                ${
                    song.audioUrl
                    ? `<audio controls preload="none" src="${song.audioUrl}"></audio>`
                    : `<p>فایل صوتی هنوز اضافه نشده است.</p>`
                }
            </article>
        `).join("");

        // AUTO NEXT PLAYBACK V1
        const audioPlayers = Array.from(
            catalog.querySelectorAll("audio")
        );

        audioPlayers.forEach((player, index) => {

            // Only one song plays at a time.
            player.addEventListener("play", () => {

                audioPlayers.forEach(other => {
                    if (other !== player) {
                        other.pause();
                    }
                });

                const notice = catalog.querySelector(".autoplay-notice");
                if (notice) notice.remove();
            });

            // Automatically start the next song when this one ends.
            player.addEventListener("ended", async () => {

                if (audioPlayers.length === 0) return;

                const nextIndex = (index + 1) % audioPlayers.length;
                const nextPlayer = audioPlayers[nextIndex];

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

                    notice.textContent =
                        "برای ادامه پخش، دکمه پخش آهنگ بعدی را لمس کنید.";
                }
            });
        });
    } catch (error) {
        console.error("Music archive error:", error);
        catalog.textContent = "دریافت آرشیو موسیقی با خطا مواجه شد.";
    }
});
