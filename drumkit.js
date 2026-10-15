const drumPads = document.querySelectorAll("button[data-sound]");

drumPads.forEach((pad) => {
    pad.addEventListener("click", () => {
       triggerLiveHit(pad.dataset.sound);
    });
});
const keyBindings = {
    a: "kick",
    s: "snare",
    d: "hihat"
};
drumPads.forEach((pad) => {
    const binding = Object.entries(keyBindings).find(
        ([key, soundId]) => soundId === pad.dataset.sound
    );

    if (binding) {
        const keyHint = document.createElement("kbd");
        keyHint.textContent = binding[0].toUpperCase();
        pad.append(" ", keyHint);
    }
});
document.addEventListener("keydown", (event) => {
    if (event.repeat) {
    if (
        (event.key === "Enter" || event.key === " ") &&
        event.target instanceof Element &&
        event.target.closest("button[data-sound]")
    ) {
        event.preventDefault();
    }

    return;
}

if (event.isComposing) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    if (
        event.target instanceof Element &&
        event.target.closest(
            "input, textarea, select, [contenteditable]:not([contenteditable='false'])"
        )
    ) return;

    const key = event.key.toLowerCase();

    if (!Object.hasOwn(keyBindings, key)) return;

    event.preventDefault();
    triggerLiveHit(keyBindings[key]);
});
function triggerLiveHit(soundId) {
    if (recorderState === "replaying") return;
    if (!Object.hasOwn(soundSources, soundId)) return;

    recordBeat(soundId);
    playSound(soundId);
}