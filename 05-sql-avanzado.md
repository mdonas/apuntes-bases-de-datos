# Capítulo 5. SQL avanzado

> Apuntes propios de estudio basados en el capítulo 5 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** cómo usar SQL desde un programa, cómo meter lógica dentro de la base (funciones y disparadores) y cómo hacer consultas que van más allá del `group by`: recursivas, de clasificación, con ventanas y OLAP.

Datos de ejemplo: los de [clinica.sql](clinica.sql), descritos en el [capítulo 3](03-introduccion-sql.md). He comprobado con SQLite las consultas de 5.4 y 5.5; el resto (funciones, el disparador tal como está escrito, `cube`) usa sintaxis estándar que SQLite no admite. Las secciones 5.4, 5.5 y 5.6 están marcadas en el libro como avanzadas (\*\*).

## 5.1 SQL desde un programa (p. 90)

Hace falta otro lenguaje porque SQL no lo calcula todo y no sabe mostrar pantallas ni imprimir informes.

| | SQL dinámico | SQL incorporado |
|---|---|---|
| Cómo | El programa construye la consulta como texto y la envía | Las sentencias van dentro del código |
| Cuándo se analiza | Al ejecutar | Al compilar, con un **preprocesador** |
| Ventaja | Flexible | Detecta antes algunos errores |
| Ejemplos | JDBC, ODBC | `EXEC SQL` en C, SQLJ en Java |

**La dificultad de fondo:** SQL trabaja con tablas enteras y los programas, con variables de una en una. Hace falta un mecanismo para recorrer el resultado fila a fila.

### JDBC (Java)

El recorrido siempre es el mismo: **conectar → preparar → ejecutar → recorrer → cerrar**.

```java
String sql = "select nombre_m, peso from mascota where especie = ?";

try (Connection con = DriverManager.getConnection(url, usuario, clave);
     PreparedStatement ps = con.prepareStatement(sql)) {

    ps.setString(1, "gato");                 // los parámetros empiezan en 1
    try (ResultSet rs = ps.executeQuery()) {
        while (rs.next()) {                  // avanza fila a fila
            System.out.println(rs.getString("nombre_m") + " " + rs.getFloat(2));
        }
    }
} catch (SQLException e) {
    System.out.println("Error: " + e.getMessage());
}
```

| Pieza | Función |
|---|---|
| `getConnection` | Abre la conexión: dirección, usuario y contraseña |
| *Driver* | Traduce JDBC al protocolo de cada producto |
| `executeQuery` | Para consultas; devuelve un `ResultSet` |
| `executeUpdate` | Para cambios; devuelve cuántas filas afectó |
| `getString`, `getFloat`... | Leen una columna por nombre o posición |

Hay que cerrar las conexiones, porque su número es limitado. El `try (...)` del ejemplo lo hace solo.

### Sentencias preparadas e inyección SQL

Los `?` se rellenan después. Ventajas: se compila una vez y se ejecuta muchas, y, sobre todo, es **seguro**.

Mira lo que ocurre si se pega el texto del usuario:

```java
"select * from dueno where nombre = '" + texto + "'"
```

Si alguien escribe `x' or '1'='1`, la consulta pasa a ser:

```
select * from dueno where nombre = 'x' or '1'='1'
```

La condición siempre es cierta y devuelve **todos** los dueños. Eso es una **inyección SQL**. Con `setString`, el texto se trata como dato y nunca como parte de la consulta. Además, funciona con nombres como O'Hara.

> Regla: nunca construyas SQL concatenando datos del usuario.

### Más posibilidades de JDBC

- `CallableStatement`: llama a funciones y procedimientos.
- **Metadatos:** `ResultSetMetaData` describe las columnas de un resultado y `DatabaseMetaData`, las tablas de la base. Permiten programas que no conocen el esquema de antemano.
- **Resultados actualizables:** cambiar una fila del resultado modifica la tabla.
- **Transacciones:** `setAutoCommit(false)` y después `commit()` o `rollback()`.
- **Objetos grandes:** `getBlob` y `getClob`.

### ODBC

La misma idea, pensada en origen para C. Se reserva un entorno y una conexión, se ejecuta con `SQLExecDirect`, se asocian columnas a variables con `SQLBindCol` y se avanza con `SQLFetch`. Hay que comprobar el resultado de cada llamada. Define niveles de conformidad, porque no todos los sistemas ofrecen lo mismo. **ADO.NET** es el equivalente para C# y Visual Basic.

### SQL incorporado y cursores

