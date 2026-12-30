# Lo que más cae

> **De dónde sale cada cosa**
>
> - 📘 Las definiciones, reglas y fórmulas son las del libro, resumidas. El teorema CAP también está en el libro (19.6.6).
> - ✏️ Los métodos paso a paso, los ejemplos y los avisos de trampas son de Claude, a partir de los exámenes del banco.

Los tipos de pregunta que más se repiten, ordenados más o menos por frecuencia, y cómo resolver cada uno. No sustituye a los temas: es para repasar antes del examen.

{{resumen}}

## Costes de reunión y ordenación

{{practica 1:Bucle anidado|1:Bucle anidado por bloques|1:Bucle anidado indexado|1:Reunión por mezcla|1:Reunión por asociación|1:12.4 Ordenación}}

**Método**

1. Calcula los bloques: **b = tuplas / tuplas por bloque**, redondeando hacia arriba.
2. Mira cuál es la relación **externa** (r) y cuál la **interna** (s).
3. Aplica la fórmula y compara **todos** los números de la opción.

| Algoritmo | Coste en accesos a bloques |
|---|---|
| Bucle anidado | n<sub>r</sub> · b<sub>s</sub> + b<sub>r</sub> |
| Bucle anidado por bloques | ⌈b<sub>r</sub> / (M − 2)⌉ · b<sub>s</sub> + b<sub>r</sub> |
| Bucle anidado indexado (en tiempo) | b<sub>r</sub>(t<sub>T</sub> + t<sub>S</sub>) + n<sub>r</sub> · c |
| Mezcla, con ordenación y escritura | Por cada relación, b(2⌈log<sub>M−1</sub>(b/M)⌉ + 2). Al final, + b<sub>r</sub> + b<sub>s</sub> |
| Asociación, sin división recursiva | 3(b<sub>r</sub> + b<sub>s</sub>) |
| Pasos de mezcla para ordenar | ⌈log<sub>M−1</sub>(b/M)⌉ |

**Ejemplo.** r1 tiene 12 000 tuplas (20 por bloque) y r2 tiene 5 000 (25 por bloque). Entonces b<sub>r1</sub> = 600 y b<sub>r2</sub> = 200.

- Bucle anidado, r1 externa: 12 000 · 200 + 600 = **2 400 600**.
- Bucle anidado, r2 externa: 5 000 · 600 + 200 = **3 000 200**.
- Por bloques, r2 externa: **⌈200/(M − 2)⌉ · 600 + 200**.
- Indexado, con índice en r2: r1 es la externa, **600(t<sub>T</sub> + t<sub>S</sub>) + 12 000 · c**.
- Asociación: 3 · (600 + 200) = **2 400**.
- Ordenar r1 con M = 3: ⌈log<sub>2</sub>(600/3)⌉ = ⌈7,64⌉ = **8 pasos**.

**Trampas**

- **Por bloques:** la externa aparece **dos veces**, dentro del redondeo y sumando al final. Si dice «usando r1» pero los números son los de r2, es falsa.
- **Bucle anidado:** lleva las **tuplas** de la externa y los bloques de la interna.
- **Indexado:** la que tiene el índice es la interna. Una opción puede tener la forma correcta con los bloques de la otra.
- **Mezcla:** no olvides sumar los bloques de **las dos** al final, no solo los de una.
- **Pasos:** siempre hacia arriba, aunque salga 7,1.

## Ganancia de velocidad y ampliabilidad

{{practica 6:Ganancia de velocidad}}

**Método: mira los ejes de la gráfica**

| Si los ejes son… | Es… | Recta | Curva |
|---|---|---|---|
| **Velocidad** y **Recursos** | **Ganancia de velocidad**: la misma tarea, más máquina | Lineal | Sublineal |
| **Tp/Tg** y **Tamaño del problema** | **Ampliabilidad**: N veces más tarea y N veces más máquina | Lineal (horizontal) | Sublineal (baja) |

