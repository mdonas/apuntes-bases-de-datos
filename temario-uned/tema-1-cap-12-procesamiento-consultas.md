# Tema 1. Procesamiento de consultas

> **Tema 1 del curso virtual · Capítulo 12 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** una consulta SQL se traduce a operaciones, cada operación se puede hacer con varios algoritmos, y lo que importa es cuántas veces hay que ir al disco.

✏️ **Repaso previo útil:** álgebra relacional ([apuntes del cap. 6](../06-lenguajes-formales.md)) e índices de árbol B⁺ (cap. 11).

## 📘 12.1 Descripción general (p. 268)

```
consulta SQL -> [analizador y traductor] -> expresión del álgebra
             -> [optimizador, con estadísticas] -> plan de ejecución
             -> [motor de evaluación, con los datos] -> resultado
```

1. **Análisis y traducción:** comprueba la sintaxis y que las tablas existan, sustituye las vistas por su definición y produce álgebra relacional.
2. **Optimización:** elige el plan más barato (tema 2).
3. **Evaluación:** lo ejecuta.

- **Primitiva de evaluación:** una operación del álgebra con instrucciones de cómo hacerla («esta selección, con el índice 1»).
- **Plan de ejecución:** la secuencia de primitivas que resuelve la consulta.

El usuario no tiene que escribir la consulta de forma eficiente; es tarea del sistema.

## 📘 12.2 Medidas del coste de una consulta (p. 269)

Lo que domina es el **disco**. Se cuentan dos cosas:

| Símbolo | Significado | Valor orientativo del libro |
|---|---|---|
| t<sub>T</sub> | Transferir un bloque | 0,1 ms |
| t<sub>S</sub> | Una búsqueda (mover el brazo y esperar el giro) | 4 ms |

**Coste = b · t<sub>T</sub> + S · t<sub>S</sub>**, con *b* transferencias y *S* búsquedas.

✏️ La consecuencia práctica: **una búsqueda cuesta como 40 transferencias**, así que leer seguido es muchísimo más barato que ir saltando.

Simplificaciones: se ignora la CPU, no se distingue leer de escribir, no se cuenta escribir el resultado final y se supone el peor caso de memoria.

Un modelo más fino contaría que escribir un bloque cuesta más o menos el doble que leerlo, porque el sistema lo relee para comprobar que quedó bien.

**¿Por qué no se minimiza el tiempo de respuesta?** Porque depende de lo que ya haya en memoria y del reparto entre discos, que no se conocen de antemano. Se minimiza el **consumo total de recursos**.

> ✏️ Datos para todos los ejemplos:
>
> | Tabla | Tuplas (n) | Bloques (b) |
> |---|---|---|
> | mascota | 4 000 | 80 |
> | cita | 20 000 | 500 |

## 📘 12.3 Operación selección (p. 270)

h = altura del árbol B⁺; b = bloques con resultados; n = registros obtenidos.

| Algoritmo | Situación | Coste |
|---|---|---|
| **A1** Búsqueda lineal | Siempre sirve | t<sub>S</sub> + b<sub>r</sub> · t<sub>T</sub> |
| A1, igualdad en clave | Se para al encontrarlo (media) | t<sub>S</sub> + (b<sub>r</sub>/2) · t<sub>T</sub> |
| **A2** Índice primario, clave | Un resultado | (h + 1)(t<sub>T</sub> + t<sub>S</sub>) |
| **A3** Índice primario, no clave | Varios, contiguos | h(t<sub>T</sub> + t<sub>S</sub>) + b · t<sub>T</sub> |
| **A4** Índice secundario, clave | Un resultado | (h + 1)(t<sub>T</sub> + t<sub>S</sub>) |
| A4, no clave | Varios, dispersos | (h + n)(t<sub>T</sub> + t<sub>S</sub>) |
| **A5** Índice primario, comparación | `A >= v` | Como A3 |
| **A6** Índice secundario, comparación | `A >= v` | Como A4 no clave |

- **Índice primario** (de agrupación): el archivo está ordenado por esa clave, y los resultados están juntos.
- **Índice secundario:** no lo está, y cada resultado puede exigir una búsqueda nueva.

Para `A < v` con índice primario no hace falta el índice: se lee el archivo desde el principio hasta llegar a *v*.

Matices que añade el libro:

- **Camino de acceso:** cualquier estructura, como un índice, que permite localizar los datos.
- Los nodos internos del árbol suelen estar ya en memoria, así que el coste real es menor que el de la fórmula.
- Si la tabla se guarda en un archivo organizado como árbol B⁺, los índices secundarios no apuntan al registro, sino que guardan la clave del índice primario. Acceder por ellos cuesta más, porque hay que recorrer también el primario.

