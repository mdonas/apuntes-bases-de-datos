# Tema 7. Bases de datos distribuidas

> **Tema 7 del curso virtual · Capítulo 19 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** los datos están en varios sitios conectados por red, y hay que lograr que se comporten como una sola base aunque fallen máquinas o enlaces.

✏️ **Repaso previo útil:** [transacciones](tema-3-cap-14-transacciones.md), [concurrencia](tema-4-cap-15-control-concurrencia.md) y [arquitecturas](tema-6-cap-17-arquitecturas-sistemas.md).

> ✏️ Ejemplo para todo el tema: la clínica tiene sedes en **Toledo** (S1) y **Bilbao** (S2).

## 📘 19.1 Homogéneas y heterogéneas (p. 408)

| | Homogénea | Heterogénea |
|---|---|---|
| Software | El mismo en todos los sitios | Puede ser distinto |
| Esquema | Común | Puede ser distinto |
| Cooperación | Total; ceden parte de su autonomía | Limitada |

Casi todo el capítulo trata de las homogéneas; las heterogéneas están en 19.8.

## 📘 19.2 Almacenamiento distribuido (p. 408)

Dos técnicas, que se pueden combinar: **replicar** (varias copias) y **fragmentar** (varios trozos).

### Réplica

- **A favor:** disponibilidad, si cae una copia queda otra; y lecturas en paralelo y más cercanas.
- **En contra:** cada cambio debe llegar a **todas** las copias.

Conviene si se lee mucho y se escribe poco. Para simplificar, se puede designar una **copia principal**.

### Fragmentación

| | **Horizontal** | **Vertical** |
|---|---|---|
| Reparte | Filas | Columnas |
| Se obtiene con | σ | Π |
| Se reconstruye con | Unión (∪) | Reunión natural (⋈) |
| Condición | Cada tupla en algún fragmento | Todos incluyen la clave, o un **identificador de tupla** |

- ✏️ Horizontal: dueno₁ = σ<sub>ciudad='Toledo'</sub>(dueno), y así con cada ciudad. Cada sede guarda lo que más usa.
- ✏️ Vertical: (id_vet, nombre, area) para todos, e (id_vet, sueldo) solo en administración. Útil por privacidad.

En general, un fragmento horizontal es r<sub>i</sub> = σ<sub>Pi</sub>(r) y uno vertical, r<sub>i</sub> = Π<sub>Ri</sub>(r). Los horizontales pueden solaparse. Ambos tipos se combinan: un fragmento se puede volver a fragmentar y también replicar.

### Transparencia

El usuario no debería tener que saber:

- cómo se ha **fragmentado**,
- si hay **réplicas**,
- **dónde** están los datos.

Los nombres deben ser únicos. Un **servidor de nombres** central sería un cuello de botella y un punto débil; se prefiere anteponer el sitio al nombre (`toledo.mascota`) y ocultarlo con **alias**.

## 📘 19.3 Transacciones distribuidas (p. 410)

- **Local:** solo accede a su sitio. **Global:** a otros o a varios.

Cada sitio tiene:

- un **gestor de transacciones**, que se ocupa de las subtransacciones que se ejecutan allí;
- un **coordinador**, que inicia las transacciones nacidas en ese sitio, las reparte y dirige su final.

**Fallos nuevos** respecto a un sistema centralizado: caída de un sitio, pérdida de mensajes, caída de un enlace y **división de la red** (los sitios quedan en grupos incomunicados).

## 📘 19.4 Protocolos de compromiso (p. 411)

O comprometen **todos** los sitios o ninguno.

### Compromiso de dos fases (C2F)

```
Coordinador                          Participantes
 anota <preparar T>
 ── preparar T ──────────────────>   ¿puedo?
                                     sí: anota <T preparada> y responde preparada
 <────────────── preparada/abortar   no: anota <no T> y responde abortar
 todos preparados: anota <T comprometida>
 alguno no, o no contesta: anota <T abortada>
 ── comprometer T / abortar T ──>    anota y ejecuta
```

