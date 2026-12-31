import type Planet from "./Planet";
import type { Ship } from "./Ship";

type GameSettings = {
    bgMusicVolume: number;
    isBgMusicOn: boolean;
    isSoundEffectsOn: boolean;
};
export type Station = {
    id: string;
    x: number;
    y: number;
    texture: string;
};
export default class GameState {
    money: number = 0;
    goldGiftsCollected = 0;
    totalPlayedMs = 0;
    lastPlayedDay: number | null = null;
    playedDayStreak = 0;

    planets: Planet[] = [];
    ships: Ship[] = [];
    station: Station | null = null;
    gameSettings: GameSettings = {
        bgMusicVolume: 0.5,
        isBgMusicOn: true,
        isSoundEffectsOn: true,
    };
    achievements: string[] = [];
}
export type AchievementDefinition = {
    id: string;
    title: string;
    description: string;
    condition: (state: GameState, sessionPlayedMs: number) => boolean;
};