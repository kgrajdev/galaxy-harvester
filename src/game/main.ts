import { AUTO, Game, Types, Scale } from 'phaser';
import {BootScene} from "./scenes/BootScene";
import {MainMenuScene} from "./scenes/MainMenuScene";
import {GameScene} from "./scenes/GameScene";
import {SettingsScene} from "./scenes/SettingsScene";
import { HelpScene } from "./scenes/HelpScene";
import FleetManagementScene from "./scenes/FleetManagementScene";
import ShipMarketplaceScene from "./scenes/ShipMarketplaceScene";
import UIScene from "./scenes/UIScene";
import {AchievementsScene} from "./scenes/AchievementsScene";

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config: Types.Core.GameConfig = {
    type: AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    parent: 'game-container',
    backgroundColor: '#080715',
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.WIDTH_CONTROLS_HEIGHT
    },
    scene: [
        BootScene,
        MainMenuScene,
        GameScene,
        SettingsScene,
        HelpScene,
        FleetManagementScene,
        ShipMarketplaceScene,
        UIScene,
        AchievementsScene
    ],
    pixelArt: true
};

const StartGame = (parent: string) => {
    return new Game({ ...config, parent });
}

export default StartGame;
