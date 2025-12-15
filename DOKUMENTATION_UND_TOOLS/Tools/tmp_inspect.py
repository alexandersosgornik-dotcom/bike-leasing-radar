from openpyxl import load_workbook
from pathlib import Path

file_path = Path('merged_jobrad.xlsx')
wb = load_workbook(file_path, read_only=True, data_only=True)
ws = wb.active
header = [cell.value for cell in next(ws.iter_rows(min_row=1, max_row=1))]
print('HEADER:', header)

lookup_names = {'Nico Welsch'}
lookup_frames = {'WOW45323LSHW', 'WOW02816XSHW'}
lookup_products = {'Stereo Hybrid One44 HPC Actionte', 'Reaction Hybrid Race EE'}

header_lower = [str(h).strip().lower() if h else '' for h in header]

def find_index(options):
    if isinstance(options, str):
        options = [options]
    options = [opt.strip().lower() for opt in options]
    for idx, value in enumerate(header_lower):
        if value in options:
            return idx
    raise ValueError(f'Spalte nicht gefunden für Optionen: {options}')

name_idx = find_index(['vor- und nachname'])
produkt_idx = find_index(['produkt', 'modell'])
rahmen_idx = find_index(['rahmennummer'])
budget_idx = find_index(['anzahl offene services / offenes budget'])

rows_found = []
for row in ws.iter_rows(min_row=2, values_only=True):
    name = (row[name_idx] or '').strip()
    produkt = (row[produkt_idx] or '').strip()
    rahmen = (row[rahmen_idx] or '').strip()
    budget_raw = row[budget_idx]
    budget = str(budget_raw).strip() if budget_raw is not None else ''
    if name in lookup_names or rahmen in lookup_frames or produkt in lookup_products:
        rows_found.append((name, produkt, rahmen, budget))

print('RESULTS:')
for entry in rows_found:
    print(entry)

if not rows_found:
    print('Keine Treffer gefunden')
