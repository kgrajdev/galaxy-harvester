import {fadeOutScene} from "./scene-switcher";
import Phaser from "phaser";

export function createStarfield(scene: Phaser.Scene, width: number, height: number) {
    const STAR_COUNT = 120;

    for (let i = 0; i < STAR_COUNT; i++) {
        const x = Phaser.Math.Between(0, width);
        const y = Phaser.Math.Between(0, height);

        const size = Phaser.Math.FloatBetween(1, 2.5);
        const alpha = Phaser.Math.FloatBetween(0.3, 1);

        const star = scene.add.circle(x, y, size, 0xffffff)
            .setAlpha(alpha)
            .setDepth(0);

        // ✨ twinkle animation
        scene.tweens.add({
            targets: star,
            alpha: Phaser.Math.FloatBetween(0.2, 1),
            duration: Phaser.Math.Between(1000, 3000),
            yoyo: true,
            repeat: -1,
            delay: Phaser.Math.Between(0, 2000),
        });
    }
}

export function createBackground(scene: Phaser.Scene, gameWidth: number, gameHeight: number) {
    scene.add.tileSprite(0, 0, gameWidth, gameHeight, 'bg-piece')
        .setOrigin(0, 0);
}

export function openScene(sceneName: string, scene: Phaser.Scene) {
    fadeOutScene(sceneName, scene);
}

export const CURSORS = {
    default: 'url(assets/ui/pointer_scifi_a.png) 0 0, auto',
    disabled: 'url(assets/ui/disabled.png) 0 0, not-allowed',
};