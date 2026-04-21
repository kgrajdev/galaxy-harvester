
export type Ship = {
    id: string;
    typeId: string;

    state: 'idle' | 'selected' | 'traveling' | 'harvesting' | 'returning';

    targetPlanetId: string | null;

    speed: number;
    capacity: number;
    harvestRate: number;

    progress: number;
    cargo: number;

    actionStart: number;
    actionDuration: number;

    autoPilot?: boolean;
    autoPilotCooldown?: number;
    lastTargetPlanetId?: string;
};