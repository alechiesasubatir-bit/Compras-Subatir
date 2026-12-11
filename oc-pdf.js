// ══════════════════════════════════════════════════════════════
//  OC-PDF — el papel de la Orden de Compra, en un solo lugar
//
//  Vivia dentro de pedidos.html. Cuando Pedidos Varios tuvo que emitir
//  ordenes "identicas a las de pedidos normal", copiarlo hubiera sido
//  mas rapido — y hubiera sido tambien la forma de que dejaran de ser
//  identicas: el dia que se ajusta el papel en una pantalla, la otra se
//  queda vieja y nadie se entera. Ya paso en este proyecto con la cuenta
//  de reposicion, y por eso termino compartida.
//
//  El modulo es AUTOCONTENIDO a proposito:
//   · Trae sus propios formateadores. Son los mismos de pedidos.html,
//     copiados tal cual para que el PDF salga byte por byte igual.
//   · NO va a buscar el contacto del proveedor a una variable global de
//     la pantalla: entra dentro del objeto . El papel no tiene por
//     que saber como cada modulo indexa sus proveedores.
//   · NO llama a toast(): tira una excepcion y cada pantalla avisa como
//     sabe. Si no, el modulo tendria que conocer el sistema de avisos de
//     todas las pantallas que lo usen.
//
//  Uso:
//    OCPdf.build({
//      orden:'927' | 'V-007',
//      fecha:'2026-09-03',
//      proveedor:'Lipiner S.A.',
//      obs:'texto libre',
//      contacto:{rut, cel, tel, direccion, contacto},   // opcional
//      lines:[{desc, cant, prec, moneda:'U'|'$'}]
//    }, 'compra' | 'recepcion');
//
//  'compra'    → con costos y totales
//  'recepcion' → solo cantidades, para firmar al recibir
//
//  Requiere jspdf y jspdf-autotable ya cargados en la pagina.
// ══════════════════════════════════════════════════════════════
window.OCPdf = (function(){
  'use strict';

  // Los mismos de pedidos.html. Copiados y no importados: si algun dia
  // cambian alla, el papel NO tiene que cambiar solo.
  function fmtNum(n,dec){ dec=dec||0; n=parseFloat(n)||0; return n.toLocaleString('es-UY',{minimumFractionDigits:dec,maximumFractionDigits:dec}); }
  function decCargados(n){
    var s = String(n);
    if(s.indexOf('e') >= 0 || s.indexOf('E') >= 0) return 6;
    var i = s.indexOf('.');
    return i < 0 ? 0 : Math.min(s.length - i - 1, 6);
  }
  function fmtPrec(n){
    n = parseFloat(n) || 0;
    var d = Math.max(2, decCargados(n));
    return n.toLocaleString('es-UY',{minimumFractionDigits:d, maximumFractionDigits:d});
  }
  // La tasa de IVA de un renglon. Las dos pantallas la modelan distinto y
  // el papel no tiene por que saberlo:
  //   · Pedidos Varios: una tasa por pedido, la manda en cada linea.
  //   · Pedidos: una tasa por ARTICULO, que resuelve SubatirApp.ivaTasa.
  // Si no hay ninguna de las dos, 22%, que es la general en Uruguay.
  //
  // Esta funcion existe porque al extraer el modulo de pedidos.html se me
  // paso que llamaba a un ivaTasa() global de esa pagina: en Pedidos
  // funcionaba por el scope y en Varios reventaba con "not defined".
  function tasaIva(l){
    if(l && l.iva != null) return parseFloat(l.iva) || 0;
    if(window.SubatirApp && SubatirApp.ivaTasa) return SubatirApp.ivaTasa(l && l.desc);
    return 0.22;
  }

  // Neto de un renglon. Pedidos Varios deja cargar precios CON IVA
  // (ivaIncluido): ahi el papel lo desarma, porque sumarle el IVA de nuevo
  // inflaba el total (V-014 de Pike Store salio 22% arriba).
  function netoUnit(l){
    var p=parseFloat(l && l.prec)||0;
    return (l && l.ivaIncluido) ? p/(1+tasaIva(l)) : p;
  }

  function fmtDate(d){
    if (!d || d==='' || d==='0000-00-00') return '—';
    var p = String(d).split('-');
    if (p.length===3 && p[0].length===4) return p[2]+'/'+p[1]+'/'+p[0];
    return d;
  }

  // oc = {orden, fecha, proveedor, obs, lines:[{desc,cant,prec,moneda('U$S'|'$')}]}
  function clipStr(s,n){ s=String(s==null?'':s); return s.length>n ? s.slice(0,n-1)+'…' : s; }

  // Precarga el logo (logo.jpg) recortado en círculo como PNG (data URL)
  //
  // Es ASINCRONA, y eso importa: en Pedidos este script carga con la
  // página, así que para cuando alguien pide un PDF la imagen ya está.
  // En Previsión Cloro se carga on-demand justo antes de construir, y el
  // primer PDF salía con el matraz dibujado a mano en vez del logo real.
  // Por eso `listo()`: quien cargue el módulo tarde puede esperarlo.
  var LOGO_CIRC = null;
  var LOGO_LISTO = new Promise(function(resolve){
    try{
      var img = new Image();
      // Resuelve SIEMPRE, con logo o sin él: esto no es para saber si
      // salió bien, es para no dibujar antes de tiempo. Un logo que no
      // carga tiene su respaldo; una espera que no termina deja al
      // usuario apretando un botón que no hace nada.
      img.onload = function(){
        try{
          var D = 320, c = document.createElement('canvas'); c.width = c.height = D;
          var ctx = c.getContext('2d');
          ctx.save();
          ctx.beginPath(); ctx.arc(D/2, D/2, D/2, 0, Math.PI*2); ctx.closePath(); ctx.clip();
          var s = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width-s)/2, (img.height-s)/2, s, s, 0, 0, D, D); // recorte "cover" centrado
          ctx.restore();
          LOGO_CIRC = c.toDataURL('image/png');
        }catch(e){ /* canvas tainted u otro: se usa el fallback dibujado */ }
        resolve();
      };
      img.onerror = function(){ resolve(); };
      // Red muy lenta o pedido bloqueado: ni onload ni onerror llegan.
      // Sin este corte, el botón de PDF se queda esperando para siempre.
      setTimeout(resolve, 3000);
      img.src = 'logo.jpg';
    }catch(e){ resolve(); }
  });

  // Dibuja el logo circular en el PDF (imagen real si cargó; si no, matraz dibujado)
  function drawDocLogo(doc, cx, cy, r){
    if(LOGO_CIRC){
      try{ doc.addImage(LOGO_CIRC, 'PNG', cx-r, cy-r, 2*r, 2*r); return; }catch(e){}
    }
    var OR=[242,101,34];
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(2.4); doc.circle(cx,cy,r,'S');
    doc.setLineWidth(2);
    doc.lines([[7,0],[0,9],[12,20],[-31,0],[12,-20],[0,-9]], cx-3.5, cy-r*0.55, [1,1], 'S', true);
    doc.line(cx-6, cy-r*0.55, cx+6, cy-r*0.55);
    doc.setFont('helvetica','bolditalic'); doc.setTextColor(OR[0],OR[1],OR[2]);
    doc.setFontSize(r*0.32); doc.text('subatir', cx, cy+r*0.5, {align:'center'});
    doc.setFont('helvetica','bold'); doc.setFontSize(r*0.17);
    doc.text('D R O G U E R Í A', cx, cy+r+11, {align:'center'});
  }

  function drawSignBlock(doc, x, y, w, title){
    var OR=[242,101,34], h=72;
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(1); doc.roundedRect(x,y,w,h,6,6,'S');
    doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(OR[0],OR[1],OR[2]);
    doc.text(title, x+w/2, y+22, {align:'center'});
    doc.setDrawColor(70,70,70); doc.setLineWidth(0.8); doc.line(x+16, y+44, x+w-16, y+44);
    doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(30,30,30);
    doc.text('Firma:', x+16, y+62);
    doc.text('Fecha:', x+w/2+8, y+62);
  }

  // Construye el PDF.
  //  mode: 'compra'    → con costos y totales
  //        'recepcion' → sólo cantidades, para firmar al recibir
  //        'envasado'  → ORDEN DE ENVASADO A PRODUCCIÓN: no hay proveedor
  //                      ni costos, va para adentro. Ver buildEnvasado.
  function build(oc, mode){
    if(!window.jspdf || !window.jspdf.jsPDF){ throw new Error('No se pudo cargar el generador de PDF (revisá tu conexión).'); }
    if(mode==='envasado') return buildEnvasado(oc);
    if(mode==='avance') return buildAvance(oc);
    var esRecep = (mode==='recepcion');
    var doc = new window.jspdf.jsPDF({unit:'pt', format:'a4', orientation:'landscape'});
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    var M = 28, OR=[242,101,34], BK=[20,20,20];

    drawDocLogo(doc, M+52, 92, 46);

    // Título
    var tx = M+120;
    doc.setFont('helvetica','bold'); doc.setTextColor(BK[0],BK[1],BK[2]); doc.setFontSize(32);
    doc.text('SUBATIR S.A.', tx, 74);
    doc.setTextColor(OR[0],OR[1],OR[2]);
    if(esRecep){ doc.setFontSize(27); doc.text('RECEPCIÓN DE', tx, 108); doc.text('MERCADERÍA', tx, 136); }
    else { doc.setFontSize(29); doc.text('ORDEN DE COMPRA', tx, 112); }

    var c = {};
    c = oc.contacto || {};

    // Caja de datos (derecha): 3 filas izq (Fecha, N° Orden, RUC) + 3 der (Proveedor, Dirección, Contacto|Celular)
    var bx=W-352, by=30, bw=W-M-bx, bh=150, bottom=by+bh;
    var leftW=120, rightX=bx+leftW, rightW=bw-leftW, splitX=rightX+rightW/2;
    var r1=by+50, r2=by+100; // divisores horizontales (filas de 50)
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(1.1); doc.roundedRect(bx,by,bw,bh,7,7,'S');
    doc.setLineWidth(0.9);
    doc.line(rightX,by,rightX,bottom);                 // divisor vertical principal
    doc.line(bx,r1,rightX,r1); doc.line(bx,r2,rightX,r2);        // filas izquierda
    doc.line(rightX,r1,bx+bw,r1); doc.line(rightX,r2,bx+bw,r2);  // filas derecha
    doc.line(splitX,r2,splitX,bottom);                 // divisor Contacto|Celular

    function lbl(t,x,y){ doc.setFont('helvetica','bold'); doc.setFontSize(8.5); doc.setTextColor(OR[0],OR[1],OR[2]); doc.text(t,x,y); }
    // Escribe el valor autoajustando el tamaño (y truncando) para que NO se salga de la celda
    function fit(t,x,y,maxW,size){
      t=String(t==null||t===''?'—':t);
      doc.setFont('helvetica','bold'); doc.setTextColor(BK[0],BK[1],BK[2]);
      var s=size||12; doc.setFontSize(s);
      while(s>7 && doc.getTextWidth(t)>maxW){ s-=0.5; doc.setFontSize(s); }
      if(doc.getTextWidth(t)>maxW){ while(t.length>1 && doc.getTextWidth(t+'…')>maxW){ t=t.slice(0,-1); } t+='…'; }
      doc.text(t,x,y);
    }
    var lw=leftW-16, hw=rightW/2-14;
    // Izquierda
    lbl('Fecha', bx+10, by+17);    fit(fmtDate(oc.fecha||'')||'—', bx+10, by+39, lw, 12);
    lbl('N° Orden', bx+10, r1+17); fit(oc.orden, bx+10, r1+40, lw, 15);
    lbl('RUC', bx+10, r2+17);      fit(c.rut||'—', bx+10, r2+39, lw, 12);
    // Derecha
    lbl('Proveedor', rightX+10, by+17); fit(oc.proveedor, rightX+10, by+40, rightW-16, 13);
    lbl('Dirección', rightX+10, r1+16);
    doc.setFont('helvetica','bold'); doc.setFontSize(10); doc.setTextColor(BK[0],BK[1],BK[2]);
    doc.text(doc.splitTextToSize(String(c.direccion||'—'), rightW-16).slice(0,2), rightX+10, r1+32);
    lbl('Contacto vendedor', rightX+10, r2+16); fit(c.contacto||'—', rightX+10, r2+39, hw, 11);
    lbl('Celular vendedor', splitX+10, r2+16);  fit(c.cel||c.tel||'—', splitX+10, r2+39, hw, 11);

    // Tabla
    var startY = Math.max(bottom, 184) + 16, head, body, colStyles;
    if(esRecep){
      head=[['ÍTEM','DESCRIPCIÓN','CANTIDAD']];
      body=(oc.lines||[]).map(function(l,i){ return [String(i+1), String(l.desc||''), fmtNum(l.cant)]; });
      colStyles={0:{cellWidth:70}, 1:{halign:'center', fontStyle:'bold'}, 2:{cellWidth:160}};
    } else {
      head=[['ÍTEM','DESCRIPCIÓN','CANTIDAD','P. UNIT','SUBTOTAL']];
      body=(oc.lines||[]).map(function(l,i){ var sym=l.moneda==='$'?'$':'U$S'; var nu=netoUnit(l); var sub=(parseFloat(l.cant)||0)*nu; return [String(i+1), String(l.desc||''), fmtNum(l.cant), sym+' '+(l.ivaIncluido?fmtNum(nu,2):fmtPrec(l.prec)), sym+' '+fmtNum(sub,2)]; });
      colStyles={0:{cellWidth:46}, 1:{halign:'center', fontStyle:'bold'}, 2:{cellWidth:82}, 3:{cellWidth:95}, 4:{cellWidth:108}};
    }
    doc.autoTable({
      startY:startY, head:head, body:body, theme:'grid', margin:{left:M,right:M},
      styles:{fontSize:10, cellPadding:9, halign:'center', valign:'middle', lineColor:OR, lineWidth:0.8, textColor:BK},
      headStyles:{fillColor:OR, textColor:255, fontStyle:'bold', fontSize:11, halign:'center', cellPadding:8},
      columnStyles:colStyles
    });
    var yy=(doc.lastAutoTable?doc.lastAutoTable.finalY:startY)+16;

    if(!esRecep){
      // Subtotal por moneda y el IVA abierto por tasa: una OC puede mezclar
      // artículos al 22% y al 10%, así que el total no es el subtotal x 1.22.
      var tot={'U$S':{neto:0,iva:{}}, '$':{neto:0,iva:{}}};
      (oc.lines||[]).forEach(function(l){
        var sym=l.moneda==='$'?'$':'U$S';
        var neto=(parseFloat(l.cant)||0)*netoUnit(l);
        var pct=Math.round(tasaIva(l)*100);
        tot[sym].neto+=neto;
        tot[sym].iva[pct]=(tot[sym].iva[pct]||0)+neto*pct/100;
      });
      doc.setFontSize(10);
      ['U$S','$'].forEach(function(sym){
        var t=tot[sym]; if(!(t.neto>0)) return;
        doc.setFont('helvetica','normal'); doc.setTextColor(BK[0],BK[1],BK[2]);
        doc.text('Subtotal s/IVA: '+sym+' '+fmtNum(t.neto,2), W-M, yy, {align:'right'}); yy+=15;
        var totIva=0;
        Object.keys(t.iva).sort(function(a,b){ return b-a; }).forEach(function(pct){
          totIva+=t.iva[pct];
          doc.text('IVA '+pct+'%: '+sym+' '+fmtNum(t.iva[pct],2), W-M, yy, {align:'right'}); yy+=15;
        });
        doc.setFont('helvetica','bold'); doc.setTextColor(OR[0],OR[1],OR[2]);
        doc.text('TOTAL c/IVA: '+sym+' '+fmtNum(t.neto+totIva,2), W-M, yy, {align:'right'}); yy+=20;
      });
    }

    // Observaciones (caja)
    var obsLines=[];
    if(String(oc.obs||'').trim()) obsLines.push(String(oc.obs).trim());
    if(c.pago) obsLines.push('Plazo de pago: '+c.pago);
    if(!obsLines.length) obsLines.push('—');
    var obsBoxH = 22 + obsLines.length*14;
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(1); doc.roundedRect(M, yy, W-2*M, obsBoxH, 6,6,'S');
    doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(OR[0],OR[1],OR[2]);
    doc.text('OBSERVACIONES:', M+12, yy+16);
    doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(BK[0],BK[1],BK[2]);
    doc.text(obsLines, M+12, yy+32);

    // Firmas
    var sy = yy + obsBoxH + 20; if(sy > H-92) sy = H-92;
    var half=(W-2*M-20)/2;
    drawSignBlock(doc, M, sy, half, 'RECIBÍ CONFORME');
    drawSignBlock(doc, M+half+20, sy, half, 'ENTREGÓ');

    doc.setFontSize(7.5); doc.setTextColor(160,160,160);
    doc.text('Generado el '+new Date().toLocaleString('es-UY'), M, H-14);

    doc.save((esRecep?'Recepcion':'OC')+'-'+oc.orden+'.pdf');
  }


  // ── ORDEN DE ENVASADO A PRODUCCIÓN ─────────────────────────
  //  Este papel va para ADENTRO, no a un proveedor. Por eso no comparte
  //  la caja de datos de la OC —que es toda proveedor, RUC y dirección—
  //  ni lleva precios: al operario de la línea el costo no le sirve y le
  //  agrega ruido a un papel que tiene que leerse de un vistazo.
  //  Lo que sí comparte es el logo, la tipografía, el naranja, los
  //  bloques de firma y el guardado: es el mismo documento de la misma
  //  empresa, y por eso vive acá y no en un archivo aparte.
  //
  //    OCPdf.build({
  //      orden:'E-001', fecha:'2026-09-09',
  //      temporada:'2026-2027', semana:7, obs:'texto libre',
  //      lines:[{cod, desc, cant, materia, kg}]
  //    }, 'envasado');
  function buildEnvasado(oc){
    var doc = new window.jspdf.jsPDF({unit:'pt', format:'a4', orientation:'landscape'});
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    var M = 28, OR=[242,101,34], BK=[20,20,20];

    drawDocLogo(doc, M+52, 92, 46);

    var tx = M+120;
    doc.setFont('helvetica','bold'); doc.setTextColor(BK[0],BK[1],BK[2]); doc.setFontSize(32);
    doc.text('SUBATIR S.A.', tx, 74);
    doc.setTextColor(OR[0],OR[1],OR[2]);
    doc.setFontSize(25); doc.text('ORDEN DE ENVASADO', tx, 110);
    doc.setFontSize(19); doc.text('A PRODUCCIÓN', tx, 136);

    // Caja de datos: cuatro celdas, sin proveedor.
    var bx=W-352, by=30, bw=W-M-bx, bh=100, bottom=by+bh;
    var midX=bx+bw/2, midY=by+bh/2;
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(1.1); doc.roundedRect(bx,by,bw,bh,7,7,'S');
    doc.setLineWidth(0.9);
    doc.line(midX,by,midX,bottom); doc.line(bx,midY,bx+bw,midY);

    function lbl(t,x,y){ doc.setFont('helvetica','bold'); doc.setFontSize(8.5); doc.setTextColor(OR[0],OR[1],OR[2]); doc.text(t,x,y); }
    function val(t,x,y,size){
      doc.setFont('helvetica','bold'); doc.setTextColor(BK[0],BK[1],BK[2]);
      doc.setFontSize(size||14); doc.text(String(t==null||t===''?'—':t), x, y);
    }
    lbl('N° de orden', bx+12, by+18);   val(oc.orden, bx+12, by+41, 18);
    lbl('Fecha', midX+12, by+18);       val(fmtDate(oc.fecha||'')||'—', midX+12, by+41, 14);
    lbl('Temporada', bx+12, midY+18);   val(oc.temporada, bx+12, midY+41, 13);
    lbl('Semana', midX+12, midY+18);    val(oc.semana!=null?('N° '+oc.semana):'—', midX+12, midY+41, 14);

    // Tabla. La materia prima y los kg van porque el que envasa es el que
    // va a buscarla al depósito: sin eso el papel obliga a una consulta.
    var lines = oc.lines||[];
    var hayMP = lines.some(function(l){ return String(l.materia||'').trim() || (parseFloat(l.kg)||0)>0; });
    var head = hayMP
      ? [['ÍTEM','CÓDIGO','PRODUCTO A ENVASAR','CANTIDAD (u)','MATERIA PRIMA','kg']]
      : [['ÍTEM','CÓDIGO','PRODUCTO A ENVASAR','CANTIDAD (u)']];
    var body = lines.map(function(l,i){
      var base=[String(i+1), String(l.cod||'—'), String(l.desc||''), fmtNum(l.cant)];
      return hayMP ? base.concat([String(l.materia||'—'), (parseFloat(l.kg)||0)>0?fmtNum(l.kg,1):'—']) : base;
    });
    // ÍTEM necesita ~54pt: con menos, el encabezado se parte en "ÍTE/M".
    var colStyles = hayMP
      ? {0:{cellWidth:54}, 1:{cellWidth:74}, 2:{halign:'left', fontStyle:'bold'}, 3:{cellWidth:92}, 4:{cellWidth:146, halign:'left'}, 5:{cellWidth:66}}
      : {0:{cellWidth:54}, 1:{cellWidth:90}, 2:{halign:'left', fontStyle:'bold'}, 3:{cellWidth:130}};
    var totU = lines.reduce(function(a,l){ return a+(parseFloat(l.cant)||0); }, 0);
    var totK = lines.reduce(function(a,l){ return a+(parseFloat(l.kg)||0); }, 0);
    var foot = hayMP
      ? [['', '', 'TOTAL', fmtNum(totU), '', totK>0?fmtNum(totK,1):'—']]
      : [['', '', 'TOTAL', fmtNum(totU)]];

    doc.autoTable({
      startY: Math.max(bottom,168)+16, head:head, body:body, foot:foot,
      theme:'grid', margin:{left:M,right:M},
      styles:{fontSize:10.5, cellPadding:9, halign:'center', valign:'middle', lineColor:OR, lineWidth:0.8, textColor:BK},
      headStyles:{fillColor:OR, textColor:255, fontStyle:'bold', fontSize:11, halign:'center', cellPadding:8},
      footStyles:{fillColor:[245,245,245], textColor:BK, fontStyle:'bold', fontSize:11, halign:'center'},
      columnStyles: colStyles
    });
    var yy=(doc.lastAutoTable?doc.lastAutoTable.finalY:200)+16;

    var obs = String(oc.obs||'').trim() || '—';
    var obsLines = doc.splitTextToSize(obs, W-2*M-24);
    var obsBoxH = 22 + obsLines.length*14;
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(1); doc.roundedRect(M, yy, W-2*M, obsBoxH, 6,6,'S');
    doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(OR[0],OR[1],OR[2]);
    doc.text('OBSERVACIONES:', M+12, yy+16);
    doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(BK[0],BK[1],BK[2]);
    doc.text(obsLines, M+12, yy+32);

    var sy = yy + obsBoxH + 20; if(sy > H-92) sy = H-92;
    var half=(W-2*M-20)/2;
    drawSignBlock(doc, M, sy, half, 'ENVASÓ');
    drawSignBlock(doc, M+half+20, sy, half, 'CONTROLÓ');

    doc.setFontSize(7.5); doc.setTextColor(160,160,160);
    doc.text('Generado el '+new Date().toLocaleString('es-UY'), M, H-14);

    doc.save('Envasado-'+oc.orden+'.pdf');
  }

  // ── AVANCE DE ENVASADO DE LA TEMPORADA (Previsión Cloro) ───
  //  La misma barra de la columna Producto, en papel: cuánto va envasado
  //  contra lo vendido en toda la temporada anterior. El color NO se
  //  calcula acá: lo manda la pantalla (`color(pct)` → [r,g,b]) para que
  //  el papel y la tabla no puedan pintar distinto el mismo porcentaje.
  //
  //    OCPdf.build({
  //      temporada:'2026-2027', semana:12, nsem:36, fecha:'2026-10-21',
  //      color:function(pct){ return [r,g,b]; },
  //      lines:[{cod, desc, env, tot}]          // tot<=0 → sin histórico
  //    }, 'avance');
  function buildAvance(oc){
    var doc = new window.jspdf.jsPDF({unit:'pt', format:'a4', orientation:'portrait'});
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    var M = 36, OR=[242,101,34], BK=[20,20,20], GR=[120,120,120];
    var lines = oc.lines||[];
    var colorDe = oc.color || function(){ return OR; };
    function pctDe(l){ var t=parseFloat(l.tot)||0; return t>0 ? (parseFloat(l.env)||0)/t*100 : null; }

    // Total: sólo los productos con histórico. Sumar el envasado de uno
    // sin meta inflaría el porcentaje contra una meta que no lo incluye.
    var conH = lines.filter(function(l){ return pctDe(l)!=null; });
    var totE = conH.reduce(function(a,l){ return a+(parseFloat(l.env)||0); }, 0);
    var totT = conH.reduce(function(a,l){ return a+(parseFloat(l.tot)||0); }, 0);
    var totP = totT>0 ? totE/totT*100 : null;

    // Encabezado
    drawDocLogo(doc, M+34, 66, 32);
    var tx = M+82;
    doc.setFont('helvetica','bold'); doc.setTextColor(BK[0],BK[1],BK[2]); doc.setFontSize(21);
    doc.text('SUBATIR S.A.', tx, 54);
    doc.setTextColor(OR[0],OR[1],OR[2]); doc.setFontSize(16);
    doc.text('AVANCE DE ENVASADO', tx, 76);
    doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(GR[0],GR[1],GR[2]);
    doc.text('Previsión Cloro · envasado vs. temporada anterior', tx, 92);

    var bw=196, bx=W-M-bw, by=30, bh=76, bottom=by+bh, midX=bx+bw/2, midY=by+bh/2;
    doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(1.1); doc.roundedRect(bx,by,bw,bh,6,6,'S');
    doc.setLineWidth(0.8); doc.line(midX,by,midX,bottom); doc.line(bx,midY,bx+bw,midY);
    function lbl(t,x,y){ doc.setFont('helvetica','bold'); doc.setFontSize(7.5); doc.setTextColor(OR[0],OR[1],OR[2]); doc.text(t,x,y); }
    function val(t,x,y,size){ doc.setFont('helvetica','bold'); doc.setFontSize(size||11); doc.setTextColor(BK[0],BK[1],BK[2]); doc.text(String(t==null||t===''?'—':t), x, y); }
    lbl('Temporada', bx+9, by+13);  val(oc.temporada, bx+9, by+30, 11);
    lbl('Fecha', midX+9, by+13);    val(fmtDate(oc.fecha||''), midX+9, by+30, 11);
    lbl('Semana', bx+9, midY+13);   val(oc.semana!=null ? oc.semana+(oc.nsem?' de '+oc.nsem:'') : '—', bx+9, midY+30, 11);
    lbl('Avance total', midX+9, midY+13);
    if(totP!=null){ var c=colorDe(totP); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(c[0],c[1],c[2]); doc.text(fmtNum(totP,1)+'%', midX+9, midY+30); }
    else val('—', midX+9, midY+30, 11);

    // La barra, dibujada dentro de la celda: track gris y relleno del color
    // del porcentaje, con el número a la derecha como en la pantalla.
    function barra(cell, pct){
      var padX=7, txtW=44, bh2=7;
      var x=cell.x+padX, w=cell.width-2*padX-txtW, y=cell.y+cell.height/2-bh2/2;
      doc.setFillColor(232,232,232); doc.roundedRect(x, y, w, bh2, 3, 3, 'F');
      var fw = w*Math.min(100, Math.max(0, pct))/100;
      if(fw>0.5){ var c=colorDe(pct); doc.setFillColor(c[0],c[1],c[2]); doc.roundedRect(x, y, Math.max(fw, bh2), bh2, 3, 3, 'F'); }
      doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(BK[0],BK[1],BK[2]);
      doc.text(fmtNum(pct,1)+'%', cell.x+cell.width-padX, cell.y+cell.height/2+3.4, {align:'right'});
    }

    var body = lines.map(function(l,i){
      var p=pctDe(l);
      return [String(i+1), String(l.cod||'—'), String(l.desc||''), fmtNum(l.env),
              p==null ? '—' : fmtNum(l.tot), p==null ? 'sin histórico' : ''];
    });
    var foot = [['', '', 'TOTAL', fmtNum(totE), totT>0?fmtNum(totT):'—', totP==null?'—':'']];

    doc.autoTable({
      startY: bottom+22, head:[['#','CÓDIGO','PRODUCTO','ENVASADO (u)','META (u)','AVANCE']],
      body:body, foot:foot, showFoot:'lastPage',
      theme:'grid', margin:{left:M, right:M, top:40, bottom:40},
      styles:{fontSize:9.5, cellPadding:{top:7,bottom:7,left:6,right:6}, halign:'center', valign:'middle',
              lineColor:[225,225,225], lineWidth:0.6, textColor:BK},
      headStyles:{fillColor:OR, textColor:255, fontStyle:'bold', fontSize:9, lineColor:OR},
      footStyles:{fillColor:[245,245,245], textColor:BK, fontStyle:'bold', fontSize:10},
      alternateRowStyles:{fillColor:[252,250,248]},
      columnStyles:{0:{cellWidth:24, textColor:GR}, 1:{cellWidth:56, fontSize:8.5},
                    2:{halign:'left', fontStyle:'bold'}, 3:{cellWidth:70}, 4:{cellWidth:66},
                    5:{cellWidth:150}},
      didParseCell:function(d){
        if(d.column.index===5 && d.section==='body' && d.cell.raw==='sin histórico'){
          d.cell.styles.textColor=GR; d.cell.styles.fontStyle='italic'; d.cell.styles.fontSize=8.5;
        }
      },
      didDrawCell:function(d){
        if(d.column.index!==5) return;
        if(d.section==='body'){ var p=pctDe(lines[d.row.index]); if(p!=null) barra(d.cell, p); }
        else if(d.section==='foot' && totP!=null) barra(d.cell, totP);
      }
    });
    var yy=(doc.lastAutoTable?doc.lastAutoTable.finalY:200)+16;
    if(yy > H-90){ doc.addPage(); yy=50; }

    // Referencia de colores, con las mismas muestras que usa la barra.
    doc.setFont('helvetica','bold'); doc.setFontSize(8); doc.setTextColor(GR[0],GR[1],GR[2]);
    doc.text('COLOR DE LA BARRA:', M, yy+8);
    var lx=M+96;
    [[0,'0%'],[30,'30%'],[60,'60%'],[89,'89%'],[90,'90% o más · listo']].forEach(function(s){
      var c=colorDe(s[0]); doc.setFillColor(c[0],c[1],c[2]); doc.roundedRect(lx, yy+2, 18, 7, 3, 3, 'F');
      doc.setFont('helvetica','normal'); doc.setTextColor(BK[0],BK[1],BK[2]); doc.text(s[1], lx+22, yy+8);
      lx += 22 + doc.getTextWidth(s[1]) + 14;
    });
    var nota = 'META = unidades vendidas en '+(oc.nsem?('las '+oc.nsem+' semanas de '):'')
      +'la temporada anterior. ENVASADO = lo cargado como envasado en esta temporada (emitido y borradores). '
      +'Los productos sin histórico no tienen contra qué medirse y no entran en el total.';
    doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.setTextColor(GR[0],GR[1],GR[2]);
    doc.text(doc.splitTextToSize(nota, W-2*M-10), M, yy+24);

    // Pie en todas las páginas
    var n = doc.internal.getNumberOfPages();
    for(var i=1;i<=n;i++){
      doc.setPage(i);
      doc.setDrawColor(OR[0],OR[1],OR[2]); doc.setLineWidth(0.6); doc.line(M, H-28, W-M, H-28);
      doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.setTextColor(160,160,160);
      doc.text('Subatir S.A. · Generado el '+new Date().toLocaleString('es-UY'), M, H-16);
      doc.text('Página '+i+' de '+n, W-M, H-16, {align:'right'});
    }

    doc.save('Avance-Envasado-'+String(oc.temporada||'').replace(/[^\w-]+/g,'_')+'-S'+(oc.semana||'')+'.pdf');
  }

  // Para que la pantalla pueda esconder el boton en vez de dejar que
  // explote reciendo el clic.
  function disponible(){ return !!(window.jspdf && window.jspdf.jsPDF); }

  // Resuelve cuando el logo terminó de intentar cargar. Sólo hace falta
  // si el módulo se carga on-demand: quien lo tiene desde el <head> ya
  // llega tarde a este problema.
  function listo(){ return LOGO_LISTO; }

  return { build: build, disponible: disponible, listo: listo };
})();
