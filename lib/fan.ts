type FanShape = {
    /** Horizontal distance between two neighbours. */
    step: number;
    /** Degrees between two neighbours. */
    angle: number;
    /** How fast the cards go down on each side of the middle one. */
    drop: number;
};

/** The widest step, up to `maxStep`, that keeps a hand of `count` cards within `room`:
 * tilted, the outer cards take more width than when upright. */
export function fittingStep(
    count: number,
    room: number,
    card: { width: number; height: number },
    { angle, maxStep }: { angle: number; maxStep: number },
): number {
    if (count < 2) return maxStep;
    const tilt = (((count - 1) / 2) * angle * Math.PI) / 180;
    const tiltedWidth =
        card.width * Math.cos(tilt) + card.height * Math.sin(tilt);
    return Math.min(maxStep, (room - tiltedWidth) / (count - 1));
}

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
