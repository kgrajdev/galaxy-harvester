import type GameState from "../models/GameState";
import { ACHIEVEMENTS } from "../utils/achievements";
import SaveSystem from "./SaveSystem";

const CHECK_EVENTS = [
    'playfieldReady',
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

        const unlocked = ACHIEVEMENTS.filter(achievement =>
            !state.achievements.includes(achievement.id) && achievement.condition(state)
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
