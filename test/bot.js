// a simple player: walks in, keeps attacking with the given arms, dodges late in each wind-up
module.exports = (arms, skill = 1) => `const r=G.robots.filter(r=>r.alive&&r.st!=='drop').sort((a,b)=>a.dist()-b.dist())[0]; const rel=()=>{release('L');release('R')}; if(!r||P.hp<=0){rel();input.x=input.y=0;return;}
 const d=r.dist(),dx=(r.x-P.p.x)/d,dz=(r.z-P.p.z)/d,c=Math.cos(G.cam.yaw),s=Math.sin(G.cam.yaw),go=(x,z)=>{input.x=x*c-z*s;input.y=x*s+z*c};
 for(const q of G.robots) if(${skill}>Math.random()*20&&q.alive&&((q.st==='windup'&&q.t>.72*q.fast)||(q.st==='strike'&&q.a.shape==='line'))&&q.dist()<6&&P.dodgeCd<=0&&P.act?.kind!=='dodge'){rel();go(dz,-dx);dodge();return;}
 if(d>3) go(dx,dz); else input.x=input.y=0;
 if(tearable()&&!G.noTear){tear();return;}
 if(P.combo>=100&&d<4){rel();const n=performance.now()/1000;press('L');P.pressT.L=n;press('R');self.finN=(self.finN||0)+1;rel();return;}
 if(d<3.8){ const a=${JSON.stringify(arms)}[Math.floor(i/50)%${arms.length}]; const o=a==='L'?'R':'L'; if(G.arms[a]==='breaker'){ if(P.act?.kind==='charge'){ if(P.act.t>.62) rel(); } else if(!P.act){ rel(); press(a);} } else { release(o); if(!P.held[a]) press(a);} }`;
