"""Count right suggestions, wrong suggestions and misses. Pairings come from matching.pair_faces."""
import hashlib
from dataclasses import dataclass

from matching import Match

THRESHOLDS = [round(0.20 + 0.02 * i, 2) for i in range(31)]  # 0.20 to 0.80


@dataclass(frozen=True)
class Photo:
    name: str
    truth: frozenset[str]  # who is really in it (only people with a reference folder)
    pairs: tuple[Match, ...]


@dataclass(frozen=True)
class Result:
    right: int
    wrong: int
    missed: int

    @property
    def precision(self) -> float | None:
        """Of the suggestions made, how many were right. None if there were none."""
        total = self.right + self.wrong
        return self.right / total if total else None

    @property
    def recall(self) -> float | None:
        """Of the people really there, how many were suggested."""
        total = self.right + self.missed
        return self.right / total if total else None


def score(photos: list[Photo], threshold: float) -> Result:
    right = wrong = missed = 0
    for photo in photos:
        suggested = {m.person for m in photo.pairs if m.score >= threshold}
        right += len(suggested & photo.truth)
        wrong += len(suggested - photo.truth)
        missed += len(photo.truth - suggested)
    return Result(right, wrong, missed)


def choose_threshold(photos: list[Photo], min_precision: float) -> float | None:
    """The threshold that finds most people while staying precise enough. Ties go to the stricter one."""
    best = None
    for threshold in THRESHOLDS:
        result = score(photos, threshold)
        if result.right and result.precision >= min_precision and (best is None or result.right >= best[0]):
            best = (result.right, threshold)
    return best[1] if best else None


def split(photos: list[Photo]) -> tuple[list[Photo], list[Photo]]:
    """Choose the threshold on one half and judge it on the other, so it isn't marking its own homework."""
    ordered = sorted(photos, key=lambda p: hashlib.sha256(p.name.encode()).hexdigest())
    return ordered[::2], ordered[1::2]
