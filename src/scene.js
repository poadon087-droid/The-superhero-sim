import { CITY_BY_ID, CITY_DEFS } from './data.js';
import { fieldCall } from './dispatch.js';
import { SITES } from './simulation.js';

// Deliberately schematic coastlines. Coordinates are longitude/latitude, not borders.
const LAND = [
  [[-168,68],[-145,70],[-130,55],[-124,49],[-123,40],[-117,32],[-110,29],[-105,23],[-97,18],[-90,20],[-86,16],[-82,9],[-77,8],[-80,23],[-81,25],[-80,32],[-75,36],[-70,43],[-60,47],[-55,51],[-64,57],[-75,57],[-80,64],[-95,70],[-110,72],[-125,69],[-140,72],[-168,68]],
  [[-81,12],[-72,12],[-61,8],[-52,5],[-45,0],[-35,-8],[-39,-17],[-45,-23],[-48,-28],[-52,-34],[-58,-39],[-66,-55],[-72,-52],[-75,-40],[-72,-30],[-70,-19],[-76,-8],[-80,0],[-81,12]],
  [[-52,83],[-25,81],[-20,73],[-28,65],[-42,60],[-52,64],[-58,72],[-52,83]],
  [[-10,36],[-9,43],[-5,48],[-9,51],[-5,56],[3,58],[8,55],[12,57],[8,62],[14,70],[26,71],[30,61],[42,57],[50,57],[60,60],[72,66],[90,72],[110,73],[140,70],[160,66],[179,65],[179,52],[160,55],[145,49],[140,44],[132,42],[130,35],[121,30],[120,23],[110,20],[106,10],[100,5],[98,16],[91,22],[85,21],[78,8],[73,15],[68,24],[60,25],[55,18],[48,15],[42,23],[35,30],[29,31],[27,36],[20,39],[16,40],[12,44],[7,43],[3,44],[-1,43],[-10,36]],
  [[-17,37],[-4,36],[10,37],[24,32],[32,31],[35,22],[43,12],[51,11],[48,3],[42,-12],[35,-20],[32,-29],[20,-35],[13,-33],[12,-20],[8,-5],[2,5],[-6,5],[-13,9],[-17,20],[-17,37]],
  [[112,-11],[130,-12],[137,-16],[145,-15],[153,-25],[151,-34],[140,-39],[128,-34],[116,-35],[113,-25],[112,-11]],
  [[130,32],[133,34],[136,35],[140,40],[145,44],[142,37],[138,34],[135,33],[130,32]],
  [[-8,50],[-6,58],[-3,59],[0,55],[1,51],[-3,50],[-8,50]],
  [[46,-13],[50,-16],[49,-25],[44,-26],[43,-20],[46,-13]],
  [[95,5],[105,3],[115,-5],[123,-8],[115,-9],[105,-6],[95,5]],
  [[166,-34],[175,-37],[178,-42],[171,-46],[166,-43],[173,-40],[166,-34]],
  [[-180,-65],[-140,-68],[-90,-65],[-45,-68],[0,-67],[45,-68],[90,-65],[140,-68],[180,-65],[180,-90],[-180,-90],[-180,-65]]
];
const LEVELS = ['GLOBAL', 'COUNTRY', 'CITY', 'CHARACTER'];
const colors = { patrol: '#ff806c', relief: '#83d9c7', rest: '#edc77b' };

// Stylized districts, not replicas. Roof, front, side, park and height scale.
const DISTRICTS = {
  nyc:    ['#96b9bf', '#426773', '#355563', '#437965', 1.45],
  london: ['#c4b398', '#926957', '#70544a', '#588267', .85],
  sao:    ['#e1bb97', '#ad7964', '#856356', '#568356', 1.10],
  tokyo:  ['#bfc8d4', '#77879e', '#546880', '#628176', 1.25],
  nairobi:['#dfc490', '#a78059', '#816644', '#82915a', .80]
};

