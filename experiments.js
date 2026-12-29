'use strict';

(() => {
  const names = Object.keys(experiments);
  const taskNames = names.slice(1);
  const models = ['ChangeJEPA', 'LeWM'];
  const imgRoot = 'assets/experiments/';

  // Keep the selected experiment visible in the horizontal section index.
  const chapters = $$('.chapters a');
  const destinations = chapters.map(a => $(a.hash));
  function markChapter() {
    const edge = $('header').offsetHeight + $('.chapter-bar').offsetHeight + 32;
    const active = destinations.reduce((index, el, i) =>
      el.getBoundingClientRect().top <= edge ? i : index, 0);
    const link = chapters[active];
    if (link.hasAttribute('aria-current')) return;
    chapters.forEach(a => a.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'location');
    const strip = link.parentElement;
    strip.scrollLeft = link.offsetLeft + link.offsetWidth / 2 - strip.clientWidth / 2;
  }
  window.addEventListener('scroll', markChapter, {passive: true});
  window.addEventListener('resize', markChapter);
  markChapter();

  // A switch works with click, touch, arrow keys or direct activation from code.
  function switcher(selector, options, onSelect, initial = 0) {
    const root = $(selector);
    const buttons = options.map((name, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.addEventListener('click', () => select(i));
      button.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const next = buttons[(i + step + options.length) % options.length];
        next.focus();
        next.click();
      });
      root.append(button);
      return button;
    });
    function select(index) {
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      onSelect(options[index], index);
    }
    select(initial);
    return select;
  }

  function bars(selector, labels, values, timing = false) {
    const root = $(selector);
    const max = timing ? Math.max(...values.map(v => v[0])) : 100;
    const d = timing ? 1 : 2;
    labels.forEach((label, i) => {
      const [mean, sd] = values[i];
      if (!root.children[i]) {
        const accent = timing ? i === 0 : i === values.length - 1;
        root.insertAdjacentHTML('beforeend', `<div class="measure${accent ? ' accent' : ''}">
          <div><span>${label}</span><b></b></div><div class="track"><i></i></div>
        </div>`);
      }
      const line = root.children[i];
      line.querySelector('b').innerHTML = `${mean.toFixed(d)} <small>± ${sd.toFixed(d)}${timing ? ' ms' : ''}</small>`;
      line.querySelector('i').style.width = mean / max * 100 + '%';
    });
  }

  const findings = {
    Mean: 'A feature residual measures a shift in the image embedding. A geometric change measures physical motion such as displacement or rotation.',
    TwoRoom: 'Future features reach 100% on TwoRoom. All three targets differ by less than one percentage point.',
    PushT: 'Predicting how the pusher and block move raises success by 24.67 percentage points over feature residuals.',
    Reacher: 'Predicting two joint rotations solves every trial. Both feature targets also exceed 99% success.',
    Cube: 'On Cube, feature residuals lead geometric changes by 1.33 percentage points.'
  };
  switcher('#ablation .scope', names, task => {
    const {components, targets} = experiments[task];
    bars('#targets', ['Future features', 'Feature residuals', 'Geometric changes'], targets);
    bars('#components', ['LeWM', 'Joint · feature score', 'Joint · change score', 'Joint · visual feedback', 'ChangeJEPA'], components);
    $('#target-note').textContent = findings[task];
  });

  // The five measured fractions are drawn at their actual positions on a linear axis.
  const fractions = [10, 25, 50, 75, 100];
  const curve = $('#curve-plot');
  let curveTask = 'Mean';
  let fraction = 0;
  function inspectPoint(i) {
    fraction = i;
    const rows = experiments[curveTask].training;
    $$('#curve-plot .point').forEach((elem, j) => {
      elem.classList.toggle('selected', i === j);
      elem.setAttribute('aria-pressed', String(i === j));
    });
    $('#curve-values').innerHTML = `<b>${fractions[i]}% data</b>` + rows.map((series, idx) => {
      const [mean, sd] = series[i];
      return `<div><span>${models[idx]}</span><b>${mean.toFixed(2)} <small>± ${sd.toFixed(2)}</small></b></div>`;
    }).join('');
  }
  function drawCurve() {
    const width = Math.round(curve.clientWidth);
    if (!width) return;
    const data = experiments[curveTask].training;
    const top = 16, bottom = width < 440 ? 200 : 232;
    const x = i => 35 + (fractions[i] - 10) / 90 * (width - 57);
    const low = curveTask === 'PushT' ? 0 : 50;
    const y = n => top + (100 - Math.min(100, n)) / (100 - low) * (bottom - top);
    const ticks = Array.from({length: 6}, (_, i) => low + (100 - low) * i / 5);
    const grid = ticks.map(n => `<line x1="35" x2="${width-22}" y1="${y(n)}" y2="${y(n)}"/>
      <text x="25" y="${y(n)+4}" text-anchor="end">${n}</text>`).join('');
    const lines = data.map((series, k) => {
      const coords = factor => series.map(([m, sd], i) => [x(i), y(m + factor * sd)]);
      const band = coords(1).concat(coords(-1).reverse()).join(' ');
      return `<g class="series-${k}"><polygon points="${band}"/><polyline points="${coords(0).join(' ')}"/></g>`;
    }).join('');
    const points = fractions.map((value, i) => {
      const label = models.map((m, k) => m + ' ' + data[k][i][0].toFixed(2) + '%').join(', ');
      const left = i ? (x(i-1) + x(i)) / 2 : 10;
      const right = i < 4 ? (x(i+1) + x(i)) / 2 : width;
      return `<g class="point" tabindex="0" role="button" aria-label="${value}% of data, ${label}">
        <line x1="${x(i)}" x2="${x(i)}" y1="${top}" y2="${bottom}"/>
        <circle cx="${x(i)}" cy="${y(data[0][i][0])}" r="5.5"/>
        <rect x="${x(i)-5}" y="${y(data[1][i][0])-5}" width="10" height="10" rx="1.5"/>
        <text x="${x(i)}" y="${bottom+24}" text-anchor="middle">${value}%</text>
        <rect class="hit" x="${left}" y="0" width="${right-left}" height="${bottom+30}"/>
      </g>`;
    }).join('');
    curve.innerHTML = `<svg role="group" aria-label="Planning success by training fraction for ${curveTask}" viewBox="0 0 ${width} ${bottom+32}">
      <g class="grid">${grid}</g>${lines}${points}</svg>`;
    const groups = $$('#curve-plot .point');
    groups.forEach((node, i) => {
      for (const event of ['pointerenter','focus','click']) node.addEventListener(event, () => inspectPoint(i));
      node.addEventListener('keydown', event => {
        const keys = ['ArrowLeft','ArrowRight','Enter',' '];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const step = keys.indexOf(event.key);
        if (step < 2) groups[(i + (step ? 1 : -1) + 5) % 5].focus();
        else inspectPoint(i);
      });
    });
    inspectPoint(fraction);
  }
  switcher('#efficiency .scope', names, task => {
    curveTask = task;
    const {latency} = experiments[task];
    $('#speedup').textContent = (latency[1][0] / latency[0][0]).toFixed(2) + '×';
    bars('#times', models, latency, true);
    drawCurve();
  });
  if (window.ResizeObserver) new ResizeObserver(drawCurve).observe(curve);
  else window.addEventListener('resize', drawCurve);

  // Figure 8. The arrows are five-action blocks. Only the order changes.
  const cases = [
    {id:'contact', labels:['No contact','Contact'], reference:0,
      angles:[10.1,-21.8,-57.2,122.3,-172.9], sequences:[[0,1,2,3,4],[2,0,3,1,4]],
      outcomes:['Both scores choose order A. The pusher misses the block and the T stays still.',
        'Only change scoring switches to order B. The pusher makes contact and moves the T.']},
    {id:'rotation', labels:['Counterclockwise','Clockwise'], reference:1,
      angles:[21,77.9,37.6,152.5,117.9], sequences:[[0,1,3,2,4],[1,2,3,0,4]],
      outcomes:['Change scoring switches to order A, reversing the rotation. Feature scoring still chooses a clockwise turn.',
        'Both scores choose order B. The block turns clockwise.']}
  ];
  const orders = $('#orders');
  const letters = ['A','B'];
  let example, goal = 1;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function arrows(selected) {
    return example.sequences[selected].map(id =>
      `<i class="block-${id}"><svg viewBox="0 0 20 20" style="transform:rotate(${example.angles[id]}deg)"><path d="M3 10h14m-6-6 6 6-6 6"/></svg></i>`
    ).join('');
  }
  function showOrders() {
    const previous = orders.dataset.case === example.id
      ? [...orders.querySelectorAll('.order-frame:last-child .sequence i')].map(el => el.className)
      : [];
    orders.dataset.case = example.id;
    const frames = ['Shared start', 'Goal ' + letters[goal], 'Feature score', 'Change score'];
    orders.innerHTML = frames.map((title, i) => {
      const selected = i === 2 ? example.reference : goal;
      const suffix = i === 0 ? 'start' : letters[selected].toLowerCase();
      const outcome = i === 0 ? 'Blue pusher and gray T' : example.labels[selected];
      const match = goal === selected;
      const label = i < 2 ? outcome :
        `Order ${letters[selected]} <span class="${match ? 'right' : 'wrong'}">${match ? '✓ Match' : '✕ Miss'}</span>`;
      const sequence = i < 2 ? '' : `<div class="sequence" aria-label="Action blocks ${example.sequences[selected].map(n => n+1).join(', ')}">${arrows(selected)}</div>`;
      return `<div class="order-frame"><h4>${title}</h4><div class="action-image">
        <img loading="lazy" alt="${outcome}" src="${imgRoot}actions/${example.id}-${suffix}.png"></div>
        ${sequence}<div class="order-label">${label}</div></div>`;
    }).join('');
    // Move only the action symbols. The displayed endpoints are the measured frames.
    if (previous.length && !reducedMotion.matches) {
      orders.querySelectorAll('.order-frame:last-child .sequence i').forEach((block, i) => {
        const shift = previous.indexOf(block.className) - i;
        if (!shift || !block.animate) return;
        const dx = shift * (block.offsetWidth + 3);
        block.animate([
          {transform: 'translateX(' + dx + 'px)'},
          {transform: 'translate(' + dx / 2 + 'px,' + Math.sign(shift) * 9 + 'px)'},
          {transform: 'translate(0,0)'}
        ], {duration: 440, easing: 'ease-in-out'});
      });
    }
    $('#outcome').textContent = example.outcomes[goal];
  }
  switcher('#case', ['Contact','Rotation'], (_, index) => {
    example = cases[index];
    $('#goal').replaceChildren();
    switcher('#goal', ['A','B'], (_, choice) => {
      goal = choice;
      showOrders();
    }, 1 - example.reference);
  });

  const vision = (task, kind) => imgRoot + 'vision/' + task.toLowerCase() + '-' + kind + '.png';
  const conditions = [
    ['Original','clean'],['Recolored','recolor'],['One distractor','one'],['Four distractors','four']
  ];
  const generalization = {
    Mean:'With four moving distractors, ChangeJEPA leads the reproduced LeWM by 19.25 percentage points. Recoloring the task object remains challenging for both models.',
    TwoRoom:'The agent still reaches the target in 90.11% of trials with four moving distractors. Recoloring the agent brings both models close to 54%.',
    PushT:'Four distractors reduce ChangeJEPA success to 28.11%. Additional T-shaped objects can obscure the target block.',
    Reacher:'With one distractor, ChangeJEPA succeeds in 70.22% of trials. Adding three more brings success down to 21.44%.',
    Cube:'Cube is the exception under recoloring. LeWM reaches 68.22% and ChangeJEPA reaches 62.56%.'
  };
  switcher('#generalization .scope', names, task => {
    const visible = task === 'Mean' ? taskNames : [task];
    const series = experiments[task].perturbation;
    $('#conditions').innerHTML = conditions.map(([label, kind], i) => {
      const images = visible.map(name =>
        `<img src="${vision(name, kind)}" alt="${name}, ${label}" width="224" height="224" loading="lazy">`).join('');
      const scores = series.map((row, k) => {
        const [mean, sd] = row[i];
        return `<div class="condition-bar" aria-label="${models[k]} ${mean.toFixed(2)} percent, standard deviation ${sd.toFixed(2)}">
          <div class="track"><i style="width:${mean}%"></i></div><b>${mean.toFixed(2)}</b>
          <span class="sd-note">${models[k]} · ${mean.toFixed(2)} ± ${sd.toFixed(2)}</span></div>`;
      }).join('');
      return `<article class="condition" tabindex="0"><h4>${label}</h4>
        <div class="scenes ${task === 'Mean' ? 'mosaic' : ''}">${images}</div>${scores}</article>`;
    }).join('');
    $('#condition-note').textContent = generalization[task];
  });

  // Show the five recorded intervals, with no interpolation between observations.
  const layers = [['Observation','obs'],['RGB difference','diff'],['LeWM','lewm'],['ChangeJEPA','heat']];
  const insights = {
    TwoRoom:'The strongest response follows the red agent. In some frames, the stationary doorway also affects the prediction.',
    PushT:'The blue pusher moves across the block. Compare the changing response around the contact point with the stationary green target.',
    Reacher:'The arm rotates around a fixed joint. Hiding that joint can change the forecast even when the joint itself barely moves.',
    Cube:'Motion of the arm and its shadows can dominate the RGB difference. Look for responses around the gripper and the cube.'
  };
  let task = 'PushT', frame = 0, timer;
  const cycle = $('#cycle');
  $('#maps').innerHTML = layers.map(([name]) => `<figure>
    <img loading="lazy" width="224" height="224"><figcaption>${name}</figcaption></figure>`).join('');
  function renderMaps() {
    $$('#maps img').forEach((image, i) => {
      const [name, kind] = layers[i];
      image.alt = task + ' · ' + name + ' · actions ' + frame*5 + ' to ' + (frame*5+5);
      image.src = vision(task, kind + '-' + frame);
      if (timer) {
        const next = new Image();
        next.src = vision(task, kind + '-' + (frame+1)%5);
      }
    });
    $('#map-note').textContent = insights[task];
  }
  function pauseCycle() {
    clearInterval(timer);
    timer = null;
    cycle.setAttribute('aria-label', 'Play intervals');
    cycle.querySelector('use').setAttribute('href', '#play');
  }
  switcher('#interpretability .scope', taskNames, name => {
    task = name;
    renderMaps();
  }, 1);
  const selectInterval = switcher('#intervals', [0,5,10,15,20].map(n => n+'–'+(n+5)), (_, index) => {
    frame = index;
    renderMaps();
  });
  $('#intervals').addEventListener('click', pauseCycle);
  cycle.addEventListener('click', () => {
    if (timer) return pauseCycle();
    cycle.setAttribute('aria-label','Pause intervals');
    cycle.querySelector('use').setAttribute('href','#pause');
    const advance = () => selectInterval((frame+1)%5);
    timer = setInterval(advance, 1400);
    advance();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pauseCycle();
    }).observe($('#maps'));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseCycle();
  });
})();
