# Tema 6. Arquitecturas de los sistemas de bases de datos

> **Tema 6 del curso virtual · Capítulo 17 del libro** *Fundamentos de bases de datos*, 6.ª ed. (Silberschatz, Korth y Sudarshan).
> Apuntes propios: explicaciones resumidas, con ejemplos propios o adaptados del libro. Las páginas entre paréntesis son las del visor de Ingebook (página impresa + 19).

> **De dónde sale cada cosa**
>
> - 📘 **Del libro:** las secciones con 📘 en el título recogen lo que explica ese capítulo, **resumido con mis palabras** (no es texto literal). Dentro de ellas, todo lo que no lleva ✏️ procede del libro.
> - ✏️ **Añadido por Claude:** no está en el libro. La marca vale para ese párrafo y para la lista, tabla o código que lo acompaña; en un título, para toda la sección.
> - Los nombres y casos de la clínica veterinaria (mascotas, dueños, vacunas, sedes...) y las comparaciones cotidianas son siempre ✏️, aunque no lleven la marca. También es mía la forma de agrupar la información en tablas.

✏️ **La idea en una frase:** dónde se ejecuta cada parte de la base de datos: en una máquina, repartida entre clientes y servidor, en muchos procesadores juntos o en sitios lejanos.

| Arquitectura | Qué busca |
|---|---|
| Centralizada | Sencillez |
| Cliente-servidor | Repartir el trabajo entre quien pide y quien sirve |
| Paralela | Velocidad y capacidad |
| Distribuida | Tener los datos donde se usan y seguir funcionando si cae un sitio |

## 📘 17.1 Arquitecturas centralizadas y cliente-servidor (p. 380)

### Centralizadas

Todo se ejecuta en un solo sistema: uno o varios procesadores, controladores de dispositivos y una memoria común, unidos por un bus. Cada procesador tiene su **caché** para no saturar la memoria.

- **Monousuario:** un ordenador personal. A menudo sin control de concurrencia y con una recuperación básica.
- **Multiusuario:** muchos usuarios conectados, con todas las funciones.

**Paralelismo según el grano:**

- **Grueso:** pocos procesadores potentes. Cada consulta suele ir en uno solo; se atienden **más consultas**, pero cada una tarda lo mismo.
- **Fino:** muchísimos procesadores. Se reparte **una misma consulta** entre varios.

El aumento de núcleos por procesador hace el paralelismo cada vez más importante.

### Cliente-servidor

| Parte | Se encarga de |
|---|---|
| **Fachada** (*front-end*), en el cliente | Formularios, informes, interfaz SQL, análisis |
| **Sistema subyacente** (*back-end*), en el servidor | Acceso a datos, optimización, concurrencia y recuperación |

Se comunican con SQL o mediante una API: **ODBC** y **JDBC** permiten usar cualquier cliente con cualquier servidor.

- En **tres capas**, el navegador habla con un **servidor de aplicaciones**, y este, con la base de datos.
- **Llamada a procedimiento remoto para transacciones:** el programador llama a una función como si fuera local; todas las llamadas de un cliente forman una sola transacción en el servidor, que puede deshacerla.

## 📘 17.2 Arquitecturas de sistemas servidores (p. 382)

| | Servidor de **transacciones** (o de consultas) | Servidor de **datos** |
|---|---|---|
| El cliente envía | Una petición, normalmente en SQL | Solicitudes de páginas o elementos |
| Dónde se procesa | En el servidor | En el **cliente** |
| Uso | El más habitual | Redes locales rápidas, clientes potentes y tareas largas; bases orientadas a objetos |

### Servidor de transacciones: procesos

| Proceso | Tarea |
|---|---|
| **De servidor** | Recibe consultas, las ejecuta y devuelve resultados. Puede haber varios, con varios **hilos** cada uno |
| **Gestor de bloqueos** | Concede y libera bloqueos, y detecta interbloqueos |
| **Escritor de base de datos** | Lleva a disco los bloques modificados |
| **Escritor del registro** | Lleva el registro histórico a almacenamiento estable |
| **Punto de revisión** | Hace revisiones periódicas |
| **Monitor de procesos** | Vigila a los demás; si uno falla, aborta su transacción y lo reinicia |

**Memoria compartida** por todos: memoria intermedia, tabla de bloqueos, registro pendiente de escribir y planes de consulta en caché.

- Como varios procesos la tocan a la vez, hace falta **exclusión mutua**, con semáforos o con instrucciones atómicas del procesador, que son más rápidas.
- Muchos sistemas dejan que cada proceso **modifique directamente la tabla de bloqueos**, sin enviar mensajes al gestor. Si tiene que esperar, queda a la espera de un aviso por semáforo. El gestor sigue ocupándose de los interbloqueos.

### Servidor de datos: cuestiones

Un mensaje por la red tarda milisegundos; leer de la memoria local, menos de 100 nanosegundos. De ahí estas técnicas:

