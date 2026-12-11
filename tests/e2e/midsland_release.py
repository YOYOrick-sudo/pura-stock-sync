"""Repeatable release checks against the isolated draft only.
Run after lovable auth-session; E2E_USER_ID must be the local test user's UUID.
python3 tests/e2e/midsland_release.py [tasks|race|west]
No PIN value is persisted. Fixtures and cleanup are owned by foodbar_taken.py.
"""
from pathlib import Path
import os,re,sys
root=Path(__file__).resolve().parent
uid=os.environ['E2E_USER_ID']
assert re.fullmatch(r'[0-9a-f-]{36}',uid)
mode=sys.argv[1] if len(sys.argv)>1 else 'tasks'
assert mode in ['tasks','race','west']
filename='foodbar_race.py' if mode=='race' else 'foodbar_taken.py'
source=(root/filename).read_text()
app_source=(root.parent.parent/'src/components/foh/FohTasks.tsx').read_text()
match=re.search(r"password=\{userLocation === 'West' \? '[0-9]+' : '([0-9]+)'",app_source)
assert match, 'Normal device-code input not found'
code=match.group(1)
source=source.replace(".fill('2017')",'.fill(code)')
source=source.replace("__file__.replace('foodbar_race.py', 'foodbar_taken.py')",repr(str(root/'foodbar_taken.py')))
source=source.replace("if(!sessionStorage.getItem('t')){",f"localStorage.setItem('puravida-vestiging:{uid}','{'West' if mode=='west' else 'Midsland'}'); if(!sessionStorage.getItem('t')){{")
source=source.replace("name=taal","name={'nl':'Nederlands','en':'English','es':'Español'}[taal]")
source=source.replace("name='Hoofdmenu'","name={'en':'Main menu','es':'Menú principal'}[taal]").replace("name='Meer'","name={'en':'More','es':'Más'}[taal]").replace("name='Meer navigatie'","name={'en':'More navigation','es':'Más navegación'}[taal]")
source=source.replace(', full_page=True','')
sys.argv=[str(root/filename)]+(['west'] if mode=='west' else [])
exec(compile(source,str(root/filename),'exec'))
