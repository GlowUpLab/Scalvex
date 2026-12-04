# Facturas

Generador de facturas en PDF (A4) con la identidad de `brand/brand.json`.

```bash
npm run factura -- facturas/emitidas/2026-001.json          # → out/facturas/2026-001.pdf
npm run factura -- facturas/emitidas/2026-001.json --png    # además, vista previa PNG
```

- `facturas/_ejemplo.json`: plantilla para un cliente español (IVA 21 %, retención IRPF 15 %).
- `facturas/emitidas/`: facturas reales. **No se suben al repo** (`.gitignore`), porque contienen datos fiscales.
- Cualquier texto entre corchetes (`[IBAN pendiente]`) se resalta en la factura y el script lo avisa al generarla.
- Los importes se calculan solos: base = Σ(cantidad × precio), IVA = base × `iva.tipo`, total = base + IVA − retención.
- Cliente de otro país de la UE (empresa con NIF-IVA válido en VIES): `iva.tipo: 0`, sin retención y con la mención
  «Inversión del sujeto pasivo» (ver `facturas/emitidas/2026-001.json`).
- La numeración debe ser correlativa dentro de cada serie.
