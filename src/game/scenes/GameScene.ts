import { UI_FONT, getTextSize } from "../utils/typography";
import { Scene } from "phaser";
import { fadeInScene } from "../utils/scene-switcher";
import SoundManager from "../utils/sound-manager";
import GameState from "../models/GameState";
import { generateMap, layoutPlanets } from "../systems/GalaxyGenerator";
import SaveSystem from "../systems/SaveSystem";
import {
    GAME_DEBUG, INTRO_MESSAGE, MAX_SHIPS,
} from "../utils/constants";
import ColorScheme from "../utils/color-theme";
import {createCometField, createStarfield, formatShipLabel, openScene} from "../utils/helpers";
import StationPlacementSystem from "../systems/StationPlacementSystem";
import ShipManager from "../systems/ShipManager";
import ShipRenderer from "../systems/ShipRenderer";
import GoldenMeteor from "../systems/GoldenMeteor";
import PlayTimeTracker from "../systems/PlayTimeTracker";
import {Ship} from "../models/Ship";
import Planet from "../models/Planet";
import {showDebugSafeZone} from "../utils/debug";
import InfoPanelManager from "../systems/InfoPanelManager";
import formatMoneyNumber from "../utils/format-money-number";
import CursorManager from "../systems/CursorManager";
import { MENU_BUTTON_HEIGHT, createMenuButton, createMenuFrame } from "../utils/menu-button";
import {fitStationToPlayfield, getDockLayout} from "../utils/playfield-layout";
import { getAutopilotCashPerMinute } from "../utils/harvest-economy";

export class GameScene extends Scene {
    soundManager!: SoundManager;
    state!: GameState;
    saveSystem = new SaveSystem();
    cursorManager: CursorManager;
    colors = new ColorScheme();
    moneyText!: Phaser.GameObjects.Text;
    private cashFrame!: Phaser.GameObjects.Rectangle;
    private cashRateText!: Phaser.GameObjects.Text;
    private goldenMeteor!: GoldenMeteor;
    private playTime!: PlayTimeTracker;
    shipDetailText!: Phaser.GameObjects.Text;
    stationPlacement!: StationPlacementSystem;
    infoPanelManager!: InfoPanelManager;
    shipManager!: ShipManager;
    shipRenderer!: ShipRenderer;
    stationGlow?: Phaser.FX.Glow;
    private readonly planetParking = new Map<string, { planetId: string; slot: number }>();

    constructor() {
        super('GameScene');
    }

