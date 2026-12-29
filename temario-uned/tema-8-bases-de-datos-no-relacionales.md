# Tema 8. Bases de datos no relacionales

> **Tema 8 del curso virtual · Sin capítulo asignado del libro.**
> ⚠️ Estos apuntes **no salen del libro**: están escritos a partir de conocimientos generales. Contrástalos con el material que el equipo docente publique para este tema, que es lo que entra en el examen.
> **Lo que sí está en el libro** (6.ª ed.), resumido en el [tema 7](tema-7-cap-19-bases-datos-distribuidas.md): el teorema CAP y BASE (19.6.6, p. 420), y los almacenes de datos en la nube, clave-valor, JSON y tabletas (19.9, p. 424). También son cercanos los caps. 22 (orientadas a objetos) y 23 (XML).

> **De dónde sale cada cosa**
>
> - ✏️ **Añadido por Claude:** todo este tema, salvo lo marcado con 📘. Está escrito con conocimientos generales, sin una fuente concreta.
> - 📘 **También en el libro:** ideas que el capítulo 19 explica (se indica dónde), resumidas con mis palabras.

**La idea en una frase:** renuncian a parte de lo que ofrece el modelo relacional (esquema fijo, reuniones, transacciones generales) para ganar flexibilidad o repartirse mejor entre muchas máquinas.

## ✏️ 1. Qué son y por qué aparecen

**NoSQL** suele leerse como *Not Only SQL*, «no solo SQL». No es un modelo, sino una etiqueta para varios muy distintos.

Se popularizaron a finales de los 2000 con las grandes webs, por:

- **Volumen y tráfico** que no caben en una sola máquina.
- **Datos variados**, con campos que cambian de un registro a otro.
- **Disponibilidad:** seguir funcionando aunque caigan servidores.
- **Desajuste de impedancia:** los programas usan objetos anidados; las tablas son planas.

| | Relacional | No relacional (en general) |
|---|---|---|
| Esquema | Fijo y previo | Flexible |
| Relaciones | Claves externas y reuniones | Datos anidados o duplicados; en grafos, aristas |
| Consultas | SQL estándar | Propias de cada sistema |
| Transacciones | ACID entre varias tablas | A menudo limitadas a un registro; varía |
| Crecimiento | Sobre todo vertical | Horizontal, por diseño |
| Diseño | Según los **datos** | Según las **consultas** |

**Escalado vertical:** una máquina más potente. **Horizontal:** más máquinas.

**Esquema flexible no es «sin esquema»:** alguien debe saber qué campos hay. Pasa de comprobarlo la base al escribir (*schema-on-write*) a comprobarlo la aplicación al leer (*schema-on-read*).

## ✏️ 2. Los cuatro modelos principales

Usamos la misma información en todos: Nala, gata de Marta Toledo, con dos citas.

### 2.1 Clave-valor

Un diccionario gigante. La base no entiende el valor: solo lo guarda y lo devuelve.

```
"mascota:1"      → {"nombre":"Nala","especie":"gato"}
"sesion:a8f3"    → {"usuario":"marta","caduca":1800}
```

- **Operaciones:** `get` y `put` (📘 19.9.1, p. 425) y `delete`.
- **A favor:** rapidísimo y fácil de repartir por la clave.
- **En contra:** no se busca por contenido («todos los gatos»), salvo que mantengas tú otra clave.
- **Uso:** cachés, sesiones, carritos.
- **Ejemplos:** Redis, Amazon DynamoDB (también admite documentos), Riak.

### 2.2 Documentos

Cada registro es un **documento**, normalmente JSON (📘 19.9.1, p. 425) o similar, que la base sí entiende: se puede consultar e indexar por sus campos. Se agrupan en **colecciones**.

```json
{
  "_id": 1,
  "nombre": "Nala",
  "especie": "gato",
  "dueno": { "id": 10, "nombre": "Marta Toledo" },
  "citas": [
    { "fecha": "2026-03-02", "motivo": "vacuna", "precio": 30 },
    { "fecha": "2026-05-11", "motivo": "revision", "precio": 40 }
  ]
}
```

Consulta al estilo de MongoDB, gatos con alguna cita de más de 35 €:

```javascript
db.mascotas.find({ especie: "gato", "citas.precio": { $gt: 35 } })
```

**La decisión clave: ¿incrustar o referenciar?**

| | Incrustar | Referenciar (guardar el id) |
|---|---|---|
| Conviene si | Se leen juntos y son pocos | Se comparten, cambian mucho o crecen sin límite |
| Ventaja | Una sola lectura | Sin copias que actualizar |
| Riesgo | Duplicados y documentos enormes | Varias lecturas o una reunión |

Aquí las citas van incrustadas, porque pertenecen a una mascota. El nombre del dueño está **duplicado**: si cambia, hay que modificarlo en todas sus mascotas.

- **Uso:** catálogos, gestores de contenidos, perfiles.
- **Ejemplos:** MongoDB, CouchDB, Firestore.

### 2.3 Familias de columnas

Tablas de filas con una **clave**, donde cada fila puede tener columnas distintas, agrupadas en **familias**. Se diseñan una tabla por cada consulta importante.

