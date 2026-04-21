import Phaser from 'phaser';
import GameState from "../models/GameState";
import {SHIP_TYPES} from "../utils/constants";
import {Ship} from "../models/Ship";

export default class FleetManagementScene extends Phaser.Scene {
    private state: GameState;

    constructor() {
        super('FleetManagementScene');
    }

    init(data: { state: GameState }) {
        this.state = data.state;
    }

    create() {
        // 🌌 Background (optional)
        this.add.text(20, 20, 'Fleet Management', {
            fontSize: '24px',
            color: '#ffffff'
        });

        // 🔙 Back Button
        this.add.text(20, 60, '← Back', {
            color: '#ffffff'
        })
            .setInteractive()
            .on('pointerdown', () => {
                this.scene.start('GameScene', { state: this.state });
            });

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
            ).setInteractive();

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

        this.state.ships.forEach((ship, index) => {

            // Ship label
            this.add.text(20, y,
                `Ship ${index} | Speed: ${ship.speed} | Cap: ${ship.capacity}`,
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