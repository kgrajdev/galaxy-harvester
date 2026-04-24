import {Scene} from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import {openScene} from "../utils/helpers";
import GameState from "../models/GameState";
import {getScale} from "../utils/scale";
import CursorManager from "../systems/CursorManager";
import {ACHIEVEMENTS} from "../utils/constants";

export class AchievementsScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;
    colors = new ColorScheme();
    cursorManager: CursorManager;
    backButton!: Phaser.GameObjects.Text;

    constructor() {
        super('AchievementsScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== MENU BUTTON
        this.backButton = this.add.text(gameWidth - gameWidth + 25, gameHeight - gameHeight + 25, 'Back', {
            fontFamily: 'KenneyFutureNarrow',
            align: 'center',
            fontSize: `${Math.round(25 * getScale(this))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0, 0.5)
            .setInteractive({useHandCursor: false});
        this.cursorManager.bindInteractive(this.backButton);
        this.backButton.on('pointerdown', () => {
            this.soundManager.playClickBackSound();
            openScene('MainMenuScene', this);
        }).on('pointerover', () => {
            this.backButton.setStyle({
                color: this.colors.get('themePrimaryLight')
            });
        }).on('pointerout', () => {
            this.backButton.setStyle({
                color: this.colors.get('themeLight')
            });
        });

        this.renderAchievements();
    }

    renderAchievements() {
        const startX = 40;
        let y = 120;

        ACHIEVEMENTS.forEach(a => {
            const unlocked = this.state.achievements.includes(a.id);

            this.add.text(startX, y,
                `${unlocked ? '✓' : '✗'} ${a.title} - ${a.description}`, {
                    fontFamily: 'KenneyFutureNarrow',
                    color: unlocked
                        ? this.colors.get('themeSuccess')
                        : this.colors.get('themeTertiaryLight'),
                    fontSize: `${Math.round(14 * getScale(this))}px`
                });

            y += 30;
        });
    }
}