import { UI_FONT, getTextSize } from "../utils/typography";
import {Scene} from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import SaveSystem from "../systems/SaveSystem";
import {getScale} from "../utils/scale";
import {createMainMenuBackground, openScene} from "../utils/helpers";
import CursorManager from "../systems/CursorManager";

export class MainMenuScene extends Scene {
    soundManager: SoundManager;
    colors = new ColorScheme();

    startButton: Phaser.GameObjects.Text;
    resumeButton: Phaser.GameObjects.Text;
    achievementsButton: Phaser.GameObjects.Text;
    settingsButton: Phaser.GameObjects.Text;
    cursorManager!: CursorManager;

    constructor() {
        super('MainMenuScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        const saveSystem = new SaveSystem();
        const hasSave = saveSystem.doesGameSaveExist();

        const state = hasSave ? saveSystem.load() : saveSystem.createNew();
        this.registry.set('gameState', state);

        this.soundManager = SoundManager.getInstance(this, state!);
        this.soundManager.playBackgroundMusic();


        this.add.image(gameWidth/2, gameHeight/3.8, 'logo-plain').setOrigin(0.5).setScale(getScale(this)/2).setDepth(1);

        createMainMenuBackground(this, gameWidth, gameHeight);

        const menuItemSpacing = Math.max(30, 66 * getScale(this));

        // ==== START
        this.startButton = this.add.text(gameWidth/2, gameHeight/2, 'Start New Game', {fontFamily: UI_FONT, fontStyle: 'bold', align: 'center', fontSize: getTextSize(this, 40, 18), color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setInteractive({useHandCursor: false})
            .setDepth(1000);
        this.cursorManager.bindInteractive(this.startButton);

        this.startButton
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

        this.resumeButton = this.add.text(gameWidth/2, this.startButton.y + menuItemSpacing, 'Resume Game', {fontFamily: UI_FONT, fontStyle: 'bold', align: 'center', fontSize: getTextSize(this, 40, 18), color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setDepth(1000)
            .setInteractive({useHandCursor: false})
            .setAlpha(hasSave ? 1 : 0.25);
        this.cursorManager.bindInteractive(this.resumeButton, {disabled: () => !hasSave});

        if (hasSave) {
            this.resumeButton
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

        // ==== Achievements
        this.achievementsButton = this.add.text(gameWidth/2, this.resumeButton.y + menuItemSpacing, 'Achievements', {fontFamily: UI_FONT, fontStyle: 'bold', align: 'center', fontSize: getTextSize(this, 40, 18), color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setInteractive({useHandCursor: false})
            .setDepth(1000);
        this.cursorManager.bindInteractive(this.achievementsButton);

        this.achievementsButton
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('AchievementsScene', this);
            })
            .on('pointerover', () => {
                this.achievementsButton.setStyle({
                    color: this.colors.get('themePrimaryLight')
                })
            }).on('pointerout', () => {
                this.achievementsButton.setStyle({
                    color: this.colors.get('themeLight')
                })
            });

        // ==== SETTINGS
        this.settingsButton = this.add.text(gameWidth/2, this.achievementsButton.y + menuItemSpacing, 'Settings', {fontFamily: UI_FONT, fontStyle: 'bold', align: 'center', fontSize: getTextSize(this, 40, 18), color: this.colors.get('themeLight')})
            .setOrigin(0.5)
            .setInteractive({useHandCursor: false})
            .setDepth(1000);
        this.cursorManager.bindInteractive(this.settingsButton);

        this.settingsButton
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