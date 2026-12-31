import { UI_FONT } from "../utils/typography";
export default class NotificationManager {
    private scene: Phaser.Scene;
    private queue: any[] = [];
    private active = false;
    private container: Phaser.GameObjects.Container;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        this.container = scene.add.container(0, 0).setDepth(9999);

        // global event hook
        scene.game.events.on('notify', this.enqueue, this);
    }

    enqueue(data: any) {
        this.queue.push(data);
        if (!this.active) this.showNext();
    }

    showNext() {
        if (this.queue.length === 0) {
            this.active = false;
            return;
        }

        this.active = true;

        const data = this.queue.shift();

        const { width, height } = this.scene.scale;

        const bg = this.scene.add.rectangle(0, 0, 260, 80, 0x111111, 0.9)
            .setStrokeStyle(2, 0xffffff);

        const title = this.scene.add.text(0, -15, data.title, {
            fontFamily: UI_FONT,
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffd700'
        }).setOrigin(0.5);

        const message = this.scene.add.text(0, 10, data.message, {
            fontFamily: UI_FONT,
            fontSize: '14px',
            color: '#ffffff',
            wordWrap: { width: 220 }
        }).setOrigin(0.5);

        const item = this.scene.add.container(width / 2, height + 100, [bg, title, message]);

        this.container.add(item);

        // slide in
        this.scene.tweens.add({
            targets: item,
            y: height - 80,
            duration: 250,
            ease: 'Cubic.easeOut'
        });

        // auto out
        this.scene.time.delayedCall(2500, () => {
            this.scene.tweens.add({
                targets: item,
                y: height + 100,
                alpha: 0,
                duration: 250,
                onComplete: () => {
                    item.destroy();
                    this.showNext();
                }
            });
        });
    }

    destroy() {
        this.scene.game.events.off('notify', this.enqueue, this);
        this.container.destroy();
    }
}