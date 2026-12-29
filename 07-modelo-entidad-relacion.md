# Capítulo 7. Diseño de bases de datos y el modelo E-R

> Apuntes propios de estudio basados en el capítulo 7 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** antes de crear tablas se dibuja qué cosas existen (entidades), cómo se asocian (relaciones) y qué reglas cumplen; después, ese dibujo se convierte en tablas con un procedimiento casi mecánico.

## 7.1 El proceso de diseño (p. 136)

| Fase | Pregunta | Resultado |
|---|---|---|
| 1. Requisitos | ¿Qué necesitan los usuarios? | Descripción en texto |
| 2. Diseño **conceptual** | ¿Qué cosas hay y cómo se relacionan? | Diagrama E-R |
| (revisión) | ¿Permite todas las operaciones previstas? | Requisitos funcionales comprobados |
| 3. Diseño **lógico** | ¿Qué tablas salen? | Esquema relacional |
| 4. Diseño **físico** | ¿Cómo se almacena? | Archivos e índices |

Cambiar el diseño físico es fácil; cambiar el lógico obliga a tocar consultas y programas. Por eso compensa pensarlo bien antes.

**Dos defectos que evitar:**

- **Redundancia:** repetir un dato en varios sitios. Si se actualiza solo en uno, queda incoherente.
- **Incompletitud:** que algo real no se pueda representar. Por ejemplo, no poder guardar una vacuna nueva hasta que alguien la reciba.

Evitarlos no basta: suele haber varios diseños válidos, y elegir exige criterio.

## 7.2 Los tres conceptos básicos (p. 137)

### Entidades

- **Entidad:** algo distinguible de lo demás, concreto (la gata Nala) o abstracto (una reserva).
- **Conjunto de entidades:** las del mismo tipo (*mascota*).
- **Extensión:** las entidades que hay de hecho en el conjunto.

Los conjuntos pueden solaparse: una persona puede ser a la vez *dueño* y *veterinario*.

### Relaciones

- **Relación:** asociación entre entidades (Marta *tiene* a Nala).
- **Conjunto de relaciones:** las del mismo tipo (*tiene*).
- **Participación:** que un conjunto de entidades intervenga en una relación.
- **Grado:** cuántos conjuntos participan. **Binaria** (2) es lo habitual; **ternaria** (3), por ejemplo veterinario-mascota-tratamiento.
- **Rol:** el papel de cada participante. Se indica cuando un conjunto se relaciona consigo mismo (**relación recursiva**): en *supervisa*, un veterinario es supervisor y otro, supervisado.
- **Atributo descriptivo:** pertenece a la relación. En *atiende*, la fecha no es ni del veterinario ni de la mascota.

> **Trampa importante:** una relación se identifica por las entidades que une. La misma pareja veterinario-mascota no puede aparecer dos veces en *atiende*. Si hay varias citas, la fecha debe ser un atributo multivalorado o, mejor, *cita* debe ser una entidad.

### Atributos

Cada atributo tiene un **dominio** de valores permitidos.

| Tipo | Ejemplo | Notación |
|---|---|---|
| Simple | peso | `peso` |
| **Compuesto** | dirección → calle, ciudad, código postal | Componentes sangrados |
| Monovalorado | fecha de nacimiento | |
| **Multivalorado** | varios teléfonos | `{telefono}` |
| **Derivado** | edad, que se calcula con la fecha de nacimiento | `edad()` |

Un derivado no se guarda, se calcula.

Un **nulo** puede significar *no aplicable* (no tiene segundo apellido) o *desconocido*, bien porque existe y falta, bien porque no se sabe si existe.

## 7.3 Restricciones (p. 140)

### Cardinalidad

¿Con cuántas entidades del otro lado puede asociarse cada una?

| Tipo | Ejemplo |
|---|---|
| **Uno a uno** | mascota - microchip |
| **Uno a varios** | dueño - mascota (un dueño, varias mascotas) |
| **Varios a uno** | mascota - dueño (la misma, vista al revés) |
| **Varios a varios** | veterinario - mascota |

