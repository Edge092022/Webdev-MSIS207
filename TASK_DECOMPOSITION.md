# HW2 — Drum Kit Engine (Contract-First)

## 1. Scope and source of requirements

Source: the HW2 assignment excerpt supplied by the student in chat.
Mandatory order: commit the HTML data-sound contract; implement independent polyphonic audio; add keydown handling with event.repeat suppression; implement a timestamped FIFO beat recorder.
Live defense: change keybindings and verify the refactor within three minutes.
Use vanilla HTML, CSS, and JavaScript with no libraries, frameworks, or CDNs.
Create a separate HW2 folder and GitHub repository. Do not modify HW1.

The pad count, sound names, initial keybindings, recording controls, and playback timing tolerance are not specified in the excerpt. The following are proposed implementation decisions, not additional instructor requirements. Revise this plan if a fuller assignment specifies otherwise.

## 2. Work Breakdown Structure (WBS)

- HW2: Drum Kit Engine
  - T-00: Create an isolated repository and commit this plan.
  - T-01: Define the HTML data-sound contract and commit it before any JavaScript.
    - T-01.1: Choose sound identifiers and local audio assets.
    - T-01.2: Create semantic HTML pads and document their contract.
    - T-01.3: Verify the markup and commit the contract.
  - T-02: Implement and verify independent polyphonic audio.
    - T-02.1: Resolve sound identifiers to local audio assets.
    - T-02.2: Play each hit as an independent voice and handle failures.
    - T-02.3: Connect pad activation to the engine; verify and commit.
  - T-03: Implement keyboard input.
    - T-03.1: Define one editable key-to-sound mapping.
    - T-03.2: Add keydown handling and suppress event.repeat.
    - T-03.3: Verify remapping and commit.
  - T-04: Implement the FIFO beat recorder and replay.
    - T-04.1: Define recorder states, queue entries, and timestamps.
    - T-04.2: Record accepted live hits in arrival order.
    - T-04.3: Replay in FIFO order using recorded timing.
    - T-04.4: Verify edge cases and commit.
  - T-05: Add responsive CSS and visible control states in a separate commit.
  - T-06: Run integration checks, rehearse the defense, and commit evidence.

Dependency: T-00 → T-01 → T-02 → T-03 → T-04 → T-05 → T-06.
Do not create or edit JavaScript before the T-01 contract commit exists.

## 3. Contracts

### C-01: HTML sound identity

- Each drum pad is a native button with an accessible sound label and an explicit button type.
- Every pad has a non-empty data-sound value identifying a sound, not a keyboard key or display label.
- Use one pad per sound identifier initially. Every identifier resolves to an existing local asset in the later audio catalog.
- Changing a keyboard binding must not change a sound identifier or audio asset path.
- Record the chosen sound identifiers and asset paths below during T-01, before its commit.
- This contract commit contains HTML and contract documentation; it contains no JavaScript implementation.
#### Confirmed HTML contract

- The drum pads are native buttons with type="button".
- Kick uses data-sound="kick".
- Snare uses data-sound="snare".
- Hi-Hat uses data-sound="hihat".
- These values identify sounds independently of keyboard bindings.
- Changing a keyboard binding must not change these sound identifiers.

Verification: The student inspected all three buttons in browser DevTools
and confirmed that their data-sound values match this contract.
Audio playback has not been implemented or tested.

| Sound identifier | Pad label | Local asset path |
| --- | --- | --- |
| kick | Kick | assets/sounds/kick.wav |
| snare | Snare | assets/sounds/snare-h.wav |
| hihat | Hi-Hat | assets/sounds/hihat-closed.wav |

#### Audio asset provenance

- Collection: BushDrum.
- Publisher: EwonRael on GitHub.
- Source repository: https://github.com/EwonRael/BushDrum
- Source description: WAV samples of the LinnDrum drum machine.
- Published license: CC0 1.0 Universal.
- License source: https://github.com/EwonRael/BushDrum/blob/main/LICENSE
- Local license copy: assets/sounds/LICENSE-BushDrum.txt

| Local file | Original source |
| --- | --- |
| assets/sounds/kick.wav | https://github.com/EwonRael/BushDrum/blob/main/kick.wav |
| assets/sounds/snare-h.wav | https://github.com/EwonRael/BushDrum/blob/main/snare-h.wav |
| assets/sounds/hihat-closed.wav | https://github.com/EwonRael/BushDrum/blob/main/hihat-closed.wav |

Modifications: None. Original filenames and audio content are retained.

