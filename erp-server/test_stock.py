from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import tempfile
import unittest
from pathlib import Path
from stock import connect, initialize, post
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


if __name__ == '__main__':
    unittest.main()