«Uno» significa **como máximo uno**; puede ser cero. Truco: haz la pregunta en los dos sentidos. ¿Cuántas mascotas puede tener un dueño? ¿Cuántos dueños puede tener una mascota?

### Participación

- **Total:** todas las entidades participan al menos una vez. Toda mascota tiene dueño.
- **Parcial:** algunas pueden no participar. Hay dueños registrados sin mascota.

La cardinalidad fija el **máximo** y la participación, el **mínimo**.

### Claves

Para entidades, igual que en el capítulo 2: superclave, candidata y primaria.

Para una relación binaria, la clave primaria depende de la cardinalidad:

| Cardinalidad | Clave primaria de la relación |
|---|---|
| Varios a varios | La unión de ambas claves |
| Uno a varios o varios a uno | La del lado **varios** |
| Uno a uno | Cualquiera de las dos |

¿Por qué la del lado varios? Porque cada mascota aparece como mucho una vez en *tiene*, así que ella sola identifica la relación.

## 7.4 Quitar atributos redundantes (p. 142)

Si *mascota* se asocia con *dueño* mediante la relación *tiene*, **no** hay que poner `id_dueno` como atributo de *mascota*: la relación ya lo dice.

Aunque luego aparezca en la tabla, en el diagrama sobra. Representarlo como relación deja la asociación a la vista y no presupone que cada mascota tenga un solo dueño.

## 7.5 Diagramas E-R (p. 143)

### Símbolos del libro

| Símbolo | Representa |
|---|---|
| Rectángulo con cabecera | Conjunto de entidades y sus atributos |
| Subrayado | Clave primaria |
| Rombo | Conjunto de relaciones |
| Rectángulo unido con línea discontinua | Atributos de una relación |
| **Flecha** hacia una entidad | Lado **uno** |
| Línea sin flecha | Lado **varios** |
| **Línea doble** | Participación total |
| **Rombo doble** | Relación identificadora de una entidad débil |
| Subrayado discontinuo | Discriminador de una entidad débil |
| Etiqueta en una línea | Rol |

Ejemplo: un dueño tiene varias mascotas y toda mascota tiene un dueño.

```
+------------+                         +--------------+
| dueno      |                         | mascota      |
+------------+                         +--------------+
| id_dueno   |<------< tiene >=========| id_mascota   |
| nombre     |                         | nombre_m     |
| {telefono} |                         | especie      |
+------------+                         +--------------+
   lado uno (flecha)            lado varios, participación total (línea doble)
```

### Límites de cardinalidad

En lugar de flechas se puede escribir `mín..máx` en cada línea, con `*` para «sin límite»:

```
[ dueno ] --- 0..* --- < tiene > --- 1..1 --- [ mascota ]
```

Se lee: cada dueño participa entre 0 y muchas veces; cada mascota, exactamente una.

> **Cuidado, que confunde a todo el mundo:** aquí el `0..*` está junto a *dueño*, el lado uno. Indica cuántas veces participa **esa** entidad, no cuántas hay de ella. Un mínimo de 1 equivale a participación total.

### Relaciones no binarias

En una ternaria se permite como mucho **una flecha**, porque con dos o más el significado sería ambiguo.

### Entidades débiles

Una entidad **débil** no tiene atributos suficientes para identificarse por sí sola: depende de otra.

Ejemplo: cada mascota tiene dosis numeradas 1, 2, 3... «La dosis 2» no identifica nada; «la dosis 2 **de Nala**», sí.

| Término | En el ejemplo |
|---|---|
| Entidad débil | *dosis* |
| Entidad identificadora o propietaria (fuerte) | *mascota* |
| Relación identificadora | *recibe* |
| **Discriminador** (o clave parcial) | `num_dosis` |
| Clave primaria de la débil | {id_mascota, num_dosis} |

La relación identificadora:

- Es varios a uno, de la débil hacia la fuerte.
- Tiene participación total de la débil.
- No necesita atributos propios: se pueden poner en la débil.