- **Fase 1, votar. Fase 2, decidir.**
- Un participante puede abortar por su cuenta **antes** de responder «preparada». Después queda en **estado preparado**: ha prometido acatar la decisión y mantiene sus bloqueos.
- El destino queda sellado cuando el coordinador lo escribe en almacenamiento estable.
- Al final, los participantes pueden enviar un **acuse de recibo**; cuando llegan todos, el coordinador anota `<T completada>`.
- Si un participante cae **antes** de votar, se cuenta como «abortar». Si cae **después**, el protocolo sigue sin él y ya se enterará al volver.

**Un participante falla y se recupera.** Mira su registro:

| Encuentra | Hace |
|---|---|
| T comprometida | Rehacer |
| T abortada | Deshacer |
| T preparada | **Preguntar** al coordinador o a otros sitios |
| Nada sobre T | Deshacer: no llegó a votar, así que el coordinador habrá abortado |

**Falla el coordinador.** Los participantes comparan sus registros:

1. Alguien tiene «comprometida»: comprometer.
2. Alguien tiene «abortada»: abortar.
3. A alguien le falta «preparada»: no se pudo comprometer; se aborta.
4. Todos están «preparada» y nada más: **no se puede saber**. Hay que esperar, con los datos bloqueados.

El caso 4 es el **problema del bloqueo**, el gran defecto de C2F.

**División de la red:** quien queda separado del coordinador actúa como si este hubiera fallado; el coordinador, como si hubieran fallado los otros.

**Transacciones dudosas:** las que tras un fallo están preparadas, pero sin decisión. Resolverlas puede tardar, así que se anotan en el registro los bloqueos de escritura que tenían, `<T preparada, L>`. Al reiniciar se recuperan solo esos bloqueos y el sitio puede seguir trabajando.

### Compromiso de tres fases (C3F)

Añade una fase en la que el coordinador comunica la decisión provisional a al menos *k* sitios antes de comprometer. Si cae, los demás eligen otro coordinador, que pregunta qué se sabía: si alguien conocía la intención de comprometer, sigue adelante; si no, aborta. Evita el bloqueo si no hay división de la red y no fallan más de *k* sitios, un número fijado de antemano, pero es más costoso y **apenas se usa**.

**Cuidado con las divisiones de la red:** pueden parecer un fallo de más de *k* sitios y provocar un bloqueo. Y si el protocolo no se implementa bien, una parte podría comprometer la transacción y la otra abortarla.

### Mensajería persistente

Alternativa cuando no es aceptable quedar bloqueado, por ejemplo entre empresas. Es como enviar un cheque: se descuenta en un sitio y se manda un mensaje con garantía de llegar **exactamente una vez**.

- **Emisor:** guarda el mensaje en una tabla `por_enviar`, **en la misma transacción** que hace el descuento. Otro proceso lo envía una y otra vez hasta recibir confirmación.
- **Receptor:** anota el identificador en `recibidos` e ignora los repetidos. Confirma **después** de comprometer; si lo hiciera antes y fallase, el mensaje se perdería.
- **Limpieza:** `recibidos` crecería sin fin. Cada mensaje lleva una marca de tiempo; los anteriores a cierta fecha de corte se rechazan y sus registros se pueden borrar.

- **Precio:** la aplicación debe prever qué hacer si algo falla (por ejemplo, devolver el dinero), y durante un rato los sitios no cuadran.

Los **flujos de trabajo** generalizan la idea a procesos con muchos pasos.

## 📘 19.5 Control de la concurrencia (p. 414)

### Bloqueos

| Esquema | Cómo | A favor | En contra |
|---|---|---|---|
| **Gestor único** | Un sitio gestiona todos | Sencillo; interbloqueos fáciles | Cuello de botella; si cae, no hay control |
| **Gestor distribuido** | Cada sitio gestiona sus datos | Sin cuello de botella | Interbloqueos globales |

Con el gestor único bastan dos mensajes para bloquear y uno para desbloquear.

Con réplicas, ¿cuántas copias hay que bloquear?

| Protocolo | Leer | Escribir | Comentario |
|---|---|---|---|
| **Copia principal** | La principal | La principal | Si cae su sitio, el dato no es accesible aunque haya otras copias |
| **Mayoría** | Más de la mitad | Más de la mitad | Aguanta fallos; muchos mensajes y riesgo de interbloqueo con un solo dato |
| **Sesgado** | Una cualquiera | Todas | Bueno si predominan las lecturas |
| **Consenso de quórum** | Peso Q<sub>r</sub> | Peso Q<sub>w</sub> | Generaliza los anteriores |

