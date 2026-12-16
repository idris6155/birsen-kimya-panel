from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import tempfile
import unittest
from pathlib import Path
from stock import connect, initialize, post, produce
from backup import backup


class StockTest(unittest.TestCase):
    def test_receipt_release_and_competing_issues(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'erp.db'
            initialize(path)
            with closing(connect(path)) as db, db:
                db.executemany('INSERT INTO members VALUES (?,?)',
                               [('d','warehouse'), ('q','quality'), ('p','production')])
            post(path, 'd', 'r1', 'receive', 'L1', product='RM01', grams=100, expiry='2099-01-01')
            with self.assertRaises(ValueError):
                post(path, 'p', 'early', 'issue', 'L1', grams=80)
            with self.assertRaises(PermissionError):
                post(path, 'p', 'wrong', 'release', 'L1', reason='QC')
            post(path, 'q', 'r2', 'release', 'L1', reason='QC')
            def issue(key):
                try:
                    return (key, post(path, 'p', key, 'issue', 'L1', grams=80))
                except ValueError:
                    return None
            with ThreadPoolExecutor(2) as pool:
                passed = [x for x in pool.map(issue, ['a','b']) if x]
            self.assertEqual(len(passed), 1)
            key, result = passed[0]
            self.assertEqual(result['grams'], 20)
            self.assertEqual(issue(key), (key, result))
            saved = Path(tmp) / "backup.db"
            backup(path, saved)
            with closing(connect(saved)) as db:
                self.assertEqual(db.execute("SELECT grams FROM lots").fetchone()[0], 20)
            with self.assertRaises(FileExistsError):
                backup(path, saved)
            with closing(connect(path)) as db:
                self.assertEqual(db.execute('SELECT COUNT(*) FROM events').fetchone()[0], 3)

    def test_atomic_production(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'erp.db'
            initialize(path)
            with closing(connect(path)) as db, db:
                db.executemany('INSERT INTO members VALUES (?,?)',
                               [('d','warehouse'), ('q','quality'), ('p','production')])
            for k in ['A', 'B']:
                post(path,'d','receive-'+k,'receive',k,product='RM',grams=100,expiry='2099-01-01')
            post(path,'q','release-A','release','A',reason='QC')
            def make(request='batch', output='FG', grams=100, inputs=None, actor='p'):
                return produce(path,actor,request,output,'FG01',grams,'2099-01-01',inputs or {'A':60,'B':60})
            with self.assertRaises(ValueError):
                make()  # B still quarantined: A must roll back.
            with closing(connect(path)) as db:
                self.assertEqual(db.execute("SELECT grams FROM lots WHERE lot='A'").fetchone()[0],100)
                self.assertIsNone(db.execute("SELECT lot FROM lots WHERE lot='FG'").fetchone())
            post(path,'q','release-B','release','B',reason='QC')
            with self.assertRaises(PermissionError):
                make(actor='d')
            with self.assertRaises(ValueError):
                make(grams=121)
            with ThreadPoolExecutor(2) as pool:
                def compete(k):
                    try: return make(request=k,output='FG-'+k)
                    except ValueError: return None
                results=list(pool.map(compete,['work1','work2']))
            self.assertEqual(sum(r is not None for r in results),1)
            result=next(r for r in results if r)
            winner=result['output']['lot'].removeprefix('FG-')
            self.assertEqual(make(request=winner,output='FG-'+winner),result)
            self.assertEqual(result['output']['status'],'quarantine')
            self.assertEqual(result['loss_grams'],20)
            with self.assertRaises(ValueError):
                make(request=winner,output='DIFFERENT')
            with closing(connect(path)) as db:
                self.assertEqual(db.execute("SELECT SUM(grams) FROM lots WHERE product='RM'").fetchone()[0],80)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM lots WHERE product='FG01'").fetchone()[0],1)


if __name__ == '__main__':
    unittest.main()

