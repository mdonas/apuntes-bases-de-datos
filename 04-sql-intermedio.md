# Capítulo 4. SQL intermedio

> Apuntes propios de estudio basados en el capítulo 4 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** aquí SQL deja de ser solo consultar; aprendes a no perder filas al unir tablas, a crear tablas «virtuales», a proteger la coherencia de los datos y a decidir quién puede tocarlos.

Datos de ejemplo: los de [clinica.sql](clinica.sql), descritos en el [capítulo 3](03-introduccion-sql.md). SQLite no admite `grant`, los roles, los asertos ni `with check option`, así que esos ejemplos no están ejecutados. Recuerda dos detalles: **Sara no tiene mascotas** y **Lola no tiene citas**.

## 4.1 Reuniones (p. 70)

### Condición con `on`

`on` admite cualquier condición, no solo la igualdad de columnas con el mismo nombre:

```sql
select m.nombre_m, d.nombre
from mascota as m join dueno as d on m.id_dueno = d.id_dueno;
```

En una reunión normal equivale a poner la condición en `where`. Aun así conviene usarlo: separa **cómo se unen** las tablas de **qué se filtra**. Con `on`, además, la columna común aparece dos veces si pides `*`.

### Reuniones externas

Una reunión normal (**interna**) descarta las filas sin pareja. Las **externas** las conservan y rellenan con nulos lo que falta.

| Reunión | Conserva sin pareja |
|---|---|
| `inner join` (o solo `join`) | Nada |
| `left outer join` | Las de la tabla izquierda |
| `right outer join` | Las de la derecha |
| `full outer join` | Las de ambas |

```sql
select d.nombre, m.nombre_m
from dueno as d left outer join mascota as m on d.id_dueno = m.id_dueno;
```

| nombre | nombre_m |
|---|---|
| Marta | Nala |
| Marta | Kiwi |
| Iker | Tor |
| Iker | Lola |
| Sara | *null* |

**Uso típico: encontrar lo que falta.**

```sql
select nombre_m
from mascota natural left outer join cita
where id_vet is null;  -- Lola
```

(Funciona porque todas las citas tienen veterinario; se debe comprobar una columna que nunca sea nula en las filas con pareja.)

`a left join b` equivale a `b right join a`, salvo por el orden de las columnas.

### `on` y `where` no son lo mismo en las externas

- `on` decide **qué cuenta como pareja**. Quien no la tiene se conserva con nulos.
- `where` filtra **después**, y puede eliminar justo esas filas.

```sql
-- Todos los dueños, con su gato si lo tienen: Marta-Nala, Iker-Lola, Sara-null
select d.nombre, m.nombre_m
from dueno as d left join mascota as m
     on d.id_dueno = m.id_dueno and m.especie = 'gato';

-- Sara desaparece: su especie es null y no pasa el filtro
select d.nombre, m.nombre_m
from dueno as d left join mascota as m on d.id_dueno = m.id_dueno
where m.especie = 'gato';
```

Cualquier tipo de reunión se combina con cualquier forma de condición: `natural`, `on` o `using`.

## 4.2 Vistas (p. 74)

Una **vista** es una consulta con nombre que se usa como si fuera una tabla. Sirve para:

- **Ocultar** datos a quien no debe verlos.
- **Simplificar** consultas que se repiten.

```sql
create view vet_publico as
select id_vet, nombre, area from veterinario;  -- sin el sueldo

select nombre from vet_publico where area = 'general';  -- Carla, Dani
```

**No guarda filas, guarda la consulta.** Al usarla, el sistema la sustituye por su definición, así que siempre está al día.

Se pueden nombrar las columnas, algo necesario si hay cálculos, y definir vistas a partir de otras:

```sql
create view gasto_area (area, total) as
select area, sum(sueldo) from veterinario group by area;

create view areas_caras as
select area from gasto_area where total > 3000;  -- cirugia y general
```

### Vistas materializadas

Estas **sí guardan el resultado**.

