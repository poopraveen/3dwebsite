/* Aster Residences — furnished 3D interiors ("Step inside").
   Procedural Three.js rooms: three private room types and three shared spaces.
   Opened from any element with data-inside="studio|deluxe|twin|lounge|cowork|kitchen",
   or by linking to #inside-<room>. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const H = 2.8;      // ceiling height (m)
const T = 0.12;     // wall thickness

/* ---------- seeded random (stable textures) ---------- */
let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- canvas textures ---------- */
function canvasTex(w, h, draw, repeat = false){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const TEX = {};
function woodTex(){
  return TEX.wood ||= canvasTex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows, tones = ['#b88a5c','#a97a4f','#c29466','#b0805a','#9e7049','#bb9064'];
    for (let r = 0; r < rows; r++){
      let x = -R() * w * .5;
      while (x < w){
        const len = w * (.45 + R() * .55);
        g.fillStyle = tones[Math.floor(R() * tones.length)]; g.fillRect(x, r * rh, len, rh);
        g.strokeStyle = 'rgba(60,35,15,.13)'; g.lineWidth = 1;
        for (let k = 0; k < 7; k++){
          const y = r * rh + R() * rh;
          g.beginPath(); g.moveTo(x, y);
          g.bezierCurveTo(x + len * .3, y + R() * 6 - 3, x + len * .6, y + R() * 6 - 3, x + len, y); g.stroke();
        }
        g.fillStyle = 'rgba(40,25,10,.35)'; g.fillRect(x, r * rh, 2, rh);
        x += len;
      }
      g.fillStyle = 'rgba(40,25,10,.3)'; g.fillRect(0, r * rh, w, 1.5);
    }
  }, true);
}
function leafTex(){
  return TEX.leaf ||= canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#eef2ea'; g.fillRect(0, 0, w, h);
    const cols = ['#1f4f3c','#2f6b4f','#3f8a5f','#6fae7a','#9cc49a','#264e43','#d9c9a3'];
    for (let i = 0; i < 80; i++){
      const x = R() * w, y = R() * h, L = 90 + R() * 190, a = R() * Math.PI * 2, wd = L * (.22 + R() * .2);
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wd, L * .45, 0, L); g.quadraticCurveTo(-wd, L * .45, 0, 0); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, L); g.stroke();
      for (let k = 1; k < 6; k++){
        const yy = L * k / 6;
        g.beginPath(); g.moveTo(0, yy); g.lineTo(wd * .55, yy - L * .08); g.moveTo(0, yy); g.lineTo(-wd * .55, yy - L * .08); g.stroke();
      }
      g.restore();
    }
  }, true);
}
function skyTex(){
  return TEX.sky ||= canvasTex(2048, 1024, (g, w, h) => {
    const hz = h * .5;
    const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#7fa9d3'); gr.addColorStop(1, '#e6eef1');
    g.fillStyle = gr; g.fillRect(0, 0, w, hz);
    g.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 34; i++){ g.beginPath(); g.ellipse(R() * w, R() * hz * .7, 60 + R() * 140, 10 + R() * 18, 0, 0, 7); g.fill(); }
    const gg = g.createLinearGradient(0, hz, 0, h); gg.addColorStop(0, '#9fb19b'); gg.addColorStop(1, '#58764f');
    g.fillStyle = gg; g.fillRect(0, hz, w, h - hz);
    [['#c6d0d4', 30, 70], ['#9daab1', 40, 150]].forEach(([col, minH, varH]) => {
      for (let x = 0; x < w;){
        const bw = 26 + R() * 70, bh = minH + R() * varH;
        g.fillStyle = col; g.fillRect(x, hz - bh, bw, bh);
        g.fillStyle = 'rgba(255,255,255,.35)';
        for (let yy = hz - bh + 6; yy < hz - 6; yy += 9) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (R() < .5) g.fillRect(xx, yy, 4, 4);
        x += bw + R() * 26;
      }
    });
    g.fillStyle = '#6e8f62';
    for (let x = 0; x < w; x += 12){ g.beginPath(); g.arc(x, hz + 4 + R() * 6, 8 + R() * 9, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(80,80,80,.35)'; g.fillRect(0, hz + 40, w, 6);
  });
}
function signTex(title, sub){
  return canvasTex(1024, 640, (g, w, h) => {
    g.fillStyle = '#1f3d34'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(233,185,73,.25)'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++){ g.beginPath(); g.arc(w / 2, h + 40, 180 + i * 70, Math.PI, 0); g.stroke(); }
    g.fillStyle = '#e9b949'; g.font = 'italic 700 120px Georgia, serif'; g.textAlign = 'center';
    g.fillText(title, w / 2, h * .46);
    g.fillStyle = '#f4f1ea'; g.font = '600 46px Inter, Arial, sans-serif'; g.fillText(sub, w / 2, h * .62);
  });
}
function artTex(hue){
  return canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++){
      g.fillStyle = `hsl(${hue + i * 18},${35 + i * 8}%,${40 + i * 7}%)`;
      g.beginPath(); g.arc(R() * w, R() * h, 30 + R() * 70, 0, 7); g.fill();
    }
  });
}