En las sentencias, las variables del programa llevan dos puntos delante. Para recorrer un resultado se usa un **cursor**, que funciona como un dedo que señala la fila actual:

```
EXEC SQL declare c cursor for
         select nombre_m from mascota where peso > :minimo;
EXEC SQL open c;              -- ejecuta la consulta
EXEC SQL fetch c into :nom;   -- trae una fila; se repite en un bucle
EXEC SQL close c;
```

- El bucle termina cuando `SQLSTATE` vale `'02000'` (no hay más datos).
- Con `for update` se puede modificar la fila actual: `update ... where current of c`.

## 5.2 Funciones y procedimientos (p. 96)

Guardan lógica **dentro de la base**. Ventaja: una regla como «máximo 20 citas al día» está en un solo sitio y la comparten todas las aplicaciones.

```sql
create function num_mascotas (dueno_id numeric(5))
    returns integer
begin
    declare n integer;
    select count(*) into n from mascota where id_dueno = dueno_id;
    return n;
end
```

```sql
select nombre from dueno where num_mascotas(id_dueno) > 1;
```

| | Función | Procedimiento |
|---|---|---|
| Devuelve | Un valor o una tabla | Resultados mediante parámetros `out` |
| Uso | Dentro de una consulta | `call nombre(...)` |

- Una **función de tabla** actúa como una vista con parámetros.
- Puede haber varias con el mismo nombre si difieren en el número de argumentos o, en las funciones, en sus tipos.

### Programar en SQL

El estándar (módulo **PSM**) ofrece lo habitual:

- Variables: `declare` y `set`.
- Bloques: `begin ... end`; con `begin atomic`, todo es una transacción.
- Bucles: `while`, `repeat` y `for`, que recorre una consulta. `leave` sale e `iterate` pasa a la vuelta siguiente.
- Decisiones: `if ... then ... elseif ... else` y `case`.
- Errores: `signal` lanza una condición y un manejador (`handler`) la trata, saliendo (`exit`) o siguiendo (`continue`).

**En la realidad cada producto usa su dialecto:** PL/SQL en Oracle, Transact-SQL en SQL Server y PL/pgSQL en PostgreSQL. Los conceptos son los mismos y la sintaxis cambia.

### Rutinas en otros lenguajes

También se pueden escribir en C, Java o Python, por ejemplo. Dónde se ejecutan es un equilibrio:

| Dónde | Velocidad | Riesgo |
|---|---|---|
| Dentro del proceso de la base | Alta | Un fallo puede dañarla |
| En un proceso aparte | Baja | Seguro |
| En un **arenero** (*sandbox*) dentro de ella | Buena | Limitado; posible con Java o C#, no con C |

## 5.3 Disparadores (p. 99)

Un **disparador** (*trigger*) es una acción que se ejecuta sola cuando ocurre algo:

> **Evento** (insertar, borrar, actualizar) + **condición** (`when`) → **acción**

*Impedir una rebaja de sueldo:*

```sql
create trigger sin_rebajas after update of sueldo on veterinario
referencing old row as antes
            new row as despues
for each row
when (despues.sueldo < antes.sueldo)
begin atomic
    rollback;
end
```

| Elemento | Opciones |
|---|---|
| Momento | `before` (corrige o impide antes) / `after` (reacciona después) |
| Frecuencia | `for each row` / `for each statement` |
| Datos | `old row` y `new row`; o `old table` y `new table`, solo con `after` |

- `insert` solo tiene valores nuevos; `delete`, solo antiguos.
- Con `before` se puede corregir un dato, por ejemplo cambiar un texto vacío por nulo.
- Se desactivan (`disable`) y se eliminan (`drop trigger`).

**Usos:** reglas que las restricciones no cubren, mantener totales, avisos, registro de cambios. Ejemplo clásico: pedir material cuando baja del mínimo. La condición debe comprobar que **cruza** el límite (antes estaba por encima y ahora no); si solo mira que esté por debajo, repetiría el pedido con cada salida.

Un disparador no actúa fuera de la base: anota el pedido en una tabla y otro proceso lo tramita.

### Cuándo no usarlos

| Para... | Mejor |
|---|---|
| Borrar en cascada | `on delete cascade` |
| Mantener resúmenes | Vistas materializadas |
| Replicar la base | La replicación del propio sistema |

**Riesgos:**

- Si fallan, falla también la operación que los activó.
- Se encadenan: uno activa otro, y podrían hacerlo sin fin. Muchos sistemas limitan la cadena.
- Al cargar una copia de seguridad pueden repetir acciones ya hechas; conviene desactivarlos.

