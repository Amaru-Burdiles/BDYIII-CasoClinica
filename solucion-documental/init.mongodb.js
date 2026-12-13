// =====================================================
// 1. ------- Creación de colecciones y esquema -------
// =====================================================

use("clinica_privada");

// LIMPIEZA: se eliminan las colecciones antes de re-crearlas.
[
  "medicos", "especialidades"
].forEach(nombre => db.getCollection(nombre).drop());

// ESPECIALIDADES: coleccion referenciada desde 'medicos'.
db.createCollection("especialidades", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["codigo", "nombre", "puntaje"],
      properties: {
        codigo: {
          bsonType: "string",
          minLength: 1,
          maxLength: 5,
          pattern: "^[A-Z]{1,3}(?:-[0-9]|[A-Z])$",
          description: "El 'codigo' de la especialidad es obligatorio. (máx 5 caractéres)."
        },
        nombre: {
          bsonType: "string",
          minLength: 1,
          maxLength: 40,
          pattern: "^\\p{Lu}\\p{Ll}+(?:\\s(?:y|[a-z]{3}\\s)\\p{Lu}\\p{Ll}+|\\s\\p{Lu}\\p{Ll}+)*$",
          description: "El 'nombre' de la especialidad es obligatorio. Para estandarizar, las nombres inician en mayúscula y los articulos van en minúscula ('Medicina General', 'Ginecología y Obstetricia')."
        },
        puntaje: {
          bsonType: "int",
          minimum: 0,
          description: "El puntaje de la especialidad es obligatorio y no puede ser negativo."
        }
      }
    }
  },
  validationAction: "error"
});

// MEDICOS: referencia a 'especialidad' por ObjectId y contiene 'consultas' embebidas.
db.createCollection("medicos", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["rut", "dv", "nombre", "fecha_ingreso", "especialidad_id", "consultas"],
      properties: {
        rut: {
					bsonType: "string",
					pattern: "^[1-9][0-9]{6,7}$",
					description: "El 'run' del médico debe ser numérico sin puntos, de 7 a 8 dígitos y no iniciar con 0"
				},
        dv: {
					bsonType: "string",
					pattern: "^[0-9kK]$",
					description: "El 'digito verificador' del rut del médico debe ser un solo carácter (0-9 o k/K)"
				},
        nombre: {
          bsonType: "string",
          minLength: 1,
          maxLength: 50,
          pattern: "^(?:Dr|Dra)\\.\\s\\p{Lu}\\p{Ll}+(?:\\s\\p{Lu}\\p{Ll}+)+$",
          description: "El 'nombre' del médico es obligatorio, debe incluir el/los apellidos y deber iniciar por Dr./Dra. (máx 50 caractáres, se permiten tildes)." 
        },
        fecha_ingreso: {
          bsonType: "date",
          description: "La 'fecha de ingreso' del médico es obligatoria."
        },
        especialidad_id: {
          bsonType: "objectId",
          description: "El id de la 'especialidad' del médico es obligatoria."
        },
        consultas: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["fecha", "estado", "paciente_rut", "clinica"],
            properties: {
              fecha: { bsonType: "date", description: "La 'fecha' de la consulta es obligatoria." },
              estado: {
                bsonType: "string",
                enum: ["Realizada", "Cancelada", "Pendiente"],
                description: "El 'estado' de la consulta es obligatorio y solo puede ser: 'Realizada', 'Cancelada' o 'Pendiente'"
              },
              paciente_rut: {
                bsonType: "string",
                pattern: "^[1-9][0-9]{6,7}-[0-9kK]$",
                description: "El 'rut' del paciente es obligatorio, sin punto y con gión."
              },
              clinica: {
                bsonType: "string",
                minLength: 1,
                maxLength: 30,
                description: "La 'clinica' donde se registró la consulta es obligatorio."
              }
            }
          }
        }
      }
    }
  },
  validationAction: "error"
});

// =====================================================
// 2. ------ Inserción y población de colecciones ------
// =====================================================

// ESPECIALIDADES 
db.especialidades.insertMany([
  { codigo: "GNRL", nombre: "Medicina General", puntaje: NumberInt(100) },
  { codigo: "PEDI", nombre: "Pediatría", puntaje: NumberInt(150) },
  { codigo: "CARD", nombre: "Cardiología", puntaje: NumberInt(250) },
  { codigo: "DERM", nombre: "Dermatología", puntaje: NumberInt(200) },
  { codigo: "TRAU", nombre: "Traumatología y Ortopedia", puntaje: NumberInt(220) },
  { codigo: "GINE", nombre: "Ginecología y Obstetricia", puntaje: NumberInt(200) },
  { codigo: "NEUR", nombre: "Neurología", puntaje: NumberInt(240) },
  { codigo: "OFTA", nombre: "Oftalmología", puntaje: NumberInt(210) },
  { codigo: "PSIQ", nombre: "Psiquiatría", puntaje: NumberInt(180) },
  { codigo: "ONCO", nombre: "Oncología Médica", puntaje: NumberInt(300) }
]);

