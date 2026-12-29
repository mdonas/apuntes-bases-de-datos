# Capítulo 6. Lenguajes formales de consulta relacional

> Apuntes propios de estudio basados en el capítulo 6 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** hay tres lenguajes teóricos para consultar tablas; el álgebra dice *cómo* obtener el resultado y los dos cálculos dicen *qué* condición cumple, pero los tres pueden expresar las mismas consultas.

| Lenguaje | Estilo | Las variables representan | Inspira |
|---|---|---|---|
| Álgebra relacional | Procedimental | (no usa variables) | SQL |
| Cálculo de tuplas | Declarativo | Filas enteras | SQL |
| Cálculo de dominios | Declarativo | Valores sueltos | QBE |

Datos de ejemplo: los del [capítulo 3](03-introduccion-sql.md). Abreviaré `veterinario(id_vet, nombre, area, sueldo)`, `mascota(id_mascota, nombre_m, especie, peso, id_dueno)`, `dueno(id_dueno, nombre, ciudad)` y `cita(id_mascota, fecha, hora, id_vet, motivo, precio)`.

## 6.1 Álgebra relacional (p. 116)

### Las seis operaciones fundamentales

| Operación | Símbolo | Entradas | Hace |
|---|---|---|---|
| Selección | σ | 1 | Filtra filas |
| Proyección | Π | 1 | Elige columnas y elimina duplicados |
| Renombramiento | ρ | 1 | Da nombre al resultado o a sus columnas |
| Unión | ∪ | 2 | Filas de una u otra |
| Diferencia | − | 2 | Filas de la primera que no están en la segunda |
| Producto cartesiano | × | 2 | Todas las combinaciones |

**Todo devuelve una relación**, y por eso las operaciones se encajan unas dentro de otras.

**Selección.** Admite =, ≠, <, ≤, >, ≥, y también ∧ (y), ∨ (o), ¬ (no). Puede comparar dos columnas entre sí.

σ<sub>area = 'cirugia' ∧ sueldo > 2500</sub>(veterinario) → la fila de Ada

> La «selección» del álgebra es el `where` de SQL. El `select` de SQL es la proyección. Es una coincidencia de nombres desafortunada.

**Proyección y composición.** Nombres de los cirujanos:

Π<sub>nombre</sub>(σ<sub>area = 'cirugia'</sub>(veterinario)) → Ada, Blas

**Unión y diferencia.** Las relaciones deben ser **compatibles**: mismo número de atributos y dominios iguales, posición por posición.

Mascotas sin ninguna cita:

Π<sub>id_mascota</sub>(mascota) − Π<sub>id_mascota</sub>(cita) → 4 (Lola)

**Producto cartesiano.** Con *n* y *m* filas da *n · m*. Los atributos repetidos se distinguen con el nombre de la tabla. Solo es útil si luego se filtra:

Π<sub>nombre_m, nombre</sub>(σ<sub>mascota.id_dueno = dueno.id_dueno</sub>(mascota × dueno))

**Una consulta, varias formas.** Filtrar antes o después del producto puede dar el mismo resultado. Son expresiones **equivalentes**, aunque una cueste mucho menos. En eso se basa el optimizador (tema 13).

**Renombramiento.** ρ<sub>x</sub>(E) llama *x* al resultado de E, y ρ<sub>x(A, B)</sub>(E) cambia además los nombres de sus columnas. Es imprescindible para combinar una tabla consigo misma.

### Ejemplo clásico: el máximo sin función de máximo

La idea es quitar todos los sueldos que **no** son el máximo.

1. Sueldos superados por algún otro:

   Π<sub>veterinario.sueldo</sub>(σ<sub>veterinario.sueldo < d.sueldo</sub>(veterinario × ρ<sub>d</sub>(veterinario))) → 2600, 2400, 2000, 1800

2. Todos menos esos:

   Π<sub>sueldo</sub>(veterinario) − (paso 1) → **3000**

También existe una notación por posición (\$1, \$2...), pero se lee peor.

### Definición formal (p. 121)

Una expresión del álgebra es una relación de la base, una relación constante escrita entre llaves, o cualquier combinación de expresiones mediante las seis operaciones.

### Operaciones adicionales

No aportan capacidad nueva, solo comodidad: todas se pueden escribir con las fundamentales.

| Operación | Símbolo | Equivale a |
|---|---|---|
| Intersección | ∩ | r − (r − s) |
| Reunión natural | ⋈ | Producto + selección de iguales + proyección |
| Reunión zeta | ⋈<sub>θ</sub> | σ<sub>θ</sub>(r × s) |
| Asignación | ← | Dar nombre a un paso intermedio |
| Reuniones externas | ⟕ ⟖ ⟗ | Reunión + filas sin pareja con nulos |

**Reunión natural:**

- Si las tablas **no comparten atributos**, equivale al producto cartesiano.
- Es **asociativa**: (a ⋈ b) ⋈ c = a ⋈ (b ⋈ c).

Motivos de las citas de las mascotas de Marta:

Π<sub>nombre_m, motivo</sub>(σ<sub>nombre = 'Marta'</sub>(dueno ⋈ mascota ⋈ cita))

