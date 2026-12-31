import type { Station } from "../models/GameState";
import { DOCK_LAYOUT } from "./constants";
import { getStationScale } from "./scale";

export type PlayfieldBounds = {
    left: number;
    top: number;
    right: number;
    bottom: number;
};

export function getPlayfieldBounds(width: number, height: number): PlayfieldBounds {
    const inset = Math.min(26, width * 0.04, height * 0.04);
    return {
        left: inset,
        top: Math.min(96, height * 0.19),
        right: width - inset,
        bottom: height - inset
    };
}

export function getDockLayout(scene: Phaser.Scene) {
    const { width, height } = scene.scale;
    const factor = Math.min(1, width / 720, height / 600);

    return {
        ...DOCK_LAYOUT,
        spacingX: Math.max(38, DOCK_LAYOUT.spacingX * factor),
        spacingY: Math.max(40, DOCK_LAYOUT.spacingY * factor),
        offsetX: Math.max(24, DOCK_LAYOUT.offsetX * factor)
    };
}

export function getStationFootprint(scene: Phaser.Scene, textureKey: string): PlayfieldBounds {
    const texture = scene.textures.get(textureKey).getSourceImage();
    const scale = getStationScale(scene);
    const halfWidth = texture.width * scale / 2;
    const halfHeight = texture.height * scale / 2;
    const dock = getDockLayout(scene);

    // Include the ships and progress bars at the furthest dock positions.
    return {
        left: Math.min(-halfWidth, dock.offsetX - 22),
        top: -Math.max(halfHeight, 22),
        right: Math.max(halfWidth, dock.offsetX + (dock.maxPerRow - 1) * dock.spacingX + 22),
        bottom: Math.max(halfHeight, (dock.maxRows - 1) * dock.spacingY + 30)
    };
}

export function fitStationToPlayfield(scene: Phaser.Scene, station: Station): Station {
    const bounds = getPlayfieldBounds(scene.scale.width, scene.scale.height);
    const footprint = getStationFootprint(scene, station.texture);
    const x = Phaser.Math.Clamp(station.x, bounds.left - footprint.left, bounds.right - footprint.right);
    const y = Phaser.Math.Clamp(station.y, bounds.top - footprint.top, bounds.bottom - footprint.bottom);

    return x === station.x && y === station.y ? station : { ...station, x, y };
}

export function overlapsFootprint(x: number, y: number, radius: number, bounds: PlayfieldBounds) {
    const dx = x - Phaser.Math.Clamp(x, bounds.left, bounds.right);
    const dy = y - Phaser.Math.Clamp(y, bounds.top, bounds.bottom);
    return dx * dx + dy * dy < radius * radius;
}
