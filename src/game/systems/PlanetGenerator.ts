import {
    PLANET_LAYERS,
    NAME_PREFIXES,
    NAME_SUFFIXES,
    NAME_NUMERALS,
    PLANET_SPACING_EDGE_PADDING
} from '../utils/constants';

export function generatePlanetData(gameWidth: number, gameHeight: number) {
    const BASE_SIZE = 1024;
    const LABEL_SPACE = 10;    // space for planet name

    const scale = Phaser.Math.FloatBetween(0.1, 0.2);
    const radius = (BASE_SIZE * scale) / 2;

    // --- SAFE BOUNDS ---
    const minX = radius + PLANET_SPACING_EDGE_PADDING;
    const maxX = gameWidth - radius - PLANET_SPACING_EDGE_PADDING;

    const minY = radius + PLANET_SPACING_EDGE_PADDING;
    const maxY = gameHeight - radius - PLANET_SPACING_EDGE_PADDING - LABEL_SPACE;

    // --- POSITION (use FloatBetween for better distribution) ---
    const x = Phaser.Math.FloatBetween(minX, maxX);
    const y = Phaser.Math.FloatBetween(minY, maxY);

    const baseIndex = Phaser.Math.Between(0, PLANET_LAYERS.BASE_COUNT - 1);
    const noiseIndex = Phaser.Math.Between(0, PLANET_LAYERS.NOISE_COUNT - 1);
    const lightIndex = Phaser.Math.Between(0, PLANET_LAYERS.LIGHT_COUNT - 1);

    return {
        id: Phaser.Utils.String.UUID(),
        name: generatePlanetName(),
        x,
        y,
        scale,
        radius,
        baseIndex,
        noiseIndex,
        lightIndex,
        resources: null,
        owned: false,
    };
}

export function generatePlanetName() {
    const prefix = Phaser.Utils.Array.GetRandom(NAME_PREFIXES);
    const suffix = Phaser.Utils.Array.GetRandom(NAME_SUFFIXES);
    const numeral = Phaser.Utils.Array.GetRandom(NAME_NUMERALS);

    return `${prefix}${suffix} ${numeral}`;
}