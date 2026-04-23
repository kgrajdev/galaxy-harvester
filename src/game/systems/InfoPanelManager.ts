import Planet from "../models/Planet";
import ColorScheme from "../utils/color-theme";

export default class InfoPanelManager {
    panelActive: boolean = false
    activePanel?: Phaser.GameObjects.Container;
    colors = new ColorScheme();

    constructor(
        private scene: Phaser.Scene,
    ){}


    buildPlanetDetails(planet: Planet){
        if (this.activePanel) {
            this.activePanel.destroy();
            this.panelActive = false;
        }
        this.panelActive = true;

        // === build the panel container
        const infoPanelContainer = this.scene.add.container(-this.scene.scale.width, 0).setDepth(1000);

        const infoPanelBg = this.scene.add.rectangle(0, 0, this.scene.scale.width, this.scene.scale.height, 0x000000)
            .setAlpha(0.90)
            .setOrigin(0)
            .setDepth(1001)
            .setInteractive();
        const infoPanelCloseBtn = this.scene.add.text(infoPanelBg.width-100, 50, `Close`, {
            fontFamily: 'KenneyFutureNarrow',
            fontSize: '25px',
            color: this.colors.get('themeLight'),
            fontStyle: 'bold',
            padding: { x: 8, y: 4 },
            backgroundColor: 'rgba(0,0,0,0.6)'
        })
            .setOrigin(0.5)
            .setInteractive({useHandCursor: true})
            .setDepth(1002);
        const infoPanelPlanetName = this.scene.add.text(infoPanelBg.width/2, 50, `${planet.name}`, {
            fontFamily: 'KenneyFutureNarrow',
            fontSize: '35px',
            color: '#ffffff',
            fontStyle: 'bold',
            padding: { x: 8, y: 4 },
            backgroundColor: 'rgba(0,0,0,0.6)'
        })
            .setOrigin(0.5)
            .setDepth(1002);

        infoPanelContainer.add([infoPanelBg, infoPanelCloseBtn, infoPanelPlanetName    ]);

        infoPanelCloseBtn
            .on('pointerdown', () => {
                // this.scene.game.events.emit('planetInfoPanelCloseClicked', infoPanelContainer);
                this.slidePanelOut(infoPanelContainer)
        })
            .on('pointerover', () => {
                infoPanelCloseBtn.setStyle({
                    color: this.colors.get('themePrimaryLight')
                })
        })
            .on('pointerout', () => {
                infoPanelCloseBtn.setStyle({
                    color: this.colors.get('themeLight')
                })
        });

        this.activePanel = infoPanelContainer;
        return infoPanelContainer;
    }

    slidePanelIn(infoPanelContainer: Phaser.GameObjects.Container){
        if (!infoPanelContainer) return;

        this.scene.tweens.add({
            targets: infoPanelContainer,
            x: 0,
            y: 0,
            duration: 150,
            ease: 'Linear',
            onComplete: () => {
                console.log('info panel opened');
            }
        });
    }

    slidePanelOut(infoPanelContainer: Phaser.GameObjects.Container){
        if (!infoPanelContainer) return;

        this.scene.tweens.add({
            targets: infoPanelContainer,
            x: -this.scene.scale.width,
            y: 0,
            duration: 150,
            ease: 'Linear',
            onComplete: () => {
                // cleanup after closing
                this.panelActive = false;
                infoPanelContainer.destroy();
                this.activePanel = undefined;
            }
        });
    }

}