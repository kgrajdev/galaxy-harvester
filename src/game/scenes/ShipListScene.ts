import { UI_FONT } from "../utils/typography";
import Phaser from 'phaser';
import GameState from "../models/GameState";
import CursorManager from "../systems/CursorManager";
import SaveSystem from "../systems/SaveSystem";
import ColorScheme from "../utils/color-theme";
import formatMoneyNumber from "../utils/format-money-number";
import { BACK_BUTTON_WIDTH, MENU_BUTTON_HEIGHT, createMenuButton } from "../utils/menu-button";
import { openScene } from "../utils/helpers";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";

const GAP = 10;
const DRAG_THRESHOLD = 8;

type Gesture = {
    pointerId: number;
    startX: number;
    startY: number;
    scroll: number;
    canScroll: boolean;
    dragged: boolean;
    action?: Phaser.GameObjects.GameObject;
};

export default abstract class ShipListScene extends Phaser.Scene {
    protected abstract readonly title: string;
    protected abstract readonly backScene: string;
    protected abstract readonly cardHeight: number;
    protected abstract get itemCount(): number;
    protected abstract createCard(width: number, index: number): Phaser.GameObjects.Container;

    protected state!: GameState;
    protected soundManager!: SoundManager;
    protected colors = new ColorScheme();
    private readonly saveSystem = new SaveSystem();
    private readonly actions = new Map<Phaser.GameObjects.GameObject, () => void>();
    private cursorManager!: CursorManager;
    private content!: Phaser.GameObjects.Container;
    private viewport!: Phaser.Geom.Rectangle;
    private balance!: Phaser.GameObjects.Text;
    private status!: Phaser.GameObjects.Text;
    private track!: Phaser.GameObjects.Rectangle;
    private thumb!: Phaser.GameObjects.Rectangle;
    private gesture?: Gesture;
    private scroll = 0;
    private maxScroll = 0;
    private navigating = false;

