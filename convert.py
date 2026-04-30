import openpyxl, re

wb = openpyxl.load_workbook('Directorio final hospitales privados AMM Nuevo León con clústeres copia.xlsx')
ws = wb['Spreadsheet48']

def fix(s):
    if s is None: return None
    try:
        return s.encode('latin-1').decode('utf-8')
    except:
        return s

def fmt_phone(p):
    if not p: return None
    s = str(int(p)) if isinstance(p, float) else str(p)
    s = re.sub(r'\D', '', s)
    if len(s) == 10:
        return f'+52 {s[:2]} {s[2:6]} {s[6:]}'
    return s

def build_address(row):
    parts = []
    vial     = fix(row[6])
    ext      = row[7]
    letra_ext= fix(row[8])
    edificio = fix(row[9])
    num_int  = row[11]
    letra_int= fix(row[12])
    asent    = fix(row[13])
    cp       = row[16]
    mun      = fix(row[3])

    if vial:
        addr = vial
        if ext: addr += f' {ext}'
        if letra_ext: addr += f'-{letra_ext}'
        parts.append(addr)
    if edificio:
        ed = f'Edif. {edificio}'
        if num_int: ed += f', Int. {num_int}'
        if letra_int: ed += f'-{letra_int}'
        parts.append(ed)
    if asent: parts.append(f'Col. {asent}')
    if cp and mun: parts.append(f'{mun}, NL C.P. {cp}')
    elif mun: parts.append(f'{mun}, NL')
    return ', '.join(parts) if parts else ''

def inst_type(row):
    nom = str(row[4] or '').upper()
    if 'CONSULTORIO' in nom: return 'Consultorio'
    if 'CLINICA' in nom or 'CLÍNICA' in nom: return 'Clínica'
    return 'Hospital privado'

def jsstr(v):
    if v is None: return 'null'
    s = str(v)
    s = s.replace('\\', '\\\\').replace("'", "\\'")
    return f"'{s}'"

lines = ['const CONTACTS = [']

for row in ws.iter_rows(min_row=2, values_only=True):
    consec   = row[0]
    nom_estab= fix(row[4]) or fix(row[5]) or f'Hospital {consec}'
    municipio= fix(row[3]) or 'Monterrey'
    phone1   = fmt_phone(row[19])
    ext1     = row[20]
    phone2   = fmt_phone(row[21])
    email    = fix(row[23]) or ''
    www      = fix(row[24]) or ''
    nivel    = fix(row[28]) or ''
    cluster  = row[32]

    phone_str = phone1 or ''
    if ext1: phone_str += f' ext. {ext1}'
    if phone2 and phone2 != phone1: phone_str += f' / {phone2}'

    itype = inst_type(row)
    addr  = build_address(row)

    line = (
        f"  {{ id:{jsstr(f'h{consec}')}, institution:{jsstr(nom_estab)}, "
        f"type:{jsstr(itype)}, city:{jsstr(municipio)}, "
        f"phone:{jsstr(phone_str)}, email:{jsstr(email)}, www:{jsstr(www)}, "
        f"address:{jsstr(addr)}, "
        f"name:'', title:'', seller:null, source:'Directorio AMM', "
        f"firstContact:null, lastContact:null, beds:null, budgetMx:null, "
        f"decisionMaker:null, urgency:'sin calificar', currentEquipment:[], "
        f"nivelAtencion:{jsstr(nivel)}, cluster:{cluster if cluster is not None else 'null'}, "
        f"consecutivo:{consec}, validado:null }},"
    )
    lines.append(line)

lines.append('];')

with open('contacts_output.js', 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))

print(f'OK — {len(lines)-2} contactos generados')
