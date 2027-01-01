import GameState, { Station } from "../models/GameState";
import { getStationScale } from "../utils/scale";
import { getPlayfieldBounds, getStationFootprint, overlapsFootprint, PlayfieldBounds } from "../utils/playfield-layout";
import ColorScheme from "../utils/color-theme";
import { MENU_BUTTON_HEIGHT, createMenuButton, createMenuFrame } from "../utils/menu-button";
import { UI_FONT } from "../utils/typography";
import type CursorManager from "./CursorManager";

type TouchPlacementControls = {
    handle: Phaser.GameObjects.Rectangle;
    arrows: Phaser.GameObjects.Graphics;
    hint: Phaser.GameObjects.Text;
    place: Phaser.GameObjects.Container;
};

export default class StationPlacementSystem {
    private textures = ['station-1', 'station-2', 'station-3'];
    private ghostStation!: Phaser.GameObjects.Image;
    private placementArea!: Phaser.GameObjects.Rectangle;
    private selectedTexture!: string;
    private footprint!: PlayfieldBounds;
    private touchControls?: TouchPlacementControls;
    private colors = new ColorScheme();

    constructor(
        private scene: Phaser.Scene,
        private state: GameState,
        private save: () => void,
        private cursor: CursorManager
    ) {}

    enableStationPlacement(touchPlacement = false) {
        this.selectedTexture = Phaser.Utils.Array.GetRandom(this.textures);

        // ===== GHOST STATION =====
        this.ghostStation = this.scene.add.image(0, 0, this.selectedTexture)
            .setAlpha(0)
            .setDepth(9999)
            .setScale(getStationScale(this.scene));

        this.footprint = getStationFootprint(this.scene, this.selectedTexture);
        const { left, top, right, bottom } = this.footprint;

        this.placementArea = this.scene.add.rectangle(
            0,
            0,
            right - left,
            bottom - top,
            0x00ff00,
            0.15
        )
            .setDepth(9998)
            .setOrigin(0)
            .setAlpha(0);

        if (touchPlacement) {
            this.enableTouchPlacement();
        } else {
            this.scene.input.on('pointerdown', this.handleClick, this);
            this.scene.input.on('pointermove', this.handleMove, this);
        }
        this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.disable, this);
    }

    private disable() {
        this.scene.input.off('pointerdown', this.handleClick, this);
        this.scene.input.off('pointermove', this.handleMove, this);
        this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.disable, this);
        this.ghostStation.destroy();
        this.placementArea.destroy();

        if (this.touchControls) {
            const { handle, arrows, hint, place } = this.touchControls;
            handle.destroy();
            arrows.destroy();
            hint.destroy();
            place.destroy();
            this.touchControls = undefined;
            this.cursor.reset();
        }
    }

    private handleClick(pointer: Phaser.Input.Pointer) {
        this.placeStation(pointer.worldX, pointer.worldY);
    }

    private placeStation(x: number, y: number) {
        if (this.state.station || !this.isValidStationPosition(x, y)) return;

        this.state.station = {
            id: Phaser.Utils.String.UUID(),
            x,
            y,
            texture: this.selectedTexture
        };

        this.spawnStation(this.state.station);
        this.save();

        this.disable();

        this.scene.events.emit('stationPlaced');
    }

    private enableTouchPlacement() {
        const { width, height } = this.scene.scale;
        const handleSize = MENU_BUTTON_HEIGHT;
        const handle = createMenuFrame(this.scene, 0, 0, handleSize).setDepth(10001).setInteractive();
        const arrows = this.scene.add.graphics().setDepth(10002);
        arrows.lineStyle(2, this.colors.getHex('themeLight'));
        for (let direction = 0; direction < 4; direction++) {
            const angle = direction * Math.PI / 2;
            const dx = Math.round(Math.cos(angle));
            const dy = Math.round(Math.sin(angle));
            arrows.lineBetween(0, 0, dx * 11, dy * 11);
            arrows.lineBetween(dx * 11, dy * 11, dx * 6 - dy * 4, dy * 6 + dx * 4);
            arrows.lineBetween(dx * 11, dy * 11, dx * 6 + dy * 4, dy * 6 - dx * 4);
        }

        const placeY = height - handleSize - 12;
        const hint = this.scene.add.text(width / 2, placeY - 6, '', {
            fontFamily: UI_FONT,
            fontSize: '14px',
            color: this.colors.get('themeLight'),
            backgroundColor: this.colors.get('themeDark'),
            padding: { x: 6, y: 3 }
        }).setOrigin(0.5, 1).setDepth(10000);
        const placeWidth = 142;
        const { button: place, hit } = createMenuButton(this.scene, this.cursor,
            (width - placeWidth) / 2, placeY, placeWidth, 'Place Station');
        place.setDepth(10003);
        this.touchControls = { handle, arrows, hint, place };

        this.scene.input.setDraggable(handle);
        let dragPointer: number | undefined;
        let offsetX = 0;
        let offsetY = 0;
        handle.on('dragstart', (pointer: Phaser.Input.Pointer) => {
            if (dragPointer !== undefined) return;
            dragPointer = pointer.id;
            offsetX = this.ghostStation.x - handle.x;
            offsetY = this.ghostStation.y - handle.y;
        });
        handle.on('drag', (pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
            if (dragPointer !== pointer.id) return;
            const sprite = this.ghostStation;
            const x = Phaser.Math.Clamp(dragX + offsetX, sprite.displayWidth / 2, width - sprite.displayWidth / 2);
            const y = Phaser.Math.Clamp(dragY + offsetY, sprite.displayHeight / 2, height - sprite.displayHeight / 2);
            this.updatePreview(x, y);
        });
        handle.on('dragend', (pointer: Phaser.Input.Pointer) => {
            if (dragPointer === pointer.id) dragPointer = undefined;
        });
        hit.on('pointerdown', () => {
            if (dragPointer === undefined) this.placeStation(this.ghostStation.x, this.ghostStation.y);
        });

        this.updatePreview(width / 2, height / 2);
    }

    renderStation(scene: Phaser.Scene) {
        if (!this.state.station) return;

        const stationImage = scene.add.image(
            this.state.station.x,
            this.state.station.y,
            this.state.station.texture
        )
            .setDepth(5)
            .setScale(getStationScale(scene));
        // ADD GLOW
        (this.scene as any).stationGlow = stationImage.postFX.addGlow(
            this.colors.getHex('themePrimaryLight'),
            0,
            0,
            false
        );
    }

    private spawnStation(station: Station) {
        this.scene.add.image(
            station.x,
            station.y,
            station.texture
        )
            .setDepth(5)
            .setScale(getStationScale(this.scene));
    }

    private handleMove(pointer: Phaser.Input.Pointer) {
        if (this.state.station) return;

        this.updatePreview(pointer.worldX, pointer.worldY);
    }

    private updatePreview(x: number, y: number) {
        // ===== UPDATE GHOST =====
        this.ghostStation.setPosition(x, y);
        this.ghostStation.setAlpha(0.66);

        this.placementArea.setPosition(x + this.footprint.left, y + this.footprint.top);
        this.placementArea.setAlpha(0.25);

        const valid = this.isValidStationPosition(x, y);

        const color = valid ? this.colors.getHex('themeSuccess', 0.33) : this.colors.getHex('themeError', 0.33);

        this.placementArea.setFillStyle(color);

        if (this.touchControls) {
            const { handle, arrows, hint, place } = this.touchControls;
            const { width, height } = this.scene.scale;
            const inset = MENU_BUTTON_HEIGHT / 2 + 4;
            const offset = this.ghostStation.displayWidth / 2 + inset + 6;
            const handleX = x - offset >= inset ? x - offset : Math.min(width - inset, x + offset);
            const handleY = Phaser.Math.Clamp(y, inset, height - inset);
            handle.setPosition(handleX, handleY);
            arrows.setPosition(handleX, handleY);
            hint.setText(valid ? 'Drag the arrows to adjust' : 'Drag the arrows to a clear spot');
            place.setAlpha(valid ? 1 : 0.45);
        }
    }

    private isValidStationPosition(x: number, y: number): boolean {
        const field = getPlayfieldBounds(this.scene.scale.width, this.scene.scale.height);
        const footprint = {
            left: x + this.footprint.left,
            top: y + this.footprint.top,
            right: x + this.footprint.right,
            bottom: y + this.footprint.bottom
        };

        return footprint.left >= field.left && footprint.top >= field.top &&
            footprint.right <= field.right && footprint.bottom <= field.bottom &&
            this.state.planets.every(planet =>
                !overlapsFootprint(planet.x, planet.y, planet.radius + 8, footprint)
            );
    }
}