- **¿Página o elemento?** Enviar elementos sueltos genera muchos mensajes. Con la **preextracción** se mandan también los que probablemente harán falta; enviar páginas es una forma de hacerlo.
- **Granularidad adaptable del bloqueo:** bloquear una página entera estorba a otros. El servidor puede pedir al cliente que **libere** los elementos que no usa.
- **Caché de datos:** el cliente conserva datos entre transacciones, pero debe comprobar que siguen vigentes (**coherencia de caché**).
- **Caché de bloqueos:** también conserva los bloqueos. Si otro cliente los necesita, el servidor los reclama con una **retrollamada** (*callback*).

### Servidores en la nube

En vez de tener servidores propios, se contratan:

1. **El servicio completo:** otra empresa aporta máquinas y software.
2. **Máquinas virtuales:** el cliente pone su software y las usa como si fueran reales. Se añaden o quitan según la demanda.
3. **Servicios concretos,** como almacenar datos (se amplía en 19.9, [tema 7](tema-7-cap-19-bases-datos-distribuidas.md)).

## 📘 17.3 Sistemas paralelos (p. 384)

Muchos procesadores y discos trabajando a la vez, para bases enormes o miles de transacciones por segundo.

- **Rendimiento** (*throughput*): tareas terminadas por unidad de tiempo.
- **Tiempo de respuesta:** lo que tarda una tarea.

### Ganancia de velocidad y ampliabilidad

| | **Ganancia de velocidad** | **Ampliabilidad** |
|---|---|---|
| Pregunta | Con N veces más máquina, ¿cuánto antes acabo **la misma** tarea? | Con N veces más máquina, ¿hago una tarea **N veces mayor** en el mismo tiempo? |
| Fórmula | T<sub>P</sub> / T<sub>G</sub> (tiempo en la pequeña entre tiempo en la grande) | T<sub>P</sub> / T<sub>G</sub> (tarea pequeña en la pequeña entre tarea grande en la grande) |
| Lineal (ideal) | = N | = 1 |
| Sublineal | < N | < 1 |

✏️ **Ejemplo:** un informe tarda 120 s en 1 procesador.

- Con 4 tarda 40 s: ganancia 120/40 = **3**, sublineal, porque lo ideal es 4.
- Con 4 y cuatro veces más datos tarda 150 s: ampliabilidad 120/150 = **0,8**, sublineal.

**Dos clases de ampliabilidad:**

- **Por lotes:** crece la base y, con ella, el tamaño de cada tarea (un informe anual).
- **De transacciones:** llegan más tareas pequeñas; es la que mejor se paraleliza, porque son independientes.

Suele importar más la ampliabilidad: poder crecer sin perder ritmo. Pero sin olvidar el rendimiento absoluto: una máquina con ampliabilidad lineal puede ser más lenta que otra sublineal.

**¿Por qué no se alcanza el ideal?**

- **Costes de inicio:** arrancar miles de procesos lleva tiempo.
- **Interferencia:** compiten por el bus, los discos o los bloqueos.
- **Sesgo:** las partes no son iguales y se espera a la **más lenta**. ✏️ Si repartes una tarea de 60 en 6 partes y una sale de 20, la ganancia es como mucho 60/20 = 3, no 6.

### Redes de interconexión

| Red | Cómo es | Saltos como máximo (n nodos) | ¿Crece bien? |
|---|---|---|---|
| **Bus** | Todos en un mismo cable | 1, pero solo habla uno a la vez | No |
| **Malla** | Rejilla; cada uno con sus vecinos (4 en dos dimensiones, 6 en tres) | 2(√n − 1); √n si los bordes están unidos | Sí |
| **Hipercubo** | Unidos si su número binario difiere en un bit; cada nodo tiene log₂ n vecinos | log₂ n | Sí |

✏️ Con 64 nodos: malla, 14; hipercubo, 6. En un hipercubo, para ir de 000 a 101 se cambian dos bits: 000 → 001 → 101.

### Cuatro arquitecturas paralelas

| | Qué comparten | A favor | En contra |
|---|---|---|---|
| **Memoria compartida** | Memoria y discos | Comunicación rapidísima | Bus saturado: no pasa de 32 o 64 procesadores, según el libro. Mantener coherentes las cachés cuesta |
| **Disco compartido** (**agrupación** o *cluster*) | Solo discos | Si cae un procesador, otros siguen (**tolerancia a fallos**) | El cuello de botella pasa a los discos; comunicación más lenta |
| **Sin compartimiento** | Nada; solo la red | Crece a miles de procesadores | Caro acceder a datos de otro nodo |
| **Jerárquica** | Mezcla | Arriba sin compartimiento; en cada nodo, memoria o disco compartido | Más compleja |

- En **memoria compartida**, cada procesador tiene una caché grande para no usar tanto el bus. Pero si uno cambia un dato, hay que actualizar o invalidar las copias de los demás, y ese trabajo crece con el número de procesadores.
- En **disco compartido**, los propios discos pueden protegerse con RAID.
- **Sin compartimiento**, por la red solo pasan las peticiones a otros nodos y los resultados; los accesos locales no la usan.