/* ---------- materials ---------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o });
let M = null;
function mats(){
  if (M) return M;
  M = {
    wall: std(0xf3efe7, { roughness: .95 }), wall2: std(0xe8e2d6, { roughness: .95 }),
    ceil: std(0xfbfaf7, { roughness: 1 }), frame: std(0x2b2f2e, { roughness: .5, metalness: .4 }),
    window: new THREE.MeshPhysicalMaterial({ color: 0xcfe3e6, transparent: true, opacity: .16, roughness: .05, metalness: 0, depthWrite: false }),
    frost: new THREE.MeshPhysicalMaterial({ color: 0xf2f6f6, transparent: true, opacity: .42, roughness: .35, depthWrite: false }),
    oak: std(0xc39a6b, { roughness: .6 }), walnut: std(0x6b4a33, { roughness: .55 }),
    linen: std(0xf6f4ef, { roughness: .95 }), duvet: std(0x1f5a46, { roughness: .9 }), cushion: std(0xd9b56a, { roughness: .9 }),
    headboard: std(0x24453a, { roughness: .95 }), black: std(0x222424, { roughness: .4, metalness: .3 }),
    steel: std(0xc9cccc, { roughness: .3, metalness: .85 }), charcoal: std(0x2f3436, { roughness: .6 }),
    counter: std(0xe3ded3, { roughness: .35 }), tile: std(0xe9ece9, { roughness: .4 }), white: std(0xf7f7f5, { roughness: .35 }),
    screen: std(0x141a1f, { roughness: .2, emissive: 0x1d3446, emissiveIntensity: .6 }),
    terracotta: std(0x9c3b2a, { roughness: .95 }), boucle: std(0xeeebe4, { roughness: 1 }), sage: std(0x6f8f6c, { roughness: .8 }),
    marble: std(0xf1efea, { roughness: .2 }), pot: std(0xd8c4a8, { roughness: .9 }), leaf: std(0x3f7a4c, { roughness: .8 }),
    leaf2: std(0x5f9a5c, { roughness: .8 }), rug: std(0xd8cdb8, { roughness: 1 }), rug2: std(0xb9a98c, { roughness: 1 }),
    rugGreen: std(0x7d9a7a, { roughness: 1 }), door: std(0xd7c3a5, { roughness: .6 }), curtain: std(0xd8cfc0, { roughness: 1, side: THREE.DoubleSide }),
    lampShade: std(0xfff3d9, { emissive: 0xffd9a0, emissiveIntensity: 1.2, roughness: 1 }),
    bulb: new THREE.MeshBasicMaterial({ color: 0xfff1d0 }), booth: std(0x2f5546, { roughness: .9 }),
    books: [0x9c3b2a, 0x1f6f68, 0xe9b949, 0x3b4a6b, 0xd8cfc0, 0x6b4a33].map(c => std(c, { roughness: .8 })),
  };
  return M;
}

/* ---------- primitives (y = bottom) ---------- */
function shade(o, cast = true){ o.castShadow = cast; o.receiveShadow = true; return o; }
function bx(p, w, h, d, m, x = 0, y = 0, z = 0){
  const o = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); o.position.set(x, y + h / 2, z); p.add(o); return o;
}
function rb(p, w, h, d, r, m, x = 0, y = 0, z = 0){
  const o = shade(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m)); o.position.set(x, y + h / 2, z); p.add(o); return o;
}
function cy(p, rt, rb_, h, m, x = 0, y = 0, z = 0, seg = 28){
  const o = shade(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb_, h, seg), m)); o.position.set(x, y + h / 2, z); p.add(o); return o;
}
function sp(p, r, m, x, y, z, sx = 1, sy = 1, sz = 1){
  const o = shade(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o;
}
function ringSector(p, rIn, rOut, a0, a1, h, m, y = 0){
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, a0, a1, false); s.absarc(0, 0, rIn, a1, a0, true); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: h - .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 48 });
  geo.rotateX(-Math.PI / 2);
  const o = shade(new THREE.Mesh(geo, m)); o.position.y = y + .03; p.add(o); return o;
}
const G = label => { const g = new THREE.Group(); g.userData.label = label; return g; };
function put(room, g, x, z, ry = 0, y = 0){ g.position.set(x, y, z); g.rotation.y = ry; room.add(g); return g; }
// furniture is modelled facing +z ("front"); rotations: face -z = PI, face +x = PI/2, face -x = -PI/2
const FACE = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

