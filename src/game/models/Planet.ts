export default class Planet {
    id: string = '';
    name: string;
    x: number = 0;
    y: number = 0;
    scale: number = 0;
    radius: number = 0;
    baseIndex: number = 0;
    noiseIndex: number = 0;
    lightIndex: number = 0;
    resources: { id: string; name: string; value: number }[] = [];
    owned: boolean = false;
}