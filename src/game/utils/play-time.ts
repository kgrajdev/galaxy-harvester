import type GameState from "../models/GameState";

const SECOND_MS = 1000;
const DAY_MS = 86_400_000;

export const PLAY_SESSION_KEY = 'playSession';
const PLAY_SESSION_STORAGE_KEY = 'galaxy_harvester_play_session';

export type PlaySession = {
    stationId: string;
    playedMs: number;
};

export function loadPlaySession(): PlaySession | undefined {
    try {
        const saved = window.sessionStorage.getItem(PLAY_SESSION_STORAGE_KEY);
        if (!saved) return undefined;

        const session: PlaySession | null = JSON.parse(saved);
        if (typeof session?.stationId === 'string' && Number.isFinite(session.playedMs) && session.playedMs >= 0) {
            return session;
        }
    } catch {
        // Keep the in-memory session available if storage is blocked or unreadable.
    }
}

export function savePlaySession(session: PlaySession) {
    try {
        window.sessionStorage.setItem(PLAY_SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
        // The registry continues tracking this session while the page is open.
    }
}

function getLocalDay(date: Date) {
    // Compare local calendar dates without assuming every local day is 24 hours long.
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

export function getSessionPlayedMs(state: GameState, session?: PlaySession) {
    return session && state.station?.id === session.stationId ? session.playedMs : 0;
}

export function recordPlayTime(state: GameState, elapsedMs: number, date = new Date()) {
    state.totalPlayedMs += elapsedMs;

    const today = getLocalDay(date);
    if (state.lastPlayedDay !== null && today <= state.lastPlayedDay) return false;

    state.playedDayStreak = state.lastPlayedDay === today - 1 ? state.playedDayStreak + 1 : 1;
    state.lastPlayedDay = today;
    return true;
}

export function getCurrentPlayStreak(state: GameState, date = new Date()) {
    const today = getLocalDay(date);
    return state.lastPlayedDay === today || state.lastPlayedDay === today - 1 ? state.playedDayStreak : 0;
}

export function formatPlayDuration(ms: number) {
    const seconds = Math.floor(ms / SECOND_MS);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days) return hours % 24 ? `${days}d ${hours % 24}h` : `${days}d`;
    if (hours) return minutes % 60 ? `${hours}h ${minutes % 60}m` : `${hours}h`;
    if (minutes) return seconds % 60 ? `${minutes}m ${seconds % 60}s` : `${minutes}m`;
    return `${seconds}s`;
}
