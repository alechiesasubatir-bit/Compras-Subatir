// ============================================================
//  NAVEGACIÓN — el menú de Compras se arma acá y en un solo lado
//
//  Cada página tenía su propia lista de <a> escrita a mano. Se
//  desincronizaron: "Recepción" aparecía tercera en recepcion.html
//  y varios.html pero última en el resto (la agregaba subatir-app),
//  las clases eran .nl en unas páginas y .nav-link en otras, y en
//  el dashboard los accesos que agregaba el JS copiaban la clase
//  del PRIMER link — que ahí es el activo — así que Recepción,
//  Depósitos y Usuarios se veían los tres iluminados a la vez.
//
//  Ahora el HTML sólo pone <nav></nav> y este archivo lo llena:
//  mismo orden, mismos íconos y un color por módulo (nav.css).
//  Quién ve qué lo decide gateNav() en subatir-app.js, que llama
//  a render({can:...}) una vez que sabe el perfil.
// ============================================================
(function () {
  'use strict';

  // Orden fijo, el que pidió el usuario: primero el circuito de compra
  // (pedir, recibir, guardar, pagar), después los módulos laterales.
  var ITEMS = [
    { k: 'dashboard',    href: 'index.html',          ico: '⬡',  txt: 'Dashboard' },
    { k: 'pedidos',      href: 'pedidos.html',        ico: '📦', txt: 'Pedidos' },
    { k: 'recepcion',    href: 'recepcion.html',      ico: '📥', txt: 'Recepción' },
    { k: 'stock',        href: 'stock.html',          ico: '📊', txt: 'Stock' },
    { k: 'precios',      href: 'precios.html',        ico: '💲', txt: 'Precios' },
    { k: 'proveedores',  href: 'proveedores.html',    ico: '🏭', txt: 'Proveedores' },
    { k: 'varios',       href: 'varios.html',         ico: '🧾', txt: 'Pedidos Varios' },
    { k: 'deposito',     href: 'deposito/index.html', ico: '🏢', txt: 'Depósitos',
      title: 'Ir a la app de Control de Stock de Depósitos' },
    { k: 'stock',        href: 'reposicion.html',     ico: '🔁', txt: 'Previsión de Reposición',
      title: 'Cargar de una sentada la configuración de reposición: demora, lote y compras pactadas' },
    { k: 'mp_importacion', href: 'mp-importacion.html', ico: '🚢', txt: 'Importaciones', sub: ['importaciones.html'],
      title: 'Previsión de importaciones: MERO AR, Subatir (Consumo y Venta) y las líneas de Depósitos' },
    { k: 'cloro', href: 'cloro.html', ico: '💧', txt: 'Previsión Cloro',
      title: 'Previsión de envasado y compra de materia prima de la línea de piscinas' },
    { k: 'calidad', href: 'calidad.html', ico: '🔬', txt: 'Calidad MP', sub: ['calidad-imp.html'],
      title: 'Fichas técnicas, hojas de seguridad y COA de las materias primas' },
    { k: 'informes',     href: 'informes.html',       ico: '📑', txt: 'Informes',
      title: 'Informes entre fechas de Pedidos, Stock, Precios, Proveedores, Importaciones, Cloro y Depósitos' },
    { k: 'usuarios',     href: 'usuarios.html',       ico: '👥', txt: 'Usuarios' }
  ];

  // Módulos que no son para cualquiera: hasta que gateNav diga lo
  // contrario no se dibujan. Mostrarlos y esconderlos después haría
  // parpadear accesos que la persona no tiene.
  var RESERVADOS = { deposito: 1, calidad: 1, informes: 1, usuarios: 1 };

  function pagina() {
    return (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  }

  function texto(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ── Grupos (opción A, pedida el 25/11/2026) ──────────────────
  // Con 13 módulos la grilla de cuadros ocupaba dos renglones y el
  // encabezado medía 171 px en cada página. Ahora arriba van pestañas
  // de grupo y abajo una sola fila con los módulos del grupo en el que
  // se está: el módulo de al lado sigue a un clic. El orden dentro de
  // cada grupo es el de esta lista, no el de ITEMS.
  var GRUPOS = [
    { k: 'compras', t: 'Compras',       c: '251,146,60',
      m: ['pedidos.html', 'recepcion.html', 'precios.html', 'varios.html'] },
    { k: 'stock',   t: 'Stock',         c: '167,139,250',
      m: ['stock.html', 'deposito/index.html', 'reposicion.html'] },
    // Sin grupo "Materia prima" (25/11/2026): Cloro y Calidad vuelven a ser
    // pestañas propias. Con un solo módulo, la pestaña lleva directo.
    { k: 'cloro',   t: 'Previsión Cloro', c: '56,189,248',
      m: ['cloro.html'] },
    { k: 'calidad', t: 'Calidad MP',    c: '163,230,53',
      m: ['calidad.html'] },
    // Importaciones va en su propia pestaña (pedido 25/11/2026). Con un solo
    // módulo la pestaña es un acceso directo: un clic y se está adentro.
    { k: 'imp',     t: 'Importaciones', c: '45,212,191',
      m: ['mp-importacion.html'] },
    { k: 'gestion', t: 'Gestión',       c: '129,140,248',
      m: ['proveedores.html', 'informes.html', 'usuarios.html'] }   // Proveedores, desde Compras el 25/11/2026
  ];
  // Hasta este número de módulos visibles no se agrupa: el operario de
  // recepción ve uno o dos, y una pestaña para cada uno sería un clic
  // de más sin ahorrar lugar.
  var PLANO_HASTA = 5;

  function porHref(h) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].href === h) return ITEMS[i];
    return null;
  }
  function esAqui(it, aqui) { return it.href === aqui || !!(it.sub && it.sub.indexOf(aqui) >= 0); }

  function link(it, aqui) {
    var on = esAqui(it, aqui);
    return '<a class="sbnl' + (on ? ' on' : '') + '"'
         + ' href="' + it.href + '" data-nav="' + it.k + '"'
         + (it.title ? ' title="' + texto(it.title) + '"' : '')
         + (it.href === aqui ? ' aria-current="page"' : '') + '>'
         + '<span class="sbnl-i" aria-hidden="true">' + it.ico + '</span>'
         + '<span class="sbnl-t">' + texto(it.txt) + '</span>'
         + '</a>';
  }

  /**
   * Dibuja el menú dentro del <nav> de la página.
   * @param {{can?:function(string):boolean, page?:string}} opts
   *        can(clave) decide si el módulo se muestra. Sin opts se
   *        dibuja el menú base (sin Depósitos ni Usuarios).
   */
  function render(opts) {
    opts = opts || {};
    var nav = document.querySelector('nav');
    if (!nav) return;

    var aqui = (opts.page || pagina());
    var can = opts.can || function (k) { return !RESERVADOS[k]; };

    // El header cambia de etiqueta según la página (<header> o
    // <div class="hdr">): la clase la ponemos sobre el padre real
    // para que nav.css agarre en todas por igual.
    if (nav.parentElement) nav.parentElement.classList.add('sbhdr');

    var vis = ITEMS.filter(function (it) { return can(it.k); });
    if (vis.length <= PLANO_HASTA) {
      nav.className = 'sbnav';
      nav.innerHTML = vis.map(function (it) { return link(it, aqui); }).join('');
      return;
    }

    // Cada grupo con lo que esta persona puede ver; los vacíos no van
    var grupos = GRUPOS.map(function (g) {
      var its = g.m.map(porHref).filter(function (it) { return it && can(it.k); });
      return { k: g.k, t: g.t, c: g.c, its: its };
    }).filter(function (g) { return g.its.length; });
    var dash = porHref('index.html');
    var verDash = dash && can(dash.k);

    // La pestaña encendida es la del grupo de la página actual
    var actual = null;
    grupos.forEach(function (g) {
      if (g.its.some(function (it) { return esAqui(it, aqui); })) actual = g.k;
    });

    nav.className = 'sbnav agrupado';
    nav.setAttribute('aria-label', 'Módulos');

    // ── Submenú desplegable (02/12/2026) ──────────────────────
    // Antes, debajo de las pestañas iba una fila fija con los módulos del
    // grupo abierto. Ahora cada grupo de varios módulos (Compras, Stock,
    // Gestión) despliega su lista hacia abajo al pasar el mouse, o al
    // tocarlo en el celular. Los grupos de un módulo siguen siendo acceso
    // directo, igual que Dashboard.
    var tabs = '';
    if (verDash) {
      var enDash = esAqui(dash, aqui);
      tabs += '<a class="sbtab' + (enDash ? ' on aqui' : '') + '" href="' + dash.href + '" style="--c:27,200,255"'
            + (enDash ? ' aria-current="page"' : '') + '><i aria-hidden="true"></i>Dashboard</a>';
    }
    grupos.forEach(function (g) {
      var cls = 'sbtab' + (g.k === actual ? ' on aqui' : '');
      if (g.its.length === 1) {
        var it = g.its[0];
        tabs += '<a class="' + cls + '" href="' + it.href + '" style="--c:' + g.c + '"'
              + (esAqui(it, aqui) ? ' aria-current="page"' : '')
              + ' title="' + texto(it.title || it.txt) + '"><i aria-hidden="true"></i>' + texto(g.t) + '</a>';
      } else {
        tabs += '<div class="sbdd" style="--c:' + g.c + '">'
              + '<button type="button" class="' + cls + '" data-grupo="' + g.k + '" style="--c:' + g.c + '"'
              + ' aria-expanded="false" aria-haspopup="true" aria-controls="sbdrop-' + g.k + '">'
              + '<i aria-hidden="true"></i>' + texto(g.t) + '<b class="sbcar" aria-hidden="true"></b></button>'
              + '<div class="sbdrop" id="sbdrop-' + g.k + '"><div class="sbdrop-in">'
              + g.its.map(function (it) { return link(it, aqui); }).join('')
              + '</div></div></div>';
      }
    });
    nav.innerHTML = '<div class="sbtabs">' + tabs + '</div>';
    desplegables(nav);
    vigilar(nav);
  }

  // ── Comportamiento de los desplegables ───────────────────────
  // Con mouse: se abre al entrar y se cierra con una pequeña demora al
  // salir, así cruzar el hueco entre la pestaña y la lista no la cierra.
  // Con el dedo o el teclado: se abre al tocar/Enter y se cierra tocando
  // afuera o con Escape.
  var conMouse = window.matchMedia ? window.matchMedia('(hover:hover) and (pointer:fine)') : { matches: true };
  var CELULAR = 760;   // el mismo corte que el @media de nav.css

  function abrir(dd, si) {
    if (!dd) return;
    var nav = dd.closest('nav');
    if (si && nav) {
      nav.querySelectorAll('.sbdd.abierto').forEach(function (o) { if (o !== dd) abrir(o, false); });
      ubicar(dd);
    }
    dd.classList.toggle('abierto', !!si);
    var b = dd.querySelector('button');
    if (b) b.setAttribute('aria-expanded', si ? 'true' : 'false');
  }
  // En el celular las pestañas son una tira que se arrastra de costado
  // (overflow), que recortaría la lista. Ahí la lista se ubica contra el
  // encabezado, debajo de su pestaña y sin salirse de la pantalla.
  function ubicar(dd) {
    var drop = dd.querySelector('.sbdrop'), hdr = dd.closest('.sbhdr');
    if (!drop) return;
    drop.style.left = ''; drop.style.top = '';
    if (window.innerWidth > CELULAR || !hdr) return;
    var b = dd.querySelector('button').getBoundingClientRect(), h = hdr.getBoundingClientRect();
    var ancho = Math.max(drop.offsetWidth, 220);
    var x = Math.min(b.left - h.left, h.width - ancho - 8);
    drop.style.left = Math.max(8, x) + 'px';
    drop.style.top = (b.bottom - h.top) + 'px';
  }
  function cerrarTodos(nav) {
    (nav || document).querySelectorAll('.sbdd.abierto').forEach(function (o) { abrir(o, false); });
  }

  function desplegables(nav) {
    nav.querySelectorAll('.sbdd').forEach(function (dd) {
      var t = null;
      dd.addEventListener('mouseenter', function () {
        if (!conMouse.matches) return;
        clearTimeout(t); abrir(dd, true);
      });
      dd.addEventListener('mouseleave', function () {
        if (!conMouse.matches) return;
        clearTimeout(t); t = setTimeout(function () { abrir(dd, false); }, 160);
      });
      dd.querySelector('button').addEventListener('click', function () {
        // Con mouse ya está abierta por el hover: el clic no la cierra
        abrir(dd, conMouse.matches ? true : !dd.classList.contains('abierto'));
      });
      // Al salir con Tab de la lista, se cierra
      dd.addEventListener('focusout', function (e) {
        if (!dd.contains(e.relatedTarget)) abrir(dd, false);
      });
    });
    var tira = nav.querySelector('.sbtabs');
    if (tira) tira.addEventListener('scroll', function () { cerrarTodos(nav); }, { passive: true });
  }

  // Una sola vez por página: tocar afuera o Escape cierran lo abierto
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.sbdd')) cerrarTodos();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var dd = document.querySelector('.sbdd.abierto');
    if (!dd) return;
    abrir(dd, false);
    var b = dd.querySelector('button');
    if (b) b.focus();
  });
  window.addEventListener('resize', function () { cerrarTodos(); });

  // Las pestañas van en el renglón del logo y del usuario, centradas
  // (pedido del 25/11/2026). nav.css las centra lo más posible: en el centro
  // exacto si los dos costados entran, y corridas hacia el lado más angosto
  // si no (Pedidos, con sus botones). Si ni así entran en el renglón, se
  // marca .baja y pasan a su propio renglón, también centradas. Se decide sumando anchos,
  // que no cambian al mover las pestañas: se puede volver a medir cada vez
  // que algo cambia de tamaño sin entrar en un ida y vuelta.
  var EN_LINEA_DESDE = 1000;   // el mismo corte que el @media de nav.css
  function ajustar(nav) {
    if (!nav.classList.contains('agrupado')) return;
    var hdr = nav.parentElement, tabs = nav.querySelector('.sbtabs');
    if (!hdr || !tabs) return;
    if (window.innerWidth < EN_LINEA_DESDE) { nav.classList.remove('baja'); hdr.classList.remove('tema-corto'); return; }
    var cs = getComputedStyle(hdr);
    var libre = hdr.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    function usado() {
      var gap = 16, u = tabs.getBoundingClientRect().width + 2 * gap;
      for (var i = 0; i < hdr.children.length; i++) {
        var c = hdr.children[i];
        if (c === nav || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue;
        u += c.getBoundingClientRect().width;
      }
      return u;
    }
    // Antes de bajar las pestañas, el botón de tema deja sólo el ícono
    // (2.0, 30/11/2026): su texto "Modo oscuro" eran los ~70 px que hacían
    // bajar el menú en Pedidos a 1536. El rótulo sigue en title/aria-label.
    hdr.classList.remove('tema-corto');
    var sobra = usado() > libre;
    if (sobra) { hdr.classList.add('tema-corto'); sobra = usado() > libre; }
    nav.classList.toggle('baja', sobra);
  }
  var _ro = null;
  function vigilar(nav) {
    ajustar(nav);
    if (!window.ResizeObserver || !nav.parentElement) return;
    if (!_ro) {
      _ro = new ResizeObserver(function () { ajustar(nav); });
      _ro.observe(nav.parentElement);
      // El logo y los botones de la derecha crecen cuando la página termina
      // de cargar (fuentes, el chip "17 pend. / 978 total" de Pedidos)
      for (var i = 0; i < nav.parentElement.children.length; i++) {
        var c = nav.parentElement.children[i];
        if (c !== nav && c.tagName !== 'SCRIPT') _ro.observe(c);
      }
    }
    var t = nav.querySelector('.sbtabs');
    if (t) _ro.observe(t);
  }

  window.SubatirNav = { render: render, items: ITEMS, grupos: GRUPOS };

  // Se dibuja el menú base ya mismo. Este script va justo después
  // del </nav>, así que el <nav> existe y no se ve el salto: para
  // cuando llega gateNav con el perfil, sólo saca lo que sobra.
  render();
})();
