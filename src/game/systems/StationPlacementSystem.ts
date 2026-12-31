import GameState, { Station } from "../models/GameState";
import { getStationScale } from "../utils/scale";
import { getPlayfieldBounds, getStationFootprint, overlapsFootprint, PlayfieldBounds } from "../utils/playfield-layout";
import ColorScheme from "../utils/color-theme";

export default class StationPlacementSystem {
    private textures = ['station-1', 'station-2', 'station-3'];
    private ghostStation!: Phaser.GameObjects.Image;
    private placementArea!: Phaser.GameObjects.Rectangle;
    private selectedTexture!: string;
    private footprint!: PlayfieldBounds;
    colors = new ColorScheme();

    constructor(
        private scene: Phaser.Scene,
        private state: GameState,
        private save: () => void
    ) {}

    enableStationPlacement() {
        this.selectedTexture = Phaser.Utils.Array.GetRandom(this.textures);

        this.scene.input.on('pointerdown', this.handleClick, this);
        this.scene.input.on('pointermove', this.handleMove, this);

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
    }

    disable() {
        this.scene.input.off('pointerdown', this.handleClick, this);
        this.scene.input.off('pointermove', this.handleMove, this);
    }

    private handleClick(pointer: Phaser.Input.Pointer) {
        if (this.state.station) return;

        const x = pointer.worldX;
        const y = pointer.worldY;

        if (!this.isValidStationPosition(x, y)) return;

        this.state.station = {
            id: Phaser.Utils.String.UUID(),
            x,
            y,
            texture: this.selectedTexture
        };

        this.spawnStation(this.state.station);
        this.save();

        this.disable();

        this.ghostStation.destroy();
        this.placementArea.destroy();

        this.scene.events.emit('stationPlaced');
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

        const x = pointer.worldX;
        const y = pointer.worldY;

        // ===== UPDATE GHOST =====
        this.ghostStation.setPosition(x, y);
        this.ghostStation.setAlpha(0.66);

        this.placementArea.setPosition(x + this.footprint.left, y + this.footprint.top);
        this.placementArea.setAlpha(0.25);

        const valid = this.isValidStationPosition(x, y);

        const color = valid ? this.colors.getHex('themeSuccess', 0.33) : this.colors.getHex('themeError', 0.33);

        this.placementArea.setFillStyle(color);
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