// Guarda los ObjectId de especialidad
const general = db.usuarios.findOne({ codigo: "GNRL" })._id;
const pedia = db.usuarios.findOne({ codigo: "PEDI" })._id;
const cardio = db.usuarios.findOne({ codigo: "CARD" })._id;
const derma = db.usuarios.findOne({ codigo: "DERM" })._id;
const trauma = db.usuarios.findOne({ codigo: "TRAU" })._id;
const gine = db.usuarios.findOne({ codigo: "GINE" })._id;
const neuro = db.usuarios.findOne({ codigo: "NEUR" })._id;
const ofta = db.usuarios.findOne({ codigo: "OFTA" })._id;
const psiqui = db.usuarios.findOne({ codigo: "PSIQ" })._id;
const onco = db.usuarios.findOne({ codigo: "ONCO" })._id;

// MEDICOS: asignando con los alias de ObjectId creados
db.medicos.insertMany([
  { rut: "10111222", dv: "3", nombre: "Dr. Tomás Echeverría Vial", fecha_ingreso: ISODate("2008-03-12"), especialidad_id: general, consultas: [] },
  { rut: "11222333", dv: "4", nombre: "Dra. María Soledad Ossa", fecha_ingreso: ISODate("2012-07-01"), especialidad_id: pedia, consultas: [] },
  { rut: "12333444", dv: "5", nombre: "Dr. Gonzalo Undurraga Larraín", fecha_ingreso: ISODate("2015-01-15"), especialidad_id: cardio, consultas: [] },
  { rut: "13444555", dv: "6", nombre: "Dra. Paula Chadwick Errázuriz", fecha_ingreso: ISODate("2019-09-20"), especialidad_id: derma, consultas: [] },
  { rut: "14555666", dv: "7", nombre: "Dr. Ignacio Matte Vicuña", fecha_ingreso: ISODate("2010-11-05"), especialidad_id: trauma, consultas: [] },
  { rut: "15666777", dv: "8", nombre: "Dra. Francisca Edwards Ross", fecha_ingreso: ISODate("2017-04-18"), especialidad_id: gine, consultas: [] },
  { rut: "16777888", dv: "9", nombre: "Dr. Rodrigo Subercaseaux", fecha_ingreso: ISODate("2014-02-10"), especialidad_id: neuro, consultas: [] },
  { rut: "17888999", dv: "K", nombre: "Dra. Camila Cousiño Balmaceda", fecha_ingreso: ISODate("2021-08-14"), especialidad_id: ofta, consultas: [] },
  { rut: "18999000", dv: "1", nombre: "Dr. Matías Izquierdo Huneeus", fecha_ingreso: ISODate("2016-06-30"), especialidad_id: psiqui, consultas: [] },
  { rut: "19000111", dv: "2", nombre: "Dra. Andrea Lira Walker", fecha_ingreso: ISODate("2013-10-12"), especialidad_id: onco, consultas: [] },
  { rut: "10222333", dv: "1", nombre: "Dr. Benjamín Cox Ugarte", fecha_ingreso: ISODate("2009-05-22"), especialidad_id: general, consultas: [] },
  { rut: "11333444", dv: "2", nombre: "Dra. Antonia Donoso Correa", fecha_ingreso: ISODate("2018-01-08"), especialidad_id: pedia, consultas: [] },
  { rut: "12444555", dv: "3", nombre: "Dr. Javier Fontaine Talavera", fecha_ingreso: ISODate("2011-12-03"), especialidad_id: cardio, consultas: [] },
  { rut: "13555666", dv: "4", nombre: "Dra. Beatriz Santa Cruz Rivas", fecha_ingreso: ISODate("2020-03-19"), especialidad_id: derma, consultas: [] },
  { rut: "14666777", dv: "5", nombre: "Dr. Cristián Lyon Prieto", fecha_ingreso: ISODate("2013-07-25"), especialidad_id: trauma, consultas: [] },
  { rut: "15777888", dv: "6", nombre: "Dra. Daniela Zañartu Tocornal", fecha_ingreso: ISODate("2016-09-11"), especialidad_id: gine, consultas: [] },
  { rut: "16888999", dv: "7", nombre: "Dr. Gabriel Ruiz-Tagle Portales", fecha_ingreso: ISODate("2022-02-01"), especialidad_id: neuro, consultas: [] },
  { rut: "17999000", dv: "8", nombre: "Dra. Lucía Ovalle Vergara", fecha_ingreso: ISODate("2014-04-17"), especialidad_id: ofta, consultas: [] },
  { rut: "18000111", dv: "9", nombre: "Dr. Nicolás Irarrázaval Barros", fecha_ingreso: ISODate("2017-11-28"), especialidad_id: psiqui, consultas: [] },
  { rut: "19111222", dv: "0", nombre: "Dra. Valentina Mackenna Besa", fecha_ingreso: ISODate("2019-06-05"), especialidad_id: onco, consultas: [] }
]);

