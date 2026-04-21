import GameState from "../models/GameState";

export default class FleetManagementScene extends Phaser.Scene {
    private state: GameState;

    constructor() {
        super('FleetManagementScene');
    }

    init(data: { state: GameState; }) {
        this.state = data.state;
    }

    create() {
        console.log(this.state)
    }
}