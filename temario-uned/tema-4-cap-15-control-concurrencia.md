# Tema 4. Control de concurrencia

> **Tema 4 del curso virtual · Capítulo 15 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** el [tema 3](tema-3-cap-14-transacciones.md) decía *qué* planificaciones son correctas; este explica *cómo* conseguir que solo se produzcan esas.

**Dos filosofías:**

- **Pesimista:** evitar el choque haciendo esperar o abortando (bloqueos, marcas temporales).
- **Optimista:** dejar hacer y comprobar al final (validación).

Los más usados en la práctica son el bloqueo en dos fases y el aislamiento de instantáneas.

## 📘 15.1 Protocolos basados en el bloqueo (p. 328)

### Dos modos

| | Pide **C** | Pide **X** |
|---|---|---|
| Otro tiene **C** (compartido, para leer) | Sí | No |
| Otro tiene **X** (exclusivo, para leer y escribir) | No | No |

Se piden con `bloquear-c(Q)` y `bloquear-x(Q)`, y se sueltan con `desbloquear(Q)`. Si no es compatible, la transacción **espera**.

**Bloquear no basta; importa cuándo se suelta:**

- **Demasiado pronto:** T1 resta 20 vacunas en Central y suelta el bloqueo; T2 suma ambos almacenes y le faltan 20.
- **Demasiado tarde:** T3 ha bloqueado Central y espera Norte; T4 ha bloqueado Norte y espera Central. Es un **interbloqueo** (*deadlock*): ninguna avanza.

El interbloqueo es preferible a la inconsistencia, porque se arregla retrocediendo una transacción.

**Inanición:** una transacción quiere X, pero siguen llegando otras con C y nunca le toca. Se evita no concediendo un bloqueo si hay alguien **esperando desde antes**.

**Vocabulario:** un **protocolo de bloqueo** son las reglas sobre cuándo bloquear y desbloquear. Una planificación es **legal** si las respeta. El protocolo **asegura** la secuencialidad si todas sus planificaciones legales son secuenciables.

### Bloqueo en dos fases (2PL)

1. **Crecimiento:** se adquieren bloqueos, no se suelta ninguno.
2. **Decrecimiento:** se sueltan, no se adquiere ninguno más.

El **punto de bloqueo** es el momento en que se consigue el último. Ordenar las transacciones por ese punto da el orden en serie equivalente.

| Variante | Se retiene hasta el final | Secuenciable | Sin cascada | Sin interbloqueos |
|---|---|---|---|---|
| Básico | Nada en especial | Sí | No | **No** |
| **Estricto** | Los **exclusivos** | Sí | Sí | **No** |
| **Riguroso** | **Todos** | Sí, en el orden en que comprometen | Sí | **No** |

**Conversiones:** **subir** de C a X, solo en crecimiento; **bajar** de X a C, solo en decrecimiento. Permiten leer mucho en modo compartido y pedir el exclusivo solo al escribir.

**En la práctica es automático:** `leer` pide C, `escribir` pide X o sube, y todo se suelta al comprometer o abortar.

### El gestor de bloqueos

Mantiene una **tabla de bloqueos** en memoria (tabla asociativa): por cada dato, una **cola** de peticiones concedidas y en espera. Al soltar un bloqueo o abortar, se revisa la cola en orden, lo que evita la inanición.

| Llega | El gestor |
|---|---|
| Una petición | La pone al final de la cola del dato. La concede si es compatible con **todas** las anteriores y estas ya están concedidas |
| Un desbloqueo | Borra la entrada y mira si ya puede conceder la siguiente |
| Un aborto | Borra sus peticiones en espera y, cuando se han deshecho sus cambios, libera sus bloqueos |

### Protocolo de árbol

Es el más sencillo de los **protocolos basados en grafos**: se fija un orden parcial entre los datos (d<sub>i</sub> → d<sub>j</sub> significa que quien use ambos accede antes a d<sub>i</sub>), que forma un grafo sin ciclos. Aquí ese grafo es un árbol, y solo hay bloqueos exclusivos:

1. El primero, sobre cualquier nodo.
2. Los siguientes, solo si se tiene bloqueado al **padre**.
3. Se puede desbloquear en cualquier momento.
4. No se puede volver a bloquear un nodo ya soltado.

- **A favor:** secuenciable, **sin interbloqueos** y con desbloqueos tempranos. ✏️ (En la p. 333, el libro escribe `bloquear-c` al presentar este protocolo; sus ejemplos usan `bloquear-x`, así que parece una errata.)
- **En contra:** hay que conocer los accesos y bloquear nodos intermedios que no se usan. Para la recuperabilidad hay que retener hasta el final o registrar **dependencias de compromiso**.

