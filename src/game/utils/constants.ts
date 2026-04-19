// ─── Game Constants

import ColorScheme from "../utils/color-theme";
const colors = new ColorScheme();

export const PLANET_LAYERS = {
    BASE_COUNT: 10,
    NOISE_COUNT: 10,
    LIGHT_COUNT: 10,
};

export const PLANET_COUNT = 6; // planets per map

export const STARTING_MONEY = 5000;
export const BASE_PLANET_PURCHASE_COST = 2000;
export const PLANET_PURCHASE_COST_MULTIPLIER = 1.2;

export const RESOURCE_TYPES = [
    { id: 'carbon',    name: 'Carbon',         value: 5 },
    { id: 'helium3',   name: 'Helium-3',       value: 12 },
    { id: 'titanium',  name: 'Titanium Ore',   value: 8  },
    { id: 'crystals',  name: 'Void Crystals',  value: 20 },
    { id: 'plasma',    name: 'Plasma Core',    value: 15 },
    { id: 'dark',      name: 'Dark Matter',    value: 30 }
];

export const SHIP_TYPES = [
    {
        id: 'scout',
        name: 'Scout',
        description: 'Fast and light — perfect for short hops.',
        cost: 2500,        // starter ship
        speed: 220,        // px/sec
        storage: 50,       // resource units
        harvestRate: 10,   // units/second
    },
    {
        id: 'freighter',
        name: 'Freighter',
        description: 'Slow but carries a hefty load.',
        cost: 3500,
        speed: 120,
        storage: 200,
        harvestRate: 18,
    },
    {
        id: 'interceptor',
        name: 'Interceptor',
        description: 'Rapid deployment, moderate cargo.',
        cost: 5000,
        speed: 350,
        storage: 80,
        harvestRate: 12,
    },
    {
        id: 'harvester',
        name: 'Harvester',
        description: 'Purpose-built extraction rig.',
        cost: 8000,
        speed: 90,
        storage: 400,
        harvestRate: 40,
    },
];

export const UPGRADE_TIERS = {
    speed:   [1.0, 1.25, 1.5, 2.0],  // multipliers per tier
    storage: [1.0, 1.5,  2.0, 3.0],
    harvest: [1.0, 1.3,  1.7, 2.5],
};

export const UPGRADE_COSTS = {
    speed:   [0, 1000, 2500, 5000],
    storage: [0, 800,  2000, 4500],
    harvest: [0, 600,  1800, 4000],
};

export const SHIP_STATES = {
    IDLE: 'idle',
    TRAVELLING: 'travelling',
    HARVESTING: 'harvesting',
    RETURNING: 'returning',
};

// Planet name generators
export const NAME_PREFIXES = [
    'Vex','Zor','Kel','Myr','Drak','Sol','Nyx','Ara','Vel','Tor',
    'Ixar','Seph','Vael','Keth','Quar','Lumn','Desh','Rho','Fyra','Bel',
];
export const NAME_SUFFIXES = [
    'ion','us','ar','ix','on','eth','era','yx','ax','or',
    'ael','um','is','an','oth','en','ira','ax','ul','os',
];
export const NAME_NUMERALS = ['I','II','III','IV','V','VII','IX','XI','XIV','Prime','Majoris','Minoris'];

export const SAVE_KEY = 'galaxy_harvester_game';

export const SCENE_HEADING_STYLES = {fontFamily: 'KenneySpace', align: 'center', fontSize: '35px', color: colors.get('themeLight')};
export const MAIN_MENU_ITEM_STYLES = {fontFamily: 'KenneySpace', align: 'center', fontSize: '30px', color: colors.get('themeLight')};

export const GAME_DEBUG = false;
export const PLANET_SPACING_MIN_GAP = 35;
export const PLANET_SPACING_EDGE_PADDING = 60;