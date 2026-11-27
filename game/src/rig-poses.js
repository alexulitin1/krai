// Движения кодом поверх клипов Mixamo (тест руками 2): клипов с копьём двумя руками, греблей и острогой нет.
// Здесь - решатель двух звеньев руки (плечо и предплечье тянут кисть в точку) и позы, которые им строятся:
//   копьё двумя руками со стойкой и уколом (пункт 5), гребля и удар острогой из лодки (пункт 25).
// Кости только поворачиваются; что повернули - запоминается в v.saved, и перед следующим mixer.update всё возвращается
// (villager-rig.js undoAdd): микшер пишет в кость только при смене значения дорожки, иначе поворот копился бы.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _n = new THREE.Vector3();
const _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion();
const _e = new THREE.Euler();
const keep = (v, bone) => { (v.saved || (v.saved = [])).push(bone, bone.quaternion.clone()); };
// повернуть кость так, чтобы направление from (мир) стало to (мир)
function aim(bone, from, to) {
  if (from.lengthSq() < 1e-12 || to.lengthSq() < 1e-12) return;
  _q.setFromUnitVectors(from.normalize(), to.normalize());
  bone.getWorldQuaternion(_wq); _wq.premultiply(_q);
  bone.parent.getWorldQuaternion(_pq); bone.quaternion.copy(_pq.invert().multiply(_wq));
  bone.updateMatrixWorld(true);
}
// рука: upper (Arm) - lower (ForeArm) - end (Hand) тянется в точку t (мир), локоть - в сторону pole (мир, направление)
export function ik2(v, upper, lower, end, t, pole) {
  keep(v, upper); keep(v, lower);
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const la = _a.distanceTo(_b), lb = _b.distanceTo(_c);
  _t.copy(t).sub(_a); const d = Math.min(Math.max(_t.length(), Math.abs(la - lb) + 1e-4), (la + lb) * 0.999); _t.normalize();
  const cosA = (la * la + d * d - lb * lb) / (2 * la * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _n.copy(pole).addScaledVector(_t, -pole.dot(_t)); if (_n.lengthSq() < 1e-8) _n.set(0, -1, 0); _n.normalize();
  const elbow = _d2.copy(_a).addScaledVector(_t, la * cosA).addScaledVector(_n, la * sinA);
  aim(upper, _d1.copy(_b).sub(_a), _c.copy(elbow).sub(_a));
  lower.getWorldPosition(_b); end.getWorldPosition(_c);
  _t.copy(t).sub(_a).normalize().multiplyScalar(d).add(_a);
  aim(lower, _d1.copy(_c).sub(_b), _d2.copy(_t).sub(_b));
}
// добавочный поворот кости (рад, оси кости), как в villager-rig.js applyAdd
export function twist(v, bone, x, y = 0, z = 0) { if (!bone) return; keep(v, bone); bone.quaternion.multiply(_q.setFromEuler(_e.set(x, y, z))); bone.updateMatrixWorld(true); }

const sm = (x) => x * x * (3 - 2 * x);
// укол: быстрый выпад 0.14 с, задержка, возврат; период повторов - пока играет spear_stab (сторож бьёт раз в ~1 с)
export function stabCurve(t, period = 0.95) {
  const u = t % period;
  if (u < 0.14) return sm(u / 0.14);
  if (u < 0.24) return 1;
  if (u < 0.55) return 1 - sm((u - 0.24) / 0.31);
  return 0;
}

// ---------- копьё двумя руками (пункт 5) ----------
// Копьё - не в кисти, а у тела жителя (группа в корне модели): правая рука сзади у бедра, левая впереди, остриё вперёд и
// чуть вверх. Руки решателем тянутся к двум точкам на древке. Укол - всё копьё уходит вперёд по своей оси, корпус подаётся.
// Точки - в координатах корня модели (смотрит на +Z, левая рука на +X), от бёдер.
const REAR = new THREE.Vector3(-0.05, 0.005, 0.012), FRONT = new THREE.Vector3(0.006, 0.045, 0.105);
const _h = new THREE.Vector3(), _r = new THREE.Vector3(), _f = new THREE.Vector3(), _dir = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _pL = new THREE.Vector3(), _pR = new THREE.Vector3(), _m = new THREE.Matrix4();
export function spearPose(v, dt) {
  const B = v.bones, root = v.root, sp = v.spearMesh; if (!sp) return;
  const stab = v.name === 'spear_stab';
  v.stabT = stab ? (v.stabT || 0) + dt * (v.tempo || 1) : 0;
  const k = stab ? stabCurve(v.stabT) : 0;
  // корпус: в стойке чуть вперёд, на уколе - подача плечом
  twist(v, B.Spine1, 0.06 + k * 0.16, -0.25 + k * 0.12, 0);
  twist(v, B.Spine2, 0.04 + k * 0.1, -0.1, 0);
  root.updateMatrixWorld(true);
  B.Hips.getWorldPosition(_h); root.worldToLocal(_h);
  _r.copy(REAR).add(_h); _f.copy(FRONT).add(_h);
  _dir.copy(_f).sub(_r).normalize();
  const push = k * 0.055; _r.addScaledVector(_dir, push); _f.addScaledVector(_dir, push);
  // в мир и руками к древку; локти - наружу и вниз
  _pR.copy(_r).applyMatrix4(root.matrixWorld); _pL.copy(_f).applyMatrix4(root.matrixWorld);
  _m.extractRotation(root.matrixWorld);
  const poleR = _d1.set(-0.6, -1, -0.3).applyMatrix4(_m).normalize(), poleL = _n.set(0.7, -1, 0).applyMatrix4(_m).normalize();
  ik2(v, B.RightArm, B.RightForeArm, B.RightHand, _pR, poleR.clone());
  ik2(v, B.LeftArm, B.LeftForeArm, B.LeftHand, _pL, (SPEAR_GRIP.on ? _n.copy(SPEAR_GRIP.poleL) : _n.set(0.7, -1, 0)).applyMatrix4(_m).normalize().clone());
  // В2 (тест руками 7): кисти держат древко - запястье прямое (кисть продолжает предплечье, а не остаётся под углом клипа),
  // пальцы сжаты в кулак вокруг древка. Было: раскрытая ладонь под углом, левая рука выглядела кривой
  if (SPEAR_GRIP.on) { grip(v, B.LeftForeArm, B.LeftHand, B.LeftHandIndex1, 1); grip(v, B.RightForeArm, B.RightHand, B.RightHandIndex1, -1); }
  // копьё - через оба кулака (кость кисти - запястье, кулак на FIST дальше по оси Y кисти): начало заготовки - в задней руке
  // (комель на 0.2 позади, остриё на 0.37 впереди)
  fist(B.RightHand, _r); fist(B.LeftHand, _f); root.worldToLocal(_r); root.worldToLocal(_f);
  _dir.copy(_f).sub(_r).normalize();
  sp.position.copy(_r); sp.quaternion.setFromUnitVectors(_up, _dir); sp.updateMatrixWorld(true);
}
// В2 (7): хват копья. poleL - куда смотрит левый локоть (корень модели: +X влево, +Z вперёд): вниз и чуть назад, а не вбок.
// curl - сгиб пальцев на каждом суставе (рад) вокруг оси cAxis кости пальца. on = false - как было
export const SPEAR_GRIP = { on: true, poleL: new THREE.Vector3(0.3, -1, -0.35), curl: 1.15, cAxis: 'x', roll: 0 };
if (typeof window !== 'undefined') window.__spearGrip = SPEAR_GRIP;   // для подбора в lab-rig.html (tools/v-pt7-spear.mjs)
const _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(), _g3 = new THREE.Vector3();
function grip(v, fore, hand, finger, side) {
  if (!fore || !hand) return;
  // запястье прямо: ось Y кисти - вдоль предплечья
  fore.getWorldPosition(_g1); hand.getWorldPosition(_g2); _g3.setFromMatrixColumn(hand.matrixWorld, 1);
  keep(v, hand); aim(hand, _g3, _g1.subVectors(_g2, _g1));
  if (SPEAR_GRIP.roll) twist(v, hand, 0, SPEAR_GRIP.roll * side, 0);
  const c = SPEAR_GRIP.curl, ax = SPEAR_GRIP.cAxis;
  for (let f = finger, k = 0; f && k < 3; f = f.children.find((q) => q.isBone), k++) twist(v, f, ax === 'x' ? c : 0, 0, ax === 'z' ? c * side : 0);
}
const FIST = 0.03, _fy = new THREE.Vector3();
function fist(hand, out) { hand.getWorldPosition(out); _fy.setFromMatrixColumn(hand.matrixWorld, 1).normalize(); return out.addScaledVector(_fy, FIST * hand.matrixWorld.getMaxScaleOnAxis()); }

// ---------- лодка: гребля и острога (пункт 25) ----------
// Рыбак сидит в лодке (клип sit без стула - бёдра опускаем на банку). Гребля: весло двумя руками, лопасть с одного борта
// по кругу (вперёд над водой - назад в воде). Острога: замах над головой и удар вниз за борт.
const _o1 = new THREE.Vector3(), _o2 = new THREE.Vector3();
export function boatPose(v, mode, t) {
  const B = v.bones, root = v.root, oar = v.oarMesh; if (!oar) return;
  root.updateMatrixWorld(true);
  B.Hips.getWorldPosition(_h); root.worldToLocal(_h);
  let top, low;
  if (mode === 'row') {
    const a = t * Math.PI * 2 / 1.6, s = Math.sin(a), c = Math.cos(a);
    // гребок: верхняя рука у плеча ходит вперёд-назад, нижняя ниже и сбоку
    top = _o1.set(-0.01 + c * 0.01, 0.135 + s * 0.02, 0.07 + c * 0.05).add(_h);
    low = _o2.set(0.075, 0.06 + s * 0.035, 0.06 + c * 0.065).add(_h);
    twist(v, B.Spine1, 0.12 + c * 0.14, 0, 0);
  } else {
    // острога: 0..0.45 замах вверх, 0.45..0.6 удар вниз за борт, дальше держит
    const u = t % 3.2, up = u < 0.6 ? sm(Math.min(1, u / 0.45)) : 1, hit = u < 0.45 ? 0 : u < 0.62 ? sm((u - 0.45) / 0.17) : u < 2.2 ? 1 : 1 - sm(Math.min(1, (u - 2.2) / 0.6));
    const raise = up * (1 - hit);
    top = _o1.set(0.0, 0.16 + raise * 0.1 - hit * 0.03, 0.06 + hit * 0.06).add(_h);
    low = _o2.set(0.05, 0.12 + raise * 0.06 - hit * 0.07, 0.12 + hit * 0.06).add(_h);
    twist(v, B.Spine1, 0.05 + hit * 0.35 - raise * 0.12, 0, 0);
  }
  _dir.copy(low).sub(top).normalize();
  oar.position.copy(top).addScaledVector(_dir, -0.07); oar.quaternion.setFromUnitVectors(_up, _dir); oar.updateMatrixWorld(true);
  _pR.copy(top).applyMatrix4(root.matrixWorld); _pL.copy(low).applyMatrix4(root.matrixWorld);
  _m.extractRotation(root.matrixWorld);
  ik2(v, B.RightArm, B.RightForeArm, B.RightHand, _pR, _d1.set(-0.7, -1, -0.2).applyMatrix4(_m).normalize().clone());
  ik2(v, B.LeftArm, B.LeftForeArm, B.LeftHand, _pL, _n.set(0.7, -1, -0.2).applyMatrix4(_m).normalize().clone());
}
