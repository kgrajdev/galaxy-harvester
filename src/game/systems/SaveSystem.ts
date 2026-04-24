import { SAVE_KEY, STARTING_MONEY } from "../utils/constants";
import GameState from "../models/GameState";

export default class SaveSystem {

    save(state: GameState) {
        const json = JSON.stringify(state);
        const isDev = window.location.hostname === 'localhost';

        const dataToStore = isDev ? json : btoa(json);
        localStorage.setItem(SAVE_KEY, dataToStore);
    }

    load(): GameState | null {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return this.createNew();

        const isDev = window.location.hostname === 'localhost';

        try {
            const json = isDev ? raw : atob(raw);
            return Object.assign(new GameState(), JSON.parse(json));
        } catch (e) {
            console.error('Save load failed:', e);
            return null;
        }
    }

    doesGameSaveExist(): boolean {
        const data = localStorage.getItem(SAVE_KEY);
        return data !== null;
    }

    createNew(): GameState {
        const state = new GameState();
        state.money = STARTING_MONEY;
        state.achievements = [];
        return state;
    }

    hardReset() {
        localStorage.removeItem(SAVE_KEY);
    }

    isLocalStorageAvailable() {
        try {
            localStorage.setItem('__test', '1');
            localStorage.removeItem('__test');
            return true;
        } catch {
            alert('Local Storage is required.');
            return false;
        }
    }
}