"""Measure face matching on photos of people who agreed to it.

    python evaluate.py --label     create or extend data/truth.csv, then fill it in
    python evaluate.py             run the test

Embeddings exist only in memory while this runs. They are never written to disk.
"""
import argparse
import csv
import time
from pathlib import Path

from matching import DEFAULT_THRESHOLD, make_profile, pair_faces
from metrics import THRESHOLDS, Photo, Result, choose_threshold, score, split

ROOT = Path(__file__).parent
PEOPLE, PHOTOS, TRUTH, RESULTS = ROOT / "data/people", ROOT / "data/photos", ROOT / "data/truth.csv", ROOT / "results"
IMAGES = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}


def images(folder: Path) -> list[Path]:
    return sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGES) if folder.is_dir() else []


def people() -> list[str]:
    return sorted(p.name for p in PEOPLE.iterdir() if p.is_dir()) if PEOPLE.is_dir() else []


def read_truth(path: Path, known: list[str]) -> dict[str, frozenset[str]]:
    """Photo -> people in it. Blank rows are skipped: blank means 'not labelled yet', not 'nobody'."""
    truth, by_lower = {}, {name.lower(): name for name in known}
    with path.open(newline="", encoding="utf-8-sig") as file:
        for line, row in enumerate(csv.DictReader(file), start=2):
            names = [n.strip() for n in (row.get("people") or "").split(";") if n.strip()]
            if not names:
                continue
            if [n.lower() for n in names] == ["none"]:
                names = []
            unknown = [n for n in names if n.lower() not in by_lower]
            if unknown:
                raise SystemExit(f"truth.csv line {line}: no folder in data/people for {', '.join(unknown)}")
            truth[row["photo"]] = frozenset(by_lower[n.lower()] for n in names)
    return truth


def write_label_file() -> None:
    existing = {}
    if TRUTH.exists():
        with TRUTH.open(newline="", encoding="utf-8-sig") as file:
            existing = {row["photo"]: row.get("people") or "" for row in csv.DictReader(file)}
    photos = images(PHOTOS)
    if not photos:
        raise SystemExit("Put some photos in data/photos first.")
    for photo in photos:
        existing.setdefault(photo.name, "")
    with TRUTH.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["photo", "people"])
        writer.writerows(existing.items())
    print(f"{TRUTH.relative_to(ROOT)} lists {len(existing)} photos. Fill in 'people', e.g. asha;ben or none.")


def percent(value: float | None) -> str:
    return "  n/a" if value is None else f"{value:5.0%}"


def line(result: Result) -> str:
    return f"{result.right:5} {result.wrong:5} {result.missed:6}   {percent(result.precision)}  {percent(result.recall)}"


def run(min_precision: float) -> None:
    from faces import FaceEngine, load_photo  # imported here so --label works without the models

    known = people()
    if len(known) < 2:
        raise SystemExit("Need at least 2 folders in data/people, one per person.")
    if not TRUTH.exists():
        raise SystemExit("No data/truth.csv yet. Run: python evaluate.py --label")
    truth = read_truth(TRUTH, known)
    engine = FaceEngine()

    profiles = {}
    for name in known:
        found = []
        for path in images(PEOPLE / name):
            faces = engine.find_faces(load_photo(path))
            if len(faces) == 1:
                found.append(faces[0].embedding)
            else:
                print(f"skipped {name}/{path.name}: found {len(faces)} faces, need exactly 1")
        if not found:
            raise SystemExit(f"No usable reference photo for {name}.")
        profiles[name] = make_profile(found)

    photos, face_count, started = [], 0, time.perf_counter()
    for name, who in truth.items():
        if not (PHOTOS / name).exists():
            print(f"skipped {name}: in truth.csv but not in data/photos")
            continue
        faces = engine.find_faces(load_photo(PHOTOS / name))
        face_count += len(faces)
        photos.append(Photo(name, who, tuple(pair_faces([f.embedding for f in faces], profiles))))
    if len(photos) < 4:
        raise SystemExit("Label at least 4 photos in data/truth.csv (30 or more for a useful answer).")
    seconds = (time.perf_counter() - started) / len(photos)

    print(f"\n{len(profiles)} people, {len(photos)} photos, {face_count} faces, {seconds:.2f}s per photo")
    print("\nthreshold  right wrong missed  precision recall   (all photos)")
    for threshold in THRESHOLDS[::3]:
        print(f"   {threshold:.2f}    {line(score(photos, threshold))}")
    print(f"   {DEFAULT_THRESHOLD}   {line(score(photos, DEFAULT_THRESHOLD))}   <- OpenCV's default")

    tuning, checking = split(photos)
    chosen = choose_threshold(tuning, min_precision)
    if chosen is None:
        print(f"\nNo threshold reached {min_precision:.0%} precision. Not good enough to use as it is.")
    else:
        print(f"\nChosen on {len(tuning)} photos: {chosen:.2f}. On the other {len(checking)} photos:")
        print(f"           {line(score(checking, chosen))}")
    if len(photos) < 30:
        print("Fewer than 30 photos: treat these numbers as a rough hint only.")

    threshold = chosen or DEFAULT_THRESHOLD
    RESULTS.mkdir(exist_ok=True)
    with (RESULTS / "mistakes.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["photo", "mistake", "person", "score"])
        for photo in photos:
            scores = {m.person: m.score for m in photo.pairs}
            for person in sorted({p for p, s in scores.items() if s >= threshold} - photo.truth):
                writer.writerow([photo.name, "wrong", person, f"{scores[person]:.3f}"])
            for person in sorted(photo.truth):
                if scores.get(person, -1) < threshold:
                    writer.writerow([photo.name, "missed", person, f"{scores[person]:.3f}" if person in scores else "no face left"])
    print(f"Every mistake at {threshold:.3f} is listed in results/mistakes.csv")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--label", action="store_true", help="create or extend data/truth.csv")
    parser.add_argument("--min-precision", type=float, default=0.95, help="share of suggestions that must be right (default 0.95)")
    options = parser.parse_args()
    write_label_file() if options.label else run(options.min_precision)
