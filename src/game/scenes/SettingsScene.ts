import { Scene } from "phaser";
import GameState from "../models/GameState";
import MenuPanel from "../systems/MenuPanel";
import SaveSystem from "../systems/SaveSystem";
import ColorScheme from "../utils/color-theme";
import { openScene } from "../utils/helpers";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";

const AUDIO_HEIGHT = 237;
const SAVE_HEIGHT = 154;
const GAP = 12;

export class SettingsScene extends Scene {
    private readonly colors = new ColorScheme();

    constructor() {
        super('SettingsScene');
    }

    create() {
        fadeInScene(this);
        const state: GameState = this.registry.get('gameState');
        const sound = SoundManager.getInstance(this, state);
        sound.playBackgroundMusic();

        let leaving = false;
        const exit = () => {
            if (leaving) return;
            leaving = true;
            openScene('MainMenuScene', this);
        };
        const panel = new MenuPanel(this, 'Settings', () => {
            if (leaving) return;
            sound.playClickBackSound();
            exit();
        });

        const stacked = panel.contentWidth < 620;
        const audioWidth = stacked ? panel.contentWidth : Math.floor((panel.contentWidth - GAP) * 0.57);
        const saveWidth = stacked ? panel.contentWidth : panel.contentWidth - GAP - audioWidth;
        this.createAudioControls(panel, state, sound, audioWidth);
        this.createSaveControls(panel, stacked ? 0 : audioWidth + GAP, stacked ? AUDIO_HEIGHT + GAP : 0, saveWidth, () => {
            if (leaving) return;
            sound.playClickSound();
            new SaveSystem().hardReset();
            exit();
        });
        panel.setContentHeight((stacked ? AUDIO_HEIGHT + GAP + SAVE_HEIGHT : AUDIO_HEIGHT) + 1);
    }

    private createAudioControls(panel: MenuPanel, state: GameState, sound: SoundManager, width: number) {
        const card = panel.card(panel.content, 0, 0, width, AUDIO_HEIGHT);
        panel.text(card, 14, 12, 'Audio', { fontSize: '18px', fontStyle: 'bold' });
        const settings = state.gameSettings;

        const toggles = [
            { label: 'Music', enabled: () => settings.isBgMusicOn, change: (on: boolean) => sound.setMusicEnabled(on) },
            { label: 'Sound effects', enabled: () => settings.isSoundEffectsOn, change: (on: boolean) => sound.setSoundEffectsEnabled(on) }
        ];

        for (const [index, toggle] of toggles.entries()) {
            const y = 41 + index * 49;
            panel.text(card, 14, y + 22, toggle.label).setOrigin(0, 0.5);
            const control = panel.button(card, width - 82, y, 68, toggle.enabled() ? 'On' : 'Off', () => {
                sound.playClickSound();
                toggle.change(!toggle.enabled());
                control.label.setText(toggle.enabled() ? 'On' : 'Off');
            });
        }

        panel.text(card, 14, 147, 'Music volume').setOrigin(0, 0.5);
        const volumeLabel = panel.text(card, width - 14, 147, '').setOrigin(1, 0.5);
        const trackWidth = width - 134;
        const track = this.add.rectangle(67, 199, trackWidth, 8, this.colors.getHex('themeTertiaryDark')).setOrigin(0, 0.5);
        const fill = this.add.rectangle(67, 199, trackWidth, 8, this.colors.getHex('themePrimaryLight')).setOrigin(0, 0.5);
        card.add([track, fill]);

        const updateVolume = () => {
            const volume = sound.getMusicVolume();
            volumeLabel.setText(`${Math.round(volume * 100)}%`);
            fill.displayWidth = trackWidth * volume;
        };
        const adjustVolume = (amount: number) => {
            sound.playClickSound();
            sound.setMusicVolume(Math.round((sound.getMusicVolume() + amount) * 100) / 100);
            updateVolume();
        };

        panel.button(card, 14, 177, 44, '−', () => adjustVolume(-0.1));
        panel.button(card, width - 58, 177, 44, '+', () => adjustVolume(0.1));
        updateVolume();
    }

    private createSaveControls(panel: MenuPanel, x: number, y: number, width: number, reset: () => void) {
        const card = panel.card(panel.content, x, y, width, SAVE_HEIGHT);
        panel.text(card, 14, 12, 'Saved game', { fontSize: '18px', fontStyle: 'bold' });
        const description = panel.text(card, 14, 43, 'Delete your current save and return to the main menu.', {
            fontSize: '15px',
            color: this.colors.get('themeTertiaryLight'),
            wordWrap: { width: width - 28 }
        });

        const request = panel.button(card, 14, 96, 112, 'Reset game', () => showConfirmation(true), 'themeSecondaryLight');
        const cancel = panel.button(card, 14, 96, 80, 'Cancel', () => showConfirmation(false));
        const confirm = panel.button(card, 104, 96, 126, 'Confirm reset', reset, 'themeSecondaryLight');

        function showConfirmation(visible: boolean) {
            description.setText(visible
                ? 'Reset your game? Your saved progress will be deleted.'
                : 'Delete your current save and return to the main menu.');
            request.button.setVisible(!visible);
            cancel.button.setVisible(visible);
            confirm.button.setVisible(visible);
        }

        showConfirmation(false);
    }
}
