import Phaser from 'phaser';
import GameState from "../models/GameState";
import SaveSystem from "../systems/SaveSystem";

export default class SoundManager {
    private static instance: SoundManager;

    scene: Phaser.Scene;
    gameState: GameState;

    clickSound!: Phaser.Sound.BaseSound;
    clickErrorSound!: Phaser.Sound.BaseSound;
    clickBackSound!: Phaser.Sound.BaseSound;
    purchasedSound!: Phaser.Sound.BaseSound;
    goldMeteorSound!: Phaser.Sound.BaseSound;
    achievementUnlockedSound!: Phaser.Sound.BaseSound;
    bgMusic!: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
    saveSystem = new SaveSystem();

    private constructor(scene: Phaser.Scene, gameState: GameState) {
        this.scene = scene;
        this.gameState = gameState;

        this.clickSound = this.scene.sound.add('selectSound');
        this.clickErrorSound = this.scene.sound.add('selectErrorSound');
        this.clickBackSound = this.scene.sound.add('selectBackSound');
        this.purchasedSound = this.scene.sound.add('purchasedSound');
        this.goldMeteorSound = this.scene.sound.add('goldMeteorSound');
        this.achievementUnlockedSound = this.scene.sound.add('achievementUnlockedSound');

        this.bgMusic = (this.scene.sound.get('bgMusic') as Phaser.Sound.WebAudioSound)
            || this.scene.sound.add('bgMusic', {
                loop: true,
                volume: this.gameState.gameSettings.bgMusicVolume
            }) as Phaser.Sound.WebAudioSound;
    }

    static getInstance(scene: Phaser.Scene, gameState: GameState) {
        if (!SoundManager.instance) {
            SoundManager.instance = new SoundManager(scene, gameState);
        } else {
            SoundManager.instance.scene = scene;
            if (SoundManager.instance.gameState !== gameState) {
                SoundManager.instance.gameState = gameState;
                SoundManager.instance.bgMusic.volume = gameState.gameSettings.bgMusicVolume;
                if (!gameState.gameSettings.isBgMusicOn && SoundManager.instance.bgMusic.isPlaying) {
                    SoundManager.instance.bgMusic.stop();
                }
            }
        }
        return SoundManager.instance;
    }

    // ===== MUSIC =====
    playBackgroundMusic() {
        if (this.gameState.gameSettings.isBgMusicOn && !this.bgMusic.isPlaying) {
            this.bgMusic.play();
        }
    }

    setMusicEnabled(on: boolean) {
        this.gameState.gameSettings.isBgMusicOn = on;

        if (on) {
            this.playBackgroundMusic();
        } else {
            this.bgMusic.stop();
        }

        this.saveSystem.save(this.gameState);
    }

    // ===== SFX =====
    playClickSound() {
        if (!this.gameState.gameSettings.isSoundEffectsOn) return;
        this.clickSound.play();
    }
    playClickErrorSound() {
        if (!this.gameState.gameSettings.isSoundEffectsOn) return;
        this.clickErrorSound.play();
    }
    playClickBackSound() {
        if (!this.gameState.gameSettings.isSoundEffectsOn) return;
        this.clickBackSound.play();
    }
    playPurchasedSound() {
        if (!this.gameState.gameSettings.isSoundEffectsOn) return;
        this.purchasedSound.play();
    }
    playGoldMeteorSound() {
        if (!this.gameState.gameSettings.isSoundEffectsOn) return;
        this.goldMeteorSound.play();
    }
    playAchievementUnlockedSound() {
        if (!this.gameState.gameSettings.isSoundEffectsOn) return;
        this.achievementUnlockedSound.play();
    }

    setSoundEffectsEnabled(on: boolean) {
        this.gameState.gameSettings.isSoundEffectsOn = on;
        this.saveSystem.save(this.gameState);
    }

    setMusicVolume(volume: number) {
        const clamped = Phaser.Math.Clamp(volume, 0, 1);

        this.gameState.gameSettings.bgMusicVolume = clamped;

        if (this.bgMusic) {
            this.bgMusic.volume = clamped;
        }

        this.saveSystem.save(this.gameState);
    }

    getMusicVolume() {
        return this.gameState.gameSettings.bgMusicVolume;
    }
}
