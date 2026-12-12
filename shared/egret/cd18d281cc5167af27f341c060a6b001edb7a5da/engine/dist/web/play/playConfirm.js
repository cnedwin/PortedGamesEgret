// SPDX-License-Identifier: Apache-2.0
// Preserve the existing browser module through the stable shared UI facade.
import { gameViewRuntime } from '@egret/engine/ui';
export const prepareConfirmCopy = gameViewRuntime.prepareConfirmCopy;
export const planConfirmLayout = gameViewRuntime.planConfirmLayout;
