import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
async function get(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const CATEGORY_LINK = {
  chair: 'Chairs',
  table: 'Tables & desks',
  desk: 'Tables & desks',
  stool: 'Bar furniture',
  bench: 'Outdoor furniture',
  sofa: 'Sofas & armchairs',
  bed: 'Beds',
  wardrobe: 'Wardrobes',
  bookshelf: 'Bookcases & shelving units',
  tv_stand: 'TV & media furniture'
};
const meshesPromise = get('api/meshes');

async function setupMeshes() {
  const models = await meshesPromise;
  const selector = $('model');
  for (const [cat, items] of d3.group(models, m => m.category)) {
    const group = document.createElement('optgroup');
    const clean = cat.replace(/_/g, ' ');
    group.label = clean.charAt(0).toUpperCase() + clean.slice(1);
    for (const mesh of items) group.append(new Option(mesh.model_id, mesh.model_id));
    selector.append(group);
  }
  selector.value = 'chair_0866';
  let draw;
  const spinBtn = $('spin');
  const snapBtn = $('snapshot');
  const swatches = [...document.querySelectorAll('.swatch')];
  try {
    const host = $('viewer');
    const renderer = new THREE.WebGLRenderer({antialias: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.append(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#fff0c9');
    const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100);
    camera.up.set(0, 0, 1);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2.0;
    const sun = new THREE.DirectionalLight('#fff4d9', 2.4);
    sun.position.set(3, -4, 7);
    scene.add(sun, new THREE.HemisphereLight('#fff8df', '#80522c', 1.6));
    const material = new THREE.MeshStandardMaterial({color: '#b96c34', side: THREE.DoubleSide});
    let mesh;
    let spinOn = true;
    let rafId = 0;
    function tick() {
      if (!spinOn) return;
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    }
    new ResizeObserver(() => {
      const {clientWidth: width, clientHeight: height} = host;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.render(scene, camera);
    }).observe(host);
    controls.addEventListener('change', () => renderer.render(scene, camera));
    spinBtn.addEventListener('click', () => {
      spinOn = !spinOn;
      controls.autoRotate = spinOn;
      spinBtn.setAttribute('aria-pressed', String(spinOn));
      if (spinOn) tick();
      else cancelAnimationFrame(rafId);
    });
    for (const btn of swatches) {
      btn.addEventListener('click', () => {
        material.color.set(btn.dataset.color);
        renderer.render(scene, camera);
        for (const s of swatches) s.setAttribute('aria-pressed', String(s === btn));
      });
    }
    snapBtn.addEventListener('click', () => {
      renderer.render(scene, camera);
      const link = document.createElement('a');
      link.href = renderer.domElement.toDataURL('image/png');
      link.download = `${selector.value || 'mesh'}.png`;
      link.click();
    });
    tick();
    draw = data => {
      if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.vertices.flat(), 3));
      geometry.setIndex(data.triangles.flat());
      geometry.center();
      geometry.computeBoundingSphere();
      geometry.computeVertexNormals();
      mesh = new THREE.Mesh(geometry, material);
      mesh.scale.setScalar(1 / geometry.boundingSphere.radius);
      scene.add(mesh);
      const distance = 3.6 * Math.max(1, 1 / camera.aspect);
      camera.position.set(distance * .65, -distance * .65, distance * .45);
      controls.target.set(0, 0, 0);
      controls.update();
      renderer.render(scene, camera);
    };
  } catch {
    $('mesh-error').textContent = 'The 3D viewer requires browser WebGL. Measurements are still available.';
    for (const btn of [spinBtn, snapBtn, ...swatches]) btn.disabled = true;
  }

  let selection = 0;
  async function select() {
    const current = ++selection;
    const mesh = models.find(model => model.model_id === selector.value);
    $('mesh-source').href = mesh.source_url;
    const related = CATEGORY_LINK[mesh.category] || '';
    $('related-category').textContent = related || '—';
    $('show-in-charts').disabled = !related;
    const rows = {
      Category: mesh.category,
      Vertices: mesh.vertices,
      Triangles: mesh.triangles,
      'X × Y × Z spans': ['x','y','z'].map(axis => Number(mesh['extent_' + axis]).toFixed(2)).join(' × '),
      'Bounds min (X, Y, Z)': mesh.bounds_min_xyz.join(', '),
      'Bounds max (X, Y, Z)': mesh.bounds_max_xyz.join(', '),
      'Surface area (model units²)': Number(mesh.surface_area).toFixed(2),
      Watertight: mesh.watertight === 'True' ? 'Yes' : 'No'
    };
    $('measures').replaceChildren();
    for (const [label, value] of Object.entries(rows)) {
      const term = document.createElement('dt');
      const definition = document.createElement('dd');
      term.textContent = label;
      definition.textContent = value;
      $('measures').append(term, definition);
    }
    if (!draw) return;
    try {
      const data = await get('api/meshes/' + encodeURIComponent(mesh.model_id));
      if (current === selection) {
        draw(data);
        $('mesh-error').textContent = '';
      }
    } catch {
      if (current === selection) $('mesh-error').textContent = 'The selected mesh could not be displayed.';
    }
  }
  selector.addEventListener('change', select);
  $('show-in-charts').addEventListener('click', () => {
    const mesh = models.find(model => model.model_id === selector.value);
    const target = mesh && CATEGORY_LINK[mesh.category];
    const catSelect = $('category');
    if (!target || ![...catSelect.options].some(o => o.value === target)) return;
    catSelect.value = target;
    catSelect.dispatchEvent(new Event('change'));
    catSelect.closest('.card').scrollIntoView({behavior: 'smooth', block: 'nearest'});
  });
  await select();
}

const d3 = window.d3;
const tip = $('tooltip');
const currency = d3.format(',.2f');
function tooltips(bars, label) {
  function show(event, datum) {
    const rect = event.currentTarget.getBoundingClientRect();
    tip.textContent = label(datum);
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(innerWidth - tip.offsetWidth - 8, (event.clientX || rect.left) + 10)) + 'px';
    tip.style.top = Math.max(0, (event.clientY || rect.top) - tip.offsetHeight - 10) + 'px';
  }
  bars.attr('tabindex', 0).attr('aria-label', label)
    .on('pointerenter pointermove focus', show)
    .on('pointerleave blur', () => { tip.hidden = true; });
}
function svg(id, width, height, label) {
  $(id).replaceChildren();
  return d3.select($(id)).append('svg').attr('viewBox', [0, 0, width, height])
    .attr('role', 'group').attr('aria-label', label);
}
function medians(rows, models) {
  const grouped = d3.rollups(rows, values => ({count: values.length, price: d3.median(values, d => d.price)}), d => d.category)
    .sort((a,b) => d3.descending(a[1].price, b[1].price));
  const height = grouped.length * 26 + 60;
  const plot = svg('medians', 620, height, 'Median catalog price by category');
  const x = d3.scaleLinear([0, d3.max(grouped, d => d[1].price)], [230, 600]).nice();
  const y = d3.scaleBand(grouped.map(d => d[0]), [12, height - 49]).padding(.24);
  plot.append('g').attr('transform','translate(230,0)').call(d3.axisLeft(y).tickSize(0));
  plot.append('g').attr('transform',`translate(0,${height - 49})`).call(d3.axisBottom(x).ticks(6));
  plot.append('text').attr('x',415).attr('y',height - 8).attr('text-anchor','middle').text('Median price (SAR)');
  const bars = plot.selectAll('rect').data(grouped).join('rect').attr('x',230)
    .attr('y',d => y(d[0])).attr('height',y.bandwidth()).attr('width',d => x(d[1].price) - 230).attr('fill','#b56d38')
    .classed('clickable', true);
  function pickCategory([cat]) {
    const catSelect = $('category');
    if ([...catSelect.options].some(o => o.value === cat)) {
      catSelect.value = cat;
      catSelect.dispatchEvent(new Event('change'));
    }
    const match = models.find(m => CATEGORY_LINK[m.category] === cat);
    if (match) {
      const modelSelect = $('model');
      modelSelect.value = match.model_id;
      modelSelect.dispatchEvent(new Event('change'));
    }
  }
  bars.on('click', (_, d) => pickCategory(d))
    .on('keydown', (event, d) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        pickCategory(d);
      }
    });
  tooltips(bars, ([name, d]) => `${name}: ${currency(d.price)} SAR median · ${d.count} listings`);
}
function histogram(rows) {
  const limits = [0, 100, 250, 500, 1000, 2000, Infinity];
  const bins = limits.slice(0,-1).map((low,i) => {
    const high = limits[i+1];
    return {label: Number.isFinite(high) ? `${low}–<${high}` : `${low}+`,
      count: rows.filter(d => d.price >= low && d.price < high).length};
  });
  const plot = svg('histogram', 620, 214, 'Number of listings in each price range');
  const x = d3.scaleBand(bins.map(d => d.label), [66, 605]).padding(.23);
  const y = d3.scaleLinear([0, d3.max(bins, d => d.count)], [161, 14]).nice();
  plot.append('g').attr('transform','translate(0,161)').call(d3.axisBottom(x).tickSize(0));
  plot.append('g').attr('transform','translate(66,0)').call(d3.axisLeft(y).ticks(5).tickFormat(d => Number.isInteger(d) ? d : ''));
  plot.append('text').attr('x',335).attr('y',202).attr('text-anchor','middle').text('Price range (SAR)');
  plot.append('text').attr('transform','translate(17,86) rotate(-90)').attr('text-anchor','middle').text('Listings');
  const bars = plot.selectAll('rect').data(bins.filter(d => d.count)).join('rect')
    .attr('x',d => x(d.label)).attr('y',d => y(d.count)).attr('width',x.bandwidth())
    .attr('height',d => y(0)-y(d.count)).attr('fill','#c38824');
  tooltips(bars,d => `${d.label} SAR · ${d.count} listings`);
}
async function setupCharts() {
  const [{rows}, models] = await Promise.all([get('api/furniture'), meshesPromise.catch(() => [])]);
  for (const name of [...new Set(rows.map(d => d.category))].sort()) $('category').add(new Option(name));
  function update() {
    tip.hidden = true;
    const category = $('category').value;
    const maximum = $('budget').value === '' ? Infinity : Number($('budget').value);
    const filtered = rows.filter(d => (!category || d.category === category) && d.price <= maximum);
    $('count').textContent = `${filtered.length} of ${rows.length} listings`;
    if (!filtered.length) {
      $('medians').textContent = $('histogram').textContent = 'No listings match these filters.';
      return;
    }
    medians(filtered, models);
    histogram(filtered);
  }
  $('category').addEventListener('change',update);
  $('budget').addEventListener('input',update);
  $('reset-filters').addEventListener('click', () => {
    $('category').value = '';
    $('budget').value = '';
    $('category').dispatchEvent(new Event('change'));
    $('budget').dispatchEvent(new Event('input'));
  });
  update();
}
setupMeshes().catch(() => { $('mesh-error').textContent = 'Mesh data could not be loaded.'; });
setupCharts().catch(() => { $('count').textContent = 'Catalog data could not be loaded.'; });

