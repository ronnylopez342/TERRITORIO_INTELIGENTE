# Tema oscuro de Así cumplimos — 11 de diciembre de 2026

La sección 3.2 usa azul petróleo (#062B3A), superficies azul oscuro, bordes teal, texto claro y selección amarilla. Conserva los seis acentos de los indicadores. El encabezado, controles, tablas, gráficas, fichas, desplegables y consultas de fuentes comparten el tema.

## Alcance y preservación

- Estilos limitados a `#desarrollo-cumplimos` y al visor compartido cuando se abre desde esta sección. Al abrir ese visor desde Plan de Acción, conserva su apariencia anterior.
- Las nueve pestañas mantienen su distribución y comportamiento. Las ocho fichas de dependencias y sus contenidos permanecen disponibles.
- No se modificaron datos, cálculos, dimensiones de series, fuentes originales ni archivos de integración. Se conserva el tercer trimestre de 2026, las 109 metas y las 379 actividades, junto con los datos históricos.
- Fotografías y documentos conservan sus colores originales; se adapta el contenedor.

## Comprobación reproducible

`scripts/smoke_asi32_dark.cjs` compara el contenido de las nueve pestañas y ocho fichas con las huellas del inventario anterior al cambio, registrado en `ASI32_INVENTARIO_OSCURO_20261211.json` sobre el commit `7e88a59469e47cd033de84a4898a60d3d75fafb5`. La comparación incluye textos, encabezados, tablas, controles, enlaces, desplegables y atributos de las series.

La prueba recorre las 16 consultas de fuente y las 24 hojas originales del visor Excel. Detecta superficies claras involuntarias y contraste insuficiente en texto visible, y revisa adaptación a móvil/tableta, selección, interacción, foco de teclado, ausencia de coincidencias y error de consulta. Excluye medios originales y rellenos de series del detector de superficies claras; la inspección visual complementa el análisis automático.

Se mantienen las pruebas funcionales de Así cumplimos, la preservación de las 17 vistas y navegación entre 320 y 1920 px, la conciliación de 2026 y la integridad de fuentes originales. Las capturas del tema oscuro se publican como evidencia del flujo de validación de GitHub Actions.
