# Mis finanzas: app para iPhone con GitHub

La app vive en GitHub Pages, se instala en el iPhone desde Safari y guarda tus movimientos en un repositorio **privado** de GitHub. Así se sincroniza entre dispositivos y funciona sin internet. Usarás dos repositorios:

| Repositorio | Visibilidad | Contiene |
|---|---|---|
| `mis-finanzas` | Público (GitHub Pages gratis lo exige) | Solo el código de la app, sin datos |
| `mis-finanzas-datos` | **Privado** | El archivo `finanzas.json` con tus movimientos |

## 1. Crea tu cuenta de GitHub
Entra a https://github.com/signup y crea la cuenta. Anota tu usuario, por ejemplo `grupomilsabores`.

## 2. Repositorio de la app (público)
1. En GitHub: **+** → **New repository**, con el nombre `mis-finanzas`, marcado como **Public**, y crea el repositorio.
2. Toca **uploading an existing file** y sube estos archivos: `index.html`, `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`. Después toca **Commit changes**.
3. Ve a **Settings** → **Pages** → en *Branch* elige `main` y `/ (root)` → **Save**.
4. En 1 o 2 minutos la app queda en `https://TU-USUARIO.github.io/mis-finanzas/`.

## 3. Repositorio de datos (privado)
**+** → **New repository**, con el nombre `mis-finanzas-datos`, marcado como **Private** y con la casilla *Add a README file* activada. Después crea el repositorio.

## 4. Token de acceso (solo para el repo de datos)
1. Entra a https://github.com/settings/personal-access-tokens/new (Fine-grained token).
2. **Token name:** `Mis finanzas iPhone`. **Expiration:** 1 año o el plazo que prefieras.
3. **Repository access:** *Only select repositories* → `mis-finanzas-datos`.
4. **Permissions** → *Repository permissions* → **Contents: Read and write**.
5. **Generate token** y copia el código (empieza con `github_pat_`). No lo compartas con nadie.

## 5. Instala la app en el iPhone
1. Abre `https://TU-USUARIO.github.io/mis-finanzas/` en **Safari**.
2. Toca **Compartir** → **Agregar a inicio**. Aparece el ícono azul con el signo $.
3. Abre la app, baja hasta **Conexión con GitHub** y completa:
   - Usuario: tu usuario de GitHub
   - Repositorio de datos: `mis-finanzas-datos`
   - Token: el que copiaste
4. Toca **Guardar y conectar**. Desde ese momento, cada movimiento se sube a GitHub.

## Cómo funciona
- Sin internet, los cambios se guardan en el teléfono y se suben cuando vuelve la conexión.
- Puedes repetir el paso 5 en otro iPhone o en un computador y verás los mismos datos.
- Para cambiar la app, edita `index.html` en el repo `mis-finanzas`. El iPhone toma la versión nueva al abrirla.
- Cada cambio queda en el historial de commits de `mis-finanzas-datos`, así que puedes recuperar datos borrados por error.
- Cuando el token venza, crea uno nuevo (paso 4) y pégalo en la app.
