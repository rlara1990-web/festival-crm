// Postulaciones a festivales: progreso y estado de las respuestas.

export interface RespuestaPostulacion { pregunta: string; respuesta: string | null; estado: 'vacia' | 'borrador' | 'revisada' }

export function progreso(rs: RespuestaPostulacion[]) {
  const revisadas = rs.filter((r) => r.estado === 'revisada').length;
  const borrador = rs.filter((r) => r.estado === 'borrador').length;
  return { total: rs.length, revisadas, borrador, vacias: rs.length - revisadas - borrador, lista: rs.length > 0 && revisadas === rs.length };
}

/** Estado que corresponde al editar una respuesta: vacía si no hay texto; si había texto revisado y cambia, vuelve a borrador. */
export function estadoTrasEditar(texto: string, anterior: RespuestaPostulacion['estado']): RespuestaPostulacion['estado'] {
  if (!texto.trim()) return 'vacia';
  return anterior === 'revisada' ? 'borrador' : anterior === 'vacia' ? 'borrador' : anterior;
}
