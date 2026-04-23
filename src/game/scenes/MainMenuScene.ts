import {Scene} from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import SaveSystem from "../systems/SaveSystem";
import {getScale} from "../utils/scale";
import {createBackground, openScene} from "../utils/helpers";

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

        const saveSystem = new SaveSystem();
        const hasSave = saveSystem.doesGameSaveExist();

        const state = hasSave ? saveSystem.load() : saveSystem.createNew();
        this.registry.set('gameState', state);

        this.soundManager = SoundManager.getInstance(this, state!);
        this.soundManager.playBackgroundMusic();


        this.add.image(gameWidth/2, gameHeight/3.8, 'logo-plain').setOrigin(0.5).setScale(getScale(this)/2).setDepth(1);

        createBackground(this, gameWidth, gameHeight);

        // ==== START
        this.startButton = this.add.text(gameWidth/2, gameHeight/2, 'Start New Game', {fontFamily: 'KenneySpace', align: 'center', fontSize: `${Math.round(30 * getScale(this))}px`, color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();

                saveSystem.hardReset();

                const newState = saveSystem.createNew();
                this.registry.set('gameState', newState);

                openScene('GameScene', this);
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

        this.resumeButton = this.add.text(gameWidth/2, this.startButton.y+66*getScale(this), 'Resume Game', {fontFamily: 'KenneySpace', align: 'center', fontSize: `${Math.round(30 * getScale(this))}px`, color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setDepth(1000)
            .setAlpha(hasSave ? 1 : 0.25);

        if (hasSave) {
            this.resumeButton
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => {
                    this.soundManager.playClickSound();

                    const state = saveSystem.load();
                    this.registry.set('gameState', state);

                    openScene('GameScene', this);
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
        this.settingsButton = this.add.text(gameWidth/2, this.resumeButton.y+66*getScale(this), 'Settings', {fontFamily: 'KenneySpace', align: 'center', fontSize: `${Math.round(30 * getScale(this))}px`, color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('SettingsScene', this);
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
    
}