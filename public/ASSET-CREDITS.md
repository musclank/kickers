# 3D asset credits

KICKERS uses the following externally hosted GLB character assets:

- **Footballer** — vinish.dev, Creative Commons Attribution 4.0. https://vinish.dev/free-3d-models/athletes. Rigged character with Idle, Walk and Run animation clips; used as the primary striker when the asset and clips load successfully.
- **Soccer Player Kicking Ball** — Mint, CC0 1.0 Universal. https://mint.gg/free-3d-models/soccer-player-kicking-ball. Retained as the striker fallback.
- **Football Goalkeeper** — Mint, CC0 1.0 Universal. https://mint.gg/free-3d-models/football-goalkeeper

The Mint striker fallback and Mint goalkeeper are static meshes (not rigged); KICKERS animates their parent transforms for run-up and goalkeeper dive motion. The vinish.dev striker is rigged and uses its supplied skeletal Idle and Run/Walk clips through Three.js AnimationMixer. If the rigged model fails validation or its host is unavailable, the game falls back to the static Mint model and procedural character. The goalkeeper remains on the existing static model while a compatible, licensed keeper rig and dive clips are being validated.
