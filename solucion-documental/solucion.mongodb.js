/*
============================================================
CASO CLINICA PRIVADA
Periodo de evaluacion: 2026
============================================================
*/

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
]).forEach(printjson);


/* ============================================================
   CONSULTA 2
   Medicos cuya especialidad tiene puntaje igual o superior a 200.
   ============================================================ */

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
]).forEach(printjson);


/* ============================================================
   CONSULTA 3
   Consultas no canceladas del año 2026.
   ============================================================ */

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
]).forEach(printjson);


/* ============================================================
   CONSULTA 4
   Medicos ingresados hasta el 31-12-2020 y sus años de experiencia
   calculados a la fecha de ejecucion.
   ============================================================ */

db.medicos.aggregate([
  {
    $match: {
      fecha_ingreso: {
        $lte: new Date("2020-12-31T23:59:59Z")
      }
    }
  },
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
      fecha_ingreso: 1,
      anios_experiencia: {
        $dateDiff: {
          startDate: "$fecha_ingreso",
          endDate: FECHA_CORTE,
          unit: "year"
        }
      },
      especialidad: "$especialidad.nombre"
    }
  },
  { $sort: { fecha_ingreso: 1 } }
]).forEach(printjson);


/* ============================================================
   GENERACION DEL INFORME DE RENDIMIENTO 2026

   Considera:
   - Solo consultas Realizadas durante 2026.
   - Puntaje de experiencia.
   - Puntaje de productividad.
   - Puntaje de especialidad.
   - Puntaje de region.
   - Ponderacion de 25% para cada factor.
   - Clasificacion según los rangos originales.
   ============================================================ */

const informes2026 = db.medicos.aggregate([

  // 1. Conservar solo consultas Realizadas dentro de 2026.
  {
    $set: {
      consultas_2026: {
        $filter: {
          input: "$consultas",
          as: "c",
          cond: {
            $and: [
              { $eq: ["$$c.estado", "Realizada"] },
              { $gte: ["$$c.fecha", INICIO_ANIO] },
              { $lt: ["$$c.fecha", INICIO_ANIO_SIGUIENTE] }
            ]
          }
        }
      }
    }
  },

  // 2. Contar atenciones y calcular años completos de experiencia.
  {
    $set: {
      cant_atenciones: { $size: "$consultas_2026" },
      anios_exp: {
        $dateDiff: {
          startDate: "$fecha_ingreso",
          endDate: FECHA_CORTE,
          unit: "year"
        }
      }
    }
  },

  // 3. No generar informe para medicos sin atenciones realizadas.
  {
    $match: {
      cant_atenciones: { $gt: 0 }
    }
  },

  // 4. Obtener nombre y puntaje de la especialidad por ObjectId.
  {
    $lookup: {
      from: "especialidades",
      localField: "especialidad_id",
      foreignField: "_id",
      as: "esp"
    }
  },
  { $unwind: "$esp" },

  // 5. Puntaje de experiencia según los rangos originales.
  {
    $lookup: {
      from: "puntajeexperiencia",
      let: { anios: "$anios_exp" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $lte: ["$anios_inicio", "$$anios"] },
                { $gte: ["$anios_fin", "$$anios"] }
              ]
            }
          }
        }
      ],
      as: "exp"
    }
  },
  { $unwind: "$exp" },

  // 6. Puntaje de productividad según las atenciones del periodo.
  {
    $lookup: {
      from: "puntajeproductividad",
      let: { atenciones: "$cant_atenciones" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $lte: ["$atenciones_inicio", "$$atenciones"] },
                { $gte: ["$atenciones_fin", "$$atenciones"] }
              ]
            }
          }
        }
      ],
      as: "prod"
    }
  },
  { $unwind: "$prod" },

  // 7. Calcular puntaje regional y meta de la clinica con mas consultas.
  // La funcion SQL fn_region usa MAX(region.puntaje) considerando todas
  // las consultas del medico, sin filtrar por estado ni por año.
  // prc_meta_consultas selecciona la clinica con mas consultas totales.
  {
    $lookup: {
      from: "medicos",
      let: { rutMedico: "$rut" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$rut", "$$rutMedico"] }
          }
        },
        { $unwind: "$consultas" },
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
          $lookup: {
            from: "regiones",
            localField: "clinica.region_id",
            foreignField: "id",
            as: "region"
          }
        },
        { $unwind: "$region" },
        {
          $group: {
            _id: "$clinica.id",
            cantidad_consultas_clinica: { $sum: 1 },
            meta_pacientes: { $first: "$clinica.meta_pacientes" },
            puntaje_region_clinica: { $max: "$region.puntaje" }
          }
        },
        {
          $sort: {
            cantidad_consultas_clinica: -1,
            _id: 1
          }
        },
        {
          $group: {
            _id: null,
            meta_clinica_mas_consultas: {
              $first: "$meta_pacientes"
            },
            puntaje_region: {
              $max: "$puntaje_region_clinica"
            }
          }
        }
      ],
      as: "datos_regionales"
    }
  },
  { $unwind: "$datos_regionales" },

  // 8. Aplicar literalmente la condicion escrita en prc_meta_consultas.
  {
    $set: {
      ptje_region: {
        $cond: [
          {
            $lt: [
              {
                $divide: [
                  "$cant_atenciones",
                  "$datos_regionales.meta_clinica_mas_consultas"
                ]
              },
              {
                $multiply: [
                  "$datos_regionales.meta_clinica_mas_consultas",
                  0.8
                ]
              }
            ]
          },
          {
            $subtract: [
              "$datos_regionales.puntaje_region",
              {
                $multiply: [
                  "$datos_regionales.puntaje_region",
                  0.05
                ]
              }
            ]
          },
          "$datos_regionales.puntaje_region"
        ]
      },
      ptje_experiencia: "$exp.puntaje",
      ptje_productividad: "$prod.puntaje",
      ptje_especialidad: "$esp.puntaje"
    }
  },

  // 9. Rendimiento: cuatro factores, cada uno con ponderacion del 25%.
  {
    $set: {
      rendimiento: {
        $add: [
          { $multiply: ["$ptje_experiencia", PONDERACION] },
          { $multiply: ["$ptje_productividad", PONDERACION] },
          { $multiply: ["$ptje_especialidad", PONDERACION] },
          { $multiply: ["$ptje_region", PONDERACION] }
        ]
      },
      periodo_filtrado: ANIO_INFORME
    }
  },

  // 10. Clasificar usando exactamente los intervalos del SQL.
  {
    $lookup: {
      from: "clasificacion_medico",
      let: { total: "$rendimiento" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $lte: ["$limite_inferior", "$$total"] },
                { $gte: ["$limite_superior", "$$total"] }
              ]
            }
          }
        }
      ],
      as: "clase"
    }
  },
  { $unwind: "$clase" },

  // 11. Estructura final del informe.
  {
    $project: {
      _id: 0,
      rut: 1,
      nombre: 1,
      especialidad: "$esp.nombre",
      anios_exp: 1,
      cant_atenciones: 1,
      ptje_experiencia: 1,
      ptje_productividad: 1,
      ptje_especialidad: 1,
      ptje_region: { $round: ["$ptje_region", 2] },
      rendimiento: { $round: ["$rendimiento", 2] },
      clasificacion: "$clase.descripcion_clase",
      periodo_filtrado: 1,
      fecha_informe: "$$NOW"
    }
  }
]).toArray();

