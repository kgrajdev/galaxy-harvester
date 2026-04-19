// utils/sound-manager.ts
import Phaser from 'phaser';

export default class SoundManager {
    private static instance: SoundManager;
    private scene: Phaser.Scene;

    private selectSound!: Phaser.Sound.BaseSound;
    private selectBackSound!: Phaser.Sound.BaseSound;
    private selectErrorSound!: Phaser.Sound.BaseSound;
    private achievementUnlockedSound!: Phaser.Sound.BaseSound;
    private static backgroundMusic: Phaser.Sound.BaseSound | null = null;

    private constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.initSounds();
    }

    public static init(scene: Phaser.Scene): SoundManager {
        if (!SoundManager.instance) {
            SoundManager.instance = new SoundManager(scene);
        }
        return SoundManager.instance;
    }

    public static getInstance(): SoundManager {
        if (!SoundManager.instance) {
            throw new Error('SoundManager has not been initialized. Call SoundManager.init(scene) first.');
        }
        return SoundManager.instance;
    }

    private initSounds() {
        this.selectSound = this.scene.sound.add('selectSound', { loop: false, volume: 0.33 });
        this.selectBackSound = this.scene.sound.add('selectBackSound', { loop: false, volume: 0.33 });
        this.selectErrorSound = this.scene.sound.add('selectErrorSound', { loop: false, volume: 0.33 });
        this.achievementUnlockedSound = this.scene.sound.add('achievementUnlockedSound', { loop: false, volume: 0.33 });

        if (!SoundManager.backgroundMusic) {
            SoundManager.backgroundMusic = this.scene.sound.add('backgroundSound', { loop: true, volume: 0.33 });
        }
    }

    playBackgroundMusic(): void {
        if (SoundManager.backgroundMusic && !SoundManager.backgroundMusic.isPlaying) {
            SoundManager.backgroundMusic.play();
        }
    }

    stopBackgroundMusic(): void {
        if (SoundManager.backgroundMusic && SoundManager.backgroundMusic.isPlaying) {
            SoundManager.backgroundMusic.stop();
        }
    }

    playsSelectSound(): void {
        this.selectSound.play();
    }

    playSelectBackSound(): void {
        this.selectBackSound.play();
    }

    playSelectErrorSound(): void {
        this.selectErrorSound.play();
    }

    playAchievementUnlockedSound(): void {
        this.achievementUnlockedSound.play();
    }
    

    muteAll(): void {
        this.scene.sound.mute = true;
    }

    unmuteAll(): void {
        this.scene.sound.mute = false;
    }
}
