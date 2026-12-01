# GM (myChevrolet / OnStar)

Chevrolet Bolt, Equinox EV y otros vehículos GM: batería, autonomía, carga, puertas y arranque remoto, a través de la nube de GM.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **GM (myChevrolet / OnStar)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y complete:

- **Token de acceso**: el token (bearer) de su cuenta GM (myChevrolet / OnStar). La integración no inicia sesión en GM por usted y el token caduca: pegue uno nuevo cuando el estado indique que se rechaza la conexión.
- **PIN de OnStar**: necesario para cerrar, abrir y arrancar a distancia. Déjelo vacío para solo lectura.
- **Intervalo de actualización**: frecuencia de lectura de cada vehículo (mínimo 60 s, 300 s por defecto).

Haga clic en **Probar la conexión**: se listan los vehículos de su cuenta. Después use la pestaña **Descubrimiento** para añadirlos. La integración solo usa la nube y funciona donde GM OnStar esté disponible.

## Uso

Cada vehículo es un dispositivo: nivel de batería, autonomía eléctrica, carga, enchufado, cuentakilómetros, las cuatro presiones de neumáticos, y dos interruptores: **Puertas cerradas** y **Arranque remoto (clima)**.

## Escenas y paneles

- **Disparadores**: _Carga iniciada o detenida_ (filtro por vehículo y cambio) y _Batería baja_ (se dispara una vez cuando la batería baja al 20 % o menos).
- **Acciones**: actualizar un vehículo, cerrar las puertas, abrir las puertas, arranque remoto, cancelar el arranque remoto, parpadear las luces. Cada una devuelve `success`; _actualizar_ devuelve también `battery_level`.
- **Widget** _Estado del vehículo_: batería, autonomía y cuentakilómetros, estado de carga, de enchufe y de cierre, con los botones Actualizar / Cerrar / Abrir. Elija el vehículo en los ajustes del widget (el primero por defecto).

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-gm-mychevrolet-onstar/issues).