## 5.4 Consultas recursivas ** (p. 102)

Problema: una prueba requiere otra, que a su vez requiere otra. ¿Qué hace falta **en total**?

```sql
create table previa (prueba varchar(12), requiere varchar(12));
insert into previa values ('cirugia', 'anestesia');
insert into previa values ('anestesia', 'analitica');
insert into previa values ('analitica', 'ayuno');
```

Un número fijo de reuniones solo alcanza un número fijo de niveles. El conjunto de todos los pares directos e indirectos se llama **cierre transitivo**. Aparece en organigramas, piezas de una máquina o vuelos con escalas.

**Con iteración:** una función empieza por los requisitos directos y busca los de estos hasta que no aparece ninguno nuevo.

**Con recursión,** mucho más breve:

```sql
with recursive todo (prueba, requiere) as (
    select prueba, requiere from previa          -- caso base
    union
    select t.prueba, p.requiere                  -- paso recursivo
    from todo as t join previa as p on t.requiere = p.prueba
)
select requiere from todo where prueba = 'cirugia';  -- anestesia, analitica, ayuno
```

| Vuelta | Requisitos conocidos de la cirugía |
|---|---|
| Base | anestesia |
| 1 | + analitica |
| 2 | + ayuno |
| 3 | nada nuevo: termina |

Ese estado final, en el que repetir ya no añade nada, es el **punto fijo**. Como `union` elimina duplicados, termina aunque haya ciclos.

**Condición:** la parte recursiva debe ser **monótona**: con más filas de entrada nunca puede dar menos de salida. Por eso no admite, sobre la propia vista recursiva, agregaciones, `not exists` ni `except` (en el lado derecho).

## 5.5 Agregación avanzada ** (p. 104)

### Clasificar

```sql
select nombre, sueldo, rank() over (order by sueldo desc) as puesto
from veterinario
order by puesto;  -- Ada 1, Eva 2, Blas 3, Carla 4, Dani 5
```

El `order by` de `over` calcula el puesto; el del final ordena la salida. Son independientes.

Las funciones difieren en los **empates**. Con los valores 9, 8, 8 y 7:

| Función | Resultado |
|---|---|
| `rank()` | 1, 2, 2, **4** (deja hueco) |
| `dense_rank()` | 1, 2, 2, **3** |
| `row_number()` | 1, 2, 3, 4 (desempata arbitrariamente) |

Otras: `percent_rank` da la posición relativa, (r − 1)/(n − 1); `cume_dist`, la fracción de filas hasta esa; `ntile(4)` reparte en cuatro grupos de igual tamaño, es decir, cuartiles.

**Clasificar dentro de cada grupo:**

```sql
select nombre, area,
       rank() over (partition by area order by sueldo desc) as puesto
from veterinario
order by area, puesto;
```

Aquí Ada, Eva y Carla son las primeras de su área.

- `nulls first` y `nulls last` deciden dónde van los nulos.
- Muchos sistemas ofrecen `limit n` para quedarse con los primeros, pero no permite hacerlo por grupos y corta los empates de forma arbitraria.

### Ventanas

Calculan un agregado sobre las filas **cercanas** a cada una. A diferencia de `group by`, **no reducen el número de filas**, y las ventanas se solapan. Uso típico: medias móviles.

```sql
create table ingresos (mes int, total int);
insert into ingresos values (1, 100), (2, 200), (3, 600), (4, 400);

select mes, total,
       avg(total) over (order by mes rows 1 preceding) as media_movil
from ingresos;
```

| mes | total | media_movil |
|---|---|---|
| 1 | 100 | 100 |
| 2 | 200 | 150 |
| 3 | 600 | 400 |
| 4 | 400 | 500 |

`rows 1 preceding` abarca la fila anterior **y la actual**.

| Ventana | Abarca |
|---|---|
| `rows unbounded preceding` | Desde el principio: acumulado |
| `rows between 1 preceding and 1 following` | La anterior, la actual y la siguiente |
| `range between 2 preceding and current row` | Por **valor**, no por número de filas |

`rows` cuenta filas y `range` mira valores: si falta un mes, `rows` toma el anterior que exista y `range`, no. Con `partition by` se calcula por separado para cada grupo.

## 5.6 OLAP ** (p. 107)

**OLAP** (procesamiento analítico en línea) consiste en explorar resúmenes de muchos datos de forma interactiva.

- **Medida:** lo que se suma o promedia (cantidad vendida).
- **Dimensión:** por lo que se agrupa (producto, sede, mes).

