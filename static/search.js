// static/search.js — búsqueda en el navegador. Vainilla ES6+, sin dependencias.

// --- puras ------------------------------------------------------------------

const normalize = s => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

const terms = query => normalize(query).split(/\s+/).filter(Boolean);

const haystack = post => normalize(`${post.title} ${post.tags.join(" ")} ${post.text}`);

// Cuenta cuántas veces aparece cada término; devuelve 0 si falta alguno
const score = ts => post => {
  const text = haystack(post);
  const counts = ts.map(t => text.split(t).length - 1);
  return counts.every(n => n > 0) ? counts.reduce((a, b) => a + b, 0) : 0;
};

const search = (posts, query) => {
  const ts = terms(query);
  if (!ts.length) return [];
  return posts
    .map(post => ({ post, hits: score(ts)(post) }))
    .filter(x => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map(x => x.post);
};

// --- efectos (DOM) ----------------------------------------------------------

const toItem = base => post => {
  const a = document.createElement("a");
  a.href = base.replace(/\/$/, "") + post.url;
  a.textContent = post.title;

  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = ` ${post.date.slice(0, 10)} — ${post.summary}`;

  const li = document.createElement("li");
  li.append(a, meta);
  return li;
};

const emptyItem = () => {
  const li = document.createElement("li");
  li.className = "meta";
  li.textContent = "Sin resultados.";
  return li;
};

const main = async () => {
  const input = document.querySelector("#q");
  const list = document.querySelector("#results");
  if (!input || !list) return;

  const { index, base } = list.dataset;
  const posts = await fetch(index).then(r => r.json());

  input.addEventListener("input", () => {
    const found = search(posts, input.value);
    const items = found.map(toItem(base));
    list.replaceChildren(...(items.length || !input.value.trim() ? items : [emptyItem()]));
  });
};

main().catch(err => console.error("search.js:", err));