Ni este protocolo ni 2PL incluye al otro: cada uno permite planificaciones que el otro no.

## 📘 15.2 Tratamiento de interbloqueos (p. 333)

### Prevenir

- Pedir **todos los bloqueos al principio**. Difícil de prever y desperdicia datos.
- Pedirlos siempre en un **orden fijo**.
- Usar **marcas temporales** para decidir quién cede. La transacción **antigua** es la de marca menor:

| Esquema | La **antigua** pide algo de la nueva | La **nueva** pide algo de la antigua |
|---|---|---|
| **Esperar-morir** (sin expropiación) | Espera | **Muere** (retrocede) |
| **Herir-esperar** (con expropiación) | **Hiere** a la nueva, que retrocede | Espera |

✏️ Truco: el nombre describe lo que hace la que pide, primero si es la antigua y después si es la nueva. En ambos casos retrocede la nueva. Al reiniciar **conserva su marca**, y así acaba siendo antigua y no sufre inanición.

- **Límite de tiempo:** si espera demasiado, retrocede. Fácil, pero cuesta elegir el tiempo y puede haber inanición.

Las marcas solo sirven para decidir quién espera y quién retrocede; el control de concurrencia sigue siendo por bloqueos. El inconveniente de ambos esquemas es que provocan **retrocesos innecesarios**.

### Detectar y recuperar

**Grafo de espera:** T<sub>i</sub> → T<sub>j</sub> si T<sub>i</sub> espera algo que tiene T<sub>j</sub>. **Hay interbloqueo si y solo si hay un ciclo.** Se comprueba más a menudo cuanto más frecuentes sean y a más transacciones afecten; en el extremo, cada vez que una petición tiene que esperar.

Para romperlo:

1. **Elegir víctima**, la de menor coste: cuánto lleva hecho, cuánto le falta, cuántos datos usa y a cuántas arrastra.
2. **Retroceder**, del todo o solo hasta soltar el bloqueo que estorba. Lo segundo ahorra trabajo, pero obliga a anotar el orden de los bloqueos y cambios.
3. **Evitar la inanición:** contar los retrocesos para que no sea siempre la misma.

La prevención conviene si los interbloqueos son frecuentes; si no, la detección.

## 📘 15.3 Granularidad múltiple (p. 335)

¿Bloqueo una fila o la tabla entera? Fino: más concurrencia, pero más gestión. Grueso: al revés. La solución es permitir ambos con una jerarquía:

```
base de datos → zona → archivo → registro
```

Bloquear un nodo bloquea **implícitamente** a todos sus descendientes. Para saber si se puede bloquear la tabla sin mirar cada fila existen los **bloqueos intencionales**, que son un aviso colocado en los ascendientes: «más abajo hay algo bloqueado».

| Modo | Significado |
|---|---|
| **IC** | Abajo habrá bloqueos compartidos |
| **IX** | Abajo habrá exclusivos (o compartidos) |
| **IXC** | Todo esto en compartido y, además, algún exclusivo abajo |

| | IC | IX | C | IXC | X |
|---|---|---|---|---|---|
| **IC** | Sí | Sí | Sí | Sí | No |
| **IX** | Sí | Sí | No | No | No |
| **C** | Sí | No | Sí | No | No |
| **IXC** | Sí | No | No | No | No |
| **X** | No | No | No | No | No |

**Reglas:** se respeta la matriz, se empieza por la **raíz** y se baja; se suelta **de las hojas a la raíz** (nunca un nodo con hijos aún bloqueados) y en dos fases (tras soltar algo, no se bloquea nada más).

- Para poner **C o IC**, el padre debe estar en IC o IX.
- Para poner **X, IX o IXC**, el padre debe estar en IX o IXC.

✏️ Ejemplos: leer una mascota → IC, IC, IC, C. Modificarla → IX, IX, IX, X. Listar toda la tabla → IC, IC, C. Las dos primeras pueden coincidir si son filas distintas; la segunda y la tercera, no, porque IX y C son incompatibles.

Va bien cuando se mezclan transacciones cortas con informes largos. Puede haber interbloqueos.

## 📘 15.4 Protocolos basados en marcas temporales (p. 337)

A cada transacción se le da un número al empezar, **MT(T)**, con el reloj o un contador. El resultado debe equivaler a ejecutarlas **en ese orden**.

Cada dato Q guarda:

