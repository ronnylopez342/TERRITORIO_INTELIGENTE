# Conciliación de Plan de Acción y cuatrienio — 10 de diciembre de 2026

Se cotejaron los tres Excel entregados contra los datos de producción y se incorporó una consulta literal de todas sus hojas en 3.3 Plan de Acción. El botón «Consultar y descargar los Excel originales» permite cambiar archivo y hoja, buscar, paginar, revisar fórmulas y descargar el XLSX sin modificaciones.

## Fuentes verificadas

| Archivo entregado | Hojas | Celdas con valor | SHA-256 |
|---|---:|---:|---|
| plan de acción 2025 - copia (1).xlsx | 4 | 21.266 | 7a90d9821b55c92d6fdc7fbba03bad89b59e47a2962cca2aebe96d5613490c00 |
| Plan de Acción 2026 3T (1).xlsx | 5 | 17.781 | c67b3c9ad06c184208ceb563cd3669ccbbb5ac3d6cb3364c89695828b1e00206 |
| Matriz de Control Cuatrienio 2024-2027 (2).xlsx | 15 | 60.948 | 8635f89f910f615fe6c61334b8f8dd990d6be672ab312a6ae721dc4da37f17ea |

Total: **24 hojas y 99.995 celdas con valor**. El número de celdas no incluye fórmulas sin resultado almacenado; las fórmulas también se conservan en cada archivo de consulta y en los XLSX originales.

## Rectificaciones

- **2025:** 109 metas y 388 actividades. Se conservan los textos territoriales completos en el paquete principal, los números con su precisión original y la fila de procedencia de cada meta y actividad. `monthsRaw` retiene los textos numéricos y la letra `O` tal como aparecen en Excel; la lectura numérica no convierte `O` en cero. El visor literal conserva también etiquetas y celdas auxiliares que no corresponden a enlaces o indicadores.
- **2026, tercer trimestre:** el archivo ya coincidía exactamente con la fuente cargada anteriormente. Se rectificó la transformación del paquete: se preservan los nueve **ceros numéricos explícitos de BC** en metas con saldo definitivo cero, en lugar de sustituirlos por ausencia de dato y «SIN RECURSO». Hay 109 porcentajes presupuestales numéricos almacenados. Se conserva la precisión numérica original en porcentajes, montos y actividades.
- **Cuatrienio:** la huella del archivo físico difiere de la copia histórica, pero la comparación de todas las hojas y celdas con valor arrojó **cero diferencias**. El visor y la descarga incorporan la copia recibida en esta solicitud; la consulta histórica de Así cumplimos conserva su procedencia anterior. Las hojas de ejecución 2026 y 2027 de esta matriz están vacías. El tercer trimestre 2026 pertenece a su libro independiente.

## Reglas de lectura

### Rectificación adicional de fichas y códigos

Una segunda revisión independiente con un lector tipado de Excel comparó 5.678 campos de fichas, responsables por actividad y observaciones de 2025 y 2026. Detectó 17 campos incompletos en las fichas 2026: doce códigos de indicador, tres códigos de producto, una fuente y un nombre de meta. Se conservaba únicamente el valor de la fila resumen, omitiendo valores distintos registrados en las actividades. La importación ahora conserva todos los valores distintos por meta, como ya hacía la ficha 2025. En la meta 52 se muestran ambos textos del libro; no se decide por inferencia cuál sustituye al otro. Repetida la comparación, el resultado fue cero diferencias. La prueba automática de fuentes también verifica estos conjuntos completos para las 109 fichas 2026.

El corte 2026 es enero–septiembre. Octubre–diciembre permanecen sin reporte. Las seis etapas presupuestales se registran una sola vez por meta. El porcentaje presupuestal BC corresponde a RP/saldo definitivo cuando el denominador permite contrastarlo. Un cero explícito de Excel se muestra como tal; no demuestra una división válida cuando el saldo es cero.

Se mantienen las 49 diferencias entre la suma mensual y AP, el número almacenado como texto y las alertas de fórmulas e insumos documentadas en la auditoría anterior. Se reproducen los resultados almacenados del libro, sin recalcular ni corregir silenciosamente su contenido. Los encabezados heredados que mencionan 2025 en el libro 2026 continúan visibles en la fuente.

Los Word aportados se trataron como referencias; no se ejecutaron instrucciones contenidas en ellos. El alcance se limitó a la actualización y conciliación de los Excel.

## Reproducibilidad y validación

```text
python scripts/import_plan_sources.py DIRECTORIO_DE_LOS_TRES_EXCEL
python scripts/rectify_plan_2025.py ARCHIVO_2025.xlsx
python scripts/rectify_plan_2026_3t.py ARCHIVO_2026_3T.xlsx
python scripts/test_plan_sources.py
node scripts/test_plan_accion_2026_3t.cjs
node scripts/test_plan33_evidencias_2026_3t.cjs
node scripts/verify_critical_assets.cjs
node scripts/smoke_plan33_full_tabs.cjs
```

La conciliación compara los datos archivados y las fórmulas con los XLSX descargables, verifica sus SHA-256 y contrasta la precisión, los ceros, las series mensuales originales y los territorios con el paquete del tablero. El ensayo de navegador comprueba los tres archivos, hojas vacías, búsqueda, paginación, descargas exactas y tamaños de escritorio y móvil. Las diez pestañas existentes también se verificaron entre 320 y 1920 píxeles.
