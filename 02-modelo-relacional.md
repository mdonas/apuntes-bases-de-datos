# Capítulo 2. Introducción al modelo relacional

> Apuntes propios de estudio basados en el capítulo 2 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** todo se guarda en tablas, las claves identifican y conectan las filas, y consultar consiste en transformar unas tablas en otras.

Sigo con la **clínica veterinaria** del capítulo 1:

**dueno**

| <u>id_dueno</u> | nombre | ciudad |
|---|---|---|
| 10 | Marta | Toledo |
| 11 | Iker | Bilbao |
| 12 | Sara | Toledo |

**mascota**

| <u>id_mascota</u> | nombre_m | especie | peso | id_dueno |
|---|---|---|---|---|
| 1 | Nala | gato | 4 | 10 |
| 2 | Tor | perro | 28 | 11 |
| 3 | Kiwi | loro | 1 | 10 |

## 2.1 Estructura (p. 38)

El modelo relacional triunfó por ser **sencillo**: el programador trabaja con tablas y se olvida del almacenamiento.

| Término formal | En la práctica |
|---|---|
| **Relación** | Tabla |
| **Tupla** | Fila |
| **Atributo** | Columna |
| **Ejemplar de relación** | Las filas que hay ahora mismo |
| **Dominio** | Valores permitidos en una columna |

**¿Por qué «relación»?** En matemáticas, una relación es un conjunto de tuplas, y una tupla es una lista de valores. Cada fila relaciona sus valores entre sí: la primera une 1, Nala, gato, 4 y 10.

**El orden de las filas no importa**, porque una relación es un conjunto. Dos tablas con las mismas filas en distinto orden son la misma relación.

### Dominios atómicos

Un dominio es **atómico** si sus valores se tratan como indivisibles. Lo decisivo es **cómo se usan**, no su aspecto:

- Una columna con varios teléfonos no es atómica.
- Un solo teléfono es atómico si siempre lo usas entero.
- Ese mismo teléfono deja de serlo si lo troceas para sacar el prefijo.

### Valores nulos

`null` significa que el valor **se desconoce o no existe**. Un dueño con teléfono nulo puede no tenerlo o no haberlo dicho. Los nulos complican consultas y actualizaciones, por lo que conviene evitarlos.

## 2.2 Esquema (p. 39)

| | Diseño | Contenido actual |
|---|---|---|
| Una tabla | Esquema de la relación | Ejemplar de la relación |
| Toda la base | Esquema de la base de datos | Ejemplar de la base de datos |
| En programación | Tipo | Valor de una variable |

El esquema se escribe con el nombre y los atributos:

```
dueno   (id_dueno, nombre, ciudad)
mascota (id_mascota, nombre_m, especie, peso, id_dueno)
```

A menudo se usa el mismo nombre para el esquema y para el ejemplar; el contexto lo aclara.

**Los atributos compartidos conectan tablas.** Para saber qué mascotas son de Toledo: buscas en `dueno` los de Toledo (10 y 12) y luego, en `mascota`, las filas con esos valores (Nala y Kiwi).

### La universidad del libro (p. 40-42)

Conviene tener a mano para qué sirve cada tabla:

| Tabla | Qué representa |
|---|---|
| `departamento`, `profesor`, `estudiante`, `aula` | Lo que indica su nombre |
| `asignatura` | La materia en abstracto |
| `sección` | Una impartición concreta de la asignatura en un semestre y año |
| `enseña` | Qué profesor da qué sección |
| `matrícula` | Qué estudiante cursa qué sección, y su nota |
| `tutor` | Qué profesor tutoriza a qué estudiante |
| `prerreq` | Qué asignatura exige haber cursado otra |
| `franja_horaria` | Días y horas de clase |

La distinción clave es **asignatura frente a sección**, como la diferencia entre una película y cada una de sus sesiones.

## 2.3 Claves (p. 40)

No puede haber dos filas iguales en todos sus atributos, así que hace falta una forma de distinguirlas.

| Clave | Definición | En `mascota` |
|---|---|---|
| **Superclave** | Atributos que identifican cada fila, aunque sobre alguno | {id_mascota}, {id_mascota, especie} |
| **Candidata** | Superclave mínima: si quitas algo, deja de identificar | {id_mascota} |
| **Primaria** | La candidata que elige el diseñador | id_mascota |

