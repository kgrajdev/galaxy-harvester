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
            openScene('GameScene', this);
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
        this.renderOwnedShips();
    }

    // =============================
    // 🛒 BUY SHIPS
    // =============================
    renderShipShop(_gameWidth: number, _gameHeight: number) {
        const startX = 20;
        let currentY = this.backButton.y + 80;

        const buyShipsHeading = this.add.text(startX, currentY, `Buy Ships`, {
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
            this.add.text(buyShipsHeading.x+buyShipsHeading.width+25, buyShipsHeading.y, `Max ships reached (${MAX_SHIPS})`, {
                fontFamily: 'KenneyFutureNarrow',
                color: this.colors.get('themeErrorLight'),
                fontSize: `${Math.round(14 * getScale(this))}px`
            });
        }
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

        // Button anchored to bottom
        const button = this.add.text(textX, height - padding - 5, `Buy - $${type.cost}`, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(15 * getScale(this))}px`
        })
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
                    this.game.events.emit('shipPurchased');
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
        if (isMax) {
            container.setAlpha(0.5)
        }

        return container;
    }


    // =============================
    // 🚀 OWNED SHIPS + UPGRADES
    // =============================
    renderOwnedShips() {
        const startX = 20;
        const startY = this.backButton.y + 490;

        const areaWidth = this.scale.width - 40;
        const areaHeight = this.scale.height - startY - 20;

        this.add.text(startX, startY - 30, `Current Fleet (${this.state.ships.length} / ${MAX_SHIPS})`, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(14 * getScale(this))}px`
        });

        const { content, height } = this.createScrollableArea(startX, startY, areaWidth, areaHeight);

        const spacingX = 20;
        const spacingY = 20;

        let ownedShipCardWidth = 475;
        const cardWidth = Math.min(ownedShipCardWidth, (areaWidth - spacingX) / 2);

        const totalRows = Math.ceil(this.state.ships.length / 2);
        const contentHeight = totalRows * (190 + spacingY);

        this.state.ships.forEach((ship, index) => {
            const col = index % 2;
            const row = Math.floor(index / 2);

            const x = col * (cardWidth + spacingX);
            const y = row * (190 + spacingY);

            const card = this.createOwnedShipCard(x, y, cardWidth, ship, index);
            content.add(card);
        });

        // 🖱 Scroll handling (same feel as rest of game)
        this.input.on('wheel', (_: any, __: any, ___: number, deltaY: number) => {
            content.y -= deltaY * 0.5;

            content.y = Phaser.Math.Clamp(content.y, -contentHeight + height, 0);
        });
    }
    private createOwnedShipCard(x: number, y: number, width: number, ship: Ship, index: number) {
        const container = this.add.container(x, y);

        const padding = 10;
        const height = 190;

        const bg = this.add.rectangle(0, 0, width, height, this.colors.getHex('themeDark'))
            .setOrigin(0);
        bg.setStrokeStyle(2, this.colors.getHex('themeLight'));

        const image = this.add.image(padding, padding, `ship-${ship.typeId}`)
            .setOrigin(0)
            .setScale(getShipScale(this, 'docked'));

        const textX = padding + 60;

        const name = this.add.text(textX, padding, `#${index + 1} ${ship.typeId}`, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(14 * getScale(this))}px`
        });

        // === UPGRADE LINES
        const speed = this.createUpgradeLine(ship, 'speed', padding, padding + 50);
        const storage = this.createUpgradeLine(ship, 'storage', padding, padding + 70);
        const harvest = this.createUpgradeLine(ship, 'harvest', padding, padding + 90);

        // === AUTOPILOT
        // const autoY = height - 50;
        const autoPilotLabel = this.add.text(padding, padding + 120, 'Autopilot: ', {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(13 * getScale(this))}px`
        })
        const autopilotBuyBtn = this.add.text(autoPilotLabel.x+autoPilotLabel.width+5, autoPilotLabel.y,
            ship.autoPilot
                ? 'Enabled'
                : `Buy - $${formatMoneyNumber.format(ship.autoPilotCost!)}`, {
                fontFamily: 'KenneyFutureNarrow',
                color: ship.autoPilot ? this.colors.get('themeSuccess') : this.colors.get('themeLight'),
                fontSize: `${Math.round(13 * getScale(this))}px`
            }).setInteractive({useHandCursor: false});

        if (!ship.autoPilot) {
            this.cursorManager.bindInteractive(autopilotBuyBtn, {
                disabled: () => this.state.money < ship.autoPilotCost!
            });
            const canAfford = this.state.money >= ship.autoPilotCost!;
            autopilotBuyBtn
                .on('pointerdown', () => {
                    if (this.state.money < ship.autoPilotCost!) {
                        this.soundManager.playClickErrorSound();
                        this.cameras.main.shake(100, 0.01);
                        return;
                    }

                    this.state.money -= ship.autoPilotCost!;
                    ship.autoPilot = true;

                    this.soundManager.playPurchasedSound();

                    this.persist();

                    this.game.events.emit('notify', {
                        title: 'Ship Upgraded!',
                        message: `Autopilot enabled for ${ship.typeId}`
                    });
                    this.game.events.emit('autopilotPurchased');
                })
                .on('pointerover', () => {
                    autopilotBuyBtn.setStyle({
                        color: canAfford ? this.colors.get('themePrimaryLight') : this.colors.get('themeError')
                    });
                })
                .on('pointerout', () => {
                    autopilotBuyBtn.setStyle({
                        color: this.colors.get('themeLight')
                    });
                });
        }

        // === SCRAP
        const scrapShipBtn = this.add.text(padding, padding + 150, 'Scrap Ship', {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeErrorLight'),
            fontSize: `${Math.round(13 * getScale(this))}px`
        }).setInteractive({useHandCursor: false});

        const isLastShip = this.state.ships.length === 1;
        this.cursorManager.bindInteractive(scrapShipBtn, {disabled: () => isLastShip});

        scrapShipBtn
            .on('pointerdown', () => {
                if (isLastShip) {
                    this.soundManager.playClickErrorSound();
                    this.cameras.main.shake(100, 0.01);
                    this.game.events.emit('notify', {
                        title: 'Error',
                        message: `Cannot scrap your last ship!`
                    });
                    return;
                }

                this.state.ships = this.state.ships.filter(s => s.id !== ship.id);

                this.soundManager.playClickSound();

                this.persist();

                this.game.events.emit('notify', {
                    title: 'Ship Scrapped!',
                    message: `${ship.typeId} has been deleted`
                });
                this.game.events.emit('shipScrapped');
            })
            .on('pointerover', () => {
                scrapShipBtn.setStyle({
                    color: this.colors.get('themeErrorDark')
                });
            })
            .on('pointerout', () => {
                scrapShipBtn.setStyle({
                    color: this.colors.get('themeErrorLight')
                });
            });

        container.add([
            bg, image, name,
            speed, storage, harvest,
            autoPilotLabel, autopilotBuyBtn, scrapShipBtn
        ]);

        return container;
    }

    // =============================
    // 🔧 UPGRADE ROW
    // =============================
    private createUpgradeLine(
        ship: Ship,
        type: 'speed' | 'storage' | 'harvest',
        x: number,
        y: number
    ) {
        const container = this.add.container(x, y);

        const levelKey = `${type}Level` as keyof Ship;
        const level = ship[levelKey] as number;
        const nextLevel = level + 1;

        const label = this.add.text(0, 0, `${type}: Level ${level}`, {
            fontFamily: 'KenneyFutureNarrow',
            color: this.colors.get('themeLight'),
            fontSize: `${Math.round(12 * getScale(this))}px`
        });

        container.add(label);

        if (nextLevel <= 3) {
            const cost = UPGRADE_COSTS[type][nextLevel];
            const canAfford = this.state.money >= cost;

            const upgradeShipBtn = this.add.text(240, 0, `Upgrade - $${formatMoneyNumber.format(cost)}`, {
                fontFamily: 'KenneyFutureNarrow',
                color: this.colors.get('themeLight'),
                fontSize: `${Math.round(12 * getScale(this))}px`
            });

            upgradeShipBtn.setInteractive({useHandCursor: false});
            this.cursorManager.bindInteractive(upgradeShipBtn, {disabled: () => !canAfford});

            upgradeShipBtn
                .on('pointerdown', () => {
                    if (this.state.money < cost) {
                        this.soundManager.playClickErrorSound();
                        this.cameras.main.shake(100, 0.01);
                        return;
                    }

                    this.state.money -= cost;
                    (ship[levelKey] as number) = nextLevel;

                    this.applyUpgrades(ship);

                    this.soundManager.playPurchasedSound();

                    this.persist();

                    this.game.events.emit('notify', {
                        title: 'Ship Upgraded!',
                        message: `${type} upgraded to Level ${nextLevel}`
                    });
                    this.game.events.emit('upgradePurchased');
                })
                .on('pointerover', () => {
                    upgradeShipBtn.setStyle({
                        color: canAfford
                            ? this.colors.get('themePrimaryLight')
                            : this.colors.get('themeError')
                    });
                })
                .on('pointerout', () => {
                    upgradeShipBtn.setStyle({
                        color: this.colors.get('themeLight')
                    });
                });

            container.add(upgradeShipBtn);
        } else {
            const max = this.add.text(240, 0, 'MAX', {
                fontFamily: 'KenneyFutureNarrow',
                color: this.colors.get('themeLight'),
                fontSize: `${Math.round(12 * getScale(this))}px`
            });

            container.add(max);
        }

        return container;
    }

    private createScrollableArea(x: number, y: number, width: number, height: number) {
        const container = this.add.container(x, y);
        const content = this.add.container(0, 0);

        const maskShape = this.add.rectangle(x, y, width, height, 0xffffff)
            .setOrigin(0)
            .setVisible(false);

        const mask = maskShape.createGeometryMask();
        content.setMask(mask);

        container.add(content);

        return { container, content, height };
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
        this.time.delayedCall(100, ()=> this.scene.restart(), [], this);
    }


}