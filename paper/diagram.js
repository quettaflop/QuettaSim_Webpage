// Draw both packages in the same isometric coordinate system.
const board = document.querySelector('#board');
function draw(tag, attrs, parent = board) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  parent.append(el);
  return el;
}
function label(x, y, value, color) {
  draw('text', {x, y, fill: color, 'font-family': 'Menlo, monospace', 'font-size': 11, 'letter-spacing': 1.4}).textContent = value;
}
function chip(x, y, tint, side) {
  const group = draw('g', {transform: 'translate(' + x + ' ' + y + ') matrix(1 .48 -1 .48 0 0)'});
  const square = (offset, size, fill, stroke) => draw('rect', {x: offset, y: offset, width: size, height: size, fill, stroke, 'stroke-width': 1}, group);
  for (let k = 0; k < 4; k++) square(-43 - k * 2, 86, side, tint);
  for (let i = -39; i <= 31; i += 7) {
    draw('path', {d: 'M ' + i + ' 38 v 10 M 37 ' + i + ' h 11', stroke: tint, opacity: .7}, group);
  }
  square(-44, 76, side, tint);
  square(-38, 64, '#262540', tint);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
    draw('rect', {x:-34+i*14.5,y:-34+j*14.5,width:11,height:11,fill:tint,opacity:.34+.12*((i+j)%4)}, group);
}
for (let x=-480;x<1000;x+=26) {
  for (const slope of [-.48,.48]) draw('line',{x1:x,y1:0,x2:x+310/slope,y2:310,stroke:'#b9b4dd',opacity:.09});
}
for (let k=0;k<5;k++) {
  const y=165+k*5;
  const path='M 132 '+y+' l 70 34 92 -45 70 34';
  draw('path',{d:path,fill:'none',stroke:'#6c8a9e','stroke-width':1.6});
  if(k===2) draw('path',{d:path,fill:'none',stroke:'#a3ffed','stroke-width':3,class:'packet',pathLength:242});
}
chip(133,160,'#84eedd','#275657');
chip(365,177,'#dbb0ef','#554165');
label(64,60,'PREFILL POOL','#8de9dd');
label(311,77,'DECODE POOL','#e0bbef');
label(180,272,'KV CACHE TRANSFER','#c6c0da');
draw('path',{d:'M 131 69 v 27 M 366 86 v 25 M 248 254 v -48',stroke:'#c6c0da','stroke-dasharray':'2 4'});
const button=document.querySelector('#motion');
function setPaused(paused) {
  board.classList.toggle('paused',paused);
  button.textContent=paused?'▶':'Ⅱ';
  button.setAttribute('aria-label',paused?'Play animation':'Pause animation');
}
const preference=matchMedia('(prefers-reduced-motion: reduce)');
setPaused(preference.matches);
preference.addEventListener('change', e=>setPaused(e.matches));
button.addEventListener('click',()=>setPaused(!board.classList.contains('paused')));

for (const atlas of document.querySelectorAll('.hardware-atlas')) {
  const control = atlas.querySelector('.hardware-motion');
  function setHardwarePaused(paused) {
    atlas.classList.toggle('motion-paused', paused);
    control.textContent = paused ? 'Play motion' : 'Pause motion';
  }
  setHardwarePaused(preference.matches);
  preference.addEventListener('change', event => setHardwarePaused(event.matches));
  control.addEventListener('click', () => setHardwarePaused(!atlas.classList.contains('motion-paused')));
}
