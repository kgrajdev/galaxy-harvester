import {
    PLANET_LAYERS,
    NAME_PREFIXES,
    NAME_SUFFIXES, RESOURCE_TYPES
} from '../utils/constants';

export function generatePlanetData() {
    const baseIndex = Phaser.Math.Between(0, PLANET_LAYERS.BASE_COUNT - 1);
    const noiseIndex = Phaser.Math.Between(0, PLANET_LAYERS.NOISE_COUNT - 1);
    const lightIndex = Phaser.Math.Between(0, PLANET_LAYERS.LIGHT_COUNT - 1);

    return {
        id: Phaser.Utils.String.UUID(),
        name: generatePlanetName(),
        x: 0,
        y: 0,
        scale: Phaser.Math.FloatBetween(0.10, 0.16),
        radius: 0,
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