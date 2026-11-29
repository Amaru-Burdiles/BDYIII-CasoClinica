// =====================================================
// INIT - CLINICA PRIVADA
// =====================================================

use("clinica_privada");

// LIMPIEZA: se eliminan solamente las colecciones de este caso.
[
  "medicos", "especialidades", "pacientes", "previsiones",
  "regiones", "clinicas", "puntajeexperiencia",
  "puntajeproductividad", "clasificacion_medico",
  "informe_rendimiento", "bitacora_cancelacion", "informe_errores"
].forEach(nombre => db.getCollection(nombre).drop());

// 1. ESPECIALIDADES: coleccion referenciada desde medicos.
db.createCollection("especialidades", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id", "nombre", "puntaje"],
      properties: {
        id: { bsonType: "int", minimum: 1 },
        nombre: { bsonType: "string", minLength: 1, maxLength: 40 },
        puntaje: { bsonType: "int", minimum: 0 }
      }
    }
  },
  validationAction: "error"
});

// 2. MEDICOS: especialidad por ObjectId y consultas embebidas.
db.createCollection("medicos", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["rut", "dv", "nombre", "fecha_ingreso", "especialidad_id", "consultas"],
      properties: {
        rut: { bsonType: "string", minLength: 1 },
        dv: { bsonType: "string", minLength: 1, maxLength: 1 },
        nombre: { bsonType: "string", minLength: 1, maxLength: 50 },
        fecha_ingreso: { bsonType: "date" },
        especialidad_id: { bsonType: "objectId" },
        consultas: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["id", "fecha", "estado", "paciente_rut", "clinica_id"],
            properties: {
              id: { bsonType: "int", minimum: 1 },
              fecha: { bsonType: "date" },
              estado: { bsonType: "string", enum: ["Realizada", "Cancelada", "Pendiente"] },
              paciente_rut: { bsonType: "string", minLength: 1 },
              clinica_id: { bsonType: "int", minimum: 1 }
            }
          }
        }
      }
    }
  },
  validationAction: "error"
});

