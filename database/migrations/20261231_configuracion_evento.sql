-- Configuración global del evento y datos institucionales reutilizables.
-- Solo la usa el backend con service_role; no se expone a anon/authenticated.
CREATE TABLE IF NOT EXISTS public.configuracion_evento (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  institucion VARCHAR(255) NOT NULL DEFAULT 'Universidad Continental',
  facultad VARCHAR(150) NOT NULL DEFAULT 'Ingeniería',
  programa VARCHAR(150) NOT NULL DEFAULT 'Ingeniería de Sistemas e Informática',
  evento VARCHAR(255),
  fecha_evento DATE,
  fecha_emision DATE,
  ciudad VARCHAR(100) NOT NULL DEFAULT 'Huancayo',
  firmante_nombre VARCHAR(150),
  firmante_cargo VARCHAR(150),
  firmante_organizacion VARCHAR(255),
  fecha_firma DATE,
  tipo_documento VARCHAR(50) NOT NULL DEFAULT 'CERTIFICADO',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.configuracion_evento ADD COLUMN IF NOT EXISTS firmante_organizacion VARCHAR(255);
ALTER TABLE public.configuracion_evento ADD COLUMN IF NOT EXISTS fecha_firma DATE;
ALTER TABLE public.configuracion_evento ENABLE ROW LEVEL SECURITY;

INSERT INTO public.configuracion_evento (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_configuracion_evento_updated_at ON public.configuracion_evento;
CREATE TRIGGER trg_configuracion_evento_updated_at
BEFORE UPDATE ON public.configuracion_evento
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
