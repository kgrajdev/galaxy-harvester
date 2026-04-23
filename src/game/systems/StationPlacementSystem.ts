import GameState from "../models/GameState";
import {getStationScale} from "../utils/scale";
import {PLANET_SPACING_EDGE_PADDING, PLANET_SPACING_MIN_GAP} from "../utils/constants";

export default class StationPlacementSystem {
    private textures = ['station-1', 'station-2', 'station-3'];
    // private ghostStation!: Phaser.GameObjects.Image;
    private selectedTexture: string;
    private placementArea!: Phaser.GameObjects.Rectangle;

    constructor(
        private scene: Phaser.Scene,
        private state: GameState,
        private save: () => void
    ) {}

    enableStationPlacement() {
        this.selectedTexture = Phaser.Utils.Array.GetRandom(this.textures);

        this.scene.input.on('pointerdown', this.handleClick, this);
        this.scene.input.on('pointermove', this.handleMove, this);

        this.placementArea = this.scene.add.rectangle(0, 0, 220, 100, 0x00ff00, 0.15)
            .setDepth(9998)
            .setScale(getStationScale(this.scene))
            .setOrigin(0.5);
    }

    disable() {
        this.scene.input.off('pointerdown', this.handleClick, this);
    }

    private handleClick(pointer: Phaser.Input.Pointer) {
        const texture = this.selectedTexture;
        // ignore UI clicks if needed later
        if (this.state.station) return;

        const x = pointer.worldX;
        const y = pointer.worldY;

        if (!this.isValidStationPosition(x, y)) return;

        this.state.station = {
            id: Phaser.Utils.String.UUID(),
            x,
            y,
            texture
        };

        this.spawnStation(this.state.station);

        this.save();

        this.disable(); // lock placement after first station

        this.placementArea.destroy();
        this.scene.input.off('pointermove', this.handleMove, this);

        this.scene.events.emit('stationPlaced');
    }

    renderStation(scene: Phaser.Scene) {
        if (!this.state.station) return;

        scene.add.image(
            this.state.station.x,
            this.state.station.y,
            this.state.station.texture
        )
            .setDepth(5)
            .setScale(getStationScale(scene));
    }

    private spawnStation(station: any) {

        this.scene.add.image(
            station.x,
            station.y,
            station.texture
        )
            .setDepth(5)
            .setScale(getStationScale(this.scene));
    }

    private handleMove(pointer: Phaser.Input.Pointer) {
        if (this.state.station) {
            // this.ghostStation.setAlpha(0);
            return;
        }

        const x = pointer.worldX;
        const y = pointer.worldY;

        this.placementArea.setPosition(x, y); // slight offset below station
        this.placementArea.setAlpha(0.6);

        const valid = this.isValidStationPosition(x, y);

        this.placementArea.setFillStyle(
            valid ? 0x00ff00 : 0xff0000,
            0.6
        );
    }

    private isValidStationPosition(x: number, y: number): boolean {
        const { width, height } = this.scene.scale;

        if (
            x < PLANET_SPACING_EDGE_PADDING ||
            x > width - PLANET_SPACING_EDGE_PADDING ||
            y < PLANET_SPACING_EDGE_PADDING ||
            y > height - PLANET_SPACING_EDGE_PADDING
        ) return false;

        const footprintWidth = 220;
        const footprintHeight = 100;

        for (const planet of this.state.planets) {
            const dx = Math.abs(x - planet.x);
            const dy = Math.abs(y - planet.y);

            const minDistX = footprintWidth / 2 + planet.radius + PLANET_SPACING_MIN_GAP;
            const minDistY = footprintHeight / 2 + planet.radius + PLANET_SPACING_MIN_GAP;

            if (dx < minDistX && dy < minDistY) {
                return false;
            }
        }

        return true;
    }

}