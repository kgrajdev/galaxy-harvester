import GameState, {AchievementDefinition} from "../models/GameState";
import {ACHIEVEMENTS} from "../utils/constants";

export class AchievementManager {
    private game: Phaser.Game;
    private state: GameState;

    constructor(game: Phaser.Game, state: GameState) {
        this.game = game;
        this.state = state;

        this.registerEvents();
    }

    private checkHandler = this.check.bind(this);

    private registerEvents() {
        this.game.events.on('moneyChanged', this.checkHandler);
        this.game.events.on('shipPurchased', this.checkHandler);
        this.game.events.on('shipReturned', this.checkHandler);
        this.game.events.on('upgradePurchased', this.checkHandler);
        this.game.events.on('autopilotPurchased', this.checkHandler);
        this.game.events.on('shipScrapped', this.checkHandler);
    }

    check() {
        this.checkAchievements();
    }

    private checkAchievements() {
        ACHIEVEMENTS.forEach(a => {
            if (!this.state.achievements.includes(a.id) && a.condition(this.state)) {
                this.unlock(a);
            }
        });
    }

    private unlock(a: AchievementDefinition) {
        this.state.achievements.push(a.id);

        this.game.events.emit('notify', {
            title: 'Achievement Unlocked!',
            message: a.title
        });

        this.game.events.emit('achievementUnlocked', a);
    }
}