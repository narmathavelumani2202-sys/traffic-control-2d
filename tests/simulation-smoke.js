const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
const windowHandlers = new Map();
const elements = new Map();
const savedValues = new Map();

function createElement(id) {
  const classes = new Set();
  return {
    id,
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      contains: (name) => classes.has(name),
      toggle(name, force) {
        const next = force === undefined ? !classes.has(name) : Boolean(force);
        if (next) classes.add(name);
        else classes.delete(name);
        return next;
      },
    },
    dataset: {},
    style: {},
    addEventListener() {},
    setAttribute() {},
    getAttribute() { return null; },
    getBoundingClientRect() { return { left: 0, top: 0 }; },
    getContext() { return {}; },
    width: 0,
    height: 0,
    textContent: "",
    innerHTML: "",
    disabled: false,
  };
}

const document = {
  documentElement: createElement("html"),
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, createElement(id));
    return elements.get(id);
  },
  querySelectorAll() { return []; },
};

const window = {
  addEventListener(type, handler) {
    windowHandlers.set(type, handler);
  },
  innerWidth: 1280,
  innerHeight: 800,
  devicePixelRatio: 1,
};

const math = Object.create(Math);
const sandbox = {
  window,
  document,
  localStorage: {
    getItem(key) { return savedValues.get(key) || null; },
    setItem(key, value) { savedValues.set(key, String(value)); },
  },
  performance: { now: () => 0 },
  requestAnimationFrame: () => 1,
  Math: math,
};

vm.runInNewContext(source, sandbox, { filename: "script.js" });
windowHandlers.get("DOMContentLoaded")();
const game = window.__crossflow;
game.sound.setMuted(true);

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pointOnPath(pathData, distance) {
  const points = pathData.pts;
  if (distance <= 0) return points[0];
  const last = points[points.length - 1];
  if (distance >= last.s) return last;

  let low = 0;
  let high = points.length - 1;
  while (low + 1 < high) {
    const middle = (low + high) >> 1;
    if (points[middle].s <= distance) low = middle;
    else high = middle;
  }

  const start = points[low];
  const end = points[high];
  const ratio = (distance - start.s) / (end.s - start.s || 1);
  return {
    x: start.x + (end.x - start.x) * ratio,
    y: start.y + (end.y - start.y) * ratio,
  };
}

function resetGame(mapId) {
  game.sound.setMuted(true);
  game.selectedMap = mapId;
  game.startGame();
}

function testSignalHotkeys() {
  const keydown = windowHandlers.get("keydown");
  for (const mapId of ["level1", "level2"]) {
    resetGame(mapId);
    const signals = Array.from(game.signalMap.values());
    for (const expected of signals) {
      for (const signal of signals) {
        signal.state = "red";
        signal.targetState = "red";
        signal.yellowTimer = 0;
        signal.pendingGreenTimer = 0;
      }

      keydown({
        repeat: false,
        key: expected.keyCode,
        code: `Key${expected.keyCode.toUpperCase()}`,
        preventDefault() {},
      });
      assert.equal(game.signalMap.get(expected.id).state, "green", `${mapId} signal ${expected.id}`);
      assert.ok(
        signals.filter((signal) => signal.id !== expected.id).every((signal) => signal.state === "red"),
        `${mapId} hotkey should change only its mapped signal`
      );
    }
  }
  console.log("PASS signal hotkeys (12 controls across both levels)");
}

function testRedStopAndGreenRelease() {
  for (const mapId of ["level1", "level2"]) {
    resetGame(mapId);
    for (const signal of game.signalMap.values()) {
      signal.state = "red";
      signal.targetState = "red";
      signal.yellowTimer = 0;
      signal.pendingGreenTimer = 0;
    }
    assert.equal(game.spawnVehicle(false), true, `${mapId} test vehicle spawn`);

    const vehicle = game.vehicles[0];
    vehicle.type = "sedan";
    vehicle.maxSpeed = Math.min(vehicle.maxSpeed, 70);
    vehicle.speed = vehicle.maxSpeed;
    vehicle.patience = 9999;
    vehicle.honked = true;
    vehicle.s = vehicle.route.stopS - vehicle.halfL - 4 - 100;

    const initial = pointOnPath(vehicle.route.path, vehicle.s);
    vehicle.x = initial.x;
    vehicle.y = initial.y;
    vehicle.prevX = initial.x;
    vehicle.prevY = initial.y;

    for (let frame = 0; frame < 240; frame++) game.updateVehicles(0.05, false);
    const distanceToStop = vehicle.route.stopS - vehicle.halfL - 4 - vehicle.s;
    assert.equal(vehicle.hasEntered, false, `${mapId} must wait at red`);
    assert.ok(vehicle.speed < 1, `${mapId} vehicle must stop at red`);
    assert.ok(distanceToStop >= -8, `${mapId} vehicle must not cross the red stop tolerance`);

    const signal = game.signalMap.get(vehicle.signalId);
    signal.state = "green";
    signal.targetState = "green";
    for (let frame = 0; frame < 200 && !vehicle.hasEntered; frame++) {
      game.updateVehicles(0.05, false);
    }
    assert.equal(vehicle.hasEntered, true, `${mapId} vehicle must proceed on green`);
    assert.equal(game.lives, 3, `${mapId} signal test must not lose a life`);
  }
  console.log("PASS red-light stopping and green-light release (both levels)");
}

