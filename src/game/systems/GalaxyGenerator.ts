import {generatePlanetData} from "./PlanetGenerator";
import Planet from "../models/Planet";
import {PLANET_COUNT, PLANET_SPACING_MIN_GAP} from "../utils/constants";

export function generateMap(gameWidth: number, gameHeight: number) {
    const planets: any[] = [];
    const MAX_ATTEMPTS = 100;

    for (let i = 0; i < PLANET_COUNT; i++) {
        let attempts = 0;
        let planet;

        do {
            planet = generatePlanetData(gameWidth, gameHeight);
            attempts++;
        } while (
            overlapsAny(planet, planets) &&
            attempts < MAX_ATTEMPTS
            );

        planets.push(planet);
    }

    return planets;
}

function overlapsAny(newPlanet: Planet, planets: Planet[]) {

    return planets.some((existing: { x: number; y: number; radius: any; }) => {
        const dx = newPlanet.x - existing.x;
        const dy = newPlanet.y - existing.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        return distance < (newPlanet.radius + existing.radius + PLANET_SPACING_MIN_GAP);
    });
}