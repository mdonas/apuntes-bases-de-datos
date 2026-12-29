# Tema 3. Transacciones

> **Tema 3 del curso virtual · Capítulo 14 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** una transacción es un grupo de operaciones que se hace entero o no se hace, y que no se deja estorbar por las demás.

## 📘 14.1 Concepto de transacción (p. 312)

Una **transacción** es una unidad de ejecución que lee y quizá modifica varios datos. Va entre un inicio y un fin (`begin transaction` ... `end transaction`).

✏️ Ejemplo que usaremos: la clínica tiene dos almacenes de vacunas, Central (C) y Norte (N). Trasladar 20 vacunas son dos cambios: restar en C y sumar en N. Hacer solo uno sería un desastre.

### Propiedades ACID

| Propiedad | Promesa | Quién se encarga |
|---|---|---|
| **Atomicidad** | Todo o nada | Sistema de recuperación |
| **Consistencia** | Si los datos eran correctos antes, lo son después | El programador, con ayuda de las restricciones |
| **Aislamiento** | Cada transacción actúa como si estuviera sola | Control de concurrencia |
| **Durabilidad** | Lo confirmado no se pierde, aunque falle el sistema | Sistema de recuperación |

## 📘 14.2 Un modelo simple de transacciones (p. 313)

Para razonar bastan dos operaciones:

- **leer(X):** trae X de la base de datos a una variable de la transacción.
- **escribir(X):** guarda la variable en X. Puede quedarse un rato en memoria antes de llegar al disco.

```
T1: leer(C);  C := C - 20;  escribir(C);
    leer(N);  N := N + 20;  escribir(N);
```

Con C = 100 y N = 40:

- **Consistencia:** C + N debe seguir siendo 140.
- **Atomicidad:** si cae entre las dos escrituras, C = 80 y N = 40; han desaparecido 20 vacunas. Ese **estado inconsistente** existe durante un instante, pero nunca debe quedar visible. Se resuelve anotando los valores antiguos en un **registro histórico** (*log*) para poder deshacer.
- **Durabilidad:** antes de dar por terminada la transacción, se guarda en disco el cambio o información suficiente para rehacerlo.
- **Aislamiento:** si otra transacción suma C + N a mitad de camino, obtiene 120. Ejecutarlas de una en una lo evitaría, pero sería lento.

## 📘 14.3 Estructura de almacenamiento (p. 314)

| Tipo | ¿Sobrevive a una caída? | Ejemplo |
|---|---|---|
| **Volátil** | No | Memoria principal, caché |
| **No volátil** | Sí, aunque puede averiarse | Disco, flash |
| **Estable** | Nunca se pierde (ideal teórico) | Se aproxima con copias en varios medios |

Para la durabilidad, los cambios van a almacenamiento estable; para la atomicidad, el registro histórico debe llegar allí **antes** que los cambios a la base de datos.

## 📘 14.4 Atomicidad y durabilidad (p. 314)

```
activa ──> parcialmente comprometida ──> comprometida
  │                    │
  └──────────┬─────────┘
             v
          fallida ──> abortada
```

| Estado | Significado |
|---|---|
| **Activa** | En ejecución |
| **Parcialmente comprometida** | Ha ejecutado la última instrucción, pero aún puede fallar |
| **Comprometida** | Confirmada; ya no hay marcha atrás |
| **Fallida** | No puede continuar |
| **Abortada** | Deshecha (**retrocedida**); la base vuelve a como estaba |

**Terminada** = comprometida o abortada.

Tras abortar hay dos opciones: **reiniciarla**, si la causa fue externa (una caída, un interbloqueo) y entonces cuenta como una transacción nueva, o **cancelarla**, si el error es del propio programa o de los datos.

**Qué anota el registro histórico** en cada escritura: qué transacción es, qué dato cambia, su valor **antiguo** (para deshacer) y el **nuevo** (para rehacer). Se anota antes de modificar la base de datos.

**¿Y si me arrepiento tras confirmar?** No se puede deshacer: hay que ejecutar una **transacción compensadora** (devolver las 20 vacunas). La escribe el usuario, no el sistema.

**Escrituras externas observables:** enviar un correo o dar dinero en un cajero no se puede borrar. Se hacen solo **después** de comprometer. Si el sistema cae justo entre medias, la aplicación tiene que saber qué hacer.

## 📘 14.5 Aislamiento de transacciones (p. 316)

**¿Por qué ejecutar varias a la vez?**

- **Más rendimiento y mejor uso** de CPU y discos: una calcula mientras otra espera al disco.
- **Menos espera:** una corta no se queda detrás de una larga.

Los procesadores de varios núcleos refuerzan esta necesidad: se aprovechan ejecutando más transacciones a la vez o repartiendo una misma consulta.

Una **planificación** (*schedule*) es el orden en que se ejecutan las instrucciones de varias transacciones. Respeta el orden interno de cada una.

- **Secuencial** (en serie): una transacción completa detrás de otra. Con n transacciones hay n! posibles.
- **Concurrente:** instrucciones intercaladas.

✏️ *(Adaptado del ejemplo bancario del libro, con otros números.)* T1 traslada 20 vacunas; T2 traslada **la mitad** de C a N. Con C = 100 y N = 40:

| Orden | C | N | Suma |
|---|---|---|---|
| T1 y después T2 | 40 | 100 | 140 |
| T2 y después T1 | 30 | 110 | 140 |

Los resultados son distintos, pero **ambos son correctos**: la suma se conserva.

✏️ **Intercalado correcto** (equivale a T1, T2):

| T1 | T2 |
|---|---|
| leer(C), escribir(C) → 80 | |
| | leer(C), escribir(C) → 40 |
| leer(N), escribir(N) → 60 | |
| | leer(N), escribir(N) → 100 |

✏️ **Intercalado incorrecto:**

| T1 | T2 |
|---|---|
| leer(C) = 100 | |
| | leer(C) = 100, escribir(C) → 50 |
| | leer(N) = 40 |
| escribir(C) → 80 | |
| leer(N) = 40, escribir(N) → 60 | |
| | escribir(N) → 90 |

Final: 80 + 90 = **170**. Han aparecido 30 vacunas de la nada.

Una planificación concurrente es aceptable si equivale a alguna secuencial. Se llama **secuenciable** o serializable.

## 📘 14.6 Secuencialidad (p. 318)

Solo miramos lecturas y escrituras. Dos operaciones están en **conflicto** si:

1. son de transacciones **distintas**,
2. sobre el **mismo dato**, y
3. **al menos una escribe**.

| | leer(Q) | escribir(Q) |
|---|---|---|
| **leer(Q)** | Sin conflicto | Conflicto |
| **escribir(Q)** | Conflicto | Conflicto |

**¿Por qué?** Dos lecturas dan lo mismo en cualquier orden. Entre lectura y escritura, el orden decide qué valor se lee. Entre dos escrituras, decide qué valor queda al final.

- Las operaciones contiguas **sin** conflicto se pueden intercambiar.
- Dos planificaciones son **equivalentes en cuanto a conflictos** si se pasa de una a otra con esos intercambios.
- Una planificación es **secuenciable en cuanto a conflictos** si así se llega a una secuencial.

### Cómo comprobarlo: grafo de precedencia

1. Un nodo por transacción.
2. Una flecha T<sub>i</sub> → T<sub>j</sub> si una operación de T<sub>i</sub> está en conflicto con otra **posterior** de T<sub>j</sub>.
3. **Sin ciclos: secuenciable. Con ciclo: no lo es.**

✏️ En nuestros ejemplos:

- Correcto: C y N dan T1 → T2. Sin ciclo.
- Incorrecto: T1 lee C antes de que T2 la escriba (T1 → T2), y T2 lee C antes de que T1 la escriba (T2 → T1). **Ciclo.**

El orden en serie equivalente se obtiene con una **ordenación topológica**: ir sacando nodos a los que no llegue ninguna flecha. Puede haber varios válidos. Buscar ciclos cuesta del orden de n² operaciones, con n transacciones.

### ¿Es la única definición?

No. Hay planificaciones que dan buen resultado aunque tengan ciclo, por ejemplo si solo suman y restan. Detectarlo exigiría analizar los cálculos. La **secuencialidad en cuanto a vistas** es algo más permisiva, pero comprobarla es NP-completo y no se usa en la práctica.

## 📘 14.7 Aislamiento y atomicidad de transacciones (p. 320)

¿Y si una transacción falla cuando otra ya ha leído sus datos? Esa otra **depende** de ella.

| Tipo | Regla | Evita |
|---|---|---|
| **Recuperable** | Si T2 lee algo de T1, T1 compromete antes de que **comprometa** T2 | Tener que deshacer algo ya confirmado |
| **Sin cascada** | Si T2 lee algo de T1, T1 compromete antes de que T2 lo **lea** | Los abortos en cadena |

**No recuperable:** T1 escribe A; T2 lee A y compromete; T1 falla. T2 ya no se puede deshacer.

**Retroceso en cascada:** T1 escribe, T2 lee de T1, T3 lee de T2. Si T1 aborta, caen las tres.

Toda planificación sin cascada es recuperable; al revés, no.

## 📘 14.8 Niveles de aislamiento (p. 321)

La secuencialidad total puede limitar demasiado la concurrencia, así que SQL permite rebajarla:

| Nivel | Lectura sucia | Lectura no repetible | Fantasmas |
|---|---|---|---|
| **Lectura no comprometida** (`read uncommitted`) | Posible | Posible | Posibles |
| **Lectura comprometida** (`read committed`) | No | Posible | Posibles |
| **Lectura repetible** (`repeatable read`) | No | No | Posibles |
| **Secuenciable** (`serializable`) | No | No | No |

- **Lectura sucia:** leer un dato aún sin confirmar.
- **Lectura no repetible:** leer dos veces lo mismo y ver valores distintos.
- **Fantasma:** repetir una búsqueda y que aparezcan filas nuevas.

Ningún nivel permite **escrituras sucias**: modificar un dato que otra ha escrito y aún no ha terminado.

```sql
set transaction isolation level serializable;
```

- El nivel se fija en la **primera sentencia** de la transacción. Desde Java se hace con `setTransactionIsolation` de JDBC.
- Hay sistemas que, incluso en «secuenciable», permiten algunas ejecuciones que no lo son (ver 14.9).

- Muchos sistemas usan por defecto **lectura comprometida**, no secuenciable.
- Conviene desactivar la confirmación automática para agrupar varias sentencias.
- Rebajar el nivel da velocidad, pero el programador asume las posibles inconsistencias.

## 📘 14.9 Implementación de niveles de aislamiento (p. 321)

Bloquear toda la base de datos funcionaría, pero solo habría una transacción a la vez. Se busca más concurrencia. Resumen de lo que desarrolla el [tema 4](tema-4-cap-15-control-concurrencia.md):

| Técnica | Idea |
|---|---|
| **Bloqueos** | Pedir permiso sobre cada dato. **Compartido** para leer (varios a la vez), **exclusivo** para escribir (uno solo). Protocolo en **dos fases**: primero se adquieren, después se liberan |
| **Marcas de tiempo** | Cada transacción recibe un número al empezar y los accesos deben respetar ese orden; si no, se aborta y reinicia |
| **Versiones múltiples** | Se guardan versiones antiguas; leer no obliga a esperar |
| **Aislamiento de instantáneas** | Cada transacción trabaja con una foto de la base tomada al empezar |

**Marcas de tiempo, con más detalle:** cada dato guarda dos, la de la transacción más reciente que lo **leyó** y la de quien lo **escribió** por última vez. Una transacción abortada vuelve a empezar con una marca **nueva**.

**Instantáneas:** las lecturas nunca esperan y las transacciones de solo lectura no abortan. Si dos modifican el mismo dato, solo una lo consigue. El problema: **no garantiza la secuencialidad**. ✏️ Ejemplo: debe haber siempre un veterinario de guardia, y están Ada y Blas. Los dos piden librar a la vez; cada uno ve en su foto que el otro sigue. Resultado: nadie de guardia.

Según el libro, Oracle y PostgreSQL usaban esta técnica en su nivel «secuenciable», mientras que SQL Server la ofrece como un nivel aparte, llamado `snapshot`. ✏️ PostgreSQL lo cambió después: desde la versión 9.1 ese nivel es secuenciable de verdad *(dato añadido, no está en el libro)*.

**En el mundo real:** elegir asiento en una web puede tardar minutos. No se mantiene una transacción abierta mientras el usuario piensa: se divide en partes y, al confirmar, se comprueba que el asiento siga libre.

## 📘 14.10 Transacciones como sentencias de SQL (p. 323)

En SQL también se insertan y borran filas, y los datos se eligen con un `where`. Eso trae el **fenómeno fantasma**:

✏️ *Ejemplo adaptado del libro a la clínica:*

```sql
-- T1
select nombre from veterinario where sueldo > 2500;
-- T2, a la vez
insert into veterinario values (6, 'Fran', 'general', 2800);
```

Están en conflicto, porque el resultado de T1 depende de quién vaya antes, aunque **no comparten ninguna fila existente**. Bloquear las filas leídas no basta: hay que proteger también la información usada para encontrarlas, por ejemplo el índice.

Lo mismo pasa con las modificaciones: si T2 baja el sueldo de alguien que cumplía la condición, el conflicto existe aunque T1, al usar un índice, ni siquiera llegue a leer esa fila.

El **bloqueo de predicado** protegería la condición entera («sueldo > 2500»), pero es muy costoso y apenas se usa.

## ✏️ Errores frecuentes

- Pensar que la consistencia la garantiza solo el sistema: una transacción mal programada la rompe.
- Exigir el mismo resultado que un orden en serie concreto: basta con **alguno**.
- Dibujar flechas entre dos lecturas: no hay conflicto.
- Confundir «recuperable» con «secuenciable»: son propiedades independientes.
- Creer que «parcialmente comprometida» ya es definitiva.
- Creer que el nivel por defecto es el secuenciable.

## ✏️ Preguntas de repaso

Notación: r1(A) = T1 lee A; w2(A) = T2 escribe A; c1 = T1 compromete.

1. ¿Qué propiedad ACID falla si se va la luz tras confirmar y se pierde el cambio?
2. ¿Es secuenciable r1(A) w2(A) r3(B) w1(B)? ¿En qué orden?
3. ¿Y r1(A) w2(A) w1(A)?
4. ¿Es recuperable w1(A) r2(A) c2 c1?
5. ¿Y w1(A) r2(A) c1 c2? ¿Es sin cascada?
6. Ejecutas dos veces la misma búsqueda y la segunda devuelve una fila más. ¿Qué ha pasado y qué nivel lo evita?
7. ¿Por qué se envía el correo de confirmación después del compromiso?

<details>
<summary>Respuestas</summary>

1. La durabilidad.
2. Sí. Flechas T1 → T2 (por A) y T3 → T1 (por B): el orden es T3, T1, T2.
3. No. T1 → T2 y T2 → T1 forman un ciclo.
4. No: T2 compromete antes que T1, de quien ha leído.
5. Es recuperable, pero no sin cascada: T2 leyó antes de que T1 comprometiera.
6. Un fantasma; el nivel secuenciable.
7. Porque un correo no se puede deshacer si la transacción aborta.

</details>

Los ejercicios del libro están en las p. 325-326.
