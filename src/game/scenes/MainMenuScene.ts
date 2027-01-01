import { Scene } from "phaser";
import CursorManager from "../systems/CursorManager";
import SaveSystem from "../systems/SaveSystem";
import { createMainMenuBackground, openScene } from "../utils/helpers";
import ColorScheme from "../utils/color-theme";
import { MENU_BUTTON_HEIGHT, createMenuButton, createMenuFrame } from "../utils/menu-button";
import { getScale } from "../utils/scale";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import { UI_FONT } from "../utils/typography";

export class MainMenuScene extends Scene {
    constructor() {
        super('MainMenuScene');
    }

    create(): void {
        const { gameWidth, gameHeight } = fadeInScene(this);
        const cursor = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        const saveSystem = new SaveSystem();
        const hasSave = saveSystem.doesGameSaveExist();
        const state = hasSave ? saveSystem.load() : saveSystem.createNew();
        this.registry.set('gameState', state);

        const soundManager = SoundManager.getInstance(this, state!);
        soundManager.playBackgroundMusic();
        createMainMenuBackground(this, gameWidth, gameHeight);

        const options = [
            {
                caption: 'Start New Game',
                target: 'GameScene',
                confirm: hasSave,
                prepare: () => {
                    saveSystem.hardReset();
                    this.registry.set('gameState', saveSystem.createNew());
                }
            },
            {
                caption: 'Resume Game',
                target: 'GameScene',
                disabled: !hasSave,
                prepare: () => this.registry.set('gameState', saveSystem.load())
            },
            { caption: 'Achievements', target: 'AchievementsScene' },
            { caption: 'Settings', target: 'SettingsScene' },
            { caption: 'Help', target: 'HelpScene' }
        ];

        const gap = 8;
        const columns = gameHeight < 360 && gameWidth >= 408 ? 2 : 1;
        const rows = Math.ceil(options.length / columns);
        const buttonWidth = Math.min(220, (gameWidth - 32 - (columns - 1) * gap) / columns);
        const menuWidth = columns * buttonWidth + (columns - 1) * gap;
        const menuHeight = rows * MENU_BUTTON_HEIGHT + (rows - 1) * gap;
        const left = (gameWidth - menuWidth) / 2;
        const top = Math.max(8, Math.min((gameHeight - MENU_BUTTON_HEIGHT) / 2, gameHeight - menuHeight - 16));

        const logo = this.add.image(gameWidth / 2, Math.min(gameHeight / 3.8, top / 2), 'logo-plain').setDepth(1);
        logo.setScale(Math.min(getScale(this) / 2, Math.max(0, (top - 16) / logo.height)));

        let navigating = false;
        let confirming = false;
        for (const [index, option] of options.entries()) {
            // On short landscape screens, keep Help directly below Settings.
            const column = option.target === 'HelpScene' ? columns - 1 : index % columns;
            const x = left + column * (buttonWidth + gap);
            const y = top + Math.floor(index / columns) * (MENU_BUTTON_HEIGHT + gap);
            const { button, hit } = createMenuButton(this, cursor, x, y, buttonWidth, option.caption);
            button.setDepth(1000);

            if (option.disabled) {
                button.setAlpha(0.35);
                hit.disableInteractive();
                continue;
            }

            const activate = () => {
                if (navigating) return;
                navigating = true;
                soundManager.playClickSound();
                option.prepare?.();
                openScene(option.target, this);
            };

            hit.on('pointerdown', () => {
                if (navigating || confirming) return;
                if (option.confirm) {
                    confirming = true;
                    soundManager.playClickSound();
                    this.showNewGameConfirmation(cursor, activate, () => {
                        confirming = false;
                        soundManager.playClickBackSound();
                    });
                } else {
                    activate();
                }
            });
        }
    }

    private showNewGameConfirmation(cursor: CursorManager, onConfirm: () => void, onCancel: () => void) {
        const { width, height } = this.scale;
        const colors = new ColorScheme();
        const dialogWidth = Math.min(360, width - 24);
        const backdrop = this.add.rectangle(0, 0, width, height, 0x000000, 0.72)
            .setOrigin(0).setInteractive().setDepth(1100);
        const dialog = this.add.container().setDepth(1101);
        const frame = createMenuFrame(this, 0, 0, dialogWidth).setOrigin(0);
        const title = this.add.text(dialogWidth / 2, 16, 'Start a new game?', {
            fontFamily: UI_FONT, fontSize: '19px', fontStyle: 'bold', color: colors.get('themeLight')
        }).setOrigin(0.5, 0);
        const warning = this.add.text(dialogWidth / 2, 46, 'Starting a new game will erase your current save.', {
            fontFamily: UI_FONT, fontSize: '15px', color: colors.get('themeTertiaryLight'), align: 'center',
            wordWrap: { width: dialogWidth - 32 }
        }).setOrigin(0.5, 0);
        dialog.add([frame, title, warning]);

        // Keep the confirmation below the original Start New Game tap target.
        const buttonY = Math.max(112, warning.y + warning.height + 18);
        const stacked = dialogWidth < 264;
        const cancelWidth = stacked ? dialogWidth - 32 : 80;
        const confirmWidth = stacked ? cancelWidth : 148;
        const confirmY = stacked ? buttonY + MENU_BUTTON_HEIGHT + 8 : buttonY;
        const cancel = createMenuButton(this, cursor, 16, buttonY, cancelWidth, 'Cancel');
        const confirm = createMenuButton(this, cursor, dialogWidth - 16 - confirmWidth, confirmY, confirmWidth,
            'Start New Game', 'themeSecondaryLight');
        dialog.add([cancel.button, confirm.button]);

        const dialogHeight = confirmY + MENU_BUTTON_HEIGHT + 16;
        frame.setSize(dialogWidth, dialogHeight);
        dialog.setPosition((width - dialogWidth) / 2, (height - dialogHeight) / 2);

        const close = () => {
            dialog.destroy();
            backdrop.destroy();
            cursor.reset();
        };
        cancel.hit.once('pointerdown', () => {
            close();
            onCancel();
        });
        confirm.hit.once('pointerdown', () => {
            close();
            onConfirm();
        });
    }
}
