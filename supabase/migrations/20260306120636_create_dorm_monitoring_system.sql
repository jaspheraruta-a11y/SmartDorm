-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.alerts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid,
  type text NOT NULL,
  message text NOT NULL,
  severity text NOT NULL DEFAULT 'low'::text,
  is_resolved boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT alerts_pkey PRIMARY KEY (id),
  CONSTRAINT alerts_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id)
);
CREATE TABLE public.billing_records (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  tenant_id uuid NOT NULL,
  billing_period_start date NOT NULL,
  billing_period_end date NOT NULL,
  electricity_kwh numeric NOT NULL DEFAULT 0,
  water_cubic_meters numeric NOT NULL DEFAULT 0,
  electricity_cost numeric NOT NULL DEFAULT 0,
  water_cost numeric NOT NULL DEFAULT 0,
  total_amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'unpaid'::text,
  due_date date NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT billing_records_pkey PRIMARY KEY (id),
  CONSTRAINT billing_records_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id),
  CONSTRAINT billing_records_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.users(id)
);
CREATE TABLE public.rooms (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_number text NOT NULL UNIQUE,
  floor integer NOT NULL DEFAULT 1,
  building text NOT NULL DEFAULT 'Main Building'::text,
  status text NOT NULL DEFAULT 'vacant'::text,
  power_status boolean NOT NULL DEFAULT true,
  tenant_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT rooms_pkey PRIMARY KEY (id),
  CONSTRAINT rooms_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.users(id)
);
CREATE TABLE public.users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'tenant'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (id)
);
CREATE TABLE public.utility_readings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  electricity_kwh numeric NOT NULL DEFAULT 0,
  water_liters numeric NOT NULL DEFAULT 0,
  timestamp timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT utility_readings_pkey PRIMARY KEY (id),
  CONSTRAINT utility_readings_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id)
);