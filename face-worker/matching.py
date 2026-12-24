"""Decide who a face might be. Plain numpy, so the rules are easy to read and test.

The score is cosine similarity: 1 means identical direction, 0 means unrelated.
It is NOT a probability: 0.6 doesn't mean "60% sure".
"""
from dataclasses import dataclass

import numpy as np

DEFAULT_THRESHOLD = 0.363  # OpenCV's published cosine threshold for SFace; evaluate.py checks it on our photos


@dataclass(frozen=True)
class Match:
    face: int
    person: str
    score: float


def make_profile(embeddings: list[np.ndarray]) -> np.ndarray:
    """Average someone's reference faces into one vector."""
    mean = np.mean(embeddings, axis=0)
    return mean / np.linalg.norm(mean)


def pair_faces(faces: list[np.ndarray], profiles: dict[str, np.ndarray]) -> list[Match]:
    """Best pairing with no threshold yet: a face is one person, and a person appears once per photo."""
    names = list(profiles)
    if not faces or not names:
        return []
    scores = np.stack(faces) @ np.stack([profiles[n] for n in names]).T
    matches, used_faces, used_people = [], set(), set()
    for flat in np.argsort(-scores, axis=None):  # strongest pair first
        face, person = divmod(int(flat), len(names))
        if face in used_faces or person in used_people:
            continue
        used_faces.add(face)
        used_people.add(person)
        matches.append(Match(face, names[person], float(scores[face, person])))
    return matches


def suggest(faces: list[np.ndarray], profiles: dict[str, np.ndarray], threshold: float = DEFAULT_THRESHOLD) -> list[Match]:
    return [m for m in pair_faces(faces, profiles) if m.score >= threshold]
