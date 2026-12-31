import { Scene } from "phaser";
import GameState from "../models/GameState";
import MenuPanel from "../systems/MenuPanel";
import ColorScheme from "../utils/color-theme";
import { ACHIEVEMENTS } from "../utils/achievements";
import { openScene } from "../utils/helpers";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import { PLAY_SESSION_KEY, formatPlayDuration, getCurrentPlayStreak, getSessionPlayedMs } from "../utils/play-time";

export class AchievementsScene extends Scene {
    constructor() {
        super('AchievementsScene');
    }

    create() {
        fadeInScene(this);
        const state: GameState = this.registry.get('gameState');
        const sound = SoundManager.getInstance(this, state);
        sound.playBackgroundMusic();
        const colors = new ColorScheme();

        const unlocked = new Set(state.achievements);
        const count = ACHIEVEMENTS.filter(achievement => unlocked.has(achievement.id)).length;
        let leaving = false;
        const panel = new MenuPanel(this, 'Achievements', () => {
            if (leaving) return;
            leaving = true;
            sound.playClickBackSound();
            openScene('MainMenuScene', this);
        }, `${count} / ${ACHIEVEMENTS.length}`);

        const streak = getCurrentPlayStreak(state);
        const stats = [
            { label: 'This session', value: formatPlayDuration(getSessionPlayedMs(state, this.registry.get(PLAY_SESSION_KEY))) },
            { label: 'Total played', value: formatPlayDuration(state.totalPlayedMs) },
            { label: 'Day streak', value: `${streak} ${streak === 1 ? 'day' : 'days'}` }
        ];
        const summaryHeight = 64;
        const summary = panel.card(panel.content, 0, 0, panel.contentWidth, summaryHeight);
        const statWidth = panel.contentWidth / stats.length;
        for (const [index, stat] of stats.entries()) {
            const x = statWidth * (index + 0.5);
            panel.text(summary, x, 11, stat.label, {
                fontSize: '14px', color: colors.get('themeTertiaryLight')
            }).setOrigin(0.5, 0);
            panel.text(summary, x, 32, stat.value, {
                fontSize: '17px', fontStyle: 'bold'
            }).setOrigin(0.5, 0);
        }

        const columns = panel.contentWidth >= 620 ? 2 : 1;
        const gap = 10;
        const width = Math.floor((panel.contentWidth - (columns - 1) * gap) / columns);
        const cardHeight = 82;
        const listTop = summaryHeight + gap;
        for (const [index, achievement] of ACHIEVEMENTS.entries()) {
            const x = (index % columns) * (width + gap);
            const y = listTop + Math.floor(index / columns) * (cardHeight + gap);
            const card = panel.card(panel.content, x, y, width, cardHeight);
            const earned = unlocked.has(achievement.id);
            panel.text(card, 12, 12, achievement.title, { fontStyle: 'bold' });
            panel.text(card, width - 12, 13, earned ? 'Unlocked' : 'Locked', {
                fontSize: '14px',
                color: colors.get(earned ? 'themeSuccessLight' : 'themeTertiaryLight')
            }).setOrigin(1, 0);
            panel.text(card, 12, 39, achievement.description, {
                fontSize: '15px',
                color: colors.get('themeTertiaryLight'),
                wordWrap: { width: width - 24 }
            });
        }

        const rows = Math.ceil(ACHIEVEMENTS.length / columns);
        panel.setContentHeight(listTop + rows * (cardHeight + gap) - gap + 1);
    }
}
