# Tema 5. Recuperación de información

> **Tema 5 del curso virtual · Capítulo 21 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** cómo encontrar, entre muchísimos textos sin estructura, los que interesan a quien busca unas palabras, y cómo ponerlos en buen orden.

## 📘 21.1 Descripción general (p. 452)

La **recuperación de información** trabaja con **documentos** sin esquema: artículos, páginas web, fichas de biblioteca. El usuario da unas **palabras clave** y el sistema devuelve los documentos que las contienen. También sirve para vídeos o imágenes si tienen palabras descriptivas asociadas.

| | Base de datos | Recuperación de información |
|---|---|---|
| Datos | Estructurados, con esquema | Texto sin estructura |
| Consulta | Precisa (SQL) | Aproximada (palabras clave) |
| Resultado | Todo lo que cumple la condición | Lista **ordenada por relevancia** |
| Preocupaciones propias | Transacciones, concurrencia, actualizaciones | Relevancia, búsqueda aproximada, grandes colecciones |

- **Conectivas:** `gato and vacuna`, `gato or perro`, `gato not siamés`. Si no se escribe ninguna, se supone `and`.
- **Recuperación de texto completo:** todas las palabras del documento cuentan como clave. A cada una se la llama **término**.
- Los buscadores actuales van más allá: intentan deducir qué necesita el usuario y muestran mapas, resultados deportivos, etc.

Algunos sistemas no exigen que aparezcan todas las palabras: devuelven los documentos que tienen al menos una y los ordenan por relevancia.

## 📘 21.2 Clasificación por relevancia según los términos (p. 453)

Una búsqueda puede dar millones de aciertos: hay que ordenarlos.

### TF-IDF

**1. Frecuencia del término (TF):** cuánto importa el término *t* en el documento *d*.

TF(d, t) = log(1 + n(d, t) / n(d))

- n(d, t): apariciones de *t* en *d*.
- n(d): total de términos de *d*.

Se divide por la longitud porque aparecer 5 veces en 50 palabras dice más que en 5 000. El logaritmo refleja que diez apariciones no hacen al documento diez veces más relevante. Se puede dar más peso si sale en el título, en el resumen o al principio.

**2. Frecuencia inversa de documentos (IDF):** cuánto distingue el término. Las palabras raras pesan más.

IDF(t) = 1 / n(t), donde n(t) es el número de documentos que contienen *t*.

✏️ *(Es la definición del libro. En otros textos verás log(N / n(t)).)*

**3. Relevancia** del documento para la consulta Q:

r(d, Q) = Σ<sub>t∈Q</sub> TF(d, t) · IDF(t)

✏️ **Ejemplo.** Consulta *gato vacuna*. «Gato» está en 20 documentos; «vacuna», en 4. Con logaritmo natural:

| | Términos | gato | vacuna | Cálculo | r |
|---|---|---|---|---|---|
| d1 | 100 | 4 | 2 | ln 1,04 / 20 + ln 1,02 / 4 | **0,0069** |
| d2 | 50 | 5 | 0 | ln 1,1 / 20 + 0 | 0,0048 |

Gana d1: tiene menos densidad de «gato», pero incluye la palabra rara.

**Otros ajustes:**

- **Palabras de parada:** «de», «el», «y»... Están en todas partes, así que no se indexan y se ignoran en la consulta.
- **Proximidad:** si los términos aparecen cerca, el documento sube.
- El usuario puede asignar pesos p(t) a los términos; cada sumando se multiplica por el suyo.

Normalmente solo se devuelven los primeros resultados.

### Recuperación basada en la semejanza

Dado un documento A, hallar otros **parecidos**. Se pueden tomar los *k* términos de A con mayor TF · IDF y buscar con ellos.

**Modelo de espacio vectorial:** cada documento es un vector, con una dimensión por palabra y valor r(d, t) = TF(d, t) · IDF(t). La **métrica del coseno** mide el ángulo entre dos:

sem(d, e) = Σ r(d, tᵢ) · r(e, tᵢ) / ( √Σ r(d, tᵢ)² · √Σ r(e, tᵢ)² )

