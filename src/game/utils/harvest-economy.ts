import type GameState from "../models/GameState";
import type { Ship } from "../models/Ship";
import { RESOURCE_TYPES } from "./constants";

type Position = { x: number; y: number };

function distanceBetween(from: Position, to: Position) {
    return Math.hypot(to.x - from.x, to.y - from.y);
}

export function getTravelTime(from: Position, to: Position, speed: number) {
    return distanceBetween(from, to) / speed;
}

export function getHarvestTime(ship: Ship) {
    return ship.capacity / ship.harvestRate;
}

export function getResourceValue(id?: string | null) {
    return RESOURCE_TYPES.find(resource => resource.id === id)?.value ?? 1;
}

export function getAutopilotCashPerMinute(state: GameState) {
    const { station, planets, ships } = state;
    if (!station || !planets.length) return 0;

    const automatedShips = ships.filter(ship => ship.autoPilot);
    if (!automatedShips.length) return 0;

    let totalDistance = 0;
    let totalUnitValue = 0;
    for (const planet of planets) {
        totalDistance += distanceBetween(station, planet);
        const resources = planet.resources;
        if (resources.length) {
            totalUnitValue += resources.reduce((sum, resource) => sum + getResourceValue(resource.id), 0) / resources.length;
        }
    }

    // Autopilot picks planets uniformly, then picks a resource uniformly on that planet.
    // Long-run cash per minute is the mean payout divided by the mean cycle time.
    const averageDistance = totalDistance / planets.length;
    const averageUnitValue = totalUnitValue / planets.length;
    return automatedShips.reduce((total, ship) => {
        if (ship.speed <= 0 || ship.harvestRate <= 0 || ship.capacity <= 0 || ship.rechargeTime < 0) return total;

        const cycleSeconds = 2 * averageDistance / ship.speed + getHarvestTime(ship) + ship.rechargeTime;
        const rate = ship.capacity * averageUnitValue * 60 / cycleSeconds;
        return Number.isFinite(rate) ? total + rate : total;
    }, 0);
}
