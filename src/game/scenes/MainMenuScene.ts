import {Scene} from "phaser";
import {fadeOutScene, fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import {MAIN_MENU_ITEM_STYLES} from "../utils/constants";
import SaveSystem from "../systems/SaveSystem";

export class MainMenuScene extends Scene {
    soundManager: SoundManager;
    colors = new ColorScheme();

    startButton: Phaser.GameObjects.Text;
    resumeButton: Phaser.GameObjects.Text;
    settingsButton: Phaser.GameObjects.Text;

    constructor() {
        super('MainMenuScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.soundManager = SoundManager.init(this);
        this.soundManager.playBackgroundMusic();
        const saveSystem = new SaveSystem();
        const hasSave = saveSystem.doesGameSaveExist();

        // ==== START
        this.startButton = this.add.text(gameWidth/2, gameHeight/2, 'Start New Game', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playsSelectSound();

                saveSystem.hardReset();

                const newState = saveSystem.createNew();
                this.registry.set('gameState', newState);

                this.openScene('GameScene');
            })
            .on('pointerover', () => {
                this.startButton.setStyle({
                    color: this.colors.get('themePrimaryLight')
                })
            }).on('pointerout', () => {
                this.startButton.setStyle({
                    color: this.colors.get('themeLight')
                })
            });

        this.resumeButton = this.add.text(gameWidth/2, gameHeight/2.3, 'Resume Game', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setDepth(1000)
            .setAlpha(hasSave ? 1 : 0.25);

        if (hasSave) {
            this.resumeButton
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => {
                    this.soundManager.playsSelectSound();

                    const state = saveSystem.load();
                    this.registry.set('gameState', state);

                    this.openScene('GameScene');
                })
                .on('pointerover', () => {
                    this.resumeButton.setStyle({
                        color: this.colors.get('themePrimaryLight')
                    });
                })
                .on('pointerout', () => {
                    this.resumeButton.setStyle({
                        color: this.colors.get('themeLight')
                    });
                });
        }

        // ==== SETTINGS
        this.settingsButton = this.add.text(gameWidth/2, gameHeight/2.6, 'Settings', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playsSelectSound();
                this.openScene('SettingsScene');
            })
            .on('pointerover', () => {
                this.settingsButton.setStyle({
                    color: this.colors.get('themePrimaryLight')
                })
            }).on('pointerout', () => {
                this.settingsButton.setStyle({
                    color: this.colors.get('themeLight')
                })
            });
        


    }

    private openScene(sceneName: string) {
        fadeOutScene(sceneName, this);
    }
    
}