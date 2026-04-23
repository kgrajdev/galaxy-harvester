import Phaser from 'phaser';
import GameState from "../models/GameState";
import {
    AUTOPILOT_COST,
    MAIN_MENU_ITEM_STYLES, MAX_SHIPS,
    SCENE_HEADING_STYLES,
    SHIP_TYPES, UPGRADE_COSTS, UPGRADE_TIERS
} from "../utils/constants";
import { Ship } from "../models/Ship";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import SaveSystem from "../systems/SaveSystem";
import { openScene } from "../utils/helpers";

export default class FleetManagementScene extends Phaser.Scene {
    state!: GameState;
    backButton!: Phaser.GameObjects.Text;
    soundManager!: SoundManager;
    saveSystem = new SaveSystem();

    constructor() {
        super('FleetManagementScene');
    }

    create() {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== BACK BUTTON

        // ===== MENU BUTTON
        this.backButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Back', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('GameScene', this);
            });

        // ===== MONEY
        this.add.text(250, 25, `$${Math.floor(this.state.money)}`, MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5);

        // ===== TITLE
        this.add.text(gameWidth / 2, 25, 'Fleet Management', SCENE_HEADING_STYLES)
            .setOrigin(0.5);

        this.renderShipShop();
        this.renderOwnedShips();
    }

    // =============================
    // 🛒 BUY SHIPS
    // =============================
    renderShipShop() {
        let y = 120;

        this.add.text(20, y - 30, 'Buy Ships', { color: '#ffff00' });

        SHIP_TYPES.forEach(type => {
            const isMax = this.state.ships.length >= MAX_SHIPS;

            const btn = this.add.text(20, y,
                `${type.name} - $${type.cost}`,
                { color: isMax ? '#666666' : '#ffffff' }
            );

            if (!isMax) {
                btn.setInteractive({ useHandCursor: true });

                btn.on('pointerdown', () => {
                    if (this.state.money < type.cost) return;

                    this.state.money -= type.cost;

                    const newShip: Ship = {
                        id: Phaser.Utils.String.UUID(),
                        typeId: type.id,
                        state: 'idle',
                        targetPlanetId: null,

                        // BASE VALUES
                        speed: type.speed,
                        capacity: type.storage,
                        harvestRate: type.harvestRate,

                        // UPGRADE LEVELS
                        speedLevel: 0,
                        storageLevel: 0,
                        harvestLevel: 0,

                        progress: 0,
                        cargo: 0,
                        actionStart: 0,
                        actionDuration: 0,

                        autoPilot: false,
                        rechargeTime: type.rechargeTime
                    };

                    this.applyUpgrades(newShip);

                    this.state.ships.push(newShip);

                    this.persist();
                });
            }

            y += 40;
        });

        if (this.state.ships.length >= MAX_SHIPS) {
            this.add.text(20, y, `Max ships reached (${MAX_SHIPS})`, { color: '#ff4444' });
        }
    }

    // =============================
    // 🚀 OWNED SHIPS
    // =============================
    renderOwnedShips() {
        let y = 300;

        this.add.text(20, y - 40, 'Your Fleet', { color: '#00ffcc' });

        this.state.ships.forEach((ship, index) => {

            const baseY = y + index * 140;

            // === SHIP NAME
            this.add.text(20, baseY, `#${index + 1} | ${ship.typeId}`, {
                color: '#ffffff',
                fontSize: '18px'
            });

            // === STATS
            this.renderUpgradeRow(ship, 'speed', baseY + 30);
            this.renderUpgradeRow(ship, 'storage', baseY + 55);
            this.renderUpgradeRow(ship, 'harvest', baseY + 80);

            // === AUTOPILOT
            this.renderAutopilot(ship, baseY + 105);

            // === SCRAP
            this.renderScrap(ship, baseY + 130);
        });
    }

    // =============================
    // 🔧 UPGRADE ROW
    // =============================
    renderUpgradeRow(
        ship: Ship,
        type: 'speed' | 'storage' | 'harvest',
        y: number
    ) {
        const levelKey = `${type}Level` as keyof Ship;
        const level = ship[levelKey] as number;
        const nextLevel = level + 1;

        const labels = {
            speed: 'Travel Speed',
            storage: 'Storage Capacity',
            harvest: 'Harvest Rate'
        };

        this.add.text(20, y, `${labels[type]}: ${level}`, {
            color: '#ffffff'
        });

        if (nextLevel <= 3) {
            const cost = UPGRADE_COSTS[type][nextLevel];

            const btn = this.add.text(250, y, `[Upgrade - $${cost}]`, {
                color: '#00ff00'
            }).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => {
                if (this.state.money < cost) return;

                this.state.money -= cost;
                (ship[levelKey] as number) = nextLevel;

                this.applyUpgrades(ship);
                this.persist();
            });

        } else {
            this.add.text(250, y, `[MAX]`, { color: '#999999' });
        }
    }

    // =============================
    // 🤖 AUTOPILOT
    // =============================
    renderAutopilot(ship: Ship, y: number) {
        const label = ship.autoPilot
            ? '[ Autopilot: ON ]'
            : `[ Enable - $${AUTOPILOT_COST} ]`;

        const color = ship.autoPilot ? '#00ffcc' : '#ffaa00';

        const btn = this.add.text(20, y, label, { color });

        if (!ship.autoPilot) {
            btn.setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => {
                if (this.state.money < AUTOPILOT_COST) return;

                this.state.money -= AUTOPILOT_COST;

                ship.autoPilot = true;

                this.persist();
            });
        }
    }

    // =============================
    // 🧹 SCRAP
    // =============================
    renderScrap(ship: Ship, y: number) {
        const btn = this.add.text(200, y, '[ Scrap Ship ]', {
            color: '#ff4444'
        }).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            this.state.ships = this.state.ships.filter(s => s.id !== ship.id);
            this.persist();
        });
    }

    // =============================
    // ⚙️ APPLY UPGRADES
    // =============================
    applyUpgrades(ship: Ship) {
        const base = SHIP_TYPES.find(t => t.id === ship.typeId);

        if (!base) return;

        ship.speed = base.speed * UPGRADE_TIERS.speed[ship.speedLevel];
        ship.capacity = base.storage * UPGRADE_TIERS.storage[ship.storageLevel];
        ship.harvestRate = base.harvestRate * UPGRADE_TIERS.harvest[ship.harvestLevel];
    }

    // =============================
    // 💾 SAVE + RELOAD
    // =============================
    persist() {
        this.saveSystem.save(this.state);
        this.registry.set('gameState', this.state);
        this.scene.restart();
    }
}