**La mayoría, en detalle:** con *n* copias necesita al menos 2(n/2 + 1) mensajes para bloquear y (n/2 + 1) para desbloquear. El interbloqueo con un solo dato ocurre si, con cuatro copias, dos transacciones consiguen dos cada una. Se evita pidiendo siempre las copias en el **mismo orden**.

**Quórum:** cada sitio tiene un peso y S es la suma. Hay que cumplir:

- **Q<sub>r</sub> + Q<sub>w</sub> > S:** toda lectura coincide con la última escritura en algún sitio.
- **2 · Q<sub>w</sub> > S:** no caben dos escrituras a la vez.

✏️ Con 5 sitios de peso 1: Q<sub>w</sub> = 3 y Q<sub>r</sub> = 3 (mayoría), o Q<sub>w</sub> = 4 y Q<sub>r</sub> = 2 (lecturas más baratas).

### Marcas temporales

Para que sean únicas sin una autoridad central: **(marca local, identificador del sitio)**, en ese orden. Si el sitio fuera primero, siempre ganarían los mismos.

Si un sitio va adelantado, se usa un **reloj lógico**: al recibir una transacción con una marca x mayor que la propia, el sitio pasa a x + 1.

### Réplica con consistencia débil

| Tipo | Dónde se escribe |
|---|---|
| **Maestro-esclavo** | Solo en el principal; los demás son de lectura. Buena para informes. Conviene que cada copia sea una **instantánea consistente**: refleje todas las transacciones hasta cierto punto y ninguna posterior |
| **Multimaestro** | En cualquiera |

- **Propagación inmediata:** en la misma transacción.
- **Propagación perezosa:** después. Más disponibilidad, pero puede leerse un valor antiguo, y con varios maestros surgen **conflictos** que a veces exigen intervención humana.

### Interbloqueos

Cada sitio tiene su **grafo local de espera**. Puede no haber ciclo en ninguno y sí en su **unión**:

- ✏️ En S1: T1 → T2. En S2: T2 → T1. Juntos: **ciclo**.

Un **coordinador** construye el grafo global con los datos que le envían. Puede actualizarlo con cada cambio, cada cierto tiempo o solo cuando va a buscar ciclos. Como los mensajes tardan, el grafo puede estar anticuado y dar **ciclos falsos**, es decir, retrocesos innecesarios. También sobra un retroceso si una de las transacciones del ciclo ya había abortado por otro motivo. También se puede detectar de forma distribuida, con más complejidad.

## 📘 19.6 Disponibilidad (p. 417)

**Robustez:** seguir funcionando pese a los fallos. Exige detectar, reconfigurar y reintegrar.

Lo difícil es que **desde fuera no se distingue** un sitio caído de un enlace cortado. Hay que impedir que dos grupos separados elijan cada uno su coordinador o modifiquen el mismo dato.

**Al detectar un fallo hay que:**

1. Abortar las transacciones que estaban activas en el sitio caído, para que no retengan bloqueos.
2. Marcar en el catálogo que sus copias no están disponibles.
3. Si alojaba un servicio central (nombres, concurrencia, detección de interbloqueos), **elegir** otro sitio.

### Con mayoría y números de versión

- Cada copia lleva un **número de versión**.
- **Leer:** bloquear una mayoría y quedarse con la versión mayor.
- **Escribir:** bloquear una mayoría y guardar con la versión mayor + 1.

Solo un grupo puede tener mayoría, así que funciona incluso con la red dividida. Y un sitio que vuelve **no necesita reintegración**: su versión antigua pierde siempre.

### Leer uno, escribir todos

Una sola copia caída impide escribir. La variante **«todos los disponibles»** ignora las caídas, pero falla si la red se divide: cada grupo cree que los otros han caído y sigue por su lado.

**Reintegración:** quien vuelve debe ponerse al día antes de atender lecturas, mientras el resto sigue trabajando.

**Frente a la copia de seguridad remota:** esta ejecuta todo en un solo sitio y evita C2F, por lo que cuesta menos. Las réplicas dan más disponibilidad.

### Elegir coordinador

