/* Integra el corte 2026 3T sin modificar la matriz original ni sus años históricos. */
(function(scope){
  'use strict';
  function integrate(matrix,quarter){
    if(quarter.schema!=='ti-plan-accion-2026-trimestre-v1'||quarter.year!==2026||quarter.quarter!==3||quarter.cutoff!=='2026-09-30'||quarter.monthsReported!==9)
      throw Error('El Plan de Acción 2026 no corresponde al corte del tercer trimestre.');
    const metas=quarter.period?.metas;
    if(!Array.isArray(metas)||metas.length!==109||new Set(metas.map(m=>m.id)).size!==109||metas.reduce((n,m)=>n+m.activities.length,0)!==379)
      throw Error('El corte 2026 no contiene las 109 metas y 379 actividades esperadas.');
    const combined=structuredClone(matrix),lookup=new Map(metas.map(m=>[m.id,m]));
    const normalize=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/general y de /g,'de ').replace(/\s+/g,' ').trim();
    for(const goal of combined.g){
      const meta=lookup.get(goal[0]);if(!meta)throw Error('Falta meta 2026: '+goal[0]);
      const owner=combined.o.findIndex(name=>normalize(name)===normalize(meta.agency));
      if(owner<0)throw Error('Dependencia 2026 sin correspondencia: '+meta.agency);
      goal[7][2]=meta.pct;goal[9][2]=meta.budget[0];goal[10][2]=meta.budget[4];
      const detail=combined.details[String(meta.id)];
      detail.financial[2]=meta.budget.slice(0,5);
      detail.action2026={...structuredClone(meta),ownerIndex:owner,info:structuredClone(quarter.info.metas[String(meta.id)])};
    }
    combined.execution2026={year:2026,quarter:3,cutoff:quarter.cutoff,monthsReported:9,source:quarter.sourceFile,
      sheet:quarter.sourceSheet,sha256:quarter.sourceFileSha256,metas:109,activities:379,quality:structuredClone(quarter.quality)};
    return combined;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={integrate};
  else scope.TI32Execution2026={integrate};
})(globalThis);