- **1:** misma dirección, como un documento consigo mismo.
- **0:** ningún término en común.

**Realimentación de la relevancia:** el usuario marca los resultados que le sirven y el sistema busca otros parecidos a esos.

Los resultados se pueden **agrupar** por tema para mostrar variedad, y las copias de un mismo contenido deben reducirse a una.

## 📘 21.3 Relevancia según los hipervínculos (p. 454)

En la web, TF-IDF no basta: muchísimas páginas contienen los términos y es fácil hacer trampas. Los enlaces aportan otra pista.

### Popularidad o prestigio

A igualdad de términos, primero la página más **popular**. ¿Cómo medirla?

- Contar visitas: los sitios no suelen dar el dato y podrían mentir.
- Contar enlaces entrantes: mejor, pero muchos apuntan a la portada del sitio y no a la página concreta.
- Medir la popularidad del **sitio** entero: arregla lo anterior, pero falla en sitios que alojan páginas de muchas personas distintas.

- **Transferir prestigio:** un enlace desde una página prestigiosa vale más. Es una definición circular, que se resuelve como un sistema de ecuaciones.

### PageRank

Es la medida de Google. Se entiende con un **navegante aleatorio**: en cada paso,

- con probabilidad **δ** salta a una página cualquiera;
- con probabilidad **1 − δ** sigue al azar un enlace de la página actual.

El PageRank de una página es la probabilidad de encontrarlo allí.

P[j] = δ/N + (1 − δ) · Σᵢ ( T[i, j] · P[i] )

- N: número de páginas.
- T[i, j] = 1/Nᵢ si *i* enlaza con *j*, siendo Nᵢ los enlaces que salen de *i*; si no, 0.

Se calcula **iterando:** se empieza con 1/N en todas y se repite hasta que los valores apenas cambian.

✏️ **Ejemplo.** A enlaza con B y C; B, con C; C, con A. Con δ = 0,15:

| Página | PageRank | Por qué |
|---|---|---|
| C | 0,397 | Recibe de A y todo lo de B |
| A | 0,388 | Solo recibe un enlace, pero es de C, la más importante, que se lo da todo |
| B | 0,215 | Recibe la mitad de A |

### Otras medidas

- PageRank **no depende de la consulta**: una página muy popular puede salir arriba aunque apenas trate el tema. Ventaja: se calcula una sola vez, de antemano.
- **Clics:** qué resultados eligen los usuarios.
- **Texto ancla:** las palabras del enlace que apunta a la página. Describen bien su contenido, y se tratan casi como si fueran parte de ella.
- **HITS (nodos y autoridades):** parte solo de páginas que contienen los términos y las relacionadas. Un **nodo** (*hub*) enlaza a muchas páginas buenas; una **autoridad** tiene la información. Se definen mutuamente: una buena autoridad recibe enlaces de buenos nodos, y un buen nodo enlaza a buenas autoridades. Hay que calcularlo en cada consulta, y sale caro.

### Contaminación de los buscadores

Son trucos para subir puestos sin merecerlo (*spam*): repetir palabras, a veces invisibles, o crear conjuntos de sitios que se enlazan entre sí. Los enlaces dificultan el engaño por TF-IDF, pero no lo impiden. Una defensa es tratar el **sitio completo** como unidad. HITS es más vulnerable: basta crear un nodo que enlace a buenas autoridades para ganar puntos y pasarlos a la propia página.

### Combinarlo todo

La puntuación final mezcla TF-IDF, popularidad, texto ancla, posición en la página, etc. Los pesos se ajustan con **aprendizaje automático** a partir de resultados valorados. Los buscadores no publican su fórmula, para no dar pistas a competidores ni a tramposos.

## 📘 21.4 Sinónimos, homónimos y ontologías (p. 457)

| Problema | Ejemplo | Remedio |
|---|---|---|
| **Sinónimos:** distinta palabra, mismo significado | *perro*, *can* | Ampliar: `perro or can` |
| **Homónimos:** misma palabra, distintos significados | *banco* de sentarse o de dinero | Mirar el contexto |

Ampliar a ciegas es arriesgado: un sinónimo puede tener además otro significado y traer basura. Mejor preguntar al usuario.