Expresado formalmente: K es superclave si dos tuplas distintas nunca coinciden en todos los atributos de K.

**Mínima no significa la más corta**, sino que no le sobra nada. Puede haber varias candidatas de distinto tamaño. Si además hubiera un número de microchip obligatorio y único, {microchip} sería otra candidata.

**La clave es una regla del mundo real, no una casualidad de los datos.** Que hoy no haya dos mascotas llamadas Nala no convierte el nombre en clave: mañana puede llegar otra.

**Cómo elegir una buena clave primaria:**

- Que sus valores no cambien nunca, o casi nunca. Una dirección es mala elección.
- Que no dependa de un dato que alguien pueda no tener.
- Si no hay nada adecuado, se crea un identificador propio.
- Atención si se fusionan dos empresas: sus identificadores pueden coincidir.

Por convenio, la clave primaria va al principio y **subrayada**.

### Clave externa

Atributo de una tabla que apunta a la **clave primaria** de otra.

- `mascota.id_dueno` es clave externa hacia `dueno`.
- `mascota` es la relación **referenciante**; `dueno`, la **referenciada**.

Qué operaciones la incumplirían:

| Operación | ¿Problema? |
|---|---|
| Insertar una mascota con dueño 99 | Sí, no existe |
| Borrar a Marta | Sí, Nala y Kiwi quedarían huérfanas |
| Borrar a Sara | No, no tiene mascotas |
| Borrar a Tor | No, nadie apunta a esa fila |

### Integridad referencial

Es la idea general: ciertos valores de una tabla deben aparecer en otra. **La clave externa es el caso en que se apunta a una clave primaria.**

Ejemplo de la diferencia: si exigimos que todo dueño tenga al menos una mascota, cada `dueno.id_dueno` debe aparecer en `mascota.id_dueno`. Es integridad referencial, pero no clave externa, porque en `mascota` ese atributo se repite y no es clave primaria. (Con esa regla, Sara no podría estar en la tabla.)

## 2.4 Diagramas de esquema (p. 42)

Dibujan las tablas y sus conexiones:

- Cada tabla es un recuadro con sus atributos.
- La clave primaria va subrayada.
- Una flecha va de la clave externa a la clave primaria a la que apunta.

```
+--------------+          +------------+
| mascota      |          | dueno      |
+--------------+          +------------+
| id_mascota * |    +---->| id_dueno * |
| nombre_m     |    |     | nombre     |
| especie      |    |     | ciudad     |
| peso         |    |     +------------+
| id_dueno     |----+
+--------------+          * clave primaria
```

No muestran otras restricciones de integridad referencial. Tampoco son diagramas E-R, que se ven en el capítulo 7.

## 2.5 Lenguajes de consulta (p. 42)

- **Procedimentales:** indicas los pasos. Ejemplo: **álgebra relacional**.
- **No procedimentales:** describes el resultado. Ejemplos: **cálculo relacional de tuplas** y **de dominios**.

Son lenguajes «puros»: teóricos y concisos. Los comerciales, como SQL, mezclan ambos enfoques y añaden comodidades. Se detallan en el capítulo 6.

## 2.6 Operaciones relacionales (p. 42)

**Propiedad fundamental:** reciben una o dos relaciones y **devuelven otra relación**. Por eso se pueden encadenar, igual que en (3 + 2) × 4.

| Operación | Símbolo | Qué hace |
|---|---|---|
| **Selección** | σ | Elige **filas** que cumplen una condición |
| **Proyección** | Π | Elige **columnas** |
| **Reunión natural** | ⋈ | Une filas que coinciden en los atributos comunes |
| **Producto cartesiano** | × | Combina todas las filas con todas |
| **Unión** | ∪ | Filas que están en una u otra tabla |
| **Intersección** | ∩ | Filas que están en ambas |
| **Diferencia** | − | Filas de la primera que no están en la segunda |

### Selección

σ<sub>peso > 3</sub>(mascota) → las filas completas de Nala y Tor.

