use std::env;
use std::error::Error;
use std::fs::File;
use postgres::{Client, NoTls};
use rust_decimal::Decimal;
use chrono::{NaiveDate, NaiveTime};
use std::str::FromStr;

fn main() -> Result<(), Box<dyn Error>> {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        std::process::exit(1);
    }
    let file_path = &args[1];

    let db_host = env::var("DB_HOST").expect("DB_HOST");
    let db_user = env::var("DB_USERNAME").expect("DB_USERNAME");
    let db_pass = env::var("DB_PASSWORD").expect("DB_PASSWORD");
    let db_name = env::var("DB_DATABASE").expect("DB_DATABASE");
    let conn_str = format!("host={} user={} password={} dbname={}", db_host, db_user, db_pass, db_name);
    
    let mut client = Client::connect(&conn_str, NoTls)?;
    let mut transaction = client.transaction()?;

    // Query ajustado a tus columnas reales
    let query = "INSERT INTO movimientos (fecha, hora, telefono_origen, telefono_destino, cedula_rif, referencia_ubii, trace, concepto, monto, saldo, moneda, entidad_financiera, referencia_banco, status, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'processed', NOW(), NOW()) ON CONFLICT DO NOTHING";
    let stmt = transaction.prepare(query)?;

    let file = File::open(file_path)?;
    
    // CORRECCIÓN 1: Usamos coma (,) como delimitador
    let mut rdr = csv::ReaderBuilder::new()
        .delimiter(b',') 
        .flexible(true)
        .has_headers(true) 
        .from_reader(file);

    // Mapeo de índices basado en tus cabeceras reales
    let headers = rdr.headers()?.clone();
    
    // Buscamos índices (con valores por defecto seguros)
    let idx_fecha = headers.iter().position(|h| h.to_lowercase().contains("fecha")).unwrap_or(0);
    let idx_hora = headers.iter().position(|h| h.to_lowercase().contains("hora")).unwrap_or(1);
    let idx_telf_orig = headers.iter().position(|h| h.to_lowercase().contains("origen")).unwrap_or(2);
    let idx_telf_dest = headers.iter().position(|h| h.to_lowercase().contains("destino")).unwrap_or(3);
    let idx_cedula = headers.iter().position(|h| h.to_lowercase().contains("cédula") || h.to_lowercase().contains("rif")).unwrap_or(4);
    let idx_ref_ubii = headers.iter().position(|h| h.to_lowercase().contains("referencia ubii")).unwrap_or(5);
    let idx_trace = headers.iter().position(|h| h.to_lowercase().contains("trace")).unwrap_or(6);
    let idx_desc = headers.iter().position(|h| h.to_lowercase().contains("concepto")).unwrap_or(7);
    let idx_monto = headers.iter().position(|h| h.to_lowercase().contains("monto")).unwrap_or(8);
    let idx_saldo = headers.iter().position(|h| h.to_lowercase().contains("saldo")).unwrap_or(9);
    let idx_moneda = headers.iter().position(|h| h.to_lowercase().contains("moneda")).unwrap_or(10);
    let idx_entidad = headers.iter().position(|h| h.to_lowercase().contains("entidad")).unwrap_or(11);
    let idx_ref_banco = headers.iter().position(|h| h.to_lowercase().contains("referencia banco")).unwrap_or(12);

    let mut count = 0;

    for result in rdr.records() {
        if let Ok(record) = result {
            
            // 1. Fecha (Tu archivo ya viene en YYYY-MM-DD, es perfecto)
            let fecha_raw = record.get(idx_fecha).unwrap_or("1970-01-01");
            let fecha_parsed = NaiveDate::parse_from_str(fecha_raw, "%Y-%m-%d")
                .unwrap_or(NaiveDate::from_ymd_opt(1970, 1, 1).unwrap());

            // 2. Hora (HH:MM:SS)
            let hora_raw = record.get(idx_hora).unwrap_or("00:00:00");
            let hora_parsed = NaiveTime::parse_from_str(hora_raw, "%H:%M:%S")
                .unwrap_or(NaiveTime::from_hms_opt(0, 0, 0).unwrap());

            // 3. Montos (Manejar el signo +)
            let monto_raw = record.get(idx_monto).unwrap_or("0");
            // Quitamos el '+' porque Rust Decimal prefiere números limpios o solo '-'
            let monto_clean = monto_raw.replace("+", "").replace(",", ""); 
            let monto_decimal = Decimal::from_str(&monto_clean).unwrap_or(Decimal::new(0, 2));

            let saldo_raw = record.get(idx_saldo).unwrap_or("0");
            let saldo_clean = saldo_raw.replace(",", "");
            let saldo_decimal = Decimal::from_str(&saldo_clean).unwrap_or(Decimal::new(0, 2));

            // 4. Referencia (Es Numérica en tu BD)
            let ref_raw = record.get(idx_ref_ubii).unwrap_or("0");
            let ref_clean: String = ref_raw.chars().filter(|c| c.is_digit(10)).collect();
            // Si viene vacía, ponemos 0
            let referencia_ubii = if ref_clean.is_empty() { 0 } else { ref_clean.parse::<i64>().unwrap_or(0) };

            // Otros campos
            let telf_orig = record.get(idx_telf_orig);
            let telf_dest = record.get(idx_telf_dest);
            let cedula = record.get(idx_cedula).unwrap_or("N/A");
            let trace = record.get(idx_trace);
            let concepto = record.get(idx_desc);
            let moneda = record.get(idx_moneda);
            let entidad = record.get(idx_entidad);
            let ref_banco = record.get(idx_ref_banco);

            // Solo insertamos si tiene referencia válida
            if referencia_ubii != 0 {
                let _ = transaction.execute(
                    &stmt,
                    &[
                        &fecha_parsed,
                        &hora_parsed,
                        &telf_orig,
                        &telf_dest,
                        &cedula,
                        &referencia_ubii,
                        &trace,
                        &concepto,
                        &monto_decimal,
                        &saldo_decimal,
                        &moneda,
                        &entidad,
                        &ref_banco
                    ],
                );
                count += 1;
            }
        }
    }

    transaction.commit()?;
    println!("✅ Archivo procesado: {} registros insertados.", count);

    Ok(())
}

