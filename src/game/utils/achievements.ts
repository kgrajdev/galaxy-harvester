import type { AchievementDefinition } from "../models/GameState";
import { MAX_SHIPS, SHIP_TYPES } from "./constants";
import { getAutopilotCashPerMinute } from "./harvest-economy";
import { formatPlayDuration, getCurrentPlayStreak } from "./play-time";

const AUTOPILOT_MILESTONES = [
    { rate: 2500, title: 'Steady Income' },
    { rate: 20000, title: 'Fleet Revenue' },
    { rate: 100000, title: 'Galactic Enterprise' }
];

const SESSION_MILESTONES = [
    { minutes: 5, title: 'Settling In' },
    { minutes: 15, title: 'Extended Flight' },
    { minutes: 30, title: 'Deep Space Shift' },
    { minutes: 60, title: 'The Long Haul' }
];

const TOTAL_TIME_MILESTONES = [
    { minutes: 30, title: 'Flight Hours' },
    { minutes: 120, title: 'Regular Pilot' },
    { minutes: 300, title: 'Seasoned Pilot' },
    { minutes: 600, title: 'Fleet Veteran' }
];

const STREAK_MILESTONES = [
    { days: 2, title: 'Back in Orbit' },
    { days: 3, title: 'Daily Pilot' },
    { days: 7, title: 'Week in Orbit' },
    { days: 14, title: 'Orbital Routine' }
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
    {
        id: 'first_ship',
        title: 'First Purchase',
        description: 'Purchase your first ship',
        condition: (state) => state.ships.length >= 2
    },
    {
        id: 'fleet_3',
        title: 'Small Fleet',
        description: 'Own 3 ships',
        condition: (state) => state.ships.length >= 3
    },
    {
        id: 'fleet_max',
        title: 'Full Fleet',
        description: `Reach max fleet size (${MAX_SHIPS})`,
        condition: (state) => state.ships.length >= MAX_SHIPS
    },
    {
        id: 'all_ships',
        title: 'Full Hangar',
        description: 'Own at least one of each ship type',
        condition: (state) => {
            const ownedTypes = new Set(state.ships.map(s => s.typeId));
            return SHIP_TYPES.every(t => ownedTypes.has(t.id));
        }
    },
    {
        id: 'rich_10',
        title: 'Space Capitalist',
        description: 'Earn $10K',
        condition: (state) => state.money >= 10000
    },
    {
        id: 'rich_100',
        title: 'Space Magnate',
        description: 'Earn $100K',
        condition: (state) => state.money >= 100000
    },
    {
        id: 'first_upgrade',
        title: 'Tinkerer',
        description: 'Purchase your first upgrade',
        condition: (state) =>
            state.ships.some(s =>
                s.speedLevel > 0 ||
                s.storageLevel > 0 ||
                s.harvestLevel > 0
            )
    },
    {
        id: 'first_autopilot',
        title: 'Hands-Free',
        description: 'Enable autopilot on a ship',
        condition: (state) =>
            state.ships.some(s => s.autoPilot)
    },

    {
        id: 'scout_fan',
        title: 'Scouting Fan',
        description: 'Own max ships and have all of them be Scouts',
        condition: (state) =>
            state.ships.length === MAX_SHIPS &&
            state.ships.every(s => s.typeId === 'scout')
    },
    {
        id: 'interceptor_fan',
        title: 'Intercepting Fan',
        description: 'Own max ships and have all of them be Interceptors',
        condition: (state) =>
            state.ships.length === MAX_SHIPS &&
            state.ships.every(s => s.typeId === 'interceptor')
    },
    {
        id: 'freighter_fan',
        title: 'Heavy Haulage Fan',
        description: 'Own max ships and have all of them be Freighters',
        condition: (state) =>
            state.ships.length === MAX_SHIPS &&
            state.ships.every(s => s.typeId === 'freighter')
    },
    {
        id: 'harvester_fan',
        title: 'Harvest Fan',
        description: 'Own max ships and have all of them be Harvester',
        condition: (state) =>
            state.ships.length === MAX_SHIPS &&
            state.ships.every(s => s.typeId === 'harvester')
    },

    {
        id: 'full_automation',
        title: 'Full Automation',
        description: 'Own max ships and enable autopilot on all of them',
        condition: (state) =>
            state.ships.length === MAX_SHIPS &&
            state.ships.every(s => s.autoPilot)
    },
    {
        id: 'first_gift_of_gold',
        title: 'Gift of Gold',
        description: 'Discover Gift of Gold for the first time',
        condition: state => state.goldGiftsCollected >= 1
    },
    {
        id: 'five_gifts_of_gold',
        title: 'Gold Collector',
        description: 'Gain Gift of Gold five times',
        condition: state => state.goldGiftsCollected >= 5
    },
    ...AUTOPILOT_MILESTONES.map(({ rate, title }): AchievementDefinition => ({
        id: `autopilot_rate_${rate}`,
        title,
        description: `Reach $${rate.toLocaleString('en-GB')}/min from autopilot`,
        condition: state => getAutopilotCashPerMinute(state) >= rate
    })),
    ...SESSION_MILESTONES.map(({ minutes, title }): AchievementDefinition => ({
        id: `session_time_${minutes}`,
        title,
        description: `Play for ${formatPlayDuration(minutes * 60_000)} in one session`,
        condition: (_state, sessionPlayedMs) => sessionPlayedMs >= minutes * 60_000
    })),
    ...TOTAL_TIME_MILESTONES.map(({ minutes, title }): AchievementDefinition => ({
        id: `total_time_${minutes}`,
        title,
        description: `Play for ${formatPlayDuration(minutes * 60_000)} in total`,
        condition: state => state.totalPlayedMs >= minutes * 60_000
    })),
    ...STREAK_MILESTONES.map(({ days, title }): AchievementDefinition => ({
        id: `play_streak_${days}`,
        title,
        description: `Play on ${days} consecutive days`,
        condition: state => getCurrentPlayStreak(state) >= days
    }))
];
