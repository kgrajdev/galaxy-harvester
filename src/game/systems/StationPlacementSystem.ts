import GameState from "../models/GameState";
import {getStationScale} from "../utils/scale";

export default class StationPlacementSystem {
    private textures = ['station-1', 'station-2', 'station-3'];
    private ghostStation!: Phaser.GameObjects.Image;
    private selectedTexture: string;

    constructor(
        private scene: Phaser.Scene,
        private state: GameState,
        private save: () => void,
        private isValidPosition: (x: number, y: number) => boolean,

    ) {}

    enable() {
        this.selectedTexture = Phaser.Utils.Array.GetRandom(this.textures);

        this.scene.input.on('pointerdown', this.handleClick, this);
        this.scene.input.on('pointermove', this.handleMove, this);

        this.ghostStation = this.scene.add.image(0, 0, this.selectedTexture)
            .setAlpha(0)
            .setDepth(9999)
            .setScale(getStationScale(this.scene))
            .setTint(0xffffff);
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

        if (!this.isValidPosition(x, y)) return;

        this.state.station = {
            id: Phaser.Utils.String.UUID(),
            x,
            y,
            texture
        };

        this.spawnStation(this.state.station);

        this.save();

        this.disable(); // lock placement after first station

        this.ghostStation.setAlpha(0);
        this.ghostStation.destroy();
        this.scene.input.off('pointermove', this.handleMove, this);

        this.scene.events.emit('stationPlaced');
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
            this.ghostStation.setAlpha(0);
            return;
        }

        const x = pointer.worldX;
        const y = pointer.worldY;

        this.ghostStation.setPosition(x, y);
        this.ghostStation.setAlpha(0.6);

        const valid = this.isValidPosition(x, y);

        this.ghostStation.setTint(
            valid ? 0x00ff00 : 0xff0000
        );
    }


}