    create() {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.state = this.registry.get('gameState');
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');
        this.navigating = false;
        this.scroll = 0;

        const width = Math.min(1000, gameWidth - 24);
        const left = (gameWidth - width) / 2;
        const right = left + width;
        const listTop = 98;

        this.viewport = new Phaser.Geom.Rectangle(left, listTop, width, Math.max(1, gameHeight - listTop - 12));
        this.content = this.add.container(left, listTop);

        // Mask the root container so the cards stay inside the viewport.
        const maskShape = this.add.graphics().fillStyle(0xffffff)
            .fillRect(left, listTop, width, this.viewport.height).setVisible(false);
        const mask = maskShape.createGeometryMask();
        this.content.setMask(mask);

        this.track = this.add.rectangle(right - 3, listTop, 3, this.viewport.height,
            this.colors.getHex('themeTertiaryDark')).setOrigin(0);
        this.thumb = this.add.rectangle(right - 3, listTop, 3, 1,
            this.colors.getHex('themeTertiaryLight')).setOrigin(0);

        this.navigationButton(left, 27, 'Back', this.backScene, BACK_BUTTON_WIDTH);
        this.balance = this.text(right, 27, '', 17).setOrigin(1, 0.5);
        this.status = this.text(left, 70, this.title, gameWidth < 380 ? 16 : 18).setFontStyle('bold').setOrigin(0, 0.5);
        this.createHeaderAction(right, 70);

        this.refreshList();
        this.input.on('pointerdown', this.onPointerDown, this);
        this.input.on('pointermove', this.onPointerMove, this);
        this.input.on('pointerup', this.onPointerUp, this);
        this.input.on('pointerupoutside', this.onPointerUpOutside, this);
        this.input.on('wheel', this.onWheel, this);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.input.off('pointerdown', this.onPointerDown, this);
            this.input.off('pointermove', this.onPointerMove, this);
            this.input.off('pointerup', this.onPointerUp, this);
            this.input.off('pointerupoutside', this.onPointerUpOutside, this);
            this.input.off('wheel', this.onWheel, this);
            this.actions.clear();
            this.gesture = undefined;
            mask.destroy();
        });
    }

    protected createHeaderAction(_right: number, _y: number) {}

    protected get heading() {
        return this.title;
    }

    protected text(x: number, y: number, value: string, size: number, color = 'themeLight') {
        return this.add.text(x, y, value, {
            fontFamily: UI_FONT,
            fontSize: `${size}px`,
            color: this.colors.get(color)
        });
    }

    protected navigationButton(x: number, y: number, label: string, target: string, width: number, rightAligned = false) {
        const { hit } = createMenuButton(this, this.cursorManager,
            rightAligned ? x - width : x, y - MENU_BUTTON_HEIGHT / 2, width, label);
        this.actions.set(hit, () => {
            this.navigating = true;
            if (rightAligned) this.soundManager.playClickSound();
            else this.soundManager.playClickBackSound();
            openScene(target, this);
        });
    }

    protected bindAction(
        button: Phaser.GameObjects.Text,
        activate: () => void,
        { unavailable = false }: { unavailable?: boolean } = {}
    ) {
        const color = button.style.color;
        button.setInteractive({ useHandCursor: false });
        if (button.input) {
            // Geometry masks clip rendering. Clip hit testing to the same bounds.
            const contains = button.input.hitAreaCallback;
            button.input.hitAreaCallback = (area, x, y, object) => {
                if (!contains(area, x, y, object)) return false;
                const point = button.getWorldTransformMatrix()
                    .transformPoint(x - button.displayOriginX, y - button.displayOriginY);
                return this.viewport.contains(point.x, point.y);
            };
        }

        this.actions.set(button, activate);
        this.cursorManager.bindInteractive(button, { disabled: () => unavailable });
        button.on('pointerover', () => button.setColor(
            this.colors.get(unavailable ? 'themeErrorLight' : 'themeSecondaryLight')
        ));
        button.on('pointerout', () => button.setColor(color));
    }

    protected persist() {
        this.saveSystem.save(this.state);
        this.refreshList();
    }

    private refreshList() {
        this.balance.setText(`$${formatMoneyNumber.format(this.state.money)}`);
        this.status.setText(this.heading);
        // Remove registrations for the old card buttons while keeping header actions.
        for (const button of this.actions.keys()) {
            if (button.parentContainer?.parentContainer === this.content) this.actions.delete(button);
        }
        this.content.removeAll(true);
        this.cursorManager.reset();

        const availableWidth = this.viewport.width - GAP;
        const columns = availableWidth >= 620 ? 2 : 1;
        const cardWidth = Math.floor((availableWidth - (columns - 1) * GAP) / columns);
        for (let index = 0; index < this.itemCount; index++) {
            const card = this.createCard(cardWidth, index);
            card.setPosition(
                index % columns * (cardWidth + GAP),
                Math.floor(index / columns) * (this.cardHeight + GAP)
            );
            this.content.add(card);
        }

        const rows = Math.ceil(this.itemCount / columns);
        const contentHeight = rows ? rows * (this.cardHeight + GAP) - GAP : 0;
        this.maxScroll = Math.max(0, contentHeight - this.viewport.height);
        this.track.setVisible(this.maxScroll > 0);
        this.thumb.setVisible(this.maxScroll > 0);
        this.thumb.displayHeight = this.maxScroll > 0
            ? Math.min(this.viewport.height, Math.max(16, this.viewport.height ** 2 / contentHeight))
            : 1;
        this.setScroll(this.scroll);
    }

    private setScroll(value: number) {
        this.scroll = Phaser.Math.Clamp(value, 0, this.maxScroll);
        this.content.y = this.viewport.y - this.scroll;
        const progress = this.maxScroll > 0 ? this.scroll / this.maxScroll : 0;
        this.thumb.y = this.viewport.y + progress * (this.viewport.height - this.thumb.displayHeight);
    }

    private onPointerDown(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
        if (this.gesture || this.navigating || (!pointer.wasTouch && !pointer.leftButtonDown())) return;
        this.gesture = {
            pointerId: pointer.id,
            startX: pointer.x,
            startY: pointer.y,
            scroll: this.scroll,
            canScroll: this.viewport.contains(pointer.x, pointer.y),
            dragged: false,
            action: over.find(object => this.actions.has(object))
        };
    }

    private onPointerMove(pointer: Phaser.Input.Pointer) {
        const gesture = this.gesture;
        if (!gesture || gesture.pointerId !== pointer.id || !pointer.isDown) return;

        const deltaY = pointer.y - gesture.startY;
        gesture.dragged ||= Math.hypot(pointer.x - gesture.startX, deltaY) >= DRAG_THRESHOLD;
        if (gesture.dragged && gesture.canScroll) this.setScroll(gesture.scroll - deltaY);
    }

    private onPointerUp(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
        const gesture = this.gesture;
        if (!gesture || gesture.pointerId !== pointer.id) return;
        this.gesture = undefined;
        const distance = Math.hypot(pointer.x - gesture.startX, pointer.y - gesture.startY);
        if (pointer.wasCanceled || gesture.dragged || distance >= DRAG_THRESHOLD || this.navigating) return;
        if (gesture.action && over.includes(gesture.action)) this.actions.get(gesture.action)?.();
    }

    private onPointerUpOutside(pointer: Phaser.Input.Pointer) {
        if (this.gesture?.pointerId === pointer.id) this.gesture = undefined;
    }

    private onWheel(pointer: Phaser.Input.Pointer, _over: Phaser.GameObjects.GameObject[], _dx: number, dy: number) {
        if (this.viewport.contains(pointer.x, pointer.y)) this.setScroll(this.scroll + dy);
    }
}
