-- Soporte para la plantilla Excel UC:
-- - La plantilla UC (plantilla-diplomas-uc.xlsx) no trae columna DNI.
-- - El Código Diploma del Excel se usa como código de diploma si viene informado.
-- - La verificación pública acepta además el código de diploma.

ALTER TABLE public.personas ALTER COLUMN dni DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.verify_diploma(p_input TEXT)
RETURNS TABLE (
  diploma_id UUID,
  codigo_diploma VARCHAR,
  estado VARCHAR,
  fecha_emision DATE,
  tipo_diploma VARCHAR,
  titulo_o_logro VARCHAR,
  carrera VARCHAR,
  modalidad VARCHAR,
  institucion_emisora VARCHAR,
  beneficiario_dni VARCHAR,
  beneficiario_nombre_completo VARCHAR,
  es_valido BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.codigo_diploma,
    d.estado,
    d.fecha_emision,
    d.tipo_diploma,
    d.titulo_o_logro,
    d.carrera,
    d.modalidad,
    d.institucion_emisora,
    p.dni,
    p.nombre_completo,
    CASE
      WHEN d.estado = 'anulado' THEN false
      ELSE true
    END AS es_valido
  FROM public.diplomas d
  JOIN public.personas p ON p.id = d.persona_id
  WHERE (p_input = p.dni OR p_input = d.codigo_verificacion OR p_input = d.codigo_diploma)
    AND d.estado != 'anulado'
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_diploma(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_diploma(TEXT) TO anon, authenticated;