| | Vista normal | Materializada |
|---|---|---|
| Ocupa espacio | No | Sí |
| Consulta | Se recalcula | Muy rápida |
| Al cambiar las tablas | Siempre actual | Hay que mantenerla |

El **mantenimiento** puede ser inmediato, al consultarla o periódico; en este último caso puede quedar desfasada. Compensan con consultas frecuentes que resumen muchos datos. El estándar no define su sintaxis.

### Modificar a través de una vista

Es problemático, porque el cambio debe trasladarse a las tablas reales.

- Insertar en `vet_publico` no indica el sueldo: se rechaza o se pone a nulo.
- En una vista que une mascotas y dueños, insertar («Rex», «Sevilla») no dice ni qué mascota ni qué dueño son.

Una vista es **actualizable**, en general, si:

1. Su `from` tiene una sola tabla.
2. Su `select` solo tiene columnas, sin cálculos, agregados ni `distinct`.
3. Las columnas que faltan admiten nulos y no forman parte de la clave primaria.
4. No usa `group by` ni `having`.

Queda un caso raro: insertar en una vista de «veterinarios de general» a uno de cirugía. La fila entraría en la tabla, pero no se vería en la vista. `with check option` lo impide:

```sql
create view vet_general as
select * from veterinario where area = 'general'
with check option;
```

## 4.3 Transacciones (p. 76)

Empiezan solas con la primera sentencia y terminan con una de estas:

- **`commit`**: confirma. Los cambios quedan permanentes y ya no se pueden deshacer con `rollback`.
- **`rollback`**: deshace todo lo hecho desde el comienzo.

Es como guardar un documento o cerrarlo sin guardar. Si el sistema falla antes del `commit`, los cambios se deshacen al reiniciar.

```sql
update veterinario set sueldo = sueldo - 100 where id_vet = 1;
update veterinario set sueldo = sueldo + 100 where id_vet = 4;
commit;
```

**Ojo con el compromiso automático (*autocommit*).** Muchos sistemas confirman cada sentencia por separado. En ese caso, un fallo entre los dos `update` dejaría el trabajo a medias, así que hay que desactivarlo o abrir la transacción de forma explícita. El estándar propone `begin atomic ... end`, pero no todos lo admiten; suele usarse `begin` o `start transaction`.

## 4.4 Restricciones de integridad (p. 77)

Protegen frente a **errores accidentales de usuarios autorizados**. De los no autorizados se ocupa la sección 4.6.

Se declaran en `create table` o se añaden con `alter table t add restricción`. En el segundo caso, si los datos existentes la incumplen, se rechaza.

```sql
create table tratamiento (
    codigo     varchar(6),
    nombre     varchar(30) not null,
    registro   varchar(10) unique,
    tipo       varchar(10) check (tipo in ('oral', 'inyectable')),
    precio     numeric(6,2) check (precio > 0),
    id_mascota numeric(5),
    primary key (codigo),
    foreign key (id_mascota) references mascota (id_mascota)
        on delete cascade
        on update cascade
);
```

| Restricción | Detalle importante |
|---|---|
| `not null` | Va implícita en la clave primaria |
| `unique` | Declara una clave candidata, pero **admite nulos** |
| `check (condición)` | La condición debe cumplirse en cada fila; permite imitar un tipo enumerado |

Un `check` solo rechaza lo que da **falso**. Con un precio nulo, la condición es desconocida y se acepta; si no lo quieres, añade `not null`.

### Integridad referencial

La clave externa apunta por defecto a la clave primaria de la otra tabla, aunque puede apuntar a otra clave candidata declarada `unique`. Forma breve:

```
id_mascota numeric(5) references mascota
```

**¿Qué pasa si borro la fila apuntada?** Por ejemplo, una mascota con tratamientos:

| Opción | Efecto |
|---|---|
| (por defecto) | Se rechaza el borrado |
| `on delete cascade` | Se borran también sus tratamientos |
| `on delete set null` | Los tratamientos quedan sin mascota |
| `on delete set default` | Toman el valor predeterminado |

Lo mismo existe para `on update`. Si hay cadenas de claves externas, la cascada se propaga; si un paso falla, se deshace todo.