function testSeededLevel(mapId, seed) {
  const originalRandom = math.random;
  math.random = seededRandom(seed);
  try {
    resetGame(mapId);
    let nextSignalSwap = 6;
    let steps = 0;
    let routeChecks = 0;
    const target = mapId === "level1" ? 10 : 20;
    const timeLimit = mapId === "level1" ? 180 : 240;

    while (game.mode === "playing" && game.elapsed < timeLimit && steps < timeLimit * 20) {
      if (game.elapsed >= nextSignalSwap) {
        game.swapAllAxes(true);
        nextSignalSwap += 6;
      }
      game.updateGame(0.05);
      steps++;

      if (steps % 10 !== 0) continue;
      for (const vehicle of game.vehicles) {
        if (vehicle.crashed) continue;
        assert.ok(Number.isFinite(vehicle.x) && Number.isFinite(vehicle.y), `${mapId} finite vehicle position`);
        assert.ok(Number.isFinite(vehicle.s) && vehicle.route && vehicle.route.path, `${mapId} valid route`);
        const expected = pointOnPath(vehicle.route.path, vehicle.s);
        assert.ok(
          Math.hypot(vehicle.x - expected.x, vehicle.y - expected.y) <= 0.05,
          `${mapId} vehicle stays on its route`
        );
        routeChecks++;
      }

      for (const junction of game.map.junctions) {
        const signals = junction.signals;
        const verticalGreen = signals.N.state === "green" || signals.S.state === "green";
        const horizontalGreen = signals.E.state === "green" || signals.W.state === "green";
        assert.ok(!(verticalGreen && horizontalGreen), `${mapId} conflicting green signals`);
      }
    }

    assert.equal(game.dom.goTag.textContent, "LEVEL COMPLETE", `${mapId} seeded objective`);
    assert.equal(game.passed, target, `${mapId} cleared target`);
    assert.ok(game.lives > 0, `${mapId} completed with lives remaining`);
    assert.ok(routeChecks > 0, `${mapId} route movement was exercised`);
    return routeChecks;
  } finally {
    math.random = originalRandom;
  }
}

function testSweptCollisions(mapId) {
  resetGame(mapId);
  game.lives = 3;

  const vehicle = (x, y, prevX, prevY, angle) => ({
    x,
    y,
    prevX,
    prevY,
    angle,
    prevAngle: angle,
    hitHalfL: 18,
    hitHalfW: 8,
    speed: 72,
    decel: 180,
    crashed: false,
    crashTimer: 0,
  });

  const farA = vehicle(0, 0, 0, 0, 0);
  const farB = vehicle(120, 0, 120, 0, 0);
  game.vehicles = [farA, farB];
  game.checkCollisions();
  assert.equal(farA.crashed || farB.crashed, false, `${mapId} no false collision`);
  assert.equal(game.lives, 3, `${mapId} no false life loss`);

  const vertical = vehicle(0, 70, 0, -70, Math.PI / 2);
  const horizontal = vehicle(70, 0, -70, 0, 0);
  game.vehicles = [vertical, horizontal];
  game.checkCollisions();
  assert.ok(vertical.crashed && horizontal.crashed, `${mapId} swept crossing collision`);
  assert.equal(vertical.speed, 0);
  assert.equal(horizontal.speed, 0);
  assert.equal(game.lives, 2, `${mapId} one life lost per collision`);
  assert.equal(game.skids.length, 2);
  assert.equal(game.particles.length, 26);

  for (let frame = 0; frame < 34; frame++) game.updateVehicles(0.05, false);
  assert.equal(game.vehicles.length, 0, `${mapId} crashed vehicles are removed`);
  assert.equal(game.passed, 0, `${mapId} crashed vehicles are not scored as cleared`);
}

testSignalHotkeys();
testRedStopAndGreenRelease();

let totalRouteChecks = 0;
for (const mapId of ["level1", "level2"]) {
  for (const seed of [13, 29, 61, 12345, 72402]) {
    totalRouteChecks += testSeededLevel(mapId, seed);
  }
}
console.log(`PASS seeded level objectives (5 runs per level; ${totalRouteChecks} route-position checks)`);

testSweptCollisions("level1");
testSweptCollisions("level2");
console.log("PASS collision detection, life loss, debris, and cleanup (both levels)");