**Asignación,** para escribir por pasos:

```
gatos     ← σ especie = 'gato' (mascota)
con_dueno ← gatos ⋈ dueno
resultado ← Π nombre_m, nombre (con_dueno)
```

**Reuniones externas.** dueno ⟕ mascota conserva a Sara con nulos. La externa izquierda se puede escribir así:

(r ⋈ s) ∪ ((r − Π<sub>R</sub>(r ⋈ s)) × {(null, ..., null)})

Es decir, las parejas más las filas de *r* que no encontraron ninguna, completadas con nulos.

### Álgebra extendida (p. 123)

Estas dos **sí añaden capacidad**: no pueden expresarse con las básicas.

**Proyección generalizada:** permite cálculos.

Π<sub>nombre, sueldo * 12</sub>(veterinario)

**Agregación,** con el símbolo 𝒢:

<sub>area</sub> 𝒢 <sub>average(sueldo)</sub>(veterinario)

- A la izquierda, por qué se agrupa. Si no hay nada, toda la relación forma un grupo.
- A la derecha, qué se calcula: sum, average, count, min, max.
- `count-distinct` cuenta sin repetidos.

La agregación trabaja sobre **multiconjuntos**, donde los repetidos cuentan. Si no fuera así, dos sueldos iguales se sumarían una sola vez.

### Multiconjuntos y SQL

SQL conserva duplicados, así que su álgebra también es de multiconjuntos:

- La selección conserva las copias que cumplen la condición.
- La proyección no elimina repetidos.
- En el producto, las copias se multiplican: 2 de una y 3 de otra dan 6.

**Traducción de SQL a álgebra:**

| SQL | Álgebra |
|---|---|
| `select A from r, s where P` | Π<sub>A</sub>(σ<sub>P</sub>(r × s)) |
| `select A, sum(B) from r where P group by A` | <sub>A</sub> 𝒢 <sub>sum(B)</sub>(σ<sub>P</sub>(r)) |

Las subconsultas de `where` y `select` no tienen una traducción tan directa.

## 6.2 Cálculo relacional de tuplas (p. 126)

En lugar de pasos, se describe el resultado:

**{ t | P(t) }** → «las tuplas *t* que cumplen P»

**Vocabulario:**

| Símbolo | Se lee |
|---|---|
| t ∈ r | *t* es una fila de *r* |
| t[A] | El valor de *t* en el atributo A |
| ∃ s ∈ r (...) | Existe una fila *s* de *r* que... |
| ∀ s ∈ r (...) | Toda fila *s* de *r*... |
| ∧, ∨, ¬ | y, o, no |
| P → Q | Si P, entonces Q |

### Ejemplos

**Filas completas.** Veterinarios que ganan más de 2500:

{ t | t ∈ veterinario ∧ t[sueldo] > 2500 }

**Solo una columna.** Sus nombres:

{ t | ∃ s ∈ veterinario (t[nombre] = s[nombre] ∧ s[sueldo] > 2500) }

*t* solo tiene los atributos que se mencionan de ella; aquí, `nombre`.

**Dos tablas.** Mascotas de dueños de Bilbao:

{ t | ∃ m ∈ mascota (t[nombre_m] = m[nombre_m] ∧ ∃ d ∈ dueno (d[id_dueno] = m[id_dueno] ∧ d[ciudad] = 'Bilbao')) }

**Operaciones de conjuntos:** la unión se hace con ∨, la intersección con ∧ y la diferencia con ∧ ¬∃.

**Para todo.** Veterinarios que han atendido a todas las mascotas de Marta (dueño 10):

{ t | ∃ v ∈ veterinario (t[id_vet] = v[id_vet]) ∧ ∀ m ∈ mascota (m[id_dueno] = 10 → ∃ c ∈ cita (c[id_mascota] = m[id_mascota] ∧ c[id_vet] = t[id_vet])) }

Se lee: «para toda mascota, *si* es de Marta, *entonces* hay una cita con ese veterinario».

**Detalle sutil:** si Marta no tuviera mascotas, la condición se cumpliría para todos los veterinarios. Y la primera parte, `∃ v ∈ veterinario`, es imprescindible: sin ella valdría cualquier valor, aunque no fuera un veterinario.

### Formalidades

- Variable **ligada**: la que lleva ∃ o ∀. Variable **libre**: la que no; en el resultado final solo lo es *t*.
- Equivalencias útiles:

| Expresión | Equivale a |
|---|---|
| P ∧ Q | ¬(¬P ∨ ¬Q) |
| ∀ t ∈ r (P) | ¬∃ t ∈ r (¬P) |
| P → Q | ¬P ∨ Q |

La segunda es el motivo por el que en SQL el «para todo» se escribe con `not exists`.

### Expresiones seguras

{ t | ¬(t ∈ veterinario) } pide «todo lo que no es un veterinario»: infinitas tuplas. No es válida.

El **dominio** de una fórmula, dom(P), es el conjunto de valores que aparecen en ella o en las tablas que menciona. Una expresión es **segura** si todos los valores del resultado pertenecen a ese dominio. Así se garantiza que el resultado sea finito.

