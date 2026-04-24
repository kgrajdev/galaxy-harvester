import Phaser from 'phaser';
import GameState from "../models/GameState";
import {
    AUTOPILOT_COST,
    MAX_SHIPS,
    SHIP_TYPES, UPGRADE_COSTS, UPGRADE_TIERS
} from "../utils/constants";
import {Ship} from "../models/Ship";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import SaveSystem from "../systems/SaveSystem";
import {openScene} from "../utils/helpers";
import formatMoneyNumber from "../utils/format-money-number";
import CursorManager from "../systems/CursorManager";
import {getScale, getShipScale} from "../utils/scale";
import ColorScheme from "../utils/color-theme";

export default class FleetManagementScene extends Phaser.Scene {
    state!: GameState;
    backButton!: Phaser.GameObjects.Text;
    moneyText!: Phaser.GameObjects.Text;
    soundManager!: SoundManager;
    saveSystem = new SaveSystem();
    colors = new ColorScheme();
    cursorManager: CursorManager;

    constructor() {
        super('FleetManagementScene');
    }

    create() {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== BACK BUTTON
        this.backButton = this.add.text(gameWidth - gameWidth + 25, gameHeight - gameHeight + 25, 'Back', {
            fontFamily: 'KenneyFutureNarrow',
            align: 'center',
            fontSize: `${Math.round(25 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0, 0.5)
            .setInteractive({useHandCursor: false});
        this.cursorManager.bindInteractive(this.backButton);
        this.backButton.on('pointerdown', () => {
            this.soundManager.playClickBackSound();
            openScene('MainMenuScene', this);
        }).on('pointerover', () => {
            this.backButton.setStyle({
                color: this.colors.get('themePrimaryLight')
            });
        }).on('pointerout', () => {
            this.backButton.setStyle({
                color: this.colors.get('themeLight')
            });
        });

        // ===== MONEY
        this.moneyText = this.add.text(gameWidth / 2, 25, `$${formatMoneyNumber.format(this.state.money)}`, {
            fontFamily: 'KenneyFutureNarrow',
            align: 'center',
            fontSize: `${Math.round(25 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0.5)
            .setDepth(1000);

        this.renderShipShop(gameWidth, gameHeight);
        // this.renderOwnedShips();
    }

    // =============================
    // 🛒 BUY SHIPS
    // =============================
    renderShipShop(_gameWidth: number, _gameHeight: number) {
        const startX = 20;
        let currentY = this.backButton.y + 80;

        this.add.text(startX, currentY, 'Buy Ships:', {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(14 * getScale(this))}px`
        });

        currentY += 40;

        const spacingX = 20;
        const spacingY = 20;

        const cardWidth = Math.min(300, (this.scale.width - 60) / 2); // responsive
        const isMax = this.state.ships.length >= MAX_SHIPS;

        SHIP_TYPES.forEach((type, index) => {
            const col = index % 2;
            const row = Math.floor(index / 2);

            const x = startX + col * (cardWidth + spacingX);
            const y = currentY + row * (140 + spacingY); // 110 = approx card height

            this.createShipCard(x, y, cardWidth, type, isMax);
        });

        if (isMax) {
            this.add.text(startX, currentY, `Max ships reached (${MAX_SHIPS})`, {
                fontFamily: 'KenneyFutureNarrow',
                color: this.colors.get('themeError'),
                fontSize: `${Math.round(34 * getScale(this))}px`
            });
        }
    }

    // =============================
    // 🚀 OWNED SHIPS
    // =============================
    renderOwnedShips() {
        let y = 300;

        this.add.text(20, y - 40, 'Your Fleet', {color: '#00ffcc'});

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
            }).setInteractive({useHandCursor: true});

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
            this.add.text(250, y, `[MAX]`, {color: '#999999'});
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

        const btn = this.add.text(20, y, label, {color});

        if (!ship.autoPilot) {
            btn.setInteractive({useHandCursor: true});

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
        }).setInteractive({useHandCursor: true});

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

    private createShipCard(x: number, y: number, width: number, type: any, isMax: boolean) {
        const container = this.add.container(x, y);

        const padding = 10;
        const height = 140;

        const bg = this.add.rectangle(0, 0, width, height, this.colors.getHex('themeDark'))
            .setOrigin(0);
        bg.setStrokeStyle(2, this.colors.getHex('themeLight'), 1);

        // Ship image
        const image = this.add.image(padding, padding, `ship-${type.id}`)
            .setOrigin(0)
            .setScale(getShipScale(this, 'docked'));

        const textX = padding + 60;

        const name = this.add.text(textX, padding, type.name, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(14 * getScale(this))}px`
        });

        const description = this.add.text(textX, padding + 30, type.description, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeTertiaryLight'),
            wordWrap: {width: width - textX - padding},
            fontSize: `${Math.round(12 * getScale(this))}px`
        });

        // ✅ Button anchored to bottom
        const button = this.add.text(textX, height - padding - 5, `Buy - $${type.cost}`, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(15 * getScale(this))}px`
        })
            .setInteractive({useHandCursor: false})
            .setAlpha(!isMax ? 1 : 0.25)
            .setOrigin(0, 1); // 👈 THIS is key (bottom-aligned)

        container.add([bg, image, name, description, button]);

        // 👉 Interaction
        if (!isMax) {
            const canAfford = this.state.money >= type.cost;

            button.setInteractive({useHandCursor: false});
            this.cursorManager.bindInteractive(button, {disabled: () => !canAfford});

            button
                .on('pointerdown', () => {
                    if (this.state.money < type.cost) {
                        this.soundManager.playClickErrorSound();
                        this.cameras.main.shake(100, 0.01);
                        return;
                    }

                    this.state.money -= type.cost;

                    const newShip: Ship = {
                        id: Phaser.Utils.String.UUID(),
                        typeId: type.id,
                        state: 'idle',
                        targetPlanetId: null,

                        speed: type.speed,
                        capacity: type.storage,
                        harvestRate: type.harvestRate,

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

                    this.soundManager.playPurchasedSound();

                    this.game.events.emit('notify', {
                        title: 'Ship Purchased!',
                        message: `${type.name} added to fleet`
                    });
                })
                .on('pointerover', () => {
                    button.setStyle({
                        color: canAfford ? this.colors.get('themePrimaryLight') : this.colors.get('themeError')
                    })
                })
                .on('pointerout', () => {
                    button.setStyle({
                        color: this.colors.get('themeLight')
                    })
                });
        }

        return container;
    }
}