
export type Ship = {
    id: string;
    typeId: string;

    state: 'idle' | 'selected' | 'traveling' | 'harvesting' | 'returning' | 'charging';

    targetPlanetId: string | null;

    speed: number;
    capacity: number;
    harvestRate: number;
    speedLevel: number,
    storageLevel: number,
    harvestLevel: number,

    progress: number;
    cargo: number;
    resourceId?: string;

    actionStart: number;
    actionDuration: number;

    autoPilot?: boolean;
    rechargeTime: number;
};