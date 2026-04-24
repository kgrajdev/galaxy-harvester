import { Scene } from "phaser";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import GameState from "../models/GameState";
import { generateMap } from "../systems/GalaxyGenerator";
import SaveSystem from "../systems/SaveSystem";
import {
    GAME_DEBUG, INTRO_MESSAGE,
} from "../utils/constants";
import ColorScheme from "../utils/color-theme";
import {createCometField, createStarfield, openScene} from "../utils/helpers";
import StationPlacementSystem from "../systems/StationPlacementSystem";
import ShipManager from "../systems/ShipManager";
import ShipRenderer from "../systems/ShipRenderer";
import {Ship} from "../models/Ship";
import Planet from "../models/Planet";
import {showDebugSafeZone} from "../utils/debug";
import InfoPanelManager from "../systems/InfoPanelManager";
import formatMoneyNumber from "../utils/format-money-number";
import CursorManager from "../systems/CursorManager";
import {getScale} from "../utils/scale";
import {AchievementManager} from "../systems/AchievementManager";

export class GameScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;
    saveSystem = new SaveSystem();
    cursorManager: CursorManager;
    colors = new ColorScheme();
    menuButton!: Phaser.GameObjects.Text;
    moneyText!: Phaser.GameObjects.Text;
    shipDetailText!: Phaser.GameObjects.Text;
    fleetButton: Phaser.GameObjects.Text;
    stationPlacement!: StationPlacementSystem;
    infoPanelManager!: InfoPanelManager;
    achievementManager!: AchievementManager;
    shipManager!: ShipManager;
    shipRenderer!: ShipRenderer;
    stationGlow?: Phaser.FX.Glow;

    constructor() {
        super('GameScene');
    }

    create(): void {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.input.setTopOnly(true);
        this.state = this.registry.get('gameState');
        this.achievementManager = new AchievementManager(this.game, this.state);
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        // this.notificationManager = new NotificationManager(this);

        // ===== SETUP SOUND =====
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== MAP GENERATION =====
        if (this.state.planets.length === 0) {
            this.state.planets = generateMap(gameWidth, gameHeight);
            this.saveSystem.save(this.state);
        }

        // ===== DEBUG SAFE ZONE =====
        if (GAME_DEBUG) {
            showDebugSafeZone(this, gameWidth, gameHeight);
        }

        // ===== RENDER WORLD =====
        createStarfield(this, gameWidth, gameHeight);
        createCometField(this, gameWidth, gameHeight);
        this.renderPlanets();

        // ===== MENU =====
        this.menuButton = this.add.text(25, 25, 'Menu', {
            fontFamily: 'KenneyFutureNarrow',
            align: 'center',
            fontSize: `${Math.round(25 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0, 0.5)
            .setInteractive({ useHandCursor: false })
            .setDepth(1000);
        this.cursorManager.bindInteractive(this.menuButton);
        this.menuButton
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('MainMenuScene', this);
            })
            .on('pointerover', () => {
                this.menuButton.setStyle({
                    color: this.colors.get('themePrimaryLight')
                });
            })
            .on('pointerout', () => {
                this.menuButton.setStyle({
                    color: this.colors.get('themeLight')
                });
            });

        // ===== SYSTEMS =====
        this.shipRenderer = new ShipRenderer(this);
        this.shipManager = new ShipManager(
            this.game,
            this.state,
            (id) => this.state.planets.find(p => p.id === id),
            () => this.state.station,
            (ship) => this.onShipStateChange(ship)
        );
        this.stationPlacement = new StationPlacementSystem(
            this,
            this.state,
            () => this.saveSystem.save(this.state),
        );
        if (!this.state.station) {
            this.showIntroOverlay(gameWidth, gameHeight);
        }
        this.stationPlacement.renderStation(this);

        // ==== initialise info panel
        this.infoPanelManager = new InfoPanelManager(
            this
        );

        // ===== INITIALISE SHIPS (if station exists) =====
        if (this.state.station) {
            this.shipManager.spawnStarterShip();
            this.renderShips();
        }
        this.shipManager.initializeShips(this.time.now);

        // ===== LISTEN FOR NEW STATION =====
        this.events.on('stationPlaced', () => {
            this.shipManager.spawnStarterShip();
            this.renderShips();
        });

        this.moneyText = this.add.text(gameWidth/2, 25, '', {
            fontFamily: 'KenneyFutureNarrow',
            align: 'center',
            fontSize: `${Math.round(25 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0.5)
            .setDepth(1000);
        this.updateMoneyUI({
            earned: 0,
            balance: this.state.money
        });

        this.fleetButton = this.add.text(this.menuButton.x, this.menuButton.y+50, 'Fleet', {
            fontFamily: 'KenneyFutureNarrow',
            align: 'center',
            fontSize: `${Math.round(25 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0, 0.5)
            .setDepth(1000)
            .setInteractive({ useHandCursor: false });
        this.cursorManager.bindInteractive(this.fleetButton);
        this.fleetButton
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('FleetManagementScene', this);
            })
            .on('pointerover', () => {
                this.fleetButton.setStyle({
                    color: this.colors.get('themePrimaryLight')
                });
            })
            .on('pointerout', () => {
                this.fleetButton.setStyle({
                    color: this.colors.get('themeLight')
                });
            });

        // === event listen
        this.game.events.on('moneyChanged', this.updateMoneyUI, this);

        this.shipDetailText = this.add.text(0, 0, '', {
            fontFamily: 'KenneyFutureNarrow',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { left: 10, right: 10, top: 15, bottom: 15 },
            fontSize: `${Math.round(15 * getScale(this))}px`
        })
            .setOrigin(0, 0.5)
            .setDepth(1000);

        this.game.events.on('achievementUnlocked', () => {
            this.soundManager.playAchievementUnlockedSound();
        });
    }


    updateMoneyUI(data: { earned: number; balance: number }) {
        if (!this.moneyText || !this.moneyText.scene) return;

        if (data.earned > 0) {
            this.spawnMoneyText(data.earned);
        }

        this.moneyText.setText(`$${formatMoneyNumber.format(data.balance)}`);
    }

    renderPlanets() {
        let planetGlow: Phaser.FX.Glow;

        this.state.planets.forEach(planet => {
            const container = this.add.container(planet.x, planet.y);

            const base = this.add.image(0, 0, `planet${planet.baseIndex}`)
                .setScale(planet.scale);

            const noise = this.add.image(0, 0, `noise${planet.noiseIndex}`)
                .setScale(planet.scale)
                .setBlendMode(Phaser.BlendModes.OVERLAY)
                .setAlpha(0.5);

            const light = this.add.image(0, 0, `light${planet.lightIndex}`)
                .setScale(planet.scale)
                .setBlendMode(Phaser.BlendModes.SOFT_LIGHT)
                .setAlpha(0.5);

            // LABEL
            const label = this.add.text(
                0,
                -40,
                planet.name,
                {
                    fontFamily: 'KenneyFutureNarrow',
                    fontSize: `${Math.round(15 * getScale(this))}px`,
                    color: this.colors.get('themeLight'),
                    fontStyle: 'bold',
                    padding: { x: 5, y: 5 },
                    backgroundColor: 'rgba(0,0,0,0.75)'
                }
            )
                .setAlpha(0)
                .setOrigin(0.5)
                .setDepth(10);

            container.add([base, noise, light, label]);
            base.setInteractive({useHandCursor: false})
            this.cursorManager.bindInteractive(base);
            base
                .on('pointerdown', () => {
                    this.soundManager.playClickSound();
                    this.onPlanetClicked(planet)
                })
                .on('pointerover', () => {
                    label.setAlpha(1)
                    planetGlow = base.postFX.addGlow(0xffffff, 5, 0, false);
                })
                .on('pointerout', () => {
                    label.setAlpha(0)
                    base.postFX.remove(planetGlow);
                });
        });
    }


    renderShips() {
        const station = this.state.station;
        if (!station) return;

        const MAX_PER_ROW = 4;
        const spacingX = 50;
        const spacingY = 50;

        const dockedShips = this.state.ships.filter(
            ship => ship.state === 'idle' || ship.state === 'charging'
        );

        dockedShips.forEach((ship, index) => {

            const row = Math.floor(index / MAX_PER_ROW);
            const col = index % MAX_PER_ROW;

            const baseX = station.x;
            const baseY = station.y;

            const xOffset = col * spacingX;
            const yOffset = row * spacingY;

            this.shipRenderer.createDocked(
                ship,
                baseX + 33 + xOffset,
                baseY + yOffset,
                this.cursorManager,
                (onShipClick) => this.toggleShip(onShipClick),
                (onShipOver) => this.shipOver(onShipOver),
                (onShipOut) => this.shipOut(onShipOut),
            );
        });
    }

    clearSelectedShip(exceptId?: string) {
        this.state.ships.forEach(s => {
            if (s.id !== exceptId && s.state === 'selected') {
                s.state = 'idle';

                const visuals = this.shipRenderer.getVisual(s.id);
                visuals?.docked?.clearTint();

                // optional: reset UI
                this.toggleShipDetails(s, false);
            }
        });
    }

    shipOver(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'idle' || ship.state === 'charging') {
            visuals?.docked?.setTint(this.colors.getHex('themeSecondaryDark'));
        }
    }
    shipOut(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'idle' || ship.state === 'charging') {
            visuals?.docked?.clearTint();
        }
    }
    toggleShip(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'harvesting') return; // prevent from jump-starting travel when harvesting

        if (ship.state === 'selected') {
            this.soundManager.playClickSound();
            if (ship.autoPilot) {
                // restart charging
                ship.state = 'charging';
                ship.actionStart = this.time.now;
                ship.actionDuration = ship.rechargeTime;
                ship.progress = 0;
            } else {
                ship.state = 'idle';
            }

            visuals?.docked?.clearTint();
            this.toggleShipDetails(ship, false);

        } else {
            this.clearSelectedShip(ship.id);

            // interrupt charging
            if (ship.state === 'charging') {
                ship.progress = 0;
            }

            ship.state = 'selected';

            this.soundManager.playClickSound();
            visuals?.docked?.setTint(this.colors.getHex('themeSecondaryLight'));
            this.toggleShipDetails(ship, true);
        }
    }

    toggleShipDetails(ship: Ship, shown: boolean) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        this.shipDetailText.x = 0;
        this.shipDetailText.y = 0;
        this.shipDetailText.setText('');

        if (shown) {
            this.shipDetailText.setText(`${ship.typeId}`);
            this.shipDetailText.x = visuals.docked.x+25;
            this.shipDetailText.y = visuals.docked.y;
        } else {
            return;
        }
    }

    onPlanetClicked(planet: Planet) {
        const ship = this.state.ships.find(s => s.state === 'selected');
        if (ship) {
            this.shipManager.sendShip(ship, planet, this.time.now);
        } else {
            const planetInfo = this.infoPanelManager.buildPlanetDetails(planet, this.cursorManager);
            this.infoPanelManager.slidePanelIn(planetInfo!);
        }
    }

    onShipStateChange(ship: Ship) {
        const station = this.state.station;
        if (!station) return;
        this.toggleShipDetails(ship, false);
        const planet = this.state.planets.find(p => p.id === ship.targetPlanetId);

        switch (ship.state) {
            case 'traveling':
                this.shipRenderer.removeDocked(ship);
                this.shipRenderer.createTravelShip(ship, station);
                break;

            case 'harvesting':
                if (!planet) return;
                const index = this.state.ships.findIndex(s => s.id === ship.id);
                this.shipRenderer.destroyTravel(ship);
                this.shipRenderer.createDocked(
                    ship,
                    planet.x - planet.radius/2 + (index * 50),
                    planet.y + 32,
                    this.cursorManager,
                    (onShipClick) => this.toggleShip(onShipClick),
                    (onShipOver) => this.shipOver(onShipOver),
                    (onShipOut) => this.shipOut(onShipOut),
                );
                break;

            case 'returning':
                if (!planet) return;
                this.shipRenderer.removeDocked(ship);
                this.shipRenderer.createTravelShip(ship, planet);
                break;

            case 'idle':
            case 'charging':
                this.shipRenderer.destroyTravel(ship);

                if (station) {
                    // const index = this.state.ships.findIndex(s => s.id === ship.id);
                    const MAX_PER_ROW = 4;
                    const spacingX = 50;
                    const spacingY = 50;

                    const dockedShips = this.state.ships.filter(
                        ship => ship.state === 'idle' || ship.state === 'charging'
                    );

                    dockedShips.forEach((ship, index) => {

                        const row = Math.floor(index / MAX_PER_ROW);
                        const col = index % MAX_PER_ROW;

                        const baseX = station.x;
                        const baseY = station.y;

                        const xOffset = col * spacingX;
                        const yOffset = row * spacingY;

                        this.shipRenderer.createDocked(
                            ship,
                            baseX + 33 + xOffset,
                            baseY + yOffset,
                            this.cursorManager,
                            (onShipClick) => this.toggleShip(onShipClick),
                            (onShipOver) => this.shipOver(onShipOver),
                            (onShipOut) => this.shipOut(onShipOut),
                        );
                    });
                }
                break;
        }
    }

    update(time: number) {
        this.shipManager.update(time);

        const station = this.state.station;
        if (!station) return;

        this.state.ships.forEach(ship => {

            const planet = ship.targetPlanetId
                ? this.state.planets.find(p => p.id === ship.targetPlanetId)
                : null;

            if (ship.state === 'traveling' && planet) {
                this.shipRenderer.updateTravel(ship, station, planet);
            }

            if (ship.state === 'returning' && planet) {
                this.shipRenderer.updateTravel(ship, planet, station);
            }

            // ALWAYS allow bar updates
            if (ship.state === 'harvesting' || ship.state === 'charging') {
                this.shipRenderer.updateBar(ship);
            }
        });

        if (this.stationGlow) {
            const t = this.time.now * 0.003;

            // smooth sine pulse
            const strength = 1 + Math.sin(t) * 0.5;

            this.stationGlow.outerStrength = strength;
            this.stationGlow.innerStrength = strength * 0.3;
        }

    }

    spawnMoneyText(amount: number) {
        const x = this.moneyText.x;
        const y = this.moneyText.y + 100;

        const text = this.add.text(x, y, `+${formatMoneyNumber.format(amount)}`, {
            fontFamily: 'KenneyFutureNarrow',
            fontSize: `${Math.round(30 * getScale(this))}px`,
            color: this.colors.get('themeSecondaryLight')
        })
            .setOrigin(0.5)
            .setDepth(999);

        this.tweens.add({
            targets: text,
            y: y - 100,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => text.destroy()
        });
    }
    showIntroOverlay(gameWidth: number, gameHeight: number) {

        const bg = this.add.rectangle(0, 0, gameWidth, gameHeight, 0x000000, 0.88)
            .setInteractive()
            .setOrigin(0)
            .setDepth(10000);

        const panel = this.add.rectangle(gameWidth / 2, gameHeight / 2, gameWidth*0.66, gameHeight*0.75, 0x000000, 0.99)
            .setStrokeStyle(2, 0xffffff)
            .setOrigin(0.5)
            .setDepth(10001);

        const text = this.add.text(gameWidth / 2, gameHeight / 2 - 40,
            INTRO_MESSAGE,
            {
                fontFamily: 'KenneyFutureNarrow',
                fontSize: `${Math.round(25 * getScale(this))}px`,
                align: 'center',
                color: this.colors.get('themeLight'),
                wordWrap: { width: panel.width-30 }
            }
        ).setOrigin(0.5).setDepth(10002);

        const button = this.add.text(gameWidth / 2, gameHeight / 2 + 130,
            '[ Begin ]',
            {
                fontFamily: 'KenneyFutureNarrow',
                fontSize: `${Math.round(30 * getScale(this))}px`,
                color: this.colors.get('themeLight')
            }
        )
            .setOrigin(0.5)
            .setDepth(10002)
            .setInteractive({ useHandCursor: false });
        this.cursorManager.bindInteractive(button);

        button.on('pointerdown', () => {
            bg.destroy();
            panel.destroy();
            text.destroy();
            button.destroy();
            this.soundManager.playClickSound();

            // 👉 NOW enable placement
            this.time.delayedCall(100, () => {
                this.stationPlacement.enableStationPlacement();
            });
        })
            .on('pointerover', () => {
                button.setStyle({
                color: this.colors.get('themePrimaryLight')
            });
        })
            .on('pointerout', () => {
                button.setStyle({
                    color: this.colors.get('themeLight')
                });
            });
    }
}