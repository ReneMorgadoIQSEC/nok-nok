#!/bin/sh
# Se ejecuta solo la primera vez que se crea el volumen de PostgreSQL.
# Crea las dos bases con usuarios dedicados sin superusuario (DEC-10).
set -eu

psql -v ON_ERROR_STOP=1 --username postgres <<SQL
CREATE ROLE noknok_app LOGIN PASSWORD '${NOKNOK_DB_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE noknok OWNER noknok_app;

CREATE ROLE demo_app LOGIN PASSWORD '${DEMO_DB_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE clientes_demo OWNER demo_app;
SQL

# Un esquema por cliente simulado: a = Fido2Bank, b = FidoShop, c = FidoSalud
psql -v ON_ERROR_STOP=1 --username postgres --dbname clientes_demo <<SQL
CREATE SCHEMA a AUTHORIZATION demo_app;
CREATE SCHEMA b AUTHORIZATION demo_app;
CREATE SCHEMA c AUTHORIZATION demo_app;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
SQL

psql -v ON_ERROR_STOP=1 --username postgres --dbname noknok -c "REVOKE ALL ON SCHEMA public FROM PUBLIC; GRANT ALL ON SCHEMA public TO noknok_app;"
