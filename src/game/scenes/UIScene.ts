import Phaser from 'phaser';
import GameState from "../models/GameState";
import NotificationManager from "../systems/NotificationManager";

export default class UIScene extends Phaser.Scene {
    notificationManager!: NotificationManager;
    state!: GameState;

    constructor() {
        super('UIScene');
    }

    create() {
        // Get shared state
        this.state = this.registry.get('gameState');

        // IMPORTANT: UI layer listens globally
        this.notificationManager = new NotificationManager(this);

        // Optional: listen to money events here too
        // this.game.events.on('moneyChanged', this.onMoneyChanged, this);

    }

    // onMoneyChanged(data: { balance: number }) {
        // If you later move money UI here, update it here
        // console.log('Money updated:', data.balance);
    // }

    shutdown() {
        // Clean up listeners when game closes scene system
        // this.game.events.off('moneyChanged', this.onMoneyChanged, this);
        this.notificationManager.destroy?.();
    }
}