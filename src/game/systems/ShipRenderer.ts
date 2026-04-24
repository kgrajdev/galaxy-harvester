import {Ship} from "../models/Ship";
import {getShipScale} from "../utils/scale";
import ColorScheme from "../utils/color-theme";

export default class ShipRenderer {
    private visuals = new Map<string, any>();
    colors = new ColorScheme();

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
            .setDepth(7);

        this.visuals.set(ship.id, {
            ...(this.visuals.get(ship.id) || {}),
            travel: sprite
        });
    }

    updateTravel(ship: Ship, from: any, to: any) {
        const v = this.visuals.get(ship.id);
        if (!v?.travel) return;

        // position
        v.travel.x = Phaser.Math.Linear(from.x, to.x, ship.progress);
        v.travel.y = Phaser.Math.Linear(from.y, to.y, ship.progress);

        const angle = Phaser.Math.Angle.Between(
            v.travel.x,
            v.travel.y,
            to.x,
            to.y
        );

        // sprite originally faces DOWN → adjust by +90° (PI/2)
        v.travel.setRotation(angle - Math.PI / 2);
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