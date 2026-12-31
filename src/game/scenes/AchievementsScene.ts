import { UI_FONT, getTextSize } from "../utils/typography";
import {Scene} from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import {openScene} from "../utils/helpers";
import GameState from "../models/GameState";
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
            fontFamily: UI_FONT,
            align: 'center',
            fontSize: getTextSize(this, 25, 15),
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
        const startX = 24;
        let y = Math.min(120, this.scale.height * 0.19);

        ACHIEVEMENTS.forEach(a => {
            const unlocked = this.state.achievements.includes(a.id);

            const entry = this.add.text(startX, y,
                `${unlocked ? '✓' : '✗'} ${a.title} - ${a.description}`, {
                    fontFamily: UI_FONT,
                    color: unlocked
                        ? this.colors.get('themeSuccess')
                        : this.colors.get('themeTertiaryLight'),
                    fontSize: getTextSize(this, 14),
                    wordWrap: { width: this.scale.width - startX * 2 }
                });

            y += Math.max(22, entry.height + 5);
        });
    }
}