    create(): void {
        const { gameWidth, gameHeight } = fadeInScene(this);
        this.input.setTopOnly(true);
        this.state = this.registry.get('gameState');
        this.playTime = new PlayTimeTracker(this, this.state, this.saveSystem);
        this.cursorManager = new CursorManager(this);
        this.input.setDefaultCursor('url(assets/ui/pointer_scifi_a.png) 0 0, auto');

        // ===== SETUP SOUND =====
        this.soundManager = SoundManager.getInstance(this, this.state);
        this.soundManager.playBackgroundMusic();

        const savedStation = this.state.station;
        const savedPlanets = this.state.planets;
        this.state.station = savedStation && fitStationToPlayfield(this, savedStation);
        this.state.planets = layoutPlanets(this, savedPlanets.length ? savedPlanets : generateMap(), this.state.station);
        if (this.state.planets !== savedPlanets || this.state.station !== savedStation) {
            this.saveSystem.save(this.state);
        }

        // ===== DEBUG SAFE ZONE =====
        if (GAME_DEBUG) {
            showDebugSafeZone(this, gameWidth, gameHeight);
        }

        // ===== RENDER WORLD =====
        createStarfield(this, gameWidth, gameHeight);
        createCometField(this, gameWidth, gameHeight);
        this.renderPlanets();

        const buttonWidth = 64;
        const hudTop = 5;
        const navigation = [
            { caption: 'Menu', scene: 'MainMenuScene' },
            { caption: 'Fleet', scene: 'FleetManagementScene' }
        ];
        for (const [index, item] of navigation.entries()) {
            const y = hudTop + index * (MENU_BUTTON_HEIGHT + 6);
            const { button, hit } = createMenuButton(this, this.cursorManager, 12, y, buttonWidth, item.caption);
            button.setDepth(1000);
            hit.on('pointerdown', () => {
                this.soundManager.playClickSound();
                openScene(item.scene, this);
            });
        }

        // ===== SYSTEMS =====
        this.shipRenderer = new ShipRenderer(this);
        this.goldenMeteor = new GoldenMeteor(
            this, this.scene.get('UIScene'), this.cursorManager, amount => this.collectGoldGift(amount)
        );
        this.planetParking.clear();
        this.shipManager = new ShipManager(
            this.game,
            this.state,
            (id) => this.state.planets.find(p => p.id === id),
            () => this.state.station,
            (ship) => this.onShipStateChange(ship)
        );
        this.stationPlacement = new StationPlacementSystem(
            this,
            this.state,
            () => this.saveSystem.save(this.state),
            this.cursorManager,
        );
        if (!this.state.station) {
            this.showIntroOverlay(gameWidth, gameHeight);
        }
        this.stationPlacement.renderStation(this);

        // ==== initialise info panel
        this.infoPanelManager = new InfoPanelManager(
            this
        );

        this.shipDetailText = this.add.text(0, 0, '', {
            fontFamily: UI_FONT,
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { left: 10, right: 10, top: 15, bottom: 15 },
            fontSize: getTextSize(this, 15, 13)
        })
            .setOrigin(0, 0.5)
            .setVisible(false)
            .setDepth(1000);

        // ===== INITIALISE SHIPS (if station exists) =====
        if (this.state.station) {
            this.shipManager.spawnStarterShip();
            this.renderShips();
            for (const ship of this.state.ships) {
                if (ship.state !== 'harvesting') continue;
                const planet = this.state.planets.find(p => p.id === ship.targetPlanetId);
                if (planet) this.parkShipAtPlanet(ship, planet);
            }
        }
        this.shipManager.initializeShips(this.time.now);

        const hudCenter = gameWidth / 2;
        this.cashFrame = createMenuFrame(this, hudCenter, hudTop, 88)
            .setOrigin(0.5, 0)
            .setDepth(1000);
        this.moneyText = this.add.text(hudCenter, hudTop, '', {
            fontFamily: UI_FONT,
            align: 'center',
            fontSize: getTextSize(this, 25, 15),
            color: this.colors.get('themeLight')
        })
            .setOrigin(0.5)
            .setDepth(1000);
        this.cashRateText = this.add.text(hudCenter, hudTop, '', {
            fontFamily: UI_FONT,
            fontSize: getTextSize(this, 17, 12),
            color: this.colors.get('themeTertiaryLight')
        })
            .setOrigin(0.5, 0)
            .setDepth(1000)
            .setVisible(false);
        this.updateMoneyUI({ earned: 0, balance: this.state.money });

        this.game.events.on('moneyChanged', this.updateMoneyUI, this);
        this.events.on('stationPlaced', this.onStationPlaced, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.goldenMeteor.destroy();
            this.playTime.destroy();
            this.game.events.off('moneyChanged', this.updateMoneyUI, this);
            this.events.off('stationPlaced', this.onStationPlaced, this);
        });
        this.refreshCashRate();
        if (this.state.station) {
            this.goldenMeteor.start();
            this.playTime.start();
        }
    }

    private onStationPlaced() {
        this.shipManager.spawnStarterShip();
        this.renderShips();
        this.refreshCashRate();
        this.goldenMeteor.start();
        this.playTime.start();
    }

    private collectGoldGift(amount: number) {
        this.soundManager.playGoldMeteorSound();
        this.state.money += amount;
        this.state.goldGiftsCollected++;
        this.saveSystem.save(this.state);
        // this.game.events.emit('notify', {
        //     title: 'Gift of Gold',
        //     message: `Collected $${amount.toLocaleString('en-GB')}`
        // });
        this.game.events.emit('moneyChanged', { earned: amount, balance: this.state.money });
    }

    private refreshCashRate() {
        const hasAutopilot = this.state.ships.some(ship => ship.autoPilot);
        this.cashRateText.setVisible(hasAutopilot);
        if (hasAutopilot) {
            const rate = Math.floor(getAutopilotCashPerMinute(this.state));
            this.cashRateText.setText(`~$${rate.toLocaleString('en-GB')}/min`);
        }
        this.layoutCashDisplay();
        this.game.events.emit('playfieldReady');
    }

    private layoutCashDisplay() {
        const rateVisible = this.cashRateText.visible;
        const rateHeight = rateVisible ? this.cashRateText.height + 2 : 0;
        const rateWidth = rateVisible ? this.cashRateText.width : 0;
        const contentHeight = this.moneyText.height + rateHeight;
        const height = Math.max(MENU_BUTTON_HEIGHT, contentHeight + 12);
        const width = Math.max(88, Math.max(this.moneyText.width, rateWidth) + 24);
        this.cashFrame.setSize(width, height);

        const top = this.cashFrame.y + (height - contentHeight) / 2;
        this.moneyText.y = top + this.moneyText.height / 2;
        this.cashRateText.y = top + this.moneyText.height + 2;
    }

    updateMoneyUI(data: { earned: number; balance: number }) {
        if (!this.moneyText || !this.moneyText.scene) return;

        this.moneyText.setText(`$${formatMoneyNumber.format(data.balance)}`);
        this.layoutCashDisplay();

        if (data.earned > 0) {
            this.spawnMoneyText(data.earned);
        }
    }

    renderPlanets() {
        let planetGlow: Phaser.FX.Glow;

        this.state.planets.forEach(planet => {
            const container = this.add.container(planet.x, planet.y);

            const base = this.add.image(0, 0, `planet${planet.baseIndex}`)
                .setScale(planet.scale);

            const noise = this.add.image(0, 0, `noise${planet.noiseIndex}`)
                .setScale(planet.scale)
                .setBlendMode(Phaser.BlendModes.OVERLAY)
                .setAlpha(0.5);

            const light = this.add.image(0, 0, `light${planet.lightIndex}`)
                .setScale(planet.scale)
                .setBlendMode(Phaser.BlendModes.SOFT_LIGHT)
                .setAlpha(0.5);

            // LABEL
            const label = this.add.text(
                0,
                -planet.radius - 10,
                planet.name,
                {
                    fontFamily: UI_FONT,
                    fontSize: getTextSize(this, 15, 13),
                    color: this.colors.get('themeLight'),
                    fontStyle: 'bold',
                    padding: { x: 5, y: 5 },
                    backgroundColor: 'rgba(0,0,0,0.75)'
                }
            )
                .setAlpha(0)
                .setOrigin(0.5)
                .setDepth(10);

            container.add([base, noise, light, label]);
            base.setInteractive({useHandCursor: false})
            this.cursorManager.bindInteractive(base);
            base
                .on('pointerdown', () => {
                    this.soundManager.playClickSound();
                    this.onPlanetClicked(planet)
                })
                .on('pointerover', () => {
                    label.setAlpha(1)
                    planetGlow = base.postFX.addGlow(0xffffff, 5, 0, false);
                })
                .on('pointerout', () => {
                    label.setAlpha(0)
                    base.postFX.remove(planetGlow);
                });
        });
    }


    renderShips() {
        const station = this.state.station;
        if (!station) return;

        const { maxPerRow, spacingX, spacingY, offsetX } = getDockLayout(this);

        const dockedShips = this.state.ships.filter(
            ship => ship.state === 'idle' || ship.state === 'charging' || ship.state === 'selected'
        );

        dockedShips.forEach((ship, index) => {

            const row = Math.floor(index / maxPerRow);
            const col = index % maxPerRow;

            const baseX = station.x;
            const baseY = station.y;

            const xOffset = col * spacingX;
            const yOffset = row * spacingY;

            const sprite = this.shipRenderer.createDocked(
                ship,
                baseX + offsetX + xOffset,
                baseY + yOffset,
                this.cursorManager,
                (onShipClick) => this.toggleShip(onShipClick),
                (onShipOver) => this.shipOver(onShipOver),
                (onShipOut) => this.shipOut(onShipOut),
            );
            if (ship.state === 'selected') {
                sprite.setTint(this.colors.getHex('themeSecondaryLight'));
            }
        });
    }

    clearSelectedShip(exceptId?: string) {
        this.state.ships.forEach(s => {
            if (s.id !== exceptId && s.state === 'selected') {
                s.state = 'idle';

                const visuals = this.shipRenderer.getVisual(s.id);
                visuals?.docked?.clearTint();

                // optional: reset UI
                this.toggleShipDetails(s, false);
            }
        });
    }

    shipOver(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'idle' || ship.state === 'charging') {
            visuals?.docked?.setTint(this.colors.getHex('themeSecondaryDark'));
        }
    }
    shipOut(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'idle' || ship.state === 'charging') {
            visuals?.docked?.clearTint();
        }
    }
    toggleShip(ship: Ship) {
        const visuals = this.shipRenderer.getVisual(ship.id);
        if (ship.state === 'harvesting') return; // prevent from jump-starting travel when harvesting

        if (ship.state === 'selected') {
            this.soundManager.playClickSound();
            if (ship.autoPilot) {
                // restart charging
                ship.state = 'charging';
                ship.actionStart = this.time.now;
                ship.actionDuration = ship.rechargeTime;
                ship.progress = 0;
            } else {
                ship.state = 'idle';
            }

            visuals?.docked?.clearTint();
            this.toggleShipDetails(ship, false);

        } else {
            this.clearSelectedShip(ship.id);

            // interrupt charging
            if (ship.state === 'charging') {
                ship.progress = 0;
            }

            ship.state = 'selected';

            this.soundManager.playClickSound();
            visuals?.docked?.setTint(this.colors.getHex('themeSecondaryLight'));
            this.toggleShipDetails(ship, true);
        }
    }

    toggleShipDetails(ship: Ship, shown: boolean) {
        this.shipDetailText.setVisible(false);
        if (!shown) return;

        const fleetIndex = this.state.ships.findIndex(ownedShip => ownedShip.id === ship.id);
        const sprite = this.shipRenderer.getVisual(ship.id)?.docked;
        if (fleetIndex === -1 || !sprite) return;

        const label = this.shipDetailText.setText(formatShipLabel(ship.typeId, fleetIndex));
        const rightX = sprite.x + 25;
        const x = rightX + label.width <= this.scale.width
            ? rightX
            : Math.max(0, sprite.x - 25 - label.width);
        label.setPosition(x, sprite.y).setVisible(true);
    }

    onPlanetClicked(planet: Planet) {
        const ship = this.state.ships.find(s => s.state === 'selected');
        if (ship) {
            this.shipManager.sendShip(ship, planet, this.time.now);
        } else {
            const planetInfo = this.infoPanelManager.buildPlanetDetails(planet, this.cursorManager);
            this.infoPanelManager.slidePanelIn(planetInfo!);
        }
    }

    onShipStateChange(ship: Ship) {
        const station = this.state.station;
        if (!station) return;
        this.toggleShipDetails(ship, false);
        const planet = this.state.planets.find(p => p.id === ship.targetPlanetId);

        switch (ship.state) {
            case 'traveling':
                this.shipRenderer.removeDocked(ship);
                this.shipRenderer.createTravelShip(ship, station);
                break;

            case 'harvesting':
                if (!planet) return;
                this.shipRenderer.destroyTravel(ship);
                this.parkShipAtPlanet(ship, planet);
                break;

            case 'returning':
                this.planetParking.delete(ship.id);
                if (!planet) return;
                this.shipRenderer.removeDocked(ship);
                this.shipRenderer.createTravelShip(ship, planet);
                break;

            case 'idle':
            case 'charging':
                this.shipRenderer.destroyTravel(ship);

                this.renderShips();
                break;
        }
    }

    private parkShipAtPlanet(ship: Ship, planet: Planet) {
        const occupied = new Set<number>();
        for (const [shipId, parking] of this.planetParking) {
            if (shipId !== ship.id && parking.planetId === planet.id) occupied.add(parking.slot);
        }

        let slot = 0;
        while (occupied.has(slot)) slot++;
        this.planetParking.set(ship.id, { planetId: planet.id, slot });

        const { width, height } = this.scale;
        const { spacingX, spacingY } = getDockLayout(this);
        const columns = 3;
        const horizontalInset = 22;
        const firstX = Phaser.Math.Clamp(planet.x - spacingX, horizontalInset, width - horizontalInset - 2 * spacingX);
        const positions = [firstX, firstX + spacingX, firstX + 2 * spacingX];
        positions.sort((a, b) => Math.abs(a - planet.x) - Math.abs(b - planet.x));

        const row = Math.floor(slot / columns);
        const firstRowOffset = 32;
        const dockHeight = firstRowOffset + (Math.ceil(MAX_SHIPS / columns) - 1) * spacingY + 30;
        const spaceBelow = height - planet.y;
        const direction = spaceBelow < dockHeight && planet.y > spaceBelow ? -1 : 1;
        this.shipRenderer.createDocked(
            ship,
            positions[slot % columns],
            planet.y + direction * (firstRowOffset + row * spacingY),
            this.cursorManager,
            (onShipClick) => this.toggleShip(onShipClick),
            (onShipOver) => this.shipOver(onShipOver),
            (onShipOut) => this.shipOut(onShipOut),
        );
    }

    update(time: number) {
        this.playTime.tick(time);
        this.shipManager.update(time);

        const station = this.state.station;
        if (!station) return;

        this.state.ships.forEach(ship => {

            const planet = ship.targetPlanetId
                ? this.state.planets.find(p => p.id === ship.targetPlanetId)
                : null;

            if (ship.state === 'traveling' && planet) {
                this.shipRenderer.updateTravel(ship, station, planet);
            }

            if (ship.state === 'returning' && planet) {
                this.shipRenderer.updateTravel(ship, planet, station);
            }

            // ALWAYS allow bar updates
            if (ship.state === 'harvesting' || ship.state === 'charging') {
                this.shipRenderer.updateBar(ship);
            }
        });

        if (this.stationGlow) {
            const t = this.time.now * 0.003;

            // smooth sine pulse
            const strength = 1 + Math.sin(t) * 0.5;

            this.stationGlow.outerStrength = strength;
            this.stationGlow.innerStrength = strength * 0.3;
        }

    }

    spawnMoneyText(amount: number) {
        const x = this.moneyText.x;
        const endY = this.cashFrame.y + this.cashFrame.height + 14;

        const text = this.add.text(x, endY + 60, `+${formatMoneyNumber.format(amount)}`, {
            fontFamily: UI_FONT,
            fontSize: getTextSize(this, 30, 16),
            color: this.colors.get('themeSecondaryLight')
        })
            .setOrigin(0.5)
            .setDepth(999);

        this.tweens.add({
            targets: text,
            y: endY,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => text.destroy()
        });
    }
    showIntroOverlay(gameWidth: number, gameHeight: number) {

        const bg = this.add.rectangle(0, 0, gameWidth, gameHeight, 0x000000, 0.88)
            .setInteractive()
            .setOrigin(0)
            .setDepth(10000);

        const panel = this.add.rectangle(gameWidth / 2, gameHeight / 2, Math.min(gameWidth - 24, Math.max(280, gameWidth * 0.66)), gameHeight * 0.75, 0x000000, 0.99)
            .setStrokeStyle(2, 0xffffff)
            .setOrigin(0.5)
            .setDepth(10001);

        const text = this.add.text(gameWidth / 2, gameHeight / 2 - Math.min(40, panel.height * 0.14),
            INTRO_MESSAGE,
            {
                fontFamily: UI_FONT,
                fontSize: getTextSize(this, 25, 15),
                align: 'center',
                color: this.colors.get('themeLight'),
                wordWrap: { width: panel.width-30 }
            }
        ).setOrigin(0.5).setDepth(10002);

        const button = this.add.text(gameWidth / 2, gameHeight / 2 + panel.height * 0.36,
            '[ Begin ]',
            {
                fontFamily: UI_FONT,
                fontSize: getTextSize(this, 30, 16),
                color: this.colors.get('themeLight')
            }
        )
            .setOrigin(0.5)
            .setDepth(10002)
            .setInteractive({ useHandCursor: false });
        this.cursorManager.bindInteractive(button);

        button.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            const touchPlacement = pointer.wasTouch;
            bg.destroy();
            panel.destroy();
            text.destroy();
            button.destroy();
            this.soundManager.playClickSound();

            // 👉 NOW enable placement
            this.time.delayedCall(100, () => {
                this.stationPlacement.enableStationPlacement(touchPlacement);
            });
        })
            .on('pointerover', () => {
                button.setStyle({
                color: this.colors.get('themePrimaryLight')
            });
        })
            .on('pointerout', () => {
                button.setStyle({
                    color: this.colors.get('themeLight')
                });
            });
    }
}