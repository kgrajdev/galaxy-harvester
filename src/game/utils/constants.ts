import { UI_FONT } from "./typography";
// ─── Game Constants

import ColorScheme from "../utils/color-theme";
import {AchievementDefinition} from "../models/GameState";
const colors = new ColorScheme();

export const PLANET_LAYERS = {
    BASE_COUNT: 10,
    NOISE_COUNT: 10,
    LIGHT_COUNT: 10,
};

export const PLANET_COUNT = 5; // planets per map

// 158500 is good for testing
export const STARTING_MONEY = 0;

export const RESOURCE_TYPES = [
    { id: 'carbon',    name: 'Carbon',         value: 5 },
    { id: 'helium3',   name: 'Helium-3',       value: 12 },
    { id: 'titanium',  name: 'Titanium Ore',   value: 8  },
    { id: 'crystals',  name: 'Void Crystals',  value: 20 },
    { id: 'plasma',    name: 'Plasma Core',    value: 15 },
    { id: 'dark',      name: 'Dark Matter',    value: 30 }
];

export const MAX_SHIPS = 8;
export const SHIP_TYPES = [
    {
        id: 'scout',
        name: 'Scout',
        description: 'Fast and light — perfect for short hops.',
        cost: 2500,
        speed: 220,
        storage: 50,
        harvestRate: 10,
        autoPilot: false,
        rechargeTime: 2
    },
    {
        id: 'freighter',
        name: 'Freighter',
        description: 'Slow but carries a hefty load.',
        cost: 3500,
        speed: 120,
        storage: 150,
        harvestRate: 14,
        autoPilot: false,
        rechargeTime: 4
    },
    {
        id: 'interceptor',
        name: 'Interceptor',
        description: 'Rapid deployment, moderate cargo.',
        cost: 5000,
        speed: 350,
        storage: 80,
        harvestRate: 12,
        autoPilot: false,
        rechargeTime: 5
    },
    {
        id: 'harvester',
        name: 'Harvester',
        description: 'Purpose-built extraction rig.',
        cost: 40000,
        speed: 90,
        storage: 400,
        harvestRate: 40,
        autoPilot: false,
        rechargeTime: 10
    },
];

export const UPGRADE_TIERS = {
    speed:   [1.0, 1.25, 1.5, 2.0],
    storage: [1.0, 1.5,  2.0, 3.0],
    harvest: [1.0, 1.3,  1.7, 2.5],
};

export const UPGRADE_COSTS = {
    speed:   [0, 2000, 6000, 12000],
    storage: [0, 2500, 7000, 15000],
    harvest: [0, 1800, 5000, 11000],
};

export const AUTOPILOT_COST = 20000;

// Planet name generators
export const NAME_PREFIXES = [
    'Vex','Zor','Kel','Myr','Drak','Sol','Nyx','Ara','Vel','Tor',
    'Ixar','Seph','Vael','Keth','Quar','Lumn','Desh','Rho','Fyra','Bel',
];
export const NAME_SUFFIXES = [
    'ion','us','ar','ix','on','eth','era','yx','ax','or',
    'ael','um','is','an','oth','en','ira','ax','ul','os',
];

export const SAVE_KEY = 'galaxy_harvester_game';

export const SCENE_HEADING_STYLES = {fontFamily: UI_FONT, align: 'center', fontSize: '30px', color: colors.get('themePrimaryLight')};
export const MAIN_MENU_ITEM_STYLES = {fontFamily: UI_FONT, align: 'center', fontSize: '30px', color: colors.get('themeLight')};

export const GAME_DEBUG = false;
export const PLANET_SPACING_MIN_GAP = 35;
export const PLANET_SPACING_EDGE_PADDING = 80;

export const DOCK_LAYOUT = {
    maxPerRow: 4,
    spacingX: 50,
    spacingY: 50,
    offsetX: 33,
    maxRows: 2
};

export const INTRO_MESSAGE = `Welcome Commander\n\n` +
    ` ` +
    `- Place your station.\n` +
    `- Send ships to planets\n` +
    `to Harvest resources.\n` +
    `- Earn money to upgrade\n` +
    `and expand your fleet.`;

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
        id: 'full_automation',
        title: 'Full Automation',
        description: 'Own max ships and enable autopilot on all of them',
        condition: (state) =>
            state.ships.length === MAX_SHIPS &&
            state.ships.every(s => s.autoPilot)
    }
];