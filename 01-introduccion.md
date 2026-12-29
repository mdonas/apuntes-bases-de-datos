# Capítulo 1. Introducción a las bases de datos

> Apuntes propios de estudio basados en el capítulo 1 de *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan). Explicaciones resumidas y ejemplos originales.
> Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

**La idea en una frase:** un SGBD guarda datos relacionados entre sí y se ocupa por ti de lo difícil: que sean coherentes, seguros, rápidos de consultar y que sobrevivan a los fallos.

En los ejemplos uso una **clínica veterinaria** con dueños, mascotas, veterinarios y citas.

## 1.1 Qué es y para qué se usa (p. 20)

- **Base de datos:** los datos.
- **SGBD** (sistema gestor de bases de datos): los datos más los programas que los gestionan (Oracle, PostgreSQL, MySQL...).

Se usan en casi todo: empresas, bancos, universidades, aerolíneas, telefonía, comercio electrónico. Antes se accedía a ellas a través de intermediarios; con los cajeros y, sobre todo, la web, las usamos directamente, muchas veces sin darnos cuenta.

## 1.2 Por qué no bastan los archivos (p. 21)

Antes de los SGBD, cada programa guardaba sus propios archivos. Problemas:

| Problema | En la clínica |
|---|---|
| **Redundancia e inconsistencia** | El teléfono del dueño está en dos archivos y solo se actualiza uno |
| **Acceso difícil** | Cada pregunta nueva («gatos sin vacunar») exige otro programa |
| **Aislamiento** | Datos repartidos en archivos con formatos distintos |
| **Integridad** | La regla «el peso es mayor que 0» queda escondida en el código |
| **Atomicidad** | Un corte de luz deja una operación a medias |
| **Concurrencia** | Dos recepcionistas reservan el mismo hueco a la vez |
| **Seguridad** | Es difícil mostrar a cada persona solo lo que le corresponde |

**La actualización perdida**, el caso típico de concurrencia: quedan 5 vacunas. Ana lee 5 y Luis lee 5. Cada uno gasta una y escribe 4. Se han usado dos, pero el sistema cree que quedan 4 en vez de 3.

## 1.3 Visión de los datos (p. 22)

### Tres niveles de abstracción

| Nivel | Responde a | Quién lo usa |
|---|---|---|
| **Vistas** (el más alto) | ¿Qué parte ve cada usuario? | Usuarios finales |
| **Lógico** | ¿Qué datos hay y cómo se relacionan? | Programadores y administradores |
| **Físico** (el más bajo) | ¿Cómo se guardan en el disco? | El SGBD y, en parte, el administrador |

Las vistas simplifican y también protegen: recepción puede ver las citas sin ver los sueldos.

**Independencia física:** se puede cambiar el almacenamiento (por ejemplo, añadir un índice) sin reescribir las aplicaciones.

### Esquema y ejemplar

- **Esquema:** el diseño. Cambia poco. Como la declaración de una variable.
- **Ejemplar** (o instancia): el contenido en un momento dado. Cambia continuamente. Como el valor de la variable.

Hay esquema físico, esquema lógico y **subesquemas** (los de las vistas). El lógico es el que más afecta a los programas.

### Modelos de datos

Un modelo es el conjunto de conceptos con el que describimos los datos, sus relaciones, su significado y sus restricciones.

- **Relacional:** todo son tablas. Es el más usado.
- **Entidad-relación (E-R):** objetos y asociaciones entre ellos. Sirve para diseñar.
- **Basado en objetos:** añade ideas de la orientación a objetos; el **relacional orientado a objetos** mezcla ambos mundos.
- **Semiestructurado:** elementos del mismo tipo pueden tener atributos distintos (XML).
- **De red y jerárquico:** los antiguos, muy atados al almacenamiento.

## 1.4 Lenguajes (p. 24)

En la práctica, **SQL** cubre los dos papeles:

- **LMD** (manipulación): consultar, insertar, borrar y modificar.
  - *Procedimental:* dices qué quieres **y cómo** obtenerlo.
  - *Declarativo:* dices solo **qué** quieres; el sistema busca un camino eficiente.
  - La parte que solo recupera información es el **lenguaje de consultas**.
- **LDD** (definición): crea el esquema y sus reglas. Su resultado se guarda en el **diccionario de datos**, que contiene **metadatos** (datos sobre los datos).

### Reglas que se pueden declarar

| Tipo | Ejemplo |
|---|---|
| **Dominio** | `peso` es numérico |
| **Integridad referencial** | Toda cita apunta a una mascota que existe |
| **Aserto** | Condición general: «ningún veterinario tiene más de 20 citas al día» |
| **Autorización** | Quién puede leer, insertar, actualizar o eliminar |

Dominio e integridad referencial son casos particulares de aserto. El SGBD comprueba las reglas al modificar los datos y, normalmente, rechaza lo que las incumple.