Verification: The student downloaded all three WAV files and confirmed
that each file plays locally. Website audio playback is not implemented.
### C-02: Independent audio engine

- Input: a sound identifier. The engine has no dependency on keyboard events, DOM elements, or recorder state.
- Every playback request creates an independent voice. Repeated hits of the same sound and simultaneous different sounds can overlap without cutting off existing voices.
- Output: a result or completion signal that callers can use to handle playback failures without an unhandled rejection.
- Unknown identifiers or missing assets produce a controlled failure; later valid hits still work.
- Finished voices are released. No global stop or shared currentTime reset is used to play a new hit.

### C-03: Input and keybindings

- A single keybinding table maps normalized event.key values to stable sound identifiers.
- Ignore event.repeat events before requesting playback or recording a hit.
- Normalize letter case consistently; ignore unbound keys, composing input, modified shortcuts, and typing in editable controls.
- Prevent default behavior only for an accepted drum shortcut.
- Pointer activation and accepted keyboard shortcuts use one live-hit entry point; the audio engine remains unaware of the input source.
- Native Enter/Space activation of focused buttons must not cause duplicate hits. Holding an activation key must not create repeated drum hits.
- Visible key hints match the binding table. A remap must not require edits to the audio engine or recorder.

### C-04: FIFO recorder and timing

- Proposed states: Idle, Recording, and Replaying. Recording and replay cannot run simultaneously.
- Start Recording clears the previous recording and captures a monotonic start time.
- Each accepted live hit while Recording appends one event containing soundId and offsetMs, measured in milliseconds since recording started using the same monotonic clock.
- Queue order is arrival order. Offsets are non-negative and non-decreasing; equal timestamps retain insertion order.
- Store sound identities, not key names. Remapping keys does not alter existing recordings.
- Stop Recording retains the queue. Clear empties it while Idle.
- Replay consumes a working copy from the front in FIFO order and preserves the original recording for repeated replay.
- Schedule events against one replay start time using their offsets, avoiding accumulated delay from a chain of relative waits. Dispatch already-due entries from the front in order.
- Preserve the delay before the first hit. Replay uses the same independent audio engine and does not record its own hits.
- Disable conflicting controls and live drum input during replay. Repeated Replay requests cannot create concurrent replay schedules.
- Empty replay is a safe no-op with clear feedback. Return to Idle after dispatching the final event; its audio may finish naturally.
- Browser timers and audio loading are not sample-accurate. Compare dispatch timing separately from audible timing; preload assets before timing checks.

## 4. Acceptance criteria and verification

All results start as Not run. Mark a check Passed only after the student supplies actual observations, screenshots, console output, or Git output. Planned behavior is not evidence.

| ID | Acceptance criterion / verification procedure | Status |
| --- | --- | --- |
| V-00 | Open HW2 in VS Code. Confirm its path and repository root are separate from HW1. Inspect staged files before the plan commit. | Not run |
| V-01 | Inspect every pad: native button, accessible label, valid data-sound; confirm its listed asset exists. Inspect the contract commit and Git history: no JS implementation appears before it. | Not run |
| V-02 | Before adding keyboard or recorder code, invoke the audio entry point through a temporary manual check; play two different sounds and hit the same sound rapidly at least three times. Existing tails remain audible. | Not run |
| V-03 | Activate each pad. Each activation requests its matching sound once. Test an unknown sound and a temporarily unavailable asset: controlled feedback, no unhandled error; valid playback still works. Restore assets afterward. | Not run |
| V-04 | Tap each bound key once: one hit each. Hold a key for two seconds: only the initial hit, no repeated queue or playback requests. Release and press again: one new hit. | Not run |
| V-05 | Test uppercase letters, unbound keys, typing in editable fields, and shortcuts. Test focused-pad Enter/Space taps and holds: no duplicate or repeating hits. | Not run |
| V-06 | Record three distinct hits with unequal gaps, including a delayed first hit; stop and inspect the queue: three soundIds in arrival order with non-decreasing offsets. Idle hits are not recorded. | Not run |
| V-07 | Replay V-06 twice: same order, first-hit delay, and rhythm; original queue unchanged, no self-recording. Log dispatch offsets temporarily and compare with recorded offsets in a foreground tab. Proposed target: each dispatch within 100 ms; report actual deviations and environment. | Not run |
| V-08 | Check empty recording/replay, Clear, rapid hits, equal-offset queue entries, repeated Replay, blocked live input during replay, and return to Idle. No concurrent replay or console error. | Not run |
| V-09 | Change one binding and its visible hint; new key works, old key stops, audio and recorder internals stay unchanged. Replay an existing recording successfully after remapping. Complete within 3 minutes. | Not run |
| V-10 | Inspect layout at 375 px and desktop widths: no horizontal overflow, readable labels, visible focus, usable recorder controls. Run the complete click → key → record → stop → replay flow; inspect Console and Network. | Not run |
| V-11 | Inspect Git history and GitHub files: separate HW2 repository, required commit order, no unrelated files, final working tree clean. | Not run |