/* ---------- furniture ---------- */
function bed(w, l, label){
  const g = G(label);
  bx(g, w, .26, l, M.walnut, 0, .06, 0);
  rb(g, w - .04, .24, l - .04, .06, M.linen, 0, .3, 0);
  const dl = l - .6;
  rb(g, w + .06, .08, dl, .03, M.duvet, 0, .5, l / 2 - dl / 2);
  rb(g, w + .07, .06, .26, .03, M.linen, 0, .54, l / 2 - dl + .13);
  const n = w > 1.2 ? 2 : 1, pw = (w - .12) / n - .04;
  for (let i = 0; i < n; i++) rb(g, pw, .14, .4, .06, M.linen, -w / 2 + .08 + pw / 2 + i * (pw + .04), .54, -l / 2 + .28);
  rb(g, .38, .3, .12, .05, M.cushion, 0, .56, -l / 2 + .52);
  rb(g, w + .12, 1.15, .1, .04, M.headboard, 0, 0, -l / 2 - .05);
  return g;
}
function nightstand(label = 'Bedside table with lamp'){
  const g = G(label);
  bx(g, .42, .5, .38, M.oak);
  bx(g, .36, .01, .01, M.walnut, 0, .3, .19);
  cy(g, .06, .08, .04, M.black, 0, .5, -.02);
  cy(g, .012, .012, .25, M.black, 0, .54, -.02);
  cy(g, .09, .12, .18, M.lampShade, 0, .74, -.02);
  return g;
}
function chair(m = M.sage, label = 'Dining chair'){
  const g = G(label);
  for (const [x, z] of [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]]) cy(g, .015, .015, .44, M.black, x, 0, z, 8);
  rb(g, .46, .06, .44, .025, m, 0, .44, 0);
  rb(g, .44, .4, .05, .025, m, 0, .52, -.2);
  return g;
}
function officeChair(){
  const g = G('Ergonomic chair');
  cy(g, .3, .3, .03, M.black, 0, .03, 0);
  cy(g, .03, .03, .4, M.steel, 0, .06, 0, 10);
  rb(g, .5, .08, .48, .03, M.charcoal, 0, .46, 0);
  const back = rb(g, .46, .58, .06, .03, M.charcoal, 0, .56, -.24); back.rotation.x = -.12;
  return g;
}
function desk(w, d = .55, label = 'Work desk', withMonitor = true){
  const g = G(label);
  bx(g, w, .04, d, M.oak, 0, .72, 0);
  for (const x of [-w / 2 + .04, w / 2 - .04]) for (const z of [-d / 2 + .04, d / 2 - .04]) bx(g, .035, .72, .035, M.black, x, 0, z);
  if (withMonitor){
    bx(g, .2, .015, .16, M.black, 0, .76, -d / 2 + .15);
    bx(g, .03, .3, .03, M.black, 0, .76, -d / 2 + .12);
    bx(g, .62, .36, .025, M.screen, 0, .92, -d / 2 + .1);
  } else laptop(g, 0, .76, 0);
  cy(g, .05, .06, .02, M.black, w / 2 - .14, .76, -d / 2 + .12);
  const arm = bx(g, .015, .38, .015, M.black, w / 2 - .14, .78, -d / 2 + .12); arm.rotation.z = .25;
  cy(g, .03, .06, .07, M.lampShade, w / 2 - .2, 1.1, -d / 2 + .12);
  return g;
}
function laptop(p, x, y, z, ry = 0){
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  bx(g, .32, .015, .22, M.steel, 0, 0, 0);
  const s = bx(g, .32, .21, .01, M.screen, 0, .015, -.11); s.rotation.x = -.25; s.position.z = -.08;
}
function wardrobe(w, label = 'Built-in wardrobe'){
  const g = G(label), d = .56, h = 2.2;
  bx(g, w, h, d, M.oak);
  const n = Math.max(1, Math.round(w / .5));
  for (let i = 1; i < n; i++) bx(g, .008, h - .04, .01, M.walnut, -w / 2 + i * w / n, .02, d / 2);
  for (let i = 0; i < n; i++){
    const x = -w / 2 + (i + .5) * w / n + (i % 2 ? -1 : 1) * (w / n / 2 - .06);
    bx(g, .02, .35, .03, M.black, x, 1.0, d / 2 + .015);
  }
  return g;
}
function kitchenette(w, { hob = false, micro = true, uppers = true, fridge = true, label = 'Kitchenette' } = {}){
  const g = G(label);
  bx(g, w, .86, .6, M.charcoal);
  for (let i = 1; i < Math.round(w / .5); i++) bx(g, .006, .8, .01, M.black, -w / 2 + i * w / Math.round(w / .5), .03, .3);
  bx(g, w + .02, .04, .62, M.counter, 0, .86, 0);
  bx(g, w, .55, .01, M.tile, 0, .9, -.305);
  bx(g, .45, .012, .38, M.steel, -w / 2 + .4, .9, .02);
  bx(g, .38, .013, .3, M.black, -w / 2 + .4, .902, .02);
  cy(g, .015, .015, .28, M.steel, -w / 2 + .4, .9, -.2, 8);
  bx(g, .015, .015, .16, M.steel, -w / 2 + .4, 1.16, -.13);
  if (hob){
    bx(g, .58, .012, .5, M.black, w / 2 - .55, .9, 0);
    for (const [x, z] of [[-.13, -.11], [.13, -.11], [-.13, .11], [.13, .11]]){
      const t = new THREE.Mesh(new THREE.TorusGeometry(.07, .006, 6, 24), M.steel);
      t.rotation.x = -Math.PI / 2; t.position.set(w / 2 - .55 + x, .914, z); g.add(t);
    }
  }
  if (micro){
    const mx = hob ? 0 : w / 2 - .32;
    bx(g, .48, .28, .36, M.black, mx, .9, -.08);
    bx(g, .32, .2, .005, M.screen, mx - .06, .94, .1);
  }
  if (fridge) bx(g, .55, .78, .012, M.steel, w / 2 - .32, .04, .305);
  if (uppers){
    bx(g, w, .7, .35, M.charcoal, 0, 1.5, -.125);
    bx(g, w, .02, .3, M.lampShade, 0, 1.48, -.1);
  }
  return g;
}
function tallFridge(){
  const g = G('Double-door fridge');
  bx(g, .7, 1.85, .65, M.steel);
  bx(g, .006, 1.8, .01, M.black, 0, .02, .33);
  for (const x of [-.05, .05]) bx(g, .02, .5, .03, M.black, x, 1.0, .34);
  return g;
}
function pod(pw, pd, label = 'Private bathroom with rain shower'){
  const g = G(label), h = 2.3;
  bx(g, pw, .04, pd, M.tile, 0, 0, 0);
  for (const x of [-pw / 2, pw / 2]) for (const z of [-pd / 2, pd / 2]) bx(g, .05, h, .05, M.frame, x, 0, z);
  bx(g, pw + .05, .08, .05, M.frame, 0, h - .08, pd / 2);
  bx(g, .05, .08, pd, M.frame, -pw / 2, h - .08, 0);
  bx(g, .05, .08, pd, M.frame, pw / 2, h - .08, 0);
  bx(g, pw, .08, .05, M.frame, 0, h - .08, -pd / 2);
  const panel = (w, x, z, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h - .1), M.frost); o.position.set(x, (h - .1) / 2, z); o.rotation.y = ry; g.add(o); };
  panel(pd, -pw / 2, 0, Math.PI / 2); panel(pd, pw / 2, 0, Math.PI / 2); panel(pw, 0, -pd / 2, 0);
  panel(pw - .7, -pw / 2 + (pw - .7) / 2, pd / 2, 0);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(.66, h - .12), M.frost);
  door.position.set(pw / 2 - .02 + Math.cos(.6) * -.33, (h - .12) / 2, pd / 2 + Math.sin(.6) * .33); door.rotation.y = .6; g.add(door);
  // toilet
  cy(g, .17, .14, .4, M.white, -pw / 2 + .28, .04, -pd / 2 + .38);
  bx(g, .36, .35, .16, M.white, -pw / 2 + .28, .44, -pd / 2 + .1);
  // vanity + basin + mirror
  bx(g, .5, .14, .4, M.oak, pw / 2 - .3, .72, -pd / 2 + .22);
  cy(g, .16, .12, .1, M.white, pw / 2 - .3, .86, -pd / 2 + .24);
  bx(g, .45, .6, .01, M.steel, pw / 2 - .3, 1.2, -pd / 2 + .03);
  // rain shower head
  cy(g, .13, .13, .02, M.steel, -pw / 2 + .3, h - .3, pd / 2 - .35);
  return g;
}
function rug(p, w, d, m, x, z, round = false){
  const o = round ? cy(p, w / 2, w / 2, .012, m, x, .001, z, 48) : bx(p, w, .012, d, m, x, .001, z);
  o.castShadow = false; return o;
}
function sofa(w, m = M.boucle, label = 'Sofa'){
  const g = G(label), d = .9;
  rb(g, w, .32, d, .06, m, 0, .08, 0);
  const n = Math.max(1, Math.round((w - .36) / .7)), cw = (w - .36) / n;
  for (let i = 0; i < n; i++) rb(g, cw - .02, .14, d - .26, .06, m, -w / 2 + .18 + cw * (i + .5), .4, .1);
  rb(g, w - .3, .46, .22, .08, m, 0, .38, -d / 2 + .11);
  for (const s of [-1, 1]) rb(g, .18, .58, d, .07, m, s * (w / 2 - .09), .08, 0);
  for (const x of [-w / 2 + .08, w / 2 - .08]) for (const z of [-d / 2 + .08, d / 2 - .08]) cy(g, .02, .02, .08, M.black, x, 0, z, 8);
  return g;
}
function curvedSofa(rIn, rOut, label = 'Curved lounge sofa'){
  const g = G(label);
  const a0 = -.35, a1 = Math.PI + .35;
  ringSector(g, rIn, rOut, a0, a1, .42, M.terracotta);
  ringSector(g, rOut - .22, rOut, a0, a1, .82, M.terracotta);
  for (let i = 0; i < 4; i++){
    const a = .2 + i * .9, r = rOut - .35;
    const c = rb(g, .4, .38, .14, .06, i % 2 ? M.boucle : M.cushion, Math.cos(a) * r, .42, -Math.sin(a) * r);
    c.lookAt(0, c.position.y, 0);
  }
  return g;
}
function roundChair(label = 'Lounge armchair'){
  const g = G(label);
  cy(g, .4, .38, .4, M.boucle, 0, 0, 0, 40);
  ringSector(g, .26, .42, Math.PI * .1, Math.PI * .9, .72, M.boucle);
  rb(g, .5, .12, .5, .05, M.boucle, 0, .38, .04);
  return g;
}
function roundTable(r, h = .74, top = M.oak, label = 'Round table'){
  const g = G(label);
  cy(g, r, r, .04, top, 0, h - .04, 0, 40);
  cy(g, .04, .04, h - .04, M.black, 0, 0, 0, 12);
  cy(g, r * .45, r * .5, .03, M.black, 0, 0, 0, 24);
  return g;
}
function coffeeTable(r, label = 'Coffee table'){
  const g = G(label);
  cy(g, r, r, .05, M.marble, 0, .36, 0, 40);
  cy(g, r * .55, r * .6, .36, M.walnut, 0, 0, 0, 32);
  return g;
}
function plant(h = 1.2, label = 'Indoor plant'){
  const g = G(label);
  cy(g, .2, .15, .36, M.pot, 0, 0, 0);
  cy(g, .015, .015, h * .6, M.walnut, 0, .36, 0, 6);
  for (let i = 0; i < 7; i++){
    const a = i * 2.4, r = .12 + (i % 3) * .07;
    sp(g, .16 + (i % 2) * .05, i % 2 ? M.leaf : M.leaf2, Math.cos(a) * r, .36 + h * .45 + (i / 7) * h * .5, Math.sin(a) * r, 1, .8, 1);
  }
  return g;
}
function pendant(p, x, z, drop = .75){
  const g = G('Pendant light');
  cy(g, .006, .006, drop, M.black, 0, H - drop, 0, 6);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .2, .2, 28, 1, true), M.black);
  s.material = M.black; s.position.y = H - drop - .05; g.add(s);
  sp(g, .06, M.bulb, 0, H - drop - .1, 0);
  put(p, g, x, z);
}
function longTable(w, d, label = 'Shared work table'){
  const g = G(label);
  bx(g, w, .04, d, M.oak, 0, .72, 0);
  for (const x of [-w / 2 + .15, w / 2 - .15]){ bx(g, .05, .72, d - .2, M.black, x, 0, 0); }
  bx(g, w - .3, .25, .02, M.black, 0, .76, 0);
  return g;
}
function booth(label = 'Focus pod for calls'){
  const g = G(label), w = 1.1, d = 1.1, h = 2.2;
  bx(g, w, .04, d, M.booth, 0, 0, 0);
  bx(g, w, h, .05, M.booth, 0, 0, -d / 2 + .025);
  for (const s of [-1, 1]) bx(g, .05, h, d, M.booth, s * (w / 2 - .025), 0, 0);
  bx(g, w, .06, d, M.booth, 0, h - .06, 0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, h - .1), M.window.clone()); glass.material.opacity = .25;
  glass.position.set(0, h / 2, d / 2 - .02); g.add(glass);
  bx(g, w - .1, .03, .35, M.oak, 0, .9, -d / 2 + .2);
  laptop(g, 0, .93, -d / 2 + .22);
  cy(g, .2, .2, .06, M.terracotta, 0, .46, .1); cy(g, .03, .03, .46, M.black, 0, 0, .1, 8);
  return g;
}
function stool(label = 'Bar stool'){
  const g = G(label);
  cy(g, .2, .22, .02, M.black, 0, 0, 0);
  cy(g, .022, .022, .7, M.steel, 0, .02, 0, 8);
  const t = new THREE.Mesh(new THREE.TorusGeometry(.16, .01, 6, 20), M.steel); t.rotation.x = Math.PI / 2; t.position.y = .3; g.add(t);
  cy(g, .2, .19, .06, M.sage, 0, .72, 0);
  return g;
}
function island(w, d){
  const g = G('Kitchen island');
  bx(g, w, .88, d - .25, M.charcoal, 0, 0, -.12);
  bx(g, w + .04, .05, d, M.marble, 0, .88, 0);
  return g;
}
function bookshelf(w, label = 'Bookshelf'){
  const g = G(label), h = 2.0, d = .35;
  for (const x of [-w / 2, w / 2]) bx(g, .03, h, d, M.walnut, x, 0, 0);
  for (let i = 0; i <= 4; i++) bx(g, w, .03, d, M.walnut, 0, i * (h - .03) / 4, 0);
  for (let s = 0; s < 4; s++){
    let x = -w / 2 + .05;
    while (x < w / 2 - .1){
      const bw = .03 + R() * .04, bh = .22 + R() * .14;
      if (R() < .85) bx(g, bw, bh, .22, M.books[Math.floor(R() * M.books.length)], x + bw / 2, s * (h - .03) / 4 + .03, 0);
      x += bw + .005 + (R() < .1 ? .12 : 0);
    }
  }
  return g;
}
function tv(w = 1.4, label = 'Smart TV'){
  const g = G(label);
  bx(g, w, w * .57, .04, M.screen, 0, 0, 0);
  return g;
}
function art(p, w, h, hue, x, y, z, ry){
  const g = G('Artwork');
  bx(g, w, h, .03, M.walnut);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w - .06, h - .06), new THREE.MeshStandardMaterial({ map: artTex(hue), roughness: .9 }));
  pl.position.set(0, h / 2, .016); g.add(pl);
  put(p, g, x, z, ry, y);
}
function curtains(p, x, z, ry, w = .7){
  const geo = new THREE.PlaneGeometry(w, H - .12, 40, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 28) * .035);
  geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, M.curtain); o.position.set(x, (H - .12) / 2 + .02, z); o.rotation.y = ry; o.castShadow = true;
  o.userData.label = 'Blackout curtains'; p.add(o);
}