**Ejemplo.** Una tarea tarda 100 s con 1 procesador.

- Con 5 procesadores tarda 25 s: ganancia 100/25 = **4**. Lo ideal era 5, así que es sublineal.
- Con 5 procesadores y 5 veces más datos tarda 125 s: ampliabilidad 100/125 = **0,8**. Lo ideal era 1, así que es sublineal.

**Trampas**

- «Ampliabilidad sublineal» en la gráfica de **ganancia**, o al revés. Si ninguna opción acierta las dos palabras, es «Ninguna».
- **Por lotes**, el tamaño del problema es el de la base de datos. **De transacciones**, es la cantidad de transacciones que llegan.

## TF-IDF

{{practica 5:TF-IDF}}

**Método**

1. **TF = log₁₀(1 + apariciones / términos del documento).**
2. **IDF = 1 / número de documentos que contienen el término.**
3. **Relevancia = TF · IDF.** Si hay varios términos, se suman; si tienen peso, cada sumando se multiplica por el suyo.
4. Redondea TF e IDF a 4 decimales **antes** de multiplicar, si lo pide la nota.

**Ejemplo.** Documento de 2 000 términos, la palabra sale 30 veces y está en 400 documentos.

- TF = log₁₀(1 + 30/2000) = log₁₀(1,015) = **0,0065**
- IDF = 1/400 = **0,0025**
- Relevancia = 0,0065 · 0,0025 = **0,00001625**

**Trampas**

- El libro no dice la base del logaritmo. Las opciones de estos exámenes salen con **base 10**, no con neperiano.
- Para el IDF solo hace falta un dato. Los demás sobran.
- **Si se añade un documento igual a los demás**, el IDF baja un poco (de 1/5000 a 1/5001) y la métrica **se decrementa ligeramente**. Los enlaces no influyen.
- Con **PageRank** es al revés: importan los enlaces y no los términos.

## Propiedades ACID

{{practica 3:Propiedades ACID}}

**Método: busca qué ha pasado en el enunciado**

| Lo que cuenta el enunciado | Falla |
|---|---|
| T1 falla **antes** de comprometer y su cambio se queda | **Atomicidad** |
| Se compromete, el sistema cae y el cambio se **pierde** | **Durabilidad** |
| T2 lee un dato de T1, que sigue en marcha y **sin comprometer** | **Aislamiento** |
| Los saldos no cuadran, o los nodos devuelven valores distintos | **Consistencia** |

**Ejemplo.** A vale 0. T1 escribe A = 10.

- T1 falla sin comprometer y después T2 lee 10: atomicidad. Debía haberse deshecho.
- T1 sigue en marcha y T2 lee 10: aislamiento.
- T1 compromete, el sistema se cae y al volver T2 lee 0: durabilidad.

**Trampas**

- Localiza primero el **compromiso**: si el fallo es antes o después lo cambia todo.
- En las transferencias, suma los saldos de antes y de después. Si no coinciden, falla la consistencia.
- Los nodos con valores distintos son, en rigor, la consistencia de CAP y no la de ACID. En el banco está marcada como discutible.

## Bloqueos de granularidad múltiple

{{practica 4:15.3 Granularidad}}

**Método**

1. Recorre el camino desde la **raíz** hasta el nodo.
2. Para **leer**: IC en los ascendientes y **C** en el nodo.
3. Para **escribir**: IX en los ascendientes y **X** en el nodo.
4. Para leer todo un nodo y escribir algo dentro: **IXC** en ese nodo.
5. Para saber si otra transacción puede entrar, compara nodo a nodo con la matriz.

| Modo | Es compatible con |
|---|---|
| **IC** | Todos menos X |
| **IX** | IC, IX |
| **C** | IC, C |
| **IXC** | Solo IC |
| **X** | Ninguno |

**Ejemplo.** Jerarquía BD → Z1 → A1 y A2.

