(() => {
  const {cloud, homogeneous, heterogeneous, design} = frontierData;
  const plot = document.querySelector('#frontier-plot');
  const picker = document.querySelector('#point-choice');
  const totalPerOutput = 62.58;
  const fmt = new Intl.NumberFormat('en-US', {maximumFractionDigits: 3});
  const groups = {Homogeneous: homogeneous, Heterogeneous: heterogeneous, 'Named design': design};
  const colors = {Homogeneous: '#805573', Heterogeneous: '#126c69', 'Named design': '#ad6517'};
  const points = [];
  const designs = new Map(design.map(([x,y,label]) => [[x,y].join(), label]));
  for (const [group, rows] of Object.entries(groups)) {
    const options = document.createElement('optgroup');
    options.label = group;
    for (const [x, y, label] of rows) {
      const named = designs.get([x,y].join()) || (label === 'Cerebras CS-3' ? label : '');
      const match = points.find(p => p.x === x && p.y === y);
      if (match) continue;
      const caption = named && label !== named ? named + ' · ' + label : label;
      const index = points.length;
      points.push({x,y,group,caption,named});
      options.append(new Option(group + ' · ' + fmt.format(x) + ' tok/s', index));
    }
    picker.append(options);
  }
  let selected = points.findIndex(p => p.named === 'Maia 300 + CS-4');
  let markers = [];
  function selectPoint(index) {
    selected = index;
    const p = points[index];
    picker.value = String(index);
    document.querySelector('#config').textContent = p.caption || p.group + ' configuration · device details unavailable';
    document.querySelector('#rate').textContent = fmt.format(p.x);
    document.querySelector('#efficiency').textContent = Math.round(p.y * totalPerOutput).toLocaleString('en-US');
    markers.forEach((m,i) => m.classList.toggle('selected', i === index));
    document.querySelector('#prev-point').disabled = index === 0;
    document.querySelector('#next-point').disabled = index === points.length - 1;
  }
  picker.addEventListener('change', () => selectPoint(Number(picker.value)));
  document.querySelector('#prev-point').onclick = () => selectPoint(selected-1);
  document.querySelector('#next-point').onclick = () => selectPoint(selected+1);
  function svg(tag, attrs, content, parent = plot) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    if (content) el.textContent = content;
    parent.append(el);
    return el;
  }
  function render() {
    const width = plot.clientWidth;
    if (!width) return;
    const compact = width < 500;
    const h = compact ? 300 : 365;
    const left = 43, right = width-16, top = 34, bottom = h-46;
    const minX = Math.min(...cloud.map(p=>p[0]))*.85;
    const minY = Math.min(...cloud.map(p=>p[1]))*.78*totalPerOutput;
    const x = value => left + (right-left)*Math.log(value/minX)/Math.log(6800/minX);
    const y = value => bottom - (bottom-top)*Math.log(value/minY)/Math.log(1.4e9/minY);
    plot.replaceChildren();
    plot.setAttribute('viewBox', '0 0 '+width+' '+h);
    svg('text',{x:left,y:15},'Total tokens / $');
    for (const [v,label] of [[1000,'1k'],[1e4,'10k'],[1e5,'100k'],[1e6,'1M'],[1e7,'10M'],[1e8,'100M'],[1e9,'1B']]) {
      svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),class:'gridline'});
      svg('text',{x:left-6,y:y(v)+4,'text-anchor':'end'},label);
    }
    for (const [v,label] of [[10,'10'],[100,'100'],[1000,'1k'],[5000,'5k']]) {
      svg('text',{x:x(v),y:bottom+18,'text-anchor':'middle'},label);
    }
    svg('text',{x:width/2,y:h-3,'text-anchor':'middle'},'P50 interactivity (tokens/s per user)');
    function staircase(rows) {
      let path = 'M' + left + ' ' + y(rows[0][1] * totalPerOutput);
      for (const [rate, efficiency] of rows) {
        path += ' V' + y(efficiency * totalPerOutput) + ' H' + x(rate);
      }
      return path;
    }
    const wall = staircase(homogeneous);
    const silhouette = wall + ' V' + bottom + ' H' + left + ' Z';
    const defs = svg('defs', {});
    const bricks = svg('pattern', {
      id: 'wall-bricks', width: 20, height: 12, patternUnits: 'userSpaceOnUse'
    }, null, defs);
    svg('rect', {width: 20, height: 12, fill: '#d6bfd0'}, null, bricks);
    svg('path', {
      d: 'M0 0 H20 M0 6 H20 M0 12 H20 M5 0 V6 M15 6 V12',
      fill: 'none', stroke: '#fff8fc', 'stroke-width': 1
    }, null, bricks);
    const clip = svg('clipPath', {id: 'attainable-side'}, null, defs);
    svg('path', {d: silhouette}, null, clip);
    svg('path', {d: silhouette, fill: '#805573', opacity: .055});
    svg('path',{d:cloud.map(([a,b])=>'M'+x(a)+' '+y(b*totalPerOutput)+'h.1').join(' '),stroke:'#aca8b8','stroke-linecap':'round','stroke-width':2,opacity:.62});
    // Keep the brick face entirely on the attainable side of the measured edge.
    svg('path', {d: wall + ' V' + bottom, fill: 'none', stroke: 'url(#wall-bricks)',
      'stroke-width': 22, 'clip-path': 'url(#attainable-side)'});
    svg('path', {d: wall, fill: 'none', stroke: colors.Homogeneous, 'stroke-width': 2.5});
    svg('path', {d: staircase(heterogeneous), fill: 'none', stroke: colors.Heterogeneous, 'stroke-width': 2.5});

    // Use the same interactivity target as the arrow in the paper's Fig. 1c.
    const target = 250;
    const upperAt = rows => rows.find(([rate]) => rate >= target)[1] * totalPerOutput;
    const arrowX = x(target), wallY = y(upperAt(homogeneous)), mixedY = y(upperAt(heterogeneous));
    svg('path', {d: 'M' + arrowX + ' ' + wallY + ' V' + (mixedY + 4),
      stroke: '#25213b', 'stroke-width': 2.5, fill: 'none'});
    svg('path', {d: 'M' + arrowX + ' ' + mixedY + ' l -5 8 h 10 Z', fill: '#25213b'});
    const note = (tx, ty, label, color, anchor = 'start') => {
      svg('text', {x: tx, y: ty, class: 'wall-annotation', style: 'fill:' + color,
        'text-anchor': anchor}, label);
    };
    svg('line', {x1: arrowX, x2: arrowX, y1: wallY, y2: bottom + 4,
      stroke: '#514760', 'stroke-dasharray': '3 4'});
    note(arrowX, bottom + 18, String(target), '#25213b', 'middle');
    note(left + 4, mixedY - 10, compact ? 'Best mixed cluster' : 'Best cluster with a mix of devices', colors.Heterogeneous);
    note(x(1100), wallY + 30, compact ? 'Homogeneity wall' : 'Homogeneity wall · best single-type cluster',
      colors.Homogeneous, 'end');
    markers = points.map(p => {
      const cx=x(p.x), cy=y(p.y*totalPerOutput);
      const m=svg('g',{transform:'translate('+cx+' '+cy+')',class:'frontier-marker'});
      const glyph=svg(p.named?'rect':'circle',p.named
        ? {x:-3,y:-3,width:6,height:6,transform:'rotate(45)'}
        : {r:2.8});
      glyph.setAttribute('fill',colors[p.named?'Named design':p.group]);
      m.append(glyph);
      m.append(svg('circle',{r:7,class:'selection-ring',fill:'none',stroke:'#201d39','stroke-width':1.6}));
      return m;
    });
    // Nearest-point picking gives small marks a usable touch target.
    plot.onclick = event => {
      const rect = plot.getBoundingClientRect();
      const px = (event.clientX-rect.left)*width/rect.width;
      const py = (event.clientY-rect.top)*h/rect.height;
      let nearest = -1, distance = 16;
      points.forEach((p,i) => {
        const d = Math.hypot(px-x(p.x),py-y(p.y*totalPerOutput));
        if (d < distance) { nearest=i; distance=d; }
      });
      if (nearest >= 0) selectPoint(nearest);
    };
    selectPoint(selected);
  }
  render();
  let lastWidth = plot.clientWidth;
  new ResizeObserver(() => {
    if (plot.clientWidth !== lastWidth) { lastWidth = plot.clientWidth; render(); }
  }).observe(plot);
})();
