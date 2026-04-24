import GameState from "../models/GameState";
import { getStationScale } from "../utils/scale";
import { PLANET_SPACING_EDGE_PADDING, PLANET_SPACING_MIN_GAP } from "../utils/constants";
import { DOCK_LAYOUT } from "../utils/constants";
import ColorScheme from "../utils/color-theme";

export default class StationPlacementSystem {
    private textures = ['station-1', 'station-2', 'station-3'];
    private ghostStation!: Phaser.GameObjects.Image;
    private placementArea!: Phaser.GameObjects.Rectangle;
    private selectedTexture!: string;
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

        // ===== CALCULATE FOOTPRINT =====
        const texture = this.scene.textures.get(this.selectedTexture).getSourceImage();
        const scale = getStationScale(this.scene);

        const stationWidth = texture.width * scale;
        const stationHeight = texture.height * scale;

        const shipsWidth = (DOCK_LAYOUT.maxPerRow - 1) * DOCK_LAYOUT.spacingX;
        const totalWidth = stationWidth + DOCK_LAYOUT.offsetX + shipsWidth;

        const shipsHeight = (DOCK_LAYOUT.maxRows - 1) * DOCK_LAYOUT.spacingY;
        const totalHeight = Math.max(stationHeight, shipsHeight + 40);

        // ===== PLACEMENT AREA =====
        this.placementArea = this.scene.add.rectangle(
            0,
            0,
            totalWidth,
            totalHeight,
            0x00ff00,
            0.15
        )
            .setDepth(9998)
            .setOrigin(0.5)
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
        if (this.state.station) return;

        const x = pointer.worldX;
        const y = pointer.worldY;

        // ===== UPDATE GHOST =====
        this.ghostStation.setPosition(x, y);
        this.ghostStation.setAlpha(0.66);

        // ===== UPDATE PLACEMENT AREA =====
        const shipsWidth = (DOCK_LAYOUT.maxPerRow - 1) * DOCK_LAYOUT.spacingX;

        const offsetX = (shipsWidth / 2) + (DOCK_LAYOUT.offsetX / 2);

        this.placementArea.setPosition(x + offsetX, y);
        this.placementArea.setAlpha(0.25);

        const valid = this.isValidStationPosition(x, y);

        const color = valid ? this.colors.getHex('themeSuccess', 0.33) : this.colors.getHex('themeError', 0.33);

        this.placementArea.setFillStyle(color);
    }

    private isValidStationPosition(x: number, y: number): boolean {
        const { width, height } = this.scene.scale;

        // ===== SCREEN BOUNDS =====
        if (
            x < PLANET_SPACING_EDGE_PADDING ||
            x > width - PLANET_SPACING_EDGE_PADDING ||
            y < PLANET_SPACING_EDGE_PADDING ||
            y > height - PLANET_SPACING_EDGE_PADDING
        ) return false;

        // ===== GET FOOTPRINT SIZE =====
        const texture = this.scene.textures.get(this.selectedTexture).getSourceImage();
        const scale = getStationScale(this.scene);

        const stationWidth = texture.width * scale;

        const shipsWidth = (DOCK_LAYOUT.maxPerRow - 1) * DOCK_LAYOUT.spacingX;
        const footprintWidth = stationWidth + DOCK_LAYOUT.offsetX + shipsWidth;

        const shipsHeight = (DOCK_LAYOUT.maxRows - 1) * DOCK_LAYOUT.spacingY;
        const footprintHeight = Math.max(texture.height * scale, shipsHeight + 40);

        // ===== OFFSET (same as visual) =====
        const offsetX = (shipsWidth / 2) + (DOCK_LAYOUT.offsetX / 2);
        const rectCenterX = x + offsetX;
        const rectCenterY = y;

        // ===== PLANET COLLISION =====
        for (const planet of this.state.planets) {
            const dx = Math.abs(rectCenterX - planet.x);
            const dy = Math.abs(rectCenterY - planet.y);

            const minDistX = footprintWidth / 2 + planet.radius + PLANET_SPACING_MIN_GAP;
            const minDistY = footprintHeight / 2 + planet.radius + PLANET_SPACING_MIN_GAP;

            if (dx < minDistX && dy < minDistY) {
                return false;
            }
        }

        return true;
    }
}