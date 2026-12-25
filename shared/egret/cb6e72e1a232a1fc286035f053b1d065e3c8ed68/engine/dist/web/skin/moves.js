import { animate } from '@egret/engine';
/** The longest step in seconds: what moved while the page was hidden goes on from where it was. */
const LONGEST = 0.1;
/** The time that an interface goes by. */
export class Time {
    #game;
    #onError;
    #steps = new Set();
    #ticks;
    constructor(game, onError) {
        this.#game = game;
        this.#onError = onError;
    }
    /** Calls back in every frame, with the seconds since the last one, until it is stopped or throws. */
    follow(step) {
        this.#steps.add(step);
        this.#ticks ??= this.begin();
        return { stop: () => this.leave(step) };
    }
    leave(step) {
        this.#steps.delete(step);
        if (this.#steps.size > 0)
            return;
        this.#ticks?.dispose();
        this.#ticks = undefined;
    }
    /** Moves the numbers of something step after step, as `animate` of the engine does. */
    animate(target) {
        // It asks the engine for nothing but tweens. What a step took too long by counts for the next one, so that many steps,
        // and many rounds of them, take the time that was asked for.
        const over = { seconds: 0 }, engine = { createTween: (_, options) => this.tween(options, over) };
        return animate(engine, this.#game.scope, target);
    }
    tween({ durationSeconds, onUpdate, onComplete }, over) {
        let gone = over.seconds, move;
        over.seconds = 0;
        const go = () => {
            move = this.follow(seconds => {
                gone += seconds;
                const isOver = gone >= durationSeconds;
                if (isOver) {
                    move?.stop();
                    over.seconds = gone - durationSeconds;
                }
                onUpdate(isOver ? 1 : gone / durationSeconds);
                if (isOver)
                    onComplete?.();
            });
        }, hold = () => move?.stop();
        return { start: go, pause: hold, resume: go, dispose: hold };
    }
    step(seconds) {
        // What begins in this frame moves from the next one on.
        for (const step of [...this.#steps]) {
            if (!this.#steps.has(step))
                continue;
            try {
                step(Math.min(LONGEST, seconds));
            }
            catch (error) {
                // It would throw in every frame, and stop the clock of the game.
                this.leave(step);
                this.#onError(error);
            }
        }
    }
    begin() {
        const { engine, scope } = this.#game, { clock } = engine, ticks = clock.onTick(scope, ({ deltaSeconds }) => {
            // The scale is 0 if this very frame has stopped the game.
            this.step(deltaSeconds / (this.#game.timeScale || 1));
            return undefined;
        });
        // The clock of the engine stands still while the game is paused or held by a hit. The frames of the page go on; in a
        // host that has no page, menus wait with the game.
        if (typeof requestAnimationFrame !== 'function')
            return ticks;
        let tick = -1, taken, last = 0;
        const frame = (now) => {
            if (ticks.isDisposed)
                return;
            // A frame that `frameRate` leaves out is no standing still: its time is in the next step of the game. The loop of
            // a native host leaves none out, and has no count of its steps.
            const { loop } = this.#game.browser, steps = loop.frameRate !== undefined && loop.state === 'running' ? loop.snapshot?.().steps : undefined;
            if (steps === undefined || steps !== taken) {
                if (clock.tickId === tick)
                    this.step((now - last) / 1000);
                tick = clock.tickId;
                taken = steps;
                last = now;
            }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
        return ticks;
    }
}
/** Shows every share of a way, from 0 to 1, over some seconds, and tells when it has arrived. It ends with its part. */
export function run(part, seconds, easing, show, arrived) {
    const way = {
        get isDisposed() {
            return part.isDisposed;
        },
        get share() {
            return 0;
        },
        set share(share) {
            show(share);
        }
    }, motion = part.shared.time.animate(way).to({ share: 1 }, seconds, easing);
    if (arrived !== undefined)
        motion.onFinish(arrived);
    return motion.start();
}
/** Calls something back after some seconds, unless it is stopped or its part is gone by then. */
export const wait = (part, seconds, done) => run(part, seconds, 'linear', () => { }, done);
