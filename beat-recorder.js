let recorderState = "idle";
let recordingStartedAt = 0;
const beatQueue = [];

function startRecording() {
    if (recorderState !== "idle") return;

    beatQueue.length = 0;
    recordingStartedAt = performance.now();
    recorderState = "recording";

    updateRecorderUI();
}

function stopRecording() {
    if (recorderState !== "recording") return;

    recorderState = "idle";
    updateRecorderUI();
}

function recordBeat(soundId) {
    if (recorderState !== "recording") return;
    if (!Object.hasOwn(soundSources, soundId)) return;

    beatQueue.push({
        soundId: soundId,
        offsetMs: performance.now() - recordingStartedAt
    });

    updateRecorderUI();
}

function replayRecording() {
    if (recorderState !== "idle") return;

    if (beatQueue.length === 0) {
        console.info("No beats to replay.");
        return;
    }

    const playbackQueue = [...beatQueue];
    const replayStartedAt = performance.now();

    recorderState = "replaying";
    updateRecorderUI();

    function dispatchNext() {
        const elapsedMs = performance.now() - replayStartedAt;

        while (
            playbackQueue.length > 0 &&
            playbackQueue[0].offsetMs <= elapsedMs
        ) {
            const beat = playbackQueue.shift();
            playSound(beat.soundId);
        }

        if (playbackQueue.length === 0) {
            recorderState = "idle";
            updateRecorderUI();
            return;
        }

        const delayMs = Math.max(
            0,
            playbackQueue[0].offsetMs -
                (performance.now() - replayStartedAt)
        );

        setTimeout(dispatchNext, delayMs);
    }

    dispatchNext();
}

function clearRecording() {
    if (recorderState !== "idle") return;

    beatQueue.length = 0;
    updateRecorderUI();
}

function updateRecorderUI() {
    const isIdle = recorderState === "idle";
    const hasBeats = beatQueue.length > 0;

    document.getElementById("record-button").disabled = !isIdle;

    document.getElementById("stop-button").disabled =
        recorderState !== "recording";

    document.getElementById("replay-button").disabled =
        !isIdle || !hasBeats;

    document.getElementById("clear-button").disabled =
        !isIdle || !hasBeats;

    document.querySelectorAll("button[data-sound]").forEach((pad) => {
        pad.disabled = recorderState === "replaying";
    });

    document.getElementById("recorder-status").textContent =
        `${recorderState} — ${beatQueue.length} beats recorded.`;
}

document.getElementById("record-button")
    .addEventListener("click", startRecording);

document.getElementById("stop-button")
    .addEventListener("click", stopRecording);

document.getElementById("replay-button")
    .addEventListener("click", replayRecording);

document.getElementById("clear-button")
    .addEventListener("click", clearRecording);

updateRecorderUI();