- **Coordinador suplente:** mantiene copia del estado y toma el relevo enseguida, a cambio de trabajo duplicado.
- **Algoritmo de elección, del «acoso»** (*bully*): gana el sitio activo con **número más alto**. Quien detecta la caída avisa a los de número mayor. Si nadie responde, se proclama; si alguno responde, espera a que lo haga ese. Cuando vuelve uno con número mayor, recupera el puesto. Si la red se divide, saldría un coordinador en cada parte; para evitarlo, el ganador debe comprobar que su grupo tiene mayoría.

### Consistencia o disponibilidad

**Teorema CAP:** de estas tres propiedades, como mucho dos a la vez:

- **C**onsistencia: las copias se comportan como si hubiera una sola.
- **A** (disponibilidad).
- **P** (tolerancia a divisiones de la red).

En un sistema grande las divisiones son inevitables, así que se elige entre C y A. Los protocolos de mayoría sacrifican la disponibilidad; una red social suele sacrificar la consistencia.

Aquí *consistencia* significa que el resultado equivale a ejecutar las operaciones en algún orden en un solo sitio, respetando el orden de cada proceso. Es más débil que la atomicidad de una transacción, porque cada operación cuenta por separado.

**BASE**, frente a ACID: básicamente disponible (*basically available*), estado flexible (*soft state*) y eventualmente consistente (*eventually consistent*). Las copias pueden diferir un tiempo, pero acaban coincidiendo. Las divergencias se detectan con **vectores de versión** y a menudo las resuelve la aplicación.

## 📘 19.7 Procesamiento distribuido de consultas (p. 421)

Además del disco, cuenta lo que se **envía por la red**. A cambio, varios sitios trabajan en paralelo.

### Simplificar con los fragmentos

✏️ *(Adaptado del libro.)* `dueno` = dueno₁ (Toledo) ∪ dueno₂ (Bilbao). La consulta σ<sub>ciudad='Toledo'</sub>(dueno) se convierte en:

σ<sub>ciudad='Toledo'</sub>(dueno₁) ∪ σ<sub>ciudad='Toledo'</sub>(dueno₂)

La segunda parte es vacía por definición, y la primera es dueno₁ entero. Basta preguntar a Toledo.

### Reuniones

Para unir tres tablas de tres sitios se puede llevar todo a uno, o ir encadenando: enviar la primera al segundo sitio, unir, enviar el resultado al tercero... **Ninguna estrategia es siempre la mejor:** depende de los tamaños, la red y los índices, que se pierden al enviar una tabla.

### Semirreunión

Para r₁ (en S1) ⋈ r₂ (en S2) sin enviar tuplas inútiles:

1. S1 envía solo su columna de reunión: Π(r₁).
2. S2 la une con r₂ y devuelve **solo las tuplas que casan**.
3. S1 hace la reunión final.

El paso 2 calcula r₂ ⋉ r₁. Compensa si **pocas** tuplas de r₂ participan.

✏️ **Ejemplo:** r₂ ocupa 1 000 KB y casa el 5 %; la columna de r₁ ocupa 40 KB. Semirreunión: 40 + 50 = 90 KB, frente a 1 000. Si casara el 98 %, serían 1 020 KB: peor.

Formalmente, r₁ ⋉ r₂ = Π<sub>R1</sub>(r₁ ⋈ r₂): las tuplas de r₁ que tienen pareja en r₂. Con más de dos tablas se pueden encadenar varias semirreuniones.

### Con paralelismo

Para r₁ ⋈ r₂ ⋈ r₃ ⋈ r₄: un sitio calcula r₁ ⋈ r₂ mientras otro calcula r₃ ⋈ r₄. Ambos envían sus resultados según salen, y el final se calcula de forma encauzada.

## 📘 19.8 Bases de datos distribuidas heterogéneas (p. 422)

Un **sistema de bases de datos múltiples** es una capa sobre bases ya existentes que da la impresión de una sola. No se fusionan de verdad porque reescribir las aplicaciones es caro y cada organización quiere conservar su **autonomía**.

**Vista unificada.** Hay que conciliar:

- modelos distintos (se suele usar el relacional como común);
- nombres iguales con significados distintos, y al revés;
- tipos, codificaciones y **unidades** (¿peso en kilos o en libras?);
- el mismo sitio con nombres distintos, como «Londres» y «London».