**Memoria virtual distribuida:** memorias separadas que se presentan como una sola. Como leer lo lejano tarda más, se llama arquitectura de **memoria no uniforme (NUMA)**.

## 📘 17.4 Sistemas distribuidos (p. 387)

La base está en varios ordenadores, llamados **sitios** o **nodos**, que no comparten ni memoria ni discos.

| | Paralela sin compartimiento | Distribuida |
|---|---|---|
| Ubicación | Junta | Sitios alejados |
| Administración | Única | Separada |
| Red | Rápida | Más lenta |
| Transacciones | | **Locales** y **globales** |

- **Local:** solo usa datos del sitio donde empezó.
- **Global:** usa datos de otro sitio o de varios.

✏️ Si la clínica tiene sedes en Toledo y Bilbao, cambiar el peso de Nala desde Toledo, donde está su ficha, es local. Trasladar vacunas de una sede a otra es global.

**Ventajas:**

- **Compartir datos** entre sitios.
- **Autonomía local:** cada sede controla lo suyo.
- **Disponibilidad:** con datos **replicados**, la caída de un sitio no detiene el sistema.

**Homogéneas o heterogéneas:** lo ideal es un esquema común y el mismo software en todas partes. Si se unen bases que ya existían, distintas entre sí, se habla de sistemas de **múltiples bases de datos** o **heterogéneos**.

### Problemas de implementación

- **Atomicidad:** no puede comprometer en un sitio y abortar en otro. Lo resuelve el **compromiso de dos fases (C2F)**: cada sitio se declara **preparado** y un **coordinador** decide por todos.
- **Concurrencia:** bloqueos en varios sitios e **interbloqueos** que no se ven desde uno solo.
- **Réplicas:** hay que mantenerlas iguales.
- Entre organizaciones que no quieren usar C2F se recurre a la **mensajería persistente**; para tareas largas, a los **flujos de trabajo**.

**Inconvenientes:** software más caro, más posibilidades de error y sobrecarga por mensajes. Todo ello se desarrolla en el [tema 7](tema-7-cap-19-bases-datos-distribuidas.md).

## 📘 17.5 Tipos de redes (p. 389)

| | **LAN** (área local) | **WAN** (área extensa) |
|---|---|---|
| Alcance | Un edificio o varios cercanos | Un país o el mundo |
| Velocidad | Alta | Menor, sobre todo en el último tramo |
| Errores | Pocos | Más |
| Latencia | Muy baja | Decenas de milisegundos o más |

- **SAN (red de almacenamiento):** red local especial que une ordenadores con grandes bancos de discos, como si fueran propios. Permite construir sistemas de **disco compartido** ampliables y con caminos redundantes por si algo falla.
- La **latencia** de una WAN no desaparece aumentando el ancho de banda: hay un límite, la velocidad de la luz.
- **WAN de conexión continua**, como Internet por cable, o **discontinua**, conectada a ratos. En la segunda se trabaja con copias locales que se sincronizan después, y hay que resolver los **conflictos** cuando dos sitios han cambiado lo mismo.

## ✏️ Errores frecuentes

- Confundir ganancia de velocidad (misma tarea) con ampliabilidad (tarea mayor).
- Confundir **paralela** (cerca, para ir rápido) con **distribuida** (lejos, para repartir y dar disponibilidad).
- Llamar servidor de datos a cualquier servidor de bases de datos: lo habitual es el de transacciones.
- Pensar que «sin compartimiento» significa que no pueden acceder a los datos ajenos: los piden por la red.

## ✏️ Preguntas de repaso

1. ¿En qué se diferencian un servidor de transacciones y uno de datos?
2. Una tarea tarda 200 s con 1 procesador y 25 s con 10. ¿Qué ganancia hay? ¿Es lineal?
3. Se reparte una tarea de 80 en 8 partes, pero una es de 20. ¿Cuál es la ganancia máxima?
4. En un hipercubo de 16 nodos, ¿cuántos vecinos tiene cada uno y cuántos saltos hay como máximo?
5. ¿Qué arquitectura elegirías para miles de procesadores? ¿Por qué?
6. ¿Para qué sirve una retrollamada?
7. ¿Por qué una transacción global necesita C2F y una local no?

<details>
<summary>Respuestas</summary>

1. En el primero se procesa en el servidor; en el segundo, los datos viajan y se procesan en el cliente.
2. 200/25 = 8; sublineal, porque lo ideal sería 10.
3. 80/20 = 4, en lugar de 8.
4. log₂ 16 = 4 vecinos y 4 saltos.
5. Sin compartimiento, porque no hay un recurso común que se sature.
6. Para que el servidor recupere un bloqueo que un cliente guarda en su caché.
7. Porque varios sitios deben tomar la misma decisión; en la local decide uno solo.

</details>

Los ejercicios del libro están en la p. 392.
