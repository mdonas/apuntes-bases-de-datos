-- Base de datos de ejemplo de los apuntes: una clínica veterinaria.
-- Uso con SQLite:  sqlite3 clinica.db < clinica.sql

create table dueno (
    id_dueno numeric(5),
    nombre   varchar(30) not null,
    ciudad   varchar(30),
    primary key (id_dueno)
);

create table mascota (
    id_mascota numeric(5),
    nombre_m   varchar(30) not null,
    especie    varchar(20),
    peso       numeric(5,1),
    id_dueno   numeric(5),
    primary key (id_mascota),
    foreign key (id_dueno) references dueno (id_dueno)
);

create table veterinario (
    id_vet numeric(5),
    nombre varchar(30) not null,
    area   varchar(20),
    sueldo numeric(8,2),
    primary key (id_vet)
);

create table cita (
    id_mascota numeric(5),
    fecha      date,
    hora       varchar(5),
    id_vet     numeric(5),
    motivo     varchar(20),
    precio     numeric(7,2),
    primary key (id_mascota, fecha, hora),
    foreign key (id_mascota) references mascota (id_mascota),
    foreign key (id_vet) references veterinario (id_vet)
);

insert into dueno values (10, 'Marta', 'Toledo');
insert into dueno values (11, 'Iker', 'Bilbao');
insert into dueno values (12, 'Sara', 'Toledo');

insert into mascota values (1, 'Nala', 'gato', 4, 10);
insert into mascota values (2, 'Tor', 'perro', 28, 11);
insert into mascota values (3, 'Kiwi', 'loro', 1, 10);
insert into mascota values (4, 'Lola', 'gato', null, 11);

insert into veterinario values (1, 'Ada', 'cirugia', 3000);
insert into veterinario values (2, 'Blas', 'cirugia', 2400);
insert into veterinario values (3, 'Carla', 'general', 2000);
insert into veterinario values (4, 'Dani', 'general', 1800);
insert into veterinario values (5, 'Eva', 'exoticos', 2600);

insert into cita values (1, '2026-03-02', '10:00', 3, 'vacuna', 30);
insert into cita values (1, '2026-04-10', '09:00', 1, 'operacion', 250);
insert into cita values (2, '2026-03-02', '11:00', 3, 'vacuna', 30);
insert into cita values (2, '2026-05-05', '10:00', 4, 'revision', 40);
insert into cita values (3, '2026-03-15', '12:00', 5, 'revision', 45);
insert into cita values (3, '2026-04-20', '12:00', 5, 'analisis', null);