// Genera una lista con 5 consultas para cada medico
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

// VALIDAR CANTIDADES CARGADAS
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

// CONSULTAS
db.Medicos.updateOne(
  { rut: "12.345.678-9" }, // Filtro por RUT del médico
  [
    {
      $set: {
        consultas: {
          // Concatena (inserta) las nuevas consultas al arreglo 'consultas' 
          $concatArrays: [
            {
              // Recorre y filtra el arreglo de 'nuevas consultas'
              $filter: {
                input: nuevasConsultas,
                as: "nueva",
                cond: {
                  // Verifica que NO exista ninguna consulta actual con el mismo rutPaciente Y fecha
                  $not: {
                    $anyElementTrue: {
                      $map: {
                        input: "$consultas",
                        as: "existente",
                        in: {
                          $and: [
                            { $eq: ["$$existente.paciente_rut", "$$nueva.paciente_rut"] },
                            { $eq: ["$$existente.fecha", "$$nueva.fecha"] }
                          ]
                        }
                      }
                    }
                  }
                }
              }
            }
          ]
        }
      }
    }
  ]
)

// =====================================================
// 3. ------------ Consultas de agregación -------------
// =====================================================

use("clinica_privada");
const ANIO_INFORME = 2026;
const INICIO_ANIO = new Date("2026-01-01T00:00:00Z");
const INICIO_ANIO_SIGUIENTE = new Date("2027-01-01T00:00:00Z");
const FECHA_CORTE = new Date();
const PONDERACION = 0.25;

/* ============================================================
   CONSULTA 1
   Medicos con atenciones realizadas durante 2026.
   Muestra especialidad, puntaje y cantidad de atenciones.
   ============================================================ */

use("clinica_privada");
db.medicos.aggregate([
  {
    // Crea un campo temporal 'consultas_realizadas_2026'
    $set: {
      consultas_realizadas_2026: {
        // Es una lista creada a partir de filtrar 'consultas'
        $filter: {
          input: "$consultas",
          as: "c",
          cond: {
            $and: [ // deben cumplir estos 3 requisitos
              { $eq: ["$$c.estado", "Realizada"] },
              { $gte: ["$$c.fecha", INICIO_ANIO] },
              { $lt: ["$$c.fecha", INICIO_ANIO_SIGUIENTE] }
            ]
          }
        }
      }
    }
  },
  // La variable temporal creada debe contener al menos una consulta
  { $match: { "consultas_realizadas_2026.0": { $exists: true } } },
  {
    $lookup: {
      from: "especialidades",
      localField: "especialidad_id",
      foreignField: "_id",
      as: "especialidad"
    }
  },
  { $unwind: "$especialidad" },
  {
    $project: {
      _id: 0,
      rut: 1,
      medico: "$nombre",
      especialidad: "$especialidad.nombre",
      puntaje_especialidad: "$especialidad.puntaje",
      cantidad_atenciones: { $size: "$consultas_realizadas_2026" }
    }
  },
  { $sort: { medico: 1 } }
]);

/* ============================================================
   CONSULTA 2
   Medicos cuya especialidad tiene puntaje igual o superior a 200.
   ============================================================ */

use("clinica_privada");
db.medicos.aggregate([
  {
    $lookup: {
      from: "especialidades",
      localField: "especialidad_id",
      foreignField: "_id",
      as: "especialidad"
    }
  },
  { $unwind: "$especialidad" },
  { $match: { "especialidad.puntaje": { $gte: 200 } } },
  {
    $project: {
      _id: 0,
      rut: 1,
      medico: "$nombre",
      especialidad: "$especialidad.nombre",
      puntaje: "$especialidad.puntaje"
    }
  },
  { $sort: { puntaje: -1, medico: 1 } }
]);

/* ============================================================
   CONSULTA 3
   Consultas no canceladas del año 2026.
   ============================================================ */

use("clinica_privada");
db.medicos.aggregate([
  { $unwind: "$consultas" },
  {
    $match: {
      "consultas.fecha": {
        $gte: INICIO_ANIO,
        $lt: INICIO_ANIO_SIGUIENTE
      },
      "consultas.estado": { $in: ["Realizada", "Pendiente"] }
    }
  },
  {
    $lookup: {
      from: "clinicas",
      localField: "consultas.clinica_id",
      foreignField: "id",
      as: "clinica"
    }
  },
  { $unwind: "$clinica" },
  {
    $project: {
      _id: 0,
      medico: "$nombre",
      medico_rut: "$rut",
      consulta_id: "$consultas.id",
      paciente_rut: "$consultas.paciente_rut",
      fecha: "$consultas.fecha",
      estado: "$consultas.estado",
      clinica: "$clinica.nombre"
    }
  },
  { $sort: { fecha: 1 } }
]);