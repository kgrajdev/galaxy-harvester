import Phaser from 'phaser';
import type GameState from "../models/GameState";
import { PLAY_SESSION_KEY, recordPlayTime, savePlaySession, type PlaySession } from "../utils/play-time";
import SaveSystem from "./SaveSystem";

const SAVE_INTERVAL_MS = 15_000;
const MAX_FRAME_GAP_MS = 1000;

export default class PlayTimeTracker {
    private session?: PlaySession;
    private lastFrameTime?: number;
    private lastSavedTotal: number;

    constructor(
        private scene: Phaser.Scene,
        private state: GameState,
        private saveSystem: SaveSystem
    ) {
        this.lastSavedTotal = state.totalPlayedMs;
    }

    start() {
        const station = this.state.station;
        if (this.session || !station) return;

        const existing: PlaySession | undefined = this.scene.registry.get(PLAY_SESSION_KEY);
        this.session = existing?.stationId === station.id ? existing : { stationId: station.id, playedMs: 0 };
        this.scene.registry.set(PLAY_SESSION_KEY, this.session);

        document.addEventListener('visibilitychange', this.checkpoint);
        window.addEventListener('pagehide', this.checkpoint);
        this.scene.events.on(Phaser.Scenes.Events.PAUSE, this.checkpoint);
        this.scene.events.on(Phaser.Scenes.Events.SLEEP, this.checkpoint);
    }

    tick(time: number) {
        if (!this.session || document.visibilityState !== 'visible') return;

        const previous = this.lastFrameTime;
        this.lastFrameTime = time;
        if (previous === undefined) return;

        const elapsed = time - previous;
        // A suspended browser or sleeping device can resume with a large timestamp jump.
        if (elapsed <= 0 || elapsed > MAX_FRAME_GAP_MS) return;

        const previousSecond = Math.floor(this.session.playedMs / 1000);
        this.session.playedMs += elapsed;
        const newDay = recordPlayTime(this.state, elapsed);
        if (newDay || Math.floor(this.session.playedMs / 1000) !== previousSecond) {
            this.scene.game.events.emit('playTimeUpdated');
        }
        if (newDay || this.state.totalPlayedMs - this.lastSavedTotal >= SAVE_INTERVAL_MS) this.save();
    }

    destroy() {
        this.checkpoint();
        document.removeEventListener('visibilitychange', this.checkpoint);
        window.removeEventListener('pagehide', this.checkpoint);
        this.scene.events.off(Phaser.Scenes.Events.PAUSE, this.checkpoint);
        this.scene.events.off(Phaser.Scenes.Events.SLEEP, this.checkpoint);
        this.session = undefined;
    }

    private checkpoint = () => {
        this.lastFrameTime = undefined;
        this.save();
    };

    private save() {
        if (this.lastSavedTotal === this.state.totalPlayedMs) return;
        this.saveSystem.save(this.state);
        if (this.session) savePlaySession(this.session);
        this.lastSavedTotal = this.state.totalPlayedMs;
    }
}