## 5. Commit plan

Stage explicit files and review the staged diff before each commit. Do not combine future subtasks into the current commit. Temporary verification instrumentation should be removed before implementation commits unless intentionally retained as a documented diagnostic.

| Order | Commit message | Scope / gate |
| --- | --- | --- |
| 1 | docs: add HW2 task decomposition | This plan only; confirm isolated repository. |
| 2 | feat(html): define data-sound contract | HTML, finalized contract table, and local audio assets with source/license notes where applicable; V-01 checked; no JS. |
| 3 | feat(audio): add independent polyphonic playback | Audio engine and pad connection; V-02–V-03 checked before keyboard work. |
| 4 | feat(input): add remappable keyboard controls | Binding table, key hints, repeat suppression, duplicate prevention; V-04–V-05 checked. |
| 5 | feat(recorder): add timestamped FIFO recording and replay | Recorder controls, queue, replay scheduling; V-06–V-08 checked. |
| 6 | feat(css): style drum pads and recorder controls | CSS and its HTML stylesheet link; V-10 layout checks. |
| 7 | docs: record HW2 verification and defense results | Actual evidence, limitations, and final verification status; V-09–V-11 checked. |

Update this document with actual results alongside the relevant commit when appropriate. A failed check stays Failed until retested; include the failure and fix rather than inventing a pass.

## 6. Three-minute live defense rehearsal

1. 0:00–0:30: Identify the requested old/new key and locate the single binding table.
2. 0:30–1:15: Update the binding; check collisions and update its visible hint.
3. 1:15–2:15: Verify the new key, old key, held-key suppression, and focused-button activation.
4. 2:15–3:00: Replay an existing recording; explain why stable sound identifiers keep the audio and recorder independent from keybindings.

Record actual rehearsal duration and outcome: Not run.

## 7. Evidence log

| Check ID | Actual observation | Evidence / commit hash | Result |
| --- | --- | --- | --- |
| Pending | No student test results supplied yet. | None | Not run |

## 8. Tutoring workflow

After the student confirms the plan commit, provide only the current subtask's copyable implementation. Explain briefly in Vietnamese; keep source, comments, and repository documentation in English. Ask the student to verify, report actual results, and commit that subtask separately before advancing.
### T-02 — Audio engine verification

Student-reported results:
- Kick, Snare, and Hi-Hat played successfully.
- Different sounds played together.
- Rapid repeated Snare hits played with overlapping audio.
- Clicking each pad played the matching sound.
- Unknown sound identifiers produced a controlled warning.
- A missing Kick asset produced a handled playback failure.
- Snare remained playable while the Kick asset was unavailable.
- The original Kick filename was restored and playback recovered.
- No uncaught errors remained after restoring the asset.

Result: Passed.
### T-03 — Keyboard verification

Student-reported results:
- A, S, and D played the matching sounds.
- Holding a bound key triggered one playback request.
- Releasing and pressing again triggered another hit.
- Focused-pad Enter and Space activation did not produce repeated hits.
- Key hints were generated from the binding table.
- Remapping Kick from A to Q updated its hint and behavior.
- The original A binding was restored.
- Shift+A played Kick; unbound Z produced no sound.
- Ctrl+A preserved its default action without playing Kick.
- No console errors were reported.

The temporary playback counter was removed.
Editable-field and composition-input checks have not been run.
The timed three-minute defense rehearsal is pending.
### T-04 — FIFO beat recorder verification

Student-reported manual test results:
- Recorded sound IDs and increasing timestamps in arrival order.
- Stopping recording prevented further queue additions.
- Replay preserved the observed beat order and rhythm.
- Consecutive Replay calls did not start concurrent playback.
- Replay preserved the original events and timestamps.
- The recorder returned to idle after replay.
- Record, Stop, Replay, and Clear controls worked.
- Three hits produced exactly three recorded events.
- Conflicting controls and drum pads were disabled during replay.
- Clear emptied the recording.
- Empty replay was handled without an uncaught error.
- The duplicate clearRecording declaration was removed.
- The complete control flow was retested without console errors.

Status: Passed for the manual checks listed above.
Precise replay timing and equal-timestamp ordering tests remain pending.