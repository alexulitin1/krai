// Звук (audio.js) без браузера: WebAudio подменён заглушкой, считаем, сколько осцилляторов запущено.
// Ревью раунда 6: потолок звуков работы (HIT_CAP, П5) не должен глушить звон оплаты духа и должен сбрасываться при пересборке контекста.
// Запуск: node tests/audio.test.mjs
import assert from 'node:assert/strict';

let passed = 0, failed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); } };

// ---- заглушка WebAudio: любой узел - вызываемый объект, у которого есть всё (connect, gain.value, frequency.setValueAtTime...)
const any = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k in t ? t[k] : (t[k] = any())),
  apply: () => any(), set: (t, k, v) => { t[k] = v; return true; },
});
let osc = 0;
const contexts = [];
class FakeAC {
  constructor() { this.state = 'running'; this.sampleRate = 4000; this.t = 0; this.destination = any(); contexts.push(this); }
  get currentTime() { return this.t; }
  createOscillator() { osc++; return any(); }
  createBuffer(c, len) { const d = new Float32Array(len); return { getChannelData: () => d, length: len, numberOfChannels: c }; }
  resume() { return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}
for (const k of ['createGain', 'createBiquadFilter', 'createBufferSource', 'createConvolver', 'createDelay', 'createDynamicsCompressor', 'createAnalyser', 'createStereoPanner', 'createWaveShaper']) FakeAC.prototype[k] = function () { return any(); };
const listeners = {};
const target = { addEventListener: (t, f) => { (listeners[t] || (listeners[t] = [])).push(f); }, removeEventListener() {} };
globalThis.window = Object.assign(target, { AudioContext: FakeAC, matchMedia: () => ({ matches: false }), screen: { width: 1280, height: 800 } });
globalThis.document = Object.assign({ visibilityState: 'visible' }, { addEventListener: target.addEventListener });
const realSI = globalThis.setInterval; globalThis.setInterval = () => 0;   // pump по таймеру не нужен
const { createAudio } = await import('../src/audio.js');
globalThis.setInterval = realSI;

const a = createAudio(); a.setOn(true);
const ac = () => contexts[contexts.length - 1];
// слушатель над точкой (0, 0), камера близко - звуки у (0, 0) слышны
const lis = { x: 0, z: 0, dist: 8, ndc: () => [0, 0] };
a.frame(0.016, lis, { eve: 0, ready: [false, false, false], spots: [], regs: [], cult: null, fire: true, forestE: true, forestW: true, pond: true, village: true });
const plays = (name, n) => { const o0 = osc; for (let i = 0; i < n; i++) a.at(name, 0, 0); return osc - o0; };

test('П5: звон удара работника (tinkW) - не больше 3 за секунду по сцене', () => {
  const one = plays('tinkW', 1); assert.ok(one > 0, 'звук есть');
  ac().t += 0.01; const more = plays('tinkW', 5);
  assert.equal(more, one * 2, 'из следующих пяти прозвучали два (всего 3 за секунду)');
  ac().t += 1.2; assert.equal(plays('tinkW', 1), one, 'через секунду снова звучит');
});
test('ревью раунда 6: звон оплаты духа (tink) потолком не режется, даже рядом со стройкой', () => {
  ac().t += 2; plays('tinkW', 3);   // три удара работников в эту же секунду
  const one = plays('tink', 1); assert.ok(one > 0);
  assert.equal(plays('tink', 4), one * 4, 'все пять звонов оплаты слышны');
});
test('ревью раунда 6: после пересборки контекста (часы снова с нуля) удары не молчат', () => {
  ac().t = 500; plays('tinkW', 3); assert.equal(plays('tinkW', 1), 0, 'потолок набран');
  const n0 = contexts.length; ac().state = 'closed';
  for (const f of listeners.pointerdown || []) f({ type: 'pointerdown' });   // wake: закрытый контекст - пересборка
  assert.equal(contexts.length, n0 + 1, 'контекст пересобран'); assert.equal(ac().t, 0);
  a.frame(0.016, lis, { eve: 0, ready: [false, false, false], spots: [], regs: [], cult: null, fire: true, forestE: true, forestW: true, pond: true, village: true });
  assert.ok(plays('tinkW', 1) > 0, 'удар в новом контексте звучит (метки старого контекста сброшены)');
});

console.log('\n' + passed + ' прошло, ' + failed + ' упало');
process.exit(failed ? 1 : 0);   // таймеры звука (setTimeout в синтезе) держали бы процесс
