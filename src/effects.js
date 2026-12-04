import * as T from 'three';

// One bounded point cloud for all transient particles; no mesh per particle.
const LIMIT=160;
const styles={
  plant:[0x9aca62,10,.42],shovel:[0xba9060,8,.35],
  shoot:[0xc8f07a,5,.22],hit:[0xd9ec88,9,.30],
  zombieDown:[0xa0ba75,15,.55],plantDown:[0x88af50,12,.45],
  sun:[0xffd85c,12,.50],mower:[0xc6b18a,14,.45],
  freeze:[0x9de8ff,12,.45],explode:[0xffa342,35,.65],armed:[0xe2c37f,8,.35]
};
export function createEffects(scene){
  const positions=new Float32Array(LIMIT*3),colors=new Float32Array(LIMIT*3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
  geometry.setDrawRange(0,0);
  const material=new T.PointsMaterial({size:5,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.92,depthWrite:false});
  const cloud=new T.Points(geometry,material);cloud.frustumCulled=false;scene.add(cloud);
  const particles=[];let serial=0;
  function burst(name,event){
    const spec=styles[name];
    if(!spec||!event||!Number.isFinite(event.x)||!Number.isFinite(event.row))return;
    const [color,count,life]=spec;
    const y=name==='shoot'||name==='hit'||name==='zombieDown'?.65:name==='sun'?.45:.16;
    for(let i=0;i<count;i++){
      if(particles.length>=LIMIT)particles.shift();
      const a=(serial++*2.39996323)%(Math.PI*2);
      const speed=(name==='explode'?2.4: .45)+(i%4)*.24;
      particles.push({x:event.x-4,y,z:event.row-2,vx:Math.cos(a)*speed,vy:.6+(i%3)*.35,vz:Math.sin(a)*speed,
        age:0,life:life*(.8+(i%4)*.10),color:new T.Color(color)});
    }
  }
  function update(dt){
    let n=0;
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.age+=dt;
      if(p.age>=p.life){particles.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y=Math.max(.035,p.y+p.vy*dt);p.z+=p.vz*dt;p.vy-=3.5*dt;
      const fade=1-p.age/p.life*.8;
      positions.set([p.x,p.y,p.z],n*3);
      colors.set([p.color.r*fade,p.color.g*fade,p.color.b*fade],n*3);n++;
    }
    geometry.setDrawRange(0,n);
    geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;
  }
  function clear(){particles.length=0;geometry.setDrawRange(0,0);serial=0;}
  return {burst,update,clear,resize(pixelsPerUnit){material.size=Math.max(2,.10*pixelsPerUnit);}};
}
