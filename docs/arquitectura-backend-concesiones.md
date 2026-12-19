# Arquitectura técnica — KeepCash / Concesiones

**Estado:** propuesta base para el MVP  
**Backend elegido:** Node.js  
**Hosting:** Hostinger, plan aún no identificado  
**Prioridad:** flujo de concesiones RK → revisión KeepCash

## 1. Decisión de arquitectura

Se propone una arquitectura **desacoplada y portable**. El frontend React se compila como archivos estáticos y puede publicarse en cualquier hosting que sirva HTML/CSS/JS. La API se mantiene como un monolito modular Node.js + TypeScript, desplegable en el mismo proveedor si el plan lo permite o en un servicio externo compatible. Así, el hosting no obliga a cambiar el código de la interfaz.

- **Frontend:** React + TypeScript + Vite (la aplicación actual).
- **API:** Node.js + TypeScript + Express.
- **Persistencia de producción:** base de datos relacional detrás de la API. MySQL o PostgreSQL según el proveedor de base de datos elegido; el frontend no depende de ninguno de los dos.
- **Acceso a datos:** capa de repositorios/servicios para que el motor de base de datos no quede acoplado a las pantallas.
- **Archivos:** almacenamiento de archivos separado de los registros de negocio; no guardar credenciales ni archivos privados en el repositorio.
- **Contrato:** JSON sobre HTTPS, prefijo `/api/v1`.

No se debe iniciar la implementación de producción con localStorage como fuente oficial. Se puede conservar temporalmente para prototipos, pero los envíos y revisiones definitivos deben persistir en el servidor.

## 2. Compatibilidad con Hostinger

Como todavía no se conoce el producto contratado, **no se presupone que el plan permita ejecutar Node.js ni alojar una base de datos**. El frontend estático será portable; la API y la base de datos podrán vivir en otro servicio sin cambiar las pantallas.

| Escenario al confirmar el plan | Despliegue recomendado |
|---|---|
| Hostinger con soporte para aplicaciones Node.js | Frontend estático y API Node en el mismo alojamiento, si el plan permite ambos. |
| Cloud/VPS con acceso suficiente | Frontend estático + API Node como proceso administrado + base de datos. |
| Hosting compartido sin runtime Node.js | Publicar el frontend en Hostinger y alojar la API Node en un servicio compatible; conectar por HTTPS. |
| Plan aún desconocido o básico | Publicar el frontend estático en Hostinger; alojar API Node y base de datos en un proveedor compatible cuando se habilite el backend. |

**Verificaciones antes de publicar:** disponibilidad de Node.js y versión, forma de mantener el proceso activo, configuración de variables de entorno, dominios/subdominios y SSL, acceso a base de datos, backups y límites de recursos. No se debe cambiar el backend a PHP solo por desconocer el plan.

## 3. Módulos del backend

1. **Autenticación y usuarios:** inicio/cierre de sesión, sesiones o tokens seguros, recuperación de acceso y estado de cuenta.
2. **Roles y permisos:** RK/proveedor, revisor KeepCash y administrador.
3. **Catálogos:** estadios, eventos, zonas y concesiones.
4. **Asignaciones:** relación entre proveedor/RK, evento y concesiones habilitadas.
5. **Productos:** datos capturados por concesión, validaciones y estado.
6. **Borradores:** guardado y recuperación de capturas aún no enviadas.
7. **Envíos:** versión enviada, autor, fecha y estado.
8. **Revisiones:** aprobación o devolución con observaciones y trazabilidad.
9. **Exportación:** CSV generado desde los datos persistidos y autorizados.

## 4. Modelo de datos inicial

| Entidad | Responsabilidad / campos clave |
|---|---|
| Usuario | id, nombre, correo, hash de contraseña, activo |
| Rol / UsuarioRol | permisos y roles asignados |
| Proveedor | id, nombre, datos de contacto |
| Estadio | id, nombre, activo |
| Evento | id, estadio_id, nombre, fecha, estado |
| Concesion | id, evento_id, proveedor_id, zona, nombre, estado |
| Asignacion | usuario/proveedor, evento y alcance autorizado |
| Producto | id, concesion_id, nombre, descripción, precio, precio_original, factor, categoría, tipo_producto, código_ean |
| Borrador | id, usuario_id, concesion_id, contenido, updated_at |
| Envio | id, concesion_id, proveedor_id, versión, estado, submitted_at |
| EnvioProducto | snapshot de los productos incluidos en cada envío |
| Revision | id, envio_id, revisor_id, decisión, observación, created_at |

**Regla importante:** cada envío debe conservar una fotografía inmutable de los productos enviados. Si se devuelve para corrección, el historial anterior no se sobrescribe. El comportamiento de edición posterior al envío queda pendiente de definir con el negocio.

Los campos actuales de captura que se deben conservar incluyen nombre, descripción, precio, precio original, factor, categoría, tipo de producto y código EAN. El formulario de concesión no debe reincorporar Tipo de PDV, que ya se retiró.

## 5. Flujo funcional prioritario

1. KeepCash configura estadio, evento, proveedor y concesiones.
2. RK inicia sesión y consulta únicamente sus asignaciones.
3. RK abre una concesión y captura productos.
4. RK guarda un borrador o envía la captura.
5. La API valida permisos, campos y consistencia; registra el envío y su versión.
6. KeepCash revisa el envío y lo aprueba o lo devuelve con observaciones.
7. RK consulta el estado y las observaciones.
8. KeepCash exporta los datos del envío autorizado a CSV.

