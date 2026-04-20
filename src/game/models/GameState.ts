type GameSettings = {
    bgMusicVolume: number;
    isBgMusicOn: boolean;
    isSoundEffectsOn: boolean;
};

export default class GameState {
    money: number = 0;
    planets: any[] = [];
    ships: any[] = [];
    basePlanetId: string | null = null;

    gameSettings: GameSettings = {
        bgMusicVolume: 0.5,
        isBgMusicOn: true,
        isSoundEffectsOn: true,
    };
}