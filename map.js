'use strict';
const cityNames = {
  "-117.2,32.7": "San Diego",
  "-5.9,37.4": "Sevilla",
  "-0.7,44.8": "Bordeaux",
  "2.1,41.3": "Barcelona",
  "4.9,52.4": "Amsterdam",
  "5.5,51.4": "Eindhoven",
  "6.8,51.4": "Duisburg",
  "7,50.9": "Köln",
  "7.1,51.3": "Wuppertal",
  "8.5,49.5": "Mannheim",
  "8.7,49.4": "Heidelberg",
  "9.2,48.7": "Stuttgart",
  "9.2,48.8": "Stuttgart",
  "10.2,56.2": "Aarhus",
  "12.3,41.8": "Rome",
  "13.4,52.5": "Berlin",
  "13.5,52.4": "Berlin",
  "17.9,59.7": "Stockholm",
  "19.3,47.4": "Budapest",
  "42.5,42.2": "Kutaisi",
  "44.4,40.1": "Yerevan",
  "98.6,9.8": "Ranong",
  "100.6,13.9": "Bangkok",
  "100.7,13.7": "Bangkok",
  "113.3,23.4": "Guangzhou",
  "6.2,51.4": "Venlo",
  "6.8,51.2": "Düsseldorf",
  "10,53.6": "Hamburg",
  "9.5,55.5": "Kolding",
  "4.8,52.3": "Amsterdam",
  "-118.4,33.9": "Los Angeles",
  "2.5,49": "Paris",
  "11.1,60.2": "Oslo",
  "8.5,50": "Frankfurt",
  "-9.1,38.8": "Lisbon",
  "116.6,40.1": "Beijing",
  "29.3,40.9": "Istanbul",
  "7,51.5": "Essen",
  "8.7,50.1": "Frankfurt",
  "6.4,51.3": "Viersen"
};
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const view = d3.select(canvas);
const zoom = d3.zoom().scaleExtent([0.6, 48]).on('zoom', event => {
  transform = event.transform;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
});
let transform = d3.zoomIdentity, frame, width, height, ratio, land, routes, base;

function curve(project, [rail, lon, lat, destLon, destLat, count], lane) {
  const [x,y] = project([lon,lat]), [u,v] = project([destLon,destLat]);
  const dx = u-x, dy = v-y;
  const bend = (rail ? .145 : destLon-lon > 65 ? .255 : .19)
    + (lane-(count-1)/2) * (rail ? .057 : .066);
  return [x,y,(x+u)/2+2*dy*bend,(y+v)/2-2*dx*bend,u,v];
}

function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  ratio = Math.min(devicePixelRatio, 2);
  canvas.width = width*ratio;
  canvas.height = height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const unit = d3.geoMercator().scale(1).translate([0,0]);
  const points = [];
  for (const route of routes) {
    for (let lane=0; lane<route[5]; lane++) {
      const [x,y,a,b,u,v] = curve(unit,route,lane);
      for (let i=0;i<=32;i++) {
        const t=i/32, s=1-t;
        points.push([s*s*x+2*t*s*a+t*t*u,s*s*y+2*t*s*b+t*t*v]);
      }
    }
  }
  const [left,right] = d3.extent(points,p=>p[0]);
  const [top,bottom] = d3.extent(points,p=>p[1]);
  const scale = Math.min(.92*width/(right-left),.72*height/(bottom-top));
  base = unit.scale(scale).translate([width/2-scale*(left+right)/2,height*.52-scale*(top+bottom)/2]);
  view.call(zoom.transform,d3.zoomIdentity);
}

