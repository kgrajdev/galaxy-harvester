import { Scene } from "phaser";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import GameState from "../models/GameState";
import { generateMap } from "../systems/GalaxyGenerator";
import SaveSystem from "../systems/SaveSystem";
import {
    GAME_DEBUG,
    MAIN_MENU_ITEM_STYLES,
    PLANET_SPACING_EDGE_PADDING,
    PLANET_SPACING_MIN_GAP
} from "../utils/constants";
import ColorScheme from "../utils/color-theme";
import { createStarfield, openScene } from "../utils/helpers";
import StationPlacementSystem from "../systems/StationPlacementSystem";
import { getStationScale } from "../utils/scale";
import ShipManager from "../systems/ShipManager";
import ShipRenderer from "../systems/ShipRenderer";
import {Ship} from "../models/Ship";
import Planet from "../models/Planet";

export class GameScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;
    saveSystem = new SaveSystem();

    colors = new ColorScheme();
    menuButton!: Phaser.GameObjects.Text;
    moneyText!: Phaser.GameObjects.Text;

    stationPlacement!: StationPlacementSystem;
    shipManager!: ShipManager;
    shipRenderer!: ShipRenderer;
    shipGlowSelection: Phaser.FX.Glow;

    constructor() {
        super('GameScene');
    }

    create(): void {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.input.setTopOnly(true);

        this.state = this.registry.get('gameState');

        // ===== SOUND =====
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== MAP GENERATION =====
        if (this.state.planets.length === 0) {
            this.state.planets = generateMap(gameWidth, gameHeight);
            this.saveSystem.save(this.state);
        }

        // ===== DEBUG SAFE ZONE =====
        if (GAME_DEBUG) {
            this.add.rectangle(
                gameWidth / 2,
                gameHeight / 2,
                gameWidth - PLANET_SPACING_EDGE_PADDING * 2,
                gameHeight - PLANET_SPACING_EDGE_PADDING * 2
            )
                .setStrokeStyle(2, 0x00ff00)
                .setFillStyle(0x00ff00, 0.05)
                .setDepth(9998);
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
            (x, y) => this.isValidStationPosition(x, y)
        );

        this.stationPlacement.enable();

        // ===== INITIALISE SHIPS (if station exists) =====
        if (this.state.station) {
            this.spawnStarterShip();
            this.renderShips();
        }

        // ===== LISTEN FOR NEW STATION =====
        this.events.on('stationPlaced', () => {
            this.spawnStarterShip();
            this.renderShips();
        });

        this.moneyText = this.add.text(this.menuButton.x+this.menuButton.width+50, 25, '', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000);

        this.updateMoneyUI(this.state.money);

        this.game.events.on('moneyChanged', this.updateMoneyUI, this);
    }

    // ===== UI
    updateMoneyUI(money: number) {
        console.log('reacting to notify')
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

    isValidStationPosition(x: number, y: number): boolean {
        const { width, height } = this.scale;

        if (
            x < PLANET_SPACING_EDGE_PADDING ||
            x > width - PLANET_SPACING_EDGE_PADDING ||
            y < PLANET_SPACING_EDGE_PADDING ||
            y > height - PLANET_SPACING_EDGE_PADDING
        ) return false;

        for (const planet of this.state.planets) {
            const dist = Phaser.Math.Distance.Between(x, y, planet.x, planet.y);

            if (dist < planet.radius + PLANET_SPACING_MIN_GAP + 40) {
                return false;
            }
        }

        return true;
    }

    // =============================
    // 🚀 SHIPS
    // =============================

    spawnStarterShip() {
        if (!this.state.station) return;
        if (this.state.ships.length > 0) return;

        this.state.ships.push({
            id: Phaser.Utils.String.UUID(),
            typeId: 'scout',
            state: 'idle',
            targetPlanetId: null,
            speed: 220,
            capacity: 50,
            harvestRate: 10,
            progress: 0,
            cargo: 0,
            actionStart: 0,
            actionDuration: 0
        });

        this.saveSystem.save(this.state);
    }

    renderShips() {
        const station = this.state.station;
        if (!station) return;

        this.state.ships.forEach((ship, i) => {
            if (ship.state !== 'idle') return;

            const sprite = this.shipRenderer.createDocked(
                ship,
                station.x + 33 + (i * 20),
                station.y
            );

            sprite.on('pointerdown', () => this.toggleShip(ship));
        });
    }

    toggleShip(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);

        if (ship.state === 'selected') {
            ship.state = 'idle';
            visuals?.docked?.clearTint();
        } else {
            ship.state = 'selected';
            visuals?.docked?.setTint(0x00ffcc);
        }
    }

    clearDockedShips() {
        this.state.ships.forEach(ship => {
            this.shipRenderer.removeDocked(ship);
        });
    }

    onPlanetClicked(planet: Planet) {
        const ship = this.state.ships.find(s => s.state === 'selected');
        if (!ship) return;

        this.shipManager.sendShip(ship, planet, this.time.now);
    }

    onShipStateChange(ship: Ship) {
        const station = this.state.station;
        if (!station) return;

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
        }
    }

    // =============================
    // 🔄 UPDATE LOOP
    // =============================

    update(time: number) {
        this.shipManager.update(time);

        const station = this.state.station;
        if (!station) return;

        this.state.ships.forEach(ship => {
            if (!ship.targetPlanetId) return;

            const planet = this.state.planets.find(p => p.id === ship.targetPlanetId);
            if (!planet) return;

            if (ship.state === 'traveling') {
                this.shipRenderer.updateTravel(ship, station, planet);
            }

            if (ship.state === 'returning') {
                this.shipRenderer.updateTravel(ship, planet, station);
            }

            if (ship.state === 'harvesting') {
                this.shipRenderer.updateBar(ship);
            }
        });
    }


}