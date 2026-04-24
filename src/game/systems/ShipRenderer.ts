import {Ship} from "../models/Ship";
import {getShipScale} from "../utils/scale";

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
        v.barBgOutline?.destroy();

        v.docked = null;
        v.bar = null;
        v.barBg = null;
        v.barBgOutline = null;
    }

    createDocked(ship: Ship, x: number, y: number, cursorManager: any, onClick?: (ship: Ship) => void, onOver?: (ship: Ship) => void, onOut?: (ship: Ship) => void) {
        this.removeDocked(ship);

        const texture = `ship-${ship.typeId}`;

        const sprite = this.scene.add.image(x, y, texture)
            .setScale(getShipScale(this.scene, 'docked'))
            .setDepth(6)
            .setInteractive({ useHandCursor: false });
        cursorManager.bindInteractive(sprite);
        if (onClick) {
            sprite.on('pointerdown', () => onClick(ship));
        }if (onOver) {
            sprite.on('pointerover', () => onOver(ship));
        }if (onOut) {
            sprite.on('pointerout', () => onOut(ship));
        }

        const barBgOutline = this.scene.add.rectangle(x, y + 25, 28, 9, 0xffffff).setDepth(5);
        const barBg = this.scene.add.rectangle(x, y + 25, 24, 5, 0x000000).setDepth(6);
        const bar = this.scene.add.rectangle(x - 12, y + 25, 24, 5, 0x00ff00)
            .setOrigin(0, 0.5)
            .setScale(0, 1)
            .setDepth(7);

        this.visuals.set(ship.id, {
            ...(this.visuals.get(ship.id) || {}),
            docked: sprite,
            bar,
            barBg,
            barBgOutline
        });

        this.updateBar(ship);

        return sprite;
    }

    createTravelShip(ship: Ship, from: { x: number, y: number }) {
        this.destroyTravel(ship);

        const texture = `ship-${ship.typeId}`;

        const sprite = this.scene.add.image(from.x, from.y, texture)
            .setScale(getShipScale(this.scene, 'travel'))
            .setDepth(7)

        const trail = this.scene.add.image(from.x+100, from.y+100, 'engine-trail')
            .setScale(getShipScale(this.scene, 'travel') *2)
            .setDepth(6)
            .setAlpha(0.9);

        this.visuals.set(ship.id, {
            ...(this.visuals.get(ship.id) || {}),
            travel: sprite,
            trail
        });
    }

    updateTravel(ship: Ship, from: any, to: any) {
        const v = this.visuals.get(ship.id);
        if (!v?.travel) return;

        // =========================
        // SHIP POSITION
        // =========================
        const x = Phaser.Math.Linear(from.x, to.x, ship.progress);
        const y = Phaser.Math.Linear(from.y, to.y, ship.progress);

        v.travel.x = x;
        v.travel.y = y;

        // =========================
        // ROTATION
        // =========================
        const angle = Phaser.Math.Angle.Between(x, y, to.x, to.y);
        v.travel.setRotation(angle - Math.PI / 2);

        // =========================
        // ENGINE TRAIL (FOLLOW + OFFSET)
        // =========================
        if (v.trail) {

            const offsetDistance = 50;

            v.trail.x = x - Math.cos(angle) * offsetDistance;
            v.trail.y = y - Math.sin(angle) * offsetDistance;

            v.trail.setRotation(angle - Math.PI / 2);

            // subtle flicker for “engine burn”
            v.trail.setAlpha(0.5 + Math.random() * 0.3);

            // slight breathing scale
            const pulse = 1.1 + Math.random() * 0.1;
            v.trail.setScale(pulse);

        }
    }

    destroyTravel(ship: Ship) {
        const v = this.visuals.get(ship.id);
        if (!v) return;

        v.travel?.destroy();
        v.trail?.destroy();

        v.travel = null;
        v.trail = null;
    }

    updateBar(ship: Ship) {
        const v = this.visuals.get(ship.id);
        if (!v?.bar) return;

        // progress-based fill
        if (ship.state === 'charging') {
            const progress = Phaser.Math.Clamp(ship.progress, 0, 1);
            v.bar.setScale(progress, 1);
            v.bar.setFillStyle(0xffff00); // yellow
        } else {
            v.bar.setScale(ship.cargo / ship.capacity, 1);
            v.bar.setFillStyle(0x00ff00); // green
        }
    }

}