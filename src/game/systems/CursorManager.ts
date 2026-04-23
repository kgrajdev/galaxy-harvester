export type CursorType = 'default' | 'pointer' | 'disabled';

export default class CursorManager {
    private scene: Phaser.Scene;

    private cursors = {
        default: 'url(assets/ui/pointer_scifi_a.png) 0 0, auto',
        pointer: 'url(assets/ui/pointer_scifi_b.png) 0 0, pointer',
        disabled: 'url(assets/ui/disabled.png) 0 0, not-allowed',
    };

    private current: CursorType = 'default';

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.apply('default');
    }

    apply(type: CursorType) {
        if (this.current === type) return;

        this.current = type;
        this.scene.input.setDefaultCursor(this.cursors[type]);
    }

    reset() {
        this.apply('default');
    }

    // 👇 Attach to any interactive object
    bindInteractive(
        gameObject: Phaser.GameObjects.GameObject,
        options?: {
            disabled?: () => boolean;
        }
    ) {
        gameObject.on('pointerover', () => {
            if (options?.disabled?.()) {
                this.apply('disabled');
            } else {
                this.apply('pointer');
            }
        });

        gameObject.on('pointerout', () => {
            this.reset();
        });
    }
}