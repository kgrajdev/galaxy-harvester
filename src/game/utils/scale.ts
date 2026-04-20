export function getScale(scene: Phaser.Scene) {

    const BASE_WIDTH = 1200;
    const BASE_HEIGHT = 800;

    const gameWidth = scene.scale.width;
    const gameHeight = scene.scale.height;

    // Use BOTH dimensions (prevents weird stretching)
    const scaleX = gameWidth / BASE_WIDTH;
    const scaleY = gameHeight / BASE_HEIGHT;

    // Choose the smaller to preserve aspect ratio
    return Math.min(scaleX, scaleY);
}
