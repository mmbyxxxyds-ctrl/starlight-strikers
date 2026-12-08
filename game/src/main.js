// Entry point: wires the canvas, the input, the sounds and the world together
// and runs the frame loop. With ?shot=1|2|3 it paints one frozen staged scene
// instead of playing, so screenshots are stable and repeatable.
import { CANVAS } from './config.js';
import { KeyboardInput } from './input.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const params = new URLSearchParams(window.location.search);
const shotNumber = Number(params.get('shot') || 0);
const staged = shotNumber >= 1 && shotNumber <= 3;

const input = new KeyboardInput();
const sounds = new SoundBank();
const renderer = new Renderer(canvas);
const world = staged ? stageShot(shotNumber) : new World();

let lastTime = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (!staged) {
    if (input.mutePressed) sounds.toggleMute();
    if (world.phase === 'title' && (input.wasPressed('Enter') || input.wasPressed(' '))) {
      sounds.unlock();
      world.startMatch();
      sounds.whistle('kickoff');
    }
    if (world.phase === 'fulltime' && input.restartPressed) {
      world.startMatch();
      sounds.whistle('kickoff');
    }
    world.update(dt, input, sounds);
    input.endFrame();
  }
  renderer.draw(world, elapsed, sounds.muted);
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => {
  sounds.unlock();
  if (!staged && world.phase === 'title') {
    world.startMatch();
    sounds.whistle('kickoff');
  }
});

window.addEventListener('keydown', () => sounds.unlock(), { once: true });
requestAnimationFrame(frame);
