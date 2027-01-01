import Phaser from 'phaser';
import CursorManager from "./CursorManager";

const MIN_DELAY = 25_000;
const MAX_DELAY = 55_000;
const GOLD_TINT = Phaser.Display.Color.GetColor(255, 190, 0);

export default class GoldenMeteor {
    private timer?: Phaser.Time.TimerEvent;
    private meteor?: Phaser.GameObjects.Image;

    constructor(
        private playfield: Phaser.Scene,
        private overlay: Phaser.Scene,
        private cursor: CursorManager,
        private award: (amount: number) => void
    ) {}

    start() {
        if (this.timer || this.meteor) return;

        this.timer = this.playfield.time.delayedCall(Phaser.Math.Between(MIN_DELAY, MAX_DELAY), () => {
            this.timer = undefined;
            this.spawn();
        });
    }

    destroy() {
        this.timer?.remove();
        this.timer = undefined;
        if (this.meteor) {
            this.playfield.tweens.killTweensOf(this.meteor);
            this.removeMeteor();
        }
    }

    private spawn() {
        const { width, height } = this.playfield.scale;
        const size = Phaser.Math.Clamp(Math.min(width, height) * 0.085, 48, 88)
            * Phaser.Math.FloatBetween(0.92, 1.08);
        const centerX = width * Phaser.Math.FloatBetween(0.28, 0.72);
        const centerY = height * Phaser.Math.FloatBetween(0.28, 0.72);
        const angle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);

        const outsidePoint = (xDirection: number, yDirection: number) => {
            const edgeX = xDirection > 0 ? width + size : -size;
            const edgeY = yDirection > 0 ? height + size : -size;
            const xDistance = xDirection === 0 ? Infinity : (edgeX - centerX) / xDirection;
            const yDistance = yDirection === 0 ? Infinity : (edgeY - centerY) / yDirection;
            const distance = Math.min(xDistance, yDistance);
            return { x: centerX + xDirection * distance, y: centerY + yDirection * distance };
        };

        const entry = outsidePoint(-dx, -dy);
        const exit = outsidePoint(dx, dy);
        const meteor = this.overlay.add.image(entry.x, entry.y, 'meteorGrey_big4')
            .setOrigin(0.5)
            .setDepth(10_000)
            .setTint(GOLD_TINT)
            .setInteractive();
        meteor.setScale(size / Math.max(meteor.width, meteor.height));
        this.meteor = meteor;
        this.cursor.bindInteractive(meteor);

        meteor.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            if (this.meteor !== meteor || (!pointer.wasTouch && !pointer.leftButtonDown())) return;

            this.playfield.tweens.killTweensOf(meteor);
            this.removeMeteor();
            // Use multiples of $50 so rewards are easy to read at a glance.
            this.award(Phaser.Math.Between(7, 50) * 50);
            this.start();
        });

        this.playfield.tweens.add({
            targets: meteor,
            x: exit.x,
            y: exit.y,
            duration: Phaser.Math.Between(4800, 6200),
            ease: 'Linear',
            onComplete: () => {
                if (this.meteor !== meteor) return;
                this.removeMeteor();
                this.start();
            }
        });
    }

    private removeMeteor() {
        const meteor = this.meteor;
        this.meteor = undefined;
        meteor?.destroy();
        this.cursor.reset();
    }
}