### Proyección

Π<sub>nombre_m, especie</sub>(mascota) → todas las filas, solo con esas dos columnas.

**Duplicados:** Π<sub>ciudad</sub>(dueno) da {Toledo, Bilbao}. En teoría, Toledo aparece una vez porque es un conjunto. En la práctica, muchos lenguajes conservan los repetidos, porque eliminarlos cuesta tiempo.

### Reunión natural

mascota ⋈ dueno (coinciden en `id_dueno`):

| id_mascota | nombre_m | especie | peso | id_dueno | nombre | ciudad |
|---|---|---|---|---|---|---|
| 1 | Nala | gato | 4 | 10 | Marta | Toledo |
| 2 | Tor | perro | 28 | 11 | Iker | Bilbao |
| 3 | Kiwi | loro | 1 | 10 | Marta | Toledo |

Sara desaparece porque no tiene ninguna mascota con la que emparejarse.

La reunión natural usa **todos** los atributos con el mismo nombre. Por eso la columna de `mascota` se llama `nombre_m`: si se llamara `nombre`, exigiría también que la mascota y su dueño se llamasen igual.

### Producto cartesiano

mascota × dueno da 3 × 3 = **9 filas**, tengan sentido o no. Para quedarte con las parejas correctas, añades una selección:

σ<sub>mascota.id_dueno = dueno.id_dueno</sub>(mascota × dueno)

Son las mismas parejas que con la reunión, aunque aquí `id_dueno` aparece dos veces.

### Operaciones de conjuntos

Las dos tablas deben tener **estructura compatible**. Se pueden unir los nombres de dueños y de veterinarios, pero no una tabla de dos columnas con otra de tres.

### Encadenar operaciones

*Nombre de las mascotas que pesan más de 3 kg y viven en Toledo:*

Π<sub>nombre_m</sub>(σ<sub>peso > 3 ∧ ciudad = 'Toledo'</sub>(mascota ⋈ dueno)) → **Nala**

Se lee de dentro afuera: unir, filtrar filas, elegir columnas.

**El orden puede importar.** Si proyectas solo `nombre_m` antes de filtrar por peso, la columna `peso` ya no existe y el filtro es imposible.

### Modificar datos

Además de consultar, se pueden insertar, borrar y cambiar tuplas, y también crear o eliminar relaciones completas. Se ve con SQL en los temas 3 a 5.

## Errores frecuentes

- Confundir **selección** (filas) con `select` de SQL, que en realidad elige columnas, como la proyección.
- Decir que toda superclave es candidata. Es al revés: toda candidata es superclave.
- Pensar que una clave solo puede tener un atributo. En `sección` hacen falta cuatro: asignatura, sección, semestre y año.
- Deducir claves mirando los datos actuales.
- Olvidar que la reunión natural descarta las filas sin pareja.

## Preguntas de repaso

1. ¿Es {id_mascota, nombre_m} superclave? ¿Y candidata?
2. `cita(id_mascota, fecha, hora, motivo)`: una mascota puede tener varias citas, pero no dos en la misma fecha y hora. ¿Qué clave primaria pondrías?
3. ¿Cuántas filas tiene el producto cartesiano de una tabla de 50 y otra de 20?
4. Escribe en álgebra: ciudades de los dueños de perros.
5. ¿Por qué borrar una mascota no incumple la clave externa de `mascota` hacia `dueno`?
6. ¿Una dirección postal es atómica?
7. ¿Qué diferencia hay entre relación y esquema de relación?

<details>
<summary>Respuestas</summary>

1. Es superclave, pero no candidata, porque `nombre_m` sobra.
2. {id_mascota, fecha, hora}.
3. 1000.
4. Π<sub>ciudad</sub>(σ<sub>especie = 'perro'</sub>(mascota ⋈ dueno)) → Bilbao.
5. Porque `mascota` es la referenciante: al borrar una fila suya desaparece la referencia, no el destino.
6. Depende del uso: sí, si siempre se maneja entera; no, si se extraen la calle o el código postal.
7. El esquema es la estructura; la relación, o su ejemplar, son las filas concretas.

</details>

Los ejercicios del propio libro están en las p. 44-45.
