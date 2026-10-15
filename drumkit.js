const drumPads = document.querySelectorAll("button[data-sound]");

drumPads.forEach((pad) => {
    pad.addEventListener("click", () => {
        playSound(pad.dataset.sound);
    });
});