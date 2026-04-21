import { Ship } from "../models/Ship";

export default class ShipRenderer {
    private visuals = new Map<string, any>();

    constructor(private scene: Phaser.Scene) {}

    getVisual(id: string) {
        return this.visuals.get(id);
    }

    removeDocked(ship: Ship) {
        const v = this.visuals.get(ship.id);
        if (!v) return;

        v.docked?.destroy();
        v.bar?.destroy();
        v.barBg?.destroy();

        v.docked = null;
        v.bar = null;
        v.barBg = null;
    }

    createDocked(ship: Ship, x: number, y: number) {
        const texture = `ship-${ship.typeId}`;

        const sprite = this.scene.add.image(x, y, texture)
            .setScale(0.4)
            .setDepth(6)
            .setInteractive({ useHandCursor: true });

        const barBg = this.scene.add.rectangle(x, y + 14, 24, 4, 0x000000).setDepth(6);
        const bar = this.scene.add.rectangle(x - 12, y + 14, 24, 4, 0x00ff00)
            .setOrigin(0, 0.5)
            .setScale(0, 1)
            .setDepth(7);

        this.visuals.set(ship.id, {
            ...(this.visuals.get(ship.id) || {}),
            docked: sprite,
            bar,
            barBg
        });

        return sprite;
    }

    createTravelShip(ship: Ship, from: { x: number, y: number }) {
        const texture = `ship-${ship.typeId}`;

        const sprite = this.scene.add.image(from.x, from.y, texture)
            .setScale(0.5)
            .setDepth(7);

        this.visuals.set(ship.id, {
            ...(this.visuals.get(ship.id) || {}),
            travel: sprite
        });
    }

    updateTravel(ship: Ship, from: any, to: any) {
        const v = this.visuals.get(ship.id);
        if (!v?.travel) return;

        v.travel.x = Phaser.Math.Linear(from.x, to.x, ship.progress);
        v.travel.y = Phaser.Math.Linear(from.y, to.y, ship.progress);
    }

    destroyTravel(ship: Ship) {
        const v = this.visuals.get(ship.id);
        if (!v) return;

        v.travel?.destroy();
        v.travel = null;
    }

    updateBar(ship: Ship) {
        const v = this.visuals.get(ship.id);
        if (!v?.bar) return;

        v.bar.setScale(ship.cargo / ship.capacity, 1);
    }
}