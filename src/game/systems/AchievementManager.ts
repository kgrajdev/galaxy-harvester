import type GameState from "../models/GameState";
import { ACHIEVEMENTS } from "../utils/achievements";
import { PLAY_SESSION_KEY, getSessionPlayedMs } from "../utils/play-time";
import SaveSystem from "./SaveSystem";

const CHECK_EVENTS = [
    'playfieldReady',
    'playTimeUpdated',
    'moneyChanged',
    'shipReturned',
    'shipPurchased',
    'upgradePurchased',
    'autopilotPurchased',
    'shipScrapped'
];

export class AchievementManager {
    constructor(private game: Phaser.Game, private saveSystem = new SaveSystem()) {
        for (const event of CHECK_EVENTS) this.game.events.on(event, this.check, this);
    }

    destroy() {
        for (const event of CHECK_EVENTS) this.game.events.off(event, this.check, this);
    }

    private check() {
        const state: GameState | null = this.game.registry.get('gameState');
        if (!state) return;

        const sessionPlayedMs = getSessionPlayedMs(state, this.game.registry.get(PLAY_SESSION_KEY));
        const unlocked = ACHIEVEMENTS.filter(achievement =>
            !state.achievements.includes(achievement.id) && achievement.condition(state, sessionPlayedMs)
        );
        if (!unlocked.length) return;

        state.achievements.push(...unlocked.map(achievement => achievement.id));
        this.saveSystem.save(state);

        for (const achievement of unlocked) {
            this.game.events.emit('notify', {
                title: 'Achievement Unlocked!',
                message: achievement.title
            });
            this.game.events.emit('achievementUnlocked', achievement);
        }
    }
}
