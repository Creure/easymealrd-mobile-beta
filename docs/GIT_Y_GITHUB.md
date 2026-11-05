# Git y GitHub desde la terminal

## Inicio de sesión

GitHub CLI (`gh`) gestiona autenticación y creación privada. Comprueba si ya existe sesión:

```powershell
gh auth status
```

Si todavía no has iniciado sesión, ejecuta:

```powershell
gh auth login --hostname github.com --git-protocol https --web
```

Sigue el código de un solo uso que muestra la terminal y completa la autorización en el navegador. No pegues tokens, contraseñas ni códigos en el repositorio. La sesión se guarda mediante el gestor de credenciales de GitHub CLI/Git Credential Manager, fuera de los archivos del proyecto.

> En este entorno de desarrollo la CLI ya estaba autenticada como `Creure` al crear el repositorio. La clave de acceso no se incluye en este documento ni en el historial de Git.

## Crear un repositorio privado y subir el proyecto

Ejecuta estos comandos en la carpeta raíz del proyecto. Cambia `easymealrd-mobile-beta` si necesitas otro nombre disponible:

```powershell
git init -b main
git add .
git status --short
git commit -m "Initial Easy Meal mobile beta"
gh repo create easymealrd-mobile-beta --private --source=. --remote=origin --push
```

`gh repo create` crea el repo con visibilidad privada, lo conecta como remoto `origin` y sube `main`. Para este proyecto, el repositorio creado queda en:

```text
https://github.com/Creure/easymealrd-mobile-beta
```

## Subir cambios posteriores

```powershell
git status
git add .
git commit -m "Describe el cambio"
git push
```

Revisa la salida de `git status` antes de confirmar un commit. `.gitignore` excluye `node_modules`, compilaciones, archivos locales y firmas. No uses `git add -f` para forzar credenciales o artefactos locales.

## Verificar remoto y privacidad

```powershell
git remote -v
gh repo view Creure/easymealrd-mobile-beta --json name,visibility,url
```

La propiedad `visibility` debe mostrar `PRIVATE`. Invita colaboradores desde las opciones **Settings → Collaborators** del repositorio solo cuando el propietario lo decida.

## Recuperación común

- Si `gh auth status` falla, vuelve a ejecutar el inicio de sesión anterior.
- Si la carpeta no tiene Git inicializado, ejecuta `git init -b main` antes de `git add`.
- Si Git pide identidad de autor, configura el nombre y correo que quieras mostrar en los commits:

  ```powershell
  git config --global user.name "Tu nombre"
  git config --global user.email "tu-correo-de-commits@example.com"
  ```

- Si ya existe un repo remoto con ese nombre, `gh repo create` no lo sobrescribe; elige otro nombre o consulta el repo existente.
