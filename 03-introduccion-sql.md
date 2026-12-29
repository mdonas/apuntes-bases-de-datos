# Capítulo 3. Introducción a SQL

> Apuntes propios de estudio basados en el capítulo 3 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** en SQL describes la tabla que quieres obtener (`select`), de dónde sale (`from`) y qué filas cuentan (`where`); todo lo demás son añadidos a ese esqueleto.

Los datos de ejemplo están en [clinica.sql](clinica.sql). He comprobado las consultas con SQLite, salvo las que usan `all`, `some`, `unique` o `lateral`, que SQLite no admite (PostgreSQL sí, excepto `unique`).

**dueno**: (10, Marta, Toledo), (11, Iker, Bilbao), (12, Sara, Toledo)

**mascota**

| id_mascota | nombre_m | especie | peso | id_dueno |
|---|---|---|---|---|
| 1 | Nala | gato | 4 | 10 |
| 2 | Tor | perro | 28 | 11 |
| 3 | Kiwi | loro | 1 | 10 |
| 4 | Lola | gato | *null* | 11 |

**veterinario**

| id_vet | nombre | area | sueldo |
|---|---|---|---|
| 1 | Ada | cirugia | 3000 |
| 2 | Blas | cirugia | 2400 |
| 3 | Carla | general | 2000 |
| 4 | Dani | general | 1800 |
| 5 | Eva | exoticos | 2600 |

**cita**

| id_mascota | fecha | hora | id_vet | motivo | precio |
|---|---|---|---|---|---|
| 1 | 2026-03-02 | 10:00 | 3 | vacuna | 30 |
| 1 | 2026-04-10 | 09:00 | 1 | operacion | 250 |
| 2 | 2026-03-02 | 11:00 | 3 | vacuna | 30 |
| 2 | 2026-05-05 | 10:00 | 4 | revision | 40 |
| 3 | 2026-03-15 | 12:00 | 5 | revision | 45 |
| 3 | 2026-04-20 | 12:00 | 5 | analisis | *null* |

## 3.1 Qué es SQL (p. 46)

Nació en IBM en los años 70 con el nombre de *Sequel*. Es estándar desde 1986, con versiones sucesivas (SQL-92, SQL:1999, SQL:2003...). Cada producto lo adapta a su manera, así que conviene mirar su manual.

No solo consulta. También define tablas, impone reglas, crea vistas, controla transacciones, se incrusta en otros lenguajes y gestiona permisos.

## 3.2 Definir datos (p. 46)

### Tipos básicos

| Tipo | Uso |
|---|---|
| `char(n)` | Texto de longitud fija; se rellena con espacios |
| `varchar(n)` | Texto variable, hasta n caracteres |
| `int`, `smallint` | Enteros |
| `numeric(p, d)` | Exacto: p dígitos en total, d de ellos decimales |
| `real`, `double precision`, `float(n)` | Coma flotante, aproximados |

- `numeric(5,2)` admite 123.45, pero no 1234.5.
- **Mejor `varchar` que `char`**: los espacios de relleno pueden hacer que dos textos aparentemente iguales no lo sean al compararlos.
- Para alfabetos diversos existe `nvarchar`, aunque muchos sistemas ya guardan Unicode en `varchar`.

### Crear una tabla

```sql
create table vacuna (
    codigo     varchar(6),
    nombre     varchar(30) not null,
    id_mascota numeric(5),
    primary key (codigo),
    foreign key (id_mascota) references mascota (id_mascota)
);
```

| Restricción | Obliga a |
|---|---|
| `primary key` | Valores únicos y no nulos |
| `foreign key ... references` | Que el valor exista en la otra tabla |
| `not null` | Que siempre haya un valor |

Si una operación incumple una regla, SQL la rechaza.

### Cambiar o eliminar

```sql
alter table vacuna add lote varchar(10);  -- las filas existentes quedan con null
alter table vacuna drop column lote;      -- no todos los sistemas lo permiten
delete from vacuna;                       -- vacía la tabla, que sigue existiendo
drop table vacuna;                        -- elimina también la tabla
```

## 3.3 Consultas básicas (p. 48)

### Una tabla

```sql
select nombre
from veterinario
where area = 'cirugia' and sueldo > 2500;  -- Ada
```

- `where` admite `and`, `or`, `not` y los comparadores `<`, `<=`, `>`, `>=`, `=`, `<>`.
- `select` admite cálculos. No modifican la tabla, solo el resultado:

```sql
select nombre, sueldo * 1.1 from veterinario;
```

**Duplicados.** A diferencia de la teoría, SQL los conserva, porque quitarlos cuesta. Se eliminan con `distinct`:

```sql
select area from veterinario;           -- 5 filas, con repetidos
select distinct area from veterinario;  -- 3 filas
```

### Varias tablas

```sql
select nombre_m, nombre
from mascota, dueno
where mascota.id_dueno = dueno.id_dueno;
```

Si dos tablas tienen una columna con el mismo nombre, se antepone la tabla: `mascota.id_dueno`.

**Cómo pensar una consulta.** Se escribe `select`, `from`, `where`, pero se entiende así:

1. `from`: se combinan todas las filas con todas (producto cartesiano).
2. `where`: se quedan las que cumplen la condición.
3. `select`: se calculan las columnas pedidas.

Es el significado, no la ejecución real: el optimizador busca un camino más rápido.

**Cuidado:** si olvidas la condición que une las tablas, salen todas las combinaciones. Aquí serían 4 × 3 = 12 filas; con tablas grandes, millones.

### Reunión natural

Iguala automáticamente las columnas con el mismo nombre y las muestra una sola vez:

```sql
select nombre_m, nombre
from mascota natural join dueno;
```

**Trampa:** iguala *todas* las columnas comunes, también las que coinciden por casualidad. Si `dueno` y `veterinario` se combinaran así, exigiría que el dueño y el veterinario se llamaran igual.

La alternativa segura es decir qué columnas cuentan:

```sql
select nombre_m, nombre
from mascota join dueno using (id_dueno);
```

## 3.4 Operaciones adicionales (p. 53)

### Renombrar con `as`

Sirve para dar nombre a un cálculo, para abreviar y, sobre todo, para **comparar una tabla consigo misma**:

```sql
-- Quién gana más que alguien de medicina general
select distinct t.nombre
from veterinario as t, veterinario as s
where t.sueldo > s.sueldo and s.area = 'general';  -- Ada, Blas, Carla, Eva
```

`t` y `s` son **alias** (o variables de tupla): dos copias de la misma tabla. Carla aparece porque gana más que Dani. En Oracle, los alias de tabla se escriben sin `as`.

### Texto

- Va entre comillas simples; una comilla interior se duplica: `'O''Hara'`.
- El estándar distingue mayúsculas de minúsculas; algunos sistemas, como MySQL, no lo hacen por defecto.
- Funciones habituales: `||` (concatenar), `upper`, `lower`, `trim`.

Con `like` se buscan patrones: `%` es cualquier texto, incluso vacío, y `_` es exactamente un carácter.

| Patrón | Coincide con |
|---|---|
| `'K%'` | Lo que empieza por K |
| `'%la%'` | Lo que contiene «la» |
| `'___'` | Tres caracteres exactos |
| `'___%'` | Tres o más |

```sql
select nombre_m from mascota where nombre_m like '%la';  -- Nala, Lola
```

Para buscar un `%` literal se define un carácter de escape: `like '100\%' escape '\'`. También existen `not like` y `similar to`, más potente.

### Todas las columnas

```sql
select mascota.* from mascota, dueno where mascota.id_dueno = dueno.id_dueno;
```

### Ordenar

```sql
select nombre, area, sueldo
from veterinario
order by area asc, sueldo desc;
```

Ascendente es el valor por defecto. El segundo criterio solo desempata.

### Intervalos y tuplas

```sql
select nombre from veterinario where sueldo between 2000 and 2600;  -- incluye los extremos
```

También se pueden comparar varias columnas a la vez: `(a, b) = (1, 'x')`. Con `<`, el orden es como en un diccionario: decide la primera y, si empatan, la segunda.

## 3.5 Operaciones de conjuntos (p. 55)

```sql
-- Mascotas con cita en marzo o en abril
select id_mascota from cita where fecha between '2026-03-01' and '2026-03-31'
union
select id_mascota from cita where fecha between '2026-04-01' and '2026-04-30';
```

| Operador | Resultado | Aquí |
|---|---|---|
| `union` | En una u otra | 1, 2, 3 |
| `intersect` | En ambas | 1, 3 |
| `except` | En la primera y no en la segunda (`minus` en Oracle) | 2 |

**Al revés que `select`, eliminan duplicados por defecto.** Para conservarlos se añade `all`. Si un valor sale 4 veces en la primera y 2 en la segunda:

| | Copias |
|---|---|
| `union all` | 4 + 2 = 6 |
| `intersect all` | el mínimo, 2 |
| `except all` | 4 − 2 = 2 |

## 3.6 Valores nulos (p. 56)

- Operar con un nulo da nulo: `null + 5` es `null`.
- Comparar con un nulo no da ni verdadero ni falso, sino **desconocido** (*unknown*).

| | Resultado |
|---|---|
| verdadero `and` desconocido | desconocido |
| falso `and` desconocido | **falso** |
| verdadero `or` desconocido | **verdadero** |
| falso `or` desconocido | desconocido |
| `not` desconocido | desconocido |

El truco: si el otro operando ya decide el resultado, el desconocido da igual.

**`where` solo deja pasar lo verdadero.** Consecuencia llamativa:

```sql
select nombre_m from mascota where peso > 5 or peso <= 5;  -- falta Lola
select nombre_m from mascota where peso is null;           -- Lola
```

Nunca se escribe `= null`, sino `is null` o `is not null`. En cambio, para `distinct` y las operaciones de conjuntos, dos nulos sí se consideran iguales.

## 3.7 Funciones de agregación (p. 57)

Resumen muchas filas en un valor: `avg`, `min`, `max`, `sum`, `count`. Las de media y suma exigen números.

```sql
select avg(sueldo) as media from veterinario;    -- 2360
select count(*) from cita;                       -- 6 citas
select count(distinct id_mascota) from cita;     -- 3 mascotas distintas
```

### Agrupar

```sql
select area, avg(sueldo) as media
from veterinario
group by area;
```

| area | media |
|---|---|
| cirugia | 2700 |
| exoticos | 2600 |
| general | 1900 |

**Regla de oro:** toda columna del `select` que no esté dentro de una agregación debe aparecer en `group by`. Pedir `nombre` aquí sería un error: ¿qué nombre se mostraría para cada área?

### Filtrar grupos: `having`

```sql
select area, avg(sueldo) as media
from veterinario
where sueldo > 1900         -- filtra filas, antes de agrupar
group by area
having avg(sueldo) > 2500;  -- filtra grupos, después
```

Resultado: cirugía (2700) y exóticos (2600).

**Orden conceptual completo:** `from` → `where` → `group by` → `having` → `select` → `order by`.

### Nulos

Todas las agregaciones **ignoran los nulos, salvo `count(*)`**:

```sql
select count(*), count(precio), avg(precio) from cita;  -- 6, 5, 79
```

La media es 395 / 5, no 395 / 6. Si no queda ningún valor, `count` da 0 y las demás, `null`.

Para booleanos existen `some` (alguno) y `every` (todos).

## 3.8 Subconsultas (p. 59)

Una consulta dentro de otra.

### Pertenencia: `in`, `not in`

```sql
select nombre_m from mascota
where id_mascota not in (select id_mascota from cita);  -- Lola
```

También vale una lista: `where especie in ('gato', 'loro')`.

> Precaución que no hay que olvidar: si la subconsulta de un `not in` devuelve algún nulo, el resultado sale vacío, porque la comparación con ese nulo es desconocida.

### Comparar con un conjunto: `some`, `all`

```sql
-- Gana más que todos los de medicina general
select nombre from veterinario
where sueldo > all (select sueldo from veterinario where area = 'general');  -- Ada, Blas, Eva
```

| Expresión | Significa |
|---|---|
| `> some` | Mayor que al menos uno |
| `> all` | Mayor que todos |
| `= some` | Igual que `in` |
| `<> all` | Igual que `not in` |

`<> some` **no** equivale a `not in`: solo pide ser distinto de alguno.

### ¿Hay resultados?: `exists`

```sql
select nombre from veterinario as v
where exists (select * from cita as c
              where c.id_vet = v.id_vet and c.motivo = 'vacuna');  -- Carla
```

Es una **subconsulta correlacionada**: usa `v`, de la consulta exterior, y se interpreta como si se evaluara para cada veterinario. La consulta interior ve los alias de la exterior, pero no al revés.

**«Para todos» con doble negación.** SQL no tiene un «para todo» directo. *Veterinarios que han atendido a todas las mascotas de Marta* se reformula: *no existe ninguna mascota de Marta que no haya atendido*.

```sql
select nombre from veterinario as v
where not exists (
    select id_mascota from mascota where id_dueno = 10
    except
    select id_mascota from cita as c where c.id_vet = v.id_vet
);  -- ninguno: nadie ha atendido a la vez a Nala y a Kiwi
```

### Sin duplicados: `unique`

`where unique (subconsulta)` es verdadero si no hay filas repetidas. Pocos sistemas lo admiten; se sustituye por un recuento: `where 1 >= (select count(...) ...)`. Con cero filas también es verdadero.

### En el `from`

El resultado de una consulta es una tabla, así que puede ir donde va una tabla:

```sql
select area, media
from (select area, avg(sueldo) as media
      from veterinario
      group by area) as medias
where media > 2500;
```

Equivale al `having`. Normalmente, esa subconsulta no ve las otras tablas del mismo `from`; con `lateral` sí, en los sistemas que lo admiten.

### Tablas temporales: `with`

Da nombre a pasos intermedios. Suele ser lo más legible:

```sql
with total_area (area, total) as
         (select area, sum(sueldo) from veterinario group by area),
     media_total (valor) as
         (select avg(total) from total_area)
select area, total
from total_area, media_total
where total > valor;  -- cirugia, 5400 (la media es 3933,33)
```

### Subconsulta escalar

Devuelve un solo valor y cabe donde cabría un número:

```sql
select nombre,
       (select count(*) from mascota as m where m.id_dueno = d.id_dueno) as mascotas
from dueno as d;  -- Marta 2, Iker 2, Sara 0
```

Si devuelve más de una fila, hay error al ejecutar.

## 3.9 Modificar datos (p. 62)

### Borrar

```sql
delete from cita where motivo = 'analisis';
```

Borra filas enteras de **una** tabla. Sin `where`, las borra todas.

### Insertar

```sql
insert into dueno values (13, 'Pau', 'Reus');
insert into dueno (nombre, id_dueno) values ('Noa', 14);  -- ciudad queda null
```

Indicar las columnas evita errores de orden. También se inserta el resultado de una consulta:

```sql
insert into dueno (id_dueno, nombre)
select id_vet + 100, nombre from veterinario where area = 'exoticos';
```

Para grandes volúmenes hay utilidades de carga masiva, mucho más rápidas.

### Actualizar

```sql
update veterinario
set sueldo = sueldo * 1.05
where sueldo < (select avg(sueldo) from veterinario);
```

En las tres operaciones, SQL **primero decide qué filas afecta y después las cambia**. Si recalculara la media tras cada cambio, el resultado dependería del orden.

**Actualizaciones que se pisan.** Quieres subir un 3 % a quien gana más de 2500 y un 5 % al resto. Con dos `update`, el orden importa: si primero subes el 5 %, quien ganaba 2400 pasa a 2520 y recibe también el 3 %. Con `case` se hace de una vez:

```sql
update veterinario
set sueldo = case
                 when sueldo > 2500 then sueldo * 1.03
                 else sueldo * 1.05
             end;
```

`case` devuelve el resultado de la primera condición que se cumple y puede usarse en cualquier expresión.

## Errores frecuentes

- Olvidar la condición de unión entre tablas.
- Usar `where` con agregaciones: `where avg(sueldo) > 2500` es un error; va en `having`.
- Escribir `= null`.
- Pensar que `union` conserva repetidos o que `select` los quita. Es al revés.
- Usar `natural join` sin mirar qué columnas se llaman igual.
- Lanzar un `delete` o un `update` sin `where`.

## Preguntas de repaso

Con los datos iniciales:

1. Nombre y dueño de los gatos.
2. Número de citas por veterinario, solo de quienes tengan más de una.
3. Dueños sin mascotas.
4. El veterinario mejor pagado, sin usar `max`.
5. ¿Por qué `count(*)` y `count(precio)` dan resultados distintos en `cita`?
6. ¿Qué diferencia hay entre `delete from t` y `drop table t`?

<details>
<summary>Respuestas</summary>

```sql
-- 1: Nala-Marta, Lola-Iker
select nombre_m, nombre from mascota join dueno using (id_dueno)
where especie = 'gato';

-- 2: el 3 tiene 2 y el 5 tiene 2
select id_vet, count(*) from cita group by id_vet having count(*) > 1;

-- 3: Sara
select nombre from dueno as d
where not exists (select * from mascota as m where m.id_dueno = d.id_dueno);

-- 4: Ada
select nombre from veterinario
where sueldo >= all (select sueldo from veterinario);
```

5. `count(*)` cuenta filas; `count(precio)` se salta el precio nulo.
6. La primera vacía la tabla; la segunda la elimina junto con su esquema.

</details>

Los ejercicios del propio libro están en las p. 65-67.