```sql
create table venta (producto varchar(10), sede varchar(10), cantidad int);
insert into venta values ('pienso', 'Toledo', 10), ('pienso', 'Bilbao', 5),
                         ('collar', 'Toledo', 2),  ('collar', 'Bilbao', 3);
```

**Tabla cruzada** (o dinámica): una dimensión en filas, otra en columnas y los totales en los bordes.

| | Toledo | Bilbao | total |
|---|---|---|---|
| pienso | 10 | 5 | 15 |
| collar | 2 | 3 | 5 |
| **total** | 12 | 8 | **20** |

Con más dimensiones se habla de **cubo de datos**. Con *n* dimensiones hay 2ⁿ formas de agrupar.

| Operación | Qué hace |
|---|---|
| **Pivotar** | Cambiar qué dimensiones se muestran |
| **Cortar** (*slice* y *dice*) | Fijar el valor de una o varias dimensiones |
| **Abstraer** (*rollup*) | De más detalle a menos: de días a meses |
| **Concretar** (*drill down*) | De menos detalle a más: de meses a días |

Abstraer se puede hacer con los datos resumidos; para concretar hace falta tener los detallados. Los niveles forman **jerarquías**: ciudad → provincia → país.

### En una tabla normal

La tabla cruzada no encaja en el modelo relacional, porque sus columnas dependen de los datos. Se representa con filas adicionales en las que un valor especial, **all**, significa «todos»: (pienso, all, 15). SQL usa `null` en su lugar.

### En SQL

`cube` calcula todas las combinaciones y `rollup`, solo las que resultan de ir quitando columnas por la derecha:

```sql
select producto, sede, sum(cantidad)
from venta
group by cube (producto, sede);
```

| | Agrupa por |
|---|---|
| `cube(a, b)` | (a, b), (a), (b), () |
| `rollup(a, b)` | (a, b), (a), () |

`rollup` va bien con jerarquías: `rollup(pais, provincia, ciudad)`. Dos `rollup` en el mismo `group by` producen todas las combinaciones de ambos.

- `grouping(columna)` devuelve 1 si el nulo significa «total», y así se distingue de un nulo real.
- `pivot` crea la tabla cruzada en Oracle y SQL Server, aunque no añade los totales.
- `decode`, de Oracle, sustituye unos valores por otros; el estándar es `case`.

### Cómo se implementa

| Tipo | Guarda los datos en |
|---|---|
| **MOLAP** | Matrices multidimensionales |
| **ROLAP** | Tablas relacionales |
| **HOLAP** | Una mezcla |

Precalcular todas las agrupaciones ocupa demasiado, así que se guardan algunas y las demás se obtienen de ellas: el total por producto sale de sumar los totales por producto y sede. Con sumas y recuentos funciona; con la media hay que guardar también el recuento; con la **mediana** no es posible.

## Errores frecuentes

- Concatenar texto del usuario en una consulta.
- Olvidar cerrar las conexiones.
- Usar un disparador cuando basta una restricción.
- Confundir `rank` con `dense_rank`.
- Creer que una ventana reduce filas, como `group by`.
- Confundir *rollup*, la operación de análisis, con `rollup`, la cláusula. Están relacionadas, pero la segunda genera varios niveles a la vez.

## Preguntas de repaso

1. ¿Por qué una sentencia preparada evita la inyección?
2. ¿Para qué sirve un cursor?
3. ¿`before` o `after` para corregir un valor antes de guardarlo?
4. ¿Por qué no basta una reunión para el cierre transitivo?
5. Notas 10, 10 y 8: ¿qué puesto tiene el 8 con `rank` y con `dense_rank`?
6. ¿Cuántas agrupaciones genera `cube` con 4 columnas? ¿Y `rollup`?
7. Muestra el veterinario mejor pagado de cada área.

<details>
<summary>Respuestas</summary>

1. Los valores se envían como datos y nunca se interpretan como SQL.
2. Para procesar fila a fila un resultado desde un programa.
3. `before`.
4. Cada reunión añade un nivel, y no se sabe cuántos hay.
5. 3 y 2.
6. 2⁴ = 16 y 4 + 1 = 5.
7. Se clasifica en una subconsulta y se filtra fuera, porque `where` se evalúa antes que las ventanas:

```sql
select area, nombre
from (select area, nombre,
             rank() over (partition by area order by sueldo desc) as puesto
      from veterinario) as r
where puesto = 1;  -- Ada, Eva, Carla
```

</details>

Los ejercicios del propio libro están en las p. 112-114.