Estados propuestos para el envío: `borrador`, `en_revision`, `requiere_correccion`, `aprobado`. La transición y permisos de cada estado se validarán en backend, no solo ocultando botones en React.

## 6. API inicial propuesta

Todas las rutas bajo `/api/v1`.

| Método y ruta | Uso |
|---|---|
| POST `/auth/login` | Autenticación |
| POST `/auth/logout` | Cierre de sesión |
| GET `/me` | Usuario y permisos actuales |
| GET `/rk/assignments` | Asignaciones visibles para RK |
| GET `/concessions/:id` | Detalle de concesión autorizada |
| GET / POST `/concessions/:id/drafts` | Consultar/guardar borrador |
| POST `/concessions/:id/submissions` | Crear envío y snapshot |
| GET `/rk/submissions` | Historial de envíos del RK |
| GET `/review/submissions` | Cola de revisión KeepCash |
| GET `/review/submissions/:id` | Detalle del envío |
| POST `/review/submissions/:id/decision` | Aprobar o devolver con observación |
| GET `/submissions/:id/export.csv` | Exportar CSV con permiso |

Las rutas administrativas para crear eventos, concesiones y asignaciones se incorporarán al módulo de catálogos. La API debe validar que el usuario solo consulte o modifique recursos de su ámbito.

## 7. Seguridad y operación

- Contraseñas con hash robusto; nunca texto plano.
- HTTPS obligatorio en producción.
- Secretos en variables de entorno, nunca en GitHub.
- Validación de entrada en servidor y consultas parametrizadas/ORM.
- Control de acceso por rol y por asignación concreta.
- Registro de quién envió, revisó y cambió cada estado.
- Copias de seguridad de la base de datos y prueba de restauración.
- CORS limitado a los dominios del frontend.
- Errores sin filtrar secretos ni trazas internas al usuario.

## 8. Estructura de carpetas propuesta

```text
KP_DASH/
  src/                         # Frontend React existente
  server/
    src/
      config/
      middleware/
      modules/
        auth/
        users/
        catalog/
        assignments/
        concessions/
        products/
        drafts/
        submissions/
        reviews/
        exports/
      app.ts
      server.ts
    tests/
    package.json
    tsconfig.json
  docs/
    arquitectura-backend-concesiones.md
```

El backend tendrá su propio `package.json` para no alterar de golpe la configuración actual de Vite.

## 9. Siguiente entregable y orden de trabajo

**Entregable actual:** esta arquitectura técnica base, guardada en el repositorio.

**Siguiente paso de implementación:** contrato de datos y reglas de negocio del flujo de concesiones (validaciones de producto, permisos, estados, devoluciones y versiones). Después se construirá el esqueleto de API y pruebas; solo entonces se conectará el formulario React, reemplazando localStorage gradualmente.

## 10. Decisiones aún abiertas

- Producto exacto de Hostinger y si permite ejecutar Node.js.
- Motor de base de datos: PostgreSQL o MySQL, según compatibilidad y disponibilidad.
- Regla de edición después de enviar: permitir correcciones, bloquear hasta devolución o crear un nuevo envío.
- Política de sesión: duración, expiración y recuperación de contraseña.
- Quién puede crear/editar catálogos y asignaciones.

Estas decisiones no bloquean el diseño modular ni el desarrollo local del contrato de API.


## 11. Entrega de demostración (prioridad inmediata)

La versión frontend actual permite demostrar el flujo RK → KeepCash usando el mismo navegador y el mismo origen:

- KeepCash registra catálogos y asignaciones.
- RK consulta eventos asignados, captura concesiones/productos y guarda borradores.
- RK envía la captura a revisión.
- KeepCash revisa, aprueba o devuelve con observación.
- RK consulta el estado y la observación.
- KeepCash exporta el envío a CSV.

Los catálogos administrativos se guardan en localStorage y se recuperan al recargar la página. Los envíos y revisiones también se guardan en localStorage. Se utiliza un evento de ventana para refrescar la cola de revisión cuando ambas vistas están abiertas en la misma pestaña.

**Límite explícito de esta entrega:** localStorage solo comparte datos dentro del mismo navegador, perfil y origen. No permite que RK y KeepCash trabajen desde computadoras distintas ni proporciona autenticación real, seguridad multiusuario, respaldo central o auditoría de servidor. Por tanto, esta entrega es una demostración funcional local, no un sistema productivo multiusuario.

## 12. Matriz de portabilidad

| Capacidad del hosting | Resultado |
|---|---|
| Solo hosting estático | El frontend se publica; la API debe desplegarse aparte para persistencia compartida. |
| Hosting con Node.js | Frontend y API pueden convivir si el plan cumple los requisitos de procesos y recursos. |
| VPS | Frontend, API y base de datos pueden desplegarse en el mismo servidor, con configuración y mantenimiento del servidor. |
| Proveedor futuro distinto de Hostinger | No requiere reescribir React; solo configurar URL de API y despliegue. |

Variable prevista para la conexión futura: `VITE_API_BASE_URL`. No se debe incluir una URL de producción ficticia ni secretos en el frontend.
