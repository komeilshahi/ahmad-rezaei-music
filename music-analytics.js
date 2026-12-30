(() => {
    "use strict";

    // Track real audio playback without changing the music player itself.
    if (window.__ahmadMusicAnalyticsInstalled) return;
    window.__ahmadMusicAnalyticsInstalled = true;

    const sendSongEvent = (eventName, audio) => {
        if (!(audio instanceof HTMLAudioElement)) return;

        const card = audio.closest(".track-card");
        if (!card) return;

        const title = card.querySelector("h3")?.textContent?.trim();
        if (!title || typeof window.gtag !== "function") return;

        const rawIndex = Number(card.dataset.trackIndex);
        const parameters = {
            song_title: title,
            transport_type: "audio"
        };

        if (Number.isInteger(rawIndex) && rawIndex >= 0) {
            parameters.song_index = rawIndex + 1;
        }

        window.gtag("event", eventName, parameters);
    };

    // Media events do not bubble, so capture them at the document level.
    document.addEventListener("play", (event) => {
        sendSongEvent("song_play", event.target);
    }, true);

    document.addEventListener("ended", (event) => {
        sendSongEvent("song_complete", event.target);
    }, true);
})();