// 12. Guardar o actualizar el informe de cada medico para 2026.
informes2026.forEach(informe => {
  db.informe_rendimiento.updateOne(
    {
      rut: informe.rut,
      periodo_filtrado: ANIO_INFORME
    },
    { $set: informe },
    { upsert: true }
  );
});

print("Informes generados para 2026: " + informes2026.length);

db.informe_rendimiento.find(
  { periodo_filtrado: ANIO_INFORME },
  { _id: 0 }
).sort({ nombre: 1 }).forEach(printjson);


/* ============================================================
   AUDITORIA DE CANCELACIONES

   En MongoDB, al estar la consulta embebida, se realiza mediante
   una funcion de aplicacion; no es un trigger automatico de MongoDB.
   ============================================================ */

function cancelarConsulta(rutMedico, idConsulta, encargado) {
  if (!rutMedico || !encargado) {
    throw new Error("Debe indicar el RUT del medico y el encargado.");
  }

  const id = NumberInt(idConsulta);

  const consultaActual = db.medicos.findOne(
    {
      rut: String(rutMedico),
      "consultas.id": id
    },
    {
      _id: 0,
      consultas: {
        $elemMatch: { id: id }
      }
    }
  );

  if (
    !consultaActual ||
    !consultaActual.consultas ||
    consultaActual.consultas.length === 0
  ) {
    throw new Error("No se encontro la consulta indicada.");
  }

  if (consultaActual.consultas[0].estado === "Cancelada") {
    throw new Error("La consulta ya se encuentra cancelada.");
  }

  const resultado = db.medicos.updateOne(
    {
      rut: String(rutMedico),
      consultas: {
        $elemMatch: {
          id: id,
          estado: { $ne: "Cancelada" }
        }
      }
    },
    {
      $set: {
        "consultas.$.estado": "Cancelada"
      }
    }
  );

  if (resultado.modifiedCount !== 1) {
    throw new Error(
      "No se pudo actualizar la consulta; revise su estado."
    );
  }

  db.bitacora_cancelacion.insertOne({
    id_consulta: id,
    fecha_cambio: new Date(),
    encargado: String(encargado)
  });

  return "Consulta cancelada y registrada en la bitacora.";
}

// Ejemplo de prueba (descomentar solo si se desea modificar un dato):
// cancelarConsulta("11222333", 20001, "usuario_prueba");


/* ============================================================
   PRUEBAS DE INTEGRIDAD JSON SCHEMA
   Ejecutar individualmente quitando los comentarios.
   Cada insercion invalida debe ser rechazada por el validador.
   ============================================================ */

// Estado no permitido:
// db.medicos.updateOne(
//   { rut: "10111222" },
//   {
//     $push: {
//       consultas: {
//         id: NumberInt(29999),
//         fecha: new Date(),
//         estado: "En espera",
//         paciente_rut: "10100100",
//         clinica_id: NumberInt(10)
//       }
//     }
//   }
// );

// Puntaje negativo:
// db.especialidades.insertOne({
//   id: NumberInt(999),
//   nombre: "Especialidad de prueba",
//   puntaje: NumberInt(-5)
// });

// Campo obligatorio ausente:
// db.especialidades.insertOne({
//   id: NumberInt(998),
//   nombre: "Especialidad sin puntaje"
// });


/* ============================================================
   COMPROBACIONES FINALES
   ============================================================ */

print("Medicos: " + db.medicos.countDocuments());
print("Especialidades: " + db.especialidades.countDocuments());

print(
  "Consultas embebidas: " +
  db.medicos.aggregate([
    { $unwind: "$consultas" },
    { $count: "total" }
  ]).toArray()[0].total
);

print(
  "Informes 2026: " +
  db.informe_rendimiento.countDocuments({
    periodo_filtrado: 2026
  })
);