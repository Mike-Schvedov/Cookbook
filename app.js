const main = document.querySelector('main');
const header = document.querySelector('header');
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);

function element(parent, tag, text = '', className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  parent.append(el);
  return el;
}

function link(parent, url, text, style) {
  const a = element(parent, 'a', text, style);
  a.href = url;
  return a;
}

const listURL = c => 'recipes.html?cat=' + encodeURIComponent(c.id);
const recipeURL = (c, r) => 'recipe.html?' + new URLSearchParams({cat: c.id, id: r.id});

function photo(parent, item) {
  const img = element(parent, 'img');
  img.alt = '';
  img.loading = 'lazy';
  img.src = item.image;
}

function recipeList(parent, items) {
  const list = element(parent, 'div', '', 'list');
  for (const {c, r} of items) {
    const row = link(list, recipeURL(c, r), '', 'row');
    photo(row, r);
    const info = element(row, 'div');
    element(info, 'strong', r.name);
    const count = r.ingredients.filter(s => !s.startsWith('##')).length;
    element(info, 'small', count ? c.name + ' · ' + count + ' מצרכים' : 'המתכון עדיין לא הושלם');
  }
}

function browse(categories, category) {
  const items = (category ? [category] : categories)
    .flatMap(c => c.recipes.map(r => ({c, r})));
  element(header, 'small', items.length + ' מתכונים');
  if (category) link(main, 'index.html', '→  כל הקטגוריות', 'back');
  element(main, 'h1', category ? category.name : 'מה מבשלים היום?');
  const search = element(main, 'input');
  search.type = 'search';
  search.placeholder = 'חיפוש לפי שם מתכון או מצרך';
  search.setAttribute('aria-label', search.placeholder);
  const status = element(main, 'h2');
  status.setAttribute('aria-live', 'polite');
  const results = element(main, 'div');

  function update() {
    const query = search.value.trim().toLowerCase();
    results.replaceChildren();
    if (query || category) {
      const matches = items.filter(({r}) =>
        [r.name, ...r.ingredients].join(' ').toLowerCase().includes(query));
      status.textContent = query ? 'תוצאות חיפוש (' + matches.length + ')' : 'כל המתכונים';
      if (!matches.length) element(results, 'p', 'לא נמצאו מתכונים. נסו מילה אחרת.');
      recipeList(results, matches);
      return;
    }
    status.textContent = 'קטגוריות';
    const grid = element(results, 'div', '', 'grid');
    for (const c of categories) {
      const card = link(grid, listURL(c), '', 'card');
      photo(card, c);
      element(card, 'strong', c.name);
      element(card, 'small', c.recipes.length + ' מתכונים');
    }
  }
  search.oninput = update;
  window.addEventListener('pageshow', update);
  update();
}

function section(title, lines, steps) {
  const block = element(main, 'section');
  element(block, 'h2', title);
  let number = 0;
  for (const line of lines) {
    if (line.startsWith('## ')) {
      element(block, 'h3', line.slice(3));
    } else if (steps) {
      const step = element(block, 'label', '', 'step');
      element(step, 'b', String(++number));
      element(step, 'input').type = 'checkbox';
      element(step, 'span', line);
    } else {
      const label = element(block, 'label');
      element(label, 'input').type = 'checkbox';
      element(label, 'span', line);
    }
  }
  return block;
}

function detail(c, r) {
  link(main, listURL(c), '→  ' + c.name, 'back');
  const hero = element(main, 'div', '', 'hero');
  photo(hero, r);
  element(hero, 'h1', r.name);
  if (!r.ingredients.length) {
    element(main, 'p', 'המתכון עדיין לא הושלם.');
    return;
  }
  if (r.note) element(main, 'p', r.note);
  const nav = element(main, 'nav');
  link(nav, '#ingredients', 'מצרכים');
  link(nav, '#steps', 'אופן ההכנה');
  section('מצרכים', r.ingredients, false).id = 'ingredients';
  section('אופן ההכנה', r.steps, true).id = 'steps';
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

async function init() {
  const response = await fetch('data/recipes.json', {cache: 'no-cache'});
  if (!response.ok) throw Error(response.status);
  const {categories} = await response.json();
  const c = categories.find(item => item.id === params.get('cat'));
  const r = c?.recipes.find(item => item.id === params.get('id'));
  if (page === 'index') return browse(categories);
  if (page === 'recipes' && c) browse(categories, c);
  else if (page === 'recipe' && r) detail(c, r);
  else {
    element(main, 'h1', 'העמוד לא נמצא');
    link(main, 'index.html', 'חזרה לקטגוריות', 'back');
    return;
  }
  document.title = main.querySelector('h1').textContent + ' | ספר המתכונים';
}

init().catch(error => {
  console.error(error);
  main.replaceChildren();
  element(main, 'p', 'לא הצלחנו לטעון את המתכונים.');
  link(main, location.href, 'נסו שוב', 'back');
});
