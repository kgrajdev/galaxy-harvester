import {Scene} from "phaser";
import {fadeOutScene} from "../utils/scene-switcher";
import SaveSystem from "../systems/SaveSystem";
import { PLAY_SESSION_KEY, loadPlaySession } from "../utils/play-time";
import { UI_FONT_NAME } from "../utils/typography";

export class BootScene extends Scene {

    constructor() {
        super('BootScene');
    }

    preload() {
        const { width, height } = this.cameras.main;

        // Background bar (static)
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 4, height / 2 - 25, width / 2, 50);

        // Progress bar (dynamic)
        const progressBar = this.add.graphics();

        // --- Event Listeners ---
        this.load.on('progress', (value: number) => {
            progressBar.clear();
            progressBar.fillStyle(0xffffff, 1);
            progressBar.fillRect(width / 4 + 10, height / 2 - 15, (width / 2 - 20) * value, 30);
            // percentText.setText(`${Math.floor(value * 100)}%`);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
        });

        // preload font
        this.load.font(UI_FONT_NAME, 'assets/font/AtkinsonHyperlegibleNext.woff2', 'woff2', {
            weight: '200 800'
        });

        // preload audio
        this.load.audio('selectSound', 'assets/audio/toggle_001.ogg');
        this.load.audio('selectBackSound', 'assets/audio/toggle_002.ogg');
        this.load.audio('selectErrorSound', 'assets/audio/error_002.ogg');
        this.load.audio('achievementUnlockedSound', 'assets/audio/maximize_001.ogg');
        this.load.audio('bgMusic', 'assets/audio/Space_Cadet.ogg');
        this.load.audio('purchasedSound', 'assets/audio/confirmation_002.ogg');
        this.load.audio('goldMeteorSound', 'assets/audio/coin2.ogg');

        // preload planet image components
        for (let idx = 0; idx <= 10; idx++) {
            // const id = idx.toString().padStart(2, '0');
            this.load.image(`planet${idx}`,`assets/planet/planet${idx}.png`);
            this.load.image(`noise${idx}`,`assets/planet/noise${idx}.png`);
            this.load.image(`light${idx}`,`assets/planet/light${idx}.png`);
        }
        // preload ships images
        this.load.image('ship-scout', 'assets/ship/scout.png');
        this.load.image('ship-interceptor', 'assets/ship/interceptor.png');
        this.load.image('ship-harvester', 'assets/ship/harvester.png');
        this.load.image('ship-freighter', 'assets/ship/freighter.png');
        this.load.image('engine-trail', 'assets/ship/fire19.png');

        // preload station images
        this.load.image('station-1', 'assets/ship/spaceStation_1.png');
        this.load.image('station-2', 'assets/ship/spaceStation_2.png');
        this.load.image('station-3', 'assets/ship/spaceStation_3.png');

        // preload other imagery
        this.load.image('logo-styled', 'assets/game-harvester-logo.jpg');
        this.load.image('logo-plain', 'assets/game-harvester-logo-plain.png');
        this.load.image('bg-piece', 'assets/black.png');

        // preload meteors
        const meteorKeys = [
            'meteorBrown_big1','meteorBrown_big2','meteorBrown_big3','meteorBrown_big4',
            'meteorBrown_med1','meteorBrown_med3',
            'meteorBrown_small1','meteorBrown_small2',
            'meteorBrown_tiny1','meteorBrown_tiny2',
            'meteorGrey_big1','meteorGrey_big2','meteorGrey_big3','meteorGrey_big4',
            'meteorGrey_med1','meteorGrey_med2',
            'meteorGrey_small1','meteorGrey_small2',
            'meteorGrey_tiny1','meteorGrey_tiny2'
        ];
        meteorKeys.forEach(key => {
            this.load.image(key, `assets/meteors/${key}.png`);
        });
    }

    create(): void {
        const saveSystem = new SaveSystem();
        const gameState = saveSystem.load();
        if (!saveSystem.isLocalStorageAvailable()) return;
        this.registry.set('gameState', gameState);
        const session = loadPlaySession();
        if (session) this.registry.set(PLAY_SESSION_KEY, session);

        this.scene.launch('UIScene');
        this.time.delayedCall(1000, this.loadMainMenuScene, [], this);
    }
    loadMainMenuScene(){
        fadeOutScene('MainMenuScene', this)
    }

}
