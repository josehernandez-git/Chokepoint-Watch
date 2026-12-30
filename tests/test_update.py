# Run with: python -m unittest discover tests
import contextlib, io, pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
import update as u


def row(kind="19", lat="12.6", lon="43.3", url="https://example.com/a", mentions="5"):
    c = [""] * 58
    c[u.COL_TYPE], c[u.COL_LAT], c[u.COL_LON], c[u.COL_URL], c[u.COL_MENTIONS] = kind, lat, lon, url, mentions
    return "\t".join(c) + "\n"


class CountDay(unittest.TestCase):
    def test_counts_only_conflict_near_a_place(self):
        total, counts, urls = u.count_day([row(), row(kind="04"), row(lat="60", lon="10"), row(lat="")])
        self.assertEqual((total, counts["bab"], counts["hor"]), (4, 1, 0))
        self.assertEqual(urls["bab"], {"https://example.com/a": 5})

    def test_skips_broken_lines_and_unsafe_links(self):
        total, counts, urls = u.count_day(["short\tline\n", row(url="javascript:alert(1)")])
        self.assertEqual((total, counts["bab"], urls["bab"]), (1, 1, {}))

    def test_gaza_is_outside_the_suez_area(self):
        suez = next(p for p in u.PLACES if p["id"] == "sue")
        self.assertFalse(u.near(suez, 31.5, 34.45))


class Put(unittest.TestCase):
    def test_fills_gaps_with_none(self):
        s = [1]
        u.put(s, 3, 9)
        self.assertEqual(s, [1, None, None, 9])


class AddShips(unittest.TestCase):
    def read(self, text):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "ships.csv"
            path.write_text(text)
            d = {"start": "2023-04-15", "newsTotal": [], "straits": [{**p, "ships": [], "news": [], "usual": [1]} for p in u.PLACES]}
            with contextlib.redirect_stdout(io.StringIO()):
                u.add_ships(d, path)
            return {s["id"]: s for s in d["straits"]}

    def test_reads_the_portwatch_layout(self):
        s = self.read("date,portid,portname,n_total\n2023/04/16 00:00:00+00,c1,Suez Canal,70\n")
        self.assertEqual(s["sue"]["ships"], [None, 70])
        self.assertEqual(s["sue"]["usual"], [1])

    def test_wrong_files_stop_without_changes(self):
        for text in ["a,b\n1,2\n", "date,portname,n_total\n2023/04/16,Nowhere,5\n", "date,portname,n_total\n2023/04/16,Suez Canal,-5\n"]:
            with self.assertRaises(SystemExit):
                self.read(text)


if __name__ == "__main__":
    unittest.main()
