import { generatePlanetData } from "./PlanetGenerator";
import Planet from "../models/Planet";
import type { Station } from "../models/GameState";
import { PLANET_COUNT, PLANET_SPACING_MIN_GAP } from "../utils/constants";
import { getPlayfieldBounds, getStationFootprint, overlapsFootprint, PlayfieldBounds } from "../utils/playfield-layout";

const PLANET_TEXTURE_RADIUS = 640;

export function generateMap(): Planet[] {
    return Array.from({ length: PLANET_COUNT }, generatePlanetData);
}

export function layoutPlanets(scene: Phaser.Scene, planets: Planet[], station: Station | null): Planet[] {
    const { width, height } = scene.scale;
    const field = getPlayfieldBounds(width, height);
    const gap = Math.max(8, Math.min(PLANET_SPACING_MIN_GAP, width * 0.035, height * 0.04));
    const maxRadius = Math.min(PLANET_TEXTURE_RADIUS * 0.16, width * 0.12, height * 0.115);
    const sizeFactor = maxRadius / (PLANET_TEXTURE_RADIUS * 0.16);
    const scaledPlanets = planets.map(planet => {
        const textureRadius = planet.scale * PLANET_TEXTURE_RADIUS;
        // Older saves used 1024px to compute the radius of a 1280px planet.
        const radius = Math.abs(planet.radius - textureRadius) < 0.000001
            ? Math.min(planet.radius, maxRadius)
            : textureRadius * sizeFactor;
        return placePlanet(planet, planet.x, planet.y, radius);
    });

    // Reserve space for the largest station texture until the player places a station.
    const footprint = getStationFootprint(scene, station?.texture ?? 'station-3');
    const stationX = station?.x ?? field.left - footprint.left;
    const stationY = station?.y ?? field.top - footprint.top;
    const reserved = {
        left: stationX + footprint.left,
        top: stationY + footprint.top,
        right: stationX + footprint.right,
        bottom: stationY + footprint.bottom
    };

    const placed: Planet[] = [];

    for (const planet of scaledPlanets) {
        const { radius } = planet;
        const minX = field.left + radius;
        const maxX = field.right - radius;
        const minY = field.top + radius;
        const maxY = field.bottom - radius;
        const fits = (x: number, y: number, spacing: number) =>
            x >= minX && x <= maxX && y >= minY && y <= maxY &&
            !overlapsFootprint(x, y, radius + Math.max(8, spacing), reserved) &&
            placed.every(other => Math.hypot(x - other.x, y - other.y) >= radius + other.radius + spacing);

        if (fits(planet.x, planet.y, gap / 2)) {
            placed.push(placePlanet(planet, planet.x, planet.y, radius));
            continue;
        }

        let found = false;
        for (let attempt = 0; attempt < 100; attempt++) {
            const x = Phaser.Math.FloatBetween(minX, maxX);
            const y = Phaser.Math.FloatBetween(minY, maxY);

            if (fits(x, y, gap)) {
                placed.push(placePlanet(planet, x, y, radius));
                found = true;
                break;
            }
        }

        if (!found) return placeInGrid(scaledPlanets, field, reserved, gap);
    }

    return placed.every((planet, index) => planet === planets[index]) ? planets : placed;
}

function placePlanet(planet: Planet, x: number, y: number, radius: number): Planet {
    if (planet.x === x && planet.y === y && planet.radius === radius) return planet;

    return { ...planet, x, y, radius, scale: radius / PLANET_TEXTURE_RADIUS };
}

function placeInGrid(planets: Planet[], field: PlayfieldBounds, reserved: PlayfieldBounds, gap: number) {
    // Fit a grid into the largest available strip around the station footprint.
    const strips = [
        { ...field, right: reserved.left - gap },
        { ...field, left: reserved.right + gap },
        { ...field, bottom: reserved.top - gap },
        { ...field, top: reserved.bottom + gap }
    ];
    let grid = { left: 0, top: 0, columns: 1, cellWidth: 0, cellHeight: 0, pitch: 0 };

    for (const strip of strips) {
        for (let columns = 1; columns <= planets.length; columns++) {
            const cellWidth = (strip.right - strip.left) / columns;
            const cellHeight = (strip.bottom - strip.top) / Math.ceil(planets.length / columns);
            const pitch = Math.min(cellWidth, cellHeight);
            if (pitch > grid.pitch) grid = { ...strip, columns, cellWidth, cellHeight, pitch };
        }
    }

    const cellGap = Math.min(gap, grid.pitch / 4);
    return planets.map((planet, index) => {
        const x = grid.left + (index % grid.columns + 0.5) * grid.cellWidth;
        const y = grid.top + (Math.floor(index / grid.columns) + 0.5) * grid.cellHeight;
        const radius = Math.min(planet.radius, (grid.pitch - cellGap) / 2);
        return placePlanet(planet, x, y, radius);
    });
}
