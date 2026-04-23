import Phaser from 'phaser';
import GameState from "../models/GameState";
import {AUTOPILOT_COST, MAIN_MENU_ITEM_STYLES, SCENE_HEADING_STYLES, SHIP_TYPES} from "../utils/constants";
import {Ship} from "../models/Ship";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import SaveSystem from "../systems/SaveSystem";
import {openScene} from "../utils/helpers";

export default class FleetManagementScene extends Phaser.Scene {
    state!: GameState;
    backButton!: Phaser.GameObjects.Text;
    moneyText!: Phaser.GameObjects.Text;
    shipLabel!: Phaser.GameObjects.Text;
    soundManager!: SoundManager;
    saveSystem = new SaveSystem();

    constructor() {
        super('FleetManagementScene');
    }

    create() {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();


        // ===== MENU BUTTON
        this.backButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Back', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('GameScene', this);
                // this.scene.start('GameScene', { state: this.state });
            });

        this.moneyText = this.add.text(this.backButton.x+this.backButton.width+50, 25, `$${Math.floor(this.state.money)}`, MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000);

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
                    autoPilot: type.autoPilot,
                    rechargeTime: type.rechargeTime
                };

                this.state.ships.push(newShip);

                this.saveSystem.save(this.state);
                this.registry.set('gameState', this.state);

                this.scene.restart();

                // this.scene.restart({ state: this.state }); // refresh UI
            });

            y += 40;
        });
    }

    // 🚀 OWNED SHIPS + UPGRADES + AUTOPILOT
    renderOwnedShips() {
        let y = 350;

        this.add.text(20, y - 30, 'Your Fleet', { color: '#00ffcc' });

        this.state.ships.forEach((ship: Ship, index) => {

            // Ship label
            this.shipLabel = this.add.text(20, y,
                `#${index} | Type: ${ship.typeId} | Travel Speed: ${ship.speed} | Harvest Rate: ${ship.harvestRate} | Storage Capacity: ${ship.capacity}`,
                { color: '#ffffff' }
            );

            // 🔧 Upgrade Button
            const upgradeBtn = this.add.text(this.shipLabel.x+this.shipLabel.width+40, y,
                '[ Upgrade ]',
                { color: '#00ff00' }
            ).setInteractive({useHandCursor: true});

            upgradeBtn.on('pointerdown', () => {
                //todo upgrades to be done individually
                const cost = 25;

                if (this.state.money < cost) return;

                this.state.money -= cost;

                ship.speed += 20;
                ship.capacity += 25;
                ship.harvestRate += 5;

                this.saveSystem.save(this.state);

                this.scene.restart();
            });

            // 🤖 AutoPilot Button
            const autoText = ship.autoPilot
                ? '[ Auto: ON ]'
                : '[ Enable ]';

            const autoBtn = this.add.text(upgradeBtn.x+upgradeBtn.width+45, y, autoText, {
                color: ship.autoPilot ? '#00ffcc' : '#ffaa00'
            }).setInteractive({useHandCursor: true});

            autoBtn.on('pointerdown', () => {
                if (ship.autoPilot) return;

                const cost = AUTOPILOT_COST;

                if (this.state.money < cost) return;

                this.state.money -= cost;

                ship.autoPilot = true;

                this.saveSystem.save(this.state);

                this.scene.restart({ state: this.state });
            });

            y += 40;
        });
    }
}