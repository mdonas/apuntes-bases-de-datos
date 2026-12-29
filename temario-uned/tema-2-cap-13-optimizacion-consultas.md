# Tema 2. Optimización de consultas

> **Tema 2 del curso virtual · Capítulo 13 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** el optimizador genera formas equivalentes de hacer la misma consulta, estima cuánto cuesta cada una y se queda con la más barata que encuentra.

Se apoya en el [tema 1](tema-1-cap-12-procesamiento-consultas.md), que explica el coste de cada algoritmo. Las secciones 13.4.4, 13.5 y 13.6 están marcadas en el libro como avanzadas (\*\*).

## 📘 13.1 Visión general (p. 288)

Se decide en dos niveles:

- **Lógico:** qué expresión del álgebra usar.
- **Físico:** qué algoritmo e índice usar en cada operación, y qué se encauza.

**Los tres pasos,** que en la práctica se entrelazan:

1. Generar expresiones **equivalentes**, con reglas.
2. **Anotarlas** con algoritmos para obtener planes.
3. **Estimar** el coste de cada plan y elegir.

✏️ Ejemplo: *nombres y motivos de cita de los loros*.

- Forma ingenua: Π(σ<sub>especie='loro'</sub>(mascota ⋈ cita)). Une 20 000 citas y luego tira casi todas.
- Forma mejor: Π(σ<sub>especie='loro'</sub>(mascota) ⋈ cita). Filtra antes y une muy pocas.

Para ver el plan elegido: `explain consulta` en PostgreSQL; otros sistemas tienen órdenes similares. El coste que muestran está en unidades internas, no en segundos. PostgreSQL da dos cifras: el coste hasta la primera fila y el coste total. En Oracle es `explain plan for`; en SQL Server, `set showplan_text on`.

## 📘 13.2 Transformación de expresiones relacionales (p. 290)

Dos expresiones son **equivalentes** si dan las mismas tuplas en **toda** base de datos válida. El orden de las tuplas no cuenta. En SQL se exige lo mismo con multiconjuntos.

| N.º | Regla | En palabras |
|---|---|---|
| 1 | σ<sub>a∧b</sub>(E) = σ<sub>a</sub>(σ<sub>b</sub>(E)) | Un `and` se puede partir |
| 2 | σ<sub>a</sub>(σ<sub>b</sub>(E)) = σ<sub>b</sub>(σ<sub>a</sub>(E)) | El orden de los filtros da igual |
| 3 | Π<sub>L1</sub>(Π<sub>L2</sub>(E)) = Π<sub>L1</sub>(E) | Solo cuenta la última proyección |
| 4 | σ<sub>θ</sub>(E₁ × E₂) = E₁ ⋈<sub>θ</sub> E₂ | Producto + filtro = reunión |
| 5 | E₁ ⋈ E₂ = E₂ ⋈ E₁ | La reunión es conmutativa |
| 6 | (E₁ ⋈ E₂) ⋈ E₃ = E₁ ⋈ (E₂ ⋈ E₃) | Y asociativa |
| **7** | σ<sub>θ</sub>(E₁ ⋈ E₂) = σ<sub>θ</sub>(E₁) ⋈ E₂, si θ solo usa E₁ | **Filtrar antes de reunir** |
| **8** | Π(E₁ ⋈ E₂) = Π(Π(E₁) ⋈ Π(E₂)) | **Quitar columnas antes de reunir**, conservando las de la reunión |
| 9 | E₁ ∪ E₂ = E₂ ∪ E₁; igual con ∩ | La diferencia **no** es conmutativa |
| 10 | ∪ e ∩ son asociativas | |
| 11 | σ(E₁ − E₂) = σ(E₁) − σ(E₂) | También con ∪ e ∩. Además, σ(E₁ − E₂) = σ(E₁) − E₂; vale con ∩, pero no con ∪ |
| 12 | Π(E₁ ∪ E₂) = Π(E₁) ∪ Π(E₂) | Con ∪; no con − ni ∩ |

**Las mismas reglas con más detalle** (la tabla las simplifica):

