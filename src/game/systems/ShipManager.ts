import { Ship } from "../models/Ship";
import GameState from "../models/GameState";
import SaveSystem from "./SaveSystem";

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
            if (ship.state === 'idle' || ship.state === 'selected') return;

            const elapsed = (time - ship.actionStart) / 1000;

            if (elapsed >= ship.actionDuration) {
                this.advance(ship, time);
            } else {
                ship.progress = elapsed / ship.actionDuration;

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
        }

        this.onStateChange(ship);
    }

    private startHarvest(ship: Ship, time: number) {
        ship.state = 'harvesting';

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

    private completeRun(ship: Ship) {
        this.state.money += ship.cargo;

        ship.state = 'idle';
        ship.targetPlanetId = null;
        ship.cargo = 0;

        this.saveSystem.save(this.state);
        this.game.events.emit('moneyChanged', this.state.money);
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
            progress: 0,
            cargo: 0,
            actionStart: 0,
            actionDuration: 0
        });

        this.saveSystem.save(this.state);
    }
}