- Leer A1 entero: IC en BD, IC en Z1, C en A1. Son **3 bloqueos**; los registros quedan incluidos.
- Leer toda la base de datos: C en BD. **1 bloqueo**.
- T1 escribe A1 entero (IX, IX, X) y T2 quiere un registro de A2 (IX, IX, IX, X): **puede**, porque IX es compatible con IX y A2 está libre.

**Trampas**

- Los bloqueos en orden inverso (de la hoja a la raíz) o sin la intención en los ascendientes están mal.
- «IXC – IC: Falso» es una entrada **incorrecta**: son compatibles. «C – IX: Cierto» también es incorrecta.
- Si te piden los bloqueos **necesarios**, cuenta los mínimos.

## Recuperable y sin cascada

{{practica 3:Aislamiento y atomicidad}}

**Método**

1. Busca cada lectura de un dato que **otra** transacción haya escrito antes.
2. ¿La que escribió ya había comprometido cuando se **leyó**? En todos los casos: **sin cascada**, y también recuperable.
3. Si no, ¿compromete antes de que **comprometa** la que leyó? En todos los casos: **recuperable**, pero con cascada.
4. Si alguna que leyó compromete primero: **ni una cosa ni la otra**.

**Ejemplo.** T1 escribe A, T2 lee A, T1 compromete, T2 compromete.

- T2 leyó antes del compromiso de T1: no es sin cascada.
- T1 compromete antes que T2: es recuperable.
- Si T2 comprometiera antes que T1, no sería recuperable.

**Trampas**

- Leer un dato que escribió **la misma** transacción no cuenta, y un dato que nadie ha escrito tampoco.
- Fíjate en el orden de las afirmaciones: unas veces I es «sin cascada» y otras «recuperable».
- «Sin cascada, pero no recuperable» es imposible.

## Secuenciable en cuanto a conflictos

{{practica 3:14.6 Secuencialidad}}

**Método**

1. Separa las operaciones **por dato**: A, B, C…
2. En cada dato, busca parejas de transacciones distintas en las que **al menos una escriba**.
3. Dibuja una flecha de la que va antes a la que va después.
4. **Si hay flechas en los dos sentidos** (o un ciclo), no es secuenciable.
5. Para cada opción, tacha o añade la línea y **rehaz las flechas** de ese dato.

**Ejemplo**

| Línea | T1 | T2 |
|---|---|---|
| 1 | leer(A) | |
| 2 | | escribir(A) |
| 3 | | escribir(B) |
| 4 | leer(B) | |

- A: T1 → T2. B: T2 → T1. **Hay ciclo.**
- Al eliminar la línea 4 desaparece T2 → T1 y queda secuenciable: primero T1 y luego T2.
- Al eliminar la línea 1 también se arregla, con el orden T2, T1.

**Trampas**

- Quitar una operación no sirve si **otra** del mismo dato mantiene la flecha.
- Añadir una operación nunca quita flechas: solo puede dejarlo igual o empeorarlo.
- «Ninguna de las restantes» es la respuesta en 12 de las 16 preguntas del banco sobre conflictos y vistas. No la descartes, pero compruébala.

## Secuenciable en cuanto a vistas

{{practica 3:¿Es la única definición?}}

**Método: compara con cada orden en serie** (T1, T2 y T2, T1). Tienen que coincidir tres cosas:

1. Quién lee el valor **inicial** de cada dato.
2. **De quién** lee cada lectura.
3. Quién hace la **última escritura** de cada dato.

Cada una obliga a un orden. Si dos se contradicen, no es secuenciable.

**Atajo:** si es secuenciable en cuanto a conflictos, también lo es en cuanto a vistas. Al revés, no siempre.

**Ejemplo.** T1 lee A, T2 escribe A, T1 escribe A, T3 escribe A.

- En cuanto a conflictos, no: hay T1 → T2 y T2 → T1.
- En cuanto a vistas, sí, con el orden T1, T2, T3: T1 lee el valor inicial y T3 escribe la última. La escritura de T2 no la lee nadie.

