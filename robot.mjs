// The robot, shared by the page (script.js) and the terminal version
// (terminal/build.mjs), so both drive exactly the same way.
//
// A differential drive running a move-to-point controller, the same shape as
// Wipeout-Core's: PID on distance for forward speed, PD on heading for turning.
// The motors don't respond instantly (lag), which is what makes it roll past
// the point and come back, like a real drivetrain. Units: inches, seconds, radians.

export const FIELD = 144; // six 24 in tiles
export const START = { x: 12, y: 132, theta: -Math.PI / 2 }; // bottom-left tile, facing up-field
export const DT = 1 / 240; // fixed physics step, so every run of the same route is identical
export const DEFAULTS = Object.freeze({ kP: 3.2, kI: 0.08, kD: 0.12, turnP: 7, turnD: 0.35, lag: 0.26 });
const LIMITS = { speed: 58, turn: 6.5 }; // in/s, rad/s
const SETTLE = { distance: 0.6, speed: 1.2, turn: 0.05 };

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, m) => Math.max(-m, Math.min(m, v));

export function createRobot(start = START) {
  const gains = { ...DEFAULTS };
  const pose = { ...start };
  const wheel = { v: 0, w: 0 };
  let target = null, pid = null, approach = null;
  let overshoot = 0, dist = 0, heading = 0;

  function retarget(next) {
    target = next;
    pid = { sum: 0, lastDist: null, lastTurn: null };
    // overshoot is measured along the line it set off on: how far past the point it rolls
    const ax = next.x - pose.x, ay = next.y - pose.y, an = Math.hypot(ax, ay) || 1;
    approach = { x: ax / an, y: ay / an };
    overshoot = 0;
    dist = Math.hypot(ax, ay); // so it doesn't count as settled before it has moved
  }

  function step() {
    const dx = target.x - pose.x, dy = target.y - pose.y;
    dist = Math.hypot(dx, dy);
    heading = wrap(Math.atan2(dy, dx) - pose.theta);
    // If the waypoint is behind it, drive there backwards instead of turning round.
    let dir = 1;
    if (Math.abs(heading) > Math.PI / 2) { dir = -1; heading = wrap(heading + Math.PI); }

    pid.sum = clamp(pid.sum + dist * DT, 40); // capped so it can't wind up
    const dDist = pid.lastDist === null ? 0 : (dist - pid.lastDist) / DT;
    pid.lastDist = dist;
    const v = clamp(gains.kP * dist + gains.kI * pid.sum + gains.kD * dDist, LIMITS.speed) * Math.max(0, Math.cos(heading)) * dir;

    const dTurn = pid.lastTurn === null ? 0 : wrap(heading - pid.lastTurn) / DT;
    pid.lastTurn = heading;
    // Close in, the heading to the point swings wildly: stop steering and roll in.
    const w = dist < 2 ? 0 : clamp(gains.turnP * heading + gains.turnD * dTurn, LIMITS.turn);

    const k = 1 - Math.exp(-DT / Math.max(0.02, gains.lag));
    wheel.v += (v - wheel.v) * k;
    wheel.w += (w - wheel.w) * k;
    pose.theta = wrap(pose.theta + wheel.w * DT);
    pose.x += wheel.v * Math.cos(pose.theta) * DT;
    pose.y += wheel.v * Math.sin(pose.theta) * DT;

    overshoot = Math.max(overshoot, -(dx * approach.x + dy * approach.y));
    // a bad tune can blow it up; put it back on the field rather than lose it
    if (!Number.isFinite(pose.x + pose.y + pose.theta + wheel.v + wheel.w)) {
      Object.assign(pose, START); wheel.v = wheel.w = 0; retarget(target);
    }
  }

  const settled = () => dist < SETTLE.distance && Math.abs(wheel.v) < SETTLE.speed && Math.abs(wheel.w) < SETTLE.turn;

  return {
    pose, wheel, gains, retarget, step, settled,
    get target() { return target; },
    get dist() { return dist; },
    get heading() { return heading; },
    get overshoot() { return overshoot; },
    reset() { Object.assign(gains, DEFAULTS); },
    teleport(p) { Object.assign(pose, p); wheel.v = wheel.w = 0; },
  };
}
