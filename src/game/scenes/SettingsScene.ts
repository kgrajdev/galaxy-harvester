import {Scene} from "phaser";
import {fadeInScene} from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import ColorScheme from "../utils/color-theme";
import {MAIN_MENU_ITEM_STYLES} from "../utils/constants";
import {openScene} from "../utils/helpers";
import GameState from "../models/GameState";
import {getScale} from "../utils/scale";

export class SettingsScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;

    colors = new ColorScheme();

    menuButton!: Phaser.GameObjects.Text;
    musicLabel!: Phaser.GameObjects.Text;
    musicToggle!: Phaser.GameObjects.Text;
    sfxLabel!: Phaser.GameObjects.Text;
    sfxToggle!: Phaser.GameObjects.Text;
    volumeLabel!: Phaser.GameObjects.Text;
    volumeValue!: Phaser.GameObjects.Text;
    volumeBarBg!: Phaser.GameObjects.Graphics;
    volumeBarFill!: Phaser.GameObjects.Graphics;
    volumeUp!: Phaser.GameObjects.Text;
    volumeDown!: Phaser.GameObjects.Text;

    constructor() {
        super('SettingsScene');
    }

    create(): void {
        const {gameWidth, gameHeight} = fadeInScene(this);
        const verticalItemSpacing = 100;
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        // ===== MENU BUTTON
        this.menuButton = this.add.text(gameWidth-gameWidth+100, gameHeight-gameHeight+25, 'Back', MAIN_MENU_ITEM_STYLES)
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1000)
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene('MainMenuScene', this);
            });

        // ===== MUSIC TOGGLE
        this.musicLabel = this.add.text(gameWidth-gameWidth+50*getScale(this), gameHeight-gameHeight+250*getScale(this), 'Music:', {fontFamily: 'KenneySpace', align: 'center', fontSize: '20px', color: this.colors.get('themeLight')}).setDepth(2);
        this.musicToggle = this.add.text(this.musicLabel.x+this.musicLabel.width+25, this.musicLabel.y,
            this.state.gameSettings.isBgMusicOn ? 'ON' : 'OFF',
            {
                fontFamily: 'KenneySpace', align: 'center', fontSize: '20px',
                color: this.colors.get(
                    this.state.gameSettings.isBgMusicOn ? 'themeSuccess' : 'themeError'
                )
            }
        ).setInteractive({useHandCursor: true});
        this.musicToggle
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                const newValue = !this.state.gameSettings.isBgMusicOn;
                this.soundManager.setMusicEnabled(newValue);
                this.musicToggle.setText(newValue ? 'ON' : 'OFF');
                this.musicToggle.setStyle({
                    color: this.colors.get(newValue ? 'themeSuccess' : 'themeError')
                });
            })
            .on('pointerover', () => {
                this.musicToggle.setStyle({
                    color: this.colors.get('themeLight')
                });
            })
            .on('pointerout', () => {
                this.musicToggle.setStyle({
                    color: this.colors.get(
                        this.state.gameSettings.isBgMusicOn ? 'themeSuccess' : 'themeError'
                    )
                });
            });

        // ===== SFX TOGGLE
        this.sfxLabel = this.add.text(this.musicLabel.x, this.musicLabel.y+verticalItemSpacing*getScale(this), 'SFX:', {fontFamily: 'KenneySpace', align: 'center', fontSize: '20px', color: this.colors.get('themeLight')}).setDepth(2);
        this.sfxToggle = this.add.text(this.sfxLabel.x+this.sfxLabel.width+25, this.sfxLabel.y,
            this.state.gameSettings.isSoundEffectsOn ? 'ON' : 'OFF',
            {
                fontFamily: 'KenneySpace', align: 'center', fontSize: '20px',
                color: this.colors.get(
                    this.state.gameSettings.isSoundEffectsOn ? 'themeSuccess' : 'themeError'
                )
            }
        ).setInteractive({useHandCursor: true});
        this.sfxToggle
            .on('pointerdown', () => {
                this.soundManager.playClickSound();
                const newValue = !this.state.gameSettings.isSoundEffectsOn;
                this.soundManager.setSoundEffectsEnabled(newValue);
                this.sfxToggle.setText(newValue ? 'ON' : 'OFF');
                this.sfxToggle.setStyle({
                    color: this.colors.get(newValue ? 'themeSuccess' : 'themeError')
                });
            })
            .on('pointerover', () => {
                this.sfxToggle.setStyle({
                    color: this.colors.get('themeLight')
                });
            })
            .on('pointerout', () => {
                this.sfxToggle.setStyle({
                    color: this.colors.get(
                        this.state.gameSettings.isSoundEffectsOn ? 'themeSuccess' : 'themeError'
                    )
                });
            });
        // VOLUME CONTROL
        // ===== VOLUME LABEL
        this.volumeLabel = this.add.text(
            this.sfxLabel.x,
            this.sfxLabel.y + verticalItemSpacing * getScale(this),
            'Volume:',
            {
                fontFamily: 'KenneySpace',
                align: 'center',
                fontSize: '20px',
                color: this.colors.get('themeLight')
            }
        ).setDepth(2);

        // ===== CURRENT VOLUME
        let currentVolume = this.state.gameSettings.bgMusicVolume;

        this.volumeValue = this.add.text(
            this.volumeLabel.x + this.volumeLabel.width + 25,
            this.volumeLabel.y,
            `${Math.round(currentVolume * 100)}%`,
            {
                fontFamily: 'KenneySpace',
                align: 'center',
                fontSize: '20px',
                color: this.colors.get('themeLight')
            }
        ).setDepth(2);

        // ===== BAR SETUP
        const barWidth = 444 * getScale(this);
        const barHeight = 40 * getScale(this);

        const barX = this.volumeLabel.x;
        const barY = this.volumeLabel.y + verticalItemSpacing * getScale(this);

        // background
        this.volumeBarBg = this.add.graphics().setDepth(2);
        this.volumeBarBg.fillStyle(this.colors.getHex('themeDark'), 1);
        this.volumeBarBg.fillRect(barX, barY, barWidth, barHeight);

        // fill
        this.volumeBarFill = this.add.graphics().setDepth(2);

        const drawVolumeBar = (volume: number) => {
            const fillWidth = barWidth * volume;

            this.volumeBarFill.clear();
            this.volumeBarFill.fillStyle(this.colors.getHex('themeLight'), 1);
            this.volumeBarFill.fillRect(
                barX + 2,
                barY + 2,
                Math.max(0, fillWidth - 4),
                barHeight - 4
            );
        };

        drawVolumeBar(currentVolume);

        // ===== UPDATE FUNCTION
        const updateVolumeUI = () => {
            this.soundManager.setMusicVolume(currentVolume);

            this.volumeValue.setText(`${Math.round(currentVolume * 100)}%`);
            drawVolumeBar(currentVolume);
        };

        // ===== + BUTTON
        this.volumeUp = this.add.text(
            barX,
            barY + barHeight + 15 * getScale(this),
            '+ Volume',
            {
                fontFamily: 'KenneySpace',
                align: 'center',
                fontSize: '20px',
                color: this.colors.get('themeSuccess')
            }
        ).setInteractive({useHandCursor: true}).setDepth(2);

        this.volumeUp
            .on('pointerdown', () => {
                this.soundManager.playClickSound();

                if (currentVolume < 1) {
                    currentVolume = Math.min(1, currentVolume + 0.1);
                    updateVolumeUI();
                }
            })
            .on('pointerover', () => {
                this.volumeUp.setStyle({
                    color: this.colors.get('themeLight')
                });
            })
            .on('pointerout', () => {
                this.volumeUp.setStyle({
                    color: this.colors.get('themeSuccess')
                });
            });

        // ===== - BUTTON
        this.volumeDown = this.add.text(
            this.volumeUp.x + this.volumeUp.width + 25,
            this.volumeUp.y,
            '- Volume',
            {
                fontFamily: 'KenneySpace',
                align: 'center',
                fontSize: '20px',
                color: this.colors.get('themeError')
            }
        ).setInteractive({useHandCursor: true}).setDepth(2);

        this.volumeDown
            .on('pointerdown', () => {
                this.soundManager.playClickSound();

                if (currentVolume > 0) {
                    currentVolume = Math.max(0, currentVolume - 0.1);
                    updateVolumeUI();
                }
            })
            .on('pointerover', () => {
                this.volumeDown.setStyle({
                    color: this.colors.get('themeLight')
                });
            })
            .on('pointerout', () => {
                this.volumeDown.setStyle({
                    color: this.colors.get('themeError')
                });
            });
    }
}