import { Scene } from "phaser";
import type GameState from "../models/GameState";
import MenuPanel from "../systems/MenuPanel";
import ColorScheme from "../utils/color-theme";
import { MAX_SHIPS } from "../utils/constants";
import { openScene } from "../utils/helpers";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";

const SECTIONS = [
    {
        title: 'Place your station',
        text: 'Choose Begin to see the station preview. With a mouse, move the preview and click a green spot. On a touchscreen, drag the four-arrow handle until the preview turns green, then tap Place Station. Your first Scout starts beside the station.'
    },
    {
        title: 'Send ships to harvest',
        text: 'Select a docked ship, then choose a planet. The ship travels there, collects cargo, and pays out when it returns to the station. Select a planet with no ship selected to see its resources and their values. Each trip collects one of those resources at random.'
    },
    {
        title: 'Build and upgrade your fleet',
        text: `Use Fleet to upgrade travel speed, cargo capacity, or harvest rate. Buy more ships in Marketplace. You can own up to ${MAX_SHIPS} ships and scrap a ship to free up a slot, as long as you keep at least one.`
    },
    {
        title: 'Automate with autopilot',
        text: 'Buy autopilot for a ship in Fleet to let it choose planets and repeat harvesting trips after recharging. The cash-per-minute estimate below your balance shows what your automated fleet can earn over time.'
    },
    {
        title: 'Catch a Gift of Gold',
        text: 'Click or tap a passing golden meteor before it leaves the map to collect a one-off cash reward.'
    },
    {
        title: 'Track your progress',
        text: 'Open Achievements to see milestones for your fleet, earnings, and playtime. You can also see your current session, total time played, and streak of consecutive days.'
    },
    {
        title: 'Resume your game',
        text: 'Progress is saved in this browser. Choose Resume Game to carry on. Starting a new game replaces your existing save after confirmation.'
    }
];

export class HelpScene extends Scene {
    constructor() {
        super('HelpScene');
    }

    create() {
        fadeInScene(this);
        const state: GameState = this.registry.get('gameState');
        const sound = SoundManager.getInstance(this, state);
        sound.playBackgroundMusic();
        const colors = new ColorScheme();

        let leaving = false;
        const panel = new MenuPanel(this, 'Help', () => {
            if (leaving) return;
            leaving = true;
            sound.playClickBackSound();
            openScene('MainMenuScene', this);
        });

        const inset = 12;
        const textWidth = panel.contentWidth - inset * 2;
        let y = 8;
        for (const section of SECTIONS) {
            panel.text(panel.content, inset, y, section.title, {
                fontSize: '18px',
                fontStyle: 'bold',
                color: colors.get('themePrimaryLight')
            });
            const body = panel.text(panel.content, inset, y + 28, section.text, {
                lineSpacing: 4,
                wordWrap: { width: textWidth }
            });
            y = body.y + body.height + 24;
        }

        panel.setContentHeight(y - 12);
    }
}
