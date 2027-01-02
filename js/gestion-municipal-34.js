/* Gestion Municipal 3.4: solo catalogo oficial, sin otros paneles.
   El sitio externo no permite eliminar columnas con CSS del sitio anfitrion. */
(()=>{
  'use strict';
  const panel=document.getElementById('desarrollo-gestion');
  if(!panel)return;
  const source='https://archivodigital.cundinamarca.gov.co/andocumpliendo/municipio/Subachoque';
  panel.classList.add('gm34-panel','gm34-table-only');
  panel.innerHTML='<div class="gm34-crop" aria-label="Tabla de proyectos de Subachoque">'+
    '<iframe title="Listado de proyectos de Subachoque - Gobernacion de Cundinamarca" loading="eager" referrerpolicy="strict-origin-when-cross-origin" src="'+source+'"></iframe>'+
    '</div>';
})();