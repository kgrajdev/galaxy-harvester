import type CursorManager from "../systems/CursorManager";
import ColorScheme from "./color-theme";
import { UI_FONT } from "./typography";

export const MENU_BUTTON_HEIGHT = 44;
export const BACK_BUTTON_WIDTH = 58;

const colors = new ColorScheme();

export function createMenuFrame(scene: Phaser.Scene, x: number, y: number, width: number) {
    return scene.add.rectangle(x, y, width, MENU_BUTTON_HEIGHT, colors.getHex('themeDark'))
        .setStrokeStyle(1, colors.getHex('themeTertiary'));
}

export function createMenuButton(
    scene: Phaser.Scene, cursor: CursorManager, x: number, y: number, width: number,
    caption: string, color = 'themeLight'
) {
    const button = scene.add.container(x, y);
    const centerY = MENU_BUTTON_HEIGHT / 2;
    const hit = createMenuFrame(scene, width / 2, centerY, width).setInteractive();
    const label = scene.add.text(width / 2, centerY, caption, {
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: colors.get(color)
    }).setOrigin(0.5);

    button.add([hit, label]);
    cursor.bindInteractive(hit);
    hit.on('pointerover', () => hit.setStrokeStyle(1, colors.getHex('themePrimaryLight')));
    hit.on('pointerout', () => hit.setStrokeStyle(1, colors.getHex('themeTertiary')));

    return { button, hit, label };
}
