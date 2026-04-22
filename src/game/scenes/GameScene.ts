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
import { getStationScale } from "../utils/scale";
import ShipManager from "../systems/ShipManager";
import ShipRenderer from "../systems/ShipRenderer";
import {Ship} from "../models/Ship";
import Planet from "../models/Planet";
import {showDebugSafeZone} from "../utils/debug";
import InfoPanelManager from "../systems/InfoPanelManager";

export class GameScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;
    saveSystem = new SaveSystem();

    colors = new ColorScheme();
    menuButton!: Phaser.GameObjects.Text;
    moneyText!: Phaser.GameObjects.Text;
    shipDetailText!: Phaser.GameObjects.Text;
    fleetButton: Phaser.GameObjects.Text;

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
        this.renderStation();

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
        this.stationPlacement.enable();

        // ==== initialise info panel
        this.infoPanelManager = new InfoPanelManager(
            this
        );

        // ===== INITIALISE SHIPS (if station exists) =====
        if (this.state.station) {
            this.shipManager.spawnStarterShip();
            this.renderShips();
        }

        // ===== LISTEN FOR NEW STATION =====
        this.events.on('stationPlaced', () => {
            this.shipManager.spawnStarterShip();
            this.renderShips();
        });

        this.moneyText = this.add.text(this.menuButton.x+this.menuButton.width+50, 25, '', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000);
        this.updateMoneyUI(this.state.money);

        // 🚀 FLEET BUTTON (next to money)
        this.fleetButton = this.add.text(this.moneyText.x+this.moneyText.width+50, 25, 'Fleet', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000)
            .setInteractive({ useHandCursor: true });
        this.fleetButton.on('pointerdown', () => {
            this.soundManager.playClickSound();
            this.scene.start('FleetManagementScene', {
                state: this.state
            });
        });

        // === event listen
        this.game.events.on('moneyChanged', this.updateMoneyUI, this);

        this.shipDetailText = this.add.text(0, 0, '', {
            fontFamily: 'KenneySpace',
            color: '#ffffff',
            fontSize: '20px'
        })
            .setOrigin(0, 0.5)
            .setDepth(1000);
    }


    updateMoneyUI(money: number) {
        if (!this.moneyText || !this.moneyText.scene) return; // ✅ prevent crash
        this.moneyText.setText(`$${Math.floor(money)}`);
    }

    // =============================
    // 🌍 PLANETS
    // =============================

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
                    fontFamily: 'KenneySpace',
                    fontSize: '15px',
                    color: '#ffffff',
                    fontStyle: 'bold',
                    padding: { x: 8, y: 4 },
                    backgroundColor: 'rgba(0,0,0,0.6)'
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

    // =============================
    // 🛰️ STATION
    // =============================

    // todo: move to StationPlacementSystem class
    renderStation() {
        if (!this.state.station) return;

        this.add.image(
            this.state.station.x,
            this.state.station.y,
            this.state.station.texture
        )
            .setDepth(5)
            .setScale(getStationScale(this));
    }



    // =============================
    // 🚀 SHIPS
    // =============================

    renderShips() {
        const station = this.state.station;
        if (!station) return;

        this.state.ships.forEach((ship, i) => {

            // ✅ INCLUDE CHARGING
            if (ship.state !== 'idle' && ship.state !== 'charging') return;

            const sprite = this.shipRenderer.createDocked(
                ship,
                station.x + 33 + (i * 50),
                station.y
            );

            sprite.on('pointerdown', () => this.toggleShip(ship));
        });
    }

    toggleShip(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);

        if (ship.state === 'selected') {
            // 🔽 DESELECT

            if (ship.autoPilot) {
                // restart charging
                ship.state = 'charging';
                ship.actionStart = this.time.now;
                ship.actionDuration = 1.5;
                ship.progress = 0;
            } else {
                ship.state = 'idle';
            }

            visuals?.docked?.clearTint();
            this.toggleShipDetails(ship, false);

        } else {
            // 🔼 SELECT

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

    clearDockedShips() {
        this.state.ships.forEach(ship => {
            this.shipRenderer.removeDocked(ship);
        });
    }

    onPlanetClicked(planet: Planet) {
        // === if clicked on a planet while a ship IS selected, trigger the ship travel to said planet,
        // === in clicked on a planet while no ship is selected, open the info panel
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
                this.input.setDefaultCursor('default');
                break;

            case 'harvesting':
                if (!planet) return;
                this.shipRenderer.destroyTravel(ship);
                this.shipRenderer.createDocked(ship, planet.x, planet.y + 32);
                break;

            case 'returning':
                if (!planet) return;
                this.shipRenderer.removeDocked(ship);
                this.shipRenderer.createTravelShip(ship, planet);
                break;

            case 'idle':
                this.shipRenderer.destroyTravel(ship);
                this.clearDockedShips();
                this.renderShips();
                break;

            case 'charging': // ✅ IMPORTANT
                this.shipRenderer.destroyTravel(ship);
                this.clearDockedShips();
                this.renderShips();
                break;
        }
    }

    shutdown() {
        this.game.events.off('moneyChanged', this.updateMoneyUI, this);
    }

    destroy() {
        this.game.events.off('moneyChanged', this.updateMoneyUI, this);
    }

    // =============================
    // 🔄 UPDATE LOOP
    // =============================

    update(time: number) {
        this.shipManager.update(time);

        const station = this.state.station;
        if (!station) return;

        this.state.ships.forEach(ship=> {
            if (!ship.targetPlanetId) return;

            const planet = this.state.planets.find(p => p.id === ship.targetPlanetId);
            if (!planet) return;

            if (ship.state === 'traveling') {
                this.shipRenderer.updateTravel(ship, station, planet);
            }

            if (ship.state === 'returning') {
                this.shipRenderer.updateTravel(ship, planet, station);
            }

            if (ship.state === 'harvesting' || ship.state === 'charging') {
                this.shipRenderer.updateBar(ship);
            }
        });
    }


}