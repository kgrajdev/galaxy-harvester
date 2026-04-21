export type ShipState =
    | 'idle'
    | 'selected'
    | 'traveling'
    | 'harvesting'
    | 'returning';

export interface Ship {
    id: string;
    typeId: string;

    homeStationId: string;
    targetPlanetId: string | null;

    state: ShipState;

    // stats
    speed: number;
    capacity: number;
    harvestRate: number;

    // runtime
    progress: number; // 0 → 1
    cargo: number;

    actionStart: number;
    actionDuration: number;
}