- **marca-L(Q):** la mayor marca de quienes lo han leído.
- **marca-E(Q):** la mayor marca de quienes lo han escrito.

| T quiere | Condición | Resultado |
|---|---|---|
| **Leer** Q | MT(T) < marca-E(Q) | Llega tarde, ya lo han cambiado: **retrocede** |
| | Si no | Lee; marca-L(Q) = máx(marca-L(Q), MT(T)) |
| **Escribir** Q | MT(T) < marca-L(Q) | Una más nueva ya leyó el valor anterior: **retrocede** |
| | MT(T) < marca-E(Q) | Valor obsoleto: **retrocede** |
| | Si no | Escribe; marca-E(Q) = MT(T) |

La que retrocede se reinicia con una marca **nueva**.

- **A favor:** secuenciable y **sin interbloqueos**, porque nadie espera.
- **En contra:** posible **inanición** de las largas, y puede dar planificaciones no recuperables si no se añaden medidas, como hacer todas las escrituras al final.

**Para que sea recuperable** hay tres opciones: hacer todas las escrituras juntas al final, como un bloque indivisible; hacer esperar a quien quiera leer un dato sin confirmar; o anotar **dependencias de compromiso**, de modo que nadie comprometa antes que aquellas de las que leyó. Las dos primeras evitan además las cascadas.

**Regla de escritura de Thomas:** si MT(T) < marca-E(Q), pero nadie más nuevo lo leyó, la escritura es obsoleta y basta con **ignorarla**. No hace falta retroceder.

**Secuencialidad en cuanto a vistas:** dos planificaciones son equivalentes si cada lectura obtiene el valor de la misma escritura (o el inicial) y la última escritura de cada dato es la misma. Toda planificación secuenciable en cuanto a conflictos lo es en cuanto a vistas, no al revés. Las que solo cumplen esta tienen **escrituras ciegas**: escribir sin haber leído.

## 📘 15.5 Protocolos basados en validación (p. 339)

Es el control **optimista**; ideal si casi todo son lecturas.

1. **Lectura:** se trabaja con copias locales.
2. **Validación:** se comprueba si hay conflicto.
3. **Escritura:** si pasa, se vuelca; si no, aborta.

Se anotan tres momentos por transacción: **Inicio(T)**, **Validación(T)** y **Fin(T)**, cuando acaba de escribir. El orden en serie lo fija la **validación**: MT(T) = Validación(T). Para que T valide, cada T' anterior debe cumplir una de estas condiciones:

- **Fin(T') < Inicio(T):** terminó antes de que T empezase; o
- **Inicio(T) < Fin(T') < Validación(T)**, **y T' no escribió nada que T haya leído**.

Evita los retrocesos en cascada, pero puede haber inanición de las largas.

## 📘 15.6 Esquemas multiversión (p. 340)

Cada escritura crea una **versión nueva** en vez de machacar la anterior. Así, quien llega tarde a leer puede obtener la antigua.

**Marcas temporales multiversión:** T usa la versión con la mayor marca-E que no supere MT(T).

- **Leer:** siempre funciona y nunca espera.
- **Escribir:** si una transacción más nueva ya leyó esa versión, retrocede. Si no, crea otra (o sobrescribe la suya).
- Una versión se borra si hay otra posterior que también es anterior a la transacción activa más antigua.
- Inconvenientes: leer obliga a actualizar marca-L, y los conflictos se pagan con retrocesos.

**Dos fases multiversión:**

- Las de **actualización** usan 2PL riguroso. Mientras trabajan, sus versiones llevan la marca ∞, para que nadie las vea; al comprometer les ponen contador + 1 y después incrementan el contador. Solo compromete una a la vez.
- Las de **solo lectura** toman el valor del contador al empezar y leen lo que había entonces, **sin bloqueos**.

Es recuperable y sin cascada.

## 📘 15.7 Aislamiento de instantáneas (p. 341)

Cada transacción ve una **foto** de lo confirmado cuando empezó y guarda sus cambios en privado hasta comprometer. Las de solo lectura nunca esperan ni abortan.

**Actualización perdida:** T1 y T2 leen 10 vacunas, cada una resta 1 y ambas guardan 9. Se ha perdido una. Para evitarlo:

| Regla | Cuándo se decide |
|---|---|
| **Primer compromiso gana** | Al comprometer: si otra concurrente ya cambió ese dato, aborta |
| **Primera actualización gana** | Al escribir: se pide un bloqueo de escritura; si la otra compromete, esta aborta |

**«Primera actualización gana», paso a paso.** T pide el bloqueo de escritura del dato:

1. Si está libre, lo obtiene. Aborta si otra concurrente ya cambió y confirmó ese dato; si no, sigue.
2. Si lo tiene otra, espera. Si esa otra **aborta**, T vuelve al paso 1; si **compromete**, T aborta.

Los bloqueos se sueltan al comprometer o abortar. Las lecturas no piden ninguno.

**No garantiza la secuencialidad.** El caso típico es el **atasco de escritura** (*write skew*): cada una lee lo que la otra escribe, pero escriben datos **distintos**, y ninguna detecta el choque. Es el ejemplo de los dos veterinarios de guardia del tema 3. También puede fallar por una transacción de **solo lectura** que ve el cambio de una concurrente, pero no el de otra que debería ir antes.

**Números consecutivos:** si dos transacciones calculan «el último número de factura + 1» sobre su propia foto, ambas obtienen el mismo. Es un caso de fantasma. Declarar el número como clave primaria lo evita, porque una de las dos fallará.

A veces la anomalía es aceptable, si no rompe ninguna restricción.

Protecciones:

- Las claves primarias y externas se comprueban sobre los datos **actuales**, no sobre la foto.
- Añadir **`for update`** a la lectura, que la trata como si fuera una escritura:

✏️ *Ejemplo adaptado del libro a la clínica:*

```sql
select * from veterinario where id_vet = 1 for update;
```

`for update` solo hace falta donde hay riesgo de anomalía; usarlo de más reduce la concurrencia. Según el libro, SQL Server ofrecía tanto un nivel secuenciable auténtico como el de instantáneas, mientras que Oracle y PostgreSQL llamaban «secuenciable» a las instantáneas.

## 📘 15.8 Operaciones para insertar y borrar, y lectura de predicados (p. 343)

- **Borrar** está en conflicto con leer, escribir, insertar y borrar el mismo dato, porque según el orden una de las dos daría un error (usar algo que no existe). En 2PL requiere **X**. Con marcas, retrocede si MT(T) < marca-L(Q) o MT(T) < marca-E(Q), igual que al escribir.
- **Insertar** se trata como una escritura; la nueva tupla queda en X. Con marcas, sus dos marcas toman MT(T).

**Fenómeno fantasma:** T1 cuenta los gatos mientras T2 inserta otro gato. Conflicto sin ninguna fila común. Remedios:

| Solución | Comentario |
|---|---|
| Bloquear un dato que represente a toda la relación | Correcta, pero con poca concurrencia |
| **Bloqueo de índices** | Se bloquean las **hojas** consultadas (C) o modificadas (X). Como la inserción tiene que tocar la misma hoja, el conflicto aparece. Exige al menos un índice |
| Bloqueo de predicado | Bloquea la condición; caro y poco usado |

**Reglas del bloqueo de índices:**

1. Toda relación tiene al menos un índice, y a las tuplas se llega siempre a través de alguno.
2. Quien **busca** bloquea en C todas las hojas que consulta, aunque no encuentre nada.
3. Quien **inserta, borra o modifica** bloquea en X las hojas afectadas de **todos** los índices, tanto la del valor antiguo como la del nuevo.
4. Las tuplas se bloquean como siempre, y todo sigue las dos fases.

No hay que confundir el dato que representa a la relación con bloquear la relación entera: solo protege la información sobre **qué tuplas contiene**.

## 📘 15.9 Niveles débiles de consistencia en la práctica (p. 345)

- **Consistencia de grado dos:** los C se sueltan en cualquier momento; los X, al final. Evita leer datos sin confirmar, pero no es secuenciable. Es una forma de lectura comprometida.
- **Estabilidad del cursor:** la fila que se está recorriendo queda en C, y las modificadas, en X hasta el final.

Ninguno de los dos exige dos fases ni garantiza la secuencialidad. La estabilidad del cursor se usa en tablas muy solicitadas, y el programador debe asegurarse de que no se rompe nada.

**Cuando interviene una persona** no se puede bloquear mientras piensa. Las instantáneas ayudan, pero obligan a recordar mucho tiempo los cambios de las demás. Lo habitual es partir el trabajo en **varias transacciones**, sin que ninguna incluya la espera, y usar **números de versión**: se lee la fila con su versión y, al guardar, se comprueba que siga igual.

✏️ *Código añadido; la técnica es del libro:*

```sql
update cita set precio = 45, version = version + 1
where id_cita = 7 and version = 3;
```

Si modifica 0 filas, alguien se adelantó y hay que abortar. (`id_cita` y `version` son columnas añadidas para este ejemplo.) Es el **control optimista sin validación de lectura**: evita la actualización perdida, pero no asegura la secuencialidad. Lo aplican herramientas como Hibernate, que llama **conversaciones** a estas transacciones largas.

## 📘 15.10 Concurrencia en las estructuras de índices ** (p. 347)

Los índices se consultan sin parar; aplicarles 2PL, sobre todo en la raíz, sería un cuello de botella. No importa que un índice cambie entre dos accesos si siempre lleva a las tuplas correctas.

| Técnica | Idea |
|---|---|
| **Protocolo del cangrejo** | Al bajar, se bloquea el hijo y **después** se suelta al padre. Al insertar, la hoja se bloquea en X; si hay que dividirla, también el padre |
| **Árboles B enlazados** | Cada nodo apunta a su **hermano derecho**. Se suelta el nodo antes de bloquear el siguiente; si entretanto se dividió, se sigue el puntero al hermano |
| **Bloqueo de la siguiente clave** | Se bloquean los valores leídos **y el inmediatamente posterior**, para evitar fantasmas sin bloquear hojas enteras |

**Interbloqueos:**

- En el **cangrejo** sí puede haberlos: unas operaciones bajan mientras las divisiones suben. Se resuelve reiniciando la búsqueda desde la raíz.
- En los **árboles B enlazados**, buscar e insertar **no** producen interbloqueos. El problema está en **fusionar** nodos al borrar: una búsqueda puede llegar a un nodo que ya no existe y tener que empezar de nuevo. Por eso a menudo no se fusionan y se dejan nodos poco llenos.

## ✏️ Comparación final

| Protocolo | ¿Espera? | ¿Interbloqueos? | ¿Secuenciable? | Conviene si |
|---|---|---|---|---|
| Dos fases | Sí | Sí | Sí | Uso general |
| Árbol | Sí | No | Sí | Accesos conocidos y jerárquicos |
| Marcas temporales | No | No | Sí | Pocos conflictos |
| Validación | No | No | Sí | Casi todo lecturas |
| Dos fases multiversión | Solo las que escriben | Sí | Sí | Informes largos y actualizaciones |
| Instantáneas | Solo las que escriben | Pueden darse | **No** | Muchas lecturas |

## ✏️ Errores frecuentes

- Creer que 2PL evita los interbloqueos.
- Confundir **estricto** (retiene los X) con **riguroso** (retiene todos).
- Dar una marca nueva a la víctima en esperar-morir: conserva la suya. En el protocolo de marcas temporales, en cambio, sí se cambia.
- Aplicar la regla de Thomas cuando falla la comprobación de marca-L: ahí hay que retroceder.
- Pensar que «secuenciable» e «instantáneas» son lo mismo.

## ✏️ Preguntas de repaso

1. ¿Cumple 2PL esta secuencia? X(A), C(B), soltar(A), C(D).
2. T1 (marca 5) pide un dato de T2 (marca 9). ¿Qué ocurre en cada esquema? ¿Y si es T2 quien pide a T1?
3. T1 espera a T2, T2 a T3 y T3 a T1. ¿Qué se hace?
4. Bloqueos para modificar un registro y para leer toda la base de datos. ¿Pueden coincidir?
5. marca-L(Q) = 10, marca-E(Q) = 8. ¿Qué pasa si T con marca 9 lee Q? ¿Y si escribe?
6. marca-L(Q) = 5, marca-E(Q) = 12, T con marca 9 escribe. ¿Con y sin Thomas?
7. ¿Por qué el bloqueo de índices evita fantasmas?

<details>
<summary>Respuestas</summary>

1. No: pide un bloqueo sobre D después de haber soltado A.
2. T1 es la antigua. Pide T1: en esperar-morir espera; en herir-esperar, T2 retrocede. Pide T2: en esperar-morir, T2 retrocede; en herir-esperar, espera.
3. Hay un ciclo, es decir, un interbloqueo: se elige una víctima y se la hace retroceder.
4. Modificar: IX en base, zona y archivo, X en el registro. Leer todo: C en la raíz. No, porque IX y C son incompatibles.
5. Leer: sí, porque 9 ≥ 8; marca-L sigue en 10. Escribir: retrocede, porque 9 < 10.
6. Sin Thomas, retrocede (9 < 12). Con Thomas, se ignora la escritura y continúa, ya que 9 ≥ 5.
7. Porque la fila nueva debe añadirse a la misma hoja que consultó la búsqueda, y ahí se produce el conflicto.

</details>

Los ejercicios del libro empiezan en la p. 351.
