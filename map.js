'use strict';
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
}

Promise.all([d3.json('vendor/world.json'),d3.json('routes.json')]).then(([world,data])=>{
  land=topojson.feature(world,world.objects.countries);
  routes=data;
  view.call(zoom);
  document.querySelectorAll('button').forEach((button,i)=>{
    button.onclick=()=>i===2?view.call(zoom.transform,d3.zoomIdentity):view.call(zoom.scaleBy,i?1.6:1/1.6);
  });
  resize();
  new ResizeObserver(resize).observe(canvas);
}).catch(()=>{document.querySelector('header').textContent='Map unavailable. Reload to try again.'});