Si la débil tiene pocos atributos y no participa en nada más, puede sustituirse por un atributo multivalorado y compuesto de la fuerte.

### La universidad del libro (p. 146)

El diagrama completo está en la figura 7.15. Conviene fijarse en tres cosas: *sección* es débil y depende de *asignatura*; *prerreq* es recursiva, con roles; y `nota` es un atributo de *matrícula*, no del estudiante.

## 7.6 Del diagrama a las tablas (p. 147)

| En el diagrama | En tablas |
|---|---|
| Entidad fuerte | Una tabla con sus atributos y su clave |
| Atributo compuesto | Una columna por componente, no por el conjunto |
| Atributo multivalorado | **Tabla aparte**: clave de la entidad + valor |
| Atributo derivado | No se guarda |
| Entidad débil | Tabla con sus atributos + la clave de la fuerte |
| Relación varios a varios | **Tabla propia** con ambas claves + sus atributos |
| Relación varios a uno | Clave externa en el lado **varios** |
| Relación uno a uno | Clave externa en cualquiera de los lados |
| Relación identificadora | Nada: ya está incluida en la débil |

Cada clave tomada de otra tabla se declara como **clave externa**. En las débiles es habitual añadir `on delete cascade`.

### Dos simplificaciones

El método básico crea una tabla por relación, pero algunas sobran:

1. **Redundancia:** la de la relación identificadora repite lo que ya contiene la débil.
2. **Combinación:** en una varios a uno, la tabla de la relación se funde con la del lado varios. Si la participación es parcial, la clave externa quedará nula en algunas filas.

### Ejemplo completo

Dueños con varios teléfonos; mascotas con un dueño; dosis numeradas por mascota; y veterinarios que se especializan en varias especies, y viceversa, con el año en que empezaron.

```sql
create table dueno (
    id_dueno int primary key,
    nombre   varchar(30) not null
);
create table dueno_telefono (           -- multivalorado
    id_dueno int references dueno,
    telefono varchar(15),
    primary key (id_dueno, telefono)
);
create table mascota (                  -- varios a uno, total
    id_mascota int primary key,
    nombre_m   varchar(30) not null,
    id_dueno   int not null references dueno
);
create table dosis (                    -- entidad débil
    id_mascota int references mascota on delete cascade,
    num_dosis  int,
    fecha      date,
    primary key (id_mascota, num_dosis)
);
create table veterinario (
    id_vet int primary key,
    nombre varchar(30) not null
);
create table especie (
    nombre_e varchar(20) primary key
);
create table se_especializa (           -- varios a varios, con atributo
    id_vet   int references veterinario,
    nombre_e varchar(20) references especie,
    desde    int,
    primary key (id_vet, nombre_e)
);
```

El `not null` de `mascota.id_dueno` es lo que expresa la participación total.

## 7.7 Decisiones de diseño (p. 150)

**¿Atributo o entidad?** El teléfono es un atributo si solo interesa el número. Es una entidad si quieres guardar más cosas de él (ubicación, tipo) o compartirlo entre varias personas. El nombre de una persona, en cambio, no tiene sentido como entidad.

**¿Entidad o relación?** Las relaciones suelen describir **acciones** entre entidades. Si esa acción tiene mucha información propia o se vincula con otras cosas, mejor una entidad: *cita* con factura, sala e informe.

**¿Binaria o ternaria?**

- *Padres* (hijo, madre, padre) funciona mejor como dos binarias: así se puede registrar solo uno de los dos.
- Otras deben ser ternarias. Si Ada aplica *láser* a Nala y *masaje* a Tor, guardar por separado Ada-Nala, Ada-Tor, Ada-láser y Ada-masaje pierde **quién recibió qué**.
- Toda relación ternaria se puede convertir en binarias creando una entidad artificial que la represente, pero se pierde claridad y quizá alguna restricción.

**¿Dónde va el atributo de una relación?**

| Cardinalidad | Puede ir en |
|---|---|
| Uno a varios | La relación o la entidad del lado **varios** |
| Uno a uno | La relación o cualquiera de las dos |
| Varios a varios | **Solo la relación** |

