const CONFIG = {
  whatsapp: document.body.dataset.whatsapp || '',
  currency: 'MAD'
};

let DATA = null;

async function loadData() {
  if (DATA) return DATA;
  const res = await fetch('/assets/data/products.json');
  DATA = await res.json();
  return DATA;
}

function money(n) {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency', currency: CONFIG.currency, maximumFractionDigits: 0
  }).format(n);
}

function placeholder(label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#EFEAE0"/><stop offset="1" stop-color="#E5DFD4"/>
    </linearGradient></defs>
    <rect width="800" height="1000" fill="url(#g)"/>
    <circle cx="400" cy="480" r="190" fill="none" stroke="#C6A972" stroke-width="2"/>
    <text x="400" y="500" text-anchor="middle" font-family="Georgia,serif" font-size="56" fill="#A88A52">${label}</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function productImage(p, i = 0) {
  return (p.images && p.images[i]) ? p.images[i] : placeholder(p.name);
}

function waLink(name, url) {
  const num = CONFIG.whatsapp.replace(/\D/g, '');
  const text = `Bonjour, je souhaite commander : ${name} — ${url}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

function card(p) {
  const url = `/produit/${p.slug}`;
  return `
    <article class="card">
      <a class="card-media" href="${url}" aria-label="${p.name}">
        <img src="${productImage(p)}" alt="${p.alt || p.name}" loading="lazy" width="480" height="600">
      </a>
      <div class="card-body">
        <span class="card-ref">${p.reference}</span>
        <h3 class="card-name"><a href="${url}">${p.name}</a></h3>
        <p class="card-price">${money(p.price)}</p>
        <a class="card-cta" href="${url}">Voir le produit →</a>
      </div>
    </article>`;
}

async function renderCategory() {
  const el = document.getElementById('catalogue');
  if (!el) return;
  const cat = document.body.dataset.category;
  const { products } = await loadData();
  let items;
  if (cat === 'nouveautes') items = products.filter(p => p.new);
  else if (cat === 'collections') items = products;
  else items = products.filter(p => p.category === cat);

  el.innerHTML = items.length ? items.map(card).join('') :
    `<p class="wrap">Aucun produit pour le moment.</p>`;

  const count = document.getElementById('count');
  if (count) count.textContent = `${items.length} pièce${items.length > 1 ? 's' : ''}`;
}

async function renderFeatured() {
  const el = document.getElementById('featured');
  if (!el) return;
  const { products } = await loadData();
  el.innerHTML = products.slice(0, 4).map(card).join('');
}

async function renderProduct() {
  const root = document.getElementById('product');
  if (!root) return;

  const slug = location.pathname.split('/').filter(Boolean).pop() ||
               new URLSearchParams(location.search).get('slug');
  const { products, categories } = await loadData();
  const p = products.find(x => x.slug === slug);

  if (!p) {
    root.innerHTML = `<p class="wrap">Produit introuvable. <a href="/collections">Voir toutes les collections</a>.</p>`;
    return;
  }

  const catInfo = categories[p.category] || { label: p.category, route: `/${p.category}` };
  const url = `${location.origin}/produit/${p.slug}`;
  const wa = waLink(p.name, url);
  const related = products.filter(x => x.category === p.category && x.slug !== p.slug).slice(0, 4);

  document.title = `${p.name} — ${p.material} | MACABRONI Jewellery`;
  const md = document.querySelector('meta[name="description"]');
  if (md) md.content = p.description.slice(0, 155);
  const canon = document.querySelector('link[rel="canonical"]');
  if (canon) canon.href = url;

  root.innerHTML = `
    <nav class="breadcrumb" aria-label="Fil d'Ariane">
      <ol class="wrap">
        <li><a href="/">Accueil</a></li>
        <li><a href="${catInfo.route}">${catInfo.label}</a></li>
        <li aria-current="page">${p.name}</li>
      </ol>
    </nav>
    <div class="wrap">
      <article class="product">
        <div class="gallery">
          <div class="gallery-main">
            <img id="galleryMain" src="${productImage(p, 0)}" alt="${p.alt || p.name}" width="800" height="1000">
          </div>
          ${p.images && p.images.length > 1 ? `
          <div class="gallery-thumbs" role="tablist">
            ${p.images.map((img, i) => `
              <button role="tab" aria-current="${i === 0}" data-img="${img}" aria-label="Vue ${i + 1}">
                <img src="${img}" alt="">
              </button>`).join('')}
          </div>` : ''}
        </div>
        <div class="info">
          <span class="card-ref">${p.reference}</span>
          <h1>${p.name}</h1>
          <p class="price">${money(p.price)}</p>
          <p class="lead">${p.description}</p>
          <dl class="specs">
            <dt>Matière</dt><dd>${p.material}</dd>
            <dt>Disponibilité</dt><dd>${p.availability === 'in_stock' ? 'En stock' : 'Sur commande'}</dd>
            <dt>Livraison</dt><dd>${p.delivery || 'Livraison 2–4 jours au Maroc'}</dd>
          </dl>
          <a class="btn btn-wa" href="${wa}" target="_blank" rel="noopener">Commander sur WhatsApp</a>
        </div>
      </article>
      ${related.length ? `
      <section aria-labelledby="related-title">
        <h2 id="related-title">Vous aimerez aussi</h2>
        <div class="grid">${related.map(card).join('')}</div>
      </section>` : ''}
    </div>`;

  root.querySelectorAll('.gallery-thumbs button').forEach(b => {
    b.addEventListener('click', () => {
      root.querySelector('#galleryMain').src = b.dataset.img;
      root.querySelectorAll('.gallery-thumbs button')
        .forEach(x => x.setAttribute('aria-current', x === b ? 'true' : 'false'));
    });
  });

  const sd = document.createElement('script');
  sd.type = 'application/ld+json';
  sd.textContent = JSON.stringify({
    "@context": "https://schema.org", "@type": "Product",
    "name": p.name, "sku": p.reference, "description": p.description,
    "image": [productImage(p, 0)],
    "brand": { "@type": "Brand", "name": "MACABRONI" },
    "material": p.material,
    "offers": {
      "@type": "Offer", "url": url, "price": p.price, "priceCurrency": "MAD",
      "availability": p.availability === 'in_stock'
        ? "https://schema.org/InStock" : "https://schema.org/PreOrder"
    }
  });
  document.head.appendChild(sd);
}

function initNav() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const open = nav.getAttribute('data-open') === 'true';
    nav.setAttribute('data-open', String(!open));
    toggle.setAttribute('aria-expanded', String(!open));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  const page = document.body.dataset.page;
  if (page === 'category') renderCategory();
  if (page === 'product')  renderProduct();
  if (page === 'home')     renderFeatured();
});
