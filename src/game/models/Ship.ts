
export type Ship = {
    id: string;
    typeId: string;

    state: 'idle' | 'selected' | 'traveling' | 'harvesting' | 'returning' | 'charging';

    targetPlanetId: string | null;

    speed: number;
    capacity: number;
    harvestRate: number;

    progress: number;
    cargo: number;

    actionStart: number;
    actionDuration: number;

    autoPilot?: boolean;
    autoPilotReadyAt?: number;
};