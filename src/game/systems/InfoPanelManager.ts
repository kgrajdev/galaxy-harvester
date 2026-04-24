import Planet from "../models/Planet";
import ColorScheme from "../utils/color-theme";
import CursorManager from "./CursorManager";
import { getScale } from "../utils/scale";
import { RESOURCE_TYPES } from "../utils/constants";

export default class InfoPanelManager {
    panelActive: boolean = false;
    activePanel?: Phaser.GameObjects.Container;
    colors = new ColorScheme();

    constructor(
        private scene: Phaser.Scene,
    ) {}

    buildPlanetDetails(planet: Planet, cursorManager: CursorManager) {
        // === Cleanup existing panel
        if (this.activePanel) {
            this.activePanel.destroy();
            this.panelActive = false;
        }

        this.panelActive = true;

        const { width, height } = this.scene.scale;

        // === Container (off-screen for slide-in)
        const infoPanelContainer = this.scene.add
            .container(-width, 0)
            .setDepth(1000);

        // === Background
        const infoPanelBg = this.scene.add.rectangle(0, 0, width, height, 0x000000)
            .setAlpha(0.99)
            .setOrigin(0)
            .setInteractive();

        // === Close button
        const infoPanelCloseBtn = this.scene.add.text(width - 100, 50, 'Close', {
            fontFamily: 'KenneyFutureNarrow',
            fontSize: `${Math.round(30 * getScale(this.scene))}px`,
            color: this.colors.get('themeLight')
        })
            .setOrigin(0.5)
            .setInteractive({useHandCursor: false})
            .setDepth(1002);

        cursorManager.bindInteractive(infoPanelCloseBtn);

        // === Planet name
        const infoPanelPlanetName = this.scene.add.text(width / 2, 50, planet.name, {
            fontFamily: 'KenneyFutureNarrow',
            fontSize: `${Math.round(30 * getScale(this.scene))}px`,
            color: this.colors.get('themeLight'),
            padding: { x: 8, y: 4 },
        })
            .setOrigin(0.5)
            .setDepth(1002);

        // =============================
        // 🌍 RESOURCES SECTION
        // =============================

        const startY = 120;
        const lineHeight = 35;

        const header = this.scene.add.text(
            40,
            startY,
            'Resources',
            {
                fontFamily: 'KenneyFutureNarrow',
                fontSize: `${Math.round(24 * getScale(this.scene))}px`,
                color: this.colors.get('themePrimaryLight')
            }
        ).setOrigin(0);

        // Map + sort resources by value
        const resources = planet.resources
            .map((res: { id: any; }) => {
                const id = res.id;
                return RESOURCE_TYPES.find(r => r.id === id);
            })
            .filter(Boolean)
            .sort((a: any, b: any) => b!.value - a!.value);

        const resourceTexts: Phaser.GameObjects.GameObject[] = [];

        resources.forEach((resource: { name: string | string[]; value: any; }, index: number) => {
            if (!resource) return;

            const y = startY + 40 + (index * lineHeight);

            // === Name
            const nameText = this.scene.add.text(
                40,
                y,
                resource.name,
                {
                    fontFamily: 'KenneyFutureNarrow',
                    fontSize: `${Math.round(20 * getScale(this.scene))}px`,
                    color: this.colors.get('themeLight')
                }
            ).setOrigin(0);

            // === Value
            const valueText = this.scene.add.text(
                350,
                y,
                `Value: $${resource.value}`,
                {
                    fontFamily: 'KenneyFutureNarrow',
                    fontSize: `${Math.round(20 * getScale(this.scene))}px`,
                    color: this.colors.get('themeLight')
                }
            ).setOrigin(0);

            // // === Highlight best resource
            // if (index === 0) {
            //     nameText.setStyle({ fontStyle: 'bold' });
            //     valueText.setStyle({ color: '#ffff00' });
            // }

            resourceTexts.push(nameText, valueText);
        });

        // =============================
        // 📦 Assemble container
        // =============================

        infoPanelContainer.add([
            infoPanelBg,
            infoPanelPlanetName,
            infoPanelCloseBtn,
            header,
            ...resourceTexts
        ]);

        // =============================
        // ❌ Close interactions
        // =============================

        infoPanelCloseBtn
            .on('pointerdown', () => {
                this.slidePanelOut(infoPanelContainer);
            })
            .on('pointerover', () => {
                infoPanelCloseBtn.setStyle({
                    color: this.colors.get('themePrimaryLight')
                });
            })
            .on('pointerout', () => {
                infoPanelCloseBtn.setStyle({
                    color: this.colors.get('themeLight')
                });
            });

        this.activePanel = infoPanelContainer;
        return infoPanelContainer;
    }

    slidePanelIn(infoPanelContainer: Phaser.GameObjects.Container) {
        if (!infoPanelContainer) return;

        this.scene.tweens.add({
            targets: infoPanelContainer,
            x: 0,
            duration: 150,
            ease: 'Linear'
        });
    }

    slidePanelOut(infoPanelContainer: Phaser.GameObjects.Container) {
        if (!infoPanelContainer) return;

        this.scene.tweens.add({
            targets: infoPanelContainer,
            x: -this.scene.scale.width,
            duration: 150,
            ease: 'Linear',
            onComplete: () => {
                this.panelActive = false;
                infoPanelContainer.destroy();
                this.activePanel = undefined;
            }
        });
    }
}