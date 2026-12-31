import { getScale } from "./scale";

export const UI_FONT_NAME = 'Atkinson Hyperlegible Next';
export const UI_FONT = `"${UI_FONT_NAME}", Arial, sans-serif`;

export function getTextSize(scene: Phaser.Scene, size: number, minimum = 14) {
    return `${Math.max(minimum, Math.round(size * getScale(scene)))}px`;
}