function draw() {
  const project = d3.geoMercator().scale(base.scale()*transform.k)
    .translate(transform.apply(base.translate())).clipExtent([[0,0],[width,height]]);
  ctx.clearRect(0,0,width,height);
  ctx.beginPath();
  d3.geoPath(project,ctx)(land);
  ctx.fillStyle='#0d0e19';
  ctx.fill();
  ctx.strokeStyle='#191a29';
  ctx.lineWidth=.55;
  ctx.stroke();
  const dots = new Map();
  ctx.lineCap='round';
  for (const route of routes) {
    const rail=route[0], color=rail?'#53caff':'#a580ff';
    for (let lane=0;lane<route[5];lane++) {
      const [x,y,a,b,u,v] = curve(project,route,lane);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(a,b,u,v);
      ctx.save();
      ctx.shadowColor=ctx.strokeStyle=rail?'#009cff':'#672aff';
      ctx.shadowBlur=10*ratio;
      ctx.globalAlpha=.13;
      ctx.lineWidth=4;
      ctx.stroke();
      ctx.shadowBlur=4*ratio;
      ctx.globalAlpha=.45;
      ctx.lineWidth=rail?1.35:1.18;
      ctx.stroke();
      ctx.shadowBlur=0;
      ctx.globalAlpha=.94;
      ctx.strokeStyle=color;
      ctx.stroke();
      ctx.restore();
      for (const [px,py] of [[x,y],[u,v]]) dots.set([px,py,rail].join(),[px,py,color,rail]);
    }
  }
  for(const [x,y,color,rail] of dots.values()){
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath();
    if(rail){ctx.rotate(Math.PI/4);ctx.rect(-2,-2,4,4)}
    else ctx.arc(0,0,2.2,0,2*Math.PI);
    ctx.shadowColor=ctx.strokeStyle=color;
    ctx.shadowBlur=5*ratio;
    ctx.fillStyle='#080916';
    ctx.fill();
    ctx.lineWidth=1.1;
    ctx.stroke();
    ctx.restore();
  }
  drawLabels(project);
}

function drawLabels(project) {
  const cities = new Map();
  for (const route of routes) {
    for (const start of [1,3]) {
      const point = route.slice(start,start+2);
      const name = cityNames[point.join(',')];
      if (!name) continue;
      const [x,y] = project(point);
      if (x<0 || y<0 || x>width || y>height) continue;
      const city = cities.get(name) || {name,x,y,count:0};
      city.count += route[5];
      cities.set(name,city);
    }
  }
  const boxes = Array.from(document.querySelectorAll('header,footer,nav'), el=>el.getBoundingClientRect());
  const placed = [];
  const visible = [...cities.values()].sort((a,b)=>b.count-a.count);
  ctx.save();
  ctx.font='500 12px system-ui, sans-serif';
  ctx.textBaseline='middle';
  ctx.lineWidth=3.5;
  ctx.lineJoin='round';
  ctx.strokeStyle='#080916';
  ctx.fillStyle='#dedbed';
  for (const {name,x,y} of visible) {
    if (transform.k<1.6 && placed.some(p=>Math.hypot(p.x-x,p.y-y)<30) && visible.filter(p=>Math.hypot(p.x-x,p.y-y)<40).length>3) continue;
    const w=ctx.measureText(name).width;
    for (const [a,b] of [[x+8,y],[x-w-8,y],[x-w/2,y-15],[x-w/2,y+15],
                          [x+7,y-14],[x+7,y+14],[x-w-7,y-14],[x-w-7,y+14]]) {
      if (a<5 || a+w>width-5 || b<11 || b>height-11) continue;
      if (boxes.some(r=>a<r.right+6 && a+w>r.left-6 && b<r.bottom+10 && b>r.top-10)) continue;
      if (visible.some(p=>p.x>a-6 && p.x<a+w+6 && Math.abs(p.y-b)<11)) continue;
      ctx.strokeText(name,a,b);
      ctx.fillText(name,a,b);
      boxes.push({left:a,right:a+w,top:b-9,bottom:b+9});
      placed.push({x,y});
      break;
    }
  }
  ctx.restore();
}

Promise.all([d3.json('vendor/world.json'),d3.json('routes.json'),d3.json('legs.json')]).then(([world,data,legs])=>{
  land=topojson.feature(world,world.objects.countries);
  const toggles = [...document.querySelectorAll('footer button')];
  function updateRoutes(){
    routes = toggles.flatMap((button,mode)=>{
      const split = button.getAttribute('aria-pressed')==='true';
      return (split ? legs : data).filter(route=>route[0]===mode);
    });
  }
  updateRoutes();
  for(const button of toggles){
    button.onclick=()=>{
      button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
      updateRoutes();
      if(transform.k===1 && !transform.x && !transform.y) resize();
      else draw();
    };
  }
  view.call(zoom);
  document.querySelectorAll('nav button').forEach((button,i)=>{
    button.onclick=()=>i===2?resize():view.call(zoom.scaleBy,i?1.6:1/1.6);
  });
  resize();
  new ResizeObserver(resize).observe(canvas);
}).catch(()=>{document.querySelector('header').textContent='Map unavailable. Reload to try again.'});