## 1.5 Bases de datos relacionales (p. 25)

Una **tabla** tiene columnas con nombre único (atributos) y filas (registros).

**mascota**

| id | nombre | especie | id_dueno |
|---|---|---|---|
| 1 | Nala | gato | 10 |
| 2 | Tor | perro | 11 |
| 3 | Kiwi | loro | 10 |

**dueno**

| id_dueno | nombre | ciudad |
|---|---|---|
| 10 | Marta | Toledo |
| 11 | Iker | Bilbao |

Crear una tabla (LDD):

```sql
create table dueno (
    id_dueno numeric(5),
    nombre   varchar(30),
    ciudad   varchar(30)
);
```

Consultar una tabla (LMD):

```sql
select nombre
from mascota
where especie = 'gato';        -- Nala
```

Combinar dos tablas:

```sql
select mascota.nombre, dueno.nombre
from mascota, dueno
where mascota.id_dueno = dueno.id_dueno
  and dueno.ciudad = 'Toledo'; -- Nala y Kiwi, ambas de Marta
```

Una consulta SQL recibe tablas y **siempre devuelve una tabla**.

### SQL desde un programa

SQL no lo calcula todo ni gestiona pantallas o red. Por eso se usa desde un **lenguaje anfitrión** (Java, C...) de dos formas:

1. **Mediante una API:** ODBC (pensada para C y otros) o JDBC (Java).
2. **SQL incrustado:** las sentencias van dentro del código y un **precompilador** las traduce.

## 1.6 Diseño de bases de datos (p. 26)

1. **Requisitos:** hablar con los usuarios y averiguar qué datos necesitan.
2. **Diseño conceptual:** plasmarlo en un modelo, normalmente E-R. Se contrasta con los **requisitos funcionales**, es decir, las operaciones que se harán.
3. **Diseño lógico:** convertirlo en tablas.
4. **Diseño físico:** decidir archivos e índices.

El libro recorre este proceso con una universidad: departamentos, asignaturas, profesores, estudiantes, aulas, secciones, docencia y matrículas. Conviene conocerlo porque reaparece en todo el texto.

### Modelo E-R

- **Entidad:** algo distinguible del mundo real (la gata Nala).
- **Atributo:** propiedad que la describe (nombre, especie).
- **Relación:** asociación entre entidades (Marta *tiene* a Nala).
- **Conjunto** de entidades o de relaciones: todas las del mismo tipo.
- **Cardinalidad:** con cuántas entidades puede asociarse otra (un dueño, varias mascotas).

En el diagrama, de estilo UML, las entidades son rectángulos y las relaciones, rombos:

```
[ dueno ] ----< tiene >---- [ mascota ]
```

### Normalización

Otra vía de diseño: partir de los atributos y repartirlos bien en tablas, apoyándose en las **dependencias funcionales**. Evita dos defectos:

- **Repetir información.** Si juntamos dueño y mascota en una tabla, la ciudad de Marta aparece una vez por mascota. Si se muda, hay que cambiar todas las filas.
- **No poder representar algo.** En esa tabla no cabe un dueño que aún no tiene mascota, salvo usando **nulos** (valor desconocido o inexistente), que conviene evitar.

## 1.7 Cómo funciona por dentro (p. 28)

El disco es muy lento comparado con la memoria, así que gran parte del SGBD existe para **mover los menos datos posibles** entre ambos.

**Gestor de almacenamiento** (habla con el disco):

- *Autorizaciones e integridad:* comprueba permisos y reglas.
- *Transacciones:* mantiene la coherencia ante fallos y concurrencia.
- *Archivos:* reparte el espacio en disco.
- *Memoria intermedia:* decide qué se mantiene en RAM. Permite manejar bases mayores que la memoria.

Guarda en disco los **archivos de datos**, el **diccionario de datos** y los **índices**, que localizan filas sin recorrer toda la tabla, como el índice de un libro. La **asociación** (*hashing*) es una alternativa a veces más rápida.

**Procesador de consultas:**

1. *Intérprete del LDD:* registra las definiciones en el diccionario.
2. *Compilador del LMD:* genera planes posibles y **optimiza**, es decir, elige el de menor coste.
3. *Motor de evaluación:* ejecuta el plan.

## 1.8 Transacciones (p. 29)

Una **transacción** agrupa operaciones que forman una sola acción lógica. Ejemplo: pasar 30 € del bono de Marta al de Iker.

| Propiedad | Significado | En el ejemplo |
|---|---|---|
| **Atomicidad** | Todo o nada | No se resta a Marta sin sumar a Iker |
| **Consistencia** | Se respetan las reglas | La suma de ambos saldos no cambia |
| **Durabilidad** | Lo confirmado permanece | Un apagón posterior no lo borra |

Durante la transacción puede haber una incoherencia pasajera; lo importante es que no quede al terminar.

**Quién hace qué:**

