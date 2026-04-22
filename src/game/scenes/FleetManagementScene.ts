import Phaser from 'phaser';
import GameState from "../models/GameState";
import {MAIN_MENU_ITEM_STYLES, SCENE_HEADING_STYLES, SHIP_TYPES} from "../utils/constants";
import {Ship} from "../models/Ship";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";

export default class FleetManagementScene extends Phaser.Scene {
    private state: GameState;
    backButton!: Phaser.GameObjects.Text;
    soundManager!: SoundManager;

    constructor() {
        super('FleetManagementScene');
    }

    init(data: { state: GameState }) {
        this.state = data.state;
    }

    create() {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();


        // ===== MENU BUTTON
        this.backButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Menu', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                this.scene.start('GameScene', { state: this.state });
            });

        this.add.text(gameWidth/2, gameHeight-gameHeight+25, 'Fleet Management', SCENE_HEADING_STYLES).setOrigin(0.5).setDepth(1000);

        this.renderShipShop();
        this.renderOwnedShips();
    }

    // 🛒 BUY SHIPS
    renderShipShop() {
        let y = 120;

        this.add.text(20, y - 30, 'Buy Ships', { color: '#ffff00' });

        SHIP_TYPES.forEach(type => {
            const btn = this.add.text(20, y,
                `${type.name} - ${type.cost}`,
                { color: '#ffffff' }
            ).setInteractive({useHandCursor: true});

            btn.on('pointerdown', () => {
                if (this.state.money < type.cost) return;

                this.state.money -= type.cost;

                const newShip: Ship = {
                    id: Phaser.Utils.String.UUID(),
                    typeId: type.id,
                    state: 'idle',
                    targetPlanetId: null,
                    speed: type.speed,
                    capacity: type.storage,
                    harvestRate: type.harvestRate,
                    progress: 0,
                    cargo: 0,
                    actionStart: 0,
                    actionDuration: 0,
                    autoPilot: false
                };

                this.state.ships.push(newShip);

                this.game.events.emit('moneyChanged', this.state.money);

                this.scene.restart({ state: this.state }); // refresh UI
            });

            y += 40;
        });
    }

    // 🚀 OWNED SHIPS + UPGRADES + AUTOPILOT
    renderOwnedShips() {
        let y = 300;

        this.add.text(20, y - 30, 'Your Fleet', { color: '#00ffcc' });

        this.state.ships.forEach((ship: Ship, index) => {

            // Ship label
            this.add.text(20, y,
                `#${index} | Type: ${ship.typeId} | Travel Speed: ${ship.speed} | Harvest Rate: ${ship.harvestRate} | Storage Capacity: ${ship.capacity}`,
                { color: '#ffffff' }
            );

            // 🔧 Upgrade Button
            const upgradeBtn = this.add.text(400, y,
                '[ Upgrade ]',
                { color: '#00ff00' }
            ).setInteractive();

            upgradeBtn.on('pointerdown', () => {
                const cost = 500;

                if (this.state.money < cost) return;

                this.state.money -= cost;

                ship.speed += 20;
                ship.capacity += 25;
                ship.harvestRate += 5;

                this.game.events.emit('moneyChanged', this.state.money);

                this.scene.restart({ state: this.state });
            });

            // 🤖 AutoPilot Button
            const autoText = ship.autoPilot
                ? '[ Auto: ON ]'
                : '[ Enable Auto: 5000 ]';

            const autoBtn = this.add.text(520, y, autoText, {
                color: ship.autoPilot ? '#00ffcc' : '#ffaa00'
            }).setInteractive();

            autoBtn.on('pointerdown', () => {
                if (ship.autoPilot) return;

                const cost = 5000;

                if (this.state.money < cost) return;

                this.state.money -= cost;

                ship.autoPilot = true;

                this.game.events.emit('moneyChanged', this.state.money);

                this.scene.restart({ state: this.state });
            });

            y += 40;
        });
    }
}