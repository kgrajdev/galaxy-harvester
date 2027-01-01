import { Ship } from "../models/Ship";
import ShipManager from "../systems/ShipManager";
import { AUTOPILOT_COST, MAX_SHIPS, UPGRADE_COSTS } from "../utils/constants";
import { formatShipLabel } from "../utils/helpers";
import formatMoneyNumber from "../utils/format-money-number";
import ShipListScene from "./ShipListScene";

const UPGRADES = [
    { id: 'speed', label: 'Speed', level: 'speedLevel' },
    { id: 'storage', label: 'Storage', level: 'storageLevel' },
    { id: 'harvest', label: 'Harvest', level: 'harvestLevel' }
] as const;

export default class FleetManagementScene extends ShipListScene {
    protected readonly title = 'Fleet';
    protected readonly backScene = 'GameScene';
    protected readonly cardHeight = 250;

    constructor() {
        super('FleetManagementScene');
    }

    protected get itemCount() {
        return this.state.ships.length;
    }

    protected get heading() {
        return `${this.title} (${this.itemCount} / ${MAX_SHIPS})`;
    }

    protected createHeaderAction(right: number, y: number) {
        const compact = this.scale.width < 380;
        const label = compact ? 'Marketplace' : 'Ship Marketplace';
        this.navigationButton(right, y, label, 'ShipMarketplaceScene', compact ? 116 : 152, true);
    }

    protected createCard(width: number, index: number) {
        const ship: Ship = this.state.ships[index];
        const card = this.add.container();
        const background = this.add.rectangle(0, 0, width, this.cardHeight, this.colors.getHex('themeDark'))
            .setOrigin(0).setStrokeStyle(1, this.colors.getHex('themeTertiary'));
        const image = this.add.image(30, 29, `ship-${ship.typeId}`);
        image.setScale(32 / Math.max(image.width, image.height));

        const name = this.text(56, 29, formatShipLabel(ship.typeId, index), 18).setFontStyle('bold').setOrigin(0, 0.5);
        card.add([background, image, name]);

        for (const [row, upgrade] of UPGRADES.entries()) {
            const y = 68 + row * 38;
            const currentLevel = ship[upgrade.level];
            const cost = UPGRADE_COSTS[upgrade.id][currentLevel + 1];
            const label = this.text(12, y, `${upgrade.label} Lv ${currentLevel}`, 15).setOrigin(0, 0.5);
            card.add(label);

            if (cost === undefined) {
                card.add(this.text(width - 12, y, 'Max', 15, 'themeTertiaryLight').setOrigin(1, 0.5));
                continue;
            }

            card.add(this.paidAction(width, y, 'Upgrade', cost, () => {
                ship[upgrade.level] = currentLevel + 1;
                ShipManager.applyUpgrades(ship);
                // this.game.events.emit('notify', {
                //     title: 'Ship Upgraded!',
                //     message: `${upgrade.label} upgraded to Level ${ship[upgrade.level]}`
                // });
                this.game.events.emit('upgradePurchased');
            }));
        }

        const autopilotY = 182;
        card.add(this.text(12, autopilotY, 'Autopilot', 15).setOrigin(0, 0.5));
        if (ship.autoPilot) {
            card.add(this.text(width - 12, autopilotY, 'Enabled', 15, 'themeSuccessLight').setOrigin(1, 0.5));
        } else {
            card.add(this.paidAction(width, autopilotY, 'Buy', ship.autoPilotCost ?? AUTOPILOT_COST, () => {
                ship.autoPilot = true;
                // this.game.events.emit('notify', {
                //     title: 'Ship Upgraded!',
                //     message: `Autopilot enabled for ${ship.typeId}`
                // });
                this.game.events.emit('autopilotPurchased');
            }));
        }

        const scrap = this.text(12, 223, 'Scrap Ship', 15, 'themeSecondaryLight')
            .setPadding(0, 9).setOrigin(0, 0.5);
        this.bindAction(scrap, () => this.scrapShip(ship), { unavailable: this.itemCount <= 1 });
        return card.add(scrap);
    }

    private paidAction(width: number, y: number, label: string, cost: number, apply: () => void) {
        const canAfford = this.state.money >= cost;
        const button = this.text(width - 8, y, `${label} · $${formatMoneyNumber.format(cost)}`, 15,
            canAfford ? 'themePrimaryLight' : 'themeTertiaryLight')
            .setPadding(4, 8).setOrigin(1, 0.5);

        this.bindAction(button, () => {
            if (this.state.money < cost) {
                this.soundManager.playClickErrorSound();
                this.cameras.main.shake(100, 0.01);
                return;
            }

            this.state.money -= cost;
            apply();
            this.soundManager.playPurchasedSound();
            this.persist();
        }, { unavailable: !canAfford });

        return button;
    }

    private scrapShip(ship: Ship) {
        if (this.itemCount <= 1) {
            this.soundManager.playClickErrorSound();
            this.cameras.main.shake(100, 0.01);
            // this.game.events.emit('notify', {
            //     title: 'Error',
            //     message: 'Cannot scrap your last ship!'
            // });
            return;
        }

        this.state.ships = this.state.ships.filter(ownedShip => ownedShip.id !== ship.id);
        this.soundManager.playClickSound();
        // this.game.events.emit('notify', {
        //     title: 'Ship Scrapped!',
        //     message: `${ship.typeId} has been deleted`
        // });
        this.game.events.emit('shipScrapped');
        this.persist();
    }
}