**Errores típicos:** poner la clave de una entidad como atributo de otra en lugar de usar una relación, y añadir a la relación las claves de sus participantes, que ya están implícitas.

## 7.8 Modelo E-R extendido (p. 152)

### Especialización y generalización

Son la misma idea en sentidos opuestos:

- **Especialización** (de arriba abajo): *persona* se divide en *dueño* y *empleado*.
- **Generalización** (de abajo arriba): *veterinario* y *auxiliar* tienen mucho en común y se agrupan en *empleado*.

Es una relación **ES** (*ISA*): un veterinario *es un* empleado. El nivel superior es la **superclase** y el inferior, la **subclase**. Se dibuja con flecha hueca hacia la superclase.

```
            persona (id, nombre)
             ^            ^
             |            |        flechas separadas: solapada
          dueno        empleado (sueldo)
                          ^
                    ______|______   flecha compartida: disjunta
                   |             |
              veterinario     auxiliar
              (num_colegiado) (turno)
```

**Herencia:** la subclase recibe los atributos de la superclase **y su participación en relaciones**. Con una sola superclase, herencia simple (jerarquía); con varias, múltiple (retículo).

### Restricciones

| Pregunta | Opciones |
|---|---|
| ¿Quién decide la pertenencia? | **Definida por condición** (según un atributo) o **por el usuario** (a mano) |
| ¿Se puede estar en varias subclases? | **Disjunta** (solo una) o **solapada** (varias) |
| ¿Hay que estar en alguna? | **Total** (obligatorio) o **parcial** (por defecto) |

Las dos últimas son independientes: hay cuatro combinaciones. En el ejemplo, una persona puede ser dueño y empleado a la vez (solapada), pero no veterinario y auxiliar (disjunta).

### Agregación

El modelo E-R básico no permite relacionar **una relación** con otra cosa. La **agregación** lo resuelve tratando la relación como si fuera una entidad.

Ejemplo: *aplica* une veterinario, mascota y tratamiento. Queremos asociar informes a cada aplicación concreta. En lugar de crear otra relación que repita los tres participantes, se encierra *aplica* en un recuadro y se une a *informe*:

```
+---------------------------------------+
|  veterinario --- < aplica > --- mascota|
|                     |                  |
|                tratamiento             |
+---------------------------------------+
                      |
                < documenta >
                      |
                   informe
```

### Paso a tablas

**Generalización, dos métodos:**

| | 1. Una tabla por nivel | 2. Solo las subclases |
|---|---|---|
| Tablas | persona(<u>id</u>, nombre), empleado(<u>id</u>, sueldo), dueno(<u>id</u>, ...) | empleado(<u>id</u>, nombre, sueldo), dueno(<u>id</u>, nombre, ...) |
| Cuándo | Siempre sirve | Si es disjunta **y** total |
| Inconveniente | Hay que reunir tablas para verlo todo | Difícil apuntar a «persona» con una clave externa; si es solapada, repite datos |

En el método 1, la clave de cada subclase es además clave externa hacia la superclase.

**Agregación:** la tabla de *documenta* lleva la clave de *aplica*, la de *informe* y sus propios atributos. El recuadro no necesita una tabla nueva: sirve la de *aplica*.

## 7.9 Otras notaciones (p. 156)

No hay un estándar único, así que lee siempre la leyenda del diagrama.

