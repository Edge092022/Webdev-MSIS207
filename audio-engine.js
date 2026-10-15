const soundSources = {
    kick: "assets/sounds/kick.wav",
    snare: "assets/sounds/snare-h.wav",
    hihat: "assets/sounds/hihat-closed.wav"
};
async function playSound(soundId) {
    if (!Object.hasOwn(soundSources, soundId)) {
        console.warn("Unknown sound:", soundId);
        return false;
    }

    const voice = new Audio(soundSources[soundId]);

    try {
        await voice.play();
        return true;
    } catch (error) {
        console.warn("Unable to play sound:", soundId, error);
        return false;
    }
}