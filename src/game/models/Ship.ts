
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
    resourceId?: string | null;

    actionStart: number;
    actionDuration: number;

    autoPilot?: boolean;
    autoPilotCost?: number
    rechargeTime: number;
};