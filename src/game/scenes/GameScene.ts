import { Scene } from "phaser";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import GameState from "../models/GameState";
import { generateMap } from "../systems/GalaxyGenerator";
import SaveSystem from "../systems/SaveSystem";
import {
    GAME_DEBUG,
    MAIN_MENU_ITEM_STYLES,
} from "../utils/constants";
import ColorScheme from "../utils/color-theme";
import { createStarfield, openScene } from "../utils/helpers";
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
// import NotificationManager from "../systems/NotificationManager";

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
    // notificationManager: NotificationManager;
    stationPlacement!: StationPlacementSystem;
    infoPanelManager!: InfoPanelManager;
    shipManager!: ShipManager;
    shipRenderer!: ShipRenderer;

    constructor() {
        super('GameScene');
    }

    create(): void {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.input.setTopOnly(true);
        this.state = this.registry.get('gameState');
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
        this.renderPlanets();

        // ===== MENU =====
        this.menuButton = this.add.text(100, 25, 'Menu', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setDepth(1000)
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
        // todo - add welcome thing before allowing the user to place station
        if (!this.state.station) {
            this.showIntroOverlay();
            // this.stationPlacement.enableStationPlacement();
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

        this.moneyText = this.add.text(this.menuButton.x+this.menuButton.width+50, 25, '', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000);
        this.updateMoneyUI({
            earned: 0,
            balance: this.state.money
        });

        this.fleetButton = this.add.text(this.moneyText.x+this.moneyText.width+50, 25, 'Fleet', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000)
            .setInteractive({ useHandCursor: true });
        this.fleetButton.on('pointerdown', () => {
            this.soundManager.playClickSound();
            openScene('FleetManagementScene', this);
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

            container.add([base, noise, light]);

            // LABEL
            const label = this.add.text(
                planet.x,
                planet.y,
                planet.name,
                {
                    fontFamily: 'KenneyFutureNarrow',
                    fontSize: `${Math.round(15 * getScale(this))}px`,
                    color: this.colors.get('themeLight'),
                    fontStyle: 'bold',
                    padding: { x: 18, y: 12 },
                    backgroundColor: 'rgba(0,0,0,0.1)'
                }
            )
                .setOrigin(0.5)
                .setDepth(10)
                .setInteractive({ useHandCursor: true });

            label.on('pointerdown', () => this.onPlanetClicked(planet));

            label.on('pointerover', () => {
                label.setStyle({ backgroundColor: 'rgba(255,255,255,0.2)' });
                planetGlow = base.postFX.addGlow(0xffffff, 5, 0, false);
            });

            label.on('pointerout', () => {
                label.setStyle({ backgroundColor: 'rgba(0,0,0,0.6)' });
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
                (s) => this.toggleShip(s)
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

    toggleShip(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'harvesting') return; // prevent from jump-starting travel when harvesting

        if (ship.state === 'selected') {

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

            visuals?.docked?.setTint(0x00ffcc);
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
            const planetInfo = this.infoPanelManager.buildPlanetDetails(planet);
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
                    (s) => this.toggleShip(s)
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
                            (s) => this.toggleShip(s)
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
    }

    spawnMoneyText(amount: number) {
        const x = this.moneyText.x;
        const y = this.moneyText.y + 100;

        const text = this.add.text(x, y, `+${formatMoneyNumber.format(amount)}`, {
            fontFamily: 'KenneyFutureNarrow',
            fontSize: `${Math.round(20 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0.5)
            .setDepth(1000);

        this.tweens.add({
            targets: text,
            y: y - 100,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => text.destroy()
        });
    }
    showIntroOverlay() {
        const { width, height } = this.scale;

        const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6)
            .setInteractive()
            .setDepth(10000);

        const panel = this.add.rectangle(width / 2, height / 2, 600, 420, 0x111111, 0.99)
            .setStrokeStyle(2, 0xffffff)
            .setDepth(10001);

        const text = this.add.text(width / 2, height / 2 - 40,
            `Welcome Commander\n\n` +
            ` ` +
            `• Place your station\n` +
            `• Send ships to planets\n` +
            `• Harvest resources\n` +
            `• Earn money & expand your fleet`,
            {
                fontFamily: 'KenneyFutureNarrow',
                fontSize: `${Math.round(25 * getScale(this))}px`,
                align: 'center',
                color: this.colors.get('themeLight'),
                wordWrap: { width: panel.width-30 }
            }
        ).setOrigin(0.5).setDepth(10002);

        const button = this.add.text(width / 2, height / 2 + 110,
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