| Regla | Forma completa |
|---|---|
| 4b | σ<sub>θ1</sub>(E₁ ⋈<sub>θ2</sub> E₂) = E₁ ⋈<sub>θ1∧θ2</sub> E₂ |
| 5 | Vale también para reuniones zeta; solo cambia el orden de las columnas |
| 6b | (E₁ ⋈<sub>θ1</sub> E₂) ⋈<sub>θ2∧θ3</sub> E₃ = E₁ ⋈<sub>θ1∧θ3</sub> (E₂ ⋈<sub>θ2</sub> E₃), si θ2 solo usa atributos de E₂ y E₃ |
| 7b | σ<sub>θ1∧θ2</sub>(E₁ ⋈ E₂) = σ<sub>θ1</sub>(E₁) ⋈ σ<sub>θ2</sub>(E₂), si θ1 solo usa E₁ y θ2 solo usa E₂. Se deduce de la 1 y la 7a |
| 8a | Π<sub>L1∪L2</sub>(E₁ ⋈<sub>θ</sub> E₂) = Π<sub>L1</sub>(E₁) ⋈<sub>θ</sub> Π<sub>L2</sub>(E₂), si θ solo usa atributos de L1 ∪ L2 |
| 8b | Si θ usa además L3 (de E₁) y L4 (de E₂): Π<sub>L1∪L2</sub>(Π<sub>L1∪L3</sub>(E₁) ⋈<sub>θ</sub> Π<sub>L2∪L4</sub>(E₂)) |

- La 6 en reuniones zeta exige que cada condición solo use atributos ya disponibles.
- Una regla dice que dos formas son iguales, **no cuál es mejor**.
- Un conjunto de reglas es **mínimo** si ninguna se deduce de las demás.

### Usar varias reglas

✏️ *Loros con cita en abril:* σ<sub>especie='loro' ∧ mes=4</sub>(mascota ⋈ cita)

1. Regla 1: separar las dos condiciones.
2. Regla 7: enviar cada una a su tabla.

Resultado: σ<sub>especie='loro'</sub>(mascota) ⋈ σ<sub>mes=4</sub>(cita)

### El orden de las reuniones

Todos los órdenes dan lo mismo, pero no cuestan lo mismo: interesa que los **resultados intermedios sean pequeños**.

✏️ Para *dueños de Toledo con las citas de sus mascotas*, dueno ⋈ mascota ⋈ cita:

- σ(dueno) ⋈ mascota primero: pocas filas, y luego se añaden las citas. Bien.
- mascota ⋈ cita primero: 20 000 filas intermedias. Mal.
- σ(dueno) ⋈ cita primero: no comparten atributos, así que es un **producto cartesiano**. Pésimo.

### Enumerarlas todas

Se aplican las reglas hasta que no sale nada nuevo. Es muy costoso, así que se **comparten las subexpresiones** iguales y se descarta lo que ya resulta caro.

```
conjunto = {expresión original}
repetir:
    para cada expresión del conjunto y cada regla:
        si la regla encaja en alguna subexpresión, transformarla
        y añadir el resultado si no estaba
hasta que no aparezca ninguna nueva
```

## 📘 13.3 Estimación de las estadísticas de los resultados (p. 293)

Para estimar costes hay que adivinar cuántas filas saldrán de cada operación. Son aproximaciones: el plan elegido puede no ser el óptimo real, pero suele estar cerca.

### Lo que guarda el catálogo

| Símbolo | Significado |
|---|---|
| n<sub>r</sub> | Número de tuplas |
| b<sub>r</sub> | Número de bloques |
| l<sub>r</sub> | Bytes por tupla |
| f<sub>r</sub> | Factor de bloques: tuplas por bloque; b<sub>r</sub> = ⌈n<sub>r</sub>/f<sub>r</sub>⌉ |
| **V(A, r)** | Valores distintos de A en r |

Si A es clave, V(A, r) = n<sub>r</sub>. También se guardan datos de los índices, como su altura.

**Histogramas:** dividen los valores en intervalos y anotan cuántas tuplas hay en cada uno. Evitan suponer que todo está repartido por igual.

- **Equianchura:** intervalos del mismo tamaño.
- **Equiprofundidad:** intervalos con el mismo número de tuplas.

Las estadísticas se obtienen de una **muestra aleatoria** y no se actualizan con cada cambio, porque sería caro. Si están anticuadas, el optimizador elige mal; `analyze` las recalcula en Oracle y PostgreSQL, y `runstats` en DB2. Algunos sistemas lo hacen solos cuando detectan muchos cambios.

### Selección

✏️ Los números de la columna «Ejemplo» son míos; las fórmulas, del libro. Se usa `mascota`: n = 4 000, V(especie) = 8.

| Condición | Estimación | Ejemplo |
|---|---|---|
| A = v | n / V(A, r) | 4 000 / 8 = 500 |
| A = v, siendo A clave | 1 como máximo | |
| A ≤ v | n · (v − mín)/(máx − mín) | peso de 0 a 50, ≤ 10: 800 |
| A ≤ v, con v desconocido | n / 2 | 2 000 |
| **and** | n · (s₁/n) · (s₂/n) · ... | |
| **or** | n · (1 − (1 − s₁/n)(1 − s₂/n)...) | |
| **not** | n − s | |