- El **programador** define bien la transacción: restar y sumar van juntos.
- El **gestor de recuperación** garantiza atomicidad y durabilidad, deshaciendo lo incompleto.
- El **gestor de control de concurrencia** evita que las transacciones simultáneas se estorben.

## 1.9 Arquitectura (p. 29)

Una base puede ser **centralizada**, **cliente-servidor**, **paralela** (varios procesadores) o **distribuida** (varios lugares).

| | Dos capas | Tres capas |
|---|---|---|
| Recorrido | Cliente → base de datos | Cliente → servidor de aplicaciones → base de datos |
| Lógica de negocio | En el cliente | En el servidor de aplicaciones |
| Adecuada para | Aplicaciones pequeñas | Web y aplicaciones grandes |

Con tres capas, si cambia una regla se modifica en un solo sitio, no en cada cliente.

## 1.10 Minería y análisis de datos (p. 31)

- **Minería de datos:** encontrar patrones útiles en grandes volúmenes de forma semiautomática. Se parece al aprendizaje automático, pero con muchos datos guardados en disco. Requiere personas que preparen los datos y juzguen los resultados. Una regla posible: «quien adopta un cachorro suele comprar pienso ese mes»; se cumple a menudo, no siempre.
- **Almacén de datos** (*data warehouse*): reúne datos de varias fuentes con un esquema común para analizarlos.
- **Recuperación de información:** búsqueda en textos no estructurados, por palabras clave y relevancia.

## 1.11 Bases de datos específicas (p. 31)

- **Orientadas a objetos:** E-R más encapsulación, métodos, identidad y herencia.
- **Relacionales orientadas a objetos:** tablas con tipos complejos y colecciones.
- **Semiestructuradas:** estructura flexible y anidada. XML destaca para intercambiar datos.

## 1.12 Usuarios y administrador (p. 32)

| Usuario | Cómo trabaja |
|---|---|
| **Normal** | Usa formularios e informes ya hechos |
| **Programador de aplicaciones** | Crea esos programas |
| **Sofisticado** | Escribe consultas o usa herramientas de análisis |
| **Especializado** | Crea aplicaciones poco convencionales (CAD, sistemas expertos) |

El **administrador (ABD)** tiene el control central: define el esquema, elige las estructuras de almacenamiento, modifica ambos cuando hace falta, concede permisos y se encarga del mantenimiento (copias de seguridad, espacio libre y rendimiento).

## 1.13 Historia (p. 32)

| Época | Lo importante |
|---|---|
| Principios del s. XX | Tarjetas perforadas de Hollerith |
| Años 50 y principios de los 60 | Cintas: lectura solo secuencial |
| Finales de los 60 y 70 | Discos con acceso directo; modelos de red y jerárquico; **Codd propone el modelo relacional (1970)** |
| Años 80 | El relacional se vuelve rápido (System R de IBM, Ingres) y se impone; se investigan las bases paralelas, distribuidas y de objetos |
| Primeros 90 | Ayuda a la toma de decisiones, productos paralelos, extensiones de objetos |
| Finales de los 90 | La web exige mucha carga y disponibilidad 24 × 7 |
| Años 2000 | XML y XQuery, autoadministración, software libre (PostgreSQL, MySQL), almacenes por columnas y sistemas distribuidos a gran escala |

**Por qué ganó el relacional:** el programador se ocupa del qué y el sistema, del cómo. Antes había que programar a mano el recorrido por los datos.

## Errores frecuentes

- Confundir **base de datos** (los datos) con **SGBD** (datos y programas).
- Confundir **esquema** (diseño) con **ejemplar** (contenido).
- Creer que declarativo significa ineficiente: la eficiencia la busca el optimizador.
- Atribuir toda la consistencia al SGBD: si la transacción está mal programada, no puede adivinarlo.

## Preguntas de repaso

1. ¿Qué es la independencia física y por qué interesa?
2. Dos personas compran la última entrada a la vez. ¿Qué problema es?
3. ¿En qué se diferencian el LDD y el LMD?
4. ¿Qué guarda el diccionario de datos?
5. ¿Por qué es mala idea una única tabla con dueños y mascotas?
6. ¿Qué componente deshace una transacción interrumpida?
7. ¿Por qué convienen tres capas en la web?

<details>
<summary>Respuestas</summary>

1. Poder cambiar el almacenamiento sin tocar las aplicaciones; permite mejorar el rendimiento sin reescribir código.
2. Una anomalía de acceso concurrente.
3. El LDD define la estructura y las reglas; el LMD consulta y modifica el contenido.
4. Metadatos: esquemas, restricciones y permisos.
5. Repite los datos del dueño y no admite dueños sin mascota sin recurrir a nulos.
6. El gestor de recuperación, parte del gestor de transacciones.
7. La lógica queda centralizada, el cliente no accede directamente a la base y se atienden mejor muchos usuarios.

</details>

Los ejercicios del propio libro están en la p. 35.