/* ---------- rooms ---------- */
const ROOMS = {
  studio: {
    name: 'Studio Single', kind: 'Your room', w: 4.2, d: 3.4, glass: ['n'], accent: 'w', door: ['s', -.45], room: 'Studio Single',
    meta: '14 sqm · Queen bed · Private bathroom', price: 'From S$1,650 / month',
    items: ['Queen bed with upholstered headboard', 'Work desk, monitor and ergonomic chair', 'Built-in wardrobe', 'Kitchenette with sink, microwave and bar fridge', 'Private bathroom with rain shower', 'Floor-to-ceiling window with blackout curtains'],
    furnish(r){
      put(r, bed(1.5, 2.0, 'Queen bed'), -1.0, -.5, Math.PI / 2);
      put(r, nightstand(), -1.86, .55, Math.PI / 2);
      put(r, wardrobe(1.0), -1.55, 1.7 - .28, FACE.n);
      put(r, pod(1.2, 1.3), 1.45, 1.05, FACE.w);
      put(r, kitchenette(1.0, { label: 'Kitchenette with sink, microwave and bar fridge' }), 2.1 - .3, -.1, FACE.w);
      put(r, desk(1.2), .62, -1.7 + .28, 0);
      put(r, officeChair(), .62, -.85, Math.PI);
      rug(r, 1.5, 1.0, M.rug, .45, -.25);
      put(r, plant(.9), 1.62, -1.25);
      art(r, .5, .65, 20, .35, 1.3, 1.7 - .01, Math.PI);
    },
  },
  deluxe: {
    name: 'Corner Deluxe', kind: 'Your room', w: 5.2, d: 4.0, glass: ['n', 'e'], accent: 'w', door: ['s', -.65], room: 'Corner Deluxe',
    meta: '20 sqm · Corner glass on two sides · Levels 7–11', price: 'From S$2,150 / month',
    items: ['Queen bed and two bedside tables', 'Kitchenette with sink, microwave and bar fridge', 'Dining table for two by the window', 'Work desk and armchair', 'Wardrobe and private bathroom', 'City view on two sides'],
    furnish(r){
      put(r, bed(1.6, 2.0, 'Queen bed'), -2.6 + .1 + 1.0, -.15, Math.PI / 2);
      put(r, nightstand(), -2.36, -1.22, Math.PI / 2);
      put(r, nightstand(), -2.36, .92, Math.PI / 2);
      put(r, wardrobe(1.2), -1.95, 2 - .28, FACE.n);
      put(r, pod(1.4, 1.3), .8, 2 - .65, FACE.n);
      put(r, kitchenette(1.05, { label: 'Kitchenette with sink, microwave and bar fridge' }), 2.02, 2 - .3, FACE.n);
      put(r, roundTable(.42, .74, M.marble, 'Dining table for two'), 1.85, -1.3);
      put(r, chair(), 1.85, -.62, Math.PI);
      put(r, chair(), 1.15, -1.3, Math.PI / 2);
      put(r, desk(1.2, .55, 'Work desk', false), -.25, -2 + .28, 0);
      put(r, officeChair(), -.25, -1.15, Math.PI);
      put(r, sofa(.95, M.sage, 'Armchair'), .3, -.35, -Math.PI / 2 - .5);
      rug(r, 2.0, 1.5, M.rug, .3, -.3);
      put(r, plant(1.1), 2.1, .4);
    },
  },
  twin: {
    name: 'Twin Share', kind: 'Your room', w: 5.5, d: 4.0, glass: ['n'], accent: 'w', door: ['s', -1.6], room: 'Twin Share',
    meta: '22 sqm · Two single beds · Private bathroom', price: 'From S$1,100 / person / month',
    items: ['Two single beds', 'Two work desks with chairs', 'Double wardrobe', 'Kitchenette with sink, microwave and bar fridge', 'Small dining table', 'Private bathroom with rain shower'],
    furnish(r){
      put(r, bed(.95, 2.0, 'Single bed'), -2.75 + .1 + 1.0, -1.05, Math.PI / 2);
      put(r, bed(.95, 2.0, 'Single bed'), -2.75 + .1 + 1.0, .65, Math.PI / 2);
      put(r, nightstand(), -2.5, -.2, Math.PI / 2);
      put(r, desk(1.1, .55, 'Work desk', false), .05, -2 + .28, 0);
      put(r, desk(1.1, .55, 'Work desk', false), 1.35, -2 + .28, 0);
      put(r, chair(M.charcoal, 'Desk chair'), .05, -1.2, Math.PI);
      put(r, chair(M.charcoal, 'Desk chair'), 1.35, -1.2, Math.PI);
      put(r, wardrobe(1.6, 'Double wardrobe'), 2.75 - .28, -.5, FACE.w);
      put(r, pod(1.4, 1.3), 2.05, 1.3, FACE.w);
      put(r, kitchenette(1.3, { label: 'Kitchenette with sink, microwave and bar fridge' }), .3, 2 - .3, FACE.n);
      put(r, roundTable(.38, .74, M.oak, 'Dining table'), .3, .2);
      put(r, chair(), -.35, .2, Math.PI / 2);
      put(r, chair(), .95, .2, -Math.PI / 2);
      rug(r, 1.6, 1.4, M.rug2, .3, .2, true);
    },
  },
  lounge: {
    name: "Residents' lounge", kind: 'Shared spaces', w: 10, d: 8, glass: ['n'], accent: 'w', door: ['s', 3.6], sign: ['aster', "residents' lounge", -.5, 4],
    meta: 'Level 2 · Open to all tenants', price: 'Included in every lease',
    items: ['Curved lounge sofa around a marble table', 'Armchair corners for small groups', 'Coffee bar with sink and fridge', 'Library shelf and TV corner', 'Full-height windows onto the city'],
    furnish(r){
      rug(r, 5.0, 0, M.rug2, -1.5, -.4, true);
      put(r, curvedSofa(1.35, 2.15), -1.5, -.6);
      put(r, coffeeTable(.6), -1.5, -.6);
      put(r, roundChair(), -2.5, 1.75, Math.PI);
      put(r, roundChair(), -.5, 1.75, Math.PI);
      rug(r, 2.6, 0, M.rugGreen, 2.7, -1.6, true);
      put(r, coffeeTable(.42, 'Side table'), 2.7, -1.6);
      put(r, roundChair(), 2.7, -2.5, 0);
      put(r, roundChair(), 3.6, -1.1, -2.1);
      put(r, roundChair(), 1.8, -1.1, 2.1);
      put(r, sofa(2.4, M.sage, 'Sofa'), 2.6, 3.45, Math.PI);
      put(r, coffeeTable(.45), 2.6, 2.5);
      put(r, tv(1.6), 2.6, 1.5, 0, .9).userData.label = 'TV corner';
      bx(r, 1.8, .5, .45, M.walnut, 2.6, 0, 1.45).userData.label = 'TV console';
      put(r, kitchenette(2.4, { label: 'Coffee bar', micro: true }), 5 - .3, .9, FACE.w);
      put(r, bookshelf(1.6, 'Library shelf'), -5 + .18, 3.0, FACE.e);
      for (const [x, z] of [[-4.4, -3.4], [4.4, -3.4], [4.4, 3.4], [-3.2, 3.5]]) put(r, plant(1.4), x, z);
      pendant(r, -1.5, -.6, .9); pendant(r, -1.1, -.3, 1.1); pendant(r, -1.9, -.9, .7); pendant(r, 2.7, -1.6, .8);
    },
  },
  cowork: {
    name: 'Co-working lounge', kind: 'Shared spaces', w: 10, d: 7, glass: ['n'], accent: 'w', door: ['s', 3.8], sign: ['aster', 'co-working', .95, 2.4],
    meta: 'Level 2 · Quiet desks, focus pods, fast Wi-Fi', price: 'Included in every lease',
    items: ['Two shared work tables with 12 seats', 'Two soundproof focus pods for calls', 'Meeting table for four with screen', 'Window armchairs for breaks', 'Fast fibre Wi-Fi throughout'],
    furnish(r){
      for (const z of [-1.7, .8]){
        put(r, longTable(3.8, 1.1), -.3, z);
        for (const x of [-1.5, -.3, .9]) for (const s of [-1, 1]){
          put(r, officeChair(), x, z + s * .85, s > 0 ? Math.PI : 0);
          laptop(r, x, .76, z + s * .25, s > 0 ? 0 : Math.PI);
        }
        for (const x of [-1.5, -.3, .9]) pendant(r, x, z, .9);
      }
      put(r, booth(), -5 + .62, -2.2, FACE.e);
      put(r, booth(), -5 + .62, -.9, FACE.e);
      put(r, roundTable(.6, .74, M.white, 'Meeting table for four'), 3.3, 1.9);
      for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + .4; put(r, chair(M.sage, 'Meeting chair'), 3.3 + Math.cos(a) * .85, 1.9 + Math.sin(a) * .85, -a - Math.PI / 2); }
      const scr = put(r, tv(1.5, 'Presentation screen'), 3.3, 3.2, Math.PI, .75);
      bx(scr, .06, .75, .06, M.black, 0, -.75, .05); bx(scr, .6, .04, .4, M.black, 0, -.75, .05);
      put(r, roundChair('Window armchair'), 2.9, -2.75, 0);
      put(r, roundChair('Window armchair'), 4.4, -2.75, 0);
      put(r, coffeeTable(.3, 'Side table'), 3.65, -2.6);
      put(r, bookshelf(1.2), -5 + .18, 2.8, FACE.e);
      for (const [x, z] of [[4.5, -1.6], [-3.6, 3.1], [2.0, -3.0]]) put(r, plant(1.3), x, z);
    },
  },
  kitchen: {
    name: 'Shared kitchen & dining', kind: 'Shared spaces', w: 9, d: 7, glass: ['n'], accent: null, door: ['s', 3.2],
    meta: 'Level 2 · Cooking stations and communal dining', price: 'Included in every lease',
    items: ['Full kitchen run with hobs, sinks and microwave', 'Two double-door fridges', 'Island with bar stools', 'Four dining tables for 16', 'Window seats with a city view'],
    furnish(r){
      put(r, kitchenette(4.2, { hob: true, label: 'Cooking stations' }), -4.5 + .3, .3, FACE.e);
      put(r, tallFridge(), -4.5 + .34, 2.8, FACE.e);
      put(r, tallFridge(), -4.5 + .34, -2.2, FACE.e);
      put(r, island(2.4, 1.0), -1.9, .3, Math.PI / 2);
      for (const z of [-.6, .3, 1.2]) put(r, stool(), -1.15, z);
      for (const z of [-.6, 1.2]) pendant(r, -1.9, z, .8);
      for (const [x, z] of [[.9, -2.2], [3.2, -2.2], [.9, .6], [3.2, .6]]){
        const t = G('Dining table for four');
        bx(t, 1.4, .04, .8, M.white, 0, .72, 0);
        for (const lx of [-.6, .6]) bx(t, .04, .72, .7, M.black, lx, 0, 0);
        put(r, t, x, z);
        for (const cx of [-.35, .35]) for (const s of [-1, 1]) put(r, chair(), x + cx, z + s * .62, s > 0 ? Math.PI : 0);
        pendant(r, x, z, .85);
      }
      for (const [x, z] of [[4.1, -3.1], [4.1, 3.1], [-1.9, 3.1]]) put(r, plant(1.3), x, z);
      art(r, 1.0, .7, 30, 1.5, 1.4, 3.5 - .01, Math.PI);
      art(r, 1.0, .7, 140, 3.0, 1.4, 3.5 - .01, Math.PI);
    },
  },
};
const ORDER = ['studio', 'deluxe', 'twin', 'lounge', 'cowork', 'kitchen'];