✏️ **¿Compensa el índice?** Buscar en `cita` por un índice secundario con h = 3 y 100 resultados:

- Con índice: (3 + 100) · 4,1 ms ≈ **422 ms**.
- Búsqueda lineal: 4 + 500 · 0,1 = **54 ms**.

Gana leer la tabla entera. **Un índice secundario solo conviene si hay muy pocos resultados.**

### Condiciones compuestas

| Algoritmo | Para | Cómo |
|---|---|---|
| **A7** | `and`, un índice | Usa el mejor índice y comprueba el resto en memoria |
| **A8** | `and`, índice compuesto | Busca directamente por varios atributos |
| **A9** | `and`, varios índices | **Interseca** los punteros y después lee |
| **A10** | `or`, varios índices | **Une** los punteros |

- En A9 y A10 conviene ordenar los punteros antes de leer: así cada bloque se lee una vez y con el brazo avanzando en un solo sentido.
- En A10, si **una sola** de las condiciones no tiene índice, hay que hacer una búsqueda lineal de todos modos.
- **Negación:** σ<sub>¬θ</sub>(r) son las tuplas en las que θ es falsa. Sin nulos, todas las que no están en σ<sub>θ</sub>(r).

## 📘 12.4 Ordenación (p. 272)

Sirve para `order by` y también para reuniones, duplicados y grupos. Recorrer un índice secundario da el orden lógico, pero puede costar una búsqueda por registro; suele ser mejor ordenar de verdad.

Si cabe en memoria se usa *quicksort*. Si no, **ordenación por mezcla externa**, con M bloques de memoria:

1. **Crear secuencias:** leer M bloques, ordenarlos en memoria y escribirlos. Salen ⌈b<sub>r</sub>/M⌉ secuencias.
2. **Mezclar:** juntar M − 1 secuencias a la vez (el bloque restante es para la salida). Repetir hasta que quede una.

Paso a paso:

```
mientras queden bloques de r:                  # 1. crear secuencias
    cargar hasta M bloques, ordenarlos y guardarlos como una secuencia
mientras haya más de una secuencia:            # 2. mezclar
    tomar M-1 secuencias y cargar un bloque de cada una
    repetir: pasar la tupla más pequeña a la salida;
             si un bloque se agota, cargar el siguiente de su secuencia
```

Cada pasada divide el número de secuencias entre M − 1.

| | Fórmula |
|---|---|
| Pasadas de mezcla | ⌈log<sub>M−1</sub>(b<sub>r</sub>/M)⌉ |
| Transferencias | b<sub>r</sub> (2 · pasadas + 1) |
| Búsquedas | 2⌈b<sub>r</sub>/M⌉ + ⌈b<sub>r</sub>/b<sub>b</sub>⌉ (2 · pasadas − 1) |

b<sub>b</sub> = bloques de memoria asignados a cada secuencia. El «+1» en vez de «+2» se debe a que no se cuenta la escritura final.

✏️ **Ejemplo:** ordenar `cita` (500 bloques) con M = 11 y b<sub>b</sub> = 1.

- Secuencias: ⌈500/11⌉ = 46.
- Pasadas: 46 → 5 → 1, es decir, 2.
- Transferencias: 500 · (2 · 2 + 1) = **2 500**.
- Búsquedas: 2 · 46 + 500 · 3 = **1 592**.

✏️ Con b<sub>b</sub> mayor hay menos búsquedas, pero se mezclan menos secuencias a la vez, ⌊M/b<sub>b</sub>⌋ − 1, y puede haber más pasadas.

## 📘 12.5 Operación reunión (p. 273)

La operación estrella. **r es la relación externa y s, la interna.**

### Bucle anidado

Para cada tupla de *r*, recorrer toda *s*. Sirve para cualquier condición, pero es carísimo.

Peor caso: solo cabe un bloque de cada tabla. Mejor caso: caben ambas (o al menos la interna), se leen una vez y bastan b<sub>r</sub> + b<sub>s</sub> transferencias y 2 búsquedas.

```
para cada tupla tr de r:
    para cada tupla ts de s:
        si (tr, ts) cumple la condición: añadir la pareja al resultado
```

### Bucle anidado por bloques

Igual, pero para cada **bloque** de *r* en vez de cada tupla.

```
para cada bloque Br de r:
    para cada bloque Bs de s:
        comparar todas las tuplas de Br con todas las de Bs
```

Mejoras:

