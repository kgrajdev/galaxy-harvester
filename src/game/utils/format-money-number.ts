// utils/format-money.ts
class FormatMoneyNumber {
    format(value: number, fraction = 0) {
        if (value < 1e3) {
            return value.toFixed(fraction);
        } else if (value < 1e6) {
            return (value / 1e3).toFixed(2).replace(/\.0+$/, '') + 'K';
        } else if (value < 1e9) {
            return (value / 1e6).toFixed(1).replace(/\.0+$/, '') + 'M';
        } else if (value < 1e12) {
            return (value / 1e9).toFixed(1).replace(/\.0+$/, '') + 'B';
        } else if (value < 1e15) {
            return (value / 1e12).toFixed(1).replace(/\.0+$/, '') + 'T';
        } else if (value < 1e18) {
            return (value / 1e15).toFixed(1).replace(/\.0+$/, '') + 'Q';
        } else if (value < 1e21) {
            return (value / 1e18).toFixed(1).replace(/\.0+$/, '') + 'Qi';
        } else if (value < 1e24) {
            return (value / 1e21).toFixed(1).replace(/\.0+$/, '') + 'Sx';
        } else {
            return value.toExponential(2);
        }
    }
}

export default new FormatMoneyNumber();