**Selectividad** es la fracción que cumple la condición, s/n.

Matices:

- En A ≤ v, si *v* es menor que el mínimo el resultado es 0, y si es mayor o igual que el máximo, n.
- Con histograma se aplica la fórmula solo al intervalo donde cae *v*, y se acierta más.
- En `not`, si hay nulos hay que restar también las tuplas cuya condición da *desconocido*.

✏️ Con selectividades de 1/8 y 1/4:

- `and`: 4 000 · 1/8 · 1/4 = **125**
- `or`: 4 000 · (1 − 7/8 · 3/4) = **1 375**

Se supone que los valores están repartidos **uniformemente** y que las condiciones son **independientes**. ✏️ En la vida real pueden fallar: `especie = 'gato'` y `peso < 8` están muy relacionadas.

### Reunión

| Atributos comunes | Tamaño de r ⋈ s |
|---|---|
| Ninguno | n<sub>r</sub> · n<sub>s</sub> (producto) |
| Son **clave** de r | Como mucho n<sub>s</sub> |
| Son **clave externa** en s hacia r | Exactamente n<sub>s</sub>, sin nulos |
| No son clave de ninguna | El **menor** de n<sub>r</sub>·n<sub>s</sub>/V(A, s) y n<sub>r</sub>·n<sub>s</sub>/V(A, r) |

- ✏️ mascota ⋈ cita: `cita.id_mascota` es clave externa → **20 000**.
- ✏️ r con 4 000 tuplas y V = 100; s con 1 000 y V = 50: mín(80 000, 40 000) = **40 000**. Truco: se divide por el V **mayor**.

**¿Por qué el mínimo de las dos estimaciones?** Si V(A, r) y V(A, s) son distintos, seguramente hay tuplas sin pareja, y la cifra menor suele acercarse más.

- El producto r × s tiene n<sub>r</sub> · n<sub>s</sub> tuplas, y cada una ocupa l<sub>r</sub> + l<sub>s</sub> bytes.
- Una **reunión zeta** se estima como una selección sobre el producto: σ<sub>θ</sub>(r × s).
- Con histogramas sobre los mismos intervalos, se estima intervalo a intervalo y se suma.

### Otras operaciones

| Operación | Estimación |
|---|---|
| Π<sub>A</sub>(r) | V(A, r) |
| Agrupar por A | V(A, r) |
| r ∪ s | n<sub>r</sub> + n<sub>s</sub> (cota superior) |
| r ∩ s | mín(n<sub>r</sub>, n<sub>s</sub>) |
| r − s | n<sub>r</sub> |
| r ⟕ s | tamaño de la reunión + n<sub>r</sub> |
| r ⟗ s | tamaño de la reunión + n<sub>r</sub> + n<sub>s</sub> |

Si las operaciones de conjuntos son sobre la misma tabla, es mejor tratarlas como `or`, `and` o `not`.

### Valores distintos tras una operación

- Si la condición fija A = 3, queda 1 valor. Si admite una lista, tantos como valores tenga.
- Con comparaciones, V(A, r) · selectividad.
- En los demás casos, mín(V(A, r), tamaño del resultado).
- En una reunión, si A viene solo de r: mín(V(A, r), tamaño de la reunión).
- Si A mezcla atributos de ambas, A1 de *r* y A2 de *s*: mín(V(A1, r) · V(A2 − A1, s), V(A1 − A2, r) · V(A2, s), tamaño de la reunión).

- Al agrupar, para `sum`, `count` y `avg` se puede suponer que todos los resultados son distintos; para `min` y `max`, mín(V(A, r), V(G, r)), con G los atributos de agrupación.

## 📘 13.4 Elección de los planes de evaluación (p. 297)

### Según el coste, con programación dinámica

El número de órdenes de reunión posibles es **(2(n−1))! / (n−1)!**:

| Relaciones | Órdenes |
|---|---|
| 3 | 12 |
| 4 | 120 |
| 5 | 1 680 |
| 7 | 665 280 |
| 10 | Más de 17 600 millones |

No hace falta mirarlos todos. Si ya sabes la mejor manera de unir {a, b, c}, la reutilizas al añadir *d*. Eso es la **programación dinámica**: calcular una vez el mejor plan de cada **subconjunto** y guardarlo.

```
mejor(S):
    si ya está calculado, devolverlo
    si S tiene una sola relación: la mejor forma de leerla
    si no: para cada división de S en dos partes S1 y S2
               coste = mejor(S1) + mejor(S2) + mejor algoritmo para unirlas
           guardar el mínimo
```