- **Consultas basadas en conceptos:** se busca el concepto, no la palabra. Resuelve sinónimos e incluso otros idiomas. Desambiguar cada documento era costoso, por lo que los buscadores generales apenas lo usaban en la época del libro.
- **Ontología:** jerarquía de conceptos y relaciones. Las principales son **es-un/a** (*un gato es un mamífero*) y **parte-de** (*la pata es parte del gato*). Así, buscar «mamífero» puede encontrar textos sobre gatos.
- **WordNet** agrupa sinónimos en *synsets* y los relaciona. **Cyc** es otro gran proyecto de ontología general. También hay ontologías por especialidad, como medicina, y multilingües.
- **Web semántica:** herramientas y normas para conectar datos según su significado, con ontologías distribuidas en lugar de una central.

## 📘 21.5 Creación de índices de documentos (p. 458)

### Índice invertido

Para cada palabra, la lista de documentos que la contienen, como el índice final de un libro:

✏️ *Ejemplo añadido:*

```
gato    → d1, d4, d7
vacuna  → d1, d7, d9
```

Con posiciones sirve para la proximidad: `gato → d1/3,18 ; d4/7 ; d7/2,40`.

| Consulta | Operación | Resultado |
|---|---|---|
| gato **and** vacuna | Intersección | d1, d7 |
| gato **or** vacuna | Unión | d1, d4, d7, d9 |
| gato **not** vacuna | Diferencia | d4 |

- Cada lista se guarda en **bloques consecutivos** del disco, para leerla con una sola búsqueda. Un árbol B⁺ lleva de la palabra a su lista.
- Para clasificar se guarda también la frecuencia de cada término, a veces aproximada en pocos bits, y el número de documentos en que aparece.

### Obtener rápido los K mejores

- **Ordenar las listas por popularidad:** los mejores salen pronto y se puede parar antes de recorrerlas enteras.
- Eso ignora TF-IDF. Alternativa: partir cada lista en dos, una primera parte corta con los documentos de TF-IDF alto y otra con todos. Solo se mira la segunda si no hay suficientes resultados.

## 📘 21.6 Medida de la efectividad de la recuperación (p. 458)

Los índices pueden ser aproximados para ocupar menos:

- **Falso negativo** (falso rechazo): no aparece un documento relevante.
- **Falso positivo:** aparece uno que no lo es. Molesta menos: se puede filtrar después.

| Medida | Pregunta | Fórmula |
|---|---|---|
| **Precisión** | De lo que me das, ¿cuánto sirve? | relevantes recuperados / recuperados |
| **Recuperación** (*recall*) | De lo que sirve, ¿cuánto me das? | relevantes recuperados / relevantes |

✏️ **Ejemplo:** hay 10 documentos relevantes. El sistema devuelve 8, de los que 6 lo son. Precisión = 6/8 = **75 %**; recuperación = 6/10 = **60 %**.

- Suelen ir en direcciones opuestas: si miras más resultados, sube la recuperación y tiende a bajar la precisión. Por eso se indica la **precisión según la recuperación**, a menudo en una gráfica, o tras 10, 20... resultados.
- En una lista ordenada, un documento relevante que sale muy abajo es, en la práctica, un falso negativo: casi nadie pasa de las primeras decenas. Por eso ambas medidas dependen de **cuántos resultados se miren**.

- **¿Quién decide qué es relevante?** Personas. Hay colecciones de documentos y consultas etiquetadas a mano para comparar sistemas, como las de TREC.

## 📘 21.7 Robots de búsqueda e indexación en web (p. 459)

Los **robots** (*web crawlers*, arañas) recorren la web:

1. Parten de unas direcciones iniciales.
2. Descargan cada página y extraen sus enlaces.
3. Añaden los nuevos a la lista de pendientes, y repiten.

