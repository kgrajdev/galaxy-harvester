import Phaser from 'phaser';
import CursorManager from "./CursorManager";
import ColorScheme from "../utils/color-theme";
import { UI_FONT } from "../utils/typography";

const HEADER_HEIGHT = 58;
const INSET = 12;
const SCROLLBAR_SPACE = 9;
const DRAG_THRESHOLD = 8;

type Press = {
    id: number;
    x: number;
    y: number;
    offset: number;
    inContent: boolean;
    dragged: boolean;
    action?: Phaser.GameObjects.GameObject;
};

export default class MenuPanel {
    readonly content: Phaser.GameObjects.Container;
    readonly contentWidth: number;
    private readonly header: Phaser.GameObjects.Container;
    private readonly viewport: Phaser.Geom.Rectangle;
    private readonly thumb: Phaser.GameObjects.Rectangle;
    private readonly track: Phaser.GameObjects.Rectangle;
    private readonly colors = new ColorScheme();
    private readonly cursor: CursorManager;
    private readonly actions = new Map<Phaser.GameObjects.GameObject, () => void>();
    private press?: Press;
    private offset = 0;
    private maxOffset = 0;

    constructor(private scene: Phaser.Scene, title: string, onBack: () => void, status?: string) {
        const { width, height } = scene.scale;
        this.cursor = new CursorManager(scene);
        scene.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');

        const panelWidth = Math.min(820, width - INSET * 2);
        const left = Math.floor((width - panelWidth) / 2);
        this.viewport = new Phaser.Geom.Rectangle(left, HEADER_HEIGHT, panelWidth,
            Math.max(1, height - HEADER_HEIGHT - INSET));
        this.contentWidth = panelWidth - SCROLLBAR_SPACE;
        this.content = scene.add.container(left, HEADER_HEIGHT);

        const maskShape = scene.add.graphics().fillStyle(0xffffff)
            .fillRect(left, HEADER_HEIGHT, panelWidth, this.viewport.height).setVisible(false);
        const mask = maskShape.createGeometryMask();
        this.content.setMask(mask);

        const railX = left + panelWidth - 3;
        this.track = scene.add.rectangle(railX, HEADER_HEIGHT, 3, this.viewport.height,
            this.colors.getHex('themeTertiaryDark')).setOrigin(0).setVisible(false);
        this.thumb = scene.add.rectangle(railX, HEADER_HEIGHT, 3, 1,
            this.colors.getHex('themeTertiaryLight')).setOrigin(0).setVisible(false);

        this.header = scene.add.container(left, 0);
        this.button(this.header, 0, 5, 58, 'Back', onBack);
        this.text(this.header, panelWidth / 2, 27, title, {
            fontSize: '21px', fontStyle: 'bold'
        }).setOrigin(0.5);
        if (status) {
            this.text(this.header, panelWidth, 27, status, { color: this.colors.get('themeTertiaryLight') })
                .setOrigin(1, 0.5);
        }

        scene.input.on('pointerdown', this.onDown, this);
        scene.input.on('pointermove', this.onMove, this);
        scene.input.on('pointerup', this.onUp, this);
        scene.input.on('pointerupoutside', this.onUpOutside, this);
        scene.input.on('wheel', this.onWheel, this);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            scene.input.off('pointerdown', this.onDown, this);
            scene.input.off('pointermove', this.onMove, this);
            scene.input.off('pointerup', this.onUp, this);
            scene.input.off('pointerupoutside', this.onUpOutside, this);
            scene.input.off('wheel', this.onWheel, this);
            mask.destroy();
        });
    }

    text(parent: Phaser.GameObjects.Container, x: number, y: number, text: string, style: Phaser.Types.GameObjects.Text.TextStyle = {}) {
        const label = this.scene.add.text(x, y, text, {
            fontFamily: UI_FONT,
            fontSize: '16px',
            color: this.colors.get('themeLight'),
            ...style
        });
        parent.add(label);
        return label;
    }

    card(parent: Phaser.GameObjects.Container, x: number, y: number, width: number, height: number) {
        const card = this.scene.add.container(x, y);
        const background = this.scene.add.rectangle(0, 0, width, height, this.colors.getHex('themeDark'))
            .setOrigin(0).setStrokeStyle(1, this.colors.getHex('themeTertiaryDark'));
        card.add(background);
        parent.add(card);
        return card;
    }

    button(parent: Phaser.GameObjects.Container, x: number, y: number, width: number,
        caption: string, callback: () => void, color = 'themeLight') {
        const button = this.scene.add.container(x, y);
        const hit = this.scene.add.rectangle(width / 2, 22, width, 44, this.colors.getHex('themeDark'))
            .setStrokeStyle(1, this.colors.getHex('themeTertiary'))
            .setInteractive();
        button.add(hit);
        const label = this.text(button, width / 2, 22, caption, { color: this.colors.get(color), fontStyle: 'bold' })
            .setOrigin(0.5);
        parent.add(button);

        if (parent !== this.header && hit.input) {
            const contains = hit.input.hitAreaCallback;
            hit.input.hitAreaCallback = (area, localX, localY, object) => {
                if (!contains(area, localX, localY, object)) return false;
                const point = hit.getWorldTransformMatrix()
                    .transformPoint(localX - hit.displayOriginX, localY - hit.displayOriginY);
                return this.viewport.contains(point.x, point.y);
            };
        }

        this.actions.set(hit, callback);
        this.cursor.bindInteractive(hit);
        hit.on('pointerover', () => hit.setStrokeStyle(1, this.colors.getHex('themePrimaryLight')));
        hit.on('pointerout', () => hit.setStrokeStyle(1, this.colors.getHex('themeTertiary')));
        return { button, label };
    }

    setContentHeight(height: number) {
        this.maxOffset = Math.max(0, height - this.viewport.height);
        const canScroll = this.maxOffset > 0;
        this.track.setVisible(canScroll);
        this.thumb.setVisible(canScroll);
        if (canScroll) {
            this.thumb.displayHeight = Math.min(this.viewport.height, Math.max(16, this.viewport.height ** 2 / height));
        }
        this.scrollTo(this.offset);
    }

    private scrollTo(offset: number) {
        this.offset = Phaser.Math.Clamp(offset, 0, this.maxOffset);
        this.content.y = this.viewport.y - this.offset;
        const progress = this.maxOffset > 0 ? this.offset / this.maxOffset : 0;
        this.thumb.y = this.viewport.y + progress * (this.viewport.height - this.thumb.displayHeight);
    }

    private onDown(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
        if (this.press || (!pointer.wasTouch && !pointer.leftButtonDown())) return;
        this.press = {
            id: pointer.id, x: pointer.x, y: pointer.y, offset: this.offset,
            inContent: this.viewport.contains(pointer.x, pointer.y),
            dragged: false, action: over.find(object => this.actions.has(object))
        };
    }

    private onMove(pointer: Phaser.Input.Pointer) {
        const press = this.press;
        if (!press || press.id !== pointer.id || !pointer.isDown) return;

        const deltaY = pointer.y - press.y;
        press.dragged ||= Math.hypot(pointer.x - press.x, deltaY) >= DRAG_THRESHOLD;
        if (press.inContent && press.dragged) this.scrollTo(press.offset - deltaY);
    }

    private onUp(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
        const press = this.press;
        if (!press || press.id !== pointer.id) return;
        this.press = undefined;
        if (pointer.wasCanceled || press.dragged || Math.hypot(pointer.x - press.x, pointer.y - press.y) >= DRAG_THRESHOLD) return;
        if (press.action && over.includes(press.action)) this.actions.get(press.action)?.();
    }

    private onUpOutside(pointer: Phaser.Input.Pointer) {
        if (this.press?.id === pointer.id) this.press = undefined;
    }

    private onWheel(pointer: Phaser.Input.Pointer, _over: Phaser.GameObjects.GameObject[], _dx: number, dy: number) {
        if (this.viewport.contains(pointer.x, pointer.y)) this.scrollTo(this.offset + dy);
    }
}