- Usar M − 2 bloques de memoria para la externa, en lugar de uno.
- Si el atributo de reunión es clave de la interna, parar al encontrar la primera coincidencia.
- Recorrer la interna alternando adelante y atrás, para aprovechar los bloques que siguen en memoria.

### Bucle anidado indexado

Para cada tupla de *r*, buscar en un **índice** de *s*. Coste: b<sub>r</sub>(t<sub>T</sub> + t<sub>S</sub>) + n<sub>r</sub> · c, donde *c* es lo que cuesta una búsqueda en *s*. Va muy bien cuando *r* tiene pocas tuplas, por ejemplo tras una selección. El índice puede ser permanente o creado solo para esta reunión. Si ambas tienen índice, conviene como externa la de menos tuplas.

### Reunión por mezcla

Ordenar ambas por el atributo de reunión y recorrerlas a la vez, avanzando siempre la que va por detrás, ✏️ como quien compara dos listas alfabéticas. Solo para reuniones naturales y equirreuniones.

```
colocar un puntero al principio de r y otro al principio de s
mientras queden tuplas en ambas:
    si los valores son distintos: avanzar el puntero del valor menor
    si son iguales: reunir en memoria todas las tuplas de s con ese valor,
                    combinarlas con cada tupla de r que lo tenga y seguir
```

- Los grupos con el mismo valor deben caber en memoria. Si no caben, se usa bucle anidado por bloques para ese grupo.
- Si las entradas no están ordenadas, hay que **sumar el coste de ordenarlas** (12.4) y de escribir el resultado ordenado.
- Variante **híbrida:** una relación ordenada y la otra con índice secundario B⁺. Se mezcla con las hojas del índice y luego se ordenan los punteros para leer las tuplas.

### Reunión por asociación (*hash*)

Solo pueden coincidir tuplas con el mismo valor de *h*:

1. **Dividir** *r* y *s* en particiones con la misma función *h*.
2. Para cada par de particiones, **construir** en memoria un índice asociativo con *s<sub>i</sub>*, usando otra función distinta.
3. **Probar** cada tupla de *r<sub>i</sub>* contra él.

```
repartir s en s0..sn y r en r0..rn con la función h
para cada i:
    cargar si y construir su índice en memoria con otra función h2
    para cada tupla de ri: buscar en el índice y añadir las parejas
```

**¿Cuántas particiones?** Al menos n<sub>h</sub> ≥ ⌈b<sub>s</sub>/M⌉, para que cada s<sub>i</sub> quepa en memoria. Y para dividir en una sola pasada hace falta M > n<sub>h</sub> + 1: un bloque de salida por partición y uno de entrada. De unir ambas condiciones sale la regla aproximada M > √b<sub>s</sub>.

La **entrada de construcción** debe ser la **menor**, porque sus particiones tienen que caber en memoria; las de prueba, no.

| Concepto | Qué es |
|---|---|
| **División recursiva** | Si no hay memoria para tantas particiones, se divide en varias pasadas. Se evita, aproximadamente, si M > √b<sub>s</sub> |
| **Desbordamiento** | Una partición no cabe, por muchos valores repetidos o una mala función (**sesgo**) |
| Factor de escape | Crear en torno a un 20 % más de particiones, por precaución |
| Resolución / evitación | Volver a dividir la que no cabe / crear muchas pequeñas y luego agrupar. Si hay demasiadas tuplas con el mismo valor, ninguna funciona y se usa bucle por bloques en esa partición |
| **Asociación híbrida** | Si sobra memoria, la primera partición no se escribe a disco. Útil si M es mucho mayor que √b<sub>s</sub> |

### Comparación de costes

| Algoritmo | Transferencias (peor caso) | Búsquedas |
|---|---|---|
| Bucle anidado | n<sub>r</sub> · b<sub>s</sub> + b<sub>r</sub> | n<sub>r</sub> + b<sub>r</sub> |
| Por bloques | b<sub>r</sub> · b<sub>s</sub> + b<sub>r</sub> | 2 b<sub>r</sub> |
| Por bloques, con M | ⌈b<sub>r</sub>/(M−2)⌉ · b<sub>s</sub> + b<sub>r</sub> | 2⌈b<sub>r</sub>/(M−2)⌉ |
| Mezcla (ya ordenadas) | b<sub>r</sub> + b<sub>s</sub> | ⌈b<sub>r</sub>/b<sub>b</sub>⌉ + ⌈b<sub>s</sub>/b<sub>b</sub>⌉ |
| Asociación, sin recursión | 3(b<sub>r</sub> + b<sub>s</sub>) + 4n<sub>h</sub> | 2(⌈b<sub>r</sub>/b<sub>b</sub>⌉ + ⌈b<sub>s</sub>/b<sub>b</sub>⌉) + 2n<sub>h</sub> |
| Asociación, con recursión | 2(b<sub>r</sub> + b<sub>s</sub>) · p + b<sub>r</sub> + b<sub>s</sub> | 2(⌈b<sub>r</sub>/b<sub>b</sub>⌉ + ⌈b<sub>s</sub>/b<sub>b</sub>⌉) · p |
| Si la interna cabe en memoria | b<sub>r</sub> + b<sub>s</sub> | 2 |

