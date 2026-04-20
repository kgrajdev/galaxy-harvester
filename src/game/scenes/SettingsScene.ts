import {Scene} from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import {MAIN_MENU_ITEM_STYLES} from "../utils/constants";
import {openScene} from "../utils/helpers";
import GameState from "../models/GameState";

export class SettingsScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;

    colors = new ColorScheme();

    menuButton!: Phaser.GameObjects.Text;
    musicLabel!: Phaser.GameObjects.Text;
    sfxLabel!: Phaser.GameObjects.Text;

    constructor() {
        super('SettingsScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);

        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== MENU BUTTON
        this.menuButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Menu', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('MainMenuScene', this);
            });

        // ===== MUSIC TOGGLE
        this.musicLabel = this.add.text(200, 150, 'Music:', {
            fontSize: '20px',
            color: this.colors.get('themeLight')
        });

        const musicToggle = this.add.text(320, 150,
            this.state.gameSettings.isBgMusicOn ? 'ON' : 'OFF',
            {
                fontSize: '20px',
                color: this.colors.get(
                    this.state.gameSettings.isBgMusicOn ? 'themeSuccess' : 'themeError'
                )
            }
        )
            .setInteractive({useHandCursor: true});

        musicToggle.on('pointerdown', () => {
            this.soundManager.playClickSound();

            const newValue = !this.state.gameSettings.isBgMusicOn;
            this.soundManager.setMusicEnabled(newValue);

            musicToggle.setText(newValue ? 'ON' : 'OFF');
            musicToggle.setStyle({
                color: this.colors.get(newValue ? 'themeSuccess' : 'themeError')
            });
        });

        // ===== SFX TOGGLE
        this.sfxLabel = this.add.text(200, 220, 'SFX:', {
            fontSize: '20px',
            color: this.colors.get('themeLight')
        });

        const sfxToggle = this.add.text(320, 220,
            this.state.gameSettings.isSoundEffectsOn ? 'ON' : 'OFF',
            {
                fontSize: '20px',
                color: this.colors.get(
                    this.state.gameSettings.isSoundEffectsOn ? 'themeSuccess' : 'themeError'
                )
            }
        )
            .setInteractive({useHandCursor: true});

        sfxToggle.on('pointerdown', () => {
            this.soundManager.playClickSound();

            const newValue = !this.state.gameSettings.isSoundEffectsOn;
            this.soundManager.setSoundEffectsEnabled(newValue);

            sfxToggle.setText(newValue ? 'ON' : 'OFF');
            sfxToggle.setStyle({
                color: this.colors.get(newValue ? 'themeSuccess' : 'themeError')
            });
        });
    }
}