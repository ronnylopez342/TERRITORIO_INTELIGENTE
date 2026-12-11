/* Consulta literal de los Excel aportados: valores almacenados, sin recalcular. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cache = new Map();
  let manifest, source, book, sheetIndex = 0, page = 0, query = '', request = 0;
  const dialog = document.createElement('dialog');
  dialog.className = 'pa-source-dialog';
  dialog.setAttribute('aria-labelledby', 'pa-source-title');
  dialog.innerHTML = '<header><h2 id="pa-source-title">Consultar Excel original</h2><button type="button" data-source-close aria-label="Cerrar consulta de Excel">×</button></header><div data-source-content role="status"></div>';
  document.body.append(dialog);
  const content = dialog.querySelector('[data-source-content]');
  const columnNumber = c => [...c].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  async function read(url) {
    const res = await fetch(url, {cache:'no-store'});
    if (!res.ok) throw Error('No se pudo cargar la fuente (' + res.status + ').');
    return res;
  }
  async function select(id) {
    const token = ++request;
    content.textContent = 'Cargando hojas originales…';
    try {
      manifest ||= await (await read('/data/plan-fuentes-manifest.json')).json();
      const selected = manifest.sources.find(s => s.id === id) || manifest.sources[0];
      let data = cache.get(selected.id);
      if (!data) {
        const encoded = (await (await read(selected.archive)).text()).trim();
        const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
        data = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
        if (data.sha256 !== selected.sha256) throw Error('La fuente no coincide con el inventario.');
        cache.set(selected.id, data);
      }
      if (token !== request) return;
      source = selected; book = data; sheetIndex = 0; page = 0; query = '';
      render();
    } catch (error) {
      if (token !== request) return;
      content.innerHTML = '<p role="alert">' + esc(error.message) + '</p><button type="button" data-source-retry>Reintentar</button>';
    }
  }
  function render() {
    content.innerHTML = `<p>Valores almacenados en los archivos entregados. Las fórmulas se conservan como referencia y no se recalculan. Una celda vacía se muestra como «—»; un cero conserva su valor.</p>
      <div class="pa-source-controls"><label>Archivo<select data-source-book>${manifest.sources.map(s => `<option value="${s.id}"${s.id === source.id ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>
      <label>Hoja<select data-source-sheet>${book.sheets.map((s, i) => `<option value="${i}"${i === sheetIndex ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label>Buscar en la hoja<input type="search" data-source-search value="${esc(query)}" placeholder="Texto, número o columna" /></label>
      <a href="${esc(source.download)}" download>Descargar Excel original</a></div>
      <p class="pa-source-provenance">${esc(source.source)} · ${source.sheets} hojas · ${source.cells.toLocaleString('es-CO')} celdas con valor. <details><summary>Identificación del archivo</summary><code>SHA-256: ${esc(source.sha256)}</code></details></p>
      <div data-source-table></div>`;
    renderTable();
  }
  function renderTable() {
    const sheet = book.sheets[sheetIndex];
    const term = query.toLocaleLowerCase('es-CO').trim();
    const records = sheet.rows.filter(r => !term || Object.entries(r.cells).some(([c, v]) => (c + r.row + ' ' + v).toLocaleLowerCase('es-CO').includes(term)));
    const pages = Math.max(1, Math.ceil(records.length / 30)); page = Math.min(page, pages - 1);
    const rows = records.slice(page * 30, (page + 1) * 30);
    const columns = [...new Set(sheet.rows.flatMap(r => Object.keys(r.cells)))].sort((a, b) => columnNumber(a) - columnNumber(b));
    const table = content.querySelector('[data-source-table]');
    table.innerHTML = `<p role="status">${records.length} filas con valores${term ? ' que coinciden con la búsqueda' : ''}. Página ${page + 1} de ${pages}. Se conserva el número de fila del Excel.</p>
      <div class="pa-source-scroll" tabindex="0" role="region" aria-label="Celdas originales de ${esc(sheet.name)}">${rows.length ? `<table><thead><tr><th scope="col">Fila</th>${columns.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r.row}</th>${columns.map(c => {
        const value = r.cells[c], formula = sheet.formulas[c + r.row];
        const type = typeof value === 'number' ? 'Número' : 'Texto';
        return `<td title="${c}${r.row}${value == null ? ': sin valor almacenado' : ': ' + type}${formula != null ? ' · Fórmula: =' + esc(formula) : ''}">${value == null ? '<span class="pa-source-blank">—</span>' : esc(value)}${formula != null ? `<details><summary>Fórmula</summary><code>=${esc(formula)}</code></details>` : ''}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table>` : `<p>${sheet.rows.length ? 'No hay coincidencias.' : 'Esta hoja está vacía en el archivo original.'}</p>`}</div>
      <nav class="pa-source-pages" aria-label="Páginas de las filas originales"><button type="button" data-source-page="-1"${page === 0 ? ' disabled' : ''}>Anterior</button><span>${page + 1} / ${pages}</span><button type="button" data-source-page="1"${page + 1 === pages ? ' disabled' : ''}>Siguiente</button></nav>`;
  }
  document.addEventListener('click', e => {
    const trigger=e.target.closest('[data-pa-source-open]');
    if (!trigger) return;
    dialog.classList.toggle('asi32-source-dark',!!trigger.closest('#desarrollo-cumplimos'));
    dialog.showModal();
    select(trigger.dataset.paSourceYear || (document.querySelector('#pa-year-select')?.value === '2025' ? '2025' : '2026'));
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('[data-source-close]')) dialog.close();
    if (e.target.closest('[data-source-retry]')) select(source?.id || '2026');
    const button = e.target.closest('[data-source-page]');
    if (button) {page += Number(button.dataset.sourcePage); renderTable();}
  });
  dialog.addEventListener('change', e => {
    if (e.target.matches('[data-source-book]')) select(e.target.value);
    if (e.target.matches('[data-source-sheet]')) {sheetIndex = Number(e.target.value); page = 0; query = ''; render();}
  });
  dialog.addEventListener('input', e => {
    if (!e.target.matches('[data-source-search]')) return;
    query = e.target.value; page = 0; renderTable();
  });
})();