**Consultas:**

- **Envoltura** (*wrapper*): traduce entre el esquema global y cada fuente, incluso páginas web.
- Algunas fuentes solo admiten ciertas consultas.
- Si el mismo dato está en varias fuentes, hay que **eliminar duplicados** al juntar las respuestas.

- La optimización global es difícil, porque se ignoran los costes locales; se usan heurísticas.
- Los **mediadores** integran solo para consultar, sin transacciones. También se habla de **base de datos virtual**.

**Transacciones:** las locales van por libre, sin que el sistema global las vea. Que cada sitio sea secuenciable **no garantiza** que el conjunto lo sea: en S1 el orden puede ser T1, T2 y en S2, T2, T1.

- Si todos los sitios usan bloqueo en dos fases y las transacciones globales retienen sus bloqueos hasta el final, se evita.
- **Billete** (*ticket*): un dato especial en cada sitio que toda transacción global debe escribir. Fuerza conflictos y deja ver el orden.

**Compromiso global:** C2F solo sirve si todos los sitios lo admiten y aceptan el riesgo de quedar bloqueados. Si alguno se niega, hay que renunciar a la atomicidad en ciertos fallos. Los primeros sistemas múltiples evitaban el problema admitiendo solo transacciones globales de **lectura**, aunque eso tampoco garantiza por sí solo la secuencialidad.

## 📘 19.9 Bases de datos en la nube (p. 424)

El cliente alquila capacidad y la ajusta a la demanda, sin comprar máquinas.

### Almacenes de datos en la nube

Ejemplos del libro: Bigtable (Google), Dynamo y S3 (Amazon), Cassandra (Facebook), PNUTS (Yahoo!). Priorizan **ampliabilidad y disponibilidad** sobre consistencia, y suelen carecer de SQL y de transacciones completas.

- **Operaciones básicas:** `put(clave, valor)` y `get(clave)`.
- **Datos flexibles:** XML o **JSON**, con atributos que varían.
- **Sin reuniones:** la aplicación guarda los datos ya combinados, como una vista materializada. Así, un mensaje se copia en la página de cada amigo.
- **Bigtable:** la clave es (registro, atributo, marca de tiempo) y guarda varias versiones. Las entradas están ordenadas por clave, así que todos los atributos de un registro quedan juntos y se leen con una consulta de rango.

**Reparto en tabletas:** trozos de unos cientos de megabytes. Cada una la lleva un servidor; si crece o recibe demasiada carga, se divide. Un **controlador** sabe quién tiene cada una, y los **encaminadores** dirigen las peticiones.

- Se reparte por **rangos** de la clave o por **asociación**. Quien lleva una tableta es su **sitio principal**: recibe lecturas y escrituras, y propaga los cambios a las copias.
- Si ese sitio cae, otro toma la tableta y la pone al día con el **registro histórico**, que también está replicado. Bigtable guarda datos y registro en un sistema de archivos replicado (GFS); PNUTS replica las tabletas mediante mensajería fiable.

**Transacciones y copias:**

- Normalmente solo hay transacciones **dentro de una tableta**, para evitar C2F.
- **Comprobar y escribir** (*test-and-set*): actualizar solo si la versión sigue siendo la que leí.
- Las copias se guardan en varias máquinas y, a menudo, en regiones distintas por si hay una catástrofe. Las lejanas suelen actualizarse de forma perezosa.
- Los índices secundarios y las vistas se actualizan después, así que pueden ir atrasados.

### Bases tradicionales en la nube

Se instalan en **máquinas virtuales**, que se añaden o quitan. Funciona bien si el trabajo se reparte fácilmente.

### Desafíos

- La comunicación entre máquinas puede ser lenta, y el cliente **no controla dónde** están los datos, por lo que el optimizador va a ciegas.
- Si el proveedor replica sin contar con la base de datos, pueden leerse versiones antiguas.
- **Seguridad y leyes:** los datos están en manos de otro y quizá en otro país.

## 📘 19.10 Sistemas de directorio (p. 428)

Un **directorio** da información sobre objetos, como los empleados de una empresa: teléfono, correo... Buscar por nombre son las **páginas blancas**; por características, las **páginas amarillas**.