/* ---------- walls ---------- */
function buildShell(r, def){
  const { w, d } = def;
  const walls = [];
  // floor
  const ft = woodTex().clone(); ft.repeat.set(w / 2.2, d / 2.2); ft.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: ft, roughness: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.userData.floor = true; r.add(floor);
  // ceiling + downlights
  const ceil = new THREE.Group();
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * T, d + 2 * T), M.ceil); cm.rotation.x = Math.PI / 2; cm.position.y = H; ceil.add(cm);
  for (let x = -w / 2 + 1; x < w / 2; x += 1.8) for (let z = -d / 2 + 1; z < d / 2; z += 1.8){
    const dl = new THREE.Mesh(new THREE.CircleGeometry(.06, 16), M.bulb); dl.rotation.x = Math.PI / 2; dl.position.set(x, H - .005, z); ceil.add(dl);
  }
  r.add(ceil); r.userData.ceil = ceil;

  for (const side of ['n', 's', 'e', 'w']){
    const L = (side === 'n' || side === 's') ? w : d;
    const ang = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[side];
    const pos = { n: [0, -d / 2], s: [0, d / 2], w: [-w / 2, 0], e: [w / 2, 0] }[side];
    const out = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[side];
    const g = new THREE.Group(); g.position.set(pos[0], 0, pos[1]); g.rotation.y = ang;
    g.userData.out = new THREE.Vector3(out[0], 0, out[1]); g.userData.p = new THREE.Vector3(pos[0], 1.4, pos[1]);
    const stub = new THREE.Group(); stub.position.copy(g.position); stub.rotation.y = ang;
    if (def.glass.includes(side)){
      bx(g, L + 2 * T, .1, .16, M.frame, 0, H - .1, -.08);
      const n = Math.max(2, Math.round(L / 1.4));
      for (let i = 0; i <= n; i++) bx(g, .06, H, .14, M.frame, -L / 2 + i * L / n, 0, -.07);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(L, H), M.window); pane.position.set(0, H / 2, -.07); pane.renderOrder = 2; g.add(pane);
      bx(stub, L + 2 * T, .08, .16, M.frame, 0, 0, -.08);
      if (def.kind === 'Your room'){ curtains(g, -L / 2 + .45, .12, 0, .6); curtains(g, L / 2 - .45, .12, 0, .6); }
    } else {
      const wm = bx(g, L + 2 * T, H, T, M.wall, 0, 0, -T / 2); wm.castShadow = false;
      bx(stub, L + 2 * T, .12, T, M.wall2, 0, 0, -T / 2).castShadow = false;
      if (def.door && def.door[0] === side){
        const at = def.door[1], lx = (side === 's' || side === 'w') ? -at : at;
        bx(g, .9, 2.1, .04, M.door, lx, 0, .02);
        bx(g, 1.0, .06, .06, M.frame, lx, 2.1, .03);
        for (const s of [-1, 1]) bx(g, .05, 2.1, .06, M.frame, lx + s * .475, 0, .03);
        bx(g, .14, .02, .04, M.steel, lx + .32, 1.0, .06);
        bx(stub, .9, .12, .05, M.door, lx, 0, .02);
      }
      if (def.accent === side){
        let mat;
        if (def.sign){ mat = new THREE.MeshStandardMaterial({ map: signTex(def.sign[0], def.sign[1]), roughness: .9 }); }
        else { const t = leafTex().clone(); t.repeat.set(L / 2.4, H / 2.4); t.needsUpdate = true; mat = new THREE.MeshStandardMaterial({ map: t, roughness: .95 }); }
        const sw = def.sign ? def.sign[3] : L, sx = def.sign ? ((side === 's' || side === 'w') ? -def.sign[2] : def.sign[2]) : 0;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(sw, def.sign ? sw * .625 : H), mat);
        pl.position.set(sx, def.sign ? 1.55 : H / 2, .004); pl.receiveShadow = true; pl.userData.label = def.sign ? 'Feature wall' : 'Botanical feature wall';
        g.add(pl);
      }
    }
    g.userData.stub = stub;
    r.add(g); r.add(stub); stub.visible = false; walls.push(g);
  }
  r.userData.walls = walls;
}