## 6.3 Cálculo relacional de dominios (p. 128)

Es la misma idea, pero con una variable para cada **valor**, no para cada fila:

**{ < x₁, x₂, ... > | P(x₁, x₂, ...) }**

**Filas completas.** Veterinarios que ganan más de 2500:

{ < i, n, a, s > | < i, n, a, s > ∈ veterinario ∧ s > 2500 }

**Una columna.** Solo sus nombres: el resto se declara con ∃:

{ < n > | ∃ i, a, s (< i, n, a, s > ∈ veterinario ∧ s > 2500) }

**Dos tablas.** Mascotas de dueños de Bilbao. Repetir la variable *d* es lo que une las tablas:

{ < n > | ∃ i, e, p, d (< i, n, e, p, d > ∈ mascota ∧ ∃ x, c (< d, x, c > ∈ dueno ∧ c = 'Bilbao')) }

**Cuidado:** en el cálculo de tuplas, ∃ s ∈ r ya limita *s* a una tabla. Aquí, ∃ s no dice de dónde sale el valor; lo limita la condición < ... > ∈ r.

### Seguridad

Además de que los resultados pertenezcan al dominio, hay que vigilar lo que está dentro de ∃ y ∀, porque obligaría a revisar infinitos valores. La expresión es segura si basta con comprobar los valores de dom(P):

- ∃ x (P): es cierta solo si algún x del dominio la cumple.
- ∀ x (P): es cierta solo si todos los x del dominio la cumplen.

## Potencia expresiva (p. 128-129)

Los tres son equivalentes:

1. Álgebra relacional **básica**.
2. Cálculo de tuplas, limitado a expresiones seguras.
3. Cálculo de dominios, limitado a expresiones seguras.

Ninguno incluye agregación; hay que añadírsela, como hace el álgebra extendida.

### La misma consulta en los cuatro lenguajes

*Nombres de los veterinarios de medicina general* (Carla y Dani):

| Lenguaje | Expresión |
|---|---|
| SQL | `select nombre from veterinario where area = 'general'` |
| Álgebra | Π<sub>nombre</sub>(σ<sub>area = 'general'</sub>(veterinario)) |
| Tuplas | { t \| ∃ v ∈ veterinario (t[nombre] = v[nombre] ∧ v[area] = 'general') } |
| Dominios | { < n > \| ∃ i, a, s (< i, n, a, s > ∈ veterinario ∧ a = 'general') } |

## La división (aparece en el ejercicio 6.4, p. 130)

r ÷ s responde a preguntas con «**todos**»: qué valores de *r* están combinados con todos los de *s*.

| atendio: vet | mascota |
|---|---|
| 3 | 1 |
| 3 | 2 |
| 4 | 2 |

Si *s* = {1, 2}, atendio ÷ s = {3}, porque el 3 ha atendido a ambas.

Se define con las básicas, quitando los candidatos a los que les falta alguna combinación:

Π<sub>vet</sub>(r) − Π<sub>vet</sub>((Π<sub>vet</sub>(r) × s) − r)

## Errores frecuentes

- Confundir σ con el `select` de SQL.
- Unir relaciones que no son compatibles.
- Olvidar ρ al combinar una tabla consigo misma.
- Escribir ∀ con ∧ en vez de con →. Con ∧ exigirías que *todas* las mascotas fueran de Marta.
- Usar ¬ sin limitar la variable: expresión no segura.

## Preguntas de repaso

1. En álgebra: nombres de las mascotas que han ido a vacunarse.
2. En álgebra: mascotas atendidas por el veterinario 3 y también por el 1.
3. ¿Por qué ∩ no es una operación fundamental?
4. En cálculo de tuplas: dueños sin mascotas.
5. ¿Es segura { t | t ∈ dueno ∧ ¬(t[ciudad] = 'Toledo') }?
6. ¿Qué da r ⋈ s si no tienen atributos comunes? ¿Y si tienen exactamente los mismos?
7. Traduce: `select motivo, count(*) from cita group by motivo`.

<details>
<summary>Respuestas</summary>

1. Π<sub>nombre_m</sub>(σ<sub>motivo = 'vacuna'</sub>(mascota ⋈ cita)) → Nala, Tor.
2. Π<sub>id_mascota</sub>(σ<sub>id_vet = 3</sub>(cita)) ∩ Π<sub>id_mascota</sub>(σ<sub>id_vet = 1</sub>(cita)) → 1 (Nala). No vale σ<sub>id_vet = 3 ∧ id_vet = 1</sub>: una misma fila no puede tener ambos valores.
3. Porque r ∩ s = r − (r − s).
4. { t | t ∈ dueno ∧ ¬∃ m ∈ mascota (m[id_dueno] = t[id_dueno]) } → Sara.
5. Sí: t ∈ dueno limita el resultado.
6. El producto cartesiano; la intersección.
7. <sub>motivo</sub> 𝒢 <sub>count(*)</sub>(cita).

</details>

Los ejercicios del propio libro empiezan en la p. 130.
