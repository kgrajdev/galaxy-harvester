import {Scene} from "phaser";
import {fadeInScene, fadeOutScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import {MAIN_MENU_ITEM_STYLES} from "../utils/constants";
import SaveSystem from "../systems/SaveSystem";

export class SettingsScene extends Scene {
    declare registry: Phaser.Data.DataManager;
    soundManager: SoundManager;
    colors = new ColorScheme();
    saveSystem = new SaveSystem();
    menuButton: Phaser.GameObjects.Text;
    constructor() {
        super('SettingsScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.soundManager = SoundManager.init(this); // initializes & stores instance
        this.soundManager.playBackgroundMusic();

        //todo - implement rest of the settings view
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
    }


    private openScene(sceneName: string) {
        fadeOutScene(sceneName, this);
    }
}