import { Scene } from "phaser";
import {fadeInScene, fadeOutScene} from "../utils/scene-switcher";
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

export class GameScene extends Scene {
    soundManager: SoundManager;
    state!: GameState;
    saveSystem = new SaveSystem();

    colors = new ColorScheme();
    menuButton: Phaser.GameObjects.Text;

    hoverRing!: Phaser.GameObjects.Arc;
    selectedPlanetId: string | null = null;

    constructor() {
        super('GameScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.input.setTopOnly(true);
        this.soundManager = SoundManager.init(this);
        this.soundManager.playBackgroundMusic();

        this.state = this.registry.get('gameState');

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

        this.menuButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Menu', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playsSelectSound();
                this.openScene('MainMenuScene');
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

        this.createStarfield(gameWidth, gameHeight);
        this.hoverRing = this.add.circle(0, 0, 10)
            .setStrokeStyle(2, 0xffffaa)
            .setAlpha(0)
            .setDepth(10);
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

            // highlight base
            if (planet.id === this.state.basePlanetId) {
                // base.setTint(0x00ff00);
                label.setStyle({
                    color: this.colors.get('themeErrorDark')
                });
            }
        });
    }

    onPlanetHover(base: Phaser.GameObjects.Image, planet: any) {
        base.setTint(0xffffaa);

        this.hoverRing
            .setPosition(planet.x, planet.y)
            .setRadius(planet.radius + 4)
            .setAlpha(1);
    }

    onPlanetOut(base: Phaser.GameObjects.Image, planet: any) {
        if (planet.id !== this.selectedPlanetId) {
            base.clearTint();
        }

        this.hoverRing.setAlpha(0);
    }
    onPlanetClicked(planet: any) {

        // if base planet has not been set, set it now
        if (!this.state.basePlanetId) {
            if (this.state.money >= 2000) {
                this.state.money -= 2000;
                this.state.basePlanetId = planet.id;
                planet.owned = true;

                this.saveSystem.save(this.state);

                this.scene.restart(); // quick refresh
            }
            return;
        }

        // 🚀 next step: ships
    }

    private openScene(sceneName: string) {
        fadeOutScene(sceneName, this);
    }

    createStarfield(width: number, height: number) {
        const STAR_COUNT = 120;

        for (let i = 0; i < STAR_COUNT; i++) {
            const x = Phaser.Math.Between(0, width);
            const y = Phaser.Math.Between(0, height);

            const size = Phaser.Math.FloatBetween(1, 2.5);
            const alpha = Phaser.Math.FloatBetween(0.3, 1);

            const star = this.add.circle(x, y, size, 0xffffff)
                .setAlpha(alpha)
                .setDepth(0);

            // ✨ twinkle animation
            this.tweens.add({
                targets: star,
                alpha: Phaser.Math.FloatBetween(0.2, 1),
                duration: Phaser.Math.Between(1000, 3000),
                yoyo: true,
                repeat: -1,
                delay: Phaser.Math.Between(0, 2000),
            });
        }
    }
}