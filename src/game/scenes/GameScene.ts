import { Scene } from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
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
import {createStarfield, openScene} from "../utils/helpers";
import StationPlacementSystem from "../systems/StationPlacementSystem";
import {getStationScale} from "../utils/scale";

export class GameScene extends Scene {
    soundManager: SoundManager;
    state!: GameState;
    saveSystem = new SaveSystem();

    colors = new ColorScheme();
    menuButton: Phaser.GameObjects.Text;

    hoverRing!: Phaser.GameObjects.Arc;
    stationPlacement!: StationPlacementSystem;
    constructor() {
        super('GameScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.input.setTopOnly(true);

        this.state = this.registry.get('gameState');

        // ======== INITIALISE BACKGROUND MUSIC
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ✅ Generate once only
        if (this.state.planets.length === 0) {
            this.state.planets = generateMap(gameWidth, gameHeight);
            this.saveSystem.save(this.state);
        }

        if (GAME_DEBUG) {
            // 🔴 == debug of the game safe zone
            this.add.rectangle(
                gameWidth / 2,
                gameHeight / 2,
                gameWidth - PLANET_SPACING_EDGE_PADDING * 2,
                gameHeight - PLANET_SPACING_EDGE_PADDING * 2
            ).setStrokeStyle(2, 0x00ff00).setFillStyle(0x00ff00, 0.05).setDepth(9998);
        }

        this.renderPlanets();
        this.renderStation();

        this.menuButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Menu', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('MainMenuScene', this);
            })
            .on('pointerover', () => {
                this.menuButton.setStyle({
                    color: this.colors.get('themePrimaryLight')
                })
            }).on('pointerout', () => {
                this.menuButton.setStyle({
                    color: this.colors.get('themeLight')
                })
            });

        createStarfield(this, gameWidth, gameHeight);
        this.hoverRing = this.add.circle(0, 0, 10)
            .setStrokeStyle(2, 0xffffaa)
            .setAlpha(0)
            .setDepth(10);

        this.stationPlacement = new StationPlacementSystem(
            this,
            this.state,
            () => this.saveSystem.save(this.state),
            (x, y) => this.isValidStationPosition(x, y)
        );
        this.stationPlacement.enable();
    }

    renderPlanets() {
        let planetGlow: Phaser.FX.Glow;

        this.state.planets.forEach(planet => {

            const planetContainer = this.add.container(planet.x, planet.y);

            const base = this.add.image(0, 0, `planet${planet.baseIndex}`)
                .setScale(planet.scale)
                .setDepth(1);

            const noise = this.add.image(0, 0, `noise${planet.noiseIndex}`)
                .setScale(planet.scale)
                .setBlendMode(Phaser.BlendModes.OVERLAY)
                .setAlpha(0.5)
                .setDepth(1);

            const light = this.add.image(0, 0, `light${planet.lightIndex}`)
                .setScale(planet.scale)
                .setBlendMode(Phaser.BlendModes.SOFT_LIGHT)
                .setAlpha(0.5)
                .setDepth(1);

            planetContainer.add([base, noise, light]);

            // ✅ DEBUG
            if (GAME_DEBUG) {
                this.add.circle(planet.x, planet.y, planet.radius)
                    .setStrokeStyle(2, 0xff0000)
                    .setDepth(9999)
                    .disableInteractive();

                this.add.circle(planet.x, planet.y, planet.radius + PLANET_SPACING_MIN_GAP)
                    .setStrokeStyle(2, 0xffff00)
                    .setDepth(9998)
                    .disableInteractive();
            }

            // === INTERACTION LABEL ===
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

            // === EVENTS ===
            label.on('pointerdown', () => this.onPlanetClicked(planet));

            label.on('pointerover', () => {
                label.setStyle({
                    backgroundColor: 'rgba(255,255,255,0.2)'
                });
                planetGlow = base.postFX.addGlow(0xffffff, 5, 0, false);
            });

            label.on('pointerout', () => {
                label.setStyle({
                    backgroundColor: 'rgba(0,0,0,0.6)'
                });
                base.postFX.remove(planetGlow);
            });

        });
    }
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

    onPlanetClicked(planet: any) {
        console.log(planet)
        // display planet details?
    }
    isValidStationPosition(x: number, y: number): boolean {
        const { width, height } = this.scale;

        // 1. safe bounds
        const insideBounds =
            x > PLANET_SPACING_EDGE_PADDING &&
            x < width - PLANET_SPACING_EDGE_PADDING &&
            y > PLANET_SPACING_EDGE_PADDING &&
            y < height - PLANET_SPACING_EDGE_PADDING;

        if (!insideBounds) return false;

        // 2. avoid planets
        for (const planet of this.state.planets) {
            const dx = x - planet.x;
            const dy = y - planet.y;

            const distance = Math.sqrt(dx * dx + dy * dy);

            const minDistance =
                planet.radius + PLANET_SPACING_MIN_GAP + 40; // extra buffer

            if (distance < minDistance) return false;
        }

        return true;
    }
}