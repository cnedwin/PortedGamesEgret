# 流波雷渊 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the first chapter with three routes, thunder powers, a replayable boss battle and permanent loot.
**Architecture:** Offline simulation owns state. Egret renders the area near the camera. A session boundary leaves EGS optional.
**Tech Stack:** Egret 7.2.2, World3D, engine UI and audio, ES modules, Node tests, browser and phone.
**Spec:** [Design](../specs/2026-12-12-shanhai-design.md)

## Global Constraints
- Use a435f715, mobile landscape, 60 Hz rules, 100–150 ms buffer, 150 ms perfect dodge, radius limited to two screens.
- No server changes, gameplay requires no connection after assets load. Local save separated from future online identities.

## Review Focus
Lost touch during transitions, restoring a consumed reward, edge of fog, boss telegraph under flashes, world state across a disconnected room.

## Tasks
- [x] In Shanhai, pin vendor, test sim/level.mjs and game.mjs with node --test. Verify three routes, gate choice, win and saved rewards without a renderer.
- [x] Build environment.mjs and actors.mjs on the shared XZ layout. Inspect title and play frames, test near/far transitions and draw cost.
- [x] Bind main.mjs to HUD, controls, audio, effects and session. Test 30/60/120 Hz, reconnect and duplicate inputs with fake rooms. Validate the opt-in adapter against GameServer/client contracts.
- [x] Verify cold load, keyboard, touch, zoom, choices, win, retry and reload. Save browser evidence and close. Try physical devices with scoped teardown. Update bilingual documentation, showcase and QA results, rerun checks and commit only chapter files.

See [quality results](../../../Shanhai/QUALITY.md) for measured limits, device coverage and unresolved checks.
