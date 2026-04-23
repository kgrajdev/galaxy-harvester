import {
    PLANET_LAYERS,
    NAME_PREFIXES,
    NAME_SUFFIXES, RESOURCE_TYPES
} from '../utils/constants';

export function generatePlanetData(gameWidth: number, gameHeight: number) {
    const BASE_SIZE = 1024;
    const isMobile = gameWidth < 600;

    const SCALE_MIN = isMobile ? 0.03 : 0.10;
    const SCALE_MAX = isMobile ? 0.10 : 0.16;

    const scale = Phaser.Math.FloatBetween(SCALE_MIN, SCALE_MAX);
    const radius = (BASE_SIZE * scale) / 2;

    const EDGE_PADDING = isMobile ? 25 : 50;
    const LABEL_SPACE = isMobile ? 10 : 20;

    const minX = radius + EDGE_PADDING;
    const maxX = gameWidth - radius - EDGE_PADDING;

    const minY = radius + EDGE_PADDING;
    const maxY = gameHeight - radius - EDGE_PADDING - LABEL_SPACE;


    // --- POSITION (FloatBetween for better distribution) ---
    const x = Phaser.Math.FloatBetween(minX, maxX);
    const y = Phaser.Math.FloatBetween(minY, maxY);

    const baseIndex = Phaser.Math.Between(0, PLANET_LAYERS.BASE_COUNT - 1);
    const noiseIndex = Phaser.Math.Between(0, PLANET_LAYERS.NOISE_COUNT - 1);
    const lightIndex = Phaser.Math.Between(0, PLANET_LAYERS.LIGHT_COUNT - 1);

    console.log(lightIndex, noiseIndex, baseIndex);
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
        resources: generatePlanetResources(),
        owned: false,
    };
}

export function generatePlanetName() {
    const prefix = Phaser.Utils.Array.GetRandom(NAME_PREFIXES);
    const suffix = Phaser.Utils.Array.GetRandom(NAME_SUFFIXES);
    return `${prefix}${suffix}`;
}

export function generatePlanetResources() {
    const count = Phaser.Math.Between(1, RESOURCE_TYPES.length);

    // copy -> don't mutate original
    const pool = [...RESOURCE_TYPES];
    const result = [];

    for (let i = 0; i < count; i++) {
        const index = Phaser.Math.Between(0, pool.length - 1);
        result.push(pool[index]);
        pool.splice(index, 1); // ensures no duplicates
    }

    return result;
}