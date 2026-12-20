import { Scope } from '@egret/runtime';
// Captured when the module loads: a `use` or `forget` that an application defined on one scope object is never
// consulted, and neither is a later change of the prototype.
const scopeUse = Scope.prototype.use;
const scopeForget = Scope.prototype.forget;
/** Gives a value to a scope, which owns it from then on and holds it until `leave`, or until the scope closes. */
export function holdIn(scope, value) {
    return Reflect.apply(scopeUse, scope, [value]);
}
/**
 * For the terminal path of a value given with `holdIn`, at the point where the value is marked terminal: its scope
 * stops holding it and stays its owner. Runs no cleanup and cannot fail; it does nothing when the scope has closed
 * or no longer holds the value.
 */
export function leave(scope, value) {
    Reflect.apply(scopeForget, scope, [value]);
}
