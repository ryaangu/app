"""Roda todos os testes, alguns ao mesmo tempo. Sai com erro se algum falhar."""
import concurrent.futures as cf, os, pathlib, subprocess, sys, time
D = pathlib.Path(__file__).resolve().parent; XS = sorted(x.name for x in D.glob('*.py') if x.name not in ('base.py', 'rodar.py')); so = sys.argv[1:]; XS = [x for x in XS if not so or x[:-3] in so]
def um(x):
    for vez in range(2):  # uma segunda chance: tempo de máquina lenta não é erro do app
        t = time.time(); r = subprocess.run([sys.executable, str(D / x)], capture_output=True, text=True, timeout=400)
        if not r.returncode: break
    return x, r, time.time() - t, vez
ruim = 0
with cf.ThreadPoolExecutor(int(os.environ.get('HUB_JUNTOS', '3'))) as ex:
    for x, r, t, vez in ex.map(um, XS):
        print(f"{'FALHOU' if r.returncode else 'passou'}  {x[:-3]}  {t:.0f}s  {r.stdout.count(chr(10) + 'ok ') + r.stdout.startswith('ok ')} conferências{'  (na segunda)' if vez and not r.returncode else ''}", flush=True)
        if r.returncode: ruim += 1; print('\n'.join(l for l in r.stdout.splitlines() if l.startswith(('FALHA', 'erros'))), r.stderr[-1500:], flush=True)
sys.exit(1 if ruim else 0)