/* ---------- viewer ---------- */
let ui, renderer, scene, camera, controls, sunL, pointL, sky;
let current = null, mode = 'doll', ctx = {};
const built = {};
const keys = new Set();
const tweens = [];
let lastT = 0;

function injectUI(){
  const css = document.createElement('style');
  css.textContent = `
  body.inside-open{overflow:hidden}
  #inside{position:fixed;inset:0;z-index:100;background:linear-gradient(180deg,#dfe7e6,#f4f1ea);display:none}
  #inside.open{display:block}
  #insideStage{position:absolute;inset:0}
  #insideStage canvas{display:block;touch-action:none}
  .in-top{position:absolute;left:0;right:0;top:0;display:flex;gap:12px;align-items:center;padding:14px 20px;z-index:2;flex-wrap:wrap;
    background:rgba(244,241,234,.86);backdrop-filter:blur(10px);border-bottom:1px solid var(--line,#e2ddd2)}
  .in-top .in-back{background:none;border:1px solid var(--ink,#14201f);border-radius:999px;padding:8px 14px;font:600 .82rem Inter,sans-serif;cursor:pointer}
  .in-tabs{display:flex;gap:6px;overflow-x:auto;flex:1;scrollbar-width:none;align-items:center}
  .in-tabs small{font:600 .68rem Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--muted,#5d6b69);margin:0 4px 0 8px;white-space:nowrap}
  .in-tabs button,.in-modes button{white-space:nowrap;background:#fff;border:1px solid var(--line,#e2ddd2);border-radius:999px;padding:7px 13px;font:500 .82rem Inter,sans-serif;cursor:pointer}
  .in-tabs button.on,.in-modes button.on{background:var(--ink,#14201f);color:#fff;border-color:var(--ink,#14201f)}
  .in-modes{display:flex;gap:6px}
  .in-card{position:absolute;left:20px;bottom:20px;width:320px;z-index:2;background:rgba(255,255,255,.95);border:1px solid var(--line,#e2ddd2);
    border-radius:18px;padding:20px;box-shadow:0 20px 50px -20px rgba(20,32,31,.35)}
  .in-card .eyebrow{font-size:.72rem}
  .in-card h3{font:700 1.45rem Fraunces,Georgia,serif;margin:4px 0 2px}
  .in-card .meta{color:var(--muted,#5d6b69);font-size:.85rem}
  .in-card .pr{font:700 1.05rem Fraunces,Georgia,serif;margin:10px 0 6px}
  .in-card ul{list-style:none;font-size:.85rem;color:var(--muted,#5d6b69);margin:6px 0 14px}
  .in-card li{padding:5px 0;border-top:1px dashed var(--line,#e2ddd2)}
  .in-card li:before{content:'✓ ';color:var(--teal,#1f6f68);font-weight:700}
  .in-card .in-toggle{display:none;position:absolute;right:14px;top:14px;background:none;border:0;font-size:1rem;cursor:pointer}
  .in-hint{position:absolute;bottom:20px;left:50%;transform:translateX(-50%);z-index:2;font-size:.8rem;color:var(--muted,#5d6b69);
    background:rgba(255,255,255,.8);padding:8px 16px;border-radius:999px;border:1px solid var(--line,#e2ddd2);white-space:nowrap;pointer-events:none}
  .in-tip{position:fixed;z-index:3;pointer-events:none;background:var(--ink,#14201f);color:#fff;font:500 .78rem Inter,sans-serif;padding:6px 10px;border-radius:8px;opacity:0;transition:opacity .15s}
  @media (max-width:860px){
    .in-top{padding:10px 12px;gap:8px}
    .in-tabs{order:3;flex-basis:100%}
    .in-card{left:10px;right:10px;width:auto;bottom:10px;padding:14px 16px;max-height:46%;overflow:auto}
    .in-card.min ul,.in-card.min .pr,.in-card.min .btn{display:none}
    .in-card .in-toggle{display:block}
    .in-hint{display:none}
  }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'inside'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Furnished 3D interior');
  el.innerHTML = `
    <div id="insideStage"></div>
    <div class="in-top">
      <button class="in-back">← Back to tower</button>
      <div class="in-tabs">
        <small>Your room</small>${ORDER.slice(0, 3).map(k => `<button data-k="${k}">${ROOMS[k].name}</button>`).join('')}
        <small>Shared spaces</small>${ORDER.slice(3).map(k => `<button data-k="${k}">${ROOMS[k].name}</button>`).join('')}
      </div>
      <div class="in-modes"><button data-m="doll" class="on">Dollhouse</button><button data-m="eye">Walk inside</button></div>
    </div>
    <aside class="in-card">
      <button class="in-toggle" aria-label="Show details">▾</button>
      <div class="eyebrow" id="inLevel"></div>
      <h3 id="inName"></h3>
      <div class="meta" id="inMeta"></div>
      <div class="pr" id="inPrice"></div>
      <ul id="inItems"></ul>
      <a class="btn" href="#contact" id="inBook">Book a viewing</a>
    </aside>
    <div class="in-hint" id="inHint"></div>
    <div class="in-tip" id="inTip"></div>`;
  document.body.appendChild(el);
  ui = {
    el, stage: el.querySelector('#insideStage'), tip: el.querySelector('#inTip'), hint: el.querySelector('#inHint'),
    card: el.querySelector('.in-card'),
  };
  el.querySelector('.in-back').onclick = closeInterior;
  el.querySelectorAll('.in-tabs button').forEach(b => b.onclick = () => show(b.dataset.k));
  el.querySelectorAll('.in-modes button').forEach(b => b.onclick = () => setMode(b.dataset.m));
  el.querySelector('.in-toggle').onclick = () => { ui.card.classList.toggle('min'); };
  el.querySelector('#inBook').onclick = e => {
    e.preventDefault();
    const def = ROOMS[current];
    const sel = document.getElementById('roomSel'), unit = document.getElementById('unitField');
    if (sel && def.room) sel.value = def.room;
    if (unit) unit.value = ctx.unit || (def.room ? (ctx.level ? `Level ${ctx.level} · ${def.name}` : def.name) : `Tour of the ${def.name.toLowerCase()}`);
    closeInterior();
    document.getElementById('contact')?.scrollIntoView();
  };
}

function initGL(){
  mats();
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  ui.stage.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  camera = new THREE.PerspectiveCamera(55, 1, 0.03, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.addEventListener('start', () => { tweens.length = 0; });
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfc0, .9));
  sunL = new THREE.DirectionalLight(0xfff2dd, 1.8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -.0004;
  scene.add(sunL, sunL.target);
  pointL = new THREE.PointLight(0xffe2b8, 5, 0, 2); scene.add(pointL);
  sky = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 110, 64, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false }));
  sky.position.y = -4; scene.add(sky);
  addEventListener('resize', resize);
  const cv = renderer.domElement;
  let down = null;
  cv.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const hit = rayHit(e);
    if (!hit) return;
    if (mode === 'doll' && hit.object.userData.floor){ setMode('eye', hit.point); return; }
    if (mode === 'eye') walkTo(hit.point);
  });
  cv.addEventListener('pointermove', e => {
    const hit = rayHit(e), lab = hit && labelOf(hit.object);
    if (lab){ ui.tip.textContent = lab; ui.tip.style.opacity = 1; ui.tip.style.left = e.clientX + 14 + 'px'; ui.tip.style.top = e.clientY + 14 + 'px'; }
    else ui.tip.style.opacity = 0;
    cv.style.cursor = hit && (hit.object.userData.floor || mode === 'eye') ? 'pointer' : 'grab';
  });
  cv.addEventListener('pointerleave', () => ui.tip.style.opacity = 0);
  addEventListener('keydown', e => {
    if (!ui.el.classList.contains('open')) return;
    if (e.key === 'Escape') return closeInterior();
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)){
      if (mode !== 'eye') setMode('eye');
      keys.add(k); e.preventDefault();
    }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
}
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function visibleChain(o){ for (; o; o = o.parent) if (!o.visible) return false; return true; }
function rayHit(e){
  const rc = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  return ray.intersectObject(built[current], true).find(h => visibleChain(h.object) && !(h.object.material && h.object.material.transparent && h.object.material.opacity < .3)) || null;
}
function labelOf(o){ for (; o; o = o.parent) if (o.userData.label) return o.userData.label; return null; }

function resize(){
  if (!renderer) return;
  const w = ui.stage.clientWidth, h = ui.stage.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}

function tween(vec, to, dur = 900){ tweens.push({ vec, from: vec.clone(), to: to.clone(), t0: performance.now(), dur }); }
function runTweens(now){
  for (let i = tweens.length - 1; i >= 0; i--){
    const t = tweens[i], k = Math.min(1, (now - t.t0) / t.dur), e = 1 - Math.pow(1 - k, 3);
    t.vec.lerpVectors(t.from, t.to, e);
    if (k === 1) tweens.splice(i, 1);
  }
}

function dollPose(def){
  const dist = Math.max(def.w, def.d) * 1.25 + 2.5;
  return { pos: new THREE.Vector3(.62, .95, 1).normalize().multiplyScalar(dist), target: new THREE.Vector3(0, .5, 0) };
}
function clampXZ(v, def, m = .3){ v.x = THREE.MathUtils.clamp(v.x, -def.w / 2 + m, def.w / 2 - m); v.z = THREE.MathUtils.clamp(v.z, -def.d / 2 + m, def.d / 2 - m); return v; }

function setMode(m, at){
  mode = m;
  ui.el.querySelectorAll('.in-modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  const def = ROOMS[current];
  tweens.length = 0;
  if (m === 'doll'){
    const p = dollPose(def);
    controls.enableZoom = true; controls.rotateSpeed = .8;
    controls.minDistance = 3; controls.maxDistance = Math.max(def.w, def.d) * 3.2;
    controls.minPolarAngle = .15; controls.maxPolarAngle = 1.3;
    tween(camera.position, p.pos); tween(controls.target, p.target);
    ui.hint.textContent = 'Drag to rotate · Scroll to zoom · Tap the floor to walk in';
  } else {
    controls.enableZoom = false; controls.rotateSpeed = -.35;
    controls.minDistance = 0; controls.maxDistance = Infinity;
    controls.minPolarAngle = .5; controls.maxPolarAngle = 2.5;
    let eye;
    if (at) eye = clampXZ(new THREE.Vector3(at.x, 1.55, at.z), def, .45);
    else {
      const [side, a] = def.door || ['s', 0];
      eye = side === 's' ? new THREE.Vector3(a, 1.55, def.d / 2 - .6) : new THREE.Vector3(0, 1.55, def.d / 2 - .6);
      clampXZ(eye, def, .45);
    }
    const look = at ? new THREE.Vector3(0, 1.3, -def.d / 2) : new THREE.Vector3(0, 1.2, -def.d / 2 + .5);
    const dir = look.sub(eye).normalize().multiplyScalar(.05);
    tween(camera.position, eye, 1000); tween(controls.target, eye.clone().add(dir), 1000);
    ui.hint.textContent = 'Drag to look around · Tap the floor or use W A S D to walk';
  }
}
function walkTo(p){
  const def = ROOMS[current];
  const dest = clampXZ(new THREE.Vector3(p.x, camera.position.y, p.z), def, .35);
  const delta = dest.clone().sub(camera.position);
  tweens.length = 0;
  tween(camera.position, dest, 800); tween(controls.target, controls.target.clone().add(delta), 800);
}

function build(k){
  if (built[k]) return built[k];
  const def = ROOMS[k], r = new THREE.Group();
  seed = 7 + ORDER.indexOf(k) * 101;
  buildShell(r, def);
  def.furnish(r);
  r.traverse(o => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });
  scene.add(r); built[k] = r; return r;
}

function show(k){
  if (!ROOMS[k]) k = 'studio';
  current = k;
  ORDER.forEach(o => { if (built[o]) built[o].visible = o === k; });
  const def = ROOMS[k], r = build(k); r.visible = true;
  ui.el.querySelectorAll('.in-tabs button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const priv = def.kind === 'Your room';
  document.getElementById('inLevel').textContent = priv ? (ctx.unit ? `Unit ${ctx.unit}` : ctx.level ? `Level ${ctx.level} · Furnished room` : 'Furnished room') : 'Shared space · Level 2';
  document.getElementById('inName').textContent = def.name;
  document.getElementById('inMeta').textContent = def.meta;
  document.getElementById('inPrice').textContent = def.price;
  document.getElementById('inItems').innerHTML = def.items.map(i => `<li>${i}</li>`).join('');
  // light & shadow box for this room
  const s = Math.max(def.w, def.d);
  sunL.position.set(def.w * .35, 7, -def.d * 1.6); sunL.target.position.set(0, 0, 0);
  Object.assign(sunL.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: .5, far: 30 }); sunL.shadow.camera.updateProjectionMatrix();
  pointL.position.set(0, H - .4, 0); pointL.intensity = s > 6 ? 12 : 5;
  const p = dollPose(def);
  if (mode === 'doll' || !camera.position.lengthSq()){ mode = 'doll'; camera.position.copy(p.pos).multiplyScalar(1.4); controls.target.copy(p.target); }
  setMode(mode === 'eye' ? 'eye' : 'doll');
  if (history.replaceState) history.replaceState(null, '', '#inside-' + k);
}

function loop(now){
  const dt = Math.min(.05, (now - (lastT || now)) / 1000); lastT = now;
  runTweens(now);
  const def = ROOMS[current];
  if (mode === 'eye' && keys.size){
    const f = controls.target.clone().sub(camera.position).setY(0).normalize();
    const rgt = new THREE.Vector3(-f.z, 0, f.x), mv = new THREE.Vector3();
    if (keys.has('w') || keys.has('arrowup')) mv.add(f);
    if (keys.has('s') || keys.has('arrowdown')) mv.sub(f);
    if (keys.has('d') || keys.has('arrowright')) mv.add(rgt);
    if (keys.has('a') || keys.has('arrowleft')) mv.sub(rgt);
    if (mv.lengthSq()){ mv.normalize().multiplyScalar(1.6 * dt); camera.position.add(mv); controls.target.add(mv); }
  }
  controls.update();
  if (mode === 'eye' && !tweens.length){
    const before = camera.position.clone(); clampXZ(camera.position, def, .3);
    controls.target.add(camera.position.clone().sub(before));
  }
  // cut away walls between the camera and the room (dollhouse view)
  const r = built[current];
  for (const wg of r.userData.walls){
    const hide = camera.position.clone().sub(wg.userData.p).dot(wg.userData.out) > .05;
    wg.visible = !hide; wg.userData.stub.visible = hide;
  }
  r.userData.ceil.visible = camera.position.y < H - .05;
  renderer.render(scene, camera);
}

export function openInterior(k = 'studio', c = {}){
  if (!ui) injectUI();
  if (!renderer) initGL();
  ctx = c || {};
  ui.el.classList.add('open'); document.body.classList.add('inside-open');
  ui.card.classList.toggle('min', innerWidth < 860);
  mode = 'doll';
  resize();
  show(k);
  lastT = 0; renderer.setAnimationLoop(loop);
}
export function closeInterior(){
  if (!ui) return;
  ui.el.classList.remove('open'); document.body.classList.remove('inside-open');
  renderer && renderer.setAnimationLoop(null);
  keys.clear(); ui.tip.style.opacity = 0;
  if (location.hash.startsWith('#inside-') && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
}

/* open from any [data-inside] element, or from #inside-<room> links */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-inside]');
  if (!el) return;
  e.preventDefault();
  openInterior(el.dataset.inside, { level: el.dataset.level, unit: el.dataset.unitid });
});
function fromHash(){
  const m = location.hash.match(/^#inside-(\w+)/);
  if (m && ROOMS[m[1]]) openInterior(m[1]);
}
addEventListener('hashchange', fromHash);
fromHash();
window.asterInside = openInterior;