export class Scene {
  constructor(canvas, onSelect, onLevel) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSelect = onSelect;
    this.onLevel = onLevel;
    this.level = 0;
    this.selected = 'london';
    this.camera = { x: 0, y: 8, height: 210, tilt: 0 };
    this.markers = [];
    canvas.addEventListener('click', e => {
      if (this.level > 1) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      const hit = this.markers.map(m => ({ ...m, distance: Math.hypot(x - m.x, y - m.y) })).sort ( (a, b) => a.distance - b.distance )[0];
      if (hit && hit.distance < 30) this.onSelect(hit.id);
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.setLevel(this.level + (e.deltaY > 0 ? -1 : 1));
      this.onLevel(this.level);
    }, { passive: false });
  }
  setLevel(level) { this.level = Math.max(0, Math.min(3, level)); }
  setSelected(id) { if (Object.hasOwn(CITY_BY_ID, id)) this.selected = id; }
  project(x, y, z = 0) {
    const { camera, width, height, scale } = this;
    return [width / 2 + (x - camera.x + (y - camera.y) * camera.tilt * .48) * scale, height / 2 - ((y - camera.y) * Math.cos(camera.tilt) + z * Math.sin(camera.tilt)) * scale];
  }
  polygon(points, fill, stroke, lineWidth = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    points.forEach((p, i) => { const [x, y] = this.project(...p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }
  line(points, color, width = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    points.forEach((p, i) => { const [x, y] = this.project(...p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  circle(x, y, radius, fill, stroke) {
    const ctx = this.ctx;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  cube(x, y, w, d, h, palette, base = 0) {
    const x1 = x - w / 2, x2 = x + w / 2, y1 = y - d / 2, y2 = y + d / 2;
    this.polygon([[x1,y1,base],[x2,y1,base],[x2,y1,h],[x1,y1,h]], palette[1]);
    this.polygon([[x2,y1,base],[x2,y2,base],[x2,y2,h],[x2,y1,h]], palette[2]);
    this.polygon([[x1,y1,h],[x2,y1,h],[x2,y2,h],[x1,y2,h]], palette[0], 'rgba(205,232,219,.16)', .5);
  }
  drawCity(world) {
    const city = CITY_BY_ID[world.player.city];
    const cx = city.lon, cy = city.lat;
    const palette = DISTRICTS[city.id], district = CITY_DEFS.indexOf(city);
    const call = fieldCall(world);
    this.polygon([[cx-.36,cy-.36],[cx+.36,cy-.36],[cx+.36,cy+.36],[cx-.36,cy+.36]], '#304c49', '#6c8980');
    // Streets and blocks are intentionally abstract, not a map of the real city.
    for (let i = -3; i <= 3; i++) {
      const t = i * .1;
      this.line([[cx-.35,cy+t],[cx+.35,cy+t]], '#506765', Math.max(1, this.scale * .013));
      this.line([[cx+t,cy-.35],[cx+t,cy+.35]], '#506765', Math.max(1, this.scale * .013));
      this.line([[cx-.35,cy+t],[cx+.35,cy+t]], 'rgba(233,217,170,.32)', Math.max(.5, this.scale * .001));
    }
    const objects = [];
    for (let ix = -3; ix < 3; ix++) for (let iy = -3; iy < 3; iy++) {
      const x = (ix + .5) * .1, y = (iy + .5) * .1;
      // Keep interaction locations and the central approach visually clear.
      if (Object.values(SITES).some(s => Math.hypot(x-s.x, y-s.y) < .08) || Math.abs(x) < .06) continue;
      const hash = Math.abs((ix * 37 + iy * 19 + ix * iy * 11 + district * 13) % 9);
      const bx = cx+x, by = cy+y;
      if (hash < 2) {
        this.polygon([[bx-.04,by-.04],[bx+.04,by-.04],[bx+.04,by+.04],[bx-.04,by+.04]], palette[3]);
        for (const offset of [-.02,0,.02]) objects.push({ kind: 'tree', x: bx+offset, y: by+offset*.7 });
      } else {
        const h = (.025 + hash * .009) * palette[4];
        this.polygon([[bx-.03,by-.028],[bx+.03,by-.028],[bx+.03+h*.3,by+h*.44],[bx-.03+h*.3,by+h*.44]], '#263c3c');
        objects.push({ x: bx, y: by, w: .049 + hash * .002, d: .055, h, kind: 'building', hash });
      }
    }
    if (call.status === 'active') {
      const tx = cx + call.stop.x, ty = cy + call.stop.y;
      this.line([[cx+world.player.x,cy+world.player.y],[tx,ty]], '#d1baff', 1.5);
    }
    for (const [key, site] of Object.entries(SITES)) objects.push({ x: cx+site.x, y: cy+site.y, kind: 'site', key });
    // Markers are a navigation overlay, not geometry: roofs must not hide them.
    objects.sort((a,b) => Number(a.kind === 'site') - Number(b.kind === 'site') || b.y - a.y);
    objects.push({ x: cx+world.player.x, y: cy+world.player.y, kind: 'player' });
    for (const o of objects) {
      if (o.kind === 'building') {
        this.cube(o.x,o.y,o.w,o.d,o.h,palette);
        const front = o.y-o.d/2;
        if (this.camera.height < 1.6) {
          for (let z = .014; z < o.h; z += .017) {
            this.line([[o.x-o.w*.34,front,z],[o.x+o.w*.34,front,z]], '#dacdaf', Math.max(1,this.scale*.0025));
          }
          this.cube(o.x+.006,o.y,.018,.014,o.h+.008,palette,o.h);
        }
      } else if (o.kind === 'tree') {
        const [x,y] = this.project(o.x,o.y,.02), r = this.scale*.011;
        this.circle(x,y,r,'#274e43'); this.circle(x-r*.24,y-r*.35,r*.78,'#72a67b');
      } else if (o.kind === 'site') {
        const [x,y] = this.project(o.x,o.y,.005);
        this.circle(x,y,Math.max(7,Math.min(20,this.scale*.021)), 'rgba(12,29,30,.75)', colors[o.key]);
        this.circle(x,y,Math.max(3,Math.min(7,this.scale*.008)), colors[o.key]);
        if (this.camera.height < 2) {
          this.ctx.fillStyle = colors[o.key]; this.ctx.font = '600 11px system-ui'; this.ctx.textAlign = 'center';
          this.ctx.fillText(SITES[o.key].label.toUpperCase(), x, y - Math.max(12, this.scale*.028));
        }
      } else {
        const [x,y] = this.project(o.x,o.y,.014);
        const r = Math.max(3,Math.min(9,this.scale*.008));
        const suit = { flash: '#f5a567', titan: '#aaa0ff', human: '#68d6bd' }[world.player.archetype];
        this.circle(x,y+r*.7,r*1.4,'#283f3c');
        this.circle(x,y,r,suit,'#e6eee3');
        this.circle(x,y-r*1.25,r*.63,'#ffe3b4','#283f3c');
      }
    }
    if (call.status === 'active') {
      const [x,y] = this.project(cx+call.stop.x,cy+call.stop.y);
      this.circle(x,y,12,null,'#e0ceff');
      this.ctx.font = 'bold 12px system-ui'; this.ctx.textAlign = 'center';
      const labelX = Math.max(54, Math.min(this.width-54,x));
      const labelY = Math.max(24, Math.min(this.height-8,y-18));
      this.ctx.fillStyle = '#382d4b'; this.ctx.fillRect(labelX-50,labelY-14,100,19);
      this.ctx.fillStyle = '#efe6ff'; this.ctx.fillText(call.stop.label.toUpperCase(),labelX,labelY);
    }
  }
  render(world, dt) {
    const canvas = this.canvas, ctx = this.ctx;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    if (canvas.width !== Math.round(width*dpr) || canvas.height !== Math.round(height*dpr)) { canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr); }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    this.width = width; this.height = height;
    const selected = CITY_BY_ID[this.selected], current = CITY_BY_ID[world.player.city];
    const target = this.level === 0 ? { x: 0, y: 6, height: Math.max(200, 380 / (width / height)), tilt: 0 } :
      this.level === 1 ? { x: selected.lon, y: selected.lat, height: 48, tilt: 0 } :
      this.level === 2 ? { x: current.lon, y: current.lat, height: Math.min(1.88, Math.max(.95, .98 * height / width)), tilt: .48 } :
      { x: current.lon + world.player.x, y: current.lat + world.player.y, height: .30, tilt: .65 };
    const blend = 1 - Math.exp(-Math.min(dt, .1) * 4);
    // Log interpolation keeps zoom motion legible across orders of magnitude.
    const focusBlend = 1 - Math.exp(-Math.min(dt, .1) * 14);
    this.camera.x += (target.x - this.camera.x) * focusBlend;
    this.camera.y += (target.y - this.camera.y) * focusBlend;
    this.camera.height *= Math.exp(Math.log(target.height / this.camera.height) * blend);
    this.camera.tilt += (target.tilt - this.camera.tilt) * blend;
    this.scale = height / this.camera.height;
    ctx.fillStyle = '#102b32'; ctx.fillRect(0,0,width,height);
    if (this.camera.height > 2) {
      for (let lat = -60; lat <= 60; lat += 30) this.line([[-180,lat],[180,lat]], 'rgba(130,177,170,.10)');
      for (let lon = -150; lon <= 150; lon += 30) this.line([[lon,-90],[lon,90]], 'rgba(130,177,170,.10)');
      for (const land of LAND) this.polygon(land, '#466b60', '#71958a', .8);
    } else {
      ctx.fillStyle = '#43655b'; ctx.fillRect(0,0,width,height);
      this.drawCity(world);
    }
    this.markers = [];
    if (this.level < 2 && this.camera.height > 2) {
      for (const city of CITY_DEFS) {
        const [x,y] = this.project(city.lon,city.lat);
        if (x < -80 || x > width+80 || y < -30 || y > height+30) continue;
        const active = city.id === this.selected, currentCity = city.id === world.player.city;
        this.circle(x,y,active ? 9 : 6, active ? '#e8c77f' : '#8dd8c6', '#132c2b');
        if (currentCity) this.circle(x,y,13,null,'#e9dcae');
        ctx.textAlign = 'left'; ctx.font = `${active ? '700' : '600'} 11px system-ui`;
        ctx.fillStyle = '#e5f0e8'; ctx.fillText(city.name.toUpperCase(), x+14, y+4);
        this.markers.push({ id: city.id, x, y });
      }
    }
  }
}
export { LEVELS };