Al estilo de Cassandra, para *citas de una mascota, de la más reciente a la más antigua*:

```sql
create table citas_por_mascota (
    id_mascota int,
    fecha      date,
    motivo     text,
    precio     decimal,
    primary key ((id_mascota), fecha)
) with clustering order by (fecha desc);
```

- **Clave de partición** (`id_mascota`): decide en qué nodo está.
- **Clave de agrupación** (`fecha`): ordena dentro de la partición.
- Aquí solo cabe una cita por mascota y día; con más haría falta añadir otra columna a la clave.
- Buscar por veterinario exigiría **otra tabla** con los datos repetidos.
- **A favor:** enorme capacidad de escritura.
- **Uso:** sensores, registros, mensajería, series temporales.
- **Ejemplos:** Cassandra, HBase; parten de ideas de Bigtable, de Google.

**No confundir** con el **almacenamiento por columnas** de las bases analíticas, que guarda juntos los valores de una columna para sumar rápido.

### 2.4 Grafos

**Nodos** y **aristas**, ambos con propiedades. Lo importante son las relaciones.

```
(Marta:Dueno)-[:TIENE]->(Nala:Mascota)-[:ATENDIDA_POR {fecha}]->(Ada:Veterinario)
```

En Cypher, el lenguaje de Neo4j: otros dueños atendidos por el mismo veterinario que las mascotas de Marta.

```cypher
MATCH (:Dueno {nombre: 'Marta Toledo'})-[:TIENE]->(:Mascota)
      -[:ATENDIDA_POR]->(v:Veterinario)
      <-[:ATENDIDA_POR]-(:Mascota)<-[:TIENE]-(otro:Dueno)
WHERE otro.nombre <> 'Marta Toledo'
RETURN DISTINCT otro.nombre
```

En SQL serían varias reuniones, y si el número de saltos es variable, una consulta recursiva.

- **A favor:** recorrer relaciones de muchos saltos.
- **En contra:** difícil de repartir entre máquinas, porque se cortan aristas.
- **Uso:** redes sociales, recomendaciones, fraude, rutas.
- **Ejemplos:** Neo4j; también los almacenes de tripletas **RDF** (sujeto, predicado, objeto), que se consultan con **SPARQL**.

### Comparación

| Modelo | Se busca por | Relaciones | Se elige para |
|---|---|---|---|
| Clave-valor | La clave | No | Velocidad y sencillez |
| Documentos | Cualquier campo | Anidadas o por id | Datos variados y jerárquicos |
| Familias de columnas | La clave de partición | No | Escrituras masivas |
| Grafos | Patrones de conexión | **Son lo principal** | Datos muy conectados |

### Otros

- **Orientadas a objetos:** guardan los objetos del programa tal cual, con herencia e identidad (cap. 22).
- **XML:** documentos con etiquetas, consultados con XPath y XQuery (cap. 23).
- **Motores de búsqueda:** índices invertidos, como Elasticsearch ([tema 5](tema-5-cap-21-recuperacion-informacion.md)).
- **Series temporales** y **vectoriales** (búsqueda por parecido).
- **Multimodelo:** varios en uno. PostgreSQL, por ejemplo, guarda y consulta JSON.

## ✏️ 3. Repartir los datos

**Fragmentar** (*sharding*) es dar a cada nodo una parte; **replicar**, guardar copias. Se combinan: fragmentar da capacidad, replicar da disponibilidad.

### Fragmentación

| Por | Ventaja | Inconveniente |
|---|---|---|
| **Rangos** de la clave | Búsquedas por intervalos | Puntos calientes: si la clave es la fecha, todo va al último nodo |
| **Asociación** (*hash*) | Reparto uniforme | Los intervalos obligan a preguntar a todos |

Con `hash(clave) mod N`, añadir un nodo recoloca casi todo. La **asociación consistente** lo evita: nodos y claves se sitúan en un anillo y cada clave va al siguiente nodo. Al añadir uno solo se mueve su parte.

### Replicación

- **Maestro-réplicas:** se escribe en uno y se copia al resto. Sencillo; si cae el maestro, hay que elegir otro.
- **Sin maestro:** se escribe y se lee en varios nodos.
- **Síncrona:** espera a las copias; más segura y lenta. **Asíncrona:** no espera; una réplica puede ir atrasada.

**Quórum:** con N copias, se escribe en W y se lee de R. Si **R + W > N**, todo grupo de lectura coincide al menos en un nodo con el de la última escritura.

| N | W | R | ¿Se solapan? |
|---|---|---|---|
| 3 | 2 | 2 | Sí (4 > 3) |
| 3 | 3 | 1 | Sí; lecturas rápidas, escrituras frágiles |
| 3 | 1 | 1 | No; rápido, puede leer valores antiguos |

## 📘✏️ 4. Teorema CAP

📘 *El teorema y la necesidad de elegir entre C y A están en 19.6.6, p. 420.* ✏️ *Lo demás (CP/AP por producto, comparación con ACID, PACELC) es añadido.*

En un sistema distribuido, no se pueden garantizar a la vez las tres:

- **C, consistencia:** toda lectura ve la última escritura.
- **A, disponibilidad:** todo nodo que funciona responde.
- **P, tolerancia a particiones:** sigue aunque se corte la red entre nodos.

Los cortes de red ocurren se quiera o no, así que la elección real es: **cuando hay una partición, ¿C o A?**

- **CP:** rechaza peticiones antes que dar datos dudosos. Lógico para saldos.
- **AP:** responde siempre, quizá con datos atrasados. Lógico para «me gusta» o carritos.

Dos matices:

- **La C de CAP no es la de ACID.** En ACID es cumplir las restricciones; en CAP, que todas las copias se vean iguales.
- Clasificar un producto entero como CP o AP simplifica demasiado: muchos permiten elegirlo por operación.

**PACELC** lo completa: si hay partición (P), se elige entre A y C; si no (E, *else*), entre **latencia** (L) y consistencia (C).

## 📘✏️ 5. BASE y consistencia eventual

📘 *BASE y la detección de copias divergentes están en 19.6.6, p. 420.* ✏️ *Las garantías intermedias y los CRDT son añadidos.*

| ACID | BASE |
|---|---|
| Correcto en todo momento | **B**asically **A**vailable: casi siempre responde |
| Estados bien definidos | **S**oft state: el estado puede cambiar solo, al propagarse las copias |
| Consistencia inmediata | **E**ventually consistent: las copias acabarán coincidiendo |

**Consistencia eventual:** si dejan de llegar escrituras, todas las copias terminan iguales. *Eventual* aquí significa «al final», no «quizá».

Garantías intermedias útiles:

- **Leer lo propio:** ves tus cambios al momento.
- **Lecturas monótonas:** no retrocedes a un valor más antiguo.
- **Causal:** nadie ve una respuesta antes que su pregunta.

**Conflictos:** si dos copias cambian a la vez, se puede quedar la última escritura (sencillo, pero pierde datos), detectar el conflicto con **relojes vectoriales** y que lo resuelva la aplicación, o usar estructuras que se fusionan solas (**CRDT**).

## ✏️ 6. Procesar grandes volúmenes: MapReduce

Llevar el cálculo a donde están los datos, en dos funciones:

1. **Map:** cada nodo convierte sus registros en pares (clave, valor).
2. Se agrupan los pares por clave.
3. **Reduce:** se combinan los valores de cada clave.

Ejemplo, *ingresos por especie* (suponiendo que cada cita lleva anotada la especie):

```
map(cita)              → (especie, precio)
agrupar                → gato: [30, 40]   perro: [55]
reduce(especie, lista) → (gato, 70)  (perro, 55)
```

Lo popularizó Hadoop; sistemas posteriores como Spark trabajan más en memoria.

## ✏️ 7. ¿Cuál elegir?

| Necesidad | Opción razonable |
|---|---|
| Datos estructurados, integridad, consultas variadas | **Relacional** |
| Caché o sesiones | Clave-valor |
| Registros de forma variable | Documentos |
| Millones de escrituras por segundo con consultas conocidas | Familias de columnas |
| Relaciones de muchos saltos | Grafos |

- **Persistencia políglota:** usar varias a la vez, cada una para lo suyo. El precio es mantenerlas coordinadas.
- **NewSQL:** sistemas distribuidos que mantienen SQL y transacciones ACID, como Google Spanner o CockroachDB.
- Las fronteras se difuminan: MongoDB admite transacciones entre varios documentos desde la versión 4.0, y los sistemas relacionales admiten JSON.

## ✏️ Errores frecuentes

- «NoSQL es más rápido»: solo para ciertos accesos.
- «No tiene esquema»: está en el código de la aplicación.
- «CAP es elegir dos de tres libremente»: la P no es opcional en la práctica.
- «NoSQL no tiene transacciones»: depende del sistema.
- Diseñar documentos o columnas como si fueran tablas normalizadas.

## ✏️ Preguntas de repaso

1. ¿Por qué un almacén clave-valor no puede responder «todos los gatos»?
2. ¿Incrustarías las citas en el documento del veterinario?
3. N = 5, W = 3. ¿Qué R mínimo asegura el solapamiento?
4. Se corta la red entre dos centros. ¿Qué hace un sistema CP? ¿Y uno AP?
5. ¿En qué se diferencian la C de ACID y la de CAP?
6. ¿Qué clave de partición es mala para registros de sensores: la fecha o el id del sensor?
7. ¿Qué modelo usarías para «clientes que compraron lo mismo que tú»?

<details>
<summary>Respuestas</summary>

1. No interpreta los valores: solo localiza por clave.
2. Mejor no: crecerían sin límite y se suelen consultar por mascota o fecha.
3. R = 3, porque 3 + 3 > 5.
4. CP: el lado que no puede asegurar la consistencia deja de atender. AP: ambos siguen y luego se reconcilian.
5. ACID: respetar las restricciones. CAP: todas las lecturas ven la última escritura.
6. La fecha: todas las escrituras de un día van al mismo nodo.
7. Grafos, aunque a pequeña escala también vale el relacional.

</details>
