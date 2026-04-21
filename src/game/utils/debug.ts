import {PLANET_SPACING_EDGE_PADDING} from "./constants";

export function showDebugSafeZone (scene: Phaser.Scene, gameWidth: number, gameHeight: number) {
    scene.add.rectangle(
        gameWidth / 2,
        gameHeight / 2,
        gameWidth - PLANET_SPACING_EDGE_PADDING * 2,
        gameHeight - PLANET_SPACING_EDGE_PADDING * 2
    )
        .setStrokeStyle(2, 0x00ff00)
        .setFillStyle(0x00ff00, 0.05)
        .setDepth(9998);
}