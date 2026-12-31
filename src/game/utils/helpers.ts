import {fadeOutScene} from "./scene-switcher";
import Phaser from "phaser";
import { SHIP_TYPES } from "./constants";

export function createStarfield(scene: Phaser.Scene, width: number, height: number) {
    const MAX_STARS = 120;

    for (let i = 0; i < MAX_STARS; i++) {
        const x = Phaser.Math.Between(0, width);
        const y = Phaser.Math.Between(0, height);

        const size = Phaser.Math.FloatBetween(1.5, 3.5);
        const alpha = Phaser.Math.FloatBetween(0.2, 0.6);

        const star = scene.add.circle(x, y, size, 0xffffff)
            .setAlpha(alpha)
            .setDepth(-1)

        // ✨ twinkle animation
        scene.tweens.add({
            targets: star,
            alpha: Phaser.Math.FloatBetween(0.1, 1),
            duration: Phaser.Math.Between(1000, 3000),
            yoyo: true,
            repeat: -1,
            delay: Phaser.Math.Between(0, 2000),
        });
    }
}

export function createCometField(scene: Phaser.Scene, width: number, height: number) {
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

    const METEOR_COUNT = 25;
    const meteors: Phaser.GameObjects.Image[] = [];

    // =========================
    // CREATE METEORS
    // =========================
    for (let i = 0; i < METEOR_COUNT; i++) {

        const key = Phaser.Utils.Array.GetRandom(meteorKeys);

        const meteor = scene.add.image(0, 0, key);

        // === VISUAL VARIATION
        const scale = Phaser.Math.FloatBetween(0.2, 0.8);
        meteor.setScale(scale);

        meteor.setAlpha(Phaser.Math.FloatBetween(0.75, 0.99));

        meteor.setDepth(Phaser.Math.Between(0, 5));

        const tint = Phaser.Display.Color.GetColor(
            Phaser.Math.Between(180, 255),
            Phaser.Math.Between(180, 255),
            Phaser.Math.Between(180, 255)
        );
        meteor.setTint(tint);

        // === INITIAL SPAWN (EDGE BASED)
        respawnMeteor(meteor, width, height);

        // === MOVEMENT (RANDOM DIRECTION)
        assignVelocity(meteor, scale);

        meteors.push(meteor);
    }

    // =========================
    // SINGLE UPDATE LOOP
    // =========================
    scene.events.on('update', () => {

        meteors.forEach(meteor => {

            meteor.x += (meteor as any).vx * (1 / 60);
            meteor.y += (meteor as any).vy * (1 / 60);

            meteor.rotation += (meteor as any).vr;

            // =========================
            // RESPAWN IF OFFSCREEN
            // =========================
            if (
                meteor.x < -150 || meteor.x > width + 150 ||
                meteor.y < -150 || meteor.y > height + 150
            ) {
                respawnMeteor(meteor, width, height);
                assignVelocity(meteor, meteor.scaleX);
            }
        });
    });

    // ==========================================================
    // HELPERS
    // ==========================================================

    function assignVelocity(meteor: Phaser.GameObjects.Image, scale: number) {

        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const speed = Phaser.Math.FloatBetween(10, 40);

        const depthFactor = Phaser.Math.Linear(0.3, 1.2, scale);

        let vx = Math.cos(angle) * speed * depthFactor;
        let vy = Math.sin(angle) * speed * depthFactor;

        // Occasional fast comet
        if (Math.random() < 0.1) {
            vx *= 3;
            vy *= 3;
            meteor.setAlpha(1);
        }

        (meteor as any).vx = vx;
        (meteor as any).vy = vy;
        (meteor as any).vr = Phaser.Math.FloatBetween(-0.01, 0.01);
    }

    function respawnMeteor(meteor: Phaser.GameObjects.Image, width: number, height: number) {

        const side = Phaser.Math.Between(0, 3);

        switch (side) {
            case 0: // top
                meteor.x = Phaser.Math.Between(0, width);
                meteor.y = -100;
                break;

            case 1: // right
                meteor.x = width + 100;
                meteor.y = Phaser.Math.Between(0, height);
                break;

            case 2: // bottom
                meteor.x = Phaser.Math.Between(0, width);
                meteor.y = height + 100;
                break;

            case 3: // left
                meteor.x = -100;
                meteor.y = Phaser.Math.Between(0, height);
                break;
        }

        const newScale = Phaser.Math.FloatBetween(0.2, 0.8);
        meteor.setScale(newScale);

        meteor.setAlpha(Phaser.Math.FloatBetween(0.2, 0.8));

        const tint = Phaser.Display.Color.GetColor(
            Phaser.Math.Between(180, 255),
            Phaser.Math.Between(180, 255),
            Phaser.Math.Between(180, 255)
        );
        meteor.setTint(tint);
    }
}

export function createMainMenuBackground(scene: Phaser.Scene, gameWidth: number, gameHeight: number) {
    scene.add.tileSprite(0, 0, gameWidth, gameHeight, 'bg-piece')
        .setOrigin(0, 0);
}

export function openScene(sceneName: string, scene: Phaser.Scene) {
    fadeOutScene(sceneName, scene);
}

export function formatShipLabel(typeId: string, fleetIndex: number) {
    const typeName = SHIP_TYPES.find(type => type.id === typeId)?.name ?? typeId;
    return `#${fleetIndex + 1} ${typeName}`;
}