**Trampas**

- Comprueba **todos** los datos: suele fallar el que no toca la opción.
- La última escritura de un dato cuenta aunque nadie la lea.

## Tamaño de una reunión

{{practica 2:Reunión}}

**Método: mira qué es el atributo común**

| Atributo común | Tamaño |
|---|---|
| Ninguno | n<sub>r</sub> · n<sub>s</sub> |
| Clave de r | Como mucho n<sub>s</sub> |
| Clave externa de s que apunta a r | Exactamente n<sub>s</sub> (sin nulos) |
| No es clave de ninguna | n<sub>r</sub> · n<sub>s</sub> / V, con el V **mayor** si te dan los dos |

**Ejemplo con tres relaciones, sin claves.** r1 tiene 1 200 tuplas, r2 tiene 1 500 y r3 tiene 900. V(C, r2) = 400 y V(E, r3) = 90. Para (r1 ⋈ r2) ⋈ r3:

- Cada tupla de r1 casa con 1500/400 = 3,75 de r2: 1200 · 3,75 = 4500.
- Cada una casa con 900/90 = 10 de r3: 4500 · 10 = **45 000**.

**Trampas**

- Si C es clave de r2 y E es clave de r3, no hay cuentas: el resultado tiene **como mucho las tuplas de r1**.
- La nota suele pedir 2 decimales: redondea **cada división** antes de multiplicar.

## Tamaño de una selección

{{practica 2:Selección}}

**Método.** s<sub>i</sub> es el número de tuplas que cumple cada condición, no una probabilidad.

| Condiciones | Tamaño |
|---|---|
| **y** (∧) | n · (s₁ · s₂ · … · s<sub>x</sub>) / n<sup>x</sup> |
| **o** (∨) | n · (1 − (1 − s₁/n) · (1 − s₂/n) · … · (1 − s<sub>x</sub>/n)) |

**Ejemplo.** n = 1 000, s₁ = 200, s₂ = 500.

- Con «y»: 1000 · 0,2 · 0,5 = **100**.
- Con «o»: 1000 · (1 − 0,8 · 0,5) = **600**.

**Trampas:** a la opción casi correcta le falta el **/ n<sup>x</sup>** (en la «y») o el **· n** (en la «o»). Y cuidado con ∧ y ∨, que se parecen.

## Tamaño de proyección y agregación

{{practica 2:Otras operaciones}}

**Método:** las dos dan **V(A, r)**, el número de valores distintos de A.

- **Proyección** Π<sub>A</sub>(r): se eliminan los repetidos y queda una tupla por valor.
- **Agregación** agrupando por A: sale una tupla por grupo.

**Ejemplo.** `mascota` tiene 4 000 filas y 8 especies. Proyectar la especie da **8**; contar mascotas por especie también da **8**.

**Trampas**

- «La agregación por A tiene tamaño 1» es **falso**. Sería 1 si no se agrupara.
- Las opciones con máx, mín o n/2 son de **selecciones** con desigualdad, no de proyecciones.
- Tras seleccionar A = 33, A tiene **1** valor distinto, no 33.

## Teorema CAP

{{practica 8:4. Teorema CAP}}

**Método: tres preguntas a la figura**

1. ¿La conexión entre los nodos está **cortada**? Si lo está y el sistema sigue, tiene **P**.
2. ¿Todos los nodos devuelven **el mismo valor**, el último escrito con éxito? Tiene **C**.
3. ¿La escritura se acepta (**OK**) y todos responden? Tiene **A**.

| Figura | Respuesta |
|---|---|
| Sin corte, OK, y los dos devuelven 10 | **CA** |
| Con corte, **ERROR** al escribir, y los dos devuelven 0 | **CP** |
| Con corte, **OK** al escribir, y uno devuelve 0 y otro 10 | **AP** |

**Trampa:** devolver los dos el valor antiguo no es una inconsistencia si la escritura dio **error**: no llegó a hacerse.
