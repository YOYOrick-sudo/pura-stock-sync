"""Draft-only assertions; reads the local database and synthetic translation cache."""
import json, subprocess

def query(sql):
 return subprocess.check_output(['psql','-Atc',sql],text=True).strip()
assert query("select has_table_privilege('authenticated','public.foodbar_keuken_vertaling_cache','SELECT')")=='f'
assert query("select has_function_privilege('authenticated','public.foodbar_keuken_vertaling_claim(text,uuid)','EXECUTE')")=='f'
assert query("select has_function_privilege('service_role','public.foodbar_keuken_vertaling_claim(text,uuid)','EXECUTE')")=='t'
assert query("select relrowsecurity from pg_class where oid='public.foodbar_keuken_vertaling_cache'::regclass")=='t'
assert query("select count(*) from foh_tasks where id in ('76666666-6666-4666-8666-666666666664','76666666-6666-4666-8666-666666666665')")=='2'
print('PASS cache server-only, RLS, claim server-only, verborgen bestaande records bewaard')

assert query("select has_function_privilege('authenticated','public.foodbar_keuken_vertaling_claim_v3(text,uuid,integer)','EXECUTE')")=='f'
assert query("select has_table_privilege('authenticated','public.foodbar_keuken_vertaling_kosten','SELECT')")=='f'
print('PASS v3 claims and cost log server-only')
