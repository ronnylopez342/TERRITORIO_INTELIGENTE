# Administración de fotografías del sitio

El editor es privado y publica reemplazos para todos los visitantes. La vista previa se conserva solo en la pestaña del administrador hasta que se pulsa **Publicar**. Después de publicar, la sesión de edición se cierra y los controles desaparecen.

## Activación requerida

1. En el proyecto Supabase asociado al sitio, ejecuta [`site-image-publishing.sql`](../supabase/site-image-publishing.sql) una sola vez desde el SQL Editor.
2. En **Authentication → Users**, crea el usuario administrador con correo y contraseña. Confirma la cuenta.
3. En los ajustes de entorno de Vercel, configura:
   - `SUPABASE_ANON_KEY`: clave pública anon del proyecto.
   - `SUPABASE_SERVICE_ROLE_KEY`: clave service-role; mantenerla solo como variable privada de servidor, nunca en el navegador ni en el repositorio.
   - `TI_IMAGE_ADMIN_EMAILS`: correos autorizados, separados por comas.
   - `TI_SUPABASE_URL`: opcional; por defecto usa el proyecto Supabase ya conectado al sitio.
4. Vuelve a desplegar la aplicación desde Vercel para que tome las variables.

## Cambiar y publicar una foto

1. Abre la sección que contiene la fotografía y agrega `?editorFotos=1` antes del `#` de la URL. Por ejemplo: `https://territorio-inteligente.vercel.app/?editorFotos=1#data?seccion=data-subachoque`.
2. Inicia sesión con la cuenta autorizada.
3. En la foto que quieras cambiar, selecciona **Cambiar imagen** y elige un JPG, PNG o WebP de hasta 3 MB. La vista previa solo aparece en tu sesión.
4. Revisa la foto y pulsa **Publicar**. Se guarda una nueva versión en Supabase; las versiones anteriores no se eliminan. La sesión de edición se cierra después de publicar.

Los controles solo aparecen durante una sesión autenticada iniciada con `?editorFotos=1`. Se omiten logotipos, íconos, mapas y gráficas; el editor actúa sobre fotografías rasterizadas del sitio.

Para editar otra foto después de publicar, vuelve a agregar `?editorFotos=1` a la URL y autentícate de nuevo.
