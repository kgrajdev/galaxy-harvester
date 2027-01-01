import Phaser from 'phaser';
import { Ship } from "../models/Ship";
import { AUTOPILOT_COST, MAX_SHIPS, SHIP_TYPES } from "../utils/constants";
import ShipListScene from "./ShipListScene";

export default class ShipMarketplaceScene extends ShipListScene {
    protected readonly title = 'Ship Marketplace';
    protected readonly backScene = 'FleetManagementScene';
    protected readonly cardHeight = 144;

    constructor() {
        super('ShipMarketplaceScene');
    }

    protected get itemCount() {
        return SHIP_TYPES.length;
    }

    protected createCard(width: number, index: number) {
        const type = SHIP_TYPES[index];
        const card = this.add.container();
        const background = this.add.rectangle(0, 0, width, this.cardHeight, this.colors.getHex('themeDark'))
            .setOrigin(0).setStrokeStyle(1, this.colors.getHex('themeTertiary'));
        const image = this.add.image(32, 32, `ship-${type.id}`);
        image.setScale(36 / Math.max(image.width, image.height));

        const name = this.text(62, 16, type.name, 18).setFontStyle('bold');
        const description = this.text(62, 43, type.description, 15, 'themeTertiaryLight')
            .setWordWrapWidth(width - 74);
        const isFull = this.state.ships.length >= MAX_SHIPS;
        const canAfford = this.state.money >= type.cost;
        const price = `$${type.cost.toLocaleString('en-GB')}`;
        const buy = this.text(width - 12, this.cardHeight - 10, isFull ? `${price} · Fleet full` : `Buy · ${price}`, 16,
            isFull || !canAfford ? 'themeTertiaryLight' : 'themePrimaryLight')
            .setPadding(10, 10).setOrigin(1, 1);
        if (!isFull) {
            this.bindAction(buy, () => this.purchase(type), { unavailable: !canAfford });
        } else {
            buy.setAlpha(0.5);
        }

        return card.add([background, image, name, description, buy]);
    }

    private purchase(type: typeof SHIP_TYPES[number]) {
        if (this.state.ships.length >= MAX_SHIPS || this.state.money < type.cost) {
            this.soundManager.playClickErrorSound();
            this.cameras.main.shake(100, 0.01);
            return;
        }

        const ship: Ship = {
            id: Phaser.Utils.String.UUID(),
            typeId: type.id,
            state: 'idle',
            targetPlanetId: null,
            speed: type.speed,
            capacity: type.storage,
            harvestRate: type.harvestRate,
            speedLevel: 0,
            storageLevel: 0,
            harvestLevel: 0,
            progress: 0,
            cargo: 0,
            actionStart: 0,
            actionDuration: 0,
            autoPilot: false,
            autoPilotCost: AUTOPILOT_COST * (1 + this.state.ships.length * 0.25),
            rechargeTime: type.rechargeTime
        };

        this.state.money -= type.cost;
        this.state.ships.push(ship);
        this.soundManager.playPurchasedSound();
        // this.game.events.emit('notify', {
        //     title: 'Ship Purchased!',
        //     message: `${type.name} added to fleet`
        // });
        this.game.events.emit('shipPurchased');
        this.persist();
    }
}