p = ⌈log<sub>M−1</sub>(b<sub>s</sub>) − 1⌉ es el número de pasadas de división. n<sub>h</sub> es el número de particiones; los términos con n<sub>h</sub> suelen despreciarse.

✏️ **mascota ⋈ cita, con mascota como externa:**

| Algoritmo | Transferencias | Búsquedas | Tiempo aprox. |
|---|---|---|---|
| Bucle anidado | 4 000 · 500 + 80 = 2 000 080 | 4 080 | 216 s |
| Por bloques | 80 · 500 + 80 = 40 080 | 160 | 4,6 s |
| Por bloques, M = 22 | 4 · 500 + 80 = 2 080 | 8 | 0,24 s |
| Mezcla, ya ordenadas, b<sub>b</sub> = 10 | 580 | 58 | 0,29 s |
| Asociación, b<sub>b</sub> = 4 | 3 · 580 = 1 740 | 290 | 1,3 s |

✏️ Dos lecciones: pasar de tuplas a bloques reduce el coste 50 veces, y un poco más de memoria lo cambia todo.

**¿Cuál va fuera?** En el bucle por bloques, la **más pequeña** si ninguna cabe en memoria. Si una cabe, esa debe ser la **interna**.

### Reuniones complejas

El bucle anidado admite cualquier condición. Para las demás:

- Con `and`: se resuelve la reunión por una condición y se comprueban las otras.
- Con `or`: se hace una reunión por cada condición y se unen los resultados.

## 📘 12.6 Otras operaciones (p. 280)

Casi todas se resuelven con las dos mismas técnicas: **ordenar** o **asociar**. Ambas dejan juntas las tuplas iguales.

| Operación | Cómo |
|---|---|
| Eliminar duplicados | Tras ordenar, los iguales quedan contiguos; con asociación, solo se inserta si no estaba |
| Proyección | Recortar columnas y quitar duplicados (sobra si se incluye la clave) |
| Unión, intersección, diferencia | Recorrer ambas ordenadas a la vez, o dividir y usar un índice en memoria |
| Agregación | Agrupar y calcular sobre la marcha: `sum`, `min`, `max`, `count`; para `avg`, suma y cuenta |
| Reunión externa | Reunión normal + las que faltan, o adaptar el algoritmo |

**Conjuntos por asociación:** se dividen *r* y *s* con la misma función y, en cada par de particiones, se construye un índice en memoria con r<sub>i</sub>:

| Operación | Con cada tupla de s<sub>i</sub> | Resultado |
|---|---|---|
| r ∪ s | Añadirla al índice si no estaba | Todo el índice al final |
| r ∩ s | Buscarla | Sale si ya estaba |
| r − s | Buscarla y, si está, borrarla del índice | Lo que quede en el índice |

Si ambas tablas ya están ordenadas igual, basta recorrerlas una vez: b<sub>r</sub> + b<sub>s</sub> transferencias.

**Dos formas de hacer la reunión externa:**

1. Calcular la reunión normal, averiguar qué tuplas de *r* no participaron y añadirlas rellenas con nulos. La externa derecha es simétrica, y la completa suma ambas.
2. Modificar el algoritmo de reunión para que emita esas tuplas al detectar que no tienen pareja.

- Quitar duplicados es caro; por eso SQL no lo hace salvo que se pida. Con la mezcla externa se pueden ir quitando ya al crear las secuencias, y se escribe menos.
- La agregación cuesta lo mismo que eliminar duplicados. Hecha sobre la marcha solo guarda una tupla por grupo; si todos los grupos caben en memoria, basta leer la tabla: b<sub>r</sub> transferencias y 1 búsqueda.
- La externa izquierda se adapta con facilidad en el bucle anidado; la completa, no. En la mezcla sí se adaptan todas.

## 📘 12.7 Evaluación de expresiones (p. 281)

Una consulta es un **árbol de operadores**. Hay dos formas de recorrerlo.

### Materialización

