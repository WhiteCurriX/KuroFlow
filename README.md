# KuroFlow

Automatización de facturas PDF con IA para pymes, gestorías y autónomos.
Gmail → Gemini Flash → Google Drive + Google Sheets, con 0 € de infraestructura.

```
KuroFlow/
├── index.html        ← Landing (Cloudflare Pages)
├── styles.css
├── script.js
├── _headers          ← Cabeceras de seguridad para Cloudflare Pages
├── .gitignore        ← Excluye /motor del repo público
└── motor/            ← EL PRODUCTO (no se sube al repo público)
    ├── Code.gs
    └── appsscript.json
```

> **Ojo:** `motor/` está en `.gitignore` a propósito. Es lo que vendes; si lo subes a un repo
> público, cualquiera puede copiarlo. Guárdalo en un repo privado aparte (`WhiteCurriX/KuroFlow-Motor`).

---

## 1. Instalar el motor en la cuenta de un cliente (5 minutos)

**Paso 1 · Crear la API key de Gemini**
Entra con la cuenta de Google del cliente en <https://aistudio.google.com/apikey> → *Create API key*.

**Paso 2 · Pegar el código**
Abre <https://script.google.com> → *Nuevo proyecto* → renómbralo «KuroFlow».
Pega `Code.gs`. En ⚙️ *Configuración del proyecto* marca «Mostrar el archivo de manifiesto
appsscript.json» y pega también `appsscript.json` (zona horaria Europe/Madrid).

**Paso 3 · Guardar la clave y autorizar**
⚙️ *Configuración del proyecto* → *Propiedades del script* → añade
`GEMINI_API_KEY` = la clave del paso 1.
Selecciona la función `kuroflowTestConnection` → *Ejecutar* → acepta los permisos.
Debe salir «✅ Conexión correcta».

**Paso 4 · Instalar y crear el filtro de Gmail**
Ejecuta `kuroflowSetup`. Crea las etiquetas, la hoja «KuroFlow · Registro de facturas»,
la carpeta `KuroFlow/` en Drive y el activador cada 15 minutos (los enlaces salen en el registro).
Después, en Gmail, crea un filtro: *De:* `facturas@proveedor.com` (o *Tiene adjunto* + palabra «factura»)
→ *Aplicar etiqueta:* `Procesar-Factura`.

Funciones útiles: `processInvoices` (procesar ya, sin esperar), `kuroflowUninstallTrigger` (pausar).

### Qué hace en cada pasada
- Procesa hasta 15 hilos con la etiqueta `Procesar-Factura` y PDF adjunto.
- Gemini devuelve JSON con esquema estricto (`responseSchema`), temperatura 0.
- Guarda `KuroFlow/Facturas_2026/T4/2026-11-14_Iberdrola_145.20.pdf`.
- Añade la fila en Sheets y comprueba que base + IVA = total (si no, marca «⚠️ Revisar»;
  típico en facturas con retención de IRPF).
- Detecta duplicados por NIF + nº de factura.
- Cambia la etiqueta a `Factura-Procesada`, o a `Factura-Error` y anota el fallo en la pestaña «Errores».

### Antes de venderlo: privacidad (importante)
- En la **capa gratuita** de la API de Gemini, Google puede usar lo que envías para mejorar sus productos.
  Con facturas de clientes (datos personales, RGPD) activa la **facturación** en el proyecto de la API
  del cliente: con volúmenes de pyme cuesta céntimos al mes y los datos dejan de usarse para entrenar.
  Revisa los términos vigentes en <https://ai.google.dev/gemini-api/terms>.
- Si el modelo `gemini-3.8-flash` cambia de nombre, actualiza `CONFIG.GEMINI_MODEL`.
- Límites de Apps Script en cuentas gratuitas: 6 min por ejecución y 90 min/día de activadores.
  Con 15 hilos por pasada sobra para cientos de facturas al mes.

---

## 2. Conectar el formulario (Web3Forms, gratis)

1. Ve a <https://web3forms.com>, pon tu email y recibirás una *Access Key*.
2. Ya configurado: la clave está en `index.html` (es pública, se puede ver sin problema).
3. Las solicitudes te llegarán al correo. Hasta que pongas la clave, el formulario avisa de que está en modo demo.

---

## 3. Subir a GitHub y desplegar en Cloudflare Pages

### Subir el repositorio
```bash
cd KuroFlow
git init
git add .
git commit -m "KuroFlow: landing inicial"
git branch -M main

# Opción A · con GitHub CLI (crea el repo y sube)
gh repo create WhiteCurriX/KuroFlow --public --source=. --remote=origin --push

# Opción B · si ya creaste el repo vacío en github.com
git remote add origin https://github.com/WhiteCurriX/KuroFlow.git
git push -u origin main
```

### Motor en repo privado (recomendado)
```bash
cd motor
git init && git add . && git commit -m "KuroFlow motor v1"
gh repo create WhiteCurriX/KuroFlow-Motor --private --source=. --push
```

### Cloudflare Pages (despliegue automático en cada push)
1. <https://dash.cloudflare.com> → *Workers & Pages* → *Create* → pestaña *Pages* → *Connect to Git*.
2. Elige `WhiteCurriX/KuroFlow`.
3. *Framework preset:* **None** · *Build command:* vacío · *Build output directory:* `/`
4. *Save and Deploy*. Tu web queda en **`https://kuroflow.pages.dev`**
   (si el nombre está cogido, Cloudflare añade un sufijo; lo ves en el panel).

A partir de ahí, cada `git push` redespliega solo.

### Alternativa por terminal (Wrangler, sin conectar Git)
```bash
npx wrangler login
npx wrangler pages project create kuroflow --production-branch main
npx wrangler pages deploy . --project-name kuroflow
```
> Cuidado: `wrangler pages deploy .` sube **todo** lo que hay en la carpeta (ignora `.gitignore`).
> Saca `motor/` fuera de `KuroFlow/` antes de usar esta opción, o el motor quedaría público en la web.

---

## 4. Mensaje en frío

**Email a gestorías** — Asunto: *¿Cuántas horas metéis facturas a mano cada trimestre?*

> Hola [Nombre]:
>
> Soy Curro, de KuroFlow. Monto un sistema que lee las facturas PDF que llegan al Gmail,
> saca fecha, NIF, base, IVA y total con IA, las archiva por trimestre en Drive y rellena
> el libro de facturas en Google Sheets. Todo dentro de vuestra propia cuenta de Google:
> sin suscripciones a software de terceros, se paga la instalación una vez.
>
> En una gestoría con 300 facturas al mes suele liberar más de 300 horas al año.
> Aquí tenéis la demo en vivo (30 segundos): https://kuroflow.pages.dev/#demo
>
> ¿Os encaja una llamada de 15 minutos esta semana? Si me pasáis una factura de ejemplo
> anonimizada, os la proceso delante.
>
> Un saludo,
> Curro · KuroFlow

**WhatsApp / LinkedIn a negocios locales (corto)**

> Hola [Nombre], soy Curro. Instalo en el Gmail de pequeños negocios un sistema que
> archiva y registra solas las facturas que os llegan en PDF, para que el trimestre no sea
> un drama. Sin cuotas mensuales. Demo de 30 s: https://kuroflow.pages.dev/#demo
> ¿Te enseño cómo quedaría con una de tus facturas?
