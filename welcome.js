// Greeting artwork derives from Caveat; see assets/handwriting-LICENSE.txt.
(()=>{
 const root=document.getElementById('welcome-banner');
 if(!root)return;
 const pen=root.querySelector('.welcome-pen'),svg=root.querySelector('.welcome-writing');
 const pointAt=(el,n)=>{const p=el.getPointAtLength(n);const m=el.transform.baseVal.consolidate();return m?p.matrixTransform(m.matrix):p};
 const view=svg.viewBox.baseVal,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const strokes=[...svg.querySelectorAll('mask .trace')].map(el=>({el,length:el.getTotalLength()}));
 const unit=view.width/240;
 const total=strokes.reduce((n,s)=>n+s.length,0),settings={duration:5.2,background:true};
 let token=0,frame=0,visible=true,started=false;
 const ease=t=>t*t*(3-2*t);
 function finish(){root.querySelector('.final-ink').style.display='';root.querySelector('.animated-ink').style.display='none';root.querySelectorAll('.letter').forEach(e=>e.removeAttribute('mask'));strokes.forEach(s=>{s.el.style.opacity='1';s.el.style.strokeDashoffset='0'});pen.style.opacity='0';root.dataset.writing='false'}
 function replay(){
   const id=++token;cancelAnimationFrame(frame);
   if(reduce.matches){finish();return}
   root.querySelectorAll('.letter').forEach(e=>e.setAttribute('mask',e.dataset.mask));
   root.querySelector('.final-ink').style.display='none';root.querySelector('.animated-ink').style.display='';
   const first=pointAt(strokes[0].el,0),timeline=[];
   strokes.forEach(s=>{s.el.style.strokeDasharray=(s.length+1)+' '+(s.length+2);s.el.style.strokeDashoffset=String(s.length+1);s.el.style.opacity='0'});
   pen.style.transition='none';pen.style.opacity='0';
   timeline.push({kind:'enter',from:{x:first.x-2*unit,y:first.y-3*unit},to:first,ms:350,height:1.5});
   strokes.forEach((s,i)=>{
     timeline.push({kind:'write',s,ms:Math.max(65,s.length/total*settings.duration*1000)});
     const from=pointAt(s.el,s.length);
     if(i<strokes.length-1){const to=pointAt(strokes[i+1].el,0),distance=Math.hypot(to.x-from.x,to.y-from.y);timeline.push({kind:'move',from,to,ms:60+distance/unit*7,height:Math.min(4.5,distance*.018)});}
     else timeline.push({kind:'leave',from,to:{x:from.x+4*unit,y:from.y-2*unit},ms:650,height:1.5});
   });
   let i=0,start=0,clock=0,realLast=null;
   root.dataset.writing='true';
   const place=(p,lift,opacity)=>{pen.style.left=(p.x/view.width*100)+'%';pen.style.top=(p.y/view.height*100)+'%';pen.style.opacity=String(opacity);pen.style.rotate='0deg'};
   function tick(now){
     if(id!==token)return;
     const dtReal=realLast===null?0:Math.max(0,now-realLast);realLast=now;
     if(document.hidden||!visible){frame=requestAnimationFrame(tick);return}
     clock+=Math.min(dtReal,32);now=clock;
     while(i<timeline.length&&now-start>=timeline[i].ms){const s=timeline[i];if(s.kind==='write'){s.s.el.style.strokeDashoffset='0';s.s.el.style.opacity='1'}start+=s.ms;i++;}
     if(i===timeline.length){finish();return}
     const s=timeline[i],t=Math.min(1,(now-start)/s.ms);let p,lift=0,opacity=1;
     if(s.kind==='write'){
       // Hand-traced strokes follow the original Caveat letterform and writing order.
       const u=t+Math.sin(t*2*Math.PI)*.012;
       s.s.el.style.opacity='1';s.s.el.style.strokeDashoffset=String((1-u)*(s.s.length+1));p=pointAt(s.s.el,s.s.length*u);
     }else{
       const u=ease(t);lift=Math.sin(Math.PI*t)*s.height;
       p={x:s.from.x+(s.to.x-s.from.x)*u,y:s.from.y+(s.to.y-s.from.y)*u-lift};
       if(s.kind==='leave')opacity=1-ease(Math.max(0,(t-.5)*2));
       if(s.kind==='enter')opacity=ease(t);
     }
     place(p,lift,opacity);
     frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
 }
 
 reduce.addEventListener('change',()=>{if(reduce.matches){++token;cancelAnimationFrame(frame);finish()}});
 finish();
 const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible&&!started){started=true;replay()}},{threshold:.2});observer.observe(root);
})();
