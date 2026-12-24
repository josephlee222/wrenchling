// a player for the Foreman: goes to whatever it aims at, keeps attacking, and leaves the red ground after a reaction time
module.exports = (arms, react = .45, slip = .1) => `const r=G.robots.find(r=>r.d.giant); const rel=()=>{release('L');release('R')}; if(!r||!r.alive||P.hp<=0){rel();input.x=input.y=0;return;}
 const c=Math.cos(G.cam.yaw),s=Math.sin(G.cam.yaw),go=(x,z)=>{const l=Math.hypot(x,z)||1;x/=l;z/=l;input.x=x*c-z*s;input.y=x*s+z*c};
 const a=r.a,h=r.hitP,on=r.st==='windup'||(r.st==='strike'&&!r.did); if(r._w!==r.atk+r.t0&&r.st==='windup'&&r.t<.05){r._w=1;r._miss=Math.random()<${slip};}
 if(on&&r.t>${react}*(r.st==='windup'?1:0)&&!r._miss&&P.act?.kind!=='tear'){ let out=null; if(a.shape==='fan'){const d=r.dist();if(d>a.inner-.4&&d<a.reach+.6){out=d<(a.inner+a.reach)/2-.6?[r.x-P.p.x,r.z-P.p.z]:[P.p.x-r.x,P.p.z-r.z];}} else if(h){const d=Math.hypot(P.p.x-h.x,P.p.z-h.z);if(d<a.radius+.5)out=d>.2?[P.p.x-h.x,P.p.z-h.z]:[1,0]; if(out&&Math.hypot(P.p.x,P.p.z)>11.5){out=[-out[1],out[0]];}}
  if(out){rel();go(out[0],out[1]);if(P.dodgeCd<=0&&r.st==='windup'&&r.t>a.windup*r.fast*.66)dodge();return;} }
 if(tearable()){rel();tear();return;}
 const tg=aimAt();if(!tg)return;const q=r.at(tg.part),dx=q.x-P.p.x,dz=q.z-P.p.z,gap=Math.hypot(dx,dz)-q.r;
 if(P.combo>=100&&gap<2.2&&!r.shut(tg.part)){rel();const n=performance.now()/1000;press('L');P.pressT.L=n;press('R');rel();return;}
 if(gap>1.1)go(dx,dz);else input.x=input.y=0;
 if(gap<2.2){const a=${JSON.stringify(arms)}[Math.floor(i/50)%${arms.length}],o=a==='L'?'R':'L';if(G.arms[a]==='breaker'){if(P.act?.kind==='charge'){if(P.act.t>.62)rel();}else if(!P.act){rel();press(a);}}else{release(o);if(!P.held[a])press(a);}}else rel();`;
