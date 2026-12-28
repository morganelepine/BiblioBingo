type FanShape = {
    /** Horizontal distance between two neighbours. */
    step: number;
    /** Degrees between two neighbours. */
    angle: number;
    /** How fast the cards go down on each side of the middle one. */
    drop: number;
};

/** Where the card at `index` stands in a hand of `count`, from its middle. */
export function fanSlot(
    index: number,
    count: number,
    { step, angle, drop }: FanShape,
) {
    const offset = index - (count - 1) / 2;
    return {
        x: offset * step,
        y: offset * offset * drop,
        rotation: offset * angle,
    };
}