Una clave externa con algún valor nulo se da por válida.

### Restricciones durante una transacción

A veces la coherencia solo se logra al final. Imagina que cada empleado debe tener un compañero de guardia registrado: al insertar al primero de la pareja, el segundo aún no existe.

- `initially deferred`: la restricción se comprueba al final de la transacción.
- `deferrable`: se comprueba enseguida, pero se puede aplazar con `set constraints ... deferred`.

Otra solución es insertar un nulo y completarlo después, si la columna lo permite.

### Condiciones complejas y asertos

El estándar permite subconsultas en `check` y también **asertos**, condiciones sobre toda la base:

```sql
create assertion max_citas check (
    not exists (select id_vet, fecha from cita
                group by id_vet, fecha
                having count(*) > 20));
```

Como SQL no tiene «para todo», se escribe «no existe ninguno que lo incumpla».

**En la práctica casi ningún sistema los admite**, porque habría que comprobarlos en cada cambio. Se sustituyen por disparadores (capítulo 5).

## 4.5 Tipos y esquemas (p. 80)

### Fecha y hora

| Tipo | Contiene |
|---|---|
| `date` | Año, mes y día |
| `time` | Hora, minutos y segundos |
| `timestamp` | Ambos |
| `interval` | Una duración |

- `time` y `timestamp` admiten precisión y zona horaria (`with timezone`).
- Restar dos fechas da un intervalo; sumar un intervalo a una fecha da otra fecha.
- `extract(year from fecha)` obtiene una parte.
- `current_date`, `current_time` y `current_timestamp` dan el momento actual; `localtime` y `localtimestamp`, sin zona horaria.
- `cast('2026-03-02' as date)` convierte un texto.

### Valor predeterminado

```sql
create table producto (
    codigo varchar(6) primary key,
    stock  numeric(5) default 0
);
insert into producto (codigo) values ('P1');  -- stock vale 0
```

### Índices

Sin índice, buscar una fila obliga a recorrer toda la tabla. Un índice permite ir directamente:

```sql
create index cita_vet on cita (id_vet);
```

No cambia el resultado de las consultas, solo la velocidad. El sistema decide cuándo usarlo. No forma parte del estándar, pero casi todos lo tienen. Se detalla en el tema 11.

### Objetos grandes

`clob` para textos y `blob` para datos binarios, como una radiografía. Normalmente la consulta devuelve un **localizador** y el programa lee el contenido por partes.

### Tipos propios

Evitan mezclar cosas que comparten formato pero no significado, como euros y kilos.

| | `create type` | `create domain` |
|---|---|---|
| Ejemplo | `create type Euros as numeric(9,2) final` | `create domain Peso numeric(5,1) check (value > 0)` |
| Comprobación | **Estricta**: no se mezcla con otros tipos | Compatible con su tipo base |
| Restricciones y valor por defecto | No | Sí |

Para operar entre tipos distintos se convierte con `cast`. El soporte varía mucho: PostgreSQL, por ejemplo, tiene `create domain`, pero su `create type` funciona de otra forma.

### Crear tablas a partir de otras

- `create table copia like cita`: copia la **estructura**.
- `create table t as (consulta) with data`: copia el **resultado**.

```sql
create table vacunas_marzo as
select * from cita where motivo = 'vacuna';
```

A diferencia de una vista, es una foto fija: no se actualiza.

### Catálogos y esquemas

Organizan los nombres como las carpetas organizan los archivos:

`catálogo.esquema.tabla` → `clinica.recepcion.cita`

Cada conexión tiene un catálogo y un esquema predeterminados, por lo que suele bastar con `cita`. Así, varias aplicaciones, o la versión de pruebas y la real, conviven sin chocar.

## 4.6 Autorización (p. 83)

### Conceder y retirar

**Privilegios básicos:** `select`, `insert`, `update` y `delete`. Con `all privileges` se conceden todos. Quien crea una tabla los tiene todos sobre ella.

