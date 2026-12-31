import { Ship } from "../models/Ship";
import GameState from "../models/GameState";
import SaveSystem from "./SaveSystem";
import {AUTOPILOT_COST, RESOURCE_TYPES, SHIP_TYPES, UPGRADE_TIERS} from "../utils/constants";

export default class ShipManager {
    constructor(
        private game: Phaser.Game,
        private state: GameState,
        private getPlanetById: (id: string) => any,
        private getStation: () => any,
        private onStateChange: (ship: Ship) => void,
        private saveSystem = new SaveSystem()
    ) {}

    update(time: number) {
        this.state.ships.forEach(ship => {

            if (ship.state === 'charging') {
                const elapsed = (time - ship.actionStart) / 1000;

                if (elapsed >= ship.actionDuration) {
                    ship.state = 'idle';

                    if (ship.autoPilot) {
                        const planet = Phaser.Utils.Array.GetRandom(this.state.planets);
                        this.sendShip(ship, planet, time);
                    }

                    this.onStateChange(ship);
                } else {
                    ship.progress = Phaser.Math.Clamp(
                        elapsed / ship.actionDuration,
                        0,
                        1
                    );
                }
                return;
            }

            if (ship.state === 'idle' || ship.state === 'selected') return;

            const elapsed = (time - ship.actionStart) / 1000;

            if (elapsed >= ship.actionDuration) {
                this.advance(ship, time);
            } else {
                ship.progress = Phaser.Math.Clamp(
                    elapsed / ship.actionDuration,
                    0,
                    1
                );

                if (ship.state === 'harvesting') {
                    ship.cargo = Math.min(
                        ship.capacity,
                        ship.harvestRate * elapsed
                    );
                }
            }
        });
    }

    sendShip(ship: Ship, planet: any, time: number) {
        if (ship.state === 'traveling') return;

        const station = this.getStation();
        if (!station) return;


        const distance = Phaser.Math.Distance.Between(
            station.x, station.y,
            planet.x, planet.y
        );

        ship.state = 'traveling';
        ship.targetPlanetId = planet.id;

        ship.actionStart = time;
        ship.actionDuration = distance / ship.speed;
        ship.progress = 0;

        this.onStateChange(ship);
    }

    private advance(ship: Ship, time: number) {
        switch (ship.state) {
            case 'traveling':
                this.startHarvest(ship, time);
                break;

            case 'harvesting':
                this.startReturn(ship, time);
                break;

            case 'returning':
                this.completeRun(ship);
                break;

            case 'charging':
                this.startAutoPilot(ship, time);
                break;
        }

        this.onStateChange(ship);
    }

    private startHarvest(ship: Ship, time: number) {
        const planet = this.getPlanetById(ship.targetPlanetId!);
        if (!planet) return;

        ship.state = 'harvesting';

        const resource: any = Phaser.Utils.Array.GetRandom(planet.resources);
        ship.resourceId = resource.id;

        ship.actionStart = time;
        ship.actionDuration = ship.capacity / ship.harvestRate;
        ship.progress = 0;
        ship.cargo = 0;
    }

    private startReturn(ship: Ship, time: number) {
        const planet = this.getPlanetById(ship.targetPlanetId!);
        const station = this.getStation();
        if (!planet || !station) return;

        const distance = Phaser.Math.Distance.Between(
            planet.x, planet.y,
            station.x, station.y
        );

        ship.state = 'returning';

        ship.actionStart = time;
        ship.actionDuration = distance / ship.speed;
        ship.progress = 0;
    }

    private startAutoPilot(ship: Ship, time: number) {
        const planets = this.state.planets;
        if (planets.length === 0) {
            ship.state = 'idle';
            return;
        }

        const planet = Phaser.Utils.Array.GetRandom(planets);

        this.sendShip(ship, planet, time);
    }

    private completeRun(ship: Ship) {
        const resource = RESOURCE_TYPES.find(r => r.id === ship.resourceId);
        const valueMultiplier = resource?.value ?? 1;

        const earnings = ship.cargo * valueMultiplier;

        this.state.money += Number(earnings.toFixed(2));

        ship.targetPlanetId = null;
        ship.cargo = 0;
        ship.resourceId = null;

        if (ship.autoPilot) {
            ship.state = 'charging';
            ship.actionStart = this.game.loop.now;
            ship.actionDuration = ship.rechargeTime;
            ship.progress = 0;
        } else {
            ship.state = 'idle';
        }

        this.saveSystem.save(this.state);
        this.game.events.emit('moneyChanged', {earned: earnings, balance: this.state.money});
        this.game.events.emit('shipReturned');
    }

    spawnStarterShip() {
        if (!this.state.station) return;
        if (this.state.ships.length > 0) return;

        this.state.ships.push({
            id: Phaser.Utils.String.UUID(),
            typeId: 'scout',
            state: 'idle',
            targetPlanetId: null,
            speed: 220,
            capacity: 50,
            harvestRate: 10,
            speedLevel: 0,
            storageLevel: 0,
            harvestLevel: 0,
            progress: 0,
            cargo: 0,
            actionStart: 0,
            actionDuration: 0,
            autoPilot: false,
            autoPilotCost: AUTOPILOT_COST,
            rechargeTime: 2
        });

        this.saveSystem.save(this.state);
    }
    initializeShips(time: number) {
        this.state.ships.forEach(ship => {

            ShipManager.applyUpgrades(ship);

            // charging ships after reload
            if (ship.state === 'charging') {
                ship.actionStart = time;
                ship.progress = 0;
            }

            // restart autopilot loop
            if (ship.autoPilot && ship.state === 'idle') {
                ship.state = 'charging';
                ship.actionStart = time;
                ship.actionDuration = ship.rechargeTime;
                ship.progress = 0;

                this.onStateChange(ship);
            }
        });
    }

    static applyUpgrades(ship: Ship) {
        const base = SHIP_TYPES.find(t => t.id === ship.typeId);
        if (!base) return;

        ship.speed = base.speed * UPGRADE_TIERS.speed[ship.speedLevel];
        ship.capacity = base.storage * UPGRADE_TIERS.storage[ship.storageLevel];
        ship.harvestRate = base.harvestRate * UPGRADE_TIERS.harvest[ship.harvestLevel];
    }
}