Coste: O(3ⁿ). Con 10 relaciones son unas 59 000 combinaciones en lugar de miles de millones.

**Orden interesante:** un plan intermedio algo más caro que deja los datos **ordenados** puede salir a cuenta si después viene una mezcla o un `order by`. Por eso se guarda el mejor plan para cada subconjunto **y para cada orden interesante**.

Se guardan como mucho 2ⁿ subconjuntos (1 024 con n = 10), así que también se ahorra memoria.

### Según el coste, con reglas de equivalencia

Más general: sirve también para agregaciones, reuniones externas o subconsultas. Se añaden **reglas físicas**, que convierten una operación lógica en un algoritmo. Para que sea viable hace falta compartir subexpresiones, detectar duplicados, recordar lo ya optimizado (**memoización**) y podar lo caro. Es el enfoque de Volcano y de SQL Server.

### Heurísticas

Reglas prácticas que reducen el trabajo de optimizar:

1. **Hacer las selecciones cuanto antes.**
2. **Hacer las proyecciones cuanto antes,** en general después de las selecciones.
3. **Evitar productos cartesianos.**

**No son infalibles.** Si *r* es diminuta y *s*, enorme, con índice en el atributo de reunión pero no en el del filtro, filtrar *s* primero obliga a leerla entera. Sería mejor reunir usando el índice y filtrar después.

**Árboles en profundidad por la izquierda:** el operando derecho de cada reunión es siempre una tabla almacenada, nunca un resultado intermedio.

```
        ⋈                    ⋈
       / \                  / \
      ⋈   r4              ⋈     ⋈
     / \                 / \   / \
    ⋈   r3             r1  r2 r3  r4
   / \
 r1   r2
  por la izquierda        no lo es
```

- Van bien con el encauzamiento, porque solo se encauza una entrada.
- Hay n! en vez de (2(n−1))!/(n−1)!, y con programación dinámica el coste es O(n · 2ⁿ).
- Es lo que hacía System R.
- Cuando hay subconsultas anidadas u operaciones de conjuntos, muchos sistemas optimizan **cada bloque de la consulta por separado** y después combinan los planes.

**Otra heurística,** usada por algunas versiones de Oracle: construir n planes, cada uno empezando por una relación distinta y añadiendo siempre la «mejor» siguiente, y quedarse con el mejor de los n.

**Otras ideas:** poner un **presupuesto** de tiempo a la optimización y guardar los planes en una **caché de planes** para consultas que solo cambian en las constantes.

### Subconsultas anidadas ** (p. 300)

✏️ *Ejemplo adaptado del libro a la clínica:*

```sql
select nombre_m from mascota as m
where exists (select * from cita as c
              where c.id_mascota = m.id_mascota and c.motivo = 'vacuna');
```

Ejecutada tal cual (**evaluación correlacionada**), lanza la subconsulta una vez por mascota: lentísimo. El optimizador intenta la **descorrelación**, que la transforma en una reunión:

✏️ *Ejemplo adaptado del libro a la clínica:*

```sql
with vacunadas as (select distinct id_mascota from cita where motivo = 'vacuna')
select nombre_m
from mascota as m join vacunadas as v on v.id_mascota = m.id_mascota;
```

El `distinct` es imprescindible: sin él, una mascota con dos vacunas saldría dos veces. Es más difícil con agregaciones o `not exists`, y no siempre se consigue. Consejo: evita subconsultas correlacionadas complejas si puedes.

## 📘 13.5 Vistas materializadas ** (p. 301)

Una vista materializada **guarda su resultado**. La consulta es rápida, pero hay que mantenerla al día.

**¿Quién la mantiene?** Se puede hacer a mano en cada programa (es fácil olvidarse), con **disparadores** o, lo mejor, dejar que lo haga el propio sistema.

- **Mantenimiento inmediato:** en la misma transacción.
- **Diferido:** más tarde; mientras tanto puede quedar desfasada.
- **Incremental:** aplicar solo los cambios (el **diferencial**), sin recalcularlo todo.

Una actualización se trata como un borrado seguido de una inserción. Con i<sub>r</sub> = tuplas insertadas y d<sub>r</sub> = borradas:

| Vista | Al insertar | Al borrar |
|---|---|---|
| r ⋈ s | Añadir i<sub>r</sub> ⋈ s | Quitar d<sub>r</sub> ⋈ s |
| σ(r) | Añadir σ(i<sub>r</sub>) | Quitar σ(d<sub>r</sub>) |
| Π<sub>A</sub>(r) | Sumar 1 al **contador** del valor | Restar 1; si llega a 0, quitarlo |
| `count` | +1 al grupo | −1; si llega a 0, quitar el grupo |
| `sum` | Sumar | Restar; hace falta también el contador |
| `avg` | No basta con la media antigua: guardar suma y contador, y dividir | Igual |
| `min`, `max` | Fácil | **Caro**: si se borra el mínimo, hay que buscar otro |
| r ∩ s | Añadir si está en s | Quitar si estaba |

Las reuniones externas se tratan como la reunión, vigilando además las tuplas que dejan de tener pareja o la consiguen. En una expresión compleja se calcula el diferencial de cada subexpresión, de abajo arriba.

✏️ *(Notación propia.)* Para una expresión E₁ ⋈ E₂, si en E₁ aparecen las tuplas nuevas D₁, basta añadir D₁ ⋈ E₂.

**¿Por qué contar en la proyección?** Si «Toledo» procede de dos dueños y borras uno, Toledo debe seguir ahí.

**¿Y en la suma?** Una suma de 0 no significa que el grupo esté vacío.

**Uso por el optimizador:**

- Puede **reescribir** una consulta para aprovechar la vista, aunque el usuario no la mencione.
- O al contrario: sustituir la vista por su definición si las tablas originales tienen índices mejores.

**¿Qué vistas e índices crear?** Depende de la **carga de trabajo**, el conjunto típico de consultas y actualizaciones. Los sistemas comerciales incluyen asistentes que lo recomiendan.

## 📘 13.6 Temas avanzados de optimización de consultas ** (p. 303)

| Técnica | Idea |
|---|---|
| **Primeros K** (*top-K*) | Si solo se piden 10 filas, evitar calcular y ordenar todo |
| **Minimización de reuniones** | Quitar reuniones que no aportan: `cita ⋈ mascota` sobra si solo se usan columnas de `cita` y la clave externa no admite nulos |
| **Optimización de actualizaciones** | Evitar el problema de Halloween; juntar los cambios y aplicarlos a cada índice ya ordenados |
| **Consultas múltiples** | Calcular una sola vez las partes comunes; **exploración compartida** de una tabla grande |
| **Paramétrica** | Guardar varios planes y elegir según el valor del parámetro |

**Problema de Halloween** (✏️ caso contado con mis palabras): subes un 10 % los sueldos recorriendo el índice por sueldo. La tupla modificada avanza en el índice, te la vuelves a encontrar y la subes otra vez. Solución: primero localizar todas las afectadas y después modificarlas. Solo ocurre si la actualización altera el índice que se recorre.

## ✏️ Errores frecuentes

- Dar por hecho que la selección temprana siempre conviene.
- Pasar un filtro a una tabla que no tiene ese atributo.
- Eliminar en una proyección temprana la columna que hace falta para reunir.
- Dividir por el V menor en la reunión: se divide por el **mayor**.
- Creer que el optimizador conoce los tamaños reales: solo los estima.

## ✏️ Preguntas de repaso

1. Mejora: Π<sub>nombre_m</sub>(σ<sub>ciudad='Toledo' ∧ peso>20</sub>(dueno ⋈ mascota)).
2. n = 10 000, V(A) = 50, V(B) = 20. Estima A = 1 ∧ B = 2, y A = 1 ∨ B = 2.
3. r (2 000 tuplas, V(A) = 40) y s (500, V(A) = 100). A no es clave. Tamaño de r ⋈ s.
4. ¿Por qué se guarda más de un plan por subconjunto?
5. ¿Cuántos órdenes en profundidad por la izquierda hay con 5 relaciones?
6. Una vista materializa `max(peso)` por especie. Se borra la mascota más pesada de su especie. ¿Qué pasa?
7. ¿Qué se gana con la descorrelación?

<details>
<summary>Respuestas</summary>

1. Π<sub>nombre_m</sub>(Π<sub>id_dueno</sub>(σ<sub>ciudad='Toledo'</sub>(dueno)) ⋈ Π<sub>id_dueno, nombre_m</sub>(σ<sub>peso>20</sub>(mascota))).
2. 10 000/(50 · 20) = 10; 10 000 · (1 − 0,98 · 0,95) = 690.
3. 2 000 · 500 / 100 = 10 000.
4. Por los órdenes interesantes: uno más caro pero ordenado puede abaratar el resto.
5. 5! = 120.
6. Hay que volver a examinar las demás mascotas de la especie para hallar el nuevo máximo.
7. Sustituir una ejecución por cada tupla exterior por una sola reunión eficiente.

</details>

Los ejercicios del libro empiezan en la p. 306.