// Colecciones auxiliares para mantener las relaciones y calculos
db.createCollection("pacientes", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["rut", "dv", "nombre", "fecha_nacimiento", "prevision_id", "genero"],
      properties: {
        rut: { bsonType: "string" },
        dv: { bsonType: "string", minLength: 1, maxLength: 1 },
        nombre: { bsonType: "string", maxLength: 40 },
        fecha_nacimiento: { bsonType: "date" },
        prevision_id: { bsonType: "int" },
        genero: { bsonType: "string", enum: ["M", "F"] }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("previsiones", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id", "nombre"],
      properties: {
        id: { bsonType: "int" },
        nombre: { bsonType: "string" }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("regiones", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id", "nombre", "puntaje"],
      properties: {
        id: { bsonType: "int" },
        nombre: { bsonType: "string" },
        puntaje: { bsonType: "int", minimum: 0 }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("clinicas", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id", "nombre", "direccion", "meta_pacientes", "region_id"],
      properties: {
        id: { bsonType: "int" },
        nombre: { bsonType: "string", maxLength: 30 },
        direccion: { bsonType: "string", maxLength: 50 },
        meta_pacientes: { bsonType: "int", minimum: 1 },
        region_id: { bsonType: "int" }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("puntajeexperiencia", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id", "anios_inicio", "anios_fin", "puntaje"],
      properties: {
        id: { bsonType: "int" },
        anios_inicio: { bsonType: "int" },
        anios_fin: { bsonType: "int" },
        puntaje: { bsonType: "int", minimum: 0 }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("puntajeproductividad", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id", "atenciones_inicio", "atenciones_fin", "puntaje"],
      properties: {
        id: { bsonType: "int" },
        atenciones_inicio: { bsonType: "int" },
        atenciones_fin: { bsonType: "int" },
        puntaje: { bsonType: "int", minimum: 0 }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("clasificacion_medico", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id_clase", "descripcion_clase", "limite_inferior", "limite_superior"],
      properties: {
        id_clase: { bsonType: "int" },
        descripcion_clase: { bsonType: "string", enum: ["Bajo", "Medio", "Alto"] },
        limite_inferior: { bsonType: "int" },
        limite_superior: { bsonType: "int" }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("informe_rendimiento", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: [
        "rut", "nombre", "especialidad", "anios_exp", "cant_atenciones",
        "ptje_experiencia", "ptje_productividad", "ptje_especialidad",
        "ptje_region", "rendimiento", "clasificacion",
        "periodo_filtrado", "fecha_informe"
      ],
      properties: {
        rut: { bsonType: "string" },
        nombre: { bsonType: "string" },
        especialidad: { bsonType: "string" },
        anios_exp: { bsonType: "int" },
        cant_atenciones: { bsonType: "int" },
        ptje_experiencia: { bsonType: "int" },
        ptje_productividad: { bsonType: "int" },
        ptje_especialidad: { bsonType: "int" },
        ptje_region: { bsonType: "int" },
        rendimiento: { bsonType: ["double", "int", "long"] },
        clasificacion: { bsonType: "string" },
        periodo_filtrado: { bsonType: "int" },
        fecha_informe: { bsonType: "date" }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("bitacora_cancelacion", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["id_consulta", "fecha_cambio", "encargado"],
      properties: {
        id_consulta: { bsonType: "int" },
        fecha_cambio: { bsonType: "date" },
        encargado: { bsonType: "string", minLength: 1, maxLength: 100 }
      }
    }
  },
  validationAction: "error"
});

db.createCollection("informe_errores", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fecha_error", "codigo_error", "descripcion_error"],
      properties: {
        fecha_error: { bsonType: "date" },
        codigo_error: { bsonType: "string" },
        descripcion_error: { bsonType: "string" }
      }
    }
  },
  validationAction: "error"
});

// 3. ESPECIALIDADES 
db.especialidades.insertMany([
  { id: NumberInt(101), nombre: "Medicina General", puntaje: NumberInt(100) },
  { id: NumberInt(102), nombre: "Pediatría", puntaje: NumberInt(150) },
  { id: NumberInt(103), nombre: "Cardiología", puntaje: NumberInt(250) },
  { id: NumberInt(104), nombre: "Dermatología", puntaje: NumberInt(200) },
  { id: NumberInt(105), nombre: "Traumatología y Ortopedia", puntaje: NumberInt(220) },
  { id: NumberInt(106), nombre: "Ginecología y Obstetricia", puntaje: NumberInt(200) },
  { id: NumberInt(107), nombre: "Neurología", puntaje: NumberInt(240) },
  { id: NumberInt(108), nombre: "Oftalmología", puntaje: NumberInt(210) },
  { id: NumberInt(109), nombre: "Psiquiatría", puntaje: NumberInt(180) },
  { id: NumberInt(110), nombre: "Oncología Médica", puntaje: NumberInt(300) }
]);

// 4.  REGIONES 
db.regiones.insertMany([
  { id: NumberInt(1), nombre: "Tarapacá", puntaje: NumberInt(150) },
  { id: NumberInt(2), nombre: "Antofagasta", puntaje: NumberInt(120) },
  { id: NumberInt(3), nombre: "Atacama", puntaje: NumberInt(130) },
  { id: NumberInt(4), nombre: "Coquimbo", puntaje: NumberInt(100) },
  { id: NumberInt(5), nombre: "Valparaíso", puntaje: NumberInt(80) },
  { id: NumberInt(6), nombre: "Región del Libertador Gral. Bernardo O'Higgins", puntaje: NumberInt(90) },
  { id: NumberInt(7), nombre: "Región del Maule", puntaje: NumberInt(100) },
  { id: NumberInt(8), nombre: "Región del Bío-Bío", puntaje: NumberInt(90) },
  { id: NumberInt(9), nombre: "Región de la Araucanía", puntaje: NumberInt(110) },
  { id: NumberInt(10), nombre: "Región de los Lagos", puntaje: NumberInt(120) },
  { id: NumberInt(11), nombre: "Región Aysén del Gral. Carlos Ibáñez del Campo", puntaje: NumberInt(180) },
  { id: NumberInt(12), nombre: "Región de Magallanes y de la Antártica Chilena", puntaje: NumberInt(200) },
  { id: NumberInt(13), nombre: "Región Metropolitana de Santiago", puntaje: NumberInt(50) },
  { id: NumberInt(14), nombre: "Región de los Ríos", puntaje: NumberInt(110) },
  { id: NumberInt(15), nombre: "Arica y Parinacota", puntaje: NumberInt(160) },
  { id: NumberInt(16), nombre: "Región del Ñuble", puntaje: NumberInt(100) }
]);

// 5. CLINICAS 
db.clinicas.insertMany([
  { id: NumberInt(10), nombre: "Clínica RedSalud Iquique", direccion: "Av. Arturo Prat 1230", meta_pacientes: NumberInt(400), region_id: NumberInt(1) },
  { id: NumberInt(20), nombre: "Clínica Bupa Antofagasta", direccion: "Manuel Antonio Matta 1945", meta_pacientes: NumberInt(550), region_id: NumberInt(2) },
  { id: NumberInt(30), nombre: "Clínica Ciudad del Mar", direccion: "13 Norte 635, Viña del Mar", meta_pacientes: NumberInt(800), region_id: NumberInt(5) },
  { id: NumberInt(40), nombre: "Clínica Alemana Santiago", direccion: "Av. Vitacura 5951", meta_pacientes: NumberInt(1200), region_id: NumberInt(13) },
  { id: NumberInt(50), nombre: "Clínica Santa María", direccion: "Av. Santa María 0500, Providencia", meta_pacientes: NumberInt(1100), region_id: NumberInt(13) },
  { id: NumberInt(60), nombre: "Clínica Biobío", direccion: "Av. Jorge Alessandri 3515, Talcahuano", meta_pacientes: NumberInt(750), region_id: NumberInt(8) },
  { id: NumberInt(70), nombre: "Clínica Alemana Temuco", direccion: "Senador Estébanez 645", meta_pacientes: NumberInt(600), region_id: NumberInt(9) },
  { id: NumberInt(80), nombre: "Clínica Puerto Montt", direccion: "Av. Bellavista 123", meta_pacientes: NumberInt(450), region_id: NumberInt(10) }
]);

// 6. PREVISIONES Y PACIENTES
db.previsiones.insertMany([
  { id: NumberInt(1), nombre: "FONASA A" },
  { id: NumberInt(2), nombre: "FONASA B" },
  { id: NumberInt(3), nombre: "FONASA C" },
  { id: NumberInt(4), nombre: "FONASA D" },
  { id: NumberInt(5), nombre: "Isapre Banmédica" },
  { id: NumberInt(6), nombre: "Isapre Consalud" },
  { id: NumberInt(7), nombre: "Isapre Colmena" },
  { id: NumberInt(8), nombre: "Isapre Cruz Blanca" },
  { id: NumberInt(9), nombre: "Capredena / Dipreca" },
  { id: NumberInt(10), nombre: "Particular" }
]);

db.pacientes.insertMany([
  { rut: "10100100", dv: "1", nombre: "Esteban Silva Araya", fecha_nacimiento: ISODate("1980-01-15"), prevision_id: NumberInt(1), genero: "M" },
  { rut: "10200200", dv: "2", nombre: "Claudia Sepúlveda Muñoz", fecha_nacimiento: ISODate("1985-03-22"), prevision_id: NumberInt(2), genero: "F" },
  { rut: "10300300", dv: "3", nombre: "Jorge Contreras Espinoza", fecha_nacimiento: ISODate("1978-07-10"), prevision_id: NumberInt(3), genero: "M" },
  { rut: "10400400", dv: "4", nombre: "Carolina Morales Torres", fecha_nacimiento: ISODate("1992-11-05"), prevision_id: NumberInt(4), genero: "F" },
  { rut: "10500500", dv: "5", nombre: "Hernán Fuenzalida Castro", fecha_nacimiento: ISODate("1965-04-30"), prevision_id: NumberInt(5), genero: "M" },
  { rut: "10600600", dv: "6", nombre: "Verónica Reyes Gallardo", fecha_nacimiento: ISODate("1995-09-18"), prevision_id: NumberInt(6), genero: "F" },
  { rut: "10700700", dv: "7", nombre: "Guillermo Godoy Lagos", fecha_nacimiento: ISODate("1983-12-01"), prevision_id: NumberInt(7), genero: "M" },
  { rut: "10800800", dv: "8", nombre: "Patricio Navarrete Soto", fecha_nacimiento: ISODate("1970-02-14"), prevision_id: NumberInt(8), genero: "M" },
  { rut: "10900900", dv: "9", nombre: "Marcela Bravo Valenzuela", fecha_nacimiento: ISODate("1988-06-25"), prevision_id: NumberInt(9), genero: "F" },
  { rut: "11000100", dv: "K", nombre: "Fernando Figueroa Palma", fecha_nacimiento: ISODate("2000-08-08"), prevision_id: NumberInt(10), genero: "M" },
  { rut: "11100200", dv: "0", nombre: "Loreto Saavedra Vera", fecha_nacimiento: ISODate("1991-05-19"), prevision_id: NumberInt(1), genero: "F" },
  { rut: "11200300", dv: "1", nombre: "Sebastián Tapia Orellana", fecha_nacimiento: ISODate("1987-10-11"), prevision_id: NumberInt(2), genero: "M" },
  { rut: "11300400", dv: "2", nombre: "Camila Pizarro Salinas", fecha_nacimiento: ISODate("1994-01-27"), prevision_id: NumberInt(3), genero: "F" },
  { rut: "11400500", dv: "3", nombre: "Diego Carrasco Poblete", fecha_nacimiento: ISODate("1999-03-03"), prevision_id: NumberInt(4), genero: "M" },
  { rut: "11500600", dv: "4", nombre: "Natalia Fritz Parra", fecha_nacimiento: ISODate("1982-07-16"), prevision_id: NumberInt(5), genero: "F" },
  { rut: "11600700", dv: "5", nombre: "Álvaro Bustos Sanhueza", fecha_nacimiento: ISODate("1976-12-24"), prevision_id: NumberInt(6), genero: "M" },
  { rut: "11700800", dv: "6", nombre: "Gabriela Meza Pinto", fecha_nacimiento: ISODate("1990-04-09"), prevision_id: NumberInt(7), genero: "F" },
  { rut: "11800900", dv: "7", nombre: "Manuel Arriagada Venegas", fecha_nacimiento: ISODate("1968-08-13"), prevision_id: NumberInt(8), genero: "M" },
  { rut: "11900100", dv: "8", nombre: "Constanza Leiva Farías", fecha_nacimiento: ISODate("1996-02-28"), prevision_id: NumberInt(9), genero: "F" },
  { rut: "12000200", dv: "9", nombre: "Felipe Barraza Toledo", fecha_nacimiento: ISODate("1984-11-17"), prevision_id: NumberInt(10), genero: "M" },
  { rut: "12100300", dv: "K", nombre: "Pía Sandoval Henríquez", fecha_nacimiento: ISODate("1993-06-04"), prevision_id: NumberInt(1), genero: "F" },
  { rut: "12200400", dv: "0", nombre: "Ricardo Ulloa Aguilera", fecha_nacimiento: ISODate("1979-09-21"), prevision_id: NumberInt(2), genero: "M" },
  { rut: "12300500", dv: "1", nombre: "Daniela Yáñez Riquelme", fecha_nacimiento: ISODate("1986-01-02"), prevision_id: NumberInt(3), genero: "F" },
  { rut: "12400600", dv: "2", nombre: "César Paredes Velozo", fecha_nacimiento: ISODate("1974-05-14"), prevision_id: NumberInt(4), genero: "M" },
  { rut: "12500700", dv: "3", nombre: "Monique Durán Miranda", fecha_nacimiento: ISODate("1998-10-31"), prevision_id: NumberInt(5), genero: "F" },
  { rut: "12600800", dv: "4", nombre: "Gonzalo Valdés Olivares", fecha_nacimiento: ISODate("1981-03-07"), prevision_id: NumberInt(6), genero: "M" },
  { rut: "12700900", dv: "5", nombre: "Javiera Campos Godoy", fecha_nacimiento: ISODate("1997-07-23"), prevision_id: NumberInt(7), genero: "F" },
  { rut: "12800100", dv: "6", nombre: "Cristian Inostroza Marín", fecha_nacimiento: ISODate("1969-12-12"), prevision_id: NumberInt(8), genero: "M" },
  { rut: "12900200", dv: "7", nombre: "Francisca Palma Zúñiga", fecha_nacimiento: ISODate("1989-08-04"), prevision_id: NumberInt(9), genero: "F" },
  { rut: "13000300", dv: "8", nombre: "Ignacio Aedo Escalona", fecha_nacimiento: ISODate("2002-04-15"), prevision_id: NumberInt(10), genero: "M" },
  { rut: "13100400", dv: "9", nombre: "Sofía Troncoso Mena", fecha_nacimiento: ISODate("1991-09-09"), prevision_id: NumberInt(1), genero: "F" },
  { rut: "13200500", dv: "K", nombre: "Vicente Salgado Cornejo", fecha_nacimiento: ISODate("1983-02-18"), prevision_id: NumberInt(2), genero: "M" },
  { rut: "13300600", dv: "0", nombre: "Paula Villegas Acevedo", fecha_nacimiento: ISODate("1977-11-26"), prevision_id: NumberInt(3), genero: "F" },
  { rut: "13400700", dv: "1", nombre: "Hugo Donoso Alarcón", fecha_nacimiento: ISODate("1963-06-30"), prevision_id: NumberInt(4), genero: "M" },
  { rut: "13500800", dv: "2", nombre: "Carla Guerrero Becerra", fecha_nacimiento: ISODate("1995-01-11"), prevision_id: NumberInt(5), genero: "F" },
  { rut: "13600900", dv: "3", nombre: "Andrés Vivanco Mella", fecha_nacimiento: ISODate("1988-05-08"), prevision_id: NumberInt(6), genero: "M" },
  { rut: "13700100", dv: "4", nombre: "Bárbara Naranjo Hormazábal", fecha_nacimiento: ISODate("1990-10-20"), prevision_id: NumberInt(7), genero: "F" },
  { rut: "13800200", dv: "5", nombre: "Mauricio Santibáñez Pino", fecha_nacimiento: ISODate("1972-03-14"), prevision_id: NumberInt(8), genero: "M" },
  { rut: "13900300", dv: "6", nombre: "Tamara Cárdenas Vidal", fecha_nacimiento: ISODate("1986-07-29"), prevision_id: NumberInt(9), genero: "F" },
  { rut: "14000400", dv: "7", nombre: "Emilio Garrido Ruz", fecha_nacimiento: ISODate("1994-12-05"), prevision_id: NumberInt(10), genero: "M" },
  { rut: "14100500", dv: "8", nombre: "Valeria Mansilla Oyarzún", fecha_nacimiento: ISODate("1980-08-17"), prevision_id: NumberInt(1), genero: "F" },
  { rut: "14200600", dv: "9", nombre: "Esteban Plaza Bustamante", fecha_nacimiento: ISODate("1975-01-23"), prevision_id: NumberInt(2), genero: "M" },
  { rut: "14300700", dv: "K", nombre: "Isabel Mellado Carvajal", fecha_nacimiento: ISODate("1998-04-03"), prevision_id: NumberInt(3), genero: "F" },
  { rut: "14400800", dv: "0", nombre: "Marcos Neira Sepúlveda", fecha_nacimiento: ISODate("1985-09-12"), prevision_id: NumberInt(4), genero: "M" },
  { rut: "14500900", dv: "1", nombre: "Consuelo Saez Varga", fecha_nacimiento: ISODate("1992-06-21"), prevision_id: NumberInt(5), genero: "F" },
  { rut: "14600100", dv: "2", nombre: "Renato Beltrán Quintana", fecha_nacimiento: ISODate("2001-11-09"), prevision_id: NumberInt(6), genero: "M" },
  { rut: "14700200", dv: "3", nombre: "Camila Ocampo Farias", fecha_nacimiento: ISODate("1987-03-31"), prevision_id: NumberInt(7), genero: "F" },
  { rut: "14800300", dv: "4", nombre: "Arturo Venegas Mardones", fecha_nacimiento: ISODate("1966-10-18"), prevision_id: NumberInt(8), genero: "M" },
  { rut: "14900400", dv: "5", nombre: "Elisa Quezada Arratia", fecha_nacimiento: ISODate("1993-02-07"), prevision_id: NumberInt(9), genero: "F" },
  { rut: "15000500", dv: "6", nombre: "Felipe Arancibia Guajardo", fecha_nacimiento: ISODate("1989-05-25"), prevision_id: NumberInt(10), genero: "M" }
]);

// 7. PUNTAJES
db.puntajeexperiencia.insertMany([
  { id: NumberInt(1), anios_inicio: NumberInt(0), anios_fin: NumberInt(2), puntaje: NumberInt(50) },
  { id: NumberInt(2), anios_inicio: NumberInt(3), anios_fin: NumberInt(5), puntaje: NumberInt(100) },
  { id: NumberInt(3), anios_inicio: NumberInt(6), anios_fin: NumberInt(10), puntaje: NumberInt(180) },
  { id: NumberInt(4), anios_inicio: NumberInt(11), anios_fin: NumberInt(15), puntaje: NumberInt(250) },
  { id: NumberInt(5), anios_inicio: NumberInt(16), anios_fin: NumberInt(30), puntaje: NumberInt(350) },
  { id: NumberInt(6), anios_inicio: NumberInt(31), anios_fin: NumberInt(99), puntaje: NumberInt(400) }
]);

db.puntajeproductividad.insertMany([
  { id: NumberInt(1), atenciones_inicio: NumberInt(0), atenciones_fin: NumberInt(50), puntaje: NumberInt(20) },
  { id: NumberInt(2), atenciones_inicio: NumberInt(51), atenciones_fin: NumberInt(100), puntaje: NumberInt(60) },
  { id: NumberInt(3), atenciones_inicio: NumberInt(101), atenciones_fin: NumberInt(200), puntaje: NumberInt(120) },
  { id: NumberInt(4), atenciones_inicio: NumberInt(201), atenciones_fin: NumberInt(350), puntaje: NumberInt(200) },
  { id: NumberInt(5), atenciones_inicio: NumberInt(351), atenciones_fin: NumberInt(500), puntaje: NumberInt(300) },
  { id: NumberInt(6), atenciones_inicio: NumberInt(501), atenciones_fin: NumberInt(9999), puntaje: NumberInt(450) }
]);

// 8. CLASIFICACIONES 
db.clasificacion_medico.insertMany([
  { id_clase: NumberInt(1), descripcion_clase: "Bajo", limite_inferior: NumberInt(0), limite_superior: NumberInt(99) },
  { id_clase: NumberInt(2), descripcion_clase: "Medio", limite_inferior: NumberInt(100), limite_superior: NumberInt(199) },
  { id_clase: NumberInt(3), descripcion_clase: "Alto", limite_inferior: NumberInt(200), limite_superior: NumberInt(274) }
]);

// 9. MEDICOS
// El rut se guarda como string para evitar conversiones accidentales.
const medicosBase = [
  { rut: "10111222", dv: "3", nombre: "Dr. Tomás Echeverría Vial", fecha_ingreso: ISODate("2008-03-12"), especialidad_id: NumberInt(101) },
  { rut: "11222333", dv: "4", nombre: "Dra. María Soledad Ossa", fecha_ingreso: ISODate("2012-07-01"), especialidad_id: NumberInt(102) },
  { rut: "12333444", dv: "5", nombre: "Dr. Gonzalo Undurraga Larraín", fecha_ingreso: ISODate("2015-01-15"), especialidad_id: NumberInt(103) },
  { rut: "13444555", dv: "6", nombre: "Dra. Paula Chadwick Errázuriz", fecha_ingreso: ISODate("2019-09-20"), especialidad_id: NumberInt(104) },
  { rut: "14555666", dv: "7", nombre: "Dr. Ignacio Matte Vicuña", fecha_ingreso: ISODate("2010-11-05"), especialidad_id: NumberInt(105) },
  { rut: "15666777", dv: "8", nombre: "Dra. Francisca Edwards Ross", fecha_ingreso: ISODate("2017-04-18"), especialidad_id: NumberInt(106) },
  { rut: "16777888", dv: "9", nombre: "Dr. Rodrigo Subercaseaux", fecha_ingreso: ISODate("2014-02-10"), especialidad_id: NumberInt(107) },
  { rut: "17888999", dv: "K", nombre: "Dra. Camila Cousiño Balmaceda", fecha_ingreso: ISODate("2021-08-14"), especialidad_id: NumberInt(108) },
  { rut: "18999000", dv: "1", nombre: "Dr. Matías Izquierdo Huneeus", fecha_ingreso: ISODate("2016-06-30"), especialidad_id: NumberInt(109) },
  { rut: "19000111", dv: "2", nombre: "Dra. Andrea Lira Walker", fecha_ingreso: ISODate("2013-10-12"), especialidad_id: NumberInt(110) },
  { rut: "10222333", dv: "1", nombre: "Dr. Benjamín Cox Ugarte", fecha_ingreso: ISODate("2009-05-22"), especialidad_id: NumberInt(101) },
  { rut: "11333444", dv: "2", nombre: "Dra. Antonia Donoso Correa", fecha_ingreso: ISODate("2018-01-08"), especialidad_id: NumberInt(102) },
  { rut: "12444555", dv: "3", nombre: "Dr. Javier Fontaine Talavera", fecha_ingreso: ISODate("2011-12-03"), especialidad_id: NumberInt(103) },
  { rut: "13555666", dv: "4", nombre: "Dra. Beatriz Santa Cruz Rivas", fecha_ingreso: ISODate("2020-03-19"), especialidad_id: NumberInt(104) },
  { rut: "14666777", dv: "5", nombre: "Dr. Cristián Lyon Prieto", fecha_ingreso: ISODate("2013-07-25"), especialidad_id: NumberInt(105) },
  { rut: "15777888", dv: "6", nombre: "Dra. Daniela Zañartu Tocornal", fecha_ingreso: ISODate("2016-09-11"), especialidad_id: NumberInt(106) },
  { rut: "16888999", dv: "7", nombre: "Dr. Gabriel Ruiz-Tagle Portales", fecha_ingreso: ISODate("2022-02-01"), especialidad_id: NumberInt(107) },
  { rut: "17999000", dv: "8", nombre: "Dra. Lucía Ovalle Vergara", fecha_ingreso: ISODate("2014-04-17"), especialidad_id: NumberInt(108) },
  { rut: "18000111", dv: "9", nombre: "Dr. Nicolás Irarrázaval Barros", fecha_ingreso: ISODate("2017-11-28"), especialidad_id: NumberInt(109) },
  { rut: "19111222", dv: "0", nombre: "Dra. Valentina Mackenna Besa", fecha_ingreso: ISODate("2019-06-05"), especialidad_id: NumberInt(110) }
];

// Relacionar cada medico con el ObjectId real de su especialidad
const especialidadPorId = {};
db.especialidades.find().forEach(esp => {
  especialidadPorId[esp.id] = esp._id;
});

// 10. GENERAR LAS 100 CONSULTAS
const pacientesBase = [
  "10100100", "10200200", "10300300", "10400400", "10500500",
  "10600600", "10700700", "10800800", "10900900", "11000100",
  "11100200", "11200300", "11300400", "11400500", "11500600",
  "11600700", "11700800", "11800900", "11900100", "12000200",
  "12100300", "12200400", "12300500", "12400600", "12500700",
  "12600800", "12700900", "12800100", "12900200", "13000300",
  "13100400", "13200500", "13300600", "13400700", "13500800",
  "13600900", "13700100", "13800200", "13900300", "14000400",
  "14100500", "14200600", "14300700", "14400800", "14500900",
  "14600100", "14700200", "14800300", "14900400", "15000500"
];

const clinicasBase = [10, 20, 30, 40, 50, 60, 70, 80];
const consultasPorMedico = medicosBase.map(() => []);

for (let i = 1; i <= 100; i++) {
  let estado = "Realizada";

  if (i % 10 === 0) {
    estado = "Cancelada";
  } else if (i % 7 === 0) {
    estado = "Pendiente";
  }

  const indiceMedico = i % medicosBase.length;
  const indicePaciente = i % pacientesBase.length;
  const indiceClinica = i % clinicasBase.length;

  const fecha = new Date(
    Date.UTC(2026, 0, 1) + ((i * 3) % 220) * 86400000
  );

  consultasPorMedico[indiceMedico].push({
    id: NumberInt(20000 + i),
    fecha: fecha,
    estado: estado,
    paciente_rut: pacientesBase[indicePaciente],
    clinica_id: NumberInt(clinicasBase[indiceClinica])
  });
}

// 11. INSERTAR MEDICOS CON CONSULTAS EMBEBIDAS
const documentosMedicos = medicosBase.map((medico, i) => {
  const especialidadObjectId = especialidadPorId[medico.especialidad_id];

  if (!especialidadObjectId) {
    throw new Error(
      "No existe la especialidad " + medico.especialidad_id +
      " del medico " + medico.rut
    );
  }

  return {
    rut: medico.rut,
    dv: medico.dv,
    nombre: medico.nombre,
    fecha_ingreso: medico.fecha_ingreso,
    especialidad_id: especialidadObjectId,
    consultas: consultasPorMedico[i]
  };
});

db.medicos.insertMany(documentosMedicos);

// 12. INDICES
db.especialidades.createIndex({ id: 1 }, { unique: true });
db.medicos.createIndex({ rut: 1 }, { unique: true });
db.medicos.createIndex({ "consultas.id": 1 }, { unique: true });
db.pacientes.createIndex({ rut: 1 }, { unique: true });
db.previsiones.createIndex({ id: 1 }, { unique: true });
db.regiones.createIndex({ id: 1 }, { unique: true });
db.clinicas.createIndex({ id: 1 }, { unique: true });
db.puntajeexperiencia.createIndex({ id: 1 }, { unique: true });
db.puntajeproductividad.createIndex({ id: 1 }, { unique: true });
db.clasificacion_medico.createIndex({ id_clase: 1 }, { unique: true });
db.informe_rendimiento.createIndex(
  { rut: 1, periodo_filtrado: 1 },
  { unique: true }
);

// 13. VALIDAR CANTIDADES CARGADAS
print("Especialidades: " + db.especialidades.countDocuments());
print("Medicos: " + db.medicos.countDocuments());
print("Pacientes: " + db.pacientes.countDocuments());

print(
  "Consultas embebidas: " +
  db.medicos.aggregate([
    { $unwind: "$consultas" },
    { $count: "total" }
  ]).toArray()[0].total
);

print("Regiones: " + db.regiones.countDocuments());
print("Clinicas: " + db.clinicas.countDocuments());
print("INIT FINALIZADO");