import Phaser from 'phaser';
import type GameState from "../models/GameState";
import { AchievementManager } from "../systems/AchievementManager";
import NotificationManager from "../systems/NotificationManager";
import SoundManager from "../utils/sound-manager";

export default class UIScene extends Phaser.Scene {
    constructor() {
        super('UIScene');
    }

    create() {
        const notifications = new NotificationManager(this);
        const achievements = new AchievementManager(this.game);
        this.game.events.on('achievementUnlocked', this.playAchievementSound, this);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            achievements.destroy();
            notifications.destroy();
            this.game.events.off('achievementUnlocked', this.playAchievementSound, this);
        });
    }

    private playAchievementSound() {
        const state: GameState = this.registry.get('gameState');
        SoundManager.getInstance(this, state).playAchievementUnlockedSound();
    }
}
