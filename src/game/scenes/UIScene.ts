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

    }
}