async function setupSanrio() {
  const records = d3.group(await get('api/sanrio'), d => d.character);
  const selector = $('sanrio-character');
  const colors = {'Hello Kitty': '#ae3169', Pompompurin: '#a56510'};
  function update() {
    tip.hidden = true;
    const plot = svg('sanrio-chart', 960, 300, 'Annual Sanrio top-ten character rankings');
    const x = d3.scaleLinear([1986, 2026], [64, 932]);
    const y = d3.scaleLinear([1, 10], [20, 236]);
    plot.append('g').attr('transform','translate(0,250)')
      .call(d3.axisBottom(x).tickValues([1986,1990,1995,2000,2005,2010,2015,2020,2026]).tickFormat(d3.format('d')));
    plot.append('g').attr('transform','translate(64,0)')
      .call(d3.axisLeft(y).tickValues(d3.range(1,11)));
    plot.append('text').attr('x',498).attr('y',290).attr('text-anchor','middle').text('Year');
    plot.append('text').attr('transform','translate(20,128) rotate(-90)').attr('text-anchor','middle').text('Overall rank');
    for (const [name, rows] of records) {
      if (selector.value && selector.value !== name) continue;
      const byYear = d3.index(rows, d => d.year);
      const series = d3.range(1986, 2027).map(year => byYear.get(year));
      const line = d3.line().defined(Boolean).x(d => x(d.year)).y(d => y(d.rank));
      plot.append('path').attr('d',line(series)).attr('fill','none')
        .attr('stroke',colors[name]).attr('stroke-width',2.5);
      const points = plot.append('g').selectAll('circle').data(rows).join('circle')
        .attr('cx',d => x(d.year)).attr('cy',d => y(d.rank)).attr('r',4).attr('fill',colors[name]);
      tooltips(points,d => `${name} · ${d.year} · rank #${d.rank}`);
    }
  }
  selector.addEventListener('change', update);
  update();
}
setupSanrio().catch(() => { $('sanrio-chart').textContent = 'Sanrio rankings could not be loaded.'; });

async function setupModelNet() {
  const FURNITURE = new Set([
    'bed', 'bench', 'bookshelf', 'chair', 'desk', 'dresser',
    'night_stand', 'sofa', 'stool', 'table', 'tv_stand', 'wardrobe'
  ]);
  const [data, models] = await Promise.all([get('api/modelnet'), meshesPromise.catch(() => [])]);
  const viewerCategories = new Set(models.map(m => m.category));
  const filter = $('modelnet-filter');
  function update() {
    tip.hidden = true;
    const rows = (filter.value === 'furniture'
      ? data.classes.filter(d => FURNITURE.has(d.class))
      : data.classes.slice()
    ).sort((a, b) => d3.descending(a.total, b.total));
    const height = rows.length * 18 + 60;
    const plot = svg('modelnet-chart', 960, height, 'ModelNet40 models per class split into train and test');
    const x = d3.scaleLinear([0, d3.max(rows, d => d.total)], [115, 930]).nice();
    const y = d3.scaleBand(rows.map(d => d.class), [14, height - 46]).padding(0.24);
    const yAxis = plot.append('g').attr('transform', 'translate(115,0)').call(d3.axisLeft(y).tickSize(0));
    yAxis.selectAll('text').each(function(name) {
      if (viewerCategories.has(name)) {
        d3.select(this).style('font-weight', '700').style('fill', '#422817');
      }
    });
    plot.append('g').attr('transform', `translate(0,${height - 46})`).call(d3.axisBottom(x).ticks(8));
    plot.append('text').attr('x', 522).attr('y', height - 8).attr('text-anchor', 'middle').text('Number of models');
    plot.append('g').selectAll('rect').data(rows).join('rect')
      .attr('x', x(0)).attr('y', d => y(d.class)).attr('height', y.bandwidth())
      .attr('width', d => x(d.train) - x(0)).attr('fill', '#b56d38').style('pointer-events', 'none');
    plot.append('g').selectAll('rect').data(rows).join('rect')
      .attr('x', d => x(d.train)).attr('y', d => y(d.class)).attr('height', y.bandwidth())
      .attr('width', d => x(d.total) - x(d.train)).attr('fill', '#3c7a89').style('pointer-events', 'none');
    plot.append('g').selectAll('rect').data(rows.filter(d => viewerCategories.has(d.class))).join('rect')
      .attr('x', x(0)).attr('y', d => y(d.class)).attr('height', y.bandwidth())
      .attr('width', d => x(d.total) - x(0)).attr('fill', 'none')
      .attr('stroke', '#422817').attr('stroke-width', 1.5).style('pointer-events', 'none');
    const hitBars = plot.append('g').selectAll('rect').data(rows).join('rect')
      .attr('x', x(0)).attr('y', d => y(d.class)).attr('height', y.bandwidth())
      .attr('width', d => x(d.total) - x(0)).attr('fill', 'transparent')
      .classed('clickable', d => viewerCategories.has(d.class));
    function viewClassMesh(d) {
      const match = models.find(m => m.category === d.class);
      if (!match) return;
      const modelSelect = $('model');
      modelSelect.value = match.model_id;
      modelSelect.dispatchEvent(new Event('change'));
      modelSelect.closest('.card').scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }
    hitBars.on('click', (_, d) => viewClassMesh(d))
      .on('keydown', (event, d) => {
        if ((event.key === 'Enter' || event.key === ' ') && viewerCategories.has(d.class)) {
          event.preventDefault();
          viewClassMesh(d);
        }
      });
    tooltips(hitBars, d => `${d.class} · train ${d.train} · test ${d.test} · total ${d.total}`);
  }
  filter.addEventListener('change', update);
  update();
}
setupModelNet().catch(() => { $('modelnet-chart').textContent = 'ModelNet40 metadata could not be loaded.'; });
