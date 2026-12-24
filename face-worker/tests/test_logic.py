import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parents[1]))
import evaluate
from faces import load_photo, merge_detections
from matching import Match, make_profile, pair_faces, suggest
from metrics import Photo, Result, choose_threshold, score, split


def unit(*values):
    v = np.array(values, dtype=np.float32)
    return v / np.linalg.norm(v)


PROFILES = {"asha": unit(1, 0, 0), "ben": unit(0, 1, 0)}


def photo(name, truth, **scores):
    return Photo(name, frozenset(truth), tuple(Match(i, p, s) for i, (p, s) in enumerate(scores.items())))


class Matching(unittest.TestCase):
    def test_matches_each_face_to_the_right_person(self):
        got = {m.face: m.person for m in suggest([unit(0.1, 1, 0), unit(1, 0.1, 0)], PROFILES)}
        self.assertEqual(got, {0: "ben", 1: "asha"})

    def test_stranger_is_not_suggested(self):
        self.assertEqual(suggest([unit(0, 0, 1)], PROFILES), [])

    def test_person_is_suggested_once_per_photo_on_the_best_face(self):
        got = suggest([unit(1, 0, 0.5), unit(1, 0, 0)], {"asha": PROFILES["asha"]})
        self.assertEqual([(m.face, m.person) for m in got], [(1, "asha")])

    def test_empty_inputs(self):
        self.assertEqual(pair_faces([], PROFILES), [])
        self.assertEqual(pair_faces([unit(1, 0, 0)], {}), [])

    def test_profile_is_unit_length(self):
        self.assertAlmostEqual(float(np.linalg.norm(make_profile([unit(1, 0, 0), unit(1, 1, 0)]))), 1, places=5)


class Metrics(unittest.TestCase):
    PHOTOS = [photo("a", ["asha", "ben"], asha=0.8, ben=0.3), photo("b", [], asha=0.4)]

    def test_counts(self):
        self.assertEqual(score(self.PHOTOS, 0.5), Result(1, 0, 1))
        self.assertEqual(score(self.PHOTOS, 0.35), Result(1, 1, 1))

    def test_person_with_no_detected_face_counts_as_missed(self):
        self.assertEqual(score([photo("a", ["asha"])], 0.2), Result(0, 0, 1))

    def test_no_suggestions_has_no_precision(self):
        self.assertIsNone(Result(0, 0, 3).precision)

    def test_chooses_strictest_threshold_that_finds_most(self):
        self.assertEqual(choose_threshold(self.PHOTOS, 0.95), 0.8)
        self.assertIsNone(choose_threshold([photo("a", [], asha=0.9)], 0.95))

    def test_split_uses_every_photo_once(self):
        photos = [photo(str(i), []) for i in range(9)]
        one, two = split(photos)
        self.assertEqual(sorted(p.name for p in one + two), sorted(p.name for p in photos))


class Files(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name)

    def test_blank_is_unlabelled_but_none_means_nobody(self):
        path = self.dir / "truth.csv"
        path.write_text("photo,people\na.jpg,Asha; ben\nb.jpg,\nc.jpg,none\n")
        self.assertEqual(evaluate.read_truth(path, ["asha", "ben"]), {"a.jpg": {"asha", "ben"}, "c.jpg": frozenset()})

    def test_misspelled_name_is_an_error(self):
        path = self.dir / "truth.csv"
        path.write_text("photo,people\na.jpg,ahsa\n")
        with self.assertRaisesRegex(SystemExit, "line 2.*ahsa"):
            evaluate.read_truth(path, ["asha"])

    def test_relabelling_keeps_existing_answers(self):
        (self.dir / "truth.csv").write_text("photo,people\na.jpg,asha\n")
        for name in ("a.jpg", "b.jpg"):
            (self.dir / name).touch()
        with patch.multiple(evaluate, ROOT=self.dir, PHOTOS=self.dir, TRUTH=self.dir / "truth.csv"), patch("builtins.print"):
            evaluate.write_label_file()
        self.assertEqual((self.dir / "truth.csv").read_text().split(), ["photo,people", "a.jpg,asha", "b.jpg,"])

    def test_photos_are_rotated_and_resized_including_heic(self):
        exif = Image.Exif()
        exif[0x0112] = 6  # "rotate me", as phones write it
        Image.new("RGB", (3000, 1500), "red").save(self.dir / "a.jpg", exif=exif)
        self.assertEqual(load_photo(self.dir / "a.jpg").shape, (2560, 1280, 3))
        Image.new("RGB", (400, 200), "red").save(self.dir / "b.heic")
        self.assertEqual(load_photo(self.dir / "b.heic").shape, (200, 400, 3))


class Detections(unittest.TestCase):
    def test_same_face_from_both_copies_is_merged(self):
        rows = np.zeros((3, 15), np.float32)
        rows[:, :4] = [[10, 10, 100, 100], [12, 11, 100, 100], [400, 10, 90, 90]]
        rows[:, 14] = [0.85, 0.95, 0.9]
        merged = merge_detections(rows)
        self.assertEqual(sorted(merged[:, 0].tolist()), [12, 400])


if __name__ == "__main__":
    unittest.main()
