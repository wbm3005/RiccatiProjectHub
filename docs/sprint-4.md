# Puesta en marcha del sprint 4

En una instalación del sprint 3, abre el Query Tool de pgAdmin en la base
`riccati_project_hub` y ejecuta la migración
`backend/database/12_sprint4_consultas.sql` después de las migraciones 01–11.
Después reinicia el backend y recarga el frontend. La migración conserva los
pagos existentes. Los pagos históricos sin método se muestran como «Sin registrar».

| Historias | Dónde probar |
| --- | --- |
| HU-M03-06 | En la ficha de un proyecto finalizado, usa el menú de tres puntos para archivarlo. Si tiene saldo pendiente, confirma con una justificación. Cambia a la vista Archivados para reactivarlo y devolverlo a Finalizado. |
| HU-M06-04 a HU-M06-06 | En Finanzas, selecciona un proyecto para consultar su estado e historial de pagos. Abre la cartera de cobros para ver los saldos pendientes. |
| HU-M07-01 a HU-M07-04 | En Consultas e indicadores, busca por código, nombre o cliente. Combina estado, prioridad, responsable y fechas de compromiso. Revisa el panel de activos y sus alertas de vencimiento. |
| HU-M07-05 y HU-M07-06 | Con un usuario administrador, revisa los totales por moneda y exporta a CSV los resultados de la consulta aplicada. |

Los colaboradores consultan los proyectos que tienen asignados. El saldo, el
historial de pagos, la cartera de cobros, los indicadores financieros y el CSV
son exclusivos del administrador. Los nuevos pagos requieren método y referencia.
La API rechaza pagos que superen el saldo pendiente.