```sql
grant select on cita to ana, luis;
grant update (precio) on cita to ana;    -- solo esa columna
revoke select on cita from luis;
```

- `insert` y `update` pueden limitarse a ciertas columnas.
- `public` significa todos los usuarios, presentes y futuros.
- No se puede limitar a **filas** concretas; para eso se recurre a las vistas.

### Roles

En lugar de dar permisos persona a persona, se dan a un **rol**:

```sql
create role recepcion;
grant select, insert on cita to recepcion;
grant recepcion to ana;
```

Un rol puede concederse a otro: si `direccion` recibe el rol `recepcion`, hereda sus permisos. Es mejor que compartir una cuenta, porque se sigue sabiendo quién hizo cada cosa.

### Permisos y vistas

Se puede dar acceso a una vista sin darlo a la tabla: recepción consulta `vet_publico`, pero no ve los sueldos. Crear una vista **no amplía** tus permisos: solo tienes sobre ella los que ya tenías sobre sus tablas.

Las funciones usan `execute`. Por defecto se ejecutan con los permisos de quien las creó; con `sql security invoker`, con los de quien las llama.

### Permisos sobre el esquema

Solo el propietario del esquema puede modificarlo. Existe además `references`, para crear claves externas hacia una tabla. ¿Por qué hace falta permiso? Porque esa clave externa **limita al dueño de la tabla**: ya no podrá borrar libremente las filas apuntadas.

### Transmitir permisos

```sql
grant select on cita to ana with grant option;  -- Ana puede concederlo a otros
```

Las concesiones forman un **grafo** cuya raíz es el administrador:

```
ABD ---> Ana ---> Luis
 |                  ^
 +----> Eva --------+
```

**Una persona conserva el permiso mientras exista un camino desde la raíz.** Si se lo quitan a Ana, Luis lo mantiene gracias a Eva. Si también se lo quitan a Eva, Luis lo pierde. Ana y Luis no podrían conservarlo concediéndoselo mutuamente, porque quedarían desconectados de la raíz.

### Retirar permisos

- Por defecto, en cascada: lo pierden también quienes dependían de esa persona.
- `restrict`: si hubiera cascada, da error y no retira nada.
- `revoke grant option for select on ...`: quita solo la capacidad de transmitirlo.

**Problema:** si Ana deja la clínica y se retira su acceso, ¿deben perderlo todos a quienes autorizó? Para evitarlo, se concede en nombre del rol con `granted by current_role`, tras activarlo con `set role`.

## Errores frecuentes

- Poner en `where` una condición sobre la tabla derecha de un `left join`: lo convierte, de hecho, en una reunión interna.
- Creer que una vista normal acelera las consultas.
- Pensar que `unique` impide los nulos.
- Usar `on delete cascade` sin valorar cuánto puede borrar.
- Contar con los asertos en un sistema real.

## Preguntas de repaso

1. Lista todos los veterinarios con su número de citas, incluidos los que tengan 0.
2. ¿Por qué `count(*)` daría un resultado erróneo en la anterior?
3. ¿Es actualizable `gasto_area`?
4. ¿En qué se diferencian `create view v as ...` y `create table t as ...`?
5. Luis recibió un permiso solo de Ana y a Ana se lo retiran. ¿Qué ocurre?
6. ¿Cómo dejarías ver a un veterinario solo sus propias citas?

<details>
<summary>Respuestas</summary>

```sql
-- 1: Ada 1, Blas 0, Carla 2, Dani 1, Eva 2
select v.nombre, count(c.id_mascota) as citas
from veterinario as v left join cita as c on v.id_vet = c.id_vet
group by v.id_vet, v.nombre;
```

2. Blas aparece en una fila rellena con nulos, y `count(*)` la contaría como 1.
3. No, usa agregación y `group by`.
4. La vista se recalcula siempre; la tabla es una copia que no cambia.
5. También lo pierde, salvo que se use `restrict`, que rechaza la retirada.
6. Creando una vista filtrada por él y dándole permiso solo sobre ella.

</details>

Los ejercicios del propio libro están en las p. 87-88.