| Notación | Rasgo distintivo |
|---|---|
| **Chen** (la original) | Atributos en óvalos; generalización con triángulo |
| **1 y \*** | Se escriben sobre las líneas |
| **Pata de gallo** (*crow's foot*, IDEF1X) | La línea se abre en tres en el lado varios; barra = obligatorio, círculo = opcional; sin rombos |
| **UML** | Diagramas de clases |

### UML

Abarca todo el software, no solo los datos: diagramas de **clases**, de **casos de uso**, de **actividad** y de **implementación**. El de clases es el parecido al E-R:

| E-R | UML |
|---|---|
| Conjunto de entidades | Clase, que además tiene métodos |
| Relación binaria | Asociación: una línea con nombre |
| Atributos de la relación | Clase de asociación, con línea discontinua |
| Derivado | Método |

- Los prefijos `+`, `-` y `#` significan público, privado y protegido.
- La «agregación» de UML significa «contiene a» (un botiquín contiene fármacos) y **no** es la del modelo E-R.

> **Los límites van al revés.** En UML, `0..*` se escribe en el extremo **opuesto** al que se usa en E-R. Nuestro ejemplo quedaría así: `dueno 1..1 ------ 0..* mascota`.

## 7.10 Otros aspectos del diseño (p. 159)

- **Restricciones:** declararlas en la base las hace cumplir en un solo lugar, para todas las aplicaciones. A cambio, comprobarlas cuesta tiempo en cada actualización.
- **Rendimiento:** hay dos medidas. La **productividad** es cuántas transacciones se completan por unidad de tiempo; el **tiempo de respuesta**, cuánto tarda una. Mejorar una puede perjudicar a la otra. Conocer las consultas frecuentes ayuda a elegir índices, que aceleran las lecturas y ralentizan las escrituras.
- **Autorización:** a veces conviene separar una tabla en varias para dar permisos distintos, por ejemplo sueldos y datos médicos.
- **Flujos de trabajo:** los datos pasan por personas y fases (solicitud → revisión → pago). El diseño puede tener que guardar también ese estado.
- **Evolución:** separa las reglas permanentes de las que pueden cambiar. Si hoy cada veterinario tiene una sede pero mañana podría tener dos, quizá convenga una relación aparte.
- **Personas:** el diseño exige hablar continuamente con los usuarios y con los expertos en el tema.

## Receta para resolver un ejercicio

1. Subraya los **sustantivos**: candidatos a entidad o atributo.
2. Subraya los **verbos**: candidatos a relación.
3. Asigna atributos y elige claves.
4. Decide la cardinalidad preguntando en los dos sentidos.
5. Decide la participación: ¿puede existir uno sin el otro?
6. Busca entidades débiles, recursivas y jerarquías.
7. Quita atributos que repitan una relación.
8. Comprueba que se pueden responder las consultas pedidas.
9. Pasa a tablas.

## Errores frecuentes

- Poner la flecha en el lado equivocado: en este libro apunta al lado **uno**.
- Confundir cardinalidad (máximo) con participación (mínimo).
- Crear una tabla para cada relación varios a uno.
- Poner un atributo de una relación varios a varios en una de las entidades.
- Olvidar que en una relación no caben parejas repetidas.
- Leer los límites de UML como si fueran de E-R.

## Preguntas de repaso

1. Un libro puede tener varios autores y un autor, varios libros. ¿Cuántas tablas salen?
2. ¿Dónde pondrías el orden de firma de cada autor en un libro?
3. En un hotel, las habitaciones se numeran por planta y los números se repiten en cada planta. ¿Qué es *habitación*?
4. ¿Qué diferencia hay entre `0..1` y `1..1` en una línea?
5. ¿Cuándo es adecuado el método 2 para una generalización?
6. ¿Por qué *atiende* (veterinario, mascota) con un atributo `fecha` no permite registrar dos visitas?
7. Pasa a tablas: *empleado* (dni, nombre) con la relación recursiva *supervisa*, uno a varios.

<details>
<summary>Respuestas</summary>

1. Tres: libro, autor y la de la relación, con ambas claves.
2. En la relación: depende de la pareja libro-autor.
3. Una entidad débil respecto de *planta*, con el número como discriminador.
4. Ambas permiten como máximo una; `1..1` además la exige (participación total).
5. Cuando es disjunta y total.
6. Porque la relación se identifica solo por la pareja, que no puede repetirse. Hay que convertir la cita en entidad o hacer la fecha multivalorada.
7. Una sola tabla: empleado(<u>dni</u>, nombre, dni_supervisor), con `dni_supervisor` como clave externa a la propia tabla y nulo para quien no tenga supervisor.

</details>

Los ejercicios del propio libro empiezan en la p. 162.