**¿Por qué no una base relacional con SQL?** Porque los accesos son sencillos, sobre todo lecturas, y hace falta un sistema de nombres **jerárquico** que varias organizaciones puedan repartirse.

**LDAP** es el protocolo habitual, versión ligera de X.500.

| Concepto | Significado |
|---|---|
| **Entrada** | Un objeto, con atributos que pueden tener varios valores |
| **Nombre distinguido (ND)** | Su identificador completo, de lo particular a lo general |
| **Nombre distinguido relativo (NDR)** | Cada parte del ND |
| **Árbol de información del directorio (AID)** | La jerarquía de entradas |
| **Alias** | Entrada que apunta a otra |
| **Clase de objeto** | Qué atributos y tipos tiene una entrada. Admite herencia, y una entrada puede ser de varias clases |

✏️ *Ejemplo adaptado del libro a la clínica:*

```
cn=Ada, ou=Cirugia, o=Clinica, c=ES
```

(`cn` nombre común, `ou` unidad, `o` organización, `c` país.)

**Una consulta** indica: base (desde qué nodo), condición, ámbito (solo la base, sus hijos o todo el subárbol), atributos deseados y límites. **No hay reuniones.** Se puede escribir como URL:

✏️ *Ejemplo adaptado del libro a la clínica:*

```
ldap://ldap.clinica.example/o=Clinica,c=ES??sub?cn=Ada
```

Entre los signos `?` van, por orden, los atributos (vacío = todos), el ámbito y la condición.

LDAP define el protocolo de red, no un lenguaje para crear o cambiar datos: eso se hace con una **API** o con archivos **LDIF**, el formato de intercambio. Con la API se abre la conexión, se identifica uno, se busca y se recorren las entradas y sus valores. Cada operación es independiente: **no hay transacciones** que agrupen varios cambios.

**Reparto:** cada servidor lleva un trozo del árbol, definido por su **sufijo**. Una **referencia** remite a otro servidor, como un enlace, y así se construye un directorio global. También se puede replicar.

## ✏️ Errores frecuentes

- Confundir **2PL** (bloqueo en dos fases, concurrencia) con **C2F** (compromiso de dos fases, atomicidad).
- Creer que un participante «preparado» puede abortar por su cuenta: ya no.
- Creer que sin ciclos locales no hay interbloqueo: puede ser global.
- Usar solo la primera condición del quórum y olvidar 2 · Q<sub>w</sub> > S.
- Olvidar la clave en un fragmento vertical: no se podría reconstruir.
- Pensar que «eventualmente» significa «quizá»: significa «al final».

## ✏️ Preguntas de repaso

1. Fragmenta `veterinario(id_vet, nombre, area, sueldo)` para ocultar el sueldo.
2. Un participante se recupera y solo encuentra «T preparada». ¿Qué hace?
3. Todos preparados y el coordinador cae. ¿Por qué no pueden decidir solos?
4. Siete sitios de peso 1 y Q<sub>r</sub> = 2. ¿Qué Q<sub>w</sub> mínimo?
5. ¿Por qué el esquema de mayoría soporta la división de la red y «todos los disponibles» no?
6. Sitios 1 a 5; caen el 5 y el 4. El 2 lo detecta. ¿Quién acaba siendo coordinador?
7. ¿Cuándo no conviene la semirreunión?
8. ¿Qué garantiza la mensajería persistente y qué deja a cargo de la aplicación?

<details>
<summary>Respuestas</summary>

1. (id_vet, nombre, area) y (id_vet, sueldo); se reconstruye con ⋈.
2. Pregunta al coordinador; si no responde, a otros sitios. Mientras tanto mantiene los bloqueos.
3. El coordinador pudo haber decidido abortar o comprometer antes de caer; elegir podría contradecirlo.
4. Q<sub>w</sub> > 5 y Q<sub>w</sub> > 3,5: es 6.
5. Solo un grupo puede tener mayoría; con «todos los disponibles», cada grupo sigue escribiendo.
6. El 3, el activo con número más alto.
7. Cuando casan casi todas las tuplas: se envía casi todo y, además, la columna.
8. Que el mensaje llega exactamente una vez si la transacción compromete; la aplicación resuelve qué hacer si no se puede procesar.

</details>

Los ejercicios del libro empiezan en la p. 433.
