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
import formatMoneyNumber from "../utils/format-money-number";
import CursorManager from "../systems/CursorManager";

export default class FleetManagementScene extends Phaser.Scene {
    state!: GameState;
    backButton!: Phaser.GameObjects.Text;
    soundManager!: SoundManager;
    saveSystem = new SaveSystem();
    cursorManager: CursorManager;

    constructor() {
        super('FleetManagementScene');
    }

    create() {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== BACK BUTTON
        this.backButton = this.add.text(gameWidth-gameWidth, gameHeight-gameHeight+25, 'Back', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0, 0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('GameScene', this);
            });

        // ===== MONEY
        this.add.text(gameWidth/2, gameHeight-gameHeight+25, `$${formatMoneyNumber.format(this.state.money)}`, MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5);

        // ===== TITLE
        this.add.text(gameWidth, gameHeight-gameHeight+25, 'My Fleet', SCENE_HEADING_STYLES)
            .setOrigin(1, 0.5);

        this.renderShipShop(gameWidth, gameHeight);
        this.renderOwnedShips();
    }

    // =============================
    // 🛒 BUY SHIPS
    // =============================
    renderShipShop(gameWidth: number, _gameHeight: number) {
        let y = 100;
        let buyShipsItemsVerticalSpacing = 30;

        this.add.text(gameWidth-gameWidth+20, this.backButton.y + 55, 'Buy Ships:', { color: '#ffffff', fontFamily: "KenneySpace" })
            .setOrigin(0, 0.5);

        const isMax = this.state.ships.length >= MAX_SHIPS;
        SHIP_TYPES.forEach(type => {

            const btn = this.add.text(gameWidth-gameWidth+20, y,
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
                        autoPilotCost: AUTOPILOT_COST * (1 + this.state.ships.length * 0.25),
                        rechargeTime: type.rechargeTime
                    };

                    this.applyUpgrades(newShip);

                    this.state.ships.push(newShip);

                    this.persist();

                    this.game.events.emit('notify', {
                        title: 'Ship Purchased!',
                        message: `${type.id} added to fleet...`
                    });
                });
            }

            y += buyShipsItemsVerticalSpacing;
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

            const baseY = y + index * 170;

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

                this.game.events.emit('notify', {
                    title: 'Ship Upgraded!',
                    message: `${type} upgraded to Level ${nextLevel}`
                });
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
            : `[ Enable - $${ship.autoPilotCost} ]`;

        const color = ship.autoPilot ? '#00ffcc' : '#ffaa00';

        const btn = this.add.text(20, y, label, { color });

        if (!ship.autoPilot) {
            btn.setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => {
                if (this.state.money < ship.autoPilotCost!) return;

                this.state.money -= ship.autoPilotCost!;

                ship.autoPilot = true;

                this.persist();
                this.game.events.emit('notify', {
                    title: 'Ship Upgraded!',
                    message: `Autopilot enabled for ${ship.typeId}`
                });
            });
        }
    }

    // =============================
    // 🧹 SCRAP
    // =============================
    renderScrap(ship: Ship, y: number) {
        const btn = this.add.text(20, y, '[ Scrap Ship ]', {
            color: '#ff4444'
        }).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            if (this.state.ships.length === 1) return;
            this.state.ships = this.state.ships.filter(s => s.id !== ship.id);
            this.persist();
            this.game.events.emit('notify', {
                title: 'Ship Scrapped!',
                message: `${ship.typeId} has been deleted`
            });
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