Se calcula cada operación por completo, de abajo arriba, y se guarda en una tabla temporal. Siempre es posible, pero al coste se le suma **escribir los resultados intermedios**. Su tamaño se estima en n<sub>r</sub>/f<sub>r</sub> bloques: tuplas del resultado entre tuplas por bloque. La **memoria intermedia doble** (se llena una mientras se escribe la otra) permite solapar CPU y disco.

### Encauzamiento (*pipelining*)

Cada tupla pasa a la siguiente operación en cuanto sale, como en una cadena de montaje.

- Evita las tablas temporales.
- Los primeros resultados aparecen enseguida.

| | Bajo demanda | Dirigido por el productor |
|---|---|---|
| Quién empuja | La operación de arriba **pide** | La de abajo **produce** sin esperar |
| También llamado | Perezoso, extracción (*pull*) | Impaciente, inserción (*push*) |
| Uso | El más común; fácil de hacer | Sistemas paralelos |

El encauzamiento bajo demanda se programa con **iteradores**, con tres funciones: `abrir()`, `siguiente()` y `cerrar()`. Cada uno recuerda su **estado** entre llamadas.

En el dirigido por el productor, entre cada dos operaciones hay una **memoria intermedia**: la de abajo la llena y espera si no queda sitio; la de arriba la vacía. Cada operación puede ser un proceso o hilo distinto.

### Operaciones bloqueantes

No pueden dar resultados hasta haber leído toda su entrada, por ejemplo la ordenación o la fase de construcción de la reunión por asociación. Rompen el cauce.

- El bucle anidado indexado sí encauza su entrada externa.
- La asociación híbrida encauza en parte: las tuplas de prueba de la primera partición salen enseguida.
- Si ambas entradas llegan ordenadas, la reunión por mezcla encauza las dos.
- **Reunión por asociación encauzada doble:** mantiene un índice en memoria para cada entrada. Cada tupla que llega se guarda en el suyo y se busca en el otro, de modo que ninguna entrada bloquea. Si la memoria se llena, las tuplas nuevas se mandan a otra partición en disco, que se reúne al final.

## ✏️ Chuleta: ¿qué algoritmo de reunión?

| Situación | Elige |
|---|---|
| Condición que no es de igualdad | Bucle anidado por bloques |
| Externa con pocas tuplas e índice en la interna | Bucle anidado indexado |
| Ambas ya ordenadas, o se pide el resultado ordenado | Mezcla |
| Grandes, sin orden ni índices, con igualdad | Asociación |

## ✏️ Errores frecuentes

- Creer que un índice siempre acelera.
- Confundir n (tuplas) con b (bloques) en las fórmulas.
- Olvidar sumar la lectura de la relación externa (+ b<sub>r</sub>).
- Usar M en la mezcla: se mezclan **M − 1** secuencias; en el bucle por bloques se usan **M − 2** para la externa (uno es para la interna y otro para la salida).
- Tomar como entrada de construcción la relación grande.

## ✏️ Preguntas de repaso

1. ¿Qué diferencia hay entre una expresión del álgebra y un plan de ejecución?
2. Tabla de 1 000 bloques: ¿cuánto tarda la búsqueda lineal? ¿Y un índice secundario con h = 3 y 5 resultados?
3. Ordena 900 bloques con M = 10 y b<sub>b</sub> = 1: secuencias, pasadas y transferencias.
4. Une r (100 bloques) y s (1 000) por bloques con M = 52. ¿Cuál va fuera y cuántas transferencias hay?
5. ¿Cuánta memoria necesita, aproximadamente, la asociación sin recursión si la menor tiene 10 000 bloques?
6. ¿Por qué ordenar es bloqueante?
7. ¿Por qué A10 necesita índices en todas las condiciones y A7, solo en una?

<details>
<summary>Respuestas</summary>

1. El plan añade el algoritmo y los índices concretos de cada operación.
2. 4 + 100 = 104 ms; (3 + 5) · 4,1 = 32,8 ms. Aquí sí compensa el índice.
3. 90 secuencias; con 9 vías, 90 → 10 → 2 → 1, 3 pasadas; 900 · (2 · 3 + 1) = 6 300.
4. r, la pequeña: ⌈100/50⌉ · 1 000 + 100 = 2 100.
5. √10 000 = 100 bloques, algo más en la práctica.
6. La última tupla leída podría ser la primera del resultado.
7. Con `or`, una tupla que solo cumpla la condición sin índice se perdería. Con `and`, el índice ya limita los candidatos y basta con comprobar el resto.

</details>

Los ejercicios del libro están en las p. 285-286.
