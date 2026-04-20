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

export function getStationScale(scene: Phaser.Scene) {
    const isMobile = scene.scale.width < 600;
    const SCALE_MIN = isMobile ? 0.05 : 0.15;
    const SCALE_MAX = isMobile ? 0.15 : 0.25;
    return Phaser.Math.FloatBetween(SCALE_MIN, SCALE_MAX);

}