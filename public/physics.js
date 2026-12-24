// The little physics the figure needs: how a hand or a trunk is moved on purpose, free flight, and a kettlebell that swings like a pendulum.
// Units of the drawing (y down) and seconds. The figure is about 195 units tall; taken as 1.75 m, one unit is 9 mm.
export const G = 1090;

/** Take-off speed of a jump of the given height. */
export const speedFor = (height) => Math.sqrt(2 * G * height);
/** Seconds from take-off to the highest point, for a jump of the given height. The way down takes as long. */
export const airTime = (height) => Math.sqrt((2 * height) / G);
/** Seconds to get from rest to the speed of that jump (or, landing, back to rest) over the given distance, with an even force. */
export const pushTime = (height, distance) => (2 * distance) / speedFor(height);

/** 0 to 1 the way people move from rest to rest: with as little jerk as possible (Flash & Hogan 1985). Used for every movement that muscles control throughout. */
export const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return Math.min(1, k ** 3 * (10 - 15 * k + 6 * k * k)); };

/**
 * One cycle of a kettlebell swing, from the lowest point back to it. Only the hips do work: `shoulder(h)` is where they carry the
 * shoulder, h = 0 hinged to 1 upright, and from it the bell hangs as a pendulum that no other force moves.
 * It comes back to where it began only with a rhythm that fits, so these belong together (found by a search, for an arm from
 * -141° to -13°): period, up: seconds the hips take to stretch, hinge: when they start to go back, down: seconds that takes.
 * length: from the shoulder to the common centre of bell and arms. Returns { period, at(phase) → { h, arm } }, arm in degrees.
 */
export function pendulum(shoulder, { from, length, period, up, hinge, down }) {
  const N = 240, dt = period / N, e = 1e-3, deg = 180 / Math.PI;
  const hips = (t) => smooth(t / up) - smooth((t - hinge) / down);
  const at = (t) => shoulder(hips(t));
  const pull = (t, a) => { // a: angle from straight down, forwards positive
    const [p, q, r] = [at(t - e), at(t), at(t + e)], ax = (p[0] - 2 * q[0] + r[0]) / e ** 2, ay = (p[1] - 2 * q[1] + r[1]) / e ** 2;
    return -((G - ay) * Math.sin(a) + ax * Math.cos(a)) / length;
  };
  const start = (from + 90) / deg, angles = [start];
  for (let i = 0, a = start, w = 0; i < N; i++) { // Runge-Kutta-Nyström
    const t = i * dt, k1 = pull(t, a), k2 = pull(t + dt / 2, a + (w * dt) / 2 + (k1 * dt * dt) / 8), k3 = pull(t + dt, a + w * dt + (k2 * dt * dt) / 2);
    a += w * dt + (dt * dt * (k1 + 2 * k2)) / 6;
    w += (dt * (k1 + 4 * k2 + k3)) / 6;
    angles.push(a);
  }
  const left = angles[N] - start; // rounding, far below what can be seen
  return {
    period, left: left * deg,
    at(phase) {
      const x = (((phase % 1) + 1) % 1) * N, i = Math.floor(x), k = x - i, a = angles[i] + ((angles[i + 1] ?? start) - angles[i]) * k - (left * x) / N;
      return { h: hips((x / N) * period), arm: a * deg - 90 };
    },
  };
}