- La web es enorme: se recorre solo una parte, tarda semanas o meses y se reparte entre muchas máquinas.
- Una **base de datos** guarda qué direcciones faltan. Hay que **volver** cada cierto tiempo para actualizar.
- Evitan las **trampas de araña:** sitios que generan páginas sin fin.
- Las páginas pasan al cálculo de prestigio y al indexador, que pueden ser otras máquinas.
- **No se actualiza el índice que está en uso**, porque el control de concurrencia frenaría las consultas. Se prepara otra copia y se **intercambian** periódicamente.
- Para atender muchas consultas, el índice se mantiene en memoria, repartido y replicado en muchas máquinas.

## 📘 21.8 Más allá de la clasificación de las páginas (p. 460)

- **Web profunda:** información a la que solo se llega rellenando formularios, sin enlaces. Hay robots que los rellenan automáticamente.
- **Diversidad de resultados:** ante una consulta ambigua («banco»), mezclar significados, porque así casi todos encuentran algo. También se muestran imágenes, vídeos y **fragmentos**: resúmenes con las palabras buscadas o con datos útiles, como el teléfono de un restaurante.
- **Extracción de información:** convertir texto en datos. De «piso 3 hab., 2 baños, 900 €» se obtiene `(habitaciones: 3, baños: 2, precio: 900)`. Se usan patrones escritos a mano o aprendidos de ejemplos. Comete errores.
- **Respuestas a preguntas:** ante «¿quién pintó el Guernica?», devolver «Picasso» y no una lista de páginas. Se generan búsquedas, se localizan fragmentos y se extrae la respuesta. Si las fuentes discrepan en una cifra, se puede dar la media o un intervalo.
- **Consulta de datos estructurados:** palabras clave sobre tablas o XML. Buscar *Nala Ada* encontraría la cita que **conecta** a esa mascota con esa veterinaria, sin saber el esquema ni SQL. Se ordena según lo directa que sea la conexión.

## 📘 21.9 Directorios y categorías (p. 461)

Una biblioteca pone juntos los libros afines con una **jerarquía de clasificación**. Un libro físico solo puede estar en un estante, pero un documento digital puede estar en **varias categorías**. Por eso la jerarquía deja de ser un árbol y pasa a ser un **grafo dirigido acíclico (GAD)**:

```
         veterinaria
          /       \
     cirugía     felinos
          \       /
    castración de gatos
```

✏️ *(El esquema es un ejemplo mío.)* Se llega al mismo tema por dos caminos.

Un **directorio** es esa estructura con enlaces a documentos en sus nodos. Tiene dos dificultades: decidir la jerarquía y asignar cada documento, a mano o comparándolo con los ya clasificados. En Wikipedia es al revés: cada página declara a qué **categorías** pertenece; en teoría forman un GAD, aunque hay algunos ciclos por errores.

## ✏️ Errores frecuentes

- Confundir precisión y recuperación: la primera divide entre lo **devuelto**; la segunda, entre lo **relevante**.
- Creer que IDF depende del documento: depende de la colección entera.
- Creer que PageRank usa la consulta: no la usa; HITS, sí.
- Contar solo cuántos enlaces llegan: también importa de quién y cuántos más emite.

## ✏️ Preguntas de repaso

1. ¿Por qué se usan logaritmo y división en TF?
2. Un término aparece en todos los documentos. ¿Cómo es su IDF?
3. Hay 40 relevantes; se devuelven 50 y 30 lo son. Precisión y recuperación.
4. ¿Qué sucede con PageRank si δ = 1?
5. `perro → d2, d3, d8`; `gato → d3, d5, d8`. Resuelve and, or y perro not gato.
6. ¿Por qué se mantienen dos copias del índice?
7. ¿Por qué una jerarquía digital no suele ser un árbol?

<details>
<summary>Respuestas</summary>

1. La división corrige la longitud del documento; el logaritmo suaviza el efecto de repetir.
2. El menor posible: no ayuda a distinguir.
3. 30/50 = 60 %; 30/40 = 75 %.
4. Todas valen 1/N, porque los enlaces dejan de contar.
5. and: d3, d8. or: d2, d3, d5, d8. not: d2.
6. Para actualizar una mientras la otra responde consultas, sin bloqueos.
7. Porque un documento o una categoría puede estar bajo varios padres.

</details>

Los ejercicios del